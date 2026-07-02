"""Participants endpoint — reads participant stats from memory store."""
from fastapi import APIRouter, HTTPException
from app.store.memory_store import get_session

router = APIRouter()


@router.get("/participants/{session_id}")
def get_participants(session_id: str):
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found. Please upload your chat again.")

    # Enrich with any cached AI data
    ai = s.ai_cache
    personalities = ai.get("personalities", {})
    nicknames = ai.get("nicknames", {})

    result = []
    for p in s.participant_stats:
        name = p["name"]
        enriched = dict(p)
        enriched["personality_summary"] = personalities.get(name, None)
        enriched["ai_nickname"] = nicknames.get(name, None)
        result.append(enriched)

    return result
