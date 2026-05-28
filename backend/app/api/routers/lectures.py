from typing import List
import os
import logging
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models import User, Lecture, ProcessingJob
from app.schemas import LectureResponse, LectureDetailResponse, ProcessingJobResponse
from app.services.storage import StorageService
from app.services.worker import worker_manager

router = APIRouter(prefix="/lectures", tags=["lectures"])
logger = logging.getLogger(__name__)

# Valid extensions
ALLOWED_EXTENSIONS = {".mp3", ".wav", ".m4a", ".mp4"}

@router.post("/upload", response_model=LectureResponse, status_code=status.HTTP_201_CREATED)
async def upload_lecture(
    title: str = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Upload a lecture audio/video recording, validate file type, and kickstart background analysis."""
    # 1. Validate file extension
    filename = file.filename
    _, ext = os.path.splitext(filename)
    if ext.lower() not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format. Supported files: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    # 2. Create database entry (placeholder) to obtain an ID for file path isolation
    lecture = Lecture(
        title=title,
        file_path="PENDING_UPLOAD",
        status="PENDING",
        user_id=current_user.id
    )
    db.add(lecture)
    await db.commit()
    await db.refresh(lecture)

    try:
        # 3. Save physical file to storage
        saved_path = await StorageService.save_file(lecture.id, file)
        
        # 4. Probe file duration
        duration = StorageService.get_audio_duration(saved_path)
        
        # Update lecture fields
        lecture.file_path = saved_path
        lecture.duration = duration
        await db.commit()
        await db.refresh(lecture)

        # 5. Create processing job registry
        job = ProcessingJob(
            lecture_id=lecture.id,
            step="UPLOAD",
            progress=100
        )
        db.add(job)
        await db.commit()

        # 6. Enqueue processing job in background
        await worker_manager.enqueue_job(lecture.id)
        
        return lecture
    except Exception as e:
        logger.error(f"Failed to handle lecture upload: {str(e)}")
        # Delete file if saved
        if lecture.file_path and lecture.file_path != "PENDING_UPLOAD":
            StorageService.delete_file(lecture.file_path)
        # Delete database record
        await db.delete(lecture)
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process and store upload: {str(e)}"
        )

@router.get("/", response_model=List[LectureResponse])
async def list_lectures(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List all lectures uploaded by the current user."""
    stmt = select(Lecture).where(Lecture.user_id == current_user.id).order_by(Lecture.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()

@router.get("/{lecture_id}", response_model=LectureDetailResponse)
async def get_lecture_details(
    lecture_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve complete metadata, transcript, topics, summaries, and job updates for a lecture."""
    stmt = select(Lecture).where(
        Lecture.id == lecture_id,
        Lecture.user_id == current_user.id
    ).options(
        selectinload(Lecture.transcript),
        selectinload(Lecture.generated_notes),
        selectinload(Lecture.topics),
        selectinload(Lecture.summaries),
        selectinload(Lecture.processing_jobs)
    )
    result = await db.execute(stmt)
    lecture = result.scalars().first()
    
    if not lecture:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lecture not found or access denied."
        )
    return lecture

@router.get("/{lecture_id}/status", response_model=ProcessingJobResponse)
async def get_lecture_status(
    lecture_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Fetch the latest status of the transcription and analysis job."""
    # Authenticate lecture ownership first
    stmt = select(Lecture).where(Lecture.id == lecture_id, Lecture.user_id == current_user.id)
    res = await db.execute(stmt)
    lecture = res.scalars().first()
    if not lecture:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lecture not found"
        )
        
    job_stmt = select(ProcessingJob).where(ProcessingJob.lecture_id == lecture_id).order_by(ProcessingJob.updated_at.desc())
    job_res = await db.execute(job_stmt)
    job = job_res.scalars().first()
    
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No processing job found for this lecture"
        )
    return job

@router.delete("/{lecture_id}", status_code=status.HTTP_200_OK)
async def delete_lecture(
    lecture_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a lecture along with its transcript, notes, summaries, and audio file."""
    stmt = select(Lecture).where(Lecture.id == lecture_id, Lecture.user_id == current_user.id)
    result = await db.execute(stmt)
    lecture = result.scalars().first()
    
    if not lecture:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lecture not found or access denied."
        )
    
    # 1. Delete physical audio file
    if lecture.file_path and os.path.exists(lecture.file_path):
        StorageService.delete_file(lecture.file_path)
        
    # 2. Delete database record (relationship cascades will clean transcripts, notes, etc.)
    await db.delete(lecture)
    await db.commit()
    return {"message": f"Lecture {lecture_id} deleted successfully."}
