"""
WhatsApp Chat Parser.

Handles multiple WhatsApp export formats:
- Android: [DD/MM/YYYY, HH:MM:SS] Sender: Message
- iOS:     [DD/MM/YYYY, HH:MM] Sender: Message
- 24h/12h clock variants
- System messages (encryption notice, group events)
- Deleted messages
- Media omitted placeholders
"""
import logging
import re
from dataclasses import dataclass, field
from datetime import datetime
from typing import Dict, List, Optional, Tuple

import emoji

logger = logging.getLogger(__name__)


@dataclass
class ParsedMessage:
    """A single parsed WhatsApp message."""
    timestamp: datetime
    sender: str
    content: str
    message_type: str = "text"  # text | media | link | deleted | system
    word_count: int = 0
    char_count: int = 0
    has_emoji: bool = False
    has_link: bool = False
    emojis: List[str] = field(default_factory=list)
    links: List[str] = field(default_factory=list)


@dataclass
class ParsedChat:
    """The result of parsing a WhatsApp export file."""
    messages: List[ParsedMessage]
    participants: List[str]
    chat_type: str  # "personal" | "group"
    start_date: Optional[datetime]
    end_date: Optional[datetime]
    total_messages: int
    parse_errors: int


# Regex patterns for WhatsApp export formats
PATTERNS = [
    # Android 24h: [01/01/2023, 14:30:00] Sender: Message
    re.compile(
        r"^\[?(\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4}),\s*(\d{1,2}:\d{2}(?::\d{2})?)\s*(?:AM|PM)?\]?\s*-?\s*([^:]+?):\s*(.*)",
        re.IGNORECASE,
    ),
    # iOS 12h: [1/1/23, 2:30 PM] Sender: Message
    re.compile(
        r"^\[(\d{1,2}/\d{1,2}/\d{2,4}),\s*(\d{1,2}:\d{2}\s*(?:AM|PM)?)\]\s*([^:]+?):\s*(.*)",
        re.IGNORECASE,
    ),
    # Legacy: 01/01/2023 14:30 - Sender: Message
    re.compile(
        r"^(\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4})\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\s+-\s+([^:]+?):\s+(.*)",
        re.IGNORECASE,
    ),
]

DATE_FORMATS = [
    "%d/%m/%Y %H:%M:%S",
    "%d/%m/%Y %H:%M",
    "%d/%m/%y %H:%M:%S",
    "%d/%m/%y %H:%M",
    "%m/%d/%Y %H:%M:%S",
    "%m/%d/%Y %H:%M",
    "%m/%d/%y %H:%M:%S",
    "%m/%d/%y %H:%M",
    "%d-%m-%Y %H:%M:%S",
    "%d-%m-%Y %H:%M",
    "%d.%m.%Y %H:%M:%S",
    "%d.%m.%Y %H:%M",
    "%d/%m/%Y %I:%M %p",
    "%d/%m/%y %I:%M %p",
    "%m/%d/%Y %I:%M %p",
    "%m/%d/%y %I:%M %p",
    "%d/%m/%Y %I:%M:%S %p",
    "%d/%m/%y %I:%M:%S %p",
]

URL_PATTERN = re.compile(
    r"https?://[^\s<>\"{}|\\^`\[\]]+"
)

DELETED_PATTERNS = [
    "this message was deleted",
    "you deleted this message",
    "message deleted",
    "<media omitted>",
]

MEDIA_PATTERNS = [
    "<media omitted>",
    "image omitted",
    "video omitted",
    "audio omitted",
    "document omitted",
    "gif omitted",
    "sticker omitted",
    "contact card omitted",
    "location: https",
    "live location shared",
    "poll:",
]

SYSTEM_PATTERNS = [
    "messages and calls are end-to-end encrypted",
    "changed the subject",
    "changed this group",
    "added",
    "removed",
    "left",
    "created group",
    "changed the group icon",
    "pinned a message",
    "joined using this group",
    "you were added",
]


def _parse_datetime(date_str: str, time_str: str) -> Optional[datetime]:
    """Try multiple date/time formats to parse a timestamp."""
    combined = f"{date_str.strip()} {time_str.strip()}"
    combined = re.sub(r"\s+", " ", combined).strip()

    for fmt in DATE_FORMATS:
        try:
            return datetime.strptime(combined, fmt)
        except ValueError:
            continue
    return None


def _detect_message_type(content: str) -> str:
    """Classify the message type."""
    lower = content.lower().strip()

    for pattern in DELETED_PATTERNS:
        if pattern in lower:
            return "deleted"

    for pattern in MEDIA_PATTERNS:
        if pattern in lower:
            return "media"

    for pattern in SYSTEM_PATTERNS:
        if pattern in lower:
            return "system"

    if URL_PATTERN.search(content):
        return "link"

    return "text"


def _extract_emojis(text: str) -> List[str]:
    """Extract all emojis from text."""
    return [char["emoji"] for char in emoji.emoji_list(text)]


def _classify_chat_type(participants: List[str]) -> str:
    """Determine if personal or group chat."""
    return "personal" if len(participants) <= 2 else "group"


def parse_whatsapp_chat(raw_text: str) -> ParsedChat:
    """
    Parse raw WhatsApp chat export text into structured data.

    Args:
        raw_text: The raw text content of a WhatsApp .txt export.

    Returns:
        ParsedChat with all extracted messages and metadata.
    """
    messages: List[ParsedMessage] = []
    participants_set: set = set()
    parse_errors = 0
    current_message: Optional[ParsedMessage] = None

    lines = raw_text.splitlines()
    logger.info(f"Parsing {len(lines)} lines...")

    for line in lines:
        line = line.strip()
        if not line:
            continue

        matched = False
        for pattern in PATTERNS:
            m = pattern.match(line)
            if m:
                # Save previous message
                if current_message:
                    messages.append(current_message)

                date_str, time_str, sender, content = (
                    m.group(1),
                    m.group(2),
                    m.group(3).strip(),
                    m.group(4).strip(),
                )

                timestamp = _parse_datetime(date_str, time_str)
                if not timestamp:
                    parse_errors += 1
                    matched = True
                    break

                msg_type = _detect_message_type(content)
                extracted_emojis = _extract_emojis(content)
                links = URL_PATTERN.findall(content)
                words = content.split() if msg_type == "text" else []

                if msg_type not in ("system", "deleted"):
                    participants_set.add(sender)

                current_message = ParsedMessage(
                    timestamp=timestamp,
                    sender=sender,
                    content=content,
                    message_type=msg_type,
                    word_count=len(words),
                    char_count=len(content),
                    has_emoji=bool(extracted_emojis),
                    has_link=bool(links),
                    emojis=extracted_emojis,
                    links=links,
                )
                matched = True
                break

        if not matched and current_message:
            # Continuation of previous message (multi-line)
            current_message.content += "\n" + line
            current_message.word_count += len(line.split())
            current_message.char_count += len(line)
            new_emojis = _extract_emojis(line)
            current_message.emojis.extend(new_emojis)
            if new_emojis:
                current_message.has_emoji = True
            new_links = URL_PATTERN.findall(line)
            current_message.links.extend(new_links)
            if new_links:
                current_message.has_link = True

    # Append last message
    if current_message:
        messages.append(current_message)

    participants = sorted(list(participants_set))
    chat_type = _classify_chat_type(participants)

    start_date = messages[0].timestamp if messages else None
    end_date = messages[-1].timestamp if messages else None

    logger.info(
        f"Parsed {len(messages)} messages, {len(participants)} participants, {parse_errors} errors."
    )

    return ParsedChat(
        messages=messages,
        participants=participants,
        chat_type=chat_type,
        start_date=start_date,
        end_date=end_date,
        total_messages=len(messages),
        parse_errors=parse_errors,
    )
