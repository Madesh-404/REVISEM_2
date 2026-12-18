# REVISEM — Smart Revision Planner

REVISEM is a full-stack study and adaptive revision planning application built with **React**, **Express.js**, and **PostgreSQL (NeonDB)**. It helps students and professionals organize study plans, break subjects into topics, and maintain an adaptive spaced-revision schedule based on daily capacity and recall performance.

## Core Capabilities

1. **Authentication & Ownership Isolation**: JWT Bearer authentication with `bcrypt` password hashing and per-user PostgreSQL ownership checks across every study plan, subject, topic, and revision.
2. **Study Plan, Subject & Topic Management**: Create, edit, archive/restore, and delete study plans with target dates and daily study capacities; organize subjects with accent colors and topics with difficulty (`EASY` | `MEDIUM` | `HARD`), priority (`LOW` | `MEDIUM` | `HIGH`), and estimated minutes.
3. **Automatic & Adaptive Revision Engine** (`server/src/services/revisionEngine.js`):
   - Automatically schedules a topic's initial revision for the **following day**.
   - Surfaces **Overdue**, **Today**, **Upcoming**, and **History** revision buckets, preserving missed sessions until completed or skipped.
   - Evaluates daily study capacity and flags **overload warnings** without silently dropping scheduled revisions.
   - Computes adaptive next intervals on completion (`POOR` → next day, `AVERAGE` → ~3+ days, `EXCELLENT` → ~7+ days, modulated by revision count, difficulty, priority, and previous interval).
4. **Live Analytics Dashboard**: Real-time PostgreSQL aggregations for completion progress, today's capacity load, 7-day daily workload forecast, recall distribution, struggling topics requiring attention, and recent activity.

---

## Project Structure

```text
Revisem_2.0/
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── config/         # env.js, db.js (pg.Pool + Neon SSL)
│   │   ├── controllers/    # HTTP request/response handlers
│   │   ├── db/             # schema.sql, migrate.js, parameterized query modules
│   │   ├── middleware/     # JWT auth, security headers, rate limiter, error handler
│   │   ├── routes/         # REST API route definitions
│   │   ├── services/       # Business logic & isolated revisionEngine.js
│   │   ├── utils/          # AppError, asyncHandler, response & validators
│   │   ├── app.js
│   │   └── server.js
│   └── tests/              # Unit & live NeonDB integration tests (node --test)
└── client/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── components/     # Navbar, Sidebar, Modal, Cards, WorkloadChart, RevisionList
        ├── context/        # AuthContext
        ├── hooks/          # useAuth
        ├── layouts/        # AppLayout
        ├── pages/          # Landing, Register, Login, Dashboard, Plans, PlanDetail, Revisions, Settings
        ├── services/       # Centralized Fetch API wrapper + domain services
        ├── styles/         # Modular plain CSS (tokens, global, layout, components)
        └── utils/          # Formatters & badge metadata
```

---

## Local Development Setup

### 1. Prerequisites
- Node.js 20+ and npm
- A PostgreSQL database (configured for NeonDB or local PostgreSQL)

### 2. Backend Setup (`server/`)
```bash
cd server
npm install
```

Copy `.env.example` to `.env` (if not already present) and fill in your credentials:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
DATABASE_URL=postgresql://USER:PASSWORD@HOST/neondb?sslmode=require
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
```

Apply the PostgreSQL schema and start the API:
```bash
npm run db:migrate
npm run dev
```

### 3. Frontend Setup (`client/`)
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. In local development, Vite proxies `/api/*` requests to `http://localhost:5000`.

---

## Testing & Verification

Run all backend unit and PostgreSQL integration tests (automatically runs schema migration first via `pretest`):
```bash
cd server
npm test
```

Build the React frontend for production:
```bash
cd client
npm run build
```

---

## REST API Overview

| Group | Endpoints |
| :--- | :--- |
| **Health** | `GET /api/health` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/me` |
| **Study Plans** | `GET /api/plans`, `POST /api/plans`, `GET /api/plans/:id`, `PATCH /api/plans/:id`, `DELETE /api/plans/:id` |
| **Subjects** | `GET /api/plans/:planId/subjects`, `POST /api/plans/:planId/subjects`, `GET /api/subjects/:id`, `PATCH /api/subjects/:id`, `DELETE /api/subjects/:id` |
| **Topics** | `GET /api/subjects/:subjectId/topics`, `POST /api/subjects/:subjectId/topics`, `GET /api/topics/:id`, `PATCH /api/topics/:id`, `DELETE /api/topics/:id` |
| **Revisions** | `GET /api/revisions`, `POST /api/revisions/schedule-missing`, `POST /api/revisions/:id/start`, `POST /api/revisions/:id/complete`, `POST /api/revisions/:id/skip`, `PATCH /api/revisions/:id/reschedule` |
| **Dashboard** | `GET /api/dashboard` |

---

## Deployment Guide

### Backend (Render, Railway, or Fly.io)
- Root directory: `server`
- Build command: `npm install && npm run db:migrate`
- Start command: `npm start`
- Environment variables: `NODE_ENV=production`, `PORT`, `DATABASE_URL` (NeonDB), `JWT_SECRET` (strong random 32+ char string), `CLIENT_URL` (your deployed frontend URL, comma-separated if multiple).

### Frontend (Vercel or Netlify)
- Root directory: `client`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_URL=https://your-api-domain.com/api`
- Configure SPA rewrite rules so all client routes serve `index.html`.
