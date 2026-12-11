export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const PIECE_VALUES = {
  q: 9,
  r: 5,
  b: 3,
  n: 3,
  p: 1,
  k: 0,
};

export const INITIAL_TIME_SECONDS = 600; // 10 minutes per player

export const PIECE_NAMES = {
  p: 'Pawn',
  r: 'Rook',
  n: 'Knight',
  b: 'Bishop',
  q: 'Queen',
  k: 'King',
};

export function getPieceLabel(piece) {
  if (!piece) return '';
  const colorName = piece.color === 'w' ? 'White' : 'Black';
  return `${colorName} ${PIECE_NAMES[piece.type]}`;
}

export function oppositeColor(color) {
  return color === 'w' ? 'b' : 'w';
}

export function isInsideBoard(row, col) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

export function cloneBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function createInitialBoard() {
  const backRank = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));

  for (let col = 0; col < 8; col++) {
    board[0][col] = { type: backRank[col], color: 'b' };
    board[1][col] = { type: 'p', color: 'b' };
    board[6][col] = { type: 'p', color: 'w' };
    board[7][col] = { type: backRank[col], color: 'w' };
  }

  return board;
}

export function getPositionKey(board, turn, castlingRights, enPassantTarget) {
  const boardKey = board
    .map((row) =>
      row.map((cell) => (cell ? `${cell.color}${cell.type}` : '..')).join('')
    )
    .join('/');

  const castlingKey = [
    castlingRights.w.K ? 'K' : '',
    castlingRights.w.Q ? 'Q' : '',
    castlingRights.b.K ? 'k' : '',
    castlingRights.b.Q ? 'q' : '',
  ].join('') || '-';

  const epKey = enPassantTarget
    ? `${FILES[enPassantTarget.col]}${RANKS[enPassantTarget.row]}`
    : '-';

  return `${boardKey}|${turn}|${castlingKey}|${epKey}`;
}

export function createInitialGameState() {
  const board = createInitialBoard();
  const turn = 'w';
  const castlingRights = {
    w: { K: true, Q: true },
    b: { K: true, Q: true },
  };
  const enPassantTarget = null;
  const initialKey = getPositionKey(board, turn, castlingRights, enPassantTarget);

  return {
    board,
    turn,
    castlingRights,
    enPassantTarget,
    halfMoveClock: 0,
    fullMoveNumber: 1,
    positionHistory: [initialKey],
    moveHistory: [],
    capturedPieces: { w: [], b: [] },
    lastMove: null,
    status: 'playing', // 'playing' | 'check' | 'checkmate' | 'stalemate' | 'draw' | 'timeout'
    winner: null, // 'w' | 'b' | null
    drawReason: null,
    inCheck: false,
    checkedKingSquare: null,
    undoStack: [],
  };
}
