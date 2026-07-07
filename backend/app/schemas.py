from datetime import datetime
from typing import List, Optional, Any
from pydantic import BaseModel, EmailStr, Field

# --- AUTH SCHEMAS ---

class UserBase(BaseModel):
    email: EmailStr

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)

class UserResponse(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    user_id: Optional[int] = None


# --- TRANSCRIPT SCHEMAS ---

class TranscriptResponse(BaseModel):
    id: int
    lecture_id: int
    full_text: str
    segments: Optional[List[Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- PROCESSING JOB SCHEMAS ---

class ProcessingJobResponse(BaseModel):
    id: int
    lecture_id: int
    step: str
    progress: int
    error_message: Optional[str] = None
    updated_at: datetime

    class Config:
        from_attributes = True


# --- TOPIC SCHEMAS ---

class TopicResponse(BaseModel):
    id: int
    lecture_id: int
    title: str
    content: str
    start_time: Optional[float] = None
    end_time: Optional[float] = None
    section_hierarchy: Optional[Any] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- SUMMARY SCHEMAS ---

class SummaryResponse(BaseModel):
    id: int
    lecture_id: int
    brief_summary: str
    key_takeaways: Optional[List[str]] = None
    exam_questions: Optional[List[dict]] = None
    flashcards: Optional[List[dict]] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- GENERATED NOTE SCHEMAS ---

class GeneratedNoteResponse(BaseModel):
    id: int
    lecture_id: int
    content: str
    study_materials: Optional[Any] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- LECTURE SCHEMAS ---

class LectureBase(BaseModel):
    title: str

class LectureResponse(LectureBase):
    id: int
    file_path: str
    duration: Optional[float] = None
    status: str
    user_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class LectureDetailResponse(LectureResponse):
    transcript: Optional[TranscriptResponse] = None
    generated_notes: Optional[GeneratedNoteResponse] = None
    topics: List[TopicResponse] = []
    summaries: Optional[SummaryResponse] = None
    processing_jobs: List[ProcessingJobResponse] = []

    class Config:
        from_attributes = True


# --- SEARCH SCHEMAS ---

class SearchResult(BaseModel):
    lecture_id: int
    lecture_title: str
    match_type: str  # "title", "content", "transcript"
    topic_id: Optional[int] = None
    topic_title: Optional[str] = None
    matched_text: str

class SearchResponse(BaseModel):
    query: str
    results: List[SearchResult]
