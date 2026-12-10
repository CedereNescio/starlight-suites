# Starlight Suites — Unattended Build Milestones

Work through each milestone strictly in order. Do not advance until the current milestone passes `npm run build` and its verification checks, then create a clean Git commit and push to `main` for that milestone.

## Milestone 1: Project Scaffold & Greybox Core Loop
- Initialize Vite + React + TypeScript + Tailwind CSS project with mobile PWA manifest and Vite `base: '/starlight-suites/'`.
- Implement core state store (`src/game/store.ts`) with `localStorage` autosave and offline earnings modal.
- Implement data definitions (`src/game/data.ts`) for both hotels, all 10 rooms/attractions (with Vibe Tags), and all 10 VIPs (with Wishlist rules, hints, and review quotes).
- Build playable greybox UI using clean styled placeholders:
  - First-time Ribbon Cut intro.
  - Vertical scrollable tower with 2-slot half-width suites and full-width attractions.
  - 3-tap Build → Paint → Open flow, rent timers, tap-to-collect rent, room ★1–★3 upgrades, and Collect All.
  - Power Co. view with rapid-tap recharge mechanic + Property Switcher (Sunset Strip Inn & Grand Boulevard Palace).
- **Verify:** `npm run build` succeeds; open dev server in cloud browser at `390x844`, confirm zero console errors, cut ribbon, build a room, collect rent, and recharge Power Co.
- **Commit:** `feat(m1): playable greybox hotel tower, build loop, and power co`

## Milestone 2: VIP Magnet System, Burglar Event & Canvas Juice
- Implement the VIP Wishlist evaluator, Hotel Variety Meter, weighted VIP spawning, VIP arrival marquee banner, tap-to-collect VIP tip, and full **Red Star VIP Guestbook** modal (silhouettes + wishlist hints for locked VIPs; portrait + bio + review for unlocked VIPs).
- Implement **Sticky-Fingers Sal** random burglar event with tap-to-banish reward.
- Add HTML5 `<canvas>` overlay (`src/components/EffectsCanvas.tsx`) for drifting tap-to-collect cash bills, coin bursts, paint splashes, and celebration confetti.
- Add procedural Web Audio API sound effects (`src/audio/sfx.ts`) with top-bar mute toggle.
- Add a lightweight debug query flag (`?debug=1`) only for automated QA (adds a hidden dev trigger to test VIP check-ins, burglar spawn, and instant cash without polluting normal gameplay).
- **Verify:** `npm run build` succeeds; test in cloud browser (`390x844`) that building required rooms triggers a VIP check-in, unlocks their Guestbook card, and spawns drifting bills with zero console errors.
- **Commit:** `feat(m2): vip magnet, guestbook, burglar event, canvas fx, and web audio`

## Milestone 3: Nano Banana 3 Art Pipeline & Asset Integration
- Generate `public/assets/art-bible.png` FIRST using the built-in image generation subagent (Nano Banana 3).
- Using `public/assets/art-bible.png` as the style reference, generate all remaining 23 assets in `public/assets/` (2 hotel backgrounds, 8 half-width suites, 2 full-width attractions, 10 transparent VIP sprites, 1 transparent burglar sprite).
- Wire all 24 images using `import.meta.env.BASE_URL` into the tower, room cards, VIP check-in animations (gentle CSS bounce/bob + pop-in), Guestbook cards (using `brightness(0)` CSS filter on the real sprite for silhouettes), and lobby views.
- Add graceful fallback styling in case an image takes a moment to load.
- **Verify:** Confirm all 24 PNG files exist and are non-empty; confirm transparent sprites have clean transparency; run `npm run build`.
- **Commit:** `feat(m3): integrate nano banana 3 cartoon art bible, rooms, and vip sprites`

## Milestone 4: Mobile Visual QA, Polish & GitHub Pages Publish
- Launch the production preview (`npm run preview`) in the cloud browser at `390x844` (iPhone portrait) and `412x915` (Android portrait).
- Capture and inspect screenshots of:
  1. Ribbon-cut opening screen.
  2. Populated multi-floor Sunset Strip Inn with suites, an attraction, and a checked-in VIP.
  3. Build menu modal.
  4. VIP Guestbook modal (showing both unlocked portraits and locked silhouettes).
  5. Power Co. recharge screen.
- Fix any clipped text, overlapping HUD badges, misproportioned room framing, or touch-target issues (`min 44x44px` tap areas).
- Ensure `README.md` includes local run and GitHub Pages instructions.
- **Verify:** `npm run build` succeeds with zero TypeScript errors and zero browser console errors on final screenshot pass.
- **Commit:** `polish(m4): mobile viewport qa fixes and final release polish`
- **Publish:** Push `main`, then publish the production `dist/` directory to the `gh-pages` branch on `origin` (including a `.nojekyll` file in `dist/`).

## Post-v1.0 Expansion Roadmap (v1.1 – v1.4)
- Staged post-launch releases (v1.1 through v1.4) are specified in [`docs/EXPANSION_ROADMAP.md`](./EXPANSION_ROADMAP.md). Execute one release at a time and wait for explicit user approval before starting the next release.

