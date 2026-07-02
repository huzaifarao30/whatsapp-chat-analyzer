"""
Chat service — orchestrates parsing, analytics, and in-memory storage.
No database. All data stays in RAM and is never written to disk.
"""
import logging
import uuid
from typing import Any, Dict, List

from app.analytics.chat_analytics import ChatAnalytics
from app.parser.whatsapp_parser import ParsedChat
from app.store.memory_store import SessionStore, save_session

logger = logging.getLogger(__name__)


def process_upload(parsed_chat: ParsedChat, filename: str) -> SessionStore:
    """
    Takes a parsed chat and stores everything in memory.
    Returns the SessionStore (which contains the session_id).
    """
    session_id = str(uuid.uuid4())
    logger.info(f"[{session_id}] Processing upload: {filename}")

    # Compute all analytics up-front (fast, in-memory)
    analytics = ChatAnalytics(parsed_chat)

    dashboard_stats = analytics.get_dashboard_stats()
    analytics_data = analytics.get_all_analytics()
    participant_stats = analytics.get_participant_stats()

    # Convert messages to plain dicts for easy JSON serialisation later
    messages = [
        {
            "timestamp": msg.timestamp.isoformat(),
            "sender": msg.sender,
            "content": msg.content,
            "message_type": msg.message_type,
            "word_count": msg.word_count,
            "char_count": msg.char_count,
            "has_emoji": msg.has_emoji,
            "has_link": msg.has_link,
        }
        for msg in parsed_chat.messages
    ]

    session = SessionStore(
        session_id=session_id,
        filename=filename,
        messages=messages,
        participants=parsed_chat.participants,
        chat_type=parsed_chat.chat_type,
        start_date=parsed_chat.start_date,
        end_date=parsed_chat.end_date,
        total_messages=parsed_chat.total_messages,
        total_participants=len(parsed_chat.participants),
        dashboard_stats=dashboard_stats,
        analytics_data=analytics_data,
        participant_stats=participant_stats,
        ai_cache={},
    )

    save_session(session)
    logger.info(f"[{session_id}] Stored {len(messages)} messages in memory.")
    return session
