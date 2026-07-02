"""Timeline endpoint — paginated messages from memory store."""
from fastapi import APIRouter, HTTPException
from typing import Optional
from app.store.memory_store import get_session

router = APIRouter()


@router.get("/timeline/{session_id}")
def get_timeline(
    session_id: str,
    page: int = 1,
    page_size: int = 60,
    sender: Optional[str] = None,
    message_type: Optional[str] = None,
):
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found. Please upload your chat again.")

    msgs = s.messages

    # Filter
    if sender:
        msgs = [m for m in msgs if m["sender"].lower() == sender.lower()]
    if message_type:
        msgs = [m for m in msgs if m["message_type"] == message_type]

    total = len(msgs)
    start = (page - 1) * page_size
    end = start + page_size
    page_msgs = msgs[start:end]

    return {
        "messages": page_msgs,
        "total": total,
        "page": page,
        "page_size": page_size,
    }
