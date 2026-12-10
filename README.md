# Starlight Suites

A portrait, mobile-first 2D hotel tycoon and celebrity-collector web game inspired by *Monopoly Hotels*. Build vertical hotel towers floor by floor, mix themed suites and full-width attractions, keep Power Co. humming, catch Sticky-Fingers Sal, and attract 10 parody VIP celebrities to fill out your Red Star VIP Guestbook.

## Play Online
Once deployed to GitHub Pages, play at:
`https://cederenescio.github.io/starlight-suites/`

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:5173/starlight-suites/` (best viewed in a mobile portrait viewport such as `390x844`).

## Production Build & Preview

```bash
npm run build
npm run preview
```

Then open `http://localhost:4173/starlight-suites/`.

## GitHub Pages Publishing
The Vite `base` option is configured to `'/starlight-suites/'` and all `public/assets/` image paths resolve via `import.meta.env.BASE_URL`. The production `dist/` output (including `.nojekyll`) is published to the `gh-pages` branch so GitHub Pages serves the app directly with zero workflow files required.
