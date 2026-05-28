from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy import ForeignKey, String, Text, Integer, Float, JSON, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base

class User(Base):
    __tablename__ = "users"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    
    lectures: Mapped[List["Lecture"]] = relationship(back_populates="user", cascade="all, delete-orphan")

class Lecture(Base):
    __tablename__ = "lectures"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    file_path: Mapped[str] = mapped_column(String(512), nullable=False)
    duration: Mapped[Optional[float]] = mapped_column(Float, nullable=True) # duration in seconds
    status: Mapped[str] = mapped_column(String(50), default="PENDING") # PENDING, TRANSCRIBING, ANALYZING, COMPLETED, FAILED
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    
    user: Mapped["User"] = relationship(back_populates="lectures")
    transcript: Mapped[Optional["Transcript"]] = relationship(back_populates="lecture", uselist=False, cascade="all, delete-orphan")
    generated_notes: Mapped[Optional["GeneratedNote"]] = relationship(back_populates="lecture", uselist=False, cascade="all, delete-orphan")
    topics: Mapped[List["Topic"]] = relationship(back_populates="lecture", cascade="all, delete-orphan")
    summaries: Mapped[Optional["Summary"]] = relationship(back_populates="lecture", uselist=False, cascade="all, delete-orphan")
    processing_jobs: Mapped[List["ProcessingJob"]] = relationship(back_populates="lecture", cascade="all, delete-orphan")

class Transcript(Base):
    __tablename__ = "transcripts"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    lecture_id: Mapped[int] = mapped_column(ForeignKey("lectures.id", ondelete="CASCADE"), unique=True, nullable=False)
    full_text: Mapped[str] = mapped_column(Text, nullable=False)
    segments: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True) # List of segment details
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    
    lecture: Mapped["Lecture"] = relationship(back_populates="transcript")

class ProcessingJob(Base):
    __tablename__ = "processing_jobs"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    lecture_id: Mapped[int] = mapped_column(ForeignKey("lectures.id", ondelete="CASCADE"), nullable=False)
    step: Mapped[str] = mapped_column(String(50)) # UPLOAD, TRANSCRIBE, ANALYZE, COMPLETED, FAILED
    progress: Mapped[int] = mapped_column(Integer, default=0)
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    
    lecture: Mapped["Lecture"] = relationship(back_populates="processing_jobs")

class GeneratedNote(Base):
    __tablename__ = "generated_notes"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    lecture_id: Mapped[int] = mapped_column(ForeignKey("lectures.id", ondelete="CASCADE"), unique=True, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False) # detailed markdown lecture notes
    study_materials: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True) # optional quiz, etc.
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    
    lecture: Mapped["Lecture"] = relationship(back_populates="generated_notes")

class Topic(Base):
    __tablename__ = "topics"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    lecture_id: Mapped[int] = mapped_column(ForeignKey("lectures.id", ondelete="CASCADE"), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False) # detailed sub-topic notes
    start_time: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    end_time: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    section_hierarchy: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True) # e.g. { "module": "Module 1", "parent_topic": "..." }
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    
    lecture: Mapped["Lecture"] = relationship(back_populates="topics")

class Summary(Base):
    __tablename__ = "summaries"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    lecture_id: Mapped[int] = mapped_column(ForeignKey("lectures.id", ondelete="CASCADE"), unique=True, nullable=False)
    brief_summary: Mapped[str] = mapped_column(Text, nullable=False)
    key_takeaways: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True) # JSON list
    exam_questions: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True) # JSON list
    flashcards: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True) # JSON list of {question, answer}
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    
    lecture: Mapped["Lecture"] = relationship(back_populates="summaries")
