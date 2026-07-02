"""
Core analytics engine for WhatsApp chat data.
Computes all statistics from parsed messages.
"""
import logging
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

import pandas as pd

from app.parser.whatsapp_parser import ParsedChat, ParsedMessage

logger = logging.getLogger(__name__)

WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

STOP_WORDS = {
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
    "of", "with", "by", "from", "is", "are", "was", "were", "be", "been",
    "have", "has", "had", "do", "does", "did", "will", "would", "could",
    "should", "may", "might", "can", "i", "you", "he", "she", "it", "we",
    "they", "me", "him", "her", "us", "them", "my", "your", "his", "its",
    "our", "their", "this", "that", "these", "those", "what", "which",
    "who", "whom", "when", "where", "why", "how", "all", "any", "both",
    "each", "few", "more", "most", "other", "some", "such", "no", "not",
    "only", "own", "same", "than", "too", "very", "just", "so", "up",
    "if", "into", "then", "there", "about", "out", "as", "also", "its",
    "yes", "no", "ok", "okay", "yeah", "yep", "nope", "bro", "lol",
    "omitted", "media", "deleted", "message",
}


class ChatAnalytics:
    """Computes all analytics metrics for a parsed chat."""

    def __init__(self, parsed_chat: ParsedChat):
        self.chat = parsed_chat
        self.messages = parsed_chat.messages
        self.participants = parsed_chat.participants
        self._df: Optional[pd.DataFrame] = None
        self._build_dataframe()

    def _build_dataframe(self) -> None:
        """Convert messages to pandas DataFrame for fast analytics."""
        records = []
        for msg in self.messages:
            records.append({
                "timestamp": msg.timestamp,
                "sender": msg.sender,
                "content": msg.content,
                "message_type": msg.message_type,
                "word_count": msg.word_count,
                "char_count": msg.char_count,
                "has_emoji": msg.has_emoji,
                "has_link": msg.has_link,
                "emojis": msg.emojis,
                "links": msg.links,
                "hour": msg.timestamp.hour,
                "weekday": msg.timestamp.weekday(),
                "weekday_name": WEEKDAY_NAMES[msg.timestamp.weekday()],
                "date": msg.timestamp.date(),
                "month": msg.timestamp.strftime("%Y-%m"),
                "year_week": msg.timestamp.strftime("%Y-W%U"),
            })
        self._df = pd.DataFrame(records)
        if not self._df.empty:
            self._df["timestamp"] = pd.to_datetime(self._df["timestamp"])

    # ─── Dashboard Stats ──────────────────────────────────────────────────────

    def get_dashboard_stats(self) -> Dict[str, Any]:
        """Compute high-level dashboard statistics."""
        df = self._df
        if df is None or df.empty:
            return {}

        real_msgs = df[df["message_type"].isin(["text", "link"])]
        msg_counts = df.groupby("sender").size()
        most_active = msg_counts.idxmax() if not msg_counts.empty else "N/A"
        least_active = msg_counts.idxmin() if not msg_counts.empty else "N/A"

        # Longest message
        text_msgs = df[df["message_type"] == "text"]
        if not text_msgs.empty:
            longest_idx = text_msgs["char_count"].idxmax()
            longest_sender = text_msgs.loc[longest_idx, "sender"]
            longest_chars = int(text_msgs.loc[longest_idx, "char_count"])
        else:
            longest_sender = "N/A"
            longest_chars = 0

        # Avg message length
        avg_len = float(real_msgs["char_count"].mean()) if not real_msgs.empty else 0.0

        # Most active day
        day_counts = df.groupby("date").size()
        most_active_day = str(day_counts.idxmax()) if not day_counts.empty else "N/A"

        # Most active hour
        hour_counts = df.groupby("hour").size()
        most_active_hour = int(hour_counts.idxmax()) if not hour_counts.empty else 0

        # Totals
        total_links = int(df["has_link"].sum())
        total_media = int((df["message_type"] == "media").sum())
        total_deleted = int((df["message_type"] == "deleted").sum())

        # Duration
        start = self.chat.start_date
        end = self.chat.end_date
        duration_days = (end - start).days + 1 if start and end else 1
        msgs_per_day = round(len(df) / max(duration_days, 1), 2)

        # Avg response time
        avg_response = self._compute_avg_response_time()

        return {
            "total_messages": len(df),
            "total_participants": len(self.participants),
            "most_active_participant": most_active,
            "least_active_participant": least_active,
            "longest_message_sender": longest_sender,
            "longest_message_chars": longest_chars,
            "avg_message_length": round(avg_len, 1),
            "avg_response_time_minutes": avg_response,
            "total_links": total_links,
            "total_media": total_media,
            "total_deleted": total_deleted,
            "most_active_day": most_active_day,
            "most_active_hour": most_active_hour,
            "chat_duration_days": duration_days,
            "messages_per_day": msgs_per_day,
            "start_date": str(start.date()) if start else "N/A",
            "end_date": str(end.date()) if end else "N/A",
            "chat_type": self.chat.chat_type,
        }

    def _compute_avg_response_time(self) -> Optional[float]:
        """Compute average reply time across participants in minutes."""
        df = self._df
        if df is None or df.empty or len(self.participants) < 2:
            return None

        reply_times = []
        for i in range(1, min(len(df), 1000)):  # cap for performance
            prev = df.iloc[i - 1]
            curr = df.iloc[i]
            if prev["sender"] != curr["sender"]:
                delta = (curr["timestamp"] - prev["timestamp"]).total_seconds() / 60
                if 0 < delta < 1440:  # within 24 hours
                    reply_times.append(delta)

        if not reply_times:
            return None
        return round(sum(reply_times) / len(reply_times), 1)

    # ─── Per-Participant Stats ────────────────────────────────────────────────

    def get_participant_stats(self) -> List[Dict[str, Any]]:
        """Compute per-participant statistics."""
        df = self._df
        if df is None or df.empty:
            return []

        total = len(df)
        results = []

        for participant in self.participants:
            p_df = df[df["sender"] == participant]
            if p_df.empty:
                continue

            # Message type counts
            text_df = p_df[p_df["message_type"].isin(["text", "link"])]
            msg_count = len(p_df)

            # Longest message
            longest = int(p_df["char_count"].max()) if not p_df.empty else 0

            # Emojis
            all_emojis = [e for elist in p_df["emojis"].tolist() for e in elist]
            emoji_counter = Counter(all_emojis)
            favorite_emoji = emoji_counter.most_common(1)[0][0] if emoji_counter else None

            # Words
            words = []
            for content in text_df["content"].tolist():
                for word in content.lower().split():
                    word_clean = "".join(c for c in word if c.isalpha())
                    if len(word_clean) > 2 and word_clean not in STOP_WORDS:
                        words.append(word_clean)
            word_counter = Counter(words)
            most_used_words = [
                {"word": w, "count": c} for w, c in word_counter.most_common(10)
            ]

            # Activity
            hour_counts = p_df.groupby("hour").size()
            most_active_hour = int(hour_counts.idxmax()) if not hour_counts.empty else None

            weekday_counts = p_df.groupby("weekday_name").size()
            most_active_weekday = str(weekday_counts.idxmax()) if not weekday_counts.empty else None

            # Reply time for this participant
            reply_times = self._compute_participant_reply_time(participant, df)

            results.append({
                "name": participant,
                "total_messages": msg_count,
                "percentage": round((msg_count / total) * 100, 1),
                "avg_message_length": round(float(text_df["char_count"].mean()) if not text_df.empty else 0, 1),
                "longest_message": longest,
                "total_words": int(p_df["word_count"].sum()),
                "total_emojis": len(all_emojis),
                "total_links": int(p_df["has_link"].sum()),
                "total_media": int((p_df["message_type"] == "media").sum()),
                "total_deleted": int((p_df["message_type"] == "deleted").sum()),
                "favorite_emoji": favorite_emoji,
                "most_used_words": most_used_words,
                "avg_reply_time_minutes": reply_times,
                "most_active_hour": most_active_hour,
                "most_active_weekday": most_active_weekday,
                "ai_nickname": None,  # filled by AI service
                "personality_summary": None,  # filled by AI service
                "top_topics": [],  # filled by AI service
            })

        results.sort(key=lambda x: x["total_messages"], reverse=True)
        return results

    def _compute_participant_reply_time(
        self, participant: str, df: pd.DataFrame
    ) -> Optional[float]:
        """Compute average reply time for a specific participant."""
        reply_times = []
        df_list = df.reset_index(drop=True)

        for i in range(1, min(len(df_list), 500)):
            curr = df_list.iloc[i]
            prev = df_list.iloc[i - 1]
            if curr["sender"] == participant and prev["sender"] != participant:
                delta = (curr["timestamp"] - prev["timestamp"]).total_seconds() / 60
                if 0 < delta < 1440:
                    reply_times.append(delta)

        if not reply_times:
            return None
        return round(sum(reply_times) / len(reply_times), 1)

    # ─── Chart Data ───────────────────────────────────────────────────────────

    def get_messages_per_day(self) -> List[Dict[str, Any]]:
        df = self._df
        if df is None or df.empty:
            return []
        counts = df.groupby("date").size().reset_index(name="value")
        return [{"name": str(row["date"]), "value": int(row["value"])} for _, row in counts.iterrows()]

    def get_messages_per_hour(self) -> List[Dict[str, Any]]:
        df = self._df
        if df is None or df.empty:
            return []
        counts = df.groupby("hour").size().reindex(range(24), fill_value=0)
        return [{"name": f"{h:02d}:00", "value": int(v)} for h, v in counts.items()]

    def get_messages_per_weekday(self) -> List[Dict[str, Any]]:
        df = self._df
        if df is None or df.empty:
            return []
        counts = df.groupby("weekday_name").size()
        ordered = {day: counts.get(day, 0) for day in WEEKDAY_NAMES}
        return [{"name": k, "value": int(v)} for k, v in ordered.items()]

    def get_messages_per_month(self) -> List[Dict[str, Any]]:
        df = self._df
        if df is None or df.empty:
            return []
        counts = df.groupby("month").size().reset_index(name="value")
        return [{"name": row["month"], "value": int(row["value"])} for _, row in counts.iterrows()]

    def get_messages_per_participant(self) -> List[Dict[str, Any]]:
        df = self._df
        if df is None or df.empty:
            return []
        counts = df.groupby("sender").size().reset_index(name="value")
        counts = counts.sort_values("value", ascending=False)
        return [{"name": row["sender"], "value": int(row["value"])} for _, row in counts.iterrows()]

    def get_heatmap_data(self) -> List[Dict[str, Any]]:
        """Activity heatmap: day-of-week vs hour."""
        df = self._df
        if df is None or df.empty:
            return []
        grouped = df.groupby(["weekday_name", "hour"]).size().reset_index(name="count")
        return [
            {"day": row["weekday_name"], "hour": int(row["hour"]), "count": int(row["count"])}
            for _, row in grouped.iterrows()
        ]

    def get_emoji_frequency(self) -> List[Dict[str, Any]]:
        df = self._df
        if df is None or df.empty:
            return []
        all_emojis = [e for elist in df["emojis"].tolist() for e in elist]
        counter = Counter(all_emojis)
        return [{"name": k, "value": v} for k, v in counter.most_common(20)]

    def get_word_frequency(self) -> List[Dict[str, Any]]:
        df = self._df
        if df is None or df.empty:
            return []
        text_df = df[df["message_type"].isin(["text", "link"])]
        words = []
        for content in text_df["content"].tolist():
            for word in content.lower().split():
                word_clean = "".join(c for c in word if c.isalpha())
                if len(word_clean) > 2 and word_clean not in STOP_WORDS:
                    words.append(word_clean)
        counter = Counter(words)
        return [{"name": k, "value": v} for k, v in counter.most_common(30)]

    def get_reply_time_comparison(self) -> List[Dict[str, Any]]:
        df = self._df
        if df is None or df.empty:
            return []
        result = []
        for p in self.participants:
            rt = self._compute_participant_reply_time(p, df)
            if rt is not None:
                result.append({"name": p, "value": round(rt, 1)})
        return sorted(result, key=lambda x: x["value"])

    def get_conversation_starters(self) -> List[Dict[str, Any]]:
        """Who initiates conversations after long silences."""
        df = self._df
        if df is None or df.empty:
            return []

        starters = Counter()
        df_sorted = df.sort_values("timestamp").reset_index(drop=True)

        for i in range(1, len(df_sorted)):
            curr = df_sorted.iloc[i]
            prev = df_sorted.iloc[i - 1]
            gap = (curr["timestamp"] - prev["timestamp"]).total_seconds() / 3600
            if gap > 3:  # New conversation = gap > 3 hours
                starters[curr["sender"]] += 1

        # Count first message as a starter
        if len(df_sorted) > 0:
            starters[df_sorted.iloc[0]["sender"]] += 1

        return [{"name": k, "value": v} for k, v in starters.most_common()]

    def get_all_analytics(self) -> Dict[str, Any]:
        """Return all analytics data in one call."""
        return {
            "messages_per_day": self.get_messages_per_day(),
            "messages_per_hour": self.get_messages_per_hour(),
            "messages_per_weekday": self.get_messages_per_weekday(),
            "messages_per_month": self.get_messages_per_month(),
            "messages_per_participant": self.get_messages_per_participant(),
            "heatmap": self.get_heatmap_data(),
            "emoji_frequency": self.get_emoji_frequency(),
            "word_frequency": self.get_word_frequency(),
            "reply_time_comparison": self.get_reply_time_comparison(),
            "conversation_starters": self.get_conversation_starters(),
        }

    def get_word_cloud_text(self) -> str:
        """Return a space-separated string of all significant words for wordcloud."""
        df = self._df
        if df is None or df.empty:
            return ""
        text_df = df[df["message_type"].isin(["text", "link"])]
        words = []
        for content in text_df["content"].tolist():
            for word in content.lower().split():
                word_clean = "".join(c for c in word if c.isalpha())
                if len(word_clean) > 2 and word_clean not in STOP_WORDS:
                    words.append(word_clean)
        return " ".join(words)

    def get_all_analytics(self) -> Dict[str, Any]:
        """Bundle all chart data into a single dict — avoids recomputing per endpoint."""
        return {
            "messages_per_day": self.get_messages_per_day(),
            "messages_per_hour": self.get_messages_per_hour(),
            "messages_per_weekday": self.get_messages_per_weekday(),
            "messages_per_month": self.get_messages_per_month(),
            "messages_per_participant": self.get_messages_per_participant(),
            "heatmap": self.get_heatmap_data(),
            "word_frequency": self.get_word_frequency(),
            "emoji_frequency": self.get_emoji_frequency(),
            "reply_time_comparison": self.get_reply_time_comparison(),
            "conversation_starters": self.get_conversation_starters(),
        }

    def get_sample_messages_by_person(self, n: int = 5) -> Dict[str, List[str]]:
        """Return a sample of real messages per participant for AI prompts."""
        result: Dict[str, List[str]] = {}
        df = self._df
        if df is None or df.empty:
            return result
        text_df = df[df["message_type"] == "text"]
        for name in self.participants:
            person_msgs = text_df[text_df["sender"] == name]["content"].tolist()
            # Prefer longer messages as samples
            person_msgs.sort(key=len, reverse=True)
            result[name] = person_msgs[:n]
        return result

