# Opening video fixes (brag.mp4)

## Context
The opening video (`brag-output/brag.mp4`, 1:24, HyperFrames) opens the final presentation. Reviewing it frame by
frame, the user found UI/UX faults: the breathing circle breaks, the chat freezes and scrolls instead of being
typed, taps are invisible, and the Lume memory shot is too fast to show the consent switch (an ethics/RGPD point).
The phone is also too small to read on a projector. Goal: the same story, polished, about **1:30**, ready to embed in
the PowerPoint. The presentation plan itself is saved in `apresentation/plano.md` (unchanged by this work).

## Where the work happens
- Source: `brag-output/composition/` (`index.html` timeline + `compositions/s01–s12.html`, GSAP timelines, real app
  markup re-staged). Shared styles: `assets/scene.css`, `assets/app.css`.
- Scene map (current): s03 title 13 s · **s04 chat + micropausa + feedback 17–34 s** · s05 check-in · s06 evolution ·
  s07 cared-for person · s08 reminders + phone · **s09 montage 51.5–57.5 s** · s10 crisis · s11 admin · s12 end card.
- Before editing: back up the current render to `brag-output/drafts/brag-v1.mp4`.
- Follow the `hyperframes` skill rules for timelines; keep pt-PT copy verbatim from the app source.

## Fixes
1. **Breathing circle (s04, ~25–28 s).** Cause: `tl.fromTo("#s04d-3 .aspect-square.rounded-full", …)` scales
   *both* circles (outer ring and inner disc with the text), and the outer ring's `clamp(…30dvh…)` width deforms it.
   Fix: give the outer ring a fixed px width; animate only a halo/outer ring (scale 0.92 ↔ 1.16), keep the inner
   disc with «Inspira suavemente / 01:57 / 3% concluído» at scale 1 so text never leaves the circle.
   Also check the real app (`src/features/lume/components/exercicio/circulo-ritmo.tsx`, inner disc is scaled with
   `escala`) for the same overflow; report it, don't change app code here (separate task).
2. **Chat typed live (s04, 17–25 s).** Replace the pre-filled input + 4 s freeze + scroll with: tap the input →
   «Hoje estou cansado de tantas tarefas.» typed letter by letter (~1.6 s, `click` SFX light) → tap «Enviar
   mensagem» → user bubble appears → Lume "a escrever…" dots (~0.8 s) → Lume reply bubble appears, chat follows it
   smoothly (auto-scroll as messages arrive, never a still screen waiting to be read). Keep the
   «disponibilidade limitada» line (approved earlier).
3. **Visible taps (all app scenes).** One shared tap effect in `assets/scene.css` + a small helper used by every
   timeline: a soft finger dot (semi-transparent circle, ~44 px) moves to the target, ripple on press, the
   button gets a pressed state (scale 0.97 + darker background) for ~150 ms, then the screen changes. Applied to
   every choice: micropausa link, Melhor, check-in options + Continuar, chart/pattern, body zone + chip, reminder
   save, memory switch, crisis contacts, admin «Contactar por email» and «Marcar como contactado».
4. **Zoom (all app scenes).** Phone scale up from 1.24 to ~1.9–2.2 with a slow pan to the area in use (input,
   breathing circle, options, switch), so text is readable on a projector. Zoom out briefly only at scene changes.
5. **Lume memory (s09 → own beat, ~7 s).** Show «Memória do Lume» with «Está desativada por defeito…» readable
   (~2 s), scroll smoothly to the switch, finger taps it, switch turns on (real `Switch` look from
   `src/features/lume/components/memoria-gestao.tsx`). Text verbatim from that file.
6. **Data history (~2 s)** right after the memory: «Histórico de dados», as the "you control your data" moment.
7. **Cuts:** remove from s09 the create-account, admin-resources and dark-mode flashes.
8. **Transitions:** no cross-dissolves that overlap two UI screens (ghost text at ~17, 34, 40, 70 s). Use a quick
   fade through the background, or a cut on the tap.
9. **Consistency:** «cansada» in the history row → «cansado», matching the chat message.

## Timing
Target ~1:30 total. Rebalance in `index.html` (`data-start`/`data-duration` per scene) and move music/SFX
`data-start` with the scenes they belong to (m1/m2/m3 and the click SFX). The end card stays 6 s and its credits
unchanged (both music tracks listed).

## Out of scope
App code changes (the real breathing circle is only reported), new music, new scenes, narration.

## Verification
- `npx hyperframes check` passes (layout + contrast coverage shown, not zero).
- Draft render; contact sheets at 2 fps (ffmpeg tile) reviewed for: circle always round with text inside, typing
  visible, finger + pressed state on every tap, switch turned on, no ghost overlaps, no cut flashes left.
- Readability: a frame per app scene viewed at 1280 px wide (projector-like); body text readable.
- Privacy checklist from `brag-output/brag-plan.md` §8 still holds (fictional data only, no crisis message shown).
- **User reviews the preview and gives OK before the final render.** Then render, copy to
  `apresentation/video/brag.mp4`, nothing committed (videos are git-ignored).
