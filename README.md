# Cuidar de Quem Cuida - Caregiver Mental Health Web Application

**Authors:** Carlos Santos (2128623), Guilherme Basílio (2100123), Guilherme Pedro (2124623), Jorge Jesus (2120022) & Leonardo Ferreira (2122422) 


**Institution:** University of Madeira 


**Course:** Processos e Métricas de Software - Master's in Informatics Engineering (2026/2027) 


**Original Repository:** [BlueDark67/Projeto_PMS](https://github.com/BlueDark67/Projeto_PMS) 


**Live Demo:** [cuidar-de-quem-cuida-eight.vercel.app](https://cuidar-de-quem-cuida-eight.vercel.app)

A full-stack web application built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **shadcn/ui**, and **PostgreSQL** with **Prisma ORM 7** to support the mental health and emotional well-being of informal caregivers.

The platform combines structured mood and stress tracking with server-side analytics, customizable reminders, curated support resources, an administrative risk-triage dashboard, and **Lume** - an integrated AI conversational companion with session memory, guided breathing exercises, and safety escalation protocols.

## Project Scope & Architecture

### 1. Core Modules

* **Well-being Monitoring (`/bem-estar`):** Server-rendered module powered by `src/lib/bem-estar/service.ts` allowing caregivers to log mood levels ($1\text{–}5$), stress levels ($1\text{–}5$), contextual tags, and optional notes. Features time-series evolution charts (Recharts), weekday pattern detection, period comparisons (`week`, `month`, `3 months`, or custom date ranges in `Europe/Lisbon`), and persistent per-user preferences.

* **Lume - AI Companion (`/lume`):** Integrated conversational assistant with configurable memory preferences (`memoria_lume`), guided relief/breathing exercises (*micropausas*), fallback handling, and automated risk/crisis detection protocols documented in `docs/lume/protocolo.md`.

* **Reminders & Profile (`/lembretes`, `/perfil`):** Configurable pause/care reminders with custom weekdays and schedules, dependent (*pessoas cuidadas*) management, physical discomfort tracking, and full account/data history deletion.

* **Support Resources (`/recursos`):** Directory of caregiver support contacts and materials with administrative CRUD management.

* **Admin Risk-Triage Panel (`/admin`):** Role-restricted dashboard identifying caregivers under configurable risk thresholds (low mood, persistent stress, or prolonged absence) with detailed alert inspection.

### 2. Server-Side Caching & Data Layer

* **Database Schema & Migrations:** Versioned PostgreSQL schema managed via Prisma ORM 7 (`prisma/schema.prisma` and `prisma/migrations/`), with the generated client placed in `src/generated/prisma/`.

* **Cross-Request Well-being Cache:** Per-caregiver in-memory caching on the Next.js server instance (`BEM_ESTAR_CACHE_ENABLED`, active by default) covering preferences, record existence, and intervals up to $186$ days (`stale: 0`, `revalidate: 299`, `expire: 300`). Every request authenticates and authorizes the session before reading the cache, and mutations invalidate the affected entries immediately.

* **Reproducible Factories & Seeders:** Laravel-inspired factory/seeder architecture (`prisma/factories/` and `prisma/seeders/`) using `@faker-js/faker` (`pt_PT`) with fixed seed support, transactional locks, consistency validation, and rollback safety.

### 3. Security & Testing

* **Authentication & Secrets:** JWT-based session handling requiring a `JWT_SECRET` of at least $32$ random bytes and bcrypt password hashing (cost $10$). Database seeding is strictly blocked when `NODE_ENV=production` or when `SEED_ENV` is not `development`/`test`.

* **Automated Verification:** Unit and integration test suites powered by **Vitest** (including isolated temporary PostgreSQL schemas) and full end-to-end verification using **Playwright** across light and dark themes.

* **Secret Scanning:** Configured with `.gitleaks.toml` to prevent accidental commits of credentials or keys.

## API Contracts (Well-being Module)

| Route | Behavior | 
| ----- | ----- | 
| `GET /api/humor/catalogo` | Returns scales, contexts, periods, defaults, and thresholds. | 
| `GET /api/humor/contextos` | Returns context catalog (compatible with legacy contract). | 
| `GET /api/humor` | Authenticated history with filtering, sorting, and search. | 
| `POST /api/humor` | Creates an entry (`nivel` enum, `nivelStress` $1\text{–}5$, optional `tagsContexto`, `notasOpcionais`, `dataHora` ISO with timezone). | 
| `GET /api/humor/evolucao` | Returns aggregated points, highlights, and weekday patterns. | 
| `GET/PUT /api/humor/preferencias` | Reads/updates `{ periodos: [p1, p2, p3] }` (three distinct periods). | 
| `GET /api/humor/ultimo` | Returns the user's most recent entry, or `null`. | 
| `GET/DELETE /api/humor/[id]` | Fetches or deletes a specific entry owned by the authenticated user. | 
| `DELETE /api/humor` | Deletes the entire well-being history of the authenticated user. | 

Errors follow `{ error, code, fields? }` with HTTP status codes `400`, `401`, `403`, `404`, or `500`.

## Repository Structure

```text
├── docs/
│   ├── lume/
│   │   └── protocolo.md                           # Lume AI safety and interaction protocol
│   ├── report/
│   │   ├── Fase1/
│   │   │   └── Fase_1_PMS_Grupo_2.pdf             # Phase 1 project report
│   │   ├── Fase2_3/
│   │   │   ├── Cuidar de Quem Cuida — Pitch.pdf   # Project pitch deck
│   │   │   └── Fase_2_3_PMS_Grupo_2.pdf           # Phases 2 & 3 report
│   │   ├── Fase4/
│   │   │   └── Fase4_PMS_Grupo2.pdf               # Phase 4 report
│   │   └── FaseFinal/
│   │       ├── Cuidar de Quem Cuida - Apresentacao final.pptx # Final presentation slides
│   │       └── Fase_Final_PMS_Grupo_2.pdf         # Final project report
│   └── PMS Project.pdf                            # Official course project specification
├── prisma/
│   ├── factories/                                 # Domain model factories (Laravel-style)
│   ├── migrations/                                # Versioned PostgreSQL migrations
│   ├── seeders/                                   # Database seeders and transactional runner
│   ├── create-admin.ts                            # Utility script to create admin users
│   ├── schema.prisma                              # Prisma 7 schema definition
│   ├── seed-password.ts                           # Seed password validation helper
│   └── seed.ts                                    # Seed entry point
├── public/                                        # Static SVG assets and icons
├── scripts/
│   ├── lume-avaliacao.ts                          # Lume AI evaluation script
│   └── test-e2e.mjs                               # Isolated Playwright E2E runner
├── src/
│   ├── app/
│   │   ├── (cuidador)/                            # Caregiver routes (bem-estar, inicio, lembretes, lume, perfil, recursos)
│   │   ├── admin/                                 # Admin dashboard and risk-triage routes
│   │   ├── api/                                   # REST API route handlers
│   │   ├── login/ & registo/                      # Authentication pages
│   │   └── layout.tsx & globals.css               # Root layout and Tailwind CSS 4 styles
│   ├── components/                                # Reusable UI (shadcn/ui), layout, and data-display components
│   ├── features/                                  # Feature modules (admin, auth, bem-estar, inicio, lembretes, lume, perfil, recursos)
│   ├── lib/                                       # Shared utilities, caching, auth, Prisma client, and Lume AI logic
│   └── repositories/                              # Data access layer
├── tests/
│   └── e2e/                                       # Playwright end-to-end test specs
├── components.json                                # shadcn/ui configuration
├── eslint.config.mjs                              # ESLint configuration
├── next.config.ts                                 # Next.js configuration
├── package.json & package-lock.json               # Dependencies and scripts
├── playwright.config.ts                           # Playwright configuration
├── postcss.config.mjs                             # PostCSS configuration
├── prisma.config.ts                               # Prisma configuration and seed binding
├── tsconfig.json                                  # TypeScript configuration
├── vitest.config.mts                              # Vitest configuration
└── README.md                                      # Project documentation

```

## Execution Guide

### Prerequisites

* **Node.js** compatible with Prisma 7: `^20.19`, `^22.12`, or `>=24.0`.

* **npm**.

* An accessible **PostgreSQL** instance (local or remote).

### Installation & Setup

1. Clone the repository and install dependencies:

   ```
   git clone https://github.com/basiliogod/caregiver-mental-health-webapp.git
   cd caregiver-mental-health-webapp
   npm install
   
   ```

   *(Use `npm ci` in CI environments to match `package-lock.json` strictly.)*

2. Create your local `.env` file from the example:

   ```
   cp .env.example .env            # Linux/macOS
   # Copy-Item .env.example .env   # Windows (PowerShell)
   
   ```

3. Configure the required environment variables in `.env`:

   * `DATABASE_URL`: PostgreSQL connection string (`postgresql://USER:PASSWORD@localhost:5432/cuidar_de_quem_cuida?schema=public`).

   * `JWT_SECRET`: Server-side signing key with at least $32$ random bytes.

   * `SEED_PASSWORD`: Password for seeded dev accounts ($16$ to $72$ UTF-8 bytes, required only for seeding).

   Generate random secrets with:

   ```
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   
   ```

   *(Note: Next.js expands `$` in `.env` files; escape literal `$` characters as `\$`.)*

4. Apply database migrations and generate the Prisma client:

   ```
   npx prisma migrate deploy
   npx prisma generate
   
   ```

5. *(Optional)* Seed the database for development/demo:

   ```
   # Linux/macOS
   SEED_ENV=development npx prisma db seed
   
   # Windows (PowerShell)
   $env:SEED_ENV = "development"
   npx prisma db seed
   
   ```

   Default seeded accounts use the password defined in `SEED_PASSWORD`:

   * **Admin:** `admin@cqc.example.test`

   * **Caregiver:** `cuidador@cqc.example.test`

   *(Warning: running the seed clears and recreates all application data in `DATABASE_URL`, preserving migration history.)*

6. Start the development server:

   ```
   npm run dev
   
   ```

   Open <http://localhost:3000>.

## Common Commands & Verification

| Command | Purpose | 
| ----- | ----- | 
| `npm run dev` | Start the Next.js development server. | 
| `npm run build` | Create a production build. | 
| `npm start` | Start the production server after building. | 
| `npm run typecheck` | Run TypeScript type checking. | 
| `npm run lint` | Run ESLint checks. | 
| `npm test` | Run unit and integration tests with Vitest. | 
| `npm run test:e2e` | Build an isolated app, spin up a temporary PostgreSQL schema, and run Playwright E2E tests. | 
| `npx prisma studio` | Open Prisma Studio to inspect database records. | 
| `npx prisma validate` | Validate `prisma/schema.prisma`. | 

### Environment Flags (Seeding & Cache)

* `SEED_RANDOM` (default `20261116`): Fixed Faker seed for reproducible data.

* `SEED_REFERENCE_DATE` (default `2026-11-16T12:00:00Z`): Temporal reference for generated records.

* `BEM_ESTAR_CACHE_ENABLED` (default `true`): Set to `false` to disable cross-request caching in the well-being module while keeping per-render deduplication.