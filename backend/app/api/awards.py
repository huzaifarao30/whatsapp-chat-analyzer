"""Awards endpoint — generates wholesome awards, cached in memory."""
from fastapi import APIRouter, HTTPException
from app.store.memory_store import get_session
from app.ai import ai_service

router = APIRouter()

DISCLAIMER = "Generated for entertainment based on observable chat patterns. Not factual."


@router.get("/awards/{session_id}")
def get_awards(session_id: str):
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found. Please upload your chat again.")

    if "awards" in s.ai_cache:
        return s.ai_cache["awards"]

    awards = ai_service.generate_awards(s.participant_stats, s.analytics_data)

    result = {"awards": awards, "disclaimer": DISCLAIMER}
    s.ai_cache["awards"] = result
    return result
