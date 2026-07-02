# ChatRoast AI — Complete Code Guide

> A developer's reference to every file, module, and concept in this project.
> Read this if you want to understand exactly what each piece of code does.

---

## Table of Contents

1. [How the App Works (Big Picture)](#how-the-app-works)
2. [Data Flow Step-by-Step](#data-flow)
3. [Backend — File-by-File](#backend)
   - [Entry Point](#entry-point)
   - [Configuration](#configuration)
   - [Parser Module](#parser-module)
   - [Analytics Engine](#analytics-engine)
   - [AI Service](#ai-service)
   - [Database Layer](#database-layer)
   - [API Handlers](#api-handlers)
   - [Services Layer](#services-layer)
   - [PDF Generator](#pdf-generator)
4. [Frontend — File-by-File](#frontend)
   - [App Entry Point](#app-entry-point)
   - [Routing & Layout](#routing--layout)
   - [Pages](#pages)
   - [Components](#components)
   - [Hooks](#hooks)
   - [Services (API Layer)](#services-api-layer)
   - [Types](#types)
5. [Database Schema](#database-schema)
6. [API Endpoints Reference](#api-endpoints-reference)
7. [Deployment Instructions](#deployment-instructions)

---

## How the App Works

### What is ChatRoast AI?

It's a web app where you upload a WhatsApp chat export (a `.txt` file you get
from WhatsApp's "Export Chat" feature). The app then:

1. **Parses** the raw `.txt` file into structured data (who said what, when)
2. **Analyzes** that data with a pandas-powered analytics engine to produce
   charts, statistics, heatmaps, word frequencies, etc.
3. **Stores** everything in a local SQLite database with a unique session ID
4. **Serves** the data through a FastAPI REST API to the React frontend
5. **Generates** AI content (roasts, awards, insights) by calling an OpenAI-
   compatible language model API
6. **Exports** everything as a PDF report using ReportLab

### Two Separate Servers

```
┌────────────────────┐        HTTP requests        ┌─────────────────────┐
│   React Frontend   │ ──────────────────────────► │   FastAPI Backend   │
│  localhost:5173    │ ◄────────────────────────── │  localhost:8000     │
│                    │       JSON responses         │                     │
│  Vite dev server   │                             │  uvicorn server     │
└────────────────────┘                             └─────────────────────┘
```

The frontend runs on port 5173. Every time it calls `/api/...`, Vite's proxy
automatically forwards that request to port 8000 (configured in
`frontend/vite.config.ts`). This means the frontend never has to hard-code the
backend URL during development.

---

## Data Flow

Here is the complete journey of a WhatsApp `.txt` file through the system:

```
User drops .txt file
        │
        ▼
[1] UploadPage.tsx (React)
    - User selects file via react-dropzone
    - Calls POST /api/upload via axios

        │
        ▼
[2] api/upload.py (FastAPI route)
    - Validates file type (.txt only) and size
    - Reads raw text with encoding fallbacks (UTF-8 → Latin-1 → CP1252)
    - Calls chat_service.process_upload()

        │
        ▼
[3] parser/whatsapp_parser.py
    - Tries multiple regex patterns to match Android & iOS date formats
    - Extracts: timestamp, sender, message content for each line
    - Detects message type: text / media / deleted / system / link
    - Extracts emojis and URLs from each message
    - Returns a ParsedChat dataclass

        │
        ▼
[4] services/chat_service.py
    - Creates a Session record in SQLite
    - Bulk-inserts all Message records
    - Creates Participant records with aggregated stats
    - Returns session_id to the caller

        │
        ▼
[5] API returns session_id to frontend

        │
        ▼
[6] React saves session_id in localStorage + Context
    - Redirects to /dashboard

        │
        ▼
[7] DashboardPage.tsx calls GET /api/dashboard/{session_id}

        │
        ▼
[8] api/dashboard.py
    - Loads session + messages from DB
    - Reconstructs ParsedChat from DB data
    - Calls analytics.get_dashboard_stats()
    - Returns JSON stats to frontend

        │
        ▼
[9] (When user visits Roasts/Awards/Insights pages)
    api/roasts.py / api/awards.py / api/insights.py
    - Check if AI content is already cached in DB
    - If yes → return cached content instantly
    - If no → call ai_service.py → OpenAI API → save to cache → return

        │
        ▼
[10] (When user clicks Export PDF)
     api/export.py → services/pdf_service.py → ReportLab → .pdf file
     Returns download URL → frontend triggers download
```

---

## Backend

The backend lives in `backend/app/`. It is a **FastAPI** application, which
means it uses Python type hints and decorators to define API routes. FastAPI
automatically generates interactive docs at `http://localhost:8000/docs`.

---

### Entry Point

#### `backend/app/main.py`

**What it does:** This is the first file Python loads when the server starts.
It creates the FastAPI app object and wires everything together.

**Key responsibilities:**
- Creates the `FastAPI()` app instance with metadata (title, version, description)
- Configures **CORS** (Cross-Origin Resource Sharing) — this allows the React
  frontend running on port 5173 to talk to the backend on port 8000. Without
  CORS, browsers block cross-origin requests for security reasons.
- Creates database tables on startup by calling `Base.metadata.create_all()`
- **Registers all API routers** — each feature has its own router file
  (upload, dashboard, analytics, etc.) and `main.py` includes them all with
  the `/api` prefix
- Configures **static file serving** for the `exports/` directory so users
  can download generated PDFs via a URL

```python
# Example: How routers are registered
app.include_router(upload_router, prefix="/api")
app.include_router(dashboard_router, prefix="/api")
# ...
```

---

### Configuration

#### `backend/app/config.py`

**What it does:** Reads all configuration from the `.env` file and makes it
available throughout the app as a `settings` object.

**Uses pydantic-settings**, which means:
- Values are validated and type-checked automatically
- Missing required values raise clear errors on startup
- You can override any setting with an environment variable

**Settings defined:**
| Setting | Default | Purpose |
|---------|---------|---------|
| `openai_api_key` | (required) | Your AI provider key |
| `openai_base_url` | OpenAI URL | Can be changed to use Ollama, Groq, etc. |
| `openai_model` | `gpt-4o-mini` | Which LLM model to use |
| `database_url` | SQLite path | Database connection string |
| `cors_origins` | `localhost:5173` | Which frontend origins are allowed |
| `max_upload_size_mb` | 50 | Maximum file size |
| `upload_dir` | `uploads/` | Where uploaded files are temporarily stored |
| `export_dir` | `exports/` | Where generated PDFs are saved |

---

### Parser Module

#### `backend/app/parser/whatsapp_parser.py`

**What it does:** Converts raw WhatsApp `.txt` export text into structured
Python objects. This is one of the most critical parts of the app.

**The challenge:** WhatsApp exports look different depending on the device,
language, region, and version. Common formats include:

```
# Android (12-hour):
12/01/2024, 09:15 AM - Alice: Hello!

# Android (24-hour):
12/01/2024, 09:15:32 - Alice: Hello!

# iOS:
[12/01/2024, 9:15:32 AM] Alice: Hello!

# Alternate date order (DD/MM vs MM/DD):
01/12/2024, 09:15 - Alice: Hello!
```

**How it works:**
1. Tries multiple **regex patterns** to match the message header
2. Picks the pattern that successfully parses the most lines
3. For each matched message, creates a `ParsedMessage` dataclass with:
   - `timestamp` — Python datetime object
   - `sender` — who sent it
   - `content` — message text
   - `message_type` — one of: `text`, `media`, `deleted`, `link`, `system`
   - `emojis` — list of emoji characters found
   - `links` — list of URLs found
   - `word_count`, `char_count`
4. Returns a `ParsedChat` dataclass containing all messages + metadata

**Detecting message types:**
- `media` → content contains "Media omitted" or "image omitted"
- `deleted` → content contains "This message was deleted"
- `system` → sender is None (system notifications like group name changes)
- `link` → content contains a URL (http:// or https://)
- `text` → everything else

---

### Analytics Engine

#### `backend/app/analytics/chat_analytics.py`

**What it does:** Takes a `ParsedChat` object and computes every statistic,
chart dataset, and aggregate the frontend needs. Uses **pandas DataFrames**
for efficient data processing.

**Inputs:** A `ParsedChat` object (list of parsed messages)

**Outputs:** Multiple methods, each returning a different dataset:

| Method | Returns | Used by |
|--------|---------|---------|
| `get_dashboard_stats()` | Dict of 15+ summary statistics | Dashboard page |
| `get_participant_stats()` | List of per-person stats | Participants page |
| `get_messages_per_hour()` | 24 data points (hour → count) | Analytics charts |
| `get_messages_per_day()` | Time series (date → count) | Analytics charts |
| `get_messages_per_weekday()` | 7 data points | Analytics charts |
| `get_messages_per_month()` | Monthly aggregation | Analytics charts |
| `get_messages_per_participant()` | Per-person message counts | Pie chart |
| `get_heatmap_data()` | day×hour matrix | Heatmap visualization |
| `get_word_frequency()` | Top N most-used words | Word frequency chart |
| `get_emoji_frequency()` | Top N emojis | Emoji chart |
| `get_reply_time_stats()` | Average reply time per person | Response time chart |
| `get_conversation_starters()` | Who starts conversations most | Bar chart |

**How `get_dashboard_stats()` works:**
```python
# Internally creates a pandas DataFrame from messages
df = pd.DataFrame([msg.__dict__ for msg in chat.messages])

# Then uses pandas operations:
total_messages = len(df)
most_active = df.groupby('sender').size().idxmax()
avg_length = df['char_count'].mean()
most_active_hour = df['hour'].value_counts().idxmax()
```

**Stop words filtering:** Common words (the, a, is, I, you, etc.) are
filtered out from word frequency using NLTK's English stopwords list so
the chart shows meaningful vocabulary, not filler words.

---

### AI Service

#### `backend/app/ai/ai_service.py`

**What it does:** Sends prompts to an OpenAI-compatible API and returns
AI-generated entertainment content.

**How it works:**
1. Takes analytics data (per-person stats, top words, emoji usage, etc.)
2. Builds a detailed **prompt** that describes each participant's chat behavior
3. Sends the prompt to the LLM (OpenAI GPT, Groq Llama, Ollama, etc.)
4. Parses the response and returns structured content

**Why "OpenAI-compatible"?**
The `openai` Python SDK supports any API that follows OpenAI's HTTP format.
By setting `OPENAI_BASE_URL` in `.env`, you can point to:
- `https://api.openai.com/v1` → Official OpenAI
- `https://api.groq.com/openai/v1` → Groq (fast, has free tier)
- `http://localhost:11434/v1` → Ollama (fully local, free, private)
- `https://openrouter.ai/api/v1` → OpenRouter (multiple models)

**Methods:**
- `generate_roasts(participant_stats)` — Creates a playful roast for each person
- `generate_awards(participant_stats)` — Creates custom awards for each person
- `generate_group_summary(stats)` — Summarizes the group dynamic
- `generate_personality_analysis(participant_stats)` — Per-person personality blurb
- `generate_funny_observations(stats)` — Humorous observations about the chat

**Safety:** Every AI method includes the entertainment disclaimer in the
prompt itself to guide the model toward kind, playful content rather than
anything mean-spirited.

---

### Database Layer

#### `backend/app/database/session.py`

**What it does:** Creates the SQLAlchemy database engine and session factory.

- `engine` → the database connection (SQLite file on disk)
- `SessionLocal` → a factory that creates DB sessions (used per request)
- `Base` → the declarative base class all models inherit from
- `get_db()` → a FastAPI dependency that opens a DB session per request,
  then closes it when the request is done (even on error)

```python
# Used in route handlers like this:
@router.get("/dashboard/{session_id}")
def get_dashboard(session_id: str, db: Session = Depends(get_db)):
    # db is automatically opened and closed
```

#### `backend/app/models/models.py`

**What it does:** Defines the database tables as Python classes using
SQLAlchemy ORM. Each class = one table.

**Tables:**

| Model | Table Name | Stores |
|-------|-----------|--------|
| `ChatSession` | `chat_sessions` | One row per uploaded chat file |
| `Message` | `messages` | One row per individual message |
| `Participant` | `participants` | One row per unique sender |
| `AIInsight` | `ai_insights` | Cached AI content per session |

**`ChatSession` columns:**
- `session_id` (UUID string, primary key)
- `filename` (original file name)
- `chat_type` ("group" or "personal")
- `total_messages`, `total_participants`
- `start_date`, `end_date` (date range of the chat)
- `created_at` (when it was uploaded)
- `raw_stats` (JSON blob of all computed stats)

**`Message` columns:**
- `id` (auto-increment)
- `session_id` (foreign key → ChatSession)
- `timestamp`, `sender`, `content`
- `message_type` (text/media/deleted/link/system)
- `word_count`, `char_count`, `has_emoji`, `has_link`

#### `backend/app/schemas/schemas.py`

**What it does:** Defines **Pydantic models** for validating API inputs and
outputs. These act as contracts between the frontend and backend.

When you hit `/api/dashboard/{session_id}`, FastAPI validates the response
against `DashboardStatsResponse` and auto-generates the JSON shape.

If the backend tries to return a field that doesn't match the schema,
FastAPI raises a validation error — this prevents accidentally sending
malformed data to the frontend.

---

### API Handlers

These files live in `backend/app/api/` and each handles one feature area.

#### `api/upload.py`

**Route:** `POST /api/upload`

**What it does:**
1. Receives the `.txt` file via `multipart/form-data`
2. Validates: is it a `.txt`? Is it under 50MB? Is it not empty?
3. Tries to decode the file (UTF-8 first, then Latin-1, then CP1252 — because
   older WhatsApp exports sometimes use these encodings)
4. Calls `parse_whatsapp_chat()` to parse the content
5. Checks it parsed at least 2 messages (otherwise it's probably not a valid chat)
6. Calls `chat_service.process_upload()` to save everything to the DB
7. Returns `{ session_id, total_messages, total_participants, participants }`

#### `api/dashboard.py`

**Route:** `GET /api/dashboard/{session_id}`

**What it does:**
1. Looks up the session in the DB
2. Loads all messages for that session
3. Reconstructs a `ParsedChat` from the DB records
4. Runs `ChatAnalytics.get_dashboard_stats()`
5. Returns a flat dict of 15+ statistics

#### `api/analytics.py`

**Route:** `GET /api/analytics/{session_id}`

**What it does:** Returns ALL chart data in a single response to avoid
multiple round trips. This includes hourly, daily, weekly, monthly data,
the heatmap matrix, emoji frequency, word frequency, etc.

#### `api/participants.py`

**Route:** `GET /api/participants/{session_id}`

**What it does:** Returns a list of participant objects. Each object includes
their message count, percentage, most active hour, favorite emoji, top words,
average reply time, and optionally an AI-generated personality summary and
nickname (pulled from the `AIInsight` cache if available).

#### `api/roasts.py`

**Route:** `GET /api/roasts/{session_id}`

**What it does:**
1. Checks `ai_insights` table for cached roasts for this session
2. If found → returns cached content immediately (fast)
3. If not → calls `ai_service.generate_roasts()` → saves to DB → returns

This caching is important because AI calls cost money and take time.

#### `api/awards.py`

**Route:** `GET /api/awards/{session_id}`

Same pattern as roasts, but generates wholesome, positive awards for each person.

#### `api/insights.py`

**Route:** `GET /api/insights/{session_id}`

Returns a bundle of AI-generated content: group summary, highlights, funny
observations, relationship dynamics, personality analysis, monthly summary.
All cached after first generation.

#### `api/timeline.py`

**Route:** `GET /api/timeline/{session_id}?page=1&page_size=50&sender=Alice&message_type=text`

**What it does:** Paginates through messages with optional filters.
Queries the `messages` table directly with SQLAlchemy filters.
Pagination is done with `.offset()` and `.limit()`.

#### `api/search.py`

**Route:** `GET /api/search/{session_id}?q=hello&search_type=keyword&page=1`

**Search types:**
- `keyword` → full-text search in message content (SQL LIKE)
- `user` → filter by sender name
- `emoji` → search for specific emoji characters
- `date` → filter by date string (e.g. "2024-01-15")

#### `api/export.py`

**Route:** `POST /api/export/{session_id}`

**What it does:**
1. Receives export options (which sections to include)
2. Calls `pdf_service.generate_pdf()`
3. Saves the PDF to the `exports/` directory
4. Returns the download URL

#### `api/health.py`

**Route:** `GET /health`

**What it does:** Simple liveness check. Returns `{ status: "healthy" }`.
Used by load balancers and monitoring tools to check if the server is alive.

---

### Services Layer

#### `backend/app/services/chat_service.py`

**What it does:** Orchestrates the upload flow. Sits between the API route
and the database/parser. It's the "business logic" layer.

`process_upload(parsed_chat, filename, db)`:
1. Generates a UUID for the session
2. Runs analytics on the parsed chat to compute the `raw_stats` JSON blob
3. Creates and saves a `ChatSession` row
4. Bulk-inserts all `Message` rows (optimized — does it in one DB call)
5. Creates `Participant` rows with per-person aggregated stats
6. Returns the session object

---

### PDF Generator

#### `backend/app/services/pdf_service.py`

**What it does:** Generates a polished PDF report using **ReportLab** —
a Python library for programmatic PDF creation.

**How it works:**
1. Creates a `SimpleDocTemplate` (the PDF canvas)
2. Defines custom styles (fonts, colors, spacing)
3. Adds sections based on which options the user selected:
   - Cover page with session metadata
   - Statistics table (total messages, dates, etc.)
   - Per-participant profile section
   - AI insights / group summary
   - Awards section (formatted nicely)
   - Roasts section (with disclaimer)
4. Calls `doc.build(story)` to render the PDF to disk
5. Returns the filename

**ReportLab concepts used:**
- `Paragraph` — a block of text with styling
- `Table` — a data grid
- `Spacer` — vertical space between elements
- `styles` — named text styles (like CSS classes for PDF)

---

## Frontend

The frontend lives in `frontend/src/`. It's a **React 18** app built with
**Vite** (ultra-fast dev server) and **TypeScript** (type safety).

---

### App Entry Point

#### `frontend/src/main.tsx`

**What it does:** The first file the browser loads. Mounts the React app
into the `<div id="root">` in `index.html`. Also dynamically loads the
**Inter font** from Google Fonts.

#### `frontend/src/App.tsx`

**What it does:** The root React component. Sets up:
1. `SessionProvider` — wraps everything in the session context (so any
   component can access the current `session_id`)
2. `BrowserRouter` — enables client-side URL routing
3. `Toaster` — global toast notification system (styled to match dark theme)
4. All `<Route>` definitions — maps URLs to page components

**Route structure:**
```
/           → UploadPage (no sidebar)
/dashboard  → DashboardPage (with Layout sidebar)
/analytics  → AnalyticsPage (with Layout sidebar)
/participants → ParticipantsPage
/roasts     → RoastsPage
/awards     → AwardsPage
/timeline   → TimelinePage
/insights   → InsightsPage
/search     → SearchPage
/export     → ExportPage
```

Pages under `/dashboard`, `/analytics`, etc. are wrapped in `<Layout>`,
which renders the sidebar navigation.

---

### Routing & Layout

#### `frontend/src/components/Layout.tsx`

**What it does:** The persistent sidebar that appears on all pages except
the upload page.

**What it renders:**
- Logo and app name in the top-left
- A "session pill" showing the current filename, message count, participants
- Navigation links to all pages (using `NavLink` which auto-highlights the
  active route)
- A "New Upload" button at the bottom

**Key behavior:** If there's no `session_id` in context (user navigated
directly to `/dashboard` without uploading), it redirects back to `/`.

---

### Pages

Each page = one URL route = one React component that fetches data and renders UI.

#### `pages/UploadPage.tsx`

**What it does:** The landing page. Everything the user sees before uploading.

**Key features:**
- Uses `react-dropzone` for drag-and-drop file handling
- Shows an animated progress bar while uploading (using a fake progress timer
  + real upload completion)
- Uses Framer Motion `AnimatePresence` to smoothly transition between states:
  `idle → uploading → success → error`
- On success: saves `session_id` to both React context and `localStorage`
  (so it persists across page refreshes)
- Redirects to `/dashboard` after 1.2 seconds

#### `pages/DashboardPage.tsx`

**What it does:** Shows 12 summary stat cards in a grid, plus two detail
panels (participation highlights and quick info).

**Data fetched:** `GET /api/dashboard/{session_id}`

**Key UI:** Uses the `StatCard` component with staggered animation delays
so cards pop in one by one (delay = index × 0.05 seconds).

#### `pages/AnalyticsPage.tsx`

**What it does:** The most chart-heavy page. Renders 10+ charts using
**Recharts** — a React chart library built on SVG.

**Charts included:**
- Area chart — messages over time (last 90 days)
- Bar chart — hourly activity (24 bars)
- Bar chart — day-of-week activity
- Donut/Pie chart — message distribution by participant
- Bar chart — monthly messages
- Horizontal bar — average reply time per person
- Emoji grid — top 16 emojis with counts
- Horizontal bar — top 15 most-used words
- Heatmap — a custom-built day × hour grid (7 rows × 24 cols)
- Bar chart — conversation starters

**Custom tooltip:** All charts use a shared `CustomTooltip` component
that matches the dark theme (dark background, no white box).

**Heatmap:** Not a library chart — it's built manually with nested `div`
elements. Color intensity is computed as `count / maxCount` which gives
a value between 0 and 1. This maps to `rgba(108, 99, 255, intensity)`.

#### `pages/ParticipantsPage.tsx`

**What it does:** Renders a profile card for each participant.

**Data fetched:** `GET /api/participants/{session_id}`

**Each card shows:**
- Name initial avatar with a unique color per person
- Percentage of all messages
- Message count, average length, average reply time
- Most active hour and weekday
- Favorite emoji
- Top 6 most-used words (as colored chips)
- AI-generated personality summary (labeled "For entertainment only")
- AI-generated nickname

#### `pages/RoastsPage.tsx`

**What it does:** Shows AI-generated roasts as **flip cards**.

**Flip card behavior:** Each `RoastCard` has an `isFlipped` state. When you
click it, it shows the disclaimer on the back using Framer Motion's
`AnimatePresence` + `rotateY` animation.

**Data fetched:** `GET /api/roasts/{session_id}`

**Safety:** A prominent disclaimer banner is shown at the top of the page
before any roast cards. Every card also has the disclaimer on its back.

**Re-roast button:** Clicking "Re-roast" calls the same endpoint with `force=true`
to bypass the cache and generate fresh roasts.

#### `pages/AwardsPage.tsx`

**What it does:** Shows wholesome AI-generated awards for each participant.

**Data fetched:** `GET /api/awards/{session_id}`

**Each award card has:**
- A large emoji (the award icon)
- Award title (e.g. "The Emoji Enthusiast Award")
- Recipient name
- Award description (funny but kind)
- Reason (based on actual data, e.g. "Used 847 emojis")

**Animation:** Cards use `scale: 0.9 → 1.0` spring animation with staggered
delays. They also slightly lift on hover (`y: -4`) for a satisfying feel.

#### `pages/InsightsPage.tsx`

**What it does:** Shows 6 AI-generated insight sections:
- Group Summary
- Conversation Highlights
- Funny Observations
- Group Dynamics
- Monthly Summary
- Personality Analysis

**Data fetched:** `GET /api/insights/{session_id}`

**Key behavior:** Sections where the AI returned `[AI content unavailable]`
are hidden automatically (the `InsightSection` component returns `null`).

#### `pages/TimelinePage.tsx`

**What it does:** A paginated view of all messages, styled to look like a chat.

**Data fetched:** `GET /api/timeline/{session_id}?page=X&sender=Y&type=Z`

**Features:**
- Filter by sender (dropdown populated from participants endpoint)
- Filter by message type (text / media / link / deleted)
- Pagination with previous/next buttons (60 messages per page)
- Each message has a colored avatar, sender name, timestamp, and content
- Deleted messages shown in red italic
- Media/link messages have badge icons

**Color assignment:** Each participant gets a consistent color by index in
the participants array. This color is used for their avatar and sender name.

#### `pages/SearchPage.tsx`

**What it does:** Search across all messages with multiple search modes.

**Data fetched:** `GET /api/search/{session_id}?q=...&search_type=...`

**Search types (toggle buttons):**
- Keyword → searches message content
- User → filters by sender name
- Emoji → finds messages containing a specific emoji
- Date → finds messages from a specific date

**Highlight feature:** The `HighlightText` component wraps matched terms
in a `<mark>` tag with a purple background, making results easy to scan.

**Pagination:** Results paginate at 20 per page.

#### `pages/ExportPage.tsx`

**What it does:** Lets the user choose which sections to include in the PDF
and trigger the generation.

**Data sent:** `POST /api/export/{session_id}` with a JSON body of options

**Toggle cards:** Each section option (AI Summary, Profiles, Awards, Roasts,
Charts) is a clickable card. Clicking it toggles the option on/off. The card
border and background change color when selected.

**Download flow:**
1. User clicks "Generate PDF Report"
2. API call fires, button shows spinner
3. When done, a green "PDF Ready!" card appears with a download link
4. The link points to the static file served from `/exports/` directory

---

### Components

#### `components/StatCard.tsx`

**What it does:** A single metric display box. Shows an icon, a number or
string value, and a label.

**Props:** `label`, `value`, `icon`, `color`, `delay`, `suffix`

**Animation:** Fades in from below with a configurable `delay` prop, so
a grid of stat cards can animate in sequence (cascade effect).

#### `components/PageHeader.tsx`

**What it does:** Consistent page title header with optional emoji, subtitle,
and badge (colored pill label).

**Props:** `title`, `subtitle`, `emoji`, `badge`

#### `components/Skeleton.tsx`

**What it does:** Gray animated placeholder blocks shown while data is loading.
Prevents layout shift (the page doesn't jump when data arrives).

Three variants:
- `Skeleton` — a single block with configurable height/width
- `SkeletonCard` — a card-shaped block with multiple rows
- `SkeletonChart` — a card with a tall chart-sized block

The animation is a CSS `@keyframes` shimmer effect defined in `index.css`.

---

### Hooks

#### `hooks/useSession.tsx`

**What it does:** A React Context that stores the current user's session.

**Why Context?** React components can't easily share state unless it flows
through props. Context lets any component, anywhere in the tree, read the
current session ID without prop-drilling.

**What it stores:**
- `sessionId` — the UUID returned from the upload API
- `filename` — the original chat filename
- `participantCount` — how many people are in the chat
- `messageCount` — total message count

**Persistence:** `sessionId` and `filename` are saved in `localStorage` so
they survive page refreshes. When `SessionProvider` mounts, it reads from
`localStorage` first.

**Usage in any component:**
```typescript
const { sessionId, filename } = useSession();
```

#### `hooks/useApi.ts`

**What it does:** A generic hook that abstracts the fetch → loading →
error → data pattern that every page needs.

**How it works:**
```typescript
function useApi<T>(fetcher: () => Promise<T>, deps: unknown[])
  → { data, loading, error, refetch }
```

Internally it uses `useEffect` to call `fetcher()` when `deps` change.
It sets `loading = true` at the start, and either sets `data` or `error`
when the promise resolves. A `cancelled` flag prevents state updates on
unmounted components (avoids memory leak warnings).

---

### Services (API Layer)

#### `services/api.ts`

**What it does:** All HTTP calls to the backend in one file. Uses **axios**
for HTTP requests (better error handling than `fetch`).

**Structure:** Every API endpoint has a corresponding function:
```typescript
export const getDashboard = (sessionId: string) =>
  axios.get<DashboardStats>(`/api/dashboard/${sessionId}`)
    .then(r => r.data);
```

**Why abstract this?** If the API URL changes, you change it in one place.
Pages don't need to know about HTTP — they just call `getDashboard(id)`.

**Axios default config:**
- `baseURL` is not set — all calls go to `/api/...` which Vite proxies to
  `localhost:8000`
- Request timeout: 30 seconds (AI generation can be slow)
- Default headers: `Content-Type: application/json`

---

### Types

#### `types/index.ts`

**What it does:** TypeScript type definitions for all API response shapes.
These mirror the Pydantic schemas in the backend.

**Why important?** TypeScript checks that your component code matches the
expected data shape. If the API returns `total_messages` but your component
reads `totalMessages`, TypeScript will show an error before you even run the app.

**Key types defined:**
- `UploadResponse` — returned after uploading a chat
- `DashboardStats` — all the numbers on the dashboard
- `AnalyticsData` — all chart data arrays
- `ParticipantCard` — per-person profile data
- `RoastsResponse`, `RoastItem` — roasts data
- `AwardsResponse`, `AwardItem` — awards data
- `AIInsightResponse` — AI insights data
- `TimelineResponse`, `TimelineMessage` — paginated messages
- `SearchResult` — search results

---

## Database Schema

```
chat_sessions
├── session_id (TEXT, PK)     - UUID like "abc123-..."
├── filename (TEXT)           - "WhatsApp Chat - Friends.txt"
├── chat_type (TEXT)          - "group" or "personal"
├── total_messages (INT)      - 5000
├── total_participants (INT)  - 4
├── start_date (DATETIME)     - first message timestamp
├── end_date (DATETIME)       - last message timestamp
├── created_at (DATETIME)     - when uploaded
└── raw_stats (TEXT)          - JSON blob of all analytics

messages
├── id (INT, PK, auto)
├── session_id (TEXT, FK → chat_sessions)
├── timestamp (DATETIME)
├── sender (TEXT)
├── content (TEXT)
├── message_type (TEXT)       - text/media/deleted/link/system
├── word_count (INT)
├── char_count (INT)
├── has_emoji (BOOL)
└── has_link (BOOL)

participants
├── id (INT, PK, auto)
├── session_id (TEXT, FK → chat_sessions)
├── name (TEXT)
├── total_messages (INT)
├── percentage (FLOAT)
├── avg_message_length (FLOAT)
├── avg_reply_time_minutes (FLOAT)
├── most_active_hour (INT)
├── most_active_weekday (TEXT)
├── favorite_emoji (TEXT)
└── most_used_words (TEXT)    - JSON array

ai_insights
├── id (INT, PK, auto)
├── session_id (TEXT, FK → chat_sessions)
├── insight_type (TEXT)       - "roasts"/"awards"/"insights"
├── content (TEXT)            - JSON blob of AI content
└── created_at (DATETIME)
```

---

## API Endpoints Reference

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| POST | `/api/upload` | Upload WhatsApp .txt |
| GET | `/api/dashboard/{id}` | Summary statistics |
| GET | `/api/analytics/{id}` | All chart data |
| GET | `/api/participants/{id}` | Participant profiles |
| GET | `/api/roasts/{id}` | AI roasts (cached) |
| GET | `/api/awards/{id}` | AI awards (cached) |
| GET | `/api/insights/{id}` | AI insights (cached) |
| GET | `/api/timeline/{id}` | Paginated messages |
| GET | `/api/search/{id}` | Search messages |
| POST | `/api/export/{id}` | Generate PDF |

Interactive docs: **http://localhost:8000/docs**

---

## Deployment Instructions

### Option 1 — Local (Development)

**Start Backend:**
```bash
cd backend
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux
uvicorn app.main:app --reload --port 8000
```

**Start Frontend:**
```bash
cd frontend
npm run dev
```

Open: http://localhost:5173

---

### Option 2 — Docker Compose (Easiest for production-like setup)

**Prerequisite:** Docker Desktop installed

```bash
# In the project root (where docker-compose.yml is)
# 1. Create .env
echo OPENAI_API_KEY=your-key-here > .env

# 2. Build and start both services
docker-compose up --build

# 3. Stop
docker-compose down
```

**What happens:**
- Docker builds the Python backend image (installs all packages)
- Docker builds the React frontend (npm build → nginx serves static files)
- Nginx proxies `/api` requests to the backend
- Both services run together

---

### Option 3 — Free Cloud (Render.com)

**Backend:**
1. Push your code to a GitHub repo
2. Go to render.com → New → Web Service
3. Connect your GitHub repo
4. Set these values:
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Add environment variables (OPENAI_API_KEY, etc.)

**Frontend:**
1. Go to render.com → New → Static Site
2. Connect same GitHub repo
3. Set these values:
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
4. Add env variable: `VITE_API_URL=https://your-backend.onrender.com`

Then update `frontend/vite.config.ts` proxy target to your Render backend URL.

---

### Option 4 — Free Cloud (Railway.app)

1. Go to railway.app → New Project → GitHub Repo
2. Railway auto-detects Python and Node
3. Add environment variables in the dashboard
4. Railway gives you a public URL automatically

---

### Option 5 — Ubuntu VPS (Full Control)

```bash
# On your server:
sudo apt update
sudo apt install python3-pip python3-venv nodejs npm nginx git

# Clone project
git clone https://github.com/yourusername/chatroast-ai /opt/chatroast
cd /opt/chatroast

# Backend
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
nano .env   # add your OPENAI_API_KEY

# Create systemd service (auto-start on reboot)
sudo tee /etc/systemd/system/chatroast.service <<EOF
[Unit]
Description=ChatRoast AI Backend
After=network.target
[Service]
WorkingDirectory=/opt/chatroast/backend
ExecStart=/opt/chatroast/backend/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
Restart=always
User=www-data
[Install]
WantedBy=multi-user.target
EOF

sudo systemctl enable chatroast
sudo systemctl start chatroast

# Frontend build
cd /opt/chatroast/frontend
npm install
npm run build

# Nginx config
sudo tee /etc/nginx/sites-available/chatroast <<EOF
server {
    listen 80;
    server_name your-domain.com;
    root /opt/chatroast/frontend/dist;
    index index.html;

    location / { try_files \$uri \$uri/ /index.html; }
    location /api { proxy_pass http://127.0.0.1:8000; }
    location /exports { proxy_pass http://127.0.0.1:8000; }
    location /health { proxy_pass http://127.0.0.1:8000; }
}
EOF

sudo ln -s /etc/nginx/sites-available/chatroast /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl restart nginx
```

Add SSL with Certbot:
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

### Switching AI Providers

Update these two lines in `backend/.env`:

```bash
# Free: Ollama (runs on your own machine)
OPENAI_BASE_URL=http://localhost:11434/v1
OPENAI_API_KEY=ollama
OPENAI_MODEL=llama3.2

# Fast + cheap: Groq
OPENAI_BASE_URL=https://api.groq.com/openai/v1
OPENAI_API_KEY=your-groq-key
OPENAI_MODEL=llama-3.1-8b-instant

# More options: OpenRouter
OPENAI_BASE_URL=https://openrouter.ai/api/v1
OPENAI_API_KEY=your-openrouter-key
OPENAI_MODEL=openai/gpt-4o-mini
```

No code changes needed — the app reads these at startup.

---

*Questions? Open an issue on GitHub or read the source — every file has
docstrings explaining what it does.*
