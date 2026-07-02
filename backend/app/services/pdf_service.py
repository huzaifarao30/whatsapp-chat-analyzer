"""
PDF report generator using ReportLab.
Generates a beautiful, multi-section PDF report.
"""
import io
import logging
import os
from datetime import datetime
from typing import Any, Dict, List, Optional

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch, cm
from reportlab.platypus import (
    Flowable,
    HRFlowable,
    Image,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

logger = logging.getLogger(__name__)

# ─── Color Palette ────────────────────────────────────────────────────────────
PRIMARY = colors.HexColor("#6C63FF")
SECONDARY = colors.HexColor("#FF6584")
ACCENT = colors.HexColor("#43E97B")
DARK = colors.HexColor("#1A1A2E")
LIGHT_BG = colors.HexColor("#F8F9FF")
TEXT_DARK = colors.HexColor("#2D2D2D")
TEXT_MUTED = colors.HexColor("#6B7280")
CARD_BG = colors.HexColor("#FFFFFF")


def _get_styles():
    """Return custom paragraph styles."""
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "CustomTitle",
        parent=styles["Title"],
        fontSize=28,
        textColor=PRIMARY,
        spaceAfter=6,
        fontName="Helvetica-Bold",
        alignment=TA_CENTER,
    )

    h1_style = ParagraphStyle(
        "CustomH1",
        parent=styles["Heading1"],
        fontSize=18,
        textColor=PRIMARY,
        spaceBefore=12,
        spaceAfter=6,
        fontName="Helvetica-Bold",
    )

    h2_style = ParagraphStyle(
        "CustomH2",
        parent=styles["Heading2"],
        fontSize=14,
        textColor=DARK,
        spaceBefore=8,
        spaceAfter=4,
        fontName="Helvetica-Bold",
    )

    body_style = ParagraphStyle(
        "CustomBody",
        parent=styles["Normal"],
        fontSize=10,
        textColor=TEXT_DARK,
        spaceAfter=4,
        leading=14,
    )

    muted_style = ParagraphStyle(
        "Muted",
        parent=styles["Normal"],
        fontSize=8,
        textColor=TEXT_MUTED,
        spaceAfter=2,
        fontName="Helvetica-Oblique",
    )

    roast_style = ParagraphStyle(
        "Roast",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#FF4757"),
        spaceAfter=4,
        leading=14,
        fontName="Helvetica-Oblique",
    )

    award_style = ParagraphStyle(
        "Award",
        parent=styles["Normal"],
        fontSize=11,
        textColor=colors.HexColor("#2ED573"),
        spaceAfter=4,
        fontName="Helvetica-Bold",
    )

    return {
        "title": title_style,
        "h1": h1_style,
        "h2": h2_style,
        "body": body_style,
        "muted": muted_style,
        "roast": roast_style,
        "award": award_style,
    }


def _stats_table(stats: Dict[str, Any]) -> Table:
    """Build a styled stats table."""
    data = [
        ["📊 Metric", "📈 Value"],
        ["Total Messages", f"{stats.get('total_messages', 0):,}"],
        ["Total Participants", str(stats.get("total_participants", 0))],
        ["Chat Duration", f"{stats.get('chat_duration_days', 0)} days"],
        ["Messages Per Day", str(stats.get("messages_per_day", 0))],
        ["Most Active Participant", stats.get("most_active_participant", "N/A")],
        ["Most Active Day", stats.get("most_active_day", "N/A")],
        ["Most Active Hour", f"{stats.get('most_active_hour', 0):02d}:00"],
        ["Average Message Length", f"{stats.get('avg_message_length', 0)} chars"],
        ["Total Links Shared", str(stats.get("total_links", 0))],
        ["Total Media Files", str(stats.get("total_media", 0))],
        ["Deleted Messages", str(stats.get("total_deleted", 0))],
        ["Chat Period", f"{stats.get('start_date', 'N/A')} → {stats.get('end_date', 'N/A')}"],
    ]

    table = Table(data, colWidths=[3.5 * inch, 3.5 * inch])
    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 11),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
            ("FONTSIZE", (0, 1), (-1, -1), 9),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [LIGHT_BG, CARD_BG]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
            ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#F3F4FF"), colors.white]),
        ])
    )
    return table


def _participant_table(participants: List[Dict[str, Any]]) -> Table:
    """Build a participant summary table."""
    data = [["👤 Name", "💬 Messages", "📊 %", "⏱ Avg Reply", "❤️ Emoji", "🏷 Nickname"]]
    for p in participants[:15]:
        data.append([
            p.get("name", "?")[:20],
            f"{p.get('total_messages', 0):,}",
            f"{p.get('percentage', 0)}%",
            f"{p.get('avg_reply_time_minutes', '?')} min" if p.get("avg_reply_time_minutes") else "—",
            p.get("favorite_emoji") or "—",
            (p.get("ai_nickname") or "—")[:20],
        ])

    table = Table(data, colWidths=[1.8*inch, 1.1*inch, 0.7*inch, 1*inch, 0.7*inch, 1.7*inch])
    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), SECONDARY),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 9),
            ("FONTSIZE", (0, 1), (-1, -1), 8),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [LIGHT_BG, CARD_BG]),
            ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#E5E7EB")),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ])
    )
    return table


def generate_pdf_report(
    output_path: str,
    session_id: str,
    filename: str,
    stats: Dict[str, Any],
    participants: List[Dict[str, Any]],
    roasts: List[Dict[str, Any]],
    awards: List[Dict[str, Any]],
    group_summary: str,
    insights: Dict[str, str],
    include_roasts: bool = True,
    include_awards: bool = True,
    include_profiles: bool = True,
    include_ai_summary: bool = True,
) -> str:
    """
    Generate a complete PDF report.

    Returns the output file path.
    """
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=1.5 * cm,
        leftMargin=1.5 * cm,
        topMargin=1.5 * cm,
        bottomMargin=1.5 * cm,
    )

    styles = _get_styles()
    story = []
    DISCLAIMER = "⚠️ All AI-generated content is for entertainment only, based on observable chat patterns. Not a factual psychological analysis."

    # ── Cover Page ─────────────────────────────────────────────────────────────
    story.append(Spacer(1, 0.8 * inch))
    story.append(Paragraph("🔥 ChatRoast AI", styles["title"]))
    story.append(Paragraph("WhatsApp Chat Analysis Report", styles["h2"]))
    story.append(Spacer(1, 0.2 * inch))
    story.append(HRFlowable(width="100%", thickness=2, color=PRIMARY))
    story.append(Spacer(1, 0.1 * inch))
    story.append(Paragraph(f"📁 File: {filename}", styles["body"]))
    story.append(Paragraph(f"📅 Generated: {datetime.now().strftime('%B %d, %Y at %H:%M')}", styles["body"]))
    story.append(Paragraph(f"🆔 Session: {session_id[:8]}...", styles["muted"]))
    story.append(Spacer(1, 0.5 * inch))

    # Quick stats row
    story.append(Paragraph("📊 Overview", styles["h1"]))
    story.append(_stats_table(stats))
    story.append(Spacer(1, 0.3 * inch))
    story.append(PageBreak())

    # ── Group Summary ──────────────────────────────────────────────────────────
    if include_ai_summary and group_summary:
        story.append(Paragraph("🤖 AI Group Summary", styles["h1"]))
        story.append(HRFlowable(width="100%", thickness=1, color=PRIMARY))
        story.append(Spacer(1, 0.1 * inch))
        story.append(Paragraph(group_summary, styles["body"]))
        story.append(Spacer(1, 0.15 * inch))
        story.append(Paragraph(DISCLAIMER, styles["muted"]))
        story.append(Spacer(1, 0.3 * inch))

    # ── Insights ───────────────────────────────────────────────────────────────
    if include_ai_summary and insights:
        story.append(Paragraph("💡 Conversation Insights", styles["h1"]))
        story.append(HRFlowable(width="100%", thickness=1, color=PRIMARY))
        story.append(Spacer(1, 0.1 * inch))

        insight_labels = {
            "conversation_highlights": "🌟 Highlights",
            "funny_observations": "😄 Funny Observations",
            "relationship_dynamics": "🤝 Group Dynamics",
            "monthly_summary": "📅 Monthly Summary",
        }

        for key, label in insight_labels.items():
            if key in insights:
                story.append(Paragraph(label, styles["h2"]))
                story.append(Paragraph(insights[key], styles["body"]))
                story.append(Spacer(1, 0.1 * inch))

        story.append(Paragraph(DISCLAIMER, styles["muted"]))
        story.append(PageBreak())

    # ── Participants ───────────────────────────────────────────────────────────
    if include_profiles and participants:
        story.append(Paragraph("👥 Participant Profiles", styles["h1"]))
        story.append(HRFlowable(width="100%", thickness=1, color=SECONDARY))
        story.append(Spacer(1, 0.15 * inch))
        story.append(_participant_table(participants))
        story.append(Spacer(1, 0.3 * inch))

        # Individual profiles
        for p in participants[:12]:
            story.append(Paragraph(f"👤 {p.get('name', '?')}", styles["h2"]))
            story.append(Paragraph(
                f"Nickname: {p.get('ai_nickname', 'N/A')} | "
                f"Messages: {p.get('total_messages', 0):,} ({p.get('percentage', 0)}%) | "
                f"Fav Emoji: {p.get('favorite_emoji', '—')}",
                styles["body"]
            ))
            if p.get("personality_summary"):
                story.append(Paragraph(f"🧠 {p['personality_summary']}", styles["body"]))
            top_words = ", ".join([w["word"] for w in p.get("most_used_words", [])[:6]])
            if top_words:
                story.append(Paragraph(f"🗣 Most used words: {top_words}", styles["muted"]))
            story.append(Spacer(1, 0.1 * inch))
            story.append(HRFlowable(width="80%", thickness=0.5, color=colors.HexColor("#E5E7EB")))
            story.append(Spacer(1, 0.1 * inch))

        story.append(PageBreak())

    # ── Awards ─────────────────────────────────────────────────────────────────
    if include_awards and awards:
        story.append(Paragraph("🏆 Wholesome Awards", styles["h1"]))
        story.append(HRFlowable(width="100%", thickness=1, color=ACCENT))
        story.append(Spacer(1, 0.15 * inch))

        for award in awards:
            story.append(Paragraph(
                f"{award.get('emoji', '🏆')} {award.get('award_title', 'Award')} → {award.get('participant', '?')}",
                styles["award"]
            ))
            story.append(Paragraph(award.get("award_description", ""), styles["body"]))
            story.append(Paragraph(f"Reason: {award.get('reason', '')}", styles["muted"]))
            story.append(Spacer(1, 0.1 * inch))

        story.append(Paragraph(DISCLAIMER, styles["muted"]))
        story.append(PageBreak())

    # ── Roasts ─────────────────────────────────────────────────────────────────
    if include_roasts and roasts:
        story.append(Paragraph("🔥 The Roast Session", styles["h1"]))
        story.append(HRFlowable(width="100%", thickness=1, color=SECONDARY))
        story.append(Spacer(1, 0.05 * inch))
        story.append(Paragraph(
            "⚠️ All roasts are playful & kind-hearted. Nothing here is meant to be hurtful.",
            styles["muted"]
        ))
        story.append(Spacer(1, 0.15 * inch))

        for roast in roasts:
            story.append(Paragraph(
                f"{roast.get('emoji', '🔥')} {roast.get('participant', '?')}",
                styles["h2"]
            ))
            story.append(Paragraph(f'"{roast.get("roast", "")}"', styles["roast"]))
            story.append(Spacer(1, 0.15 * inch))

        story.append(Paragraph(DISCLAIMER, styles["muted"]))

    # ── Footer ─────────────────────────────────────────────────────────────────
    story.append(Spacer(1, 0.5 * inch))
    story.append(HRFlowable(width="100%", thickness=1, color=PRIMARY))
    story.append(Spacer(1, 0.1 * inch))
    story.append(Paragraph(
        "Generated by ChatRoast AI 🔥 | github.com/chatroast-ai",
        styles["muted"]
    ))
    story.append(Paragraph(DISCLAIMER, styles["muted"]))

    doc.build(story)
    logger.info(f"PDF report generated: {output_path}")
    return output_path
