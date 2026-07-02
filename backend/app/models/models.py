"""
SQLAlchemy ORM models.
"""
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, DateTime, Text, Boolean, ForeignKey, JSON
from sqlalchemy.orm import relationship

from app.database.session import Base


class ChatSession(Base):
    """Represents an uploaded chat analysis session."""
    __tablename__ = "chat_sessions"

    id = Column(String, primary_key=True, index=True)
    filename = Column(String, nullable=False)
    chat_type = Column(String, default="group")  # 'personal' or 'group'
    total_messages = Column(Integer, default=0)
    total_participants = Column(Integer, default=0)
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    duration_days = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String, default="processing")  # processing, ready, error

    participants = relationship("Participant", back_populates="session", cascade="all, delete-orphan")
    messages = relationship("Message", back_populates="session", cascade="all, delete-orphan")
    ai_insights = relationship("AIInsight", back_populates="session", cascade="all, delete-orphan")


class Participant(Base):
    """Represents a chat participant."""
    __tablename__ = "participants"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(String, ForeignKey("chat_sessions.id"), nullable=False)
    name = Column(String, nullable=False)
    total_messages = Column(Integer, default=0)
    percentage = Column(Float, default=0.0)
    avg_message_length = Column(Float, default=0.0)
    longest_message = Column(Integer, default=0)
    total_words = Column(Integer, default=0)
    total_emojis = Column(Integer, default=0)
    total_links = Column(Integer, default=0)
    total_media = Column(Integer, default=0)
    total_deleted = Column(Integer, default=0)
    favorite_emoji = Column(String, nullable=True)
    most_used_words = Column(JSON, default=list)
    avg_reply_time_minutes = Column(Float, nullable=True)
    most_active_hour = Column(Integer, nullable=True)
    most_active_weekday = Column(String, nullable=True)
    ai_nickname = Column(String, nullable=True)
    personality_summary = Column(Text, nullable=True)
    top_topics = Column(JSON, default=list)

    session = relationship("ChatSession", back_populates="participants")


class Message(Base):
    """Represents a single chat message."""
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(String, ForeignKey("chat_sessions.id"), nullable=False)
    timestamp = Column(DateTime, nullable=False)
    sender = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    message_type = Column(String, default="text")  # text, media, link, deleted, system
    word_count = Column(Integer, default=0)
    char_count = Column(Integer, default=0)
    has_emoji = Column(Boolean, default=False)
    has_link = Column(Boolean, default=False)

    session = relationship("ChatSession", back_populates="messages")


class AIInsight(Base):
    """Stores AI-generated insights for a session."""
    __tablename__ = "ai_insights"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(String, ForeignKey("chat_sessions.id"), nullable=False)
    insight_type = Column(String, nullable=False)  # roast, award, summary, etc.
    participant_name = Column(String, nullable=True)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    session = relationship("ChatSession", back_populates="ai_insights")
