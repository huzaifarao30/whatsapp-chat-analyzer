"""
Pydantic schemas for request/response validation.
"""
from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


# ─── Session ──────────────────────────────────────────────────────────────────

class SessionCreate(BaseModel):
    filename: str
    chat_type: str = "group"


class SessionResponse(BaseModel):
    id: str
    filename: str
    chat_type: str
    total_messages: int
    total_participants: int
    start_date: Optional[datetime]
    end_date: Optional[datetime]
    duration_days: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Upload ───────────────────────────────────────────────────────────────────

class UploadResponse(BaseModel):
    session_id: str
    message: str
    status: str
    total_messages: int
    total_participants: int
    participants: List[str]


# ─── Dashboard ────────────────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_messages: int
    total_participants: int
    most_active_participant: str
    least_active_participant: str
    longest_message_sender: str
    longest_message_chars: int
    avg_message_length: float
    avg_response_time_minutes: Optional[float]
    total_links: int
    total_media: int
    total_deleted: int
    most_active_day: str
    most_active_hour: int
    chat_duration_days: int
    messages_per_day: float
    start_date: str
    end_date: str
    chat_type: str
    filename: str


# ─── Participant ──────────────────────────────────────────────────────────────

class ParticipantCard(BaseModel):
    name: str
    total_messages: int
    percentage: float
    avg_message_length: float
    longest_message: int
    total_words: int
    total_emojis: int
    total_links: int
    total_media: int
    total_deleted: int
    favorite_emoji: Optional[str]
    most_used_words: List[Dict[str, Any]]
    avg_reply_time_minutes: Optional[float]
    most_active_hour: Optional[int]
    most_active_weekday: Optional[str]
    ai_nickname: Optional[str]
    personality_summary: Optional[str]
    top_topics: List[str]

    class Config:
        from_attributes = True


# ─── Analytics ────────────────────────────────────────────────────────────────

class HeatmapEntry(BaseModel):
    day: str
    hour: int
    count: int


class ChartEntry(BaseModel):
    name: str
    value: float


class TimelineEntry(BaseModel):
    date: str
    messages: int
    participants: List[str]


class AnalyticsData(BaseModel):
    messages_per_day: List[ChartEntry]
    messages_per_hour: List[ChartEntry]
    messages_per_weekday: List[ChartEntry]
    messages_per_month: List[ChartEntry]
    messages_per_participant: List[ChartEntry]
    heatmap: List[HeatmapEntry]
    emoji_frequency: List[ChartEntry]
    word_frequency: List[ChartEntry]
    reply_time_comparison: List[ChartEntry]
    conversation_starters: List[ChartEntry]


# ─── Roasts ───────────────────────────────────────────────────────────────────

class RoastItem(BaseModel):
    participant: str
    roast: str
    emoji: str
    disclaimer: str = "Generated for entertainment based on observable chat patterns."


class RoastsResponse(BaseModel):
    roasts: List[RoastItem]
    group_roast: str
    disclaimer: str = "Generated for entertainment based on observable chat patterns."


# ─── Awards ───────────────────────────────────────────────────────────────────

class AwardItem(BaseModel):
    participant: str
    award_title: str
    award_description: str
    emoji: str
    reason: str
    disclaimer: str = "Generated for entertainment based on observable chat patterns."


class AwardsResponse(BaseModel):
    awards: List[AwardItem]
    disclaimer: str = "Generated for entertainment based on observable chat patterns."


# ─── Timeline ─────────────────────────────────────────────────────────────────

class TimelineMessage(BaseModel):
    timestamp: str
    sender: str
    content: str
    message_type: str


class TimelineResponse(BaseModel):
    messages: List[TimelineMessage]
    total: int
    page: int
    page_size: int


# ─── AI Insights ──────────────────────────────────────────────────────────────

class AIInsightResponse(BaseModel):
    group_summary: str
    personality_analysis: str
    conversation_highlights: str
    monthly_summary: str
    funny_observations: str
    relationship_dynamics: str
    disclaimer: str = "Generated for entertainment based on observable chat patterns."


# ─── Search ───────────────────────────────────────────────────────────────────

class SearchQuery(BaseModel):
    query: str
    search_type: str = "keyword"  # keyword, user, emoji, date
    session_id: str
    page: int = 1
    page_size: int = 20


class SearchResult(BaseModel):
    messages: List[TimelineMessage]
    total: int
    query: str


# ─── Export ───────────────────────────────────────────────────────────────────

class ExportRequest(BaseModel):
    include_roasts: bool = True
    include_awards: bool = True
    include_charts: bool = True
    include_profiles: bool = True
    include_ai_summary: bool = True


class ExportResponse(BaseModel):
    download_url: str
    filename: str
    size_bytes: int
