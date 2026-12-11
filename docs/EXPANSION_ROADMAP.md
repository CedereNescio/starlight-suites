# Starlight Suites — Staged Expansion Roadmap (v1.1 – v1.4)

All future art assets generated with Nano Banana 3 MUST continue to pass `public/assets/art-bible.png` as the style reference image so line weight (`#2D1E1A`), warm cartoon colors, and proportions stay completely cohesive across all releases. All asset paths MUST use `import.meta.env.BASE_URL`. Never wipe existing player saves across updates; always bump `saveVersion` and write deterministic state migrations.

---

## Release v1.1 — Bulletproof Saves, Cozy Pacing, Gold Bar Sinks & Dr. Monu-Pli (EXECUTE NOW)

### 1. Bulletproof Save System & Migration (Top Priority)
- Introduce a versioned save schema (`saveVersion: 2`) in `localStorage` with an automatic non-destructive migrator that safely upgrades v1.0 saves (preserving cash, gold bars, hotels, rooms, star levels, and unlocked VIPs).
- Save immediately on every meaningful player action (building, painting, opening, collecting, upgrading, VIP unlock, gold spend, chance card resolution) PLUS a throttled 3-second backup autosave, `visibilitychange`, and `pagehide` flush so mobile Safari/Chrome never loses progress when switching apps or locking the phone.
- Add a subtle, unobtrusive **"Saved ✓"** indicator in the HUD or Settings drawer that briefly flashes on save.
- Add a **Save & Backup** section inside Settings with:
  - **Save Now** button with instant confirmation timestamp.
  - **Copy Save Code** (exports compressed/Base64 JSON save string to clipboard) and **Restore Save Code** (imports and validates a pasted save string so players can move saves between browsers/devices or recover if an in-app preview browser cleared storage).
  - A short friendly hint in Settings noting: *"Tip: Play in Safari or Chrome (or Add to Home Screen) so your phone keeps your hotel saved between visits."*

### 2. Slower, Cozier Pacing & Popup Queue
- Slow down the overall cadence so the game feels relaxing rather than frantic:
  - Stretch room construction/painting timers slightly (`8–18s`) and stretch rent cycles (`25–60s` scaling by room tier), adjusting rent payouts proportionally so progress feels steady and rewarding without constant frantic tapping.
  - Space out random/ambient events: Drifting cash bills every `40–65s`, VIP check-in checks every `65–110s`, Sticky-Fingers Sal burglar every `160–240s`.
- Implement a **Popup / Banner Queue Manager**:
  - Major banners (VIP Check-In marquee, Burglar alert, Chance Card prompt, Unlock alerts) MUST queue sequentially with at least an `8-second` breathing gap between non-urgent popups—never stack or overlap multiple modals/banners on screen at once.
  - Keep minor toasts compact and auto-dismiss cleanly.

### 3. Gold Bar Sinks (Phase 1)
- **Power Surge (Gold Boost):** Inside Power Co. and via tapping the Power Meter pill, let players spend Gold Bars (e.g., `3 Gold Bars`) to activate a **12-minute Power Surge** (`0%` power drain, glowing golden-electric meter effect, `+25%` rent speed, live countdown timer that persists across reloads).
- **Extend Hotel Height (Buy Extra Floors):** Add a **"+ Build Extra Floor"** button at the top of each unlocked hotel tower (purchasable with Gold Bars, scaling cost e.g. `5 → 8 → 12 Gold`) allowing players to expand Sunset Strip Inn and Grand Boulevard Palace upward by up to 3 extra floors each for more room slots.

### 4. Dr. Monu-Pli & Spaced-Out Chance Cards
- **Mascot Art:** Generate `public/assets/npc-dr-monupli.png` (transparent PNG, referenced to `art-bible.png`): a legally distinct, charming cartoon hotel magnate mascot wearing a classic bowler hat, round gold-rimmed spectacles, and a neat dark-brown beard, holding a golden deck of cards (no copyrighted board-game branding).
- **Chance Card Mechanic:** Every `3–5 minutes` of active play (well spaced out; also testable via `?debug=1`), a pulsing golden **`?` Chance Card** icon appears on the left HUD. Tapping it opens a lively modal hosted by Dr. Monu-Pli where the player taps a card to flip it and reveal a positive or negative event:
  - **Room Fire! (Negative):** A random open room gets a cartoon smoke/flame overlay and pauses rent until the player taps the room 4 times to extinguish and repair it (small cash repair cost or free tap-repair if low on cash).
  - **Gold Bar Windfall (Positive):** Instant `+3` to `+5` Gold Bars.
  - **2-Minute Rush Boost (Positive):** `2x` rent generation speed across all hotels for 2 minutes with a visible timer badge.
  - **Word-of-Mouth Buzz (Positive):** Immediately queues a check-in from an eligible VIP (preferring undiscovered VIPs).
  - **Grand Tip Bonus (Positive):** Cash bonus scaling with hotel level (`$250–$1,200`).
  - **Minor Plumbing Bill (Mild Negative):** Pay `8%` of current cash (capped reasonably so it never feels punishing or locks progress).

---

## Release v1.2 — Living Hotel Lobbies, Street Pedestrians, Gold Street Events, 2.5D Room Depth/Zoom, Cozy Multi-Session Economy & Wipe Save (IN PROGRESS)

### 1. Real Hotel Lobbies & Working Central Elevator
- Replace static lobby art with a dedicated interactive **Ground-Floor Lobby Room** unique to each hotel, featuring a front reception desk, hotel-matched cartoon **bellhop** NPCs, and a working **central elevator shaft** running vertically up the center divider of the tower.
- Animate the elevator cab gliding smoothly between the lobby and upper floors with subtle floor indicator lights.

### 2. Street-Level Sidewalk & Randomized Guest Framework
- Add a continuous **street-level sidewalk** along the outside front of each hotel where randomized cartoon pedestrians stroll past in both directions.
- Build a reusable **Randomized Guest Framework** (mix of diverse cartoon civilian sprites generated against `art-bible.png`):
  - Guests enter from the sidewalk into the lobby, wait briefly by the elevator, ride up to open rooms, and populate rooms between rent cycles.
  - When rent is collected and a cycle ends, current room guests step out, ride the elevator down, and exit onto the street as fresh guests check in.

### 3. Gold-Funded Street Events (Out Front)
- Add a **"Host Street Event"** button on the sidewalk/bottom bar where players spend Gold Bars to stage timed attractions out front on the street:
  - **Gourmet Food Truck** (`+30%` guest spending / rent payout for 10 mins)
  - **Retro Ice Cream Stand** (`+25%` rent payout + faster guest foot traffic for 10 mins)
  - **Red Carpet Celebrity Photo Op** (`+50%` VIP spawn chance + `+20%` rent payout for 10 mins)
- Each active event visibly renders on the sidewalk with festive lights/props and lets players spend additional Gold Bars to **extend the event timer**.

### 4. 2.5D Room Depth Layers & Room Zoom Mode
- Upgrade room rendering to a **3-layer 2.5D diorama** so guests and VIPs genuinely walk around furniture rather than floating over flat art:
  - Layer 1: Room interior backdrop.
  - Layer 2: Walkable depth lanes where randomized guests and VIPs stroll left/right and pause by props until rent is collected.
  - Layer 3: Transparent foreground furniture/counter cutouts (`pointer-events: none`) so characters visibly pass behind couches, bars, tables, and beds.
- Add a **Zoom Into Room** button in the Room Inspector (or double-tap room) that smoothly zooms into a close-up diorama view of that room with live walking guests, upgrade controls, and a clean "Back to Tower" button.

### 5. Further Economy Slowdown (Cozy Multi-Session Pacing)
- Stretch construction (`15–35s`), painting (`10–25s`), and rent (`45–120s`) cycles with steadier payouts (`~25–35%` lower cash-per-minute than v1.1).
- Scale ★2/★3 upgrade costs (`2.2x` and `4x` base cost) and **Grand Boulevard Palace** unlock (`$6,500` + `4 VIPs discovered`).
- Space out ambient events (`60–95s` drifting bills, `90–150s` VIP checks, `220–320s` burglar, `4–6m` Chance Cards), slow Power Co. drain (`1%` every `10s`), and extend offline earnings cap to `6 hours`.

### 6. Wipe Save / Start Fresh Option (Settings → Save & Backup)
- Add a clearly separated red **"Reset / Start Fresh"** button in Settings → Save & Backup protected by a **two-step confirmation modal** (warning to copy Save Code first, then requiring a final `"Yes, Wipe Save & Start Fresh"` tap).
- Clears all Starlight Suites `localStorage` keys and returns directly to the Ribbon-Cutting intro without needing a manual reload.

---

## Release v1.3 — Mega Theme Pack, 13 New Parody Celebrities & Sidewalk Cameo Recruitment (WAIT FOR APPROVAL)

### 1. 7 New Themed Rooms & Attractions (Referenced to `art-bible.png`)
- **Almond's Cat Cafe** (Full-Width / Double-Wide Attraction — `Cozy`, `Foodie`, `16:9` wide cutaway art): Sunny pastel cat cafe with scratching posts, coffee counter, and a featured portrait/lounging spot for **Almond**, a sweet white tabby cat with grey markings around his face.
- **Pops' Junk Room** (Half-Width Suite — `Retro`, `Quirky`): Cozy cluttered treasure trove of vintage radios, rusty tools, mismatched chairs, and mystery boxes (required to summon Pops).
- **Greendale Study Room** (*Community* parody — `Hangout`, `Quirky`): Long library table, conspiracy yarn whiteboard, pillow-fort nook, trophy shelf.
- **Vault-Tec Shelter Suite** (*Fallout* parody — `Retro`, `SciFi`): Round heavy steel gear door, mint-green atomic diner booth, bobblehead shelf, glowing soda bottles.
- **Outlaw Camp Suite** (*Red Dead Redemption 2* parody — `Western`, `Cozy`): Canvas tent overhang, warm lantern glow, leather saddle rack, acoustic guitar, vintage wanted posters.
- **Wild Mustang Canyon Suite** (*Spirit* horse movie parody — `Western`, `Whimsical`): Golden sunset canyon mural, warm rustic timber beams, sandstone shelf, braided rope accents.
- **Dragonborn Mead Hall** (*Skyrim* parody — `Fantasy`, `Foodie`): Stone hearth fire, long Nordic banquet table, mounted iron horned helmet, glowing potions and sweetrolls.

### 2. 13 New Parody Celebrity VIPs (Transparent PNGs referenced to `art-bible.png`)
Add all 13 to the VIP Magnet system, Wishlist rules, and Guestbook (expanding Guestbook to `23` total VIPs with balanced unlock milestones):
1. **Willy-ham** — Giant cartoon baby wearing a pink pork onesie. Quote: *"mababamaba"*
2. **Pops** — Old man in a black cowboy hat and red plaid jacket holding a brown cane. Requires **Pops' Junk Room**. Quote: *"ehhh… it's okay I guess"*
3. **MJ Heehee** — Michael Jackson parody (sequined jacket, single sparkly glove, tilted fedora). Quote: *"Heehee! Smooth floors for moonwalking all night."*
4. **Spooderman** — Wonky red-and-blue cartoon spider hero hanging slightly askew. Quote: *"With great room service comes great naps."*
5. **Donnie Plump** — Donald Trump parody (swooping golden combover, extra-long red tie, golden thumbs-up). Quote: *"I said wow, this is a great hotel. One of the best. 5 stars."*
6. **Redmo** — Elmo parody (fuzzy bright-red cheerful puppet monster). Quote: *"Redmo loves the fluffy pillows! Hahaha!"*
7. **Kim Kar-Cashian** — Kim Kardashian parody (oversized glam shades, contour, mini selfie ring light). Quote: *"Bible, the lobby lighting is literally iconic."*
8. **Kanyay East** — Kanye West parody (futuristic shutter shades, boxy oversized hoodie, floating mic). Quote: *"Ima let you finish, but this is the greatest hotel suite of all time."*
9. **Childish Gambingo** — Childish Gambino parody (retro '70s open shirt, cool shades, vinyl record & bingo card; loves Greendale Study Room). Quote: *"Cool, cool, cool. Best vibes on the whole strip."*
10. **Rachael Tray** — Rachael Ray parody (bright apron, wooden spoon, steaming 30-minute skillet). Quote: *"Yum-o! Even the mini-bar snacks are EVOO approved."*
11. **Adam Sandals** — Adam Sandler parody (baggy basketball shorts, oversized tee, flip-flops, golf club). Quote: *"Shampoo is better! Five stars, buddy!"*
12. **Miss Piggish** — Miss Piggy parody (purple satin gloves, pearls, dramatic blonde curls, karate-chop pose). Quote: *"Moi demands the penthouse suite—HII-YAH!"*
13. **Marki-Pillar** — Markiplier parody (fluffy dark hair with bright pink streak, headset, tiny golden mascot). Quote: *"Hello everybody! Was that the five-star check-in of '87?!"*

### 3. Sidewalk Cameo Recruitment
- Create themed background cameo characters linked to specific attractions/rooms (e.g., the *Friends* coffee-house regulars for Central Perk-Up, Greendale study buddies for Greendale Study Room, Almond the cat & cozy baristas for Almond's Cat Cafe, etc.).
- When the player owns the matching room, these distinct cameo characters occasionally stroll past on the outside sidewalk with a subtle sparkle indicator.
- Tapping a sidewalk cameo sends them permanently into their corresponding room as animated background regulars and grants a permanent `+15%` rent bonus + cameo badge on that room.

---

## Release v1.3.2 — True Frame-by-Frame Walk Cycles, Bounce Removal & Sticky-Fingers Sal Upgrade (PLANNED / WAIT FOR APPROVAL)

### 1. Sticky-Fingers Sal Art Upgrade
- Regenerate `public/assets/npc-burglar.png` with Nano Banana 3 referenced to `art-bible.png` so Sticky-Fingers Sal matches the unified v1.3.1 illustrated cast.

### 2. Compact 4-Frame Walk-Cycle Loops (No Artificial Bounce)
- Keep all existing 3/4 character sprites as clean **idle poses** when characters are standing still or paused.
- VIPs do **not** need walk cycles (they remain on their crisp 3/4 idle sprites).
- Generate compact **4-frame walk-cycle loops** (passing both `art-bible.png` and each character's exact existing PNG as references so designs stay identical) for walking characters only:
  - 12 Civilian Guests (`guest-1` through `guest-12`)
  - 2 Lobby Bellhops (`npc-bellhop-sunset`, `npc-bellhop-palace`)
  - 6 Sidewalk Cameos (`cameo-almond`, `cameo-perkup-barista`, `cameo-perkup-guitar`, `cameo-greendale-pal`, `cameo-bunker-angel`, `cameo-groovy-pal`)
- Upgrade `<AnimatedCharacter />` to:
  - **Remove the artificial bounce** animation completely.
  - Cycle smoothly through the 4 walk frames when moving (`walk`, `checkin`, `checkout`) and switch cleanly back to the 3/4 idle PNG when stationary.

---

## Release v1.4 — Mega Hotels (4-Wide), 2-Tall Attractions, Room Combos & Gold Cosmetics (WAIT FOR APPROVAL)

### 1. New Unlockable Hotels with Varied Width Orientations
- Generalize the tower grid engine to support variable column widths (`2`, `3`, and `4` slots wide) with smooth horizontal pan/zoom fit on mobile portrait screens.
- Add 2 new unlockable high-tier hotels:
  - **Boardwalk Pier Resort** (3 slots wide, coastal boardwalk theme & matching lobby/bellhops).
  - **Starlight Mega-Resort & Casino** (4 slots wide, glamorous neon mega-tower & grand atrium lobby).

### 2. 2-Floor-Tall Attractions & Parody Brand Venues
- Support **2-slot-tall vertical attractions** (spanning 2 consecutive floors, e.g., **Bounce-O-Rama Trampoline Park**, **Deep-Sea Mega Aquarium**, **Grand IMAX-ish Theater**).
- Add additional fake-brand parody stores, restaurants, and attractions (e.g., **Bucks-A-Latte Roastery**, **Bricktopia Toy Emporium**, **WacDonald's Burger Bar**, **I-Key-Uh Flatpack Lounge**).

### 3. Same-Floor Room Merging (Combo Venues)
- Allow eligible adjacent **★3** rooms on the same floor to fuse into a special **Combo Venue** via a "Merge Rooms!" button in the Room Inspector (with animated confetti reveal and higher payout + bonus Vibe Tags):
  - ★3 **Central Perk-Up / Lounge** + ★3 **Five-Star Test Kitchen** → **Grand Bistro & Supper Club**
  - ★3 **Almond's Cat Cafe** + ★3 **Dollhouse Cloud Suite** → **Almond's Pastel Cat Bakery**
  - ★3 **Velvet Recording Suite** + ★3 **Neon Strike Bowling** → **Rock & Roll Retro Lanes**
  - ★3 **Goldrush Saloon Suite** + ★3 **Outlaw Camp Suite** → **Frontier Grand Saloon**

### 4. Gold Bar Cosmetics (VIP Outfits & Room Customization)
- **Alternate Celebrity Outfits:** Unlockable secondary outfits for favorite VIPs purchased with Gold Bars and switchable inside the VIP Guestbook (changes their live sprite when they check in).
- **Room Customization:** Spend Gold Bars inside the Room Inspector to swap wallpaper/lighting trim presets or add bonus deluxe decor accents (which also give a small tip boost).
