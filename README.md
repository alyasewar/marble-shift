# Marble Shift

A browser version of the handheld sliding marble puzzle. Push marbles into the single gap until every row, or every column, holds one colour. Settings can limit the goal to rows only or columns only.

![Marble Shift: the mode menu beside a board of glossy marbles](docs/screenshot.jpg)

## Run it

No install or build step. Either:

- double-click `index.html`, or
- serve the folder: `python3 -m http.server 5391`, then open http://localhost:5391

Progress, records and settings are saved in your browser's local storage.

## iPhone / iPad

**As a home-screen web app (no App Store):** host the folder over HTTPS (see *Sharing* below), open it in Safari, tap Share → **Add to Home Screen**. It launches full screen and works offline. After changing files, bump `VERSION` in `sw.js` so installed copies update.

**As a native iOS app:** `ios/` holds a small SwiftUI + WKWebView shell that bundles `index.html`, `styles.css` and `js/` straight from this folder, so the web and iOS versions never drift.

```sh
brew install xcodegen          # once
cd ios && xcodegen generate    # re-run after editing project.yml
open MarbleShift.xcodeproj     # pick an iPhone simulator, press ⌘R
```

Needs full Xcode (App Store), not just the Command Line Tools. To run on a real device, pick your team under Signing & Capabilities.

## Sharing with testers

| Way | Cost | What the tester does |
|-----|------|----------------------|
| Web link (Netlify Drop, GitHub Pages, Vercel) | Free | Opens the link in Safari, Add to Home Screen |
| TestFlight | Apple Developer Program, $99/yr | Installs TestFlight, taps your invite link |
| Xcode → their phone over USB | Free Apple ID | Must be plugged into your Mac; the app expires after 7 days |

## Modes

| Mode | What it is |
|------|------------|
| Classic | One board. Scored on time and moves, with best records per board size. |
| Rush | A countdown. Each solve adds points and time, and the next board is harder. |
| Daily | One seeded 5×5 board per day, the same for everyone, with a streak counter. |
| Zen | No clock and no score. A new board appears after each solve. |

Boards run from 3×3 to 9×9, plus custom sizes up to 9 rows × 10 columns.

## Controls

| Key | Action |
|-----|--------|
| Arrows / WASD | Roll a marble into the gap (Settings can switch this to moving the gap) |
| Shift + arrow | Push the whole line from the far edge |
| Tab / Shift+Tab | Select a marble that can move |
| Enter / Space | Push the selected marble |
| Z / Y | Undo / redo |
| R / N | Restart / new board |
| Esc or P | Pause menu |
| M, `,`, `?` | Sound, settings, help |
| ↑ ↓ / 1–4 | On the menu: pick a mode |
| ← → / `[` `]` | On the menu: change board size |

You can also click or tap a marble, or swipe on the board.

## Files

- `index.html`: screens and dialogs
- `styles.css`: themes, marbles and layout
- `js/engine.js`: puzzle logic (no DOM; runs in Node too)
- `js/audio.js`: sound effects, all generated in code
- `js/app.js`: UI, input, modes, scoring and saving
- `manifest.webmanifest`, `sw.js`, `icons/`: home-screen install and offline support
- `ios/`: native iOS wrapper (XcodeGen `project.yml` + SwiftUI)
