"""
Utility functions for the ChatRoast AI backend.
"""
import hashlib
import re
from typing import List


def truncate_text(text: str, max_length: int = 500) -> str:
    """Truncate text to max_length characters."""
    if len(text) <= max_length:
        return text
    return text[:max_length].rsplit(" ", 1)[0] + "..."


def sanitize_filename(filename: str) -> str:
    """Sanitize a filename for safe storage."""
    filename = re.sub(r"[^\w\-_\. ]", "_", filename)
    return filename.strip()


def format_duration_human(minutes: float) -> str:
    """Format minutes as human-readable duration."""
    if minutes < 60:
        return f"{minutes:.1f} min"
    hours = minutes / 60
    if hours < 24:
        return f"{hours:.1f} h"
    days = hours / 24
    return f"{days:.1f} days"


def chunk_list(lst: List, size: int) -> List[List]:
    """Split a list into chunks of `size`."""
    return [lst[i:i + size] for i in range(0, len(lst), size)]
