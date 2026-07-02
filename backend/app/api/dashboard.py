"""Dashboard endpoint — reads pre-computed stats from memory store."""
from fastapi import APIRouter, HTTPException
from app.store.memory_store import get_session

router = APIRouter()


def _require_session(session_id: str):
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found. Please upload your chat again.")
    return s


@router.get("/dashboard/{session_id}")
def get_dashboard(session_id: str):
    s = _require_session(session_id)
    stats = dict(s.dashboard_stats)
    stats["filename"] = s.filename
    stats["chat_type"] = s.chat_type
    stats["start_date"] = s.start_date.strftime("%Y-%m-%d") if s.start_date else "—"
    stats["end_date"] = s.end_date.strftime("%Y-%m-%d") if s.end_date else "—"
    return stats
