"""Export endpoint — generates PDF report from memory store data."""
import os
import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.store.memory_store import get_session
from app.services.pdf_service import generate_pdf_report
from app.config import settings

router = APIRouter()
logger = logging.getLogger(__name__)


class ExportOptions(BaseModel):
    include_roasts: bool = True
    include_awards: bool = True
    include_charts: bool = True
    include_profiles: bool = True
    include_ai_summary: bool = True


@router.post("/export/{session_id}")
def export_report(session_id: str, options: ExportOptions):
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found. Please upload your chat again.")

    try:
        os.makedirs(settings.export_dir, exist_ok=True)
        filename_out = f"chatroast_{session_id[:8]}.pdf"
        output_path = os.path.join(settings.export_dir, filename_out)

        # Pull AI cached content (may be empty if AI not configured)
        ai = s.ai_cache
        roasts_data = ai.get("roasts", {})
        awards_data = ai.get("awards", {})
        insights_data = ai.get("insights", {})

        generate_pdf_report(
            output_path=output_path,
            session_id=session_id,
            filename=s.filename,
            stats={
                **s.dashboard_stats,
                "start_date": s.start_date.strftime("%Y-%m-%d") if s.start_date else "—",
                "end_date": s.end_date.strftime("%Y-%m-%d") if s.end_date else "—",
            },
            participants=s.participant_stats,
            roasts=roasts_data.get("roasts", []) if options.include_roasts else [],
            awards=awards_data.get("awards", []) if options.include_awards else [],
            group_summary=insights_data.get("group_summary", "") if options.include_ai_summary else "",
            insights={
                "conversation_highlights": insights_data.get("conversation_highlights", ""),
                "funny_observations": insights_data.get("funny_observations", ""),
                "relationship_dynamics": insights_data.get("relationship_dynamics", ""),
                "monthly_summary": insights_data.get("monthly_summary", ""),
            } if options.include_ai_summary else {},
            include_roasts=options.include_roasts,
            include_awards=options.include_awards,
            include_profiles=options.include_profiles,
            include_ai_summary=options.include_ai_summary,
        )

        size = os.path.getsize(output_path) if os.path.exists(output_path) else 0
        return {
            "download_url": f"/exports/{filename_out}",
            "filename": filename_out,
            "size_bytes": size,
        }
    except Exception as e:
        logger.error(f"PDF export error: {e}", exc_info=True)
        raise HTTPException(500, f"Failed to generate PDF: {str(e)}")
