import os
import shutil
import logging
from typing import Optional
from fastapi import UploadFile
from pydub import AudioSegment
from app.core.config import settings

logger = logging.getLogger(__name__)

class StorageService:
    @staticmethod
    def get_file_path(lecture_id: int, filename: str) -> str:
        """Generate a secure, structured path for the uploaded file."""
        # Sanitize filename
        safe_filename = "".join(c for c in filename if c.isalnum() or c in (".", "_", "-")).strip()
        filename_prefix = f"lecture_{lecture_id}_"
        return os.path.join(settings.UPLOAD_DIR, f"{filename_prefix}{safe_filename}")

    @staticmethod
    async def save_file(lecture_id: int, file: UploadFile) -> str:
        """Save upload file to local disk storage."""
        file_path = StorageService.get_file_path(lecture_id, file.filename)
        
        # Write file in chunks to avoid high RAM usage for large files
        try:
            with open(file_path, "wb") as buffer:
                while True:
                    chunk = await file.read(1024 * 1024)  # 1MB chunk
                    if not chunk:
                        break
                    buffer.write(chunk)
            
            logger.info(f"File saved successfully at {file_path}")
            return file_path
        except Exception as e:
            logger.error(f"Error saving file: {str(e)}")
            if os.path.exists(file_path):
                os.remove(file_path)
            raise e

    @staticmethod
    def get_audio_duration(file_path: str) -> Optional[float]:
        """Determine audio duration in seconds using pydub. Falls back to None if error occurs."""
        try:
            # pydub can parse mp3, wav, m4a, mp4 depending on ffmpeg availability
            audio = AudioSegment.from_file(file_path)
            duration_secs = len(audio) / 1000.0
            return duration_secs
        except Exception as e:
            logger.warning(f"Could not read audio duration for {file_path}: {str(e)}. Falling back to None.")
            return None

    @staticmethod
    def delete_file(file_path: str) -> bool:
        """Delete local audio file."""
        try:
            if file_path and os.path.exists(file_path):
                os.remove(file_path)
                logger.info(f"Deleted file at {file_path}")
                return True
        except Exception as e:
            logger.error(f"Failed to delete file {file_path}: {str(e)}")
        return False
