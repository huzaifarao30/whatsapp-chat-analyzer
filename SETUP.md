# ChatRoast AI — Complete Setup & Deployment Guide

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Quick Start (Local)](#quick-start-local)
3. [Backend Setup (Detailed)](#backend-setup)
4. [Frontend Setup (Detailed)](#frontend-setup)
5. [Environment Variables](#environment-variables)
6. [Getting an API Key](#getting-an-api-key)
7. [Running Tests](#running-tests)
8. [Docker Deployment](#docker-deployment)
9. [Production Deployment](#production-deployment)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

| Tool | Minimum Version | Check Command |
|------|----------------|---------------|
| Python | 3.10+ | `python --version` |
| Node.js | 18+ | `node --version` |
| npm | 9+ | `npm --version` |
| Git | Any | `git --version` |

---

## Quick Start (Local)

### 1. Clone / Download

```bash
git clone https://github.com/yourusername/chatroast-ai.git
cd chatroast-ai
```

### 2. Backend (Terminal 1)

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate — Windows:
venv\Scripts\activate
# Activate — macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env          # Windows
cp .env.example .env            # macOS/Linux

# Edit .env and add your OpenAI API key
notepad .env                    # Windows
nano .env                       # macOS/Linux

# Start backend
uvicorn app.main:app --reload --port 8000
```

Backend will be running at: **http://localhost:8000**
Swagger docs at: **http://localhost:8000/docs**

### 3. Frontend (Terminal 2)

```bash
cd frontend
npm install
npm run dev
```

Frontend will be running at: **http://localhost:5173**

---

## Backend Setup (Detailed)

### Directory Structure

```
backend/
├── app/
│   ├── api/          # Route handlers (upload, dashboard, roasts, etc.)
│   ├── ai/           # OpenAI integration
│   ├── analytics/    # Data analytics engine (pandas)
│   ├── parser/       # WhatsApp .txt file parser
│   ├── services/     # Business logic
│   ├── models/       # SQLAlchemy ORM models
│   ├── schemas/      # Pydantic validation schemas
│   ├── utils/        # Helper utilities
│   ├── config.py     # App configuration
│   └── main.py       # FastAPI app entry point
├── tests/            # Unit + integration tests
├── uploads/          # Temporary uploaded files (auto-created)
├── exports/          # Generated PDF reports (auto-created)
├── requirements.txt
├── pytest.ini
└── .env
```

### Key Commands

```bash
# Start with auto-reload (development)
uvicorn app.main:app --reload --port 8000

# Start production mode
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4

# Run tests
pytest tests/ -v

# Run specific test
pytest tests/test_parser.py -v
```

---

## Frontend Setup (Detailed)

### Directory Structure

```
frontend/
├── src/
│   ├── components/   # Reusable UI components
│   ├── pages/        # Route-level pages
│   ├── hooks/        # Custom React hooks
│   ├── services/     # API service layer (axios)
│   ├── types/        # TypeScript type definitions
│   └── utils/        # Utility functions
├── index.html
├── vite.config.ts    # Vite config with API proxy
└── package.json
```

### Key Commands

```bash
# Development server
npm run dev

# Production build
npm run build

# Preview production build
npm run preview
```

---

## Environment Variables

Create `backend/.env` from `backend/.env.example`:

```env
# ─── AI Configuration ────────────────────────────────────
OPENAI_API_KEY=sk-your-key-here
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini

# ─── Database ─────────────────────────────────────────────
DATABASE_URL=sqlite:///./chatroast.db

# ─── Security ─────────────────────────────────────────────
SECRET_KEY=replace-with-a-random-secure-string

# ─── CORS ─────────────────────────────────────────────────
CORS_ORIGINS=http://localhost:5173

# ─── File Limits ──────────────────────────────────────────
MAX_UPLOAD_SIZE_MB=50
UPLOAD_DIR=uploads
EXPORT_DIR=exports
```

### Using Alternative AI Providers

You can use any OpenAI-compatible API:

```env
# OpenRouter
OPENAI_BASE_URL=https://openrouter.ai/api/v1
OPENAI_API_KEY=your-openrouter-key
OPENAI_MODEL=openai/gpt-4o-mini

# Groq
OPENAI_BASE_URL=https://api.groq.com/openai/v1
OPENAI_API_KEY=your-groq-key
OPENAI_MODEL=llama3-8b-8192

# Ollama (local, free)
OPENAI_BASE_URL=http://localhost:11434/v1
OPENAI_API_KEY=ollama
OPENAI_MODEL=llama3.2
```

---

## Getting an API Key

### Option 1: OpenAI (Recommended)

1. Go to [platform.openai.com](https://platform.openai.com)
2. Sign up / Log in
3. Navigate to **API Keys** → **Create new secret key**
4. Copy the key to your `.env` file

**Estimated cost:** Analyzing a typical chat costs ~$0.01-0.05 (GPT-4o-mini)

### Option 2: Free — Ollama (Local)

```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Pull a model
ollama pull llama3.2

# Update .env:
# OPENAI_BASE_URL=http://localhost:11434/v1
# OPENAI_API_KEY=ollama
# OPENAI_MODEL=llama3.2
```

### Option 3: Free — OpenRouter

1. Go to [openrouter.ai](https://openrouter.ai)
2. Sign up and get a free API key
3. Use model `openai/gpt-4o-mini` (has free tier)

---

## Running Tests

```bash
cd backend

# Activate virtual environment first
venv\Scripts\activate    # Windows
source venv/bin/activate # macOS/Linux

# Run all unit tests
pytest tests/ -v

# Run integration tests (requires backend to be running)
python -X utf8 tests/integration_test.py

# Run with coverage
pip install pytest-cov
pytest tests/ --cov=app --cov-report=html
```

---

## Docker Deployment

### Prerequisites
- Docker Desktop installed

### Start with Docker Compose

```bash
# 1. Set your API key
echo "OPENAI_API_KEY=your-key-here" > .env

# 2. Build and start
docker-compose up --build

# 3. Open browser
# Frontend: http://localhost:5173
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

### Stop

```bash
docker-compose down
```

---

## Production Deployment

### Option A: Railway (Free Tier Available)

1. Push your code to GitHub
2. Go to [railway.app](https://railway.app)
3. Connect your GitHub repo
4. Add environment variables in Railway dashboard
5. Railway auto-detects Python and deploys the backend
6. Deploy frontend to Vercel (see below)

### Option B: Render (Free Tier Available)

**Backend:**
1. Create a new **Web Service** on [render.com](https://render.com)
2. Connect your repo
3. Build command: `pip install -r backend/requirements.txt`
4. Start command: `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Add environment variables

**Frontend:**
1. Create a new **Static Site** on Render
2. Build command: `cd frontend && npm install && npm run build`
3. Publish directory: `frontend/dist`
4. Add `VITE_API_URL=https://your-backend.onrender.com` env var

### Option C: VPS (Ubuntu/Debian)

```bash
# Install system deps
sudo apt update && sudo apt install python3-pip python3-venv nodejs npm nginx

# Clone project
git clone https://github.com/you/chatroast-ai /opt/chatroast-ai
cd /opt/chatroast-ai

# Backend setup
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# edit .env with your values

# Backend systemd service
sudo tee /etc/systemd/system/chatroast-backend.service > /dev/null <<EOF
[Unit]
Description=ChatRoast AI Backend
After=network.target

[Service]
WorkingDirectory=/opt/chatroast-ai/backend
ExecStart=/opt/chatroast-ai/backend/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl enable chatroast-backend
sudo systemctl start chatroast-backend

# Frontend build
cd /opt/chatroast-ai/frontend
npm install && npm run build

# Nginx config
sudo tee /etc/nginx/sites-available/chatroast > /dev/null <<EOF
server {
    listen 80;
    server_name yourdomain.com;

    root /opt/chatroast-ai/frontend/dist;
    index index.html;

    location / {
        try_files \$uri \$uri/ /index.html;
    }

    location /api {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
    }

    location /exports {
        proxy_pass http://127.0.0.1:8000;
    }
}
EOF

sudo ln -s /etc/nginx/sites-available/chatroast /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl restart nginx
```

---

## Troubleshooting

### Backend won't start

```bash
# Check Python version
python --version  # Must be 3.10+

# Check if port is in use
netstat -an | findstr 8000  # Windows
lsof -i :8000               # macOS/Linux

# Reinstall dependencies
pip install --force-reinstall -r requirements.txt
```

### "Unable to parse chat" error

- Make sure the file is a genuine WhatsApp export (`.txt` format)
- Export without media: **Chat → ⋮ → More → Export Chat → Without Media**
- Try exporting from a different device
- Check the file isn't empty (min 2 messages required)

### AI content shows "[AI content unavailable]"

- Check your `OPENAI_API_KEY` is set correctly in `.env`
- Verify the API key has credits/quota
- Check `OPENAI_BASE_URL` points to the correct endpoint
- Try `OPENAI_MODEL=gpt-4o-mini` (cheaper, widely available)

### Frontend can't connect to backend

- Ensure backend is running on port 8000
- Check the `vite.config.ts` proxy settings
- Verify `CORS_ORIGINS=http://localhost:5173` in backend `.env`

### "Module not found" Python errors

```bash
# Make sure you activated your virtualenv!
venv\Scripts\activate   # Windows
source venv/bin/activate # macOS/Linux
pip install -r requirements.txt
```

---

## WhatsApp Export Instructions

### Android

1. Open WhatsApp → Open the chat
2. Tap ⋮ (three dots) → **More** → **Export chat**
3. Choose **Without Media**
4. Save the `.txt` file

### iPhone / iOS

1. Open WhatsApp → Open the chat
2. Tap the contact name at the top → **Export Chat**
3. Choose **Without Media**
4. AirDrop / email the `.txt` file to yourself

---

*ChatRoast AI — Built with FastAPI, React, and a lot of ☕*
