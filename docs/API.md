# API Documentation

## Base URL

```
http://localhost:8000
```

All data endpoints are prefixed with `/api`.

---

## Endpoints

### Health Check

```
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "service": "ChatRoast AI",
  "version": "1.0.0",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

---

### Upload Chat

```
POST /api/upload
Content-Type: multipart/form-data
Body: file (*.txt)
```

**Response:**
```json
{
  "session_id": "uuid-string",
  "message": "Chat processed successfully! 🔥",
  "status": "ready",
  "total_messages": 5000,
  "total_participants": 4,
  "participants": ["Alice", "Bob", "Charlie", "Dave"]
}
```

**Errors:**
- `400` — Invalid file type or empty file
- `413` — File too large (> 50MB)
- `422` — Unable to parse chat format

---

### Dashboard Stats

```
GET /api/dashboard/{session_id}
```

**Response:**
```json
{
  "total_messages": 5000,
  "total_participants": 4,
  "most_active_participant": "Alice",
  "least_active_participant": "Dave",
  "longest_message_sender": "Bob",
  "longest_message_chars": 850,
  "avg_message_length": 45.2,
  "avg_response_time_minutes": 12.5,
  "total_links": 120,
  "total_media": 350,
  "total_deleted": 22,
  "most_active_day": "2024-01-15",
  "most_active_hour": 21,
  "chat_duration_days": 365,
  "messages_per_day": 13.7,
  "start_date": "2023-01-01",
  "end_date": "2024-01-01",
  "chat_type": "group",
  "filename": "WhatsApp Chat - Friends.txt"
}
```

---

### Participant Cards

```
GET /api/participants/{session_id}
```

**Response:** Array of participant objects with stats, AI nicknames, personality summaries.

---

### Analytics Data

```
GET /api/analytics/{session_id}
```

Returns chart-ready data arrays for all analytics views.

---

### Roasts

```
GET /api/roasts/{session_id}
```

Generates and returns AI roasts (cached after first generation).

---

### Awards

```
GET /api/awards/{session_id}
```

Generates and returns wholesome awards (cached after first generation).

---

### Timeline

```
GET /api/timeline/{session_id}?page=1&page_size=50&sender=Alice&message_type=text
```

Paginated message history with optional filters.

---

### AI Insights

```
GET /api/insights/{session_id}
```

Returns group summary, highlights, funny observations, personality analysis.

---

### Search

```
GET /api/search/{session_id}?q=hello&search_type=keyword&page=1
```

**Search types:** `keyword`, `user`, `emoji`, `date`

---

### Export PDF

```
POST /api/export/{session_id}
Content-Type: application/json

{
  "include_roasts": true,
  "include_awards": true,
  "include_charts": true,
  "include_profiles": true,
  "include_ai_summary": true
}
```

**Response:**
```json
{
  "download_url": "/exports/chatroast_abc123_xyz.pdf",
  "filename": "chatroast_abc123_xyz.pdf",
  "size_bytes": 245760
}
```

---

## Error Format

All errors follow:
```json
{
  "detail": "Human-readable error message"
}
```

## Rate Limits

No rate limiting is implemented in the default setup. Consider adding API key authentication and rate limiting for production deployments.
