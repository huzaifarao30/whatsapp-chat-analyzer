"""
Roasts endpoint.
Generates AI roasts and caches them in the memory store.
If already generated, returns the cached version instantly.
"""
from fastapi import APIRouter, HTTPException
from app.store.memory_store import get_session
from app.ai import ai_service

router = APIRouter()

DISCLAIMER = "Generated for entertainment based on observable chat patterns. Not factual."


@router.get("/roasts/{session_id}")
def get_roasts(session_id: str):
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found. Please upload your chat again.")

    # Return cached version if already generated
    if "roasts" in s.ai_cache:
        return s.ai_cache["roasts"]

    # Build sample messages per person for richer prompts
    samples: dict = {}
    for p in s.participant_stats:
        name = p["name"]
        samples[name] = [
            m["content"] for m in s.messages
            if m["sender"] == name and m["message_type"] == "text"
        ][:5]

    roasts = ai_service.generate_roasts(s.participant_stats, samples)
    group_roast = ai_service.generate_group_roast(
        s.participants,
        s.total_messages,
        s.dashboard_stats.get("chat_duration_days", 1),
    )

    result = {
        "roasts": roasts,
        "group_roast": group_roast,
        "disclaimer": DISCLAIMER,
    }

    # Cache for the session lifetime
    s.ai_cache["roasts"] = result
    return result
