"""AI Insights endpoint — generates group insights, cached in memory."""
from fastapi import APIRouter, HTTPException
from app.store.memory_store import get_session
from app.ai import ai_service

router = APIRouter()

DISCLAIMER = "Generated for entertainment based on observable chat patterns. Not factual."


@router.get("/insights/{session_id}")
def get_insights(session_id: str):
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found. Please upload your chat again.")

    if "insights" in s.ai_cache:
        return s.ai_cache["insights"]

    stats = s.dashboard_stats
    top_words = [w["name"] for w in s.analytics_data.get("word_frequency", [])[:10]]
    sample_msgs = [
        m["content"] for m in s.messages
        if m["message_type"] == "text"
    ][:10]

    group_summary = ai_service.generate_group_summary(
        participants=s.participants,
        total_messages=s.total_messages,
        duration_days=stats.get("chat_duration_days", 1),
        most_active=stats.get("most_active_participant", ""),
        top_topics=top_words,
        sample_messages=sample_msgs,
    )

    insights = ai_service.generate_conversation_insights(
        participant_stats=s.participant_stats,
        analytics=s.analytics_data,
        duration_days=stats.get("chat_duration_days", 1),
        total_messages=s.total_messages,
    )

    personalities = ai_service.generate_personality_summaries(s.participant_stats)
    nicknames = ai_service.generate_nicknames(s.participant_stats)

    # Cache personalities/nicknames so participants page can use them too
    s.ai_cache["personalities"] = personalities
    s.ai_cache["nicknames"] = nicknames

    result = {
        "group_summary": group_summary,
        "conversation_highlights": insights.get("conversation_highlights", ""),
        "funny_observations": insights.get("funny_observations", ""),
        "relationship_dynamics": insights.get("relationship_dynamics", ""),
        "monthly_summary": insights.get("monthly_summary", ""),
        "personality_analysis": "\n\n".join(
            f"**{name}:** {text}" for name, text in personalities.items()
        ),
        "disclaimer": DISCLAIMER,
    }

    s.ai_cache["insights"] = result
    return result
