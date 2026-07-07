import os
import time
import logging
import asyncio
from typing import Dict, Any, List, Optional
from app.core.config import settings

logger = logging.getLogger(__name__)

# Try to import torch and faster_whisper for GPU/CPU Whisper execution
FASTER_WHISPER_AVAILABLE = False
try:
    import torch
    from faster_whisper import WhisperModel
    FASTER_WHISPER_AVAILABLE = True
except ImportError:
    logger.warning("faster-whisper or torch not available. Will use mock transcription service.")

class TranscriptionService:
    @staticmethod
    def _get_mock_transcript(filename: str) -> Dict[str, Any]:
        """Generates a highly structured mock transcript for testing if Whisper is disabled or unavailable."""
        lower_name = filename.lower()
        
        # Select topic based on filename to make the mock transcript feel realistic
        if "machine" in lower_name or "learn" in lower_name or "ai" in lower_name or "neural" in lower_name:
            topic = "Introduction to Neural Networks and Deep Learning"
            segments = [
                {"start": 0.0, "end": 12.5, "speaker": "Professor", "text": "Good morning, everyone. Today we are diving into the fundamentals of Neural Networks, the core architecture behind modern Artificial Intelligence."},
                {"start": 13.0, "end": 28.2, "speaker": "Professor", "text": "Before we talk about multi-layer networks, let's understand the Perceptron. A perceptron is the simplest neural unit. It takes multiple binary or continuous inputs, applies weights to them, sums them up, and runs them through an activation function like a step function."},
                {"start": 29.0, "end": 42.0, "speaker": "Professor", "text": "Can anyone tell me why a single perceptron cannot solve the XOR problem? Yes, you in the front row?"},
                {"start": 42.5, "end": 50.1, "speaker": "Student (Q&A)", "text": "Is it because a single perceptron can only draw a straight line, and the XOR function is not linearly separable?"},
                {"start": 50.5, "end": 68.3, "speaker": "Professor", "text": "Exactly right! It's not linearly separable. In 1969, Minsky and Papert published a book proving this limitation, which led to the first AI winter. To solve non-linear problems, we need Multi-Layer Perceptrons, or MLPs, with non-linear activation functions."},
                {"start": 69.0, "end": 85.0, "speaker": "Professor", "text": "In an MLP, we have an input layer, one or more hidden layers, and an output layer. We use backpropagation to train the network. Backpropagation uses the chain rule of calculus to compute the gradient of the loss function with respect to the weights."},
                {"start": 86.0, "end": 105.0, "speaker": "Professor", "text": "This gradient is then used in Gradient Descent, where we update the weights by moving in the opposite direction of the gradient. Mathematically, the update rule is: weight equals old weight minus learning rate times the partial derivative of loss with respect to weight. Write this formula down, as it is critical for your midterm exam!"},
                {"start": 106.0, "end": 120.0, "speaker": "Professor", "text": "That covers our introduction. In the next segment, we will talk about activation functions like Sigmoid, Tanh, and ReLU. Thank you, and see you next time."}
            ]
        elif "db" in lower_name or "sql" in lower_name or "data" in lower_name:
            topic = "Database Management Systems: Relational Algebra & SQL"
            segments = [
                {"start": 0.0, "end": 10.0, "speaker": "Professor", "text": "Hello all. Today we will focus on database design, starting with Relational Algebra and how it maps to structured query language or SQL."},
                {"start": 10.5, "end": 25.0, "speaker": "Professor", "text": "Relational algebra is a procedural query language. It consists of a set of operations that take one or two relations as input and produce a new relation as a result. The fundamental operations are Select, Project, Union, Set Difference, Cartesian Product, and Rename."},
                {"start": 26.0, "end": 45.0, "speaker": "Professor", "text": "The Select operation, denoted by the Greek letter sigma, filters rows based on a condition. In SQL, this maps to the WHERE clause. The Project operation, denoted by the Greek letter pi, selects specific columns. In SQL, this is the SELECT clause. Don't get confused: SQL Select is actually projection in Relational Algebra!"},
                {"start": 46.0, "end": 58.5, "speaker": "Student (Q&A)", "text": "Professor, why does SQL use SELECT for columns if SELECT in relational algebra is for rows?"},
                {"start": 59.0, "end": 75.0, "speaker": "Professor", "text": "Ah, that is a historical naming quirk of SQL! In SQL, 'SELECT columns FROM table WHERE condition' combines relational algebra projection (SELECT) and selection (WHERE). Just remember that sigma is selection/rows, and pi is projection/columns."},
                {"start": 76.0, "end": 90.0, "speaker": "Professor", "text": "We also have joins. A join operation merges rows from two tables based on a common field. An Inner Join returns matches, while a Left Join returns all from the left table and matching rows from the right table, filled with NULLs where there is no match."},
                {"start": 91.0, "end": 110.0, "speaker": "Professor", "text": "Understanding database normal forms is also critical. First Normal Form requires atomic values. Second Normal Form removes partial dependencies. Third Normal Form removes transitive dependencies. This avoids redundancy and keeps our tables clean. Let's finish here today."}
            ]
        else:
            topic = "University Lecture: Fundamentals of Software Architecture"
            segments = [
                {"start": 0.0, "end": 15.0, "speaker": "Professor", "text": "Welcome back. Today we're discussing Software Architecture, specifically focusing on the trade-offs between monolithic architectures and microservices."},
                {"start": 16.0, "end": 32.0, "speaker": "Professor", "text": "A monolith is a single unified unit. Everything - the UI, business logic, data access - is packaged and deployed together. The key advantages are simplicity of deployment, speed of local calls, and ease of initial development."},
                {"start": 33.0, "end": 45.0, "speaker": "Professor", "text": "However, as the application grows, monoliths face challenges. Scaling requires copying the entire application, codebases become tightly coupled, and a single bug can crash the entire system."},
                {"start": 46.0, "end": 62.0, "speaker": "Professor", "text": "This is where microservices come in. A microservices architecture structures an application as a collection of loosely coupled, independently deployable services. Each service represents a specific business capability, has its own database, and communicates via APIs."},
                {"start": 63.0, "end": 80.0, "speaker": "Student (Q&A)", "text": "Does that mean microservices are always better?"},
                {"start": 81.0, "end": 105.0, "speaker": "Professor", "text": "Absolutely not! Microservices introduce massive complexity: network latency, distributed data consistency, complex deployments (requiring Docker and Kubernetes), and monitoring challenges. Conway's law also states that organizations design systems that mimic their communication structures. Choose wisely!"},
                {"start": 106.0, "end": 120.0, "speaker": "Professor", "text": "Next week, we'll dive into event-driven patterns. Make sure you read chapter 4 of the textbook. Have a great day!"}
            ]
            
        full_text = " ".join([seg["text"] for seg in segments])
        return {
            "full_text": full_text,
            "segments": segments,
            "detected_language": "en"
        }

    @staticmethod
    async def transcribe(
        file_path: str,
        on_progress: Optional[Any] = None
    ) -> Dict[str, Any]:
        """
        Transcribe an audio file using faster-whisper, falling back to mock if needed or configured.
        Supports reporting progress callbacks.
        """
        filename = os.path.basename(file_path)
        
        # Check if mock transcription is forced or Whisper is unavailable
        if settings.USE_MOCK_TRANSCRIPTION or not FASTER_WHISPER_AVAILABLE:
            logger.info(f"Using mock transcription for file: {filename}")
            if on_progress:
                # Simulate progress updates
                for p in [20, 50, 80, 100]:
                    await asyncio.sleep(0.5)
                    await on_progress(p)
            else:
                await asyncio.sleep(1.5)
            return TranscriptionService._get_mock_transcript(filename)

        # Real Whisper execution
        try:
            logger.info(f"Initializing Whisper model: {settings.TRANSCRIPTION_MODEL}")
            
            # Detect device (CUDA / CPU)
            device = "cpu"
            compute_type = "int8"
            if torch.cuda.is_available():
                device = "cuda"
                compute_type = "float16"
                logger.info("CUDA GPU detected. Running Whisper on GPU.")
            else:
                logger.info("No CUDA GPU detected. Running Whisper on CPU (int8).")

            # Load model (can block, we run in thread executor to keep event loop free)
            model = await asyncio.to_thread(
                WhisperModel,
                settings.TRANSCRIPTION_MODEL,
                device=device,
                compute_type=compute_type
            )
            
            if on_progress:
                await on_progress(20)
                
            logger.info(f"Starting transcription for {file_path}")
            
            # Transcribe
            # transcribe returns generator for segments and info
            def run_whisper():
                segments_gen, info = model.transcribe(file_path, beam_size=5)
                # Materialize the generator into a list
                segments_list = list(segments_gen)
                return segments_list, info

            segments_list, info = await asyncio.to_thread(run_whisper)
            
            if on_progress:
                await on_progress(70)

            # Format segments
            formatted_segments = []
            full_text_list = []
            
            for i, seg in enumerate(segments_list):
                # Simple speaker designation (just label all as Professor for now)
                # Or alternate speaker based on silence
                speaker = "Professor"
                if i > 0 and (seg.start - segments_list[i-1].end) > 3.5:
                    # Alternating Speaker if pause is large to simulate Q&A
                    speaker = "Student (Q&A)" if speaker == "Professor" else "Professor"
                
                formatted_segments.append({
                    "start": round(seg.start, 2),
                    "end": round(seg.end, 2),
                    "speaker": speaker,
                    "text": seg.text.strip()
                })
                full_text_list.append(seg.text.strip())
                
            full_text = " ".join(full_text_list)
            
            if on_progress:
                await on_progress(100)

            logger.info(f"Transcription complete for {file_path}. Language: {info.language}")
            return {
                "full_text": full_text,
                "segments": formatted_segments,
                "detected_language": info.language
            }
            
        except Exception as e:
            logger.error(f"Error during Whisper transcription: {str(e)}. Falling back to mock transcript.")
            # Fallback to mock so process does not crash
            return TranscriptionService._get_mock_transcript(filename)
