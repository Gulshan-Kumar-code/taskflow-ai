# TaskFlow AI — Setup Guide

This document walks you from zero to a running TaskFlow AI in 5 minutes.

## Prerequisites

- **Node.js 20+** — https://nodejs.org
- **MongoDB 7+** — either local or a free [Atlas cluster](https://www.mongodb.com/cloud/atlas)
- **Optional**: [Gemini API key](https://aistudio.google.com/apikey) (the system runs in mock mode without it)

---

## Option 1 — Docker (recommended, fastest)

```bash
# 1. Set your Gemini key in backend/.env
cd backend
cp .env.example .env
# Edit .env and paste your GEMINI_API_KEY

# 2. Boot the whole stack
cd ..
docker-compose up -d

# 3. (Optional) seed demo data
docker-compose exec backend npm run seed

# 4. Open the app
# Frontend → http://localhost:3000
# Backend  → http://localhost:4000/api/docs
# Inngest  → http://localhost:8288
```

Demo accounts (after seed):
- **admin@taskflow.dev** / `password123`
- **sarah@taskflow.dev** / `password123` (moderator, React/CSS specialist)
- **alex@taskflow.dev** / `password123` (moderator, Node/Auth specialist)

---

## Option 2 — Local dev (no Docker)

### Step 1: Start MongoDB

```bash
# macOS (Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Or run a quick Docker Mongo
docker run -d -p 27017:27017 --name mongo mongo:7
```

### Step 2: Backend

```bash
cd backend
cp .env.example .env
# (Optional) paste your GEMINI_API_KEY into .env

npm install
npm run start:dev          # http://localhost:4000

# In another terminal — seed demo data
npm run seed
```

### Step 3: Frontend

```bash
cd ../frontend
cp .env.local.example .env.local
npm install
npm run dev                # http://localhost:3000
```

### Step 4: (Optional) Inngest dev server

Inngest powers the background workflows. Without it, the system falls back to inline execution.

```bash
npx inngest-cli@latest dev -u http://localhost:4000/api/inngest
# UI: http://localhost:8288
```

---

## What to try first

1. **Login** as `admin@taskflow.dev` / `password123`
2. **Click "+ New Task"** in the top right
3. **Type**: *"The login button is broken on iOS Safari — users tap and nothing happens"*
4. **Submit** and watch the dashboard:
   - The task appears in the list (status: `pending`)
   - Within ~1 second, AI categorizes it (status: `categorized`)
   - The matching engine picks the best moderator (status: `assigned`)
   - You see a real-time notification in the right sidebar
5. **Click into the task** to see:
   - AI-generated notes
   - Match score and explanation ("Why this moderator?")
   - Full activity history

## What to try next

- **Drag a task** across the Kanban columns to change status
- **Click "Re-run AI"** on a task to see live re-categorization
- **Login as Sarah** (the assigned moderator) and mark the task "in progress"
- **Create a task with weird skills** to see the escalation path trigger
- **Open Analytics** for the full leaderboard and skill-demand chart

---

## API Quick Reference

Once the backend is running, visit http://localhost:4000/api/docs for the full Swagger UI.

```bash
# Login
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@taskflow.dev","password":"password123"}'

# List tasks (paste the accessToken from above)
curl http://localhost:4000/api/v1/tasks \
  -H "Authorization: Bearer $TOKEN"

# Create a task
curl -X POST http://localhost:4000/api/v1/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"My task","description":"Something is broken"}'
```

---

## Deploying to production

- **Frontend** → Vercel (one click, set `NEXT_PUBLIC_API_URL` to your backend URL)
- **Backend** → Render / Railway / Fly.io
  - Build: `npm run build`
  - Start: `node dist/main.js`
- **Database** → MongoDB Atlas free tier
- **Inngest** → [inngest.com](https://www.inngest.com) (free tier covers most side-projects)

---

## Troubleshooting

| Issue | Fix |
|---|---|
| `ECONNREFUSED 127.0.0.1:27017` | MongoDB isn't running. Start it (or use Atlas). |
| AI always returns mock data | `GEMINI_API_KEY` missing or invalid. Restart the backend after setting. |
| WebSocket won't connect | Check `NEXT_PUBLIC_WS_URL` matches the backend URL. CORS must allow the frontend origin. |
| `Cannot find module '@/...'` | Frontend aliases need `tsconfig.json` paths (already configured). Restart the TS server. |
| Tasks stuck in "pending" | Either run `npx inngest-cli@latest dev` or rely on the inline fallback. Check the backend logs. |

---

## Where to look in the code

| You want to... | Open this file |
|---|---|
| Change the AI prompt | `backend/src/modules/ai/prompts.ts` |
| Tune the matching algorithm | `backend/src/modules/matching/matching.service.ts` |
| Add a new field to Task | `backend/src/modules/tasks/entities/task.entity.ts` + `frontend/types/index.ts` |
| Add a new status column to Kanban | `frontend/lib/utils.ts` (`STATUSES`) |
| Customize the email template | `backend/src/modules/tasks/email.service.ts` |
| Add a new Inngest workflow | `backend/src/modules/inngest/functions/` |
| Modify the WebSocket events | `backend/src/modules/notifications/notifications.gateway.ts` |
