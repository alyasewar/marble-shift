# Marble Shift

A puzzle game with glass marbles. Every board has one gap: push marbles into it until each row, or each column, is one colour. It is based on the handheld sliding marble toy, runs in any browser, and has no dependencies or build step.

![Level 51: a six by six board of glass marbles with four brass pegs](docs/board.jpg)

| Levels | Pictures | Frost |
|---|---|---|
| ![The level map: five trays of numbered marbles](docs/levels.jpg) | ![Level 34: match the bullseye beside the board](docs/picture.jpg) | ![Level 46: some marbles are frosted and hide their colour](docs/frost.jpg) |

## What is in it

**Journey** is 96 levels in eight worlds. The first teaches the push. After that come brass pegs that block the way, pictures to copy marble by marble, frosted marbles that hide their colour until they roll, and three later worlds (The courtyard, Deep water and Far out) with their own themes.

Each level shows the fewest moves that can finish it. Match that number for three stars. Stuck? Press H and the game works out your next best move.

| Other modes | What it is |
|------|------------|
| Classic | One board from 3×3 to 9×9, scored on time and moves |
| Rush | A countdown. Each solve adds time, and the next board is harder |
| Daily | One 5×5 board a day, the same for everyone, with a streak |
| Zen | No clock and no score |

## How it works

- **The glass** (`js/glass.js`) is one WebGL2 shader and one rectangle per marble. For each pixel it bends the view into the sphere and takes 40 steps through the coloured ribbons inside. Every marble keeps its own rotation, so the ribbons turn the right amount for the distance rolled.
- **The solver** (`solve` in `js/engine.js`) is a *bidirectional breadth-first search* ([Pohl 1969](https://doi.org/10.2172/4785039)). It searches from your board and from every finished board at once, always growing the smaller side, and stops where they meet.
- **The levels** (`tools/make-levels.js`) are scrambled from a finished board and kept only if the solver proves the move count. The tests check the solver against a plain search of every possible move, and solve all 96 levels again.
- **The sound** is made in code, with no audio files.

## Run it

No install or build step. Either:

- double-click `index.html`, or
- serve the folder: `python3 -m http.server 5391`, then open http://localhost:5391

Progress, records and settings are saved in your browser's local storage.

## iPhone / iPad

**As a home-screen web app (no App Store):** host the folder over HTTPS, open it in Safari, tap Share → **Add to Home Screen**. It launches full screen and works offline.

**As a native iOS app:** `ios/` holds a small SwiftUI + WKWebView shell that bundles `index.html`, `styles.css` and `js/` straight from this folder.

## Controls

| Key | Action |
|-----|--------|
| Arrows / WASD | Roll a marble into the gap (Settings can switch this to moving the gap) |
| Drag a marble | It follows your finger toward the gap; let go early and it rolls back |
| Shift + arrow | Push the whole line |
| H | Hint (Journey) |
| Z / Y | Undo / redo |
| R / N | Restart / new board, or all levels |
| Gamepad | Stick or D-pad to push, shoulder button for the whole line, A choose, B undo, X hint, Y restart |

You can also click or tap a marble, or swipe on the board.

## Tests

```sh
node --test test/*.test.js       # rules, solver and all 96 levels
```
