"""
Tests for analytics engine.
"""
import pytest
from datetime import datetime
from app.parser.whatsapp_parser import ParsedMessage, ParsedChat
from app.analytics.chat_analytics import ChatAnalytics

def make_message(sender: str, content: str, hour: int = 10, day: int = 1, month: int = 1) -> ParsedMessage:
    return ParsedMessage(
        timestamp=datetime(2024, month, day, hour, 0, 0),
        sender=sender,
        content=content,
        message_type="text",
        word_count=len(content.split()),
        char_count=len(content),
        has_emoji=False,
        has_link=False,
        emojis=[],
        links=[],
    )

@pytest.fixture
def sample_chat():
    messages = [
        make_message("Alice", "Hello everyone!", hour=9, day=1),
        make_message("Bob", "Hey there!", hour=9, day=1),
        make_message("Alice", "How is everyone doing today?", hour=10, day=1),
        make_message("Charlie", "Great thanks!", hour=10, day=1),
        make_message("Bob", "Doing well!", hour=11, day=1),
        make_message("Alice", "Cool cool cool", hour=14, day=2),
        make_message("Charlie", "What are we doing tonight?", hour=18, day=2),
        make_message("Bob", "Movie night!", hour=19, day=2),
    ]
    return ParsedChat(
        messages=messages,
        participants=["Alice", "Bob", "Charlie"],
        chat_type="group",
        start_date=datetime(2024, 1, 1),
        end_date=datetime(2024, 1, 2),
        total_messages=len(messages),
        parse_errors=0,
    )


def test_dashboard_stats(sample_chat):
    analytics = ChatAnalytics(sample_chat)
    stats = analytics.get_dashboard_stats()
    assert stats["total_messages"] == 8
    assert stats["total_participants"] == 3
    assert "most_active_participant" in stats
    assert stats["chat_duration_days"] >= 1


def test_participant_stats(sample_chat):
    analytics = ChatAnalytics(sample_chat)
    participants = analytics.get_participant_stats()
    assert len(participants) == 3
    alice = next(p for p in participants if p["name"] == "Alice")
    assert alice["total_messages"] == 3


def test_messages_per_hour(sample_chat):
    analytics = ChatAnalytics(sample_chat)
    hourly = analytics.get_messages_per_hour()
    assert len(hourly) == 24


def test_messages_per_weekday(sample_chat):
    analytics = ChatAnalytics(sample_chat)
    weekday = analytics.get_messages_per_weekday()
    assert len(weekday) == 7


def test_word_frequency(sample_chat):
    analytics = ChatAnalytics(sample_chat)
    words = analytics.get_word_frequency()
    assert isinstance(words, list)
