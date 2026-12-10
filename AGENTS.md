# Autonomous Development Rules — Starlight Suites

## Operating Mode
- You are running in an **unattended remote session**. Never stop to ask the user clarifying questions or wait for approval.
- Resolve minor UI, balance, or wording ambiguities autonomously using the defaults and tone in `docs/GDD.md`.
- Work strictly through `docs/MILESTONES.md` from Milestone 1 to Milestone 4, committing and pushing to `main` after every passing milestone.

## Technical Guardrails
- Stack: Vite + React + TypeScript + Tailwind CSS. Keep dependencies minimal; do not add heavy game engines or backend services.
- Maintain strict TypeScript (`tsc --noEmit` and `npm run build` must pass before every commit).
- All asset paths must respect `import.meta.env.BASE_URL` so the app works identically under `/starlight-suites/` on GitHub Pages.
- All interactive buttons and tappable icons must have touch-friendly hit targets (at least `44x44px`) and never overlap on a `390x844` portrait mobile viewport.
- Never hardcode real copyrighted brand logos or trademarks; use only the parody names and original designs specified in `docs/GDD.md`.

## Nano Banana 3 Art Pipeline Rules
- Use the built-in image generation subagent (Nano Banana 3) for all 24 assets in `public/assets/`.
- **Style Consistency Lock:** Generate `public/assets/art-bible.png` FIRST. Pass `public/assets/art-bible.png` as a reference image for EVERY subsequent room, background, and character sprite so line thickness, color warmth, and cartoon proportions match across the entire game.
- All 8 half-width suites and 2 full-width attractions must be flat front-elevation cross-sections with **no people or text** inside the room art (VIP characters are layered dynamically in code).
- All 10 VIP sprites and the burglar sprite must be **transparent-background PNGs** with full-body or 3/4 cartoon framing, clean silhouette readability, and no background boxes.
- Do not generate multi-frame sprite sheets; animate characters in code using smooth CSS/JS bobbing, squash-and-stretch, and particle effects.

## Automated Self-Verification
- After Milestones 1, 2, and 4, boot the local Vite dev/preview server, open it in the cloud browser set to a `390x844` mobile portrait viewport, interact with the live app, check for runtime console errors, and inspect screenshots to verify layout and art integration.
- If a screenshot reveals cropped sprites, unreadable HUD numbers, or broken transparency, fix it before committing the milestone.
