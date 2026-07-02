"""
Upload endpoint — parses WhatsApp .txt and stores in memory (no database).
"""
import logging
from fastapi import APIRouter, File, HTTPException, UploadFile
from app.parser.whatsapp_parser import parse_whatsapp_chat
from app.services.chat_service import process_upload
from app.config import settings

logger = logging.getLogger(__name__)
router = APIRouter()

ENCODINGS = ["utf-8", "utf-8-sig", "latin-1", "cp1252"]


@router.post("/upload")
async def upload_chat(file: UploadFile = File(...)):
    # Validate file type
    if not file.filename or not file.filename.lower().endswith(".txt"):
        raise HTTPException(400, "Only .txt WhatsApp export files are supported.")

    raw = await file.read()

    # Validate size
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if len(raw) > max_bytes:
        raise HTTPException(413, f"File too large. Maximum size is {settings.max_upload_size_mb}MB.")

    if not raw.strip():
        raise HTTPException(400, "The uploaded file is empty.")

    # Try multiple encodings
    content = None
    for enc in ENCODINGS:
        try:
            content = raw.decode(enc)
            break
        except (UnicodeDecodeError, LookupError):
            continue

    if content is None:
        raise HTTPException(422, "Could not decode the file. Make sure it's a valid WhatsApp export.")

    # Parse
    try:
        parsed = parse_whatsapp_chat(content)
    except Exception as e:
        logger.error(f"Parse error: {e}")
        raise HTTPException(422, f"Failed to parse chat: {str(e)}")

    if parsed.total_messages < 2:
        raise HTTPException(422, (
            "No messages found. Make sure you uploaded an exported WhatsApp chat (.txt). "
            "Export: Open chat → ⋮ → More → Export Chat → Without Media."
        ))

    # Store in memory
    session = process_upload(parsed, file.filename)

    return {
        "session_id": session.session_id,
        "message": f"Chat processed! {session.total_messages:,} messages analysed.",
        "status": "ready",
        "total_messages": session.total_messages,
        "total_participants": session.total_participants,
        "participants": session.participants,
    }
