# Starlight Suites — Game Design Document (Vertical Slice v1.0)

## 1. Concept & Target Experience
**Starlight Suites** is a portrait, mobile-first 2D hotel tycoon and celebrity-collector web game inspired by *Monopoly Hotels*. Players build vertical hotel towers floor by floor, mix themed suites and full-width attractions, keep the power humming, and attract quirky parody VIP celebrities to fill out their illustrated **VIP Guestbook**.

- **Target Viewport:** Mobile portrait (`390x844` baseline), responsive up to desktop centered phone frame (`max-width: 460px`).
- **Session Feel:** Cozy, tactile, zero paywalls, fast timers (4–20 seconds instead of multi-hour mobile waits), juicy sound effects, and persistent `localStorage` saves with offline earnings.
- **Visual Direction:** Bright, chunky 2D Saturday-morning cartoon illustration style (thick warm dark-brown `#2D1E1A` outlines, vibrant flat-shaded fills with soft cel highlights, readable at mobile size).

## 2. Tech Stack & Architecture
- **Framework:** Vite + React + TypeScript + Tailwind CSS.
- **Rendering:**
  - React/CSS vertical scrollable hotel tower grid with crisp touch controls and swipe/button navigation between properties.
  - Full-screen transparent `<canvas>` overlay (`pointer-events: none` except interactive falling bills) for drifting tap-to-collect cash bills, coin pop particles, paint splashes, and VIP arrival confetti.
- **Audio:** Procedural Web Audio API sound synthesizer (`src/audio/sfx.ts`) with mute toggle—cash register cha-ching, hammer tap, paint swoosh, power hum, burglar whistle, and VIP fanfare. Zero external audio files required.
- **Persistence:** `localStorage` autosave every 5 seconds and on major actions + offline rent calculation (capped at 4 hours) with a "Welcome Back" earnings modal.
- **PWA Ready:** Basic `manifest.webmanifest` and mobile viewport meta tags so the game can be pinned to an iPhone/Android home screen.

## 3. Core Gameplay Loop

### A. Opening & Hotel Navigation
1. **First-Time Ribbon Cut:** Hotel 1 starts closed behind a red ribbon across the lobby. Player taps/swipes across the ribbon to burst confetti, cut it open, and receive `$500` starter cash.
2. **Horizontal Property Switcher:** Top/bottom arrows and horizontal swipe switch between:
   - **Left:** **Power Co. Station** — Displays a global Power Meter (`0–100%`) that drains slowly (`~1%` every 6 seconds while playing). When below `80%`, the player can visit Power Co. and rapidly tap the giant dynamo lever to recharge power to `100%` and earn bonus cash per tap. Keeping power above `50%` gives a `+20%` rent speed boost; at `0%`, rooms dim and rent pauses until recharged.
   - **Center:** **Sunset Strip Inn** (Starter Hotel — 5 buildable floors, unlocked at start).
   - **Right:** **Grand Boulevard Palace** (Luxury Hotel — 8 buildable floors, unlockable for `$2,500` + 3 VIPs discovered).

### B. Tower Layout & Tactile Room Construction
- Each floor holds **either** two half-width **Guest Suites** (left/right slots) **or** one full-width **Attraction** (spans both slots).
- **3-Tap Tactile Build Flow:**
  1. Tap an empty slot (or the bottom-right Hammer button) → choose a room → slot enters **Framing** state (wood scaffolding overlay).
  2. Tap **Build** → short timer (`4–10s`) → transitions to **Unpainted** state (primer/roller icon).
  3. Tap **Paint** → short timer (`3–6s`) → tap **Open!** to pop confetti and check in the first guest immediately.
- **Upgrades:** Open rooms can be upgraded from **★1 → ★2 → ★3** for cash/gold bars, increasing rent payout by `+50%` per star and boosting VIP spawn probability.

### C. Rent, Falling Cash & Random Events
- **Rent Cycle:** Every open room runs a visible progress ring (`10–25s` cycle). When complete, a bouncing green **Cash Icon** appears over the room—tap to collect rent (with floating `+$XX` text). A "Collect All" helper unlocks once the player owns 4+ open rooms.
- **Drifting Bills:** Every `18–30s`, 1–3 green bills flutter slowly down across the screen on the canvas layer. Tapping them awards instant bonus cash (`$25–$100` scaling with hotel level).
- **Sneaky Burglar ("Sticky-Fingers Sal"):** Every `60–90s`, a cartoon striped-shirt burglar sneaks into a random open room with a siren badge. Tap him within 15 seconds to send him packing and collect a `$150` police reward + `1 Gold Bar`.

## 4. Rooms & Attractions Roster (10 Buildables)
Every room has 1–2 **Vibe Tags** used by the Celebrity VIP Magnet system.

### Half-Width Guest Suites (8)
| ID | Name | Parody / Theme | Tags | Cost | Base Rent / Cycle |
| :--- | :--- | :--- | :--- | :---: | :---: |
| `classic` | **Cozy Classic Suite** | Sunny yellow wallpaper, brass bed, vintage trunk | `Classic` | $150 | $45 / 10s |
| `groovy_basement` | **The Groovy Basement** | *That '70s Show* — wood paneling, orange shag rug, plaid couch, lava lamp | `Retro`, `Hangout` | $300 | $75 / 12s |
| `bunker_mysteries` | **Bunker of Mysteries** | *Supernatural* — warm wood library, salt-circle mat, black muscle-car bed, brass artifacts | `Spooky`, `Retro` | $450 | $105 / 14s |
| `goldrush_saloon` | **Goldrush Saloon Suite** | *Deadwood* — swinging frontier doors, poker table, brass chandelier, gold-dust scale | `Western`, `Luxury` | $600 | $135 / 15s |
| `dollhouse_cloud` | **Dollhouse Cloud Suite** | Pastel bows, checkered floor, soft clouds, glowing butterfly mobile | `Whimsical`, `Glam` | $750 | $165 / 15s |
| `velvet_recording` | **Velvet Recording Suite** | Gold vinyl records, retro chrome mic, neon guitar sign, jukebox | `Music`, `Retro` | $900 | $200 / 16s |
| `test_kitchen` | **Five-Star Test Kitchen** | Gleaming copper pots, marble island, brick oven, fiery stove | `Foodie`, `Luxury` | $1,100 | $240 / 18s |
| `diamond_vault` | **Diamond Vault Suite** | Classic *Monopoly Hotels* nod — round bank vault door, velvet lounge, stacked gold | `Luxury`, `Glam` | $1,500 | $320 / 20s |

### Full-Width Attractions (2)
| ID | Name | Parody / Theme | Tags | Cost | Base Rent / Cycle |
| :--- | :--- | :--- | :--- | :---: | :---: |
| `central_perkup` | **Central Perk-Up Lounge** | *Friends* — iconic plush orange couch, brick wall, giant steaming coffee mugs, acoustic mic corner | `Cafe`, `Hangout` | $500 | $140 / 14s |
| `neon_bowling` | **Neon Strike Bowling** | Classic *Monopoly Hotels* nod — colorful retro lanes, glowing pins, arcade cabinet | `Hangout`, `Retro` | $850 | $220 / 16s |

## 5. Celebrity VIP Magnet & Guestbook System
- **Variety Multiplier:** Every **unique** room/attraction type built across the player's hotels increases the global VIP Spawn Chance (`+10%` per unique room type) and shows as a visible **Hotel Variety Meter** in the VIP Guestbook.
- **How VIPs Arrive:** Every `20–35s`, the game checks which VIPs have their **Wishlist** satisfied by the player's currently open rooms. Eligible undiscovered VIPs are weighted `3x` higher than already-discovered VIPs so players always make steady progress.
- **Check-In Event:** When a VIP arrives, a gold marquee banner slides in ("VIP CHECK-IN!"), their sprite appears inside one of their favorite rooms with sparkles, and tapping them triggers:
  1. A huge tip (`5x` room rent + `2–5 Gold Bars`).
  2. Unlocking their full color card, parody bio, and 5-star review in the **Red Star VIP Guestbook**.
  3. A permanent `+5%` global rent bonus per discovered VIP (up to `+50%` when all 10 are collected).

### The 10 Parody Celebrity VIPs
| ID | VIP Name | Parody Of | Visual Cue (for Art) | Wishlist Requirements | Guestbook Review Quote |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `pedro` | **Pedro Pastels** | Pedro Pascal | Cozy knit cardigan, warm grin, tiny cute green plushie peeking from satchel | `Cozy Classic` (★2) + `Central Perk-Up` + 2 unique types | *"Coziest couch in town. My little green travel buddy loved the complimentary mugs."* |
| `sabrina` | **Sabrina Roofer** | Sabrina Carpenter | Voluminous blonde blowout & curtain bangs, sparkly baby-blue mini-dress, iced espresso cup & heart mic | `Central Perk-Up` + any `Glam` room + 3 unique types | *"That's that me espresso! Staying up way too late in the lounge—five sweet stars."* |
| `keanu` | **Keanu Breezes** | Keanu Reeves | Shoulder-length dark hair, leather jacket, tiny golden puppy on shoulder | `Bunker of Mysteries` + 3 unique types | *"Whoa. The salt circle mat kept the hallway ghosts polite. You're breathtaking."* |
| `snoop` | **Snoop Corgi** | Snoop Dogg | Cool shades, purple tracksuit, gold chain, giant bowl of munchie snacks | `The Groovy Basement` + `Neon Strike Bowling` + 3 unique types | *"Laid back in the basement, rolling strikes upstairs. Fo' shizzle, five stars."* |
| `elvis` | **Pelvis Parsley** | Elvis Presley | Tall jet-black pompadour, rhinestone white jumpsuit, gold aviators, fried-banana sandwich | `Velvet Recording` + `The Groovy Basement` + 4 unique types | *"Thank you, thank you very much! The jukebox acoustics shook the whole third floor."* |
| `dwayne` | **Dwayne "The Pebble"** | Dwayne Johnson | Raised eyebrow, crisp black turtleneck, silver chain, tiny pink dumbbells | `Goldrush Saloon` + `Neon Strike Bowling` + 4 unique types | *"Can you smell what the hotel lobby is cooking? Needs heavier bowling balls though."* |
| `taylor` | **Tay-Tay Swifts** | Taylor Swift | Blonde bangs, red lipstick, sparkly guitar, stack of friendship bracelets, fluffy cat | `Velvet Recording` + `Central Perk-Up` + 4 unique types | *"Wrote three breakup anthems on the orange sofa before checkout. Enchanting stay!"* |
| `melanie` | **Melancholy Marzipan** | Melanie Martinez | Split pastel-pink/black hair with giant bows, dreamy dollhouse-goth pastel outfit, butterfly wings | `Dollhouse Cloud` + `Bunker of Mysteries` + 5 unique types | *"Floating clouds, spooky relics, and pastel tea—my favorite fever dream hotel."* |
| `gordon` | **Gourd-on Yellsay** | Gordon Ramsay | Spiky blonde hair, white chef coat, holding a glowing red pan & tiny megaphone | `Five-Star Test Kitchen` + any `Luxury` room + 5 unique types | *"FINALLY, SOME GOOD ROOM SERVICE! The pillows weren't raw. Brilliant."* |
| `dolly` | **Dolly Part-Time** | Dolly Parton | Sky-high blonde hair, glittery rhinestone acoustic guitar, butterfly boots, huge smile | `Goldrush Saloon` + `Velvet Recording` + 6 unique types | *"It takes a lot of Gold Bars to look this fabulous, honey! Best tower on the strip."* |

## 6. UI Layout (Portrait Mobile)
- **Top HUD Bar:** Cash counter (green bill icon), Hotel Level / Variety star badge (center), Gold Bars counter (gold bar icon), Power Meter pill, Audio Mute button.
- **Left Floating Icons:**
  1. **Red Star VIP Guestbook** (shows `X/10` badge + red dot when a new VIP unlocks or a hint becomes achievable).
  2. **Property Switcher / Power Co. shortcut** (shows pulsing lightning icon when power drops below `40%`).
- **Bottom Bar:** Current hotel name banner (`SUNSET STRIP INN`), left/right property arrows, **Collect All** button (when unlocked), and right-side **Hammer (Build)** button.
- **Modals:** Clean cartoon-bordered sheets for **Build Menu** (Suites / Attractions tabs showing Vibe Tags), **VIP Guestbook** (2-column grid of unlocked portraits + silhouettes with wishlist hints), and **Room Inspector** (Upgrade / Move / Demolish).

## 7. Nano Banana 3 Art Asset Manifest (24 Total Images)
All generated art MUST be saved under `public/assets/`.
1. **Master Style Sheet (Generate FIRST):**
   - `public/assets/art-bible.png` — A single reference sheet defining the chunky cartoon line weight (`#2D1E1A`), warm saturated color palette, soft cel shading, 2D front-elevation room cross-section perspective, and expressive big-head cartoon character proportions.
2. **Every subsequent image MUST pass `public/assets/art-bible.png` as a reference image:**
   - **2 Backgrounds (`1024x1536` or `768x1344`):** `bg-sunset-inn.png` (warm sunset sky + retro motel lobby entrance), `bg-grand-palace.png` (twilight boulevard + art-deco grand marble lobby).
   - **8 Half-Width Suite Interiors (landscape `4:3` or `16:10`, flat front cross-section, NO characters inside):** `room-classic.png`, `room-groovy_basement.png`, `room-bunker_mysteries.png`, `room-goldrush_saloon.png`, `room-dollhouse_cloud.png`, `room-velvet_recording.png`, `room-test_kitchen.png`, `room-diamond_vault.png`.
   - **2 Full-Width Attraction Interiors (wide `21:9` or `16:6`, flat front cross-section, NO characters inside):** `room-central_perkup.png`, `room-neon_bowling.png`.
   - **10 Transparent-Background VIP Character Sprites (full-body cartoon cutout, transparent PNG):** `vip-pedro.png`, `vip-sabrina.png`, `vip-keanu.png`, `vip-snoop.png`, `vip-elvis.png`, `vip-dwayne.png`, `vip-taylor.png`, `vip-melanie.png`, `vip-gordon.png`, `vip-dolly.png`.
   - **1 Transparent-Background Burglar Sprite:** `npc-burglar.png` ("Sticky-Fingers Sal" in cartoon striped shirt and domino mask holding a swag bag).
