# StockFlow — Shop Stock & Inventory Management

A full-stack, mobile-responsive **Shop Stock & Inventory Management** MVP built for **Vibeathon E2E 2026**. It tracks products, categories, units, suppliers, purchases/receiving, sales/issues, stock adjustments/returns, low-stock alerts, an auditable stock movement ledger, CSV/PDF reports, and a live-data AI Inventory Helper.

---

## Architecture

```
Browser / Mobile UI (React + Vite + Tailwind + Recharts)
        │  REST JSON + JWT Bearer Token
        ▼
Express.js API (TypeScript + Zod + Helmet + Rate Limit)
        │  Prisma ORM (Transactional Stock Ledger)
        ▼
Database (SQLite for local zero-config dev / PostgreSQL for production)
        │
        └──► AI Service (Google Gemini API or Deterministic Rule-Based Fallback)
```

- **Local Development Database:** Uses SQLite (`backend/prisma/schema.prisma`) so anyone can clone, migrate, seed, and test immediately without installing PostgreSQL or Docker.
- **Production Database:** Includes `backend/prisma/schema.postgres.prisma` and `render.yaml` for one-click PostgreSQL deployment on Render/Railway.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4, React Router, Recharts, Lucide Icons, jsPDF + jspdf-autotable
- **Backend:** Node.js, Express, TypeScript, Prisma ORM, Zod, bcryptjs, jsonwebtoken, Helmet, express-rate-limit
- **AI:** `@google/generative-ai` (Gemini) with a clearly labelled deterministic rule-based fallback when `GEMINI_API_KEY` is not set
- **Testing:** Vitest + Supertest

---

## Local Setup & Run

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```
The API starts at `http://localhost:4000` (health check: `GET /api/health`).

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
The app starts at `http://localhost:5173`.

### 3. Run Automated Tests
```bash
cd backend
npm test
# Re-seed demo data after tests (tests reset the dev DB)
npm run db:seed
```

---

## Environment Variables

See `.env.example`, `backend/.env.example`, and `frontend/.env.example`.

| Variable | Location | Description |
|---|---|---|
| `PORT` | `backend/.env` | API port (default `4000`) |
| `NODE_ENV` | `backend/.env` | `development` or `production` |
| `DATABASE_URL` | `backend/.env` | `file:./dev.db` (local) or PostgreSQL connection string |
| `JWT_SECRET` | `backend/.env` | Long random secret for signing JWTs |
| `CORS_ORIGIN` | `backend/.env` | Allowed frontend origin(s), comma-separated |
| `GEMINI_API_KEY` | `backend/.env` | Optional; if omitted, AI Helper uses rule-based mode |
| `VITE_API_URL` | `frontend/.env` | Backend API base URL (e.g. `http://localhost:4000/api`) |

---

## Role-Based Access Control

| Role | Capabilities |
|---|---|
| `ADMIN` | Full access: users, shop settings, products, categories, suppliers, purchases, sales, adjustments, reports, AI helper |
| `STOREKEEPER` | Products, categories/units, receive purchases, record sales, manual adjustments/returns, alerts, reports, AI helper |
| `PURCHASE_STAFF` | Suppliers, create/receive purchases, view products, movements, alerts, reports, AI helper |
| `CASHIER` | Record sales (with stock validation), view products & own sales, AI helper, profile |

*(Demo credentials for evaluation are documented in `docs/SUBMISSION_REPORT.md`.)*

---

## Deployment Guide (Render + Vercel)

### Backend + PostgreSQL on Render
1. Push this repository to GitHub.
2. In Render, create a **New Blueprint** from your repo (uses `render.yaml`), OR create a **PostgreSQL** database and a **Web Service** with root directory `backend`:
   - **Build Command:** `npm install && cp prisma/schema.postgres.prisma prisma/schema.prisma && npx prisma generate && npx prisma db push && npm run build`
   - **Start Command:** `npm start`
3. Set environment variables: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` (your Vercel URL), and optional `GEMINI_API_KEY`.
4. Run `npm run db:seed` once in the Render Shell to populate demo data.

### Frontend on Vercel
1. Import the repo in Vercel with root directory `frontend`.
2. Set `VITE_API_URL` to `https://<your-render-api>.onrender.com/api`.
3. Deploy and test from desktop and mobile (`375px` width).

---

## Disclosure of Libraries & AI Assistance
- Open-source packages: React, Vite, Tailwind CSS, Express, Prisma, Zod, Recharts, jsPDF, Lucide React, Vitest, Supertest.
- Built with AI coding assistance for scaffolding, schema/route implementation, and documentation, with all business rules verified by automated tests and live API checks.
