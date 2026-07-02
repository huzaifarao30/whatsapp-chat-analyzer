"""
Tests for WhatsApp chat parser.
"""
import pytest
from datetime import datetime
from app.parser.whatsapp_parser import parse_whatsapp_chat, ParsedChat

SAMPLE_CHAT_ANDROID = """12/01/2024, 09:15:32 - Alice: Hello there!
12/01/2024, 09:16:01 - Bob: Hey! How are you?
12/01/2024, 09:16:45 - Alice: Good! Check this out 😂
12/01/2024, 09:17:00 - Bob: <Media omitted>
12/01/2024, 09:18:00 - Alice: This message was deleted
12/01/2024, 09:19:15 - Bob: https://example.com check this link"""

SAMPLE_CHAT_IOS = """[12/01/2024, 9:15 AM] Alice: Hello there!
[12/01/2024, 9:16 AM] Bob: Hey! How are you?
[12/01/2024, 9:17 AM] Alice: Good thanks 🎉"""


def test_parse_android_format():
    result = parse_whatsapp_chat(SAMPLE_CHAT_ANDROID)
    assert isinstance(result, ParsedChat)
    assert len(result.messages) > 0
    assert "Alice" in result.participants
    assert "Bob" in result.participants


def test_parse_detects_emojis():
    result = parse_whatsapp_chat(SAMPLE_CHAT_ANDROID)
    emoji_msgs = [m for m in result.messages if m.has_emoji]
    assert len(emoji_msgs) > 0


def test_parse_detects_links():
    result = parse_whatsapp_chat(SAMPLE_CHAT_ANDROID)
    link_msgs = [m for m in result.messages if m.has_link]
    assert len(link_msgs) > 0


def test_parse_detects_media():
    result = parse_whatsapp_chat(SAMPLE_CHAT_ANDROID)
    media_msgs = [m for m in result.messages if m.message_type == "media"]
    assert len(media_msgs) > 0


def test_parse_detects_deleted():
    result = parse_whatsapp_chat(SAMPLE_CHAT_ANDROID)
    deleted_msgs = [m for m in result.messages if m.message_type == "deleted"]
    assert len(deleted_msgs) > 0


def test_parse_ios_format():
    result = parse_whatsapp_chat(SAMPLE_CHAT_IOS)
    assert len(result.messages) > 0
    assert "Alice" in result.participants


def test_group_vs_personal():
    group_result = parse_whatsapp_chat(SAMPLE_CHAT_ANDROID)
    assert group_result.chat_type in ("group", "personal")


def test_empty_chat():
    result = parse_whatsapp_chat("")
    assert result.total_messages == 0
    assert result.participants == []
