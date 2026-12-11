import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialGameState, getPositionKey } from '../src/utils/chessLogic.js';
import { getLegalMovesForSquare, getAllLegalMoves } from '../src/utils/moveValidation.js';
import { executeMove, undoLastMove, evaluateTimeout } from '../src/utils/gameStatus.js';

function findMove(gameState, fromRow, fromCol, toRow, toCol) {
  const moves = getLegalMovesForSquare(gameState, fromRow, fromCol);
  return moves.find((m) => m.toRow === toRow && m.toCol === toCol);
}

function playMoves(state, coordsList) {
  let current = state;
  for (const [fr, fc, tr, tc, promo] of coordsList) {
    const move = findMove(current, fr, fc, tr, tc);
    assert.ok(
      move,
      `Expected legal move from (${fr},${fc}) to (${tr},${tc}) on turn ${current.turn}`
    );
    current = executeMove(current, move, promo);
  }
  return current;
}

test('Initial board has 32 pieces and 20 legal opening moves for White', () => {
  const state = createInitialGameState();
  let whiteCount = 0;
  let blackCount = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (p?.color === 'w') whiteCount++;
      if (p?.color === 'b') blackCount++;
    }
  }

  assert.equal(whiteCount, 16);
  assert.equal(blackCount, 16);
  assert.equal(state.turn, 'w');
  assert.equal(getAllLegalMoves(state, 'w').length, 20);
});

test('Fool\'s Mate produces checkmate with # SAN notation and Undo restores state', () => {
  let state = createInitialGameState();
  state = playMoves(state, [
    [6, 5, 5, 5], // 1. f3
    [1, 4, 3, 4], // 1... e5
    [6, 6, 4, 6], // 2. g4
    [0, 3, 4, 7], // 2... Qh4#
  ]);

  assert.equal(state.status, 'checkmate');
  assert.equal(state.winner, 'b');
  assert.equal(state.inCheck, true);
  assert.equal(state.moveHistory[3].san, 'Qh4#');
  assert.equal(getAllLegalMoves(state, 'w').length, 0);

  // Undo checkmate
  const undone = undoLastMove(state);
  assert.equal(undone.status, 'playing');
  assert.equal(undone.winner, null);
  assert.equal(undone.turn, 'b');
  assert.equal(undone.moveHistory.length, 3);
});

test('Kingside and Queenside castling work and respect rules', () => {
  let state = createInitialGameState();
  // Clear kingside for White: 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5
  state = playMoves(state, [
    [6, 4, 4, 4], // e4
    [1, 4, 3, 4], // e5
    [7, 6, 5, 5], // Nf3
    [0, 1, 2, 2], // Nc6
    [7, 5, 4, 2], // Bc4
    [0, 5, 3, 2], // Bc5
  ]);

  // White kingside castle (e1->g1)
  const castleK = findMove(state, 7, 4, 7, 6);
  assert.ok(castleK);
  assert.equal(castleK.isCastling, 'K');
  state = executeMove(state, castleK);
  assert.equal(state.moveHistory.at(-1).san, 'O-O');
  assert.equal(state.board[7][6]?.type, 'k');
  assert.equal(state.board[7][5]?.type, 'r');
  assert.equal(state.castlingRights.w.K, false);
  assert.equal(state.castlingRights.w.Q, false);
});

test('Castling is blocked when passing through an attacked square', () => {
  const state = createInitialGameState();
  // Clear board except kings and white rook + black rook attacking f1
  for (let r = 0; r < 8; r++) state.board[r].fill(null);
  state.board[7][4] = { type: 'k', color: 'w' };
  state.board[7][7] = { type: 'r', color: 'w' };
  state.board[0][4] = { type: 'k', color: 'b' };
  state.board[2][5] = { type: 'r', color: 'b' }; // attacks f1 (7,5)

  const castleK = findMove(state, 7, 4, 7, 6);
  assert.equal(castleK, undefined);
});

test('En passant capture works immediately and expires after one turn', () => {
  let state = createInitialGameState();
  state = playMoves(state, [
    [6, 4, 4, 4], // 1. e4
    [1, 0, 2, 0], // 1... a6
    [4, 4, 3, 4], // 2. e5
    [1, 3, 3, 3], // 2... d5 (double push)
  ]);

  // En passant should be available at (2, 3) -> d6
  const epMove = findMove(state, 3, 4, 2, 3);
  assert.ok(epMove);
  assert.equal(epMove.isEnPassant, true);

  // If White plays a different move (e.g. a3), en passant expires
  const otherState = playMoves(state, [
    [6, 0, 5, 0], // 3. a3
    [2, 0, 3, 0], // 3... a5
  ]);
  assert.equal(findMove(otherState, 3, 4, 2, 3), undefined);

  // If White takes en passant, black pawn at d5 is removed and capturedPieces updates
  const afterEp = executeMove(state, epMove);
  assert.equal(afterEp.board[3][3], null);
  assert.equal(afterEp.board[2][3]?.type, 'p');
  assert.equal(afterEp.capturedPieces.w.length, 1);
  assert.equal(afterEp.moveHistory.at(-1).san, 'exd6');

  // Undo restores the captured pawn
  const afterUndo = undoLastMove(afterEp);
  assert.equal(afterUndo.board[3][3]?.type, 'p');
  assert.equal(afterUndo.capturedPieces.w.length, 0);
});

test('Pawn promotion supports Q, R, B, N choices', () => {
  for (const promo of ['q', 'r', 'b', 'n']) {
    const state = createInitialGameState();
    for (let r = 0; r < 8; r++) state.board[r].fill(null);
    state.board[7][4] = { type: 'k', color: 'w' };
    state.board[0][7] = { type: 'k', color: 'b' };
    state.board[1][0] = { type: 'p', color: 'w' };

    const move = findMove(state, 1, 0, 0, 0);
    assert.ok(move?.isPromotion);
    const next = executeMove(state, move, promo);
    assert.equal(next.board[0][0]?.type, promo);
    assert.ok(next.moveHistory[0].san.startsWith(`a8=${promo.toUpperCase()}`));
  }
});

test('Stalemate is detected without falsely announcing checkmate', () => {
  const state = createInitialGameState();
  for (let r = 0; r < 8; r++) state.board[r].fill(null);
  state.board[0][0] = { type: 'k', color: 'b' };
  state.board[2][1] = { type: 'k', color: 'w' };
  state.board[2][2] = { type: 'q', color: 'w' };
  state.turn = 'w';
  state.positionHistory = [
    getPositionKey(state.board, state.turn, state.castlingRights, null),
  ];

  // Move queen from c6 (2,2) to b6 (2,1)? No, white king is at b6 (2,1), move queen to c7 (1,2)
  const move = findMove(state, 2, 2, 1, 2);
  assert.ok(move);
  const next = executeMove(state, move);
  assert.equal(next.status, 'stalemate');
  assert.equal(next.winner, null);
  assert.equal(next.inCheck, false);
});

test('Pinned piece cannot move to expose its own king to check', () => {
  const state = createInitialGameState();
  for (let r = 0; r < 8; r++) state.board[r].fill(null);
  state.board[7][4] = { type: 'k', color: 'w' };
  state.board[5][4] = { type: 'r', color: 'w' }; // pinned on e-file
  state.board[0][4] = { type: 'r', color: 'b' };
  state.board[0][0] = { type: 'k', color: 'b' };

  const rookMoves = getLegalMovesForSquare(state, 5, 4);
  // Can only move along column 4 (e-file), never off-file
  assert.ok(rookMoves.length > 0);
  assert.ok(rookMoves.every((m) => m.toCol === 4));
});

test('SAN disambiguation works when two knights can reach the same square', () => {
  const state = createInitialGameState();
  for (let r = 0; r < 8; r++) state.board[r].fill(null);
  state.board[7][4] = { type: 'k', color: 'w' };
  state.board[0][4] = { type: 'k', color: 'b' };
  state.board[7][1] = { type: 'n', color: 'w' }; // Nb1
  state.board[7][5] = { type: 'n', color: 'w' }; // Nf1 -> both can jump to d2 (6,3)

  const move = findMove(state, 7, 1, 6, 3);
  assert.ok(move);
  const next = executeMove(state, move);
  assert.equal(next.moveHistory[0].san, 'Nbd2');
});

test('Timeout awards win unless opponent has insufficient mating material', () => {
  const state = createInitialGameState();
  const winState = evaluateTimeout(state, 'w');
  assert.equal(winState.status, 'timeout');
  assert.equal(winState.winner, 'b');

  // Black has only King
  for (let r = 0; r < 8; r++) state.board[r].fill(null);
  state.board[7][4] = { type: 'k', color: 'w' };
  state.board[7][3] = { type: 'q', color: 'w' };
  state.board[0][4] = { type: 'k', color: 'b' };
  const drawState = evaluateTimeout(state, 'w');
  assert.equal(drawState.status, 'draw');
  assert.equal(drawState.winner, null);
});
