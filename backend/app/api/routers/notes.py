import logging
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from io import BytesIO

from app.core.database import get_db
from app.core.security import get_current_user
from app.models import User, Lecture, GeneratedNote
from app.schemas import GeneratedNoteResponse

router = APIRouter(prefix="/notes", tags=["notes"])
logger = logging.getLogger(__name__)

@router.get("/{lecture_id}", response_model=GeneratedNoteResponse)
async def get_notes(
    lecture_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve the generated markdown notes for a specific lecture."""
    # Check ownership
    stmt = select(Lecture).where(Lecture.id == lecture_id, Lecture.user_id == current_user.id)
    res = await db.execute(stmt)
    lecture = res.scalars().first()
    if not lecture:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lecture not found or access denied."
        )

    notes_stmt = select(GeneratedNote).where(GeneratedNote.lecture_id == lecture_id)
    notes_res = await db.execute(notes_stmt)
    note = notes_res.scalars().first()
    
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lecture notes are not generated yet or failed. Check job status."
        )
    return note

@router.get("/{lecture_id}/export")
async def export_notes(
    lecture_id: int,
    export_format: str = Query(default="markdown", alias="format", description="Export format: 'markdown' or 'pdf'"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Export generated lecture notes in Markdown file download or stylized printable HTML format."""
    # Ownership verification
    stmt = select(Lecture).where(Lecture.id == lecture_id, Lecture.user_id == current_user.id)
    res = await db.execute(stmt)
    lecture = res.scalars().first()
    if not lecture:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lecture not found"
        )
        
    notes_stmt = select(GeneratedNote).where(GeneratedNote.lecture_id == lecture_id)
    notes_res = await db.execute(notes_stmt)
    note = notes_res.scalars().first()
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notes not generated yet"
        )

    filename_safe = lecture.title.lower().replace(" ", "_")
    
    if export_format.lower() == "markdown":
        # Stream markdown file
        content = note.content
        buffer = BytesIO(content.encode("utf-8"))
        headers = {
            "Content-Disposition": f"attachment; filename={filename_safe}_notes.md"
        }
        return StreamingResponse(buffer, media_type="text/markdown", headers=headers)
        
    elif export_format.lower() == "pdf":
        # We output a beautifully styled, print-ready HTML page containing the notes.
        # When loaded in the browser, the user can press Ctrl+P / Cmd+P to save as PDF cleanly.
        # This is extremely robust and avoids broken python PDF generation binary dependencies.
        html_title = f"{lecture.title} - Lecture Notes"
        
        # Simple markdown to HTML parser snippet for basic rendering (headings, lists, bold)
        import re
        html_content = note.content
        
        # Basic conversions
        html_content = re.sub(r"^### (.*?)$", r"<h3>\1</h3>", html_content, flags=re.MULTILINE)
        html_content = re.sub(r"^## (.*?)$", r"<h2>\1</h2>", html_content, flags=re.MULTILINE)
        html_content = re.sub(r"^# (.*?)$", r"<h1>\1</h1>", html_content, flags=re.MULTILINE)
        html_content = re.sub(r"\*\*(.*?)\*\*", r"<strong>\1</strong>", html_content)
        html_content = re.sub(r"\*(.*?)\*", r"<em>\1</em>", html_content)
        # Blockquote (notes/warnings)
        html_content = re.sub(r"^> (.*?)$", r"<blockquote>\1</blockquote>", html_content, flags=re.MULTILINE)
        # Lists
        html_content = re.sub(r"^\* (.*?)$", r"<li>\1</li>", html_content, flags=re.MULTILINE)
        # Wrap consecutive <li> items in <ul>
        # (This is simplified, but sufficient for preview printing)
        
        printable_html = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>{html_title}</title>
    <style>
        body {{
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            line-height: 1.6;
            color: #1f2937;
            max-width: 800px;
            margin: 40px auto;
            padding: 0 20px;
        }}
        h1 {{
            font-size: 2.25rem;
            border-bottom: 2px solid #e5e7eb;
            padding-bottom: 0.5rem;
            color: #111827;
        }}
        h2 {{
            font-size: 1.75rem;
            color: #1f2937;
            margin-top: 2rem;
            border-bottom: 1px solid #e5e7eb;
            padding-bottom: 0.25rem;
        }}
        h3 {{
            font-size: 1.4rem;
            color: #374151;
            margin-top: 1.5rem;
        }}
        p, li {{
            font-size: 1.05rem;
            color: #4b5563;
        }}
        blockquote {{
            border-left: 4px solid #3b82f6;
            background-color: #eff6ff;
            padding: 12px 20px;
            margin: 20px 0;
            border-radius: 0 8px 8px 0;
        }}
        table {{
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }}
        th, td {{
            border: 1px solid #e5e7eb;
            padding: 10px 12px;
            text-align: left;
        }}
        th {{
            background-color: #f9fafb;
            font-weight: 600;
        }}
        pre, code {{
            background-color: #f3f4f6;
            font-family: SFMono-Regular, Consolas, "Liberation Mono", Menlo, monospace;
            font-size: 0.9em;
            border-radius: 4px;
        }}
        code {{
            padding: 2px 4px;
        }}
        pre {{
            padding: 16px;
            overflow-x: auto;
        }}
        @media print {{
            body {{
                margin: 20px;
                color: #000;
            }}
            .no-print {{
                display: none;
            }}
        }}
    </style>
</head>
<body>
    <div class="no-print" style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin-bottom: 30px; text-align: center;">
        <p style="margin: 0 0 10px 0; font-weight: 500;">Print Preview: This document is styled for printing.</p>
        <button onclick="window.print()" style="background-color: #2563eb; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 500; cursor: pointer;">
            Print / Save as PDF
        </button>
    </div>
    <main>
        <h1>{lecture.title}</h1>
        <p style="color: #6b7280; font-size: 0.95rem;">Generated by AI Lecture Notes Generator</p>
        <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 20px 0;">
        {html_content}
    </main>
</body>
</html>
"""
        return Response(content=printable_html, media_type="text/html")
        
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported export format. Supported: 'markdown', 'pdf'."
        )
