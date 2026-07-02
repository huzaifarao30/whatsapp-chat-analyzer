"""Search endpoint — searches messages in memory."""
from fastapi import APIRouter, HTTPException
from typing import Optional
from app.store.memory_store import get_session

router = APIRouter()


@router.get("/search/{session_id}")
def search_messages(
    session_id: str,
    q: str = "",
    search_type: str = "keyword",
    page: int = 1,
    page_size: int = 20,
):
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found. Please upload your chat again.")

    if not q.strip():
        return {"messages": [], "total": 0, "query": q, "search_type": search_type}

    query = q.strip().lower()
    msgs = s.messages

    if search_type == "keyword":
        matched = [m for m in msgs if query in m["content"].lower()]
    elif search_type == "user":
        matched = [m for m in msgs if query in m["sender"].lower()]
    elif search_type == "emoji":
        matched = [m for m in msgs if q in m["content"]]
    elif search_type == "date":
        matched = [m for m in msgs if m["timestamp"].startswith(q)]
    else:
        matched = [m for m in msgs if query in m["content"].lower()]

    total = len(matched)
    start = (page - 1) * page_size
    page_msgs = matched[start: start + page_size]

    return {
        "messages": page_msgs,
        "total": total,
        "query": q,
        "search_type": search_type,
        "page": page,
    }
