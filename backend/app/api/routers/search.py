import logging
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import or_

from app.core.database import get_db
from app.core.security import get_current_user
from app.models import User, Lecture, Transcript, Topic
from app.schemas import SearchResponse, SearchResult

router = APIRouter(prefix="/search", tags=["search"])
logger = logging.getLogger(__name__)

def generate_snippet(text: str, query: str, length: int = 150) -> str:
    """Helper to extract a text snippet surrounding the matched query string."""
    lower_text = text.lower()
    lower_query = query.lower()
    idx = lower_text.find(lower_query)
    
    if idx == -1:
        # Default snippet from the start
        return text[:length] + "..." if len(text) > length else text
        
    start = max(0, idx - (length // 2))
    end = min(len(text), idx + len(query) + (length // 2))
    
    snippet = text[start:end]
    prefix = "..." if start > 0 else ""
    suffix = "..." if end < len(text) else ""
    return f"{prefix}{snippet.strip()}{suffix}"

@router.get("/", response_model=SearchResponse)
async def search_lectures(
    query: str = Query(..., min_length=2, description="Search query string"),
    lecture_id: Optional[int] = Query(None, description="Limit search to a single lecture"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Search for words or concepts within lecture titles, audio transcripts, or detailed notes.
    Returns matched snippets.
    """
    results: List[SearchResult] = []
    
    # 1. Search in Lecture Titles
    lec_stmt = select(Lecture).where(
        Lecture.user_id == current_user.id,
        Lecture.title.ilike(f"%{query}%")
    )
    if lecture_id:
        lec_stmt = lec_stmt.where(Lecture.id == lecture_id)
        
    lec_res = await db.execute(lec_stmt)
    matching_lectures = lec_res.scalars().all()
    for lec in matching_lectures:
        results.append(SearchResult(
            lecture_id=lec.id,
            lecture_title=lec.title,
            match_type="title",
            matched_text=f"Lecture Title matches: '{lec.title}'"
        ))

    # 2. Search in Transcripts
    trans_stmt = select(Transcript).join(Lecture).where(
        Lecture.user_id == current_user.id,
        Transcript.full_text.ilike(f"%{query}%")
    ).options(selectinload(Transcript.lecture))
    
    if lecture_id:
        trans_stmt = trans_stmt.where(Transcript.lecture_id == lecture_id)
        
    trans_res = await db.execute(trans_stmt)
    matching_trans = trans_res.scalars().all()
    for trans in matching_trans:
        snippet = generate_snippet(trans.full_text, query)
        results.append(SearchResult(
            lecture_id=trans.lecture_id,
            lecture_title=trans.lecture.title,
            match_type="transcript",
            matched_text=snippet
        ))

    # 3. Search in Topics (Detailed Notes)
    top_stmt = select(Topic).join(Lecture).where(
        Lecture.user_id == current_user.id,
        or_(Topic.title.ilike(f"%{query}%"), Topic.content.ilike(f"%{query}%"))
    ).options(selectinload(Topic.lecture))
    
    if lecture_id:
        top_stmt = top_stmt.where(Topic.lecture_id == lecture_id)
        
    top_res = await db.execute(top_stmt)
    matching_topics = top_res.scalars().all()
    for top in matching_topics:
        match_location = "content"
        text_to_search = top.content
        if query.lower() in top.title.lower():
            match_location = "topic_title"
            text_to_search = f"Topic Title: {top.title}. Content preview: {top.content}"
            
        snippet = generate_snippet(text_to_search, query)
        results.append(SearchResult(
            lecture_id=top.lecture_id,
            lecture_title=top.lecture.title,
            match_type="notes",
            topic_id=top.id,
            topic_title=top.title,
            matched_text=snippet
        ))

    return SearchResponse(query=query, results=results)
