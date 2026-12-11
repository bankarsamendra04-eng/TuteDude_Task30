import {
  PIECE_VALUES,
  getPositionKey,
  oppositeColor,
} from './chessLogic.js';
import {
  applyMoveToBoard,
  findKing,
  getAllLegalMoves,
  isKingInCheck,
} from './moveValidation.js';
import { formatSAN, squareToCoord } from './notation.js';

export function hasInsufficientMaterial(board) {
  const pieces = { w: [], b: [] };

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const cell = board[row][col];
      if (cell && cell.type !== 'k') {
        pieces[cell.color].push({ type: cell.type, squareColor: (row + col) % 2 });
      }
    }
  }

  const totalNonKing = pieces.w.length + pieces.b.length;

  // King vs King
  if (totalNonKing === 0) return true;

  // King + minor piece (B or N) vs King
  if (totalNonKing === 1) {
    const onlyPiece = pieces.w[0] || pieces.b[0];
    if (onlyPiece.type === 'b' || onlyPiece.type === 'n') {
      return true;
    }
  }

  // King + Bishop vs King + Bishop on the same color square
  if (
    pieces.w.length === 1 &&
    pieces.b.length === 1 &&
    pieces.w[0].type === 'b' &&
    pieces.b[0].type === 'b' &&
    pieces.w[0].squareColor === pieces.b[0].squareColor
  ) {
    return true;
  }

  return false;
}

export function hasInsufficientMatingMaterialForSide(board, color) {
  const sidePieces = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const cell = board[row][col];
      if (cell && cell.color === color && cell.type !== 'k') {
        sidePieces.push(cell.type);
      }
    }
  }

  if (sidePieces.length === 0) return true;
  if (sidePieces.length === 1 && (sidePieces[0] === 'b' || sidePieces[0] === 'n')) {
    return true;
  }
  return false;
}

export function evaluateGameStatus(state) {
  const { board, turn, halfMoveClock, positionHistory } = state;
  const legalMoves = getAllLegalMoves(state, turn);
  const inCheck = isKingInCheck(board, turn);
  const checkedKingSquare = inCheck ? findKing(board, turn) : null;

  if (legalMoves.length === 0) {
    if (inCheck) {
      return {
        status: 'checkmate',
        winner: oppositeColor(turn),
        drawReason: null,
        inCheck: true,
        checkedKingSquare,
      };
    }
    return {
      status: 'stalemate',
      winner: null,
      drawReason: 'Stalemate',
      inCheck: false,
      checkedKingSquare: null,
    };
  }

  if (hasInsufficientMaterial(board)) {
    return {
      status: 'draw',
      winner: null,
      drawReason: 'Insufficient material',
      inCheck,
      checkedKingSquare,
    };
  }

  if (halfMoveClock >= 100) {
    return {
      status: 'draw',
      winner: null,
      drawReason: 'Fifty-move rule',
      inCheck,
      checkedKingSquare,
    };
  }

  const currentKey = positionHistory[positionHistory.length - 1];
  const occurrences = positionHistory.filter((key) => key === currentKey).length;
  if (occurrences >= 3) {
    return {
      status: 'draw',
      winner: null,
      drawReason: 'Threefold repetition',
      inCheck,
      checkedKingSquare,
    };
  }

  return {
    status: inCheck ? 'check' : 'playing',
    winner: null,
    drawReason: null,
    inCheck,
    checkedKingSquare,
  };
}

function updateCastlingRights(prevRights, movingPiece, move) {
  const nextRights = {
    w: { ...prevRights.w },
    b: { ...prevRights.b },
  };

  if (movingPiece.type === 'k') {
    nextRights[movingPiece.color].K = false;
    nextRights[movingPiece.color].Q = false;
  }

  if (movingPiece.type === 'r') {
    if (movingPiece.color === 'w') {
      if (move.fromRow === 7 && move.fromCol === 7) nextRights.w.K = false;
      if (move.fromRow === 7 && move.fromCol === 0) nextRights.w.Q = false;
    } else {
      if (move.fromRow === 0 && move.fromCol === 7) nextRights.b.K = false;
      if (move.fromRow === 0 && move.fromCol === 0) nextRights.b.Q = false;
    }
  }

  // If a rook is captured on its starting square, revoke that castling right
  if (move.toRow === 7 && move.toCol === 7) nextRights.w.K = false;
  if (move.toRow === 7 && move.toCol === 0) nextRights.w.Q = false;
  if (move.toRow === 0 && move.toCol === 7) nextRights.b.K = false;
  if (move.toRow === 0 && move.toCol === 0) nextRights.b.Q = false;

  return nextRights;
}

export function executeMove(gameState, move, promotionType = 'q') {
  if (
    gameState.status === 'checkmate' ||
    gameState.status === 'stalemate' ||
    gameState.status === 'draw' ||
    gameState.status === 'timeout'
  ) {
    return gameState;
  }

  const {
    board,
    turn,
    castlingRights,
    halfMoveClock,
    fullMoveNumber,
    positionHistory,
    moveHistory,
    capturedPieces,
    undoStack,
  } = gameState;

  const movingPiece = board[move.fromRow][move.fromCol];
  if (!movingPiece || movingPiece.color !== turn) {
    return gameState;
  }

  const allLegalMovesBefore = getAllLegalMoves(gameState, turn);
  const nextBoard = applyMoveToBoard(board, move, promotionType);
  const nextTurn = oppositeColor(turn);
  const nextCastlingRights = updateCastlingRights(castlingRights, movingPiece, move);

  let nextEnPassantTarget = null;
  if (movingPiece.type === 'p' && move.isDoublePawnPush) {
    const midRow = (move.fromRow + move.toRow) / 2;
    nextEnPassantTarget = { row: midRow, col: move.fromCol };
  }

  const nextHalfMoveClock =
    movingPiece.type === 'p' || move.isCapture ? 0 : halfMoveClock + 1;
  const nextFullMoveNumber = turn === 'b' ? fullMoveNumber + 1 : fullMoveNumber;

  const nextCapturedPieces = {
    w: [...capturedPieces.w],
    b: [...capturedPieces.b],
  };

  if (move.isCapture && move.capturedPiece) {
    nextCapturedPieces[turn].push({ ...move.capturedPiece });
    nextCapturedPieces[turn].sort(
      (a, b) => PIECE_VALUES[b.type] - PIECE_VALUES[a.type]
    );
  }

  const nextKey = getPositionKey(
    nextBoard,
    nextTurn,
    nextCastlingRights,
    nextEnPassantTarget
  );
  const nextPositionHistory = [...positionHistory, nextKey];

  const candidateState = {
    board: nextBoard,
    turn: nextTurn,
    castlingRights: nextCastlingRights,
    enPassantTarget: nextEnPassantTarget,
    halfMoveClock: nextHalfMoveClock,
    fullMoveNumber: nextFullMoveNumber,
    positionHistory: nextPositionHistory,
  };

  const evaluation = evaluateGameStatus(candidateState);

  const san = formatSAN({
    boardBefore: board,
    move,
    allLegalMovesBefore,
    promotionType: move.isPromotion ? promotionType : undefined,
    isCheckAfter: evaluation.inCheck,
    isCheckmateAfter: evaluation.status === 'checkmate',
  });

  const moveRecord = {
    moveNumber: fullMoveNumber,
    color: turn,
    san,
    from: squareToCoord(move.fromRow, move.fromCol),
    to: squareToCoord(move.toRow, move.toCol),
    piece: movingPiece.type,
    captured: move.capturedPiece ? move.capturedPiece.type : null,
    promotion: move.isPromotion ? promotionType : null,
    isCastling: move.isCastling || null,
    isEnPassant: Boolean(move.isEnPassant),
    isCheck: evaluation.inCheck,
    isCheckmate: evaluation.status === 'checkmate',
  };

  // Save snapshot for Undo (excluding undoStack itself to avoid nested growth)
  const snapshot = {
    board: gameState.board,
    turn: gameState.turn,
    castlingRights: gameState.castlingRights,
    enPassantTarget: gameState.enPassantTarget,
    halfMoveClock: gameState.halfMoveClock,
    fullMoveNumber: gameState.fullMoveNumber,
    positionHistory: gameState.positionHistory,
    moveHistory: gameState.moveHistory,
    capturedPieces: gameState.capturedPieces,
    lastMove: gameState.lastMove,
    status: gameState.status,
    winner: gameState.winner,
    drawReason: gameState.drawReason,
    inCheck: gameState.inCheck,
    checkedKingSquare: gameState.checkedKingSquare,
  };

  return {
    ...candidateState,
    moveHistory: [...moveHistory, moveRecord],
    capturedPieces: nextCapturedPieces,
    lastMove: {
      fromRow: move.fromRow,
      fromCol: move.fromCol,
      toRow: move.toRow,
      toCol: move.toCol,
    },
    status: evaluation.status,
    winner: evaluation.winner,
    drawReason: evaluation.drawReason,
    inCheck: evaluation.inCheck,
    checkedKingSquare: evaluation.checkedKingSquare,
    undoStack: [...undoStack, snapshot],
  };
}

export function undoLastMove(gameState) {
  if (!gameState.undoStack || gameState.undoStack.length === 0) {
    return gameState;
  }

  const previousSnapshot = gameState.undoStack[gameState.undoStack.length - 1];
  const nextUndoStack = gameState.undoStack.slice(0, -1);

  return {
    ...previousSnapshot,
    undoStack: nextUndoStack,
  };
}

export function evaluateTimeout(gameState, timedOutColor) {
  const potentialWinner = oppositeColor(timedOutColor);
  const insufficient = hasInsufficientMatingMaterialForSide(
    gameState.board,
    potentialWinner
  );

  if (insufficient) {
    return {
      ...gameState,
      status: 'draw',
      winner: null,
      drawReason: 'Timeout vs insufficient material',
    };
  }

  return {
    ...gameState,
    status: 'timeout',
    winner: potentialWinner,
    drawReason: null,
  };
}
