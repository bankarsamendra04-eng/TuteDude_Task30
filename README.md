# Offline Chess Game (React.js)

A complete, two-player offline chess game built with React.js and Vite. All chess movement rules, special moves, check/checkmate/draw detection, Standard Algebraic Notation (SAN), player countdown clocks, captured pieces, and undo functionality are implemented from scratch in JavaScript without any external chess libraries or engines.

## Screenshots

### Desktop — Initial Board
![Desktop Initial Chessboard](docs/images/desktop-initial.png)

### Desktop — Gameplay, Legal Move Highlights & SAN History
![Desktop Gameplay and Legal Move Highlights](docs/images/desktop-gameplay.png)

### Mobile — Responsive Layout
![Mobile Responsive Chessboard](docs/images/mobile-view.png)

## Features Implemented

- **8×8 Interactive Chessboard**: Standard starting position with all 32 pieces, White at the bottom, Black at the top, and `a–h` / `1–8` coordinates.
- **Complete Legal Move Validation**: Enforces movement rules for Pawns, Rooks, Knights, Bishops, Queens, and Kings, including pin detection and king-safety checks.
- **Special Chess Rules**:
  - **Castling**: Kingside (`O-O`) and Queenside (`O-O-O`) castling with checks for prior king/rook movement, clear path, not in check, and not passing through or landing on an attacked square.
  - **En Passant**: Immediate en passant capture after a two-square pawn advance, expiring on the following turn if unused.
  - **Pawn Promotion**: Interactive promotion modal allowing choice of Queen, Rook, Bishop, or Knight.
- **Turn-Based Gameplay & Feedback**: Alternates turns between White and Black, prevents moving the opponent's pieces, and displays clear feedback on illegal moves.
- **Game-Ending & Draw Detection**: Detects Check, Checkmate, Stalemate, Insufficient Material, Threefold Repetition, Fifty-Move Rule, and Clock Timeout (including timeout vs. insufficient mating material).
- **Independent Player Timers**: 10:00 countdown clocks per player; only the active player's clock runs, clocks switch on valid moves, and both stop when the game ends.
- **Move History in SAN**: Scrollable move table grouped by move number (`1. e4 e5`, `2. Nf3 Nc6`, `O-O`, `exd6`, `e8=Q`, `+`, `#`, and piece disambiguation).
- **Undo & New Game**: Undo reverts board state, turn, castling rights, en passant target, captured pieces, move history, and status without granting extra clock time. New Game asks for confirmation before resetting an ongoing game.
- **Legal Move Highlighting & Captured Pieces**: Highlights selected squares, legal destinations, legal captures, last move, and checked king; displays captured pieces and material advantage.
- **Responsive & Accessible UI**: Works on desktop, tablet, and mobile viewports with semantic buttons, `aria-label` descriptions, and keyboard focus indicators.

## Technologies Used

- **React 19** (`react`, `react-dom`)
- **Vite 8** (development server and production bundler)
- **JavaScript (ES Modules)**
- **CSS3** (Grid, Flexbox, custom properties, responsive media queries)
- **Node.js Built-in Test Runner** (`node:test`) for chess-engine unit tests

## Project Folder Structure

```text
Task 30/
├── docs/
│   └── images/
│       ├── desktop-initial.png
│       ├── desktop-gameplay.png
│       └── mobile-view.png
├── public/
├── src/
│   ├── components/
│   │   ├── CapturedPieces.jsx
│   │   ├── ChessBoard.jsx
│   │   ├── ChessPiece.jsx
│   │   ├── ChessSquare.jsx
│   │   ├── GameControls.jsx
│   │   ├── MoveHistory.jsx
│   │   ├── PlayerClock.jsx
│   │   └── PromotionDialog.jsx
│   ├── utils/
│   │   ├── chessLogic.js
│   │   ├── gameStatus.js
│   │   ├── moveValidation.js
│   │   └── notation.js
│   ├── App.css
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── tests/
│   └── chessEngine.test.js
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

## Installation Instructions

1. Ensure **Node.js** (v18+ recommended) and **npm** are installed.
2. Open a terminal inside the project folder (`Task 30`) and install dependencies:

```bash
npm install
```

## How to Run the Project Locally

Start the Vite development server:

```bash
npm run dev
```

Then open the local URL printed in the terminal (by default `http://localhost:5173`).

## How to Build the Project

Create an optimized production build in `dist/`:

```bash
npm run build
```

You can preview the production build locally with:

```bash
npm run preview
```

## Chess Rules and Special Moves Supported

- **Standard Piece Movement**: Pawns (1 or 2 squares forward on first move, diagonal capture), Knights (L-shape jumping), Bishops (diagonals), Rooks (ranks/files), Queens (diagonals + ranks/files), and Kings (1 square in any direction).
- **King Safety**: Moves that leave or put the player's own king in check are rejected.
- **Castling**: Both kingside and queenside castling are validated against king/rook movement history, empty squares, and attacked squares.
- **En Passant**: Validated for one turn immediately after an opposing pawn advances two squares, including discovered-check safety.
- **Pawn Promotion**: Prompts the player to choose Queen, Rook, Bishop, or Knight upon reaching the 8th (White) or 1st (Black) rank.
- **Endgames & Draws**: Checkmate, Stalemate, Insufficient Material, Threefold Repetition, Fifty-Move Rule, and Timeout.

## Testing and Verification

### Unit Tests (Chess Engine)

Run the standalone chess-logic unit tests using Node's built-in test runner:

```bash
node --test tests/chessEngine.test.js
```

Covers initial board setup (32 pieces, 20 opening moves), Fool's Mate checkmate & `#` notation, castling (including attacked-square rejection), en passant capture & expiration, all four pawn promotion choices, stalemate, pinned pieces, SAN disambiguation, undo restoration, and timeout evaluation.

### Browser Verification

Tested live in the browser (`http://localhost:5173`) for:
- Initial 32-piece layout, coordinates, and independent 10:00 timers
- Turn enforcement and illegal-move feedback
- Legal move highlighting, captures, and captured-pieces material count
- Checkmate detection, clock stop, and Undo state restoration
- New Game confirmation and full state reset
- Responsive layout at mobile (`390×844`) with zero horizontal overflow and zero console errors
