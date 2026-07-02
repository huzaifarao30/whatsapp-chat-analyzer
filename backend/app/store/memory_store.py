"""
In-memory session store — replaces the database entirely.
Chat data lives ONLY in RAM and is never written to disk.
When the server restarts, all sessions are cleared automatically.
This is the privacy-first approach for personal chat data.
"""
import logging
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)


@dataclass
class SessionStore:
    """Holds all data for one uploaded chat session."""
    session_id: str
    filename: str
    messages: List[Dict[str, Any]]          # raw message dicts
    participants: List[str]
    chat_type: str                           # "group" or "personal"
    start_date: Optional[datetime]
    end_date: Optional[datetime]
    total_messages: int
    total_participants: int
    dashboard_stats: Dict[str, Any] = field(default_factory=dict)
    analytics_data: Dict[str, Any] = field(default_factory=dict)
    participant_stats: List[Dict[str, Any]] = field(default_factory=list)
    ai_cache: Dict[str, Any] = field(default_factory=dict)  # roasts/awards/insights cache
    created_at: datetime = field(default_factory=datetime.utcnow)


# Global in-memory store: session_id → SessionStore
_sessions: Dict[str, SessionStore] = {}


def save_session(session: SessionStore) -> None:
    _sessions[session.session_id] = session
    logger.info(f"[{session.session_id}] Stored in memory ({len(_sessions)} active sessions)")


def get_session(session_id: str) -> Optional[SessionStore]:
    return _sessions.get(session_id)


def delete_session(session_id: str) -> None:
    if session_id in _sessions:
        del _sessions[session_id]
        logger.info(f"[{session_id}] Removed from memory")


def list_sessions() -> List[str]:
    return list(_sessions.keys())


def session_count() -> int:
    return len(_sessions)
