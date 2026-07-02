"""Analytics endpoint — returns all chart data from memory store."""
from fastapi import APIRouter, HTTPException
from app.store.memory_store import get_session

router = APIRouter()


@router.get("/analytics/{session_id}")
def get_analytics(session_id: str):
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found. Please upload your chat again.")
    return s.analytics_data
