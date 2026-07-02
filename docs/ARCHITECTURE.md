# ChatRoast AI — Architecture Overview

## System Architecture

```
┌──────────────────────────────────────────────────────┐
│                    Browser (User)                     │
│          React + Vite + TypeScript + Tailwind         │
└───────────────────────┬──────────────────────────────┘
                        │ HTTP (REST)
                        ▼
┌──────────────────────────────────────────────────────┐
│                FastAPI Backend                        │
│  ┌─────────┐  ┌──────────┐  ┌────────────────────┐  │
│  │   API   │  │ Services │  │  Analytics Engine  │  │
│  │ Routes  │  │ (Logic)  │  │   (pandas/numpy)   │  │
│  └────┬────┘  └────┬─────┘  └────────────────────┘  │
│       │            │                                  │
│  ┌────▼────┐  ┌────▼─────┐  ┌────────────────────┐  │
│  │ Parser  │  │ AI Layer │  │  PDF Generator     │  │
│  │ (regex) │  │ (OpenAI) │  │  (ReportLab)       │  │
│  └─────────┘  └──────────┘  └────────────────────┘  │
│                      │                                │
│              ┌───────▼───────┐                       │
│              │  SQLite (DB)  │                       │
│              └───────────────┘                       │
└──────────────────────────────────────────────────────┘
```

## Data Flow

1. **User uploads** a WhatsApp `.txt` export
2. **Parser** (`app/parser/whatsapp_parser.py`) extracts structured data
3. **Analytics Engine** (`app/analytics/chat_analytics.py`) computes all stats using pandas
4. **Database** stores sessions, messages, participants via SQLAlchemy
5. **API endpoints** serve data on demand with caching
6. **AI Service** calls OpenAI-compatible API for roasts, awards, summaries
7. **PDF Service** uses ReportLab to generate downloadable reports

## Module Responsibilities

| Module | Responsibility |
|--------|---------------|
| `parser/` | Parse raw WhatsApp .txt into typed objects |
| `analytics/` | Compute stats, chart data, heatmaps |
| `ai/` | Call LLM API for entertainment content |
| `services/` | Orchestrate parser → DB → analytics |
| `api/` | FastAPI route handlers |
| `models/` | SQLAlchemy ORM models |
| `schemas/` | Pydantic validation schemas |

## Caching Strategy

- AI-generated content (roasts, awards, insights) is cached in `ai_insights` table
- Re-fetching the same session returns cached results instantly
- Cache is per-session and invalidated by session deletion

## Security Considerations

- All uploaded files are validated for `.txt` extension and max size
- File content is decoded with fallback encodings (UTF-8, Latin-1, CP1252)
- AI content is always labeled with entertainment disclaimer
- No PII is logged or persisted beyond the session scope
- CORS is configured to restrict origins
