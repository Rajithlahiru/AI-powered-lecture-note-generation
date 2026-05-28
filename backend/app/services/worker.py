import asyncio
import logging
from datetime import datetime, timezone
from sqlalchemy.future import select
from app.core.database import async_session_maker
from app.models import Lecture, Transcript, ProcessingJob, GeneratedNote, Topic, Summary
from app.services.transcription import TranscriptionService
from app.services.gemini import gemini_service

logger = logging.getLogger(__name__)

class WorkerManager:
    def __init__(self):
        self.queue = asyncio.Queue()
        self.worker_task = None
        self._running = False

    def start(self):
        """Start the background worker loop."""
        if not self._running:
            self._running = True
            self.worker_task = asyncio.create_task(self._worker_loop())
            logger.info("Background Worker Task started successfully.")

    def stop(self):
        """Stop the background worker loop."""
        self._running = False
        if self.worker_task:
            self.worker_task.cancel()
            logger.info("Background Worker Task stopped.")

    async def enqueue_job(self, lecture_id: int):
        """Enqueue a new lecture processing job."""
        await self.queue.put(lecture_id)
        logger.info(f"Enqueued processing job for Lecture ID: {lecture_id}")

    async def _worker_loop(self):
        """Main worker loop processing enqueued jobs sequentially."""
        while self._running:
            try:
                lecture_id = await self.queue.get()
                logger.info(f"Worker picked up Lecture ID: {lecture_id} for processing.")
                try:
                    await self._process_lecture(lecture_id)
                except Exception as ex:
                    logger.error(f"Critical error processing Lecture {lecture_id}: {str(ex)}")
                finally:
                    self.queue.task_done()
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Exception in worker loop: {str(e)}")
                await asyncio.sleep(2)  # Prevent infinite fast crash loop

    async def _update_job_status(self, db, lecture_id: int, step: str, progress: int, error_msg: Optional[str] = None):
        """Helper to create or update a processing job record and sync with lecture table status."""
        # Find active job
        stmt = select(ProcessingJob).where(ProcessingJob.lecture_id == lecture_id).order_by(ProcessingJob.updated_at.desc())
        res = await db.execute(stmt)
        job = res.scalars().first()
        
        if not job:
            job = ProcessingJob(lecture_id=lecture_id, step=step, progress=progress, error_message=error_msg)
            db.add(job)
        else:
            job.step = step
            job.progress = progress
            if error_msg:
                job.error_message = error_msg
            job.updated_at = datetime.now(timezone.utc)
            
        # Also sync lecture status
        lec_stmt = select(Lecture).where(Lecture.id == lecture_id)
        lec_res = await db.execute(lec_stmt)
        lecture = lec_res.scalars().first()
        if lecture:
            lecture.status = step
            lecture.updated_at = datetime.now(timezone.utc)
            
        await db.commit()

    async def _process_lecture(self, lecture_id: int):
        """Complete processing pipeline: transcription -> syllabus detection -> topic notes -> material synthesis."""
        async with async_session_maker() as db:
            # 1. Fetch lecture details
            stmt = select(Lecture).where(Lecture.id == lecture_id)
            res = await db.execute(stmt)
            lecture = res.scalars().first()
            if not lecture:
                logger.error(f"Lecture {lecture_id} not found in database. Aborting job.")
                return

            logger.info(f"Starting processing pipeline for Lecture: '{lecture.title}'")
            
            try:
                # --- STEP 1: TRANSCRIPTION ---
                await self._update_job_status(db, lecture_id, "TRANSCRIBING", 10)
                
                async def progress_callback(progress_percent):
                    # Map whisper steps (0-100) to pipeline progress (10-40)
                    mapped_progress = 10 + int(progress_percent * 0.3)
                    async with async_session_maker() as callback_db:
                        await self._update_job_status(callback_db, lecture_id, "TRANSCRIBING", mapped_progress)

                # Execute transcription
                transcript_data = await TranscriptionService.transcribe(
                    lecture.file_path, 
                    on_progress=progress_callback
                )
                
                # Save Transcript
                transcript = Transcript(
                    lecture_id=lecture_id,
                    full_text=transcript_data["full_text"],
                    segments=transcript_data["segments"]
                )
                db.add(transcript)
                await db.commit()
                
                # --- STEP 2: SYLLABUS & TOPIC DETECTION ---
                await self._update_job_status(db, lecture_id, "ANALYZING", 45)
                
                syllabus = await gemini_service.detect_syllabus(
                    transcript_data["full_text"],
                    transcript_data["segments"]
                )
                
                modules = syllabus.get("modules", [])
                if not modules:
                    raise Exception("Gemini syllabus detection returned an empty or invalid format structure.")

                # Flatten all topics to generate notes sequentially
                all_topics_to_generate = []
                for mod in modules:
                    mod_title = mod.get("module_title", "General Module")
                    for top in mod.get("topics", []):
                        all_topics_to_generate.append((mod_title, top))

                total_topics = len(all_topics_to_generate)
                logger.info(f"Detected {total_topics} topics inside syllabus hierarchy.")

                if total_topics == 0:
                    raise Exception("No topics detected in the lecture syllabus.")

                # --- STEP 3: TOPIC NOTE GENERATION ---
                generated_topics_list = []
                accumulated_markdown = []

                for index, (mod_title, top) in enumerate(all_topics_to_generate):
                    title = top.get("title", "Untitled Subtopic")
                    desc = top.get("description", "")
                    start_t = top.get("start_time", 0.0)
                    end_t = top.get("end_time", 0.0)
                    
                    # Update progress (map to 50-80% range)
                    mapped_progress = 50 + int((index / total_topics) * 30)
                    await self._update_job_status(db, lecture_id, "ANALYZING", mapped_progress)
                    
                    # Extract transcript segment for this topic
                    segment_texts = []
                    for seg in transcript_data["segments"]:
                        if start_t <= seg["start"] <= end_t or (seg["start"] <= start_t and seg["end"] >= start_t):
                            segment_texts.append(f"[{seg['speaker']} {seg['start']}s-{seg['end']}s]: {seg['text']}")
                    
                    segment_context = "\n".join(segment_texts)
                    if not segment_context:
                        # Fallback to full text fragment if timeline mapping missed it
                        segment_context = transcript_data["full_text"][:2000]

                    # Generate detailed topic notes using Gemini Pro
                    topic_notes = await gemini_service.generate_topic_notes(
                        topic_title=title,
                        topic_desc=desc,
                        transcript_segment=segment_context
                    )
                    
                    # Save individual Topic note
                    topic_model = Topic(
                        lecture_id=lecture_id,
                        title=title,
                        content=topic_notes,
                        start_time=start_t,
                        end_time=end_t,
                        section_hierarchy={"module": mod_title}
                    )
                    db.add(topic_model)
                    generated_topics_list.append(topic_model)
                    accumulated_markdown.append(topic_notes)
                
                await db.commit()

                # --- STEP 4: STUDY MATERIAL SYNTHESIS ---
                await self._update_job_status(db, lecture_id, "ANALYZING", 85)
                
                full_notes_content = "\n\n".join(accumulated_markdown)
                
                study_materials = await gemini_service.generate_study_materials(
                    full_notes=full_notes_content,
                    full_transcript=transcript_data["full_text"]
                )
                
                # Save GeneratedNote
                gen_note = GeneratedNote(
                    lecture_id=lecture_id,
                    content=full_notes_content,
                    study_materials={"quiz_ready": True} # metadata flag
                )
                db.add(gen_note)
                
                # Save Summary & Materials
                summary = Summary(
                    lecture_id=lecture_id,
                    brief_summary=study_materials.get("brief_summary", ""),
                    key_takeaways=study_materials.get("key_takeaways", []),
                    exam_questions=study_materials.get("exam_questions", []),
                    flashcards=study_materials.get("flashcards", [])
                )
                db.add(summary)
                
                # Sync duration if it wasn't populated during upload
                if not lecture.duration:
                    lecture.duration = transcript_data["segments"][-1]["end"] if transcript_data["segments"] else None
                
                await db.commit()
                
                # --- COMPLETE ---
                await self._update_job_status(db, lecture_id, "COMPLETED", 100)
                logger.info(f"Pipeline finished successfully for Lecture ID {lecture_id}!")

            except Exception as e:
                logger.exception(f"Pipeline failed for Lecture ID {lecture_id}")
                # Set statuses to FAILED
                await self._update_job_status(db, lecture_id, "FAILED", 100, error_msg=str(e))

# Global worker manager singleton
worker_manager = WorkerManager()
