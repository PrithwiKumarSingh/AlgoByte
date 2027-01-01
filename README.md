# AlgoByte — Production-Ready DSA Preparation Platform

AlgoByte is a structured Data Structures & Algorithms (DSA) interview preparation workspace built with Next.js App Router, TypeScript, Tailwind CSS, PostgreSQL, Prisma ORM, Auth.js (Google OAuth), Monaco Editor, and Tiptap.

> **Important:** AlgoByte is strictly a code-storage and DSA preparation platform. It never executes user-submitted code.

## Architecture Overview

- **Frontend:** Next.js App Router (React Server Components + targeted Client Components), Tailwind CSS with CSS variable design tokens, View Transitions API circular theme reveal, Framer Motion, TanStack Query, Monaco Editor (lazy-loaded), and Tiptap rich-text editor.
- **Backend:** Modular `src/server/{services,policies}` architecture with REST Route Handlers (`/api/v1/*`), Server Actions, Zod validation, rate limiting, and audit logging.
- **Database:** PostgreSQL + Prisma ORM with canonical `Question` deduplication (`externalId` & `canonicalUrl`), many-to-many `QuestionSheet` ordering, independent `UserProgress`, private `Solution` + `SolutionRevision` history, JSONB `QuestionNote`, and batched `ImportJob` tracking.
- **Authentication & RBAC:** Auth.js v5 with Google OAuth only, database sessions, and server-side database-backed `USER` / `ADMIN` authorization.

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in:
   - `DATABASE_URL` & `DIRECT_URL` (PostgreSQL connection strings)
   - `AUTH_SECRET` (`openssl rand -base64 32`)
   - `AUTH_GOOGLE_ID` & `AUTH_GOOGLE_SECRET` (Google Cloud Console OAuth 2.0 credentials, callback URL: `http://localhost:3000/api/auth/callback/google`)
   - `ADMIN_EMAILS` (comma-separated Google emails promoted to `ADMIN` on first login or seed)

3. **Run Prisma migrations & seed data:**
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```

4. **Start development server:**
   ```bash
   npm run dev
   ```

## Verification & Testing

- **TypeScript check:** `npm run typecheck`
- **Lint:** `npm run lint`
- **Unit & Integration tests (Vitest):** `npm test`
- **End-to-End tests (Playwright):** `npm run test:e2e`
- **Production build:** `npm run build`

## V2 Deterministic Algorithms & Architecture Notes

- **Spaced Repetition (`src/server/services/revision-service.ts`):** Deterministic intervals (`1d`, `3d`, `7d`, `15d`, `30d`) mapped from explicit revision feedback with timezone-aware scheduling and `idempotencyKey` deduplication.
- **Recommendation Scoring (`src/server/services/recommendations-service.ts`):** Explainable rule-based scoring (`+50` overdue revision, `+35` low confidence, `+25` active plan membership, `+15` difficulty progression). No AI/LLM used.
- **Pattern Mastery (`src/server/services/analytics-service.ts`):** `round(0.5 * completionPct + 0.3 * avgConfidencePct + 0.2 * independentSolveRate)` — self-reported preparation indicator, not an objectively verified skill score.
- **Privacy & Security:** All personal notes, solutions, error book entries, templates, flashcards, and attempts are private by default and strictly enforced by server-side `userId` ownership checks. Public profiles (`/u/[handle]`) are opt-in and never expose private data or email addresses.
- **PWA & Offline Drafts:** `public/sw.js` caches static assets only (never authenticated `/api/*` routes). `src/lib/utils/offline-drafts.ts` uses IndexedDB for temporary local draft recovery.

## Deployment (Vercel + Managed PostgreSQL)

1. Provision a managed PostgreSQL instance (e.g., Neon, Supabase, or Prisma Postgres).
2. Set all environment variables from `.env.example` in Vercel Project Settings (`AUTH_URL` set to your production domain).
3. Run `npx prisma migrate deploy` and `npm run db:seed` against the production database.
4. Deploy on Vercel with `npm run build`.
5. Enable automated daily PostgreSQL backups and point-in-time recovery (PITR) on your managed database provider.
