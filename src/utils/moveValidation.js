import { cloneBoard, isInsideBoard, oppositeColor } from './chessLogic.js';

const KNIGHT_OFFSETS = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
];

const BISHOP_DIRS = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

const ROOK_DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

const KING_OFFSETS = [...BISHOP_DIRS, ...ROOK_DIRS];

export function findKing(board, color) {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.color === color && piece.type === 'k') {
        return { row, col };
      }
    }
  }
  return null;
}

export function isSquareAttacked(board, targetRow, targetCol, attackerColor) {
  // Check pawn attacks (pawns attack diagonally forward from attacker's perspective)
  const pawnSourceDir = attackerColor === 'w' ? 1 : -1;
  const pawnRow = targetRow + pawnSourceDir;
  for (const dc of [-1, 1]) {
    const pawnCol = targetCol + dc;
    if (isInsideBoard(pawnRow, pawnCol)) {
      const piece = board[pawnRow][pawnCol];
      if (piece && piece.color === attackerColor && piece.type === 'p') {
        return true;
      }
    }
  }

  // Check knight attacks
  for (const [dr, dc] of KNIGHT_OFFSETS) {
    const r = targetRow + dr;
    const c = targetCol + dc;
    if (isInsideBoard(r, c)) {
      const piece = board[r][c];
      if (piece && piece.color === attackerColor && piece.type === 'n') {
        return true;
      }
    }
  }

  // Check king attacks
  for (const [dr, dc] of KING_OFFSETS) {
    const r = targetRow + dr;
    const c = targetCol + dc;
    if (isInsideBoard(r, c)) {
      const piece = board[r][c];
      if (piece && piece.color === attackerColor && piece.type === 'k') {
        return true;
      }
    }
  }

  // Check diagonal sliders (bishop / queen)
  for (const [dr, dc] of BISHOP_DIRS) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (isInsideBoard(r, c)) {
      const piece = board[r][c];
      if (piece) {
        if (
          piece.color === attackerColor &&
          (piece.type === 'b' || piece.type === 'q')
        ) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Check orthogonal sliders (rook / queen)
  for (const [dr, dc] of ROOK_DIRS) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (isInsideBoard(r, c)) {
      const piece = board[r][c];
      if (piece) {
        if (
          piece.color === attackerColor &&
          (piece.type === 'r' || piece.type === 'q')
        ) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function isKingInCheck(board, color) {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  return isSquareAttacked(board, kingPos.row, kingPos.col, oppositeColor(color));
}

export function applyMoveToBoard(board, move, promotionType = 'q') {
  const nextBoard = cloneBoard(board);
  const { fromRow, fromCol, toRow, toCol, isEnPassant, isCastling, isPromotion } = move;
  const movingPiece = nextBoard[fromRow][fromCol];

  nextBoard[fromRow][fromCol] = null;

  if (isEnPassant) {
    // Captured pawn sits on the same row as the moving pawn's origin
    nextBoard[fromRow][toCol] = null;
  }

  if (isCastling) {
    if (isCastling === 'K') {
      nextBoard[fromRow][5] = nextBoard[fromRow][7];
      nextBoard[fromRow][7] = null;
    } else if (isCastling === 'Q') {
      nextBoard[fromRow][3] = nextBoard[fromRow][0];
      nextBoard[fromRow][0] = null;
    }
  }

  nextBoard[toRow][toCol] = isPromotion
    ? { type: move.promotion || promotionType, color: movingPiece.color }
    : { ...movingPiece };

  return nextBoard;
}

function getPseudoLegalMoves(board, row, col, castlingRights, enPassantTarget) {
  const piece = board[row][col];
  if (!piece) return [];

  const { type, color } = piece;
  const moves = [];

  if (type === 'p') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    const promoRow = color === 'w' ? 0 : 7;

    // 1-square forward
    const oneStepRow = row + dir;
    if (isInsideBoard(oneStepRow, col) && !board[oneStepRow][col]) {
      moves.push({
        fromRow: row,
        fromCol: col,
        toRow: oneStepRow,
        toCol: col,
        isCapture: false,
        isPromotion: oneStepRow === promoRow,
      });

      // 2-square forward from starting rank
      const twoStepRow = row + 2 * dir;
      if (row === startRow && !board[twoStepRow][col]) {
        moves.push({
          fromRow: row,
          fromCol: col,
          toRow: twoStepRow,
          toCol: col,
          isCapture: false,
          isDoublePawnPush: true,
        });
      }
    }

    // Diagonal captures & en passant
    for (const dc of [-1, 1]) {
      const targetCol = col + dc;
      if (!isInsideBoard(oneStepRow, targetCol)) continue;

      const target = board[oneStepRow][targetCol];
      if (target && target.color !== color && target.type !== 'k') {
        moves.push({
          fromRow: row,
          fromCol: col,
          toRow: oneStepRow,
          toCol: targetCol,
          isCapture: true,
          capturedPiece: target,
          isPromotion: oneStepRow === promoRow,
        });
      } else if (
        enPassantTarget &&
        enPassantTarget.row === oneStepRow &&
        enPassantTarget.col === targetCol
      ) {
        const epCaptured = board[row][targetCol];
        if (epCaptured && epCaptured.color !== color && epCaptured.type === 'p') {
          moves.push({
            fromRow: row,
            fromCol: col,
            toRow: oneStepRow,
            toCol: targetCol,
            isCapture: true,
            isEnPassant: true,
            capturedPiece: epCaptured,
          });
        }
      }
    }
    return moves;
  }

  if (type === 'n') {
    for (const [dr, dc] of KNIGHT_OFFSETS) {
      const r = row + dr;
      const c = col + dc;
      if (!isInsideBoard(r, c)) continue;
      const target = board[r][c];
      if (!target) {
        moves.push({ fromRow: row, fromCol: col, toRow: r, toCol: c, isCapture: false });
      } else if (target.color !== color && target.type !== 'k') {
        moves.push({
          fromRow: row,
          fromCol: col,
          toRow: r,
          toCol: c,
          isCapture: true,
          capturedPiece: target,
        });
      }
    }
    return moves;
  }

  if (type === 'b' || type === 'r' || type === 'q') {
    const dirs =
      type === 'b'
        ? BISHOP_DIRS
        : type === 'r'
          ? ROOK_DIRS
          : [...BISHOP_DIRS, ...ROOK_DIRS];

    for (const [dr, dc] of dirs) {
      let r = row + dr;
      let c = col + dc;
      while (isInsideBoard(r, c)) {
        const target = board[r][c];
        if (!target) {
          moves.push({ fromRow: row, fromCol: col, toRow: r, toCol: c, isCapture: false });
        } else {
          if (target.color !== color && target.type !== 'k') {
            moves.push({
              fromRow: row,
              fromCol: col,
              toRow: r,
              toCol: c,
              isCapture: true,
              capturedPiece: target,
            });
          }
          break;
        }
        r += dr;
        c += dc;
      }
    }
    return moves;
  }

  if (type === 'k') {
    for (const [dr, dc] of KING_OFFSETS) {
      const r = row + dr;
      const c = col + dc;
      if (!isInsideBoard(r, c)) continue;
      const target = board[r][c];
      if (!target) {
        moves.push({ fromRow: row, fromCol: col, toRow: r, toCol: c, isCapture: false });
      } else if (target.color !== color && target.type !== 'k') {
        moves.push({
          fromRow: row,
          fromCol: col,
          toRow: r,
          toCol: c,
          isCapture: true,
          capturedPiece: target,
        });
      }
    }

    // Castling
    const homeRow = color === 'w' ? 7 : 0;
    const enemy = oppositeColor(color);
    if (row === homeRow && col === 4 && !isSquareAttacked(board, homeRow, 4, enemy)) {
      const rights = castlingRights?.[color];

      // Kingside castling (e1->g1 or e8->g8)
      if (
        rights?.K &&
        board[homeRow][7]?.type === 'r' &&
        board[homeRow][7]?.color === color &&
        !board[homeRow][5] &&
        !board[homeRow][6] &&
        !isSquareAttacked(board, homeRow, 5, enemy)
      ) {
        moves.push({
          fromRow: homeRow,
          fromCol: 4,
          toRow: homeRow,
          toCol: 6,
          isCapture: false,
          isCastling: 'K',
        });
      }

      // Queenside castling (e1->c1 or e8->c8)
      if (
        rights?.Q &&
        board[homeRow][0]?.type === 'r' &&
        board[homeRow][0]?.color === color &&
        !board[homeRow][1] &&
        !board[homeRow][2] &&
        !board[homeRow][3] &&
        !isSquareAttacked(board, homeRow, 3, enemy)
      ) {
        moves.push({
          fromRow: homeRow,
          fromCol: 4,
          toRow: homeRow,
          toCol: 2,
          isCapture: false,
          isCastling: 'Q',
        });
      }
    }
    return moves;
  }

  return moves;
}

export function getLegalMovesForSquare(gameState, row, col) {
  const { board, castlingRights, enPassantTarget } = gameState;
  const piece = board[row][col];
  if (!piece) return [];

  const pseudoMoves = getPseudoLegalMoves(
    board,
    row,
    col,
    castlingRights,
    enPassantTarget
  );

  return pseudoMoves.filter((move) => {
    const nextBoard = applyMoveToBoard(board, move);
    return !isKingInCheck(nextBoard, piece.color);
  });
}

export function getAllLegalMoves(gameState, color) {
  const allMoves = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = gameState.board[row][col];
      if (piece && piece.color === color) {
        const pieceMoves = getLegalMovesForSquare(gameState, row, col);
        allMoves.push(...pieceMoves);
      }
    }
  }
  return allMoves;
}
