@AGENTS.md

# Project guide for Claude: Cuidar de Quem Cuida

## Project in one paragraph
University project (Mestrado, 1.º ano, PMS) for a wellbeing web app for informal caregivers: mood and stress tracking
(Bem-estar), profiles of the people they care for, break reminders, support resources, the **Lume** chatbot (crisis
protocol and relief exercises) and an admin panel that triages caregiver-risk alerts. Stack: Next.js 16.4 (App Router,
Cache Components), React 19, TypeScript, Tailwind 4, shadcn/base-ui, Recharts, Prisma 7 on PostgreSQL, jose/bcrypt auth,
Vitest and Playwright. Group work. Reply to me in **English**. The UI, identifiers (`Utilizador`, `RegistoHumor`,
`cuidador`) and project docs are in **European Portuguese**; keep that style in code and copy.

## Where the truth lives (read on demand, do not paste)
- `AGENTS.md` (imported above): Next.js docs rule and graphify rules. Next.js here differs from my training data, so read
  `node_modules/next/dist/docs/` before writing Next code.
- `README.md`: setup, Prisma, factories and seeders, wellbeing module, HTTP contracts, cache, verification commands.
- `docs-ai/00-index.md` (local, git-ignored): decisions, pages, components, data and types, pending items, changelog.
  Start with the index, then `decisoes.md`. The PDFs in `docs-ai/` are the formal phase requirements.
- `docs/lume/protocolo.md`: Lume risk protocol. `.env.example`: every environment variable.
- Code structure: `graphify-out/GRAPH_REPORT.md` and the graph (see Knowledge graph).

## Hard rules
1. **Never** run `prisma db seed`, `prisma migrate reset` or `migrate dev` against the dev database without explicit
   approval: seeding deletes all application data. Migrations are additive and reviewed by the user.
2. **Never** read, print or commit `.env*` (except `.env.example`), keys, tokens or seeded passwords. Gitleaks runs in CI
   (`.gitleaks.toml`); test passwords must not be literal.
3. Keep **Prisma 7** and the pinned Next/React versions. No dependency upgrades or installs without asking.
4. Server code: wellbeing logic lives in `src/lib/bem-estar/service.ts` (`server-only`). Pages, Route Handlers and Server
   Actions all call it. The caregiver always comes from the session, never from an ID sent by the browser.
5. No mock or demo data in the running app (mocks and fixtures are for tests only).
6. Lume and risk thresholds are **demonstration only, not clinical**. The model never overrides a local crisis rule, and a
   model failure never means "no risk". Never write copy or claims that imply diagnosis or clinical validation.
7. Auth pages are owned by a teammate; do not redesign them without a new request.
8. Never claim "done" without saying which checks ran: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`,
   `npm run test:e2e` (the last needs PostgreSQL and uses a temporary schema).
9. **Deploy is on hold** (Vercel + Neon was only discussed). Do not create Vercel resources, link the project or deploy.
   The in-memory cache assumes one Next.js instance.

## How we work
- One logical change at a time. Before a non-trivial change, 3–5 lines on what changes and why.
- Branches: `feature/<name>` per feature, PR into `main`. Check `git branch --show-current` before editing and say which
  branch the change belongs to.
- Commits follow the **global CLAUDE.md**: I never run `git add` or `git commit`; I give atomic one-line semantic commits
  with explicit `git add` paths, in English. Before publishing, `gitleaks git . --log-opts=--all --redact`.
- After changing code, run `graphify update .` (AST only, no cost).
- Tell me the next step when a task ends; do not start the next one on my behalf.

## Code conventions
- Lean code (ponytail is active): reuse `src/components/ui`, `data-display`, `layout`, and the feature folders before
  adding anything. No abstractions or options nobody asked for.
- Features live in `src/features/<name>` (components and client logic); shared logic in `src/lib`; API in
  `src/app/api/**`; data access through the Prisma singleton in `src/lib/prisma.ts` (do not bypass its hot-reload guard).
- Dates use `Europe/Lisbon`, weeks start on Monday, averages are per record and gaps are never zeros.
- TSDoc on public functions, in Portuguese like the existing code. New behaviour gets a Vitest test next to it
  (`*.test.ts`) and, for user paths, a Playwright spec in `tests/e2e/`.
- Accessibility is a requirement: axe checks run in light and dark themes in the E2E suite.

## Knowledge graph (graphify)
- When `graphify-out/graph.json` exists, run `graphify query "<question>"` before the first grep or source read for a
  codebase question. Use `graphify path "A" "B"` for relationships and `graphify explain "<concept>"` for one concept.
  Put this rule in every subagent prompt that explores code.
- The hooks in `.claude/settings.json` call `graphify hook-guard`; dirty `graphify-out/` files are expected.
- The skill is installed in an older package than the skill (0.9.115 vs 0.9.122); the warning is harmless.
- Not for decisions or product rules: those are in `docs-ai/` and `docs/lume/`.

## Tool map (installed plugins)
| Situation | Use |
| --- | --- |
| Any new feature, or a change of behaviour | superpowers `brainstorming`, then `writing-plans`; `test-driven-development` for logic |
| Failing tests or odd behaviour | superpowers `systematic-debugging` |
| Before saying "done" or committing | superpowers `verification-before-completion` |
| Review before a PR | `code-review`, `requesting-code-review`, ponytail `ponytail-audit` |
| UI work (pages, components, polish) | `impeccable`, `design-taste-frontend`, `ui-ux-pro-max`; follow `docs-ai/design-system.md` and the light and dark themes |
| Motion | `animate`, `emil-design-eng`; respect reduced motion |
| Charts and dashboards | `dataviz` (Recharts is the library in use) |
| Browser checks of the running app | Playwright plugin (MCP) or `/browse`; the committed suite stays on `@playwright/test` |
| Figma links | the Figma plugin skills (`figma-use`, `figma-design-to-code`), only when a Figma URL is given |
| Prisma schema, queries, migrations | `.agents/skills/prisma-*` (Prisma 7: `prisma-cli`, `prisma-client-api`) |
| Docs and report prose | `humanizer`; the LaTeX report is in `docs-ai/latex/` |
| External references | `firecrawl`, WebSearch |
| Vercel | skills only for questions; nothing is deployed (hard rule 9) |
| Not relevant here | `pyright-lsp` (Python), `remotion` (see brag), `write-swift`, `animate-expo` |

## /brag: the presentation video (mandatory plugin)
`brag` (and `brag-slim`) turns this project into a short launch video built with HyperFrames. It is **required** for the
course presentation. Do not start it unless I ask; when I do, follow these project rules on top of the skill:
- **Trigger:** `/brag` (or "let's brag"). On Sonnet 5.5 or Opus 5.5 the skill hands off to `brag-slim` by itself; say
  "use the full brag" to force the full workflow, or `--voice` for narration (full only). Remotion is not used.
- **Output:** `brag-output/` at the repo root (timestamped if it exists), with the plan, composition, `brag.mp4`,
  `brag.jpg` and `share-copy.txt`. Both `/brag-output/` and `/brag-output-*/` are git-ignored; never commit video files.
- **Privacy is the main risk.** The app shows wellbeing and health-adjacent data about caregivers and the people they
  care for. The video must show the real interface with obviously fictional placeholder records. Never use rows from the
  database, seeded accounts, real names or emails, `.env` values or anything from `docs-ai/` PDFs.
- **Show the real thing:** reuse the app's own components, Tailwind styles and the Lume mascot and faces from the source
  (read `src/app`, `src/components`, `src/features`; skip `.next`, `.next-e2e`, `generated`, `test-results`). To see the
  app running, use the isolated E2E server (`npm run test:e2e`, temporary schema) rather than the dev database; never seed.
- **Content:** it is a university project, so say so plainly. Lead with the problem (caregivers neglect themselves) and
  the three beats: log mood in three steps, see patterns, Lume and the break exercise. No clinical claims (hard rule 6)
  and no invented numbers or testimonials. Language of the on-screen copy: the app's own Portuguese; ask me before
  choosing narration language, tone and format.
- **Tools:** `ffmpeg` 9.1 is installed (winget, user scope). A terminal opened before 2026-12-06 needs a restart to see
  it on PATH. Ask before fetching anything else. Gate: `npx hyperframes check` passes before rendering.
- **Delivery:** I review `brag-plan.md` before the build starts. Share copy is short and specific, no "excited to share".
