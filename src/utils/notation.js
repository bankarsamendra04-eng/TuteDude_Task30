import { FILES, RANKS } from './chessLogic.js';

export function squareToCoord(row, col) {
  return `${FILES[col]}${RANKS[row]}`;
}

export function formatSAN({
  boardBefore,
  move,
  allLegalMovesBefore,
  promotionType,
  isCheckAfter,
  isCheckmateAfter,
}) {
  const { fromRow, fromCol, toRow, toCol, isCapture, isCastling, isPromotion } = move;
  const piece = boardBefore[fromRow][fromCol];
  const suffix = isCheckmateAfter ? '#' : isCheckAfter ? '+' : '';

  if (isCastling === 'K') {
    return `O-O${suffix}`;
  }
  if (isCastling === 'Q') {
    return `O-O-O${suffix}`;
  }

  const dest = squareToCoord(toRow, toCol);

  if (piece.type === 'p') {
    let san = isCapture ? `${FILES[fromCol]}x${dest}` : dest;
    if (isPromotion) {
      san += `=${(promotionType || 'q').toUpperCase()}`;
    }
    return `${san}${suffix}`;
  }

  const pieceLetter = piece.type.toUpperCase();

  // Check if any other piece of the same type can also legally move to (toRow, toCol)
  const ambiguousPeers = (allLegalMovesBefore || []).filter((other) => {
    if (other.fromRow === fromRow && other.fromCol === fromCol) return false;
    if (other.toRow !== toRow || other.toCol !== toCol) return false;
    const otherPiece = boardBefore[other.fromRow][other.fromCol];
    return otherPiece && otherPiece.type === piece.type && otherPiece.color === piece.color;
  });

  let disambiguation = '';
  if (ambiguousPeers.length > 0) {
    const sameFile = ambiguousPeers.some((p) => p.fromCol === fromCol);
    const sameRank = ambiguousPeers.some((p) => p.fromRow === fromRow);
    if (!sameFile) {
      disambiguation = FILES[fromCol];
    } else if (!sameRank) {
      disambiguation = RANKS[fromRow];
    } else {
      disambiguation = `${FILES[fromCol]}${RANKS[fromRow]}`;
    }
  }

  const captureStr = isCapture ? 'x' : '';
  return `${pieceLetter}${disambiguation}${captureStr}${dest}${suffix}`;
}
