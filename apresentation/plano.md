# Final presentation: Cuidar de Quem Cuida (Phase 4 pitch)

## Context
Final course presentation (PMS, group of 5): present the working app, the usability tests and the conclusions.
Max 20 min, aim for **15:00**. Everything on screen and spoken in **European Portuguese**. The professor asked us
not to read the slides; there are no grading criteria. All 5 members speak (the opening video doesn't count).
The story is one arc: **problem → it works → real people used it → what we learned**. To avoid the risk of a live
demo failing, the app is shown in **short pre-recorded clips embedded in the PowerPoint**, so nobody switches
windows or searches for files.

## Decisions taken
- Opening: the brag video (`brag-output/brag.mp4`), after its small corrections (list still to come from the user).
- Low-text slides: one idea per slide; speaker notes are 3 keywords, never sentences.
- Five continuous blocks, one speaker each (who presents what is decided by the group).
- Testing with adults (not current caregivers) was agreed with the professor: present it as the agreed method.
- The deployment existed; the final report will be corrected (not part of this work).

## Clips: rules
- **Embedded in the .pptx** (Insert → Video → This device, not linked), set to **play automatically** when the slide
  opens, no audio, player controls shown only on mouse hover (click pauses, the bar seeks back).
  The speaker narrates live over it.
- **Short:** 15–35 s each, one action per clip, total recorded time ≈ 3:30 of the 6:00 in blocks 2–3 (the rest is
  talk over the last frame). The last frame holds still, so the speaker can finish without the video ending in black.
- Format: MP4 H.264, 1920×1080, 30 fps, compressed (≈ 2–5 MB per clip) so the .pptx stays light.
- Speed-ups are edited in, not narrated around: the 2-min breathing break becomes ~10 s; typing is sped up.
- Fictional data only: recorded on the isolated E2E setup (temporary schema), never the dev database, no real
  names. Clip C needs weeks of fictional history on that isolated setup (how to create it gets planned and approved
  before recording; no seeding of the dev DB).
- Reminders don't send notifications: narration never says the app will remind you.

## Slides (titles as they appear)
| # | Slide | Clip | Time |
|---|---|---|---|
| 0 | Opening video (embedded, autoplay); total talk ≈ 16:00 | brag.mp4 | 1:54 |
| 1–6 | **O problema e a solução**: title + names · Quem cuida de quem cuida? · 13 em 15 · "Não tenho tempo" · Registar · Conversar · Encontrar apoio · Figma → app real | – | 2:30 |
| 7 | O primeiro dia (conta + pessoa cuidada via atalho do Início) | A, ~30 s | |
| 8 | Uma manhã difícil (check-in em 3 passos) | B, ~20 s | |
| 9 | Semanas depois (evolução, dia mais difícil) | C, ~20 s | |
| 10 | Organizar o dia (lembrete + contacto de apoio) | D, ~30 s | 3:00 |
| 11 | Quando pesa demais (Lume + micropausa) | E, ~35 s | |
| 12 | Uma noite pior (protocolo de crise, SNS 24 / 112) | F, ~25 s | |
| 13 | Do outro lado (alerta no painel de admin, sem a conversa) | G, ~25 s | |
| 14 | A segurança não depende da IA | – | 3:00 |
| 15–18 | **Testes com utilizadores**: 8 adultos · 6 tarefas · 100% · SUS (value after check) vs 68 · Início antes → depois | – | 3:00 |
| 19–21 | **Métricas e conclusões**: PF 80 → 84 / LOC 8 500 → 20 947 · O que ainda falta · O que vem a seguir | – | 2:30 |
| 22 | Obrigado. Perguntas? | – | |
| Backup | Gantt · esforço por pessoa · arquitetura · tabela SUS completa | – | 0 |

## Where everything lives
A new folder `apresentation/` at the repo root holds all presentation work:
- `apresentation/plano.md`: this plan (copied first, before anything else).
- `apresentation/clips/`: clips A–G (raw and final MP4s).
- `apresentation/slides/`: the .pptx, its PDF export and slide images.
- `apresentation/video/`: the corrected opening video (copy of the re-rendered `brag.mp4`).
Videos and the .pptx are not committed (the project rule is never to commit video files): add
`/apresentation/**/*.mp4` and `/apresentation/**/*.pptx` to `.gitignore`; only `plano.md` is versioned.

## Work, in order
0. Create `apresentation/`, copy this plan to `apresentation/plano.md`, update `.gitignore`.
1. **Video corrections** (user lists them) → re-render `brag.mp4` (`npx hyperframes check` gate first).
2. **Recording setup** on the isolated E2E server with fictional data, including history for clip C (approve first).
3. **Record clips A–G** (screen capture), trim and compress with ffmpeg; check no real data is visible.
4. **Build the .pptx** (pptx skill): low-text slides, design consistent with the app's palette, clips embedded
   with autoplay, speaker notes as keywords, backup slides.
5. **Check SUS** (P7's row: answers give 90, report says 85 → average 80.0 or 79.38) before it goes on slide 17.

## Verification
- Open the .pptx **on the presentation computer** (or the same PowerPoint version), in presenter mode, offline:
  every clip starts on its own, no black frames, file opens without "linked media" warnings.
- Privacy check of each clip frame: fictional names only, no seeded accounts, no `.env` values.
- Two timed full rehearsals with handovers; target 15:00 ± 1:00. Cut slide time, not clips, if over.
- Keep a PDF export + the loose MP4s on a USB stick as a fallback.
