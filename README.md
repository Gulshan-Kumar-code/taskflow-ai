# TaskFlow AI — Smart Task Routing

> AI-powered task management with automatic categorization, skill-based moderator assignment, and real-time notifications.

[![Stack](https://img.shields.io/badge/Stack-Next.js%20%2B%20NestJS%20%2B%20MongoDB-blue)]() [![AI](https://img.shields.io/badge/AI-Google%20Gemini-orange)]() [![Jobs](https://img.shields.io/badge/Jobs-Inngest-purple)]()

## What's Inside

TaskFlow AI is a **production-grade reference implementation** of an agentic task routing system. When a user creates a task, an LLM agent (Google Gemini) automatically:

1. **Categorizes** the task (bug, feature, support, documentation, other)
2. **Assigns a priority** (low, medium, high, critical)
3. **Extracts required skills** (e.g. `["react", "jwt", "debugging"]`)
4. **Generates helpful notes** for the assigned moderator
5. **Matches the best moderator** by skill overlap + current load
6. **Auto-assigns or escalates to admin** based on a 70% match threshold
7. **Sends real-time + email notifications**
8. **Re-tries / escalates** if left unattended (via Inngest)

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  USER INTERFACE (Next.js 15 App Router + Tailwind + shadcn/ui)             │
│  Login • Dashboard • Task List • Kanban Board • Real-Time Feed             │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │  REST + WebSocket
┌──────────────────────────────▼──────────────────────────────────────────────┐
│  NESTJS API                                                               │
│  ┌────────────┐ ┌────────────┐ ┌──────────────┐ ┌──────────────────────┐  │
│  │  Auth/JWT  │ │  Tasks     │ │ AI Service   │ │  Matching Service    │  │
│  │  (Users)   │ │  CRUD      │ │ (Gemini)     │ │  (Jaccard + load)    │  │
│  └────────────┘ └────────────┘ └──────────────┘ └──────────────────────┘  │
│           │               │              │               │                  │
│           └───────────────┴──────────────┴───────────────┘                  │
│                                  │                                          │
│                       ┌──────────▼──────────┐                              │
│                       │  Inngest Workflows  │  (categorize → match → assign)│
│                       └──────────┬──────────┘                              │
│                                  │                                          │
│                       ┌──────────▼──────────┐                              │
│                       │  Notifications GW   │  (WebSocket + Email)         │
│                       └─────────────────────┘                              │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
                ┌──────────────┼──────────────┐
                ▼              ▼              ▼
        ┌─────────────┐  ┌──────────┐  ┌──────────────┐
        │  MongoDB    │  │  Gemini  │  │  SMTP / SSE  │
        └─────────────┘  └──────────┘  └──────────────┘
```

## Tech Stack

| Layer            | Tech                                                     |
|------------------|----------------------------------------------------------|
| Frontend         | Next.js 15 (App Router), TypeScript, Tailwind, shadcn/ui |
| Real-time        | Socket.IO over WebSocket                                |
| Backend          | NestJS 10, TypeScript, Mongoose                         |
| AI               | Google Gemini 2.5 Flash (`@google/generative-ai`)        |
| Background Jobs  | Inngest                                                  |
| Database         | MongoDB 7                                                |
| Auth             | JWT (access + refresh), bcrypt                          |
| Email            | Nodemailer (SMTP)                                       |
| Containerization | Docker + docker-compose                                 |
| Deploy Targets   | Vercel (frontend) + Render/Railway (backend) + Atlas (db)|

## Quick Start

### 1. Clone & install

```bash
git clone https://github.com/yourusername/taskflow-ai
cd taskflow-ai

# Backend
cd backend
cp .env.example .env       # fill in your keys
npm install
npm run start:dev

# Frontend (new terminal)
cd ../frontend
cp .env.local.example .env.local
npm install
npm run dev
```

### 2. Get your API keys

- **Gemini** → https://aistudio.google.com/apikey (free)
- **MongoDB** → local install or [Atlas free tier](https://www.mongodb.com/cloud/atlas)
- **Inngest** → `npx inngest-cli@latest dev` for local dev (free)

### 3. Open the app

- Frontend → http://localhost:3000
- Backend  → http://localhost:4000/api/v1
- Inngest  → http://localhost:8288 (local dev UI)

## Project Structure

```
taskflow-ai/
├── backend/                 # NestJS API
│   ├── src/
│   │   ├── modules/
│   │   │   ├── users/       # Auth, JWT, profiles
│   │   │   ├── tasks/       # Task CRUD + assignment
│   │   │   ├── ai/          # Gemini client + prompts
│   │   │   ├── matching/    # Skill match algorithm
│   │   │   ├── inngest/     # Background workflows
│   │   │   └── notifications/  # WebSocket gateway
│   │   ├── common/          # Guards, filters, decorators
│   │   └── main.ts
│   ├── .env.example
│   ├── package.json
│   └── Dockerfile
│
├── frontend/                # Next.js app
│   ├── app/
│   │   ├── (auth)/          # Login + register
│   │   ├── (dashboard)/     # Protected pages
│   │   └── api/             # Proxy routes (optional)
│   ├── components/          # shadcn/ui + custom
│   ├── hooks/               # useAuth, useSocket, useTasks
│   ├── lib/                 # API client, utils
│   ├── .env.local.example
│   ├── package.json
│   └── Dockerfile
│
├── docker-compose.yml
└── README.md
```

## The AI Prompts (Core IP)

We use **two** Gemini prompts. Full text in [`backend/src/modules/ai/prompts.ts`](backend/src/modules/ai/prompts.ts).

**Prompt 1 — Categorization (single shot, structured JSON output):**

> Analyze the following task and return a JSON object with: category, priority, suggestedSkills, aiNotes, confidenceScore. Return ONLY valid JSON. No markdown, no extra text.

**Prompt 2 — Match explanation (for UI feedback):**

> Generate a short, human-friendly explanation (1-2 sentences) for why this moderator is the best fit.

## Smart Matching Algorithm

We compute a **weighted Jaccard similarity** between the task's `suggestedSkills` and each moderator's `skills[]`, then divide by their current `taskLoad`:

```
matchScore = (|A ∩ B| / |A ∪ B|) × 100 × loadFactor
where loadFactor = max(0.2, 1 - taskLoad / 5)
```

If the best match is **≥ 70%**, auto-assign. Otherwise escalate to admin.

## License

MIT
