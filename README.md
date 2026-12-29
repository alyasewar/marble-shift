# Marble Shift

A puzzle game with glass marbles. Every board has one gap: push marbles into it until each row, or each column, is one colour. It is based on the handheld sliding marble toy, runs in any browser, and has no dependencies or build step.

![Level 51: a six by six board of glass marbles with four brass pegs](docs/board.jpg)

| Levels | Pictures | Frost |
|---|---|---|
| ![The level map: five trays of numbered marbles](docs/levels.jpg) | ![Level 34: match the bullseye beside the board](docs/picture.jpg) | ![Level 46: some marbles are frosted and hide their colour](docs/frost.jpg) |

## What is in it

**Journey** is 96 levels in eight worlds. The first teaches the push. After that come brass pegs that block the way, pictures to copy marble by marble, frosted marbles that hide their colour until they roll, and three later worlds (The courtyard, Deep water and Far out) with their own themes.

Each level shows the fewest moves that can finish it. Match that number for three stars. Stuck? Press H and the game works out your next best move. Three unsolved levels are always open, so one hard board never stops you.

| Other modes | What it is |
|------|------------|
| Classic | One board from 3×3 to 9×9, scored on time and moves |
| Rush | A countdown. Each solve adds time, and the next board is harder |
| Daily | One 5×5 board a day, the same for everyone, with a streak |
| Zen | No clock and no score |

## How it works

- **The glass** (`js/glass.js`) is one WebGL2 shader and one rectangle per marble. For each pixel it bends the view into the sphere and takes 40 steps through the coloured ribbons inside. Every marble keeps its own rotation, so the ribbons turn the right amount for the distance rolled. It draws only while something moves. Without WebGL2, the game uses plain CSS marbles.
- **The solver** (`solve` in `js/engine.js`) is a *bidirectional breadth-first search* ([Pohl 1969](https://doi.org/10.2172/4785039)). It searches from your board and from every finished board at once, always growing the smaller side, and stops where they meet. If each position has *b* moves and the answer is *d* pushes deep, that looks at roughly 2*b*<sup>*d*/2</sup> positions instead of *b*<sup>*d*</sup>. Two pushes in a row along one line equal one longer push, so each side only alternates between rows and columns.
- **The levels** (`tools/make-levels.js`) are scrambled from a finished board and kept only if the solver proves the move count. The tests check the solver against a plain search of every possible move, and solve all 96 levels again.
- **The sound** is made in code, with no audio files.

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

## Controls

| Key | Action |
|-----|--------|
| Arrows / WASD | Roll a marble into the gap (Settings can switch this to moving the gap) |
| Drag a marble | It follows your finger toward the gap; let go early and it rolls back |
| Shift + arrow | Push the whole line |
| H | Hint (Journey) |
| Tab / Shift+Tab | Select a marble that can move |
| Enter / Space | Push the selected marble |
| Z / Y | Undo / redo |
| R / N | Restart / new board, or all levels |
| Esc or P | Pause menu |
| M, F, `,`, `?` | Sound, full screen, settings, help |
| ↑ ↓ / 1–5 | On the menu: pick a mode |
| ← → / `[` `]` | On the menu: change level or board size |
| Gamepad | Stick or D-pad to push, shoulder button for the whole line, A choose, B undo, X hint, Y restart |

You can also click or tap a marble, or swipe on the board.

## Tests

```sh
node --test test/*.test.js       # rules, solver and all 96 levels
node tools/make-levels.js        # rebuild js/levels.js
```

## Files

- `index.html`: screens and dialogs
- `styles.css`: themes, marbles and layout
- `js/engine.js`: puzzle logic (no DOM; runs in Node too)
- `js/levels.js`: the 96 levels (generated)
- `js/glass.js`: the glass marbles
- `js/audio.js`: sound effects and optional music, all generated in code
- `js/app.js`: UI, input, modes, scoring and saving
- `manifest.webmanifest`, `sw.js`, `icons/`: home-screen install and offline support
- `ios/`: native iOS wrapper (XcodeGen `project.yml` + SwiftUI)
