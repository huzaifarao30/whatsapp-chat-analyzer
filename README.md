# ChatRoast AI 🔥

> **Upload your WhatsApp chat. Get roasted. Collect awards. View beautiful analytics.**

A full-stack web application that turns your WhatsApp group chat export into a polished, interactive analytics dashboard — complete with AI-generated roasts, wholesome awards, personality insights, and a beautiful PDF report.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 📊 **Rich Analytics** | Heatmaps, hourly/daily/monthly charts, message trends |
| 👥 **Participant Profiles** | Per-person stats, response times, favorite emojis, top words |
| 🔥 **AI Roasts** | Playful, kind-hearted roasts for each participant |
| 🏆 **Wholesome Awards** | Custom awards celebrating everyone's chat style |
| 🤖 **AI Insights** | Group summaries, personality analysis, funny observations |
| 💬 **Timeline** | Paginated, filterable message history |
| 🔍 **Search** | Search by keyword, user, emoji, or date |
| 📄 **PDF Export** | Downloadable, shareable professional report |

---

## 🖥️ Tech Stack

**Frontend**
- React 18 + TypeScript + Vite
- Tailwind CSS v4
- Framer Motion (animations)
- Recharts (charts)
- React Router v6

**Backend**
- Python 3.10+ / FastAPI
- SQLAlchemy + SQLite
- Pandas + NumPy (analytics)
- OpenAI SDK (AI features)
- ReportLab (PDF generation)

---

## 🚀 Quick Start

### 1. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
cp .env.example .env
# Add your OPENAI_API_KEY to .env
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** and upload a WhatsApp `.txt` export!

---

## 📁 Project Structure

```
chatroast-ai/
├── backend/
│   ├── app/
│   │   ├── api/          # Route handlers
│   │   ├── ai/           # OpenAI integration
│   │   ├── analytics/    # Data engine (pandas)
│   │   ├── parser/       # WhatsApp parser
│   │   ├── services/     # Business logic
│   │   ├── models/       # DB models
│   │   └── schemas/      # Pydantic schemas
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/        # Route pages
│   │   ├── components/   # UI components
│   │   ├── hooks/        # React hooks
│   │   └── services/     # API layer
│   └── package.json
├── docs/                 # Architecture & API docs
├── docker-compose.yml
└── SETUP.md              # Full setup guide
```

---

## 📱 How to Export WhatsApp Chat

1. Open WhatsApp and navigate to your chat
2. Tap **⋮ → More → Export Chat**
3. Choose **Without Media**
4. Save the `.txt` file
5. Upload it to ChatRoast AI!

---

## ⚠️ AI Disclaimer

All AI-generated content (roasts, awards, personality analysis, insights) is **for entertainment purposes only**, generated based on observable chat patterns. It is **not** factual psychological analysis and should not be taken seriously.

---

## 📄 Full Documentation

- [SETUP.md](./SETUP.md) — Complete setup, run, and deployment instructions
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — System architecture overview
- [docs/API.md](./docs/API.md) — API endpoint reference

---

## 📝 License

MIT License — free to use, share, and modify.

---

*Made with ❤️ and way too much caffeine.*
