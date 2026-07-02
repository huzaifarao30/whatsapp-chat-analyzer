"""
AI service — wraps OpenAI-compatible API for all ChatRoast AI features.
All generated content is labeled as entertainment only.
"""
import json
import logging
from typing import Any, Dict, List, Optional

from openai import OpenAI

from app.config import settings

logger = logging.getLogger(__name__)

DISCLAIMER = "Generated for entertainment based on observable chat patterns."

# Initialize OpenAI client
client = OpenAI(
    api_key=settings.openai_api_key,
    base_url=settings.openai_base_url,
)


def reinit_client(api_key: str, base_url: str) -> None:
    """Hot-swap the OpenAI client with new credentials at runtime."""
    global client
    client = OpenAI(api_key=api_key, base_url=base_url)
    logger.info(f"OpenAI client reinitialised with base_url={base_url}")


def _chat_completion(prompt: str, system: str = "", max_tokens: int = 1000) -> str:
    """Send a prompt to the LLM and return the text response."""
    try:
        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})

        response = client.chat.completions.create(
            model=settings.openai_model,
            messages=messages,
            max_tokens=max_tokens,
            temperature=0.85,
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        logger.error(f"AI completion error: {e}")
        return f"[AI content unavailable: {str(e)[:100]}]"


def generate_group_summary(
    participants: List[str],
    total_messages: int,
    duration_days: int,
    most_active: str,
    top_topics: List[str],
    sample_messages: List[str],
) -> str:
    """Generate a group chat summary."""
    sample_text = "\n".join(sample_messages[:10]) if sample_messages else "No samples available."
    prompt = f"""
You are analyzing a WhatsApp group chat for entertainment purposes.
Participants: {', '.join(participants)}
Total messages: {total_messages}
Duration: {duration_days} days
Most active member: {most_active}
Sample messages:
{sample_text}

Write a fun, engaging, 3-4 sentence summary of this group chat's vibe, dynamics, and personality.
Keep it light, entertaining, and positive. Do NOT make factual psychological claims.
"""
    return _chat_completion(prompt, max_tokens=300)


def generate_personality_summaries(
    participant_stats: List[Dict[str, Any]],
) -> Dict[str, str]:
    """Generate personality summaries for each participant."""
    results = {}
    for p in participant_stats:
        name = p["name"]
        prompt = f"""
You are generating a fun, light-hearted personality description for a WhatsApp chat member.
Name: {name}
Total messages: {p['total_messages']}
Messages percentage: {p['percentage']}%
Average message length: {p['avg_message_length']} chars
Most active hour: {p.get('most_active_hour', 'unknown')}
Favorite emoji: {p.get('favorite_emoji', 'none')}
Most used words: {', '.join([w['word'] for w in p.get('most_used_words', [])[:5]])}

Write 2 sentences describing this person's chat personality in a fun, playful way.
Do NOT make factual psychological claims. Label everything as observational and for entertainment.
"""
        results[name] = _chat_completion(prompt, max_tokens=150)
    return results


def generate_nicknames(participant_stats: List[Dict[str, Any]]) -> Dict[str, str]:
    """Generate AI nicknames for each participant."""
    PRESET_NICKNAMES = [
        "The Ghost", "The CEO", "The Meme Dealer", "The Therapist",
        "The Night Owl", "The Professor", "The NPC", "The Main Character",
        "The Emoji Addict", "The Storyteller", "The Fast Replier",
        "The Silent Reader", "The Philosopher", "The Comedian",
        "The Motivator", "The Gossip", "The Encyclopedia",
        "The Late Responder", "The One-Liner", "The Conversation Starter",
    ]

    names_data = "\n".join([
        f"- {p['name']}: {p['total_messages']} msgs, {p['percentage']}%, "
        f"most active at {p.get('most_active_hour', '?')}h, "
        f"fav emoji: {p.get('favorite_emoji', 'none')}, "
        f"avg reply: {p.get('avg_reply_time_minutes', '?')} min"
        for p in participant_stats
    ])

    prompt = f"""
Assign a fun, creative chat nickname to each person based on their stats.
Use creative nicknames like: {', '.join(PRESET_NICKNAMES[:10])}
Or invent better ones based on their patterns.

Chat members:
{names_data}

Return ONLY a JSON object like:
{{"Name1": "The Nickname", "Name2": "Another Nickname"}}
"""
    raw = _chat_completion(prompt, max_tokens=400)
    try:
        # Extract JSON from response
        start = raw.find("{")
        end = raw.rfind("}") + 1
        if start != -1 and end > start:
            return json.loads(raw[start:end])
    except Exception as e:
        logger.error(f"Failed to parse nickname JSON: {e}")

    # Fallback: assign preset nicknames
    result = {}
    for i, p in enumerate(participant_stats):
        result[p["name"]] = PRESET_NICKNAMES[i % len(PRESET_NICKNAMES)]
    return result


def generate_roasts(
    participant_stats: List[Dict[str, Any]],
    sample_messages_by_person: Dict[str, List[str]],
) -> List[Dict[str, Any]]:
    """Generate funny, playful roasts for each participant."""
    roasts = []

    for p in participant_stats:
        name = p["name"]
        samples = sample_messages_by_person.get(name, [])
        sample_text = "\n".join(samples[:5]) if samples else "No samples."

        prompt = f"""
You are a playful, clever stand-up comedian roasting a WhatsApp chat member.
The roast must be funny, safe, kind-hearted, and based on observable messaging patterns.
Never be mean, hateful, discriminatory, or offensive.

Chat member stats:
Name: {name}
Messages: {p['total_messages']} ({p['percentage']}% of chat)
Avg message length: {p['avg_message_length']} chars
Avg reply time: {p.get('avg_reply_time_minutes', 'unknown')} minutes
Favorite emoji: {p.get('favorite_emoji', 'none')}
Most active hour: {p.get('most_active_hour', 'unknown')}
Most used words: {', '.join([w['word'] for w in p.get('most_used_words', [])[:5]])}

Sample messages:
{sample_text}

Write ONE funny, clever roast (2-3 sentences max). Make it feel personal and specific.
End with a fun emoji.
"""
        roast_text = _chat_completion(prompt, max_tokens=200)

        roasts.append({
            "participant": name,
            "roast": roast_text,
            "emoji": p.get("favorite_emoji") or "🔥",
            "disclaimer": DISCLAIMER,
        })

    return roasts


def generate_group_roast(
    participants: List[str],
    total_messages: int,
    duration_days: int,
) -> str:
    """Generate a group-level roast."""
    prompt = f"""
You are roasting a WhatsApp group chat in a funny, playful way.
Group members: {', '.join(participants)}
Total messages: {total_messages}
Duration: {duration_days} days

Write a short, funny group roast (3-4 sentences). Keep it fun, kind, and clever.
"""
    return _chat_completion(prompt, max_tokens=250)


def generate_awards(
    participant_stats: List[Dict[str, Any]],
    analytics: Dict[str, Any],
) -> List[Dict[str, Any]]:
    """Generate wholesome awards for each participant."""
    AWARD_TEMPLATES = {
        "Most Messages": "🏆",
        "Fastest Replier": "⚡",
        "Conversation Starter": "🚀",
        "Night Owl": "🦉",
        "Emoji Master": "🎭",
        "Most Supportive": "💛",
        "Best Storyteller": "📖",
        "Meme King/Queen": "😂",
        "Grammar Nazi": "📝",
        "Most Helpful": "🤝",
        "Peacekeeper": "☮️",
        "Motivator": "💪",
        "The Philosopher": "🧠",
        "Gossip Central": "📡",
        "Late Night Texter": "🌙",
    }

    stats_text = "\n".join([
        f"- {p['name']}: {p['total_messages']} msgs, {p['percentage']}%, "
        f"avg reply {p.get('avg_reply_time_minutes', '?')} min, "
        f"most active {p.get('most_active_weekday', '?')}, "
        f"fav emoji {p.get('favorite_emoji', 'none')}"
        for p in participant_stats
    ])

    prompt = f"""
Create wholesome, fun awards for each WhatsApp chat member.
Be creative and specific to their actual stats.
Award ideas: {', '.join(list(AWARD_TEMPLATES.keys())[:10])}

Member stats:
{stats_text}

Return ONLY a valid JSON array like:
[
  {{
    "participant": "Name",
    "award_title": "The Award Name",
    "award_description": "Why they got this award",
    "emoji": "🏆",
    "reason": "Specific stat or behavior that earned it"
  }}
]
"""
    raw = _chat_completion(prompt, max_tokens=800)

    try:
        start = raw.find("[")
        end = raw.rfind("]") + 1
        if start != -1 and end > start:
            awards = json.loads(raw[start:end])
            for award in awards:
                award["disclaimer"] = DISCLAIMER
            return awards
    except Exception as e:
        logger.error(f"Failed to parse awards JSON: {e}")

    # Fallback awards
    fallback = []
    award_list = list(AWARD_TEMPLATES.items())
    for i, p in enumerate(participant_stats):
        title, emoji = award_list[i % len(award_list)]
        fallback.append({
            "participant": p["name"],
            "award_title": title,
            "award_description": f"Awarded for outstanding contribution to the group.",
            "emoji": emoji,
            "reason": f"Based on {p['total_messages']} messages.",
            "disclaimer": DISCLAIMER,
        })
    return fallback


def generate_conversation_insights(
    participant_stats: List[Dict[str, Any]],
    analytics: Dict[str, Any],
    duration_days: int,
    total_messages: int,
) -> Dict[str, str]:
    """Generate multiple AI insight sections."""
    participants_text = ", ".join([p["name"] for p in participant_stats[:10]])
    top_words = [w["name"] for w in analytics.get("word_frequency", [])[:10]]

    base_prompt = f"""
WhatsApp chat analysis:
Participants: {participants_text}
Total messages: {total_messages}
Duration: {duration_days} days
Top words: {', '.join(top_words)}
"""

    insights = {}

    insights["conversation_highlights"] = _chat_completion(
        base_prompt + "\nDescribe the 3 most interesting conversation patterns you'd expect from these stats in 3-4 sentences.",
        max_tokens=300,
    )

    insights["funny_observations"] = _chat_completion(
        base_prompt + "\nList 3 funny, light-hearted observations about this chat group in a bulleted format.",
        max_tokens=250,
    )

    insights["relationship_dynamics"] = _chat_completion(
        base_prompt + "\nDescribe the group dynamics and relationships ONLY based on messaging behavior patterns (not psychology). Keep it fun and positive. 3-4 sentences.",
        max_tokens=300,
    )

    insights["monthly_summary"] = _chat_completion(
        base_prompt + "\nWrite a fun monthly recap of what you'd expect from this chat based on the stats. 2-3 sentences.",
        max_tokens=200,
    )

    return insights
