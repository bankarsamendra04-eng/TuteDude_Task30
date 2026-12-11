import React from 'react';
import ChessSquare from './ChessSquare.jsx';

export default function ChessBoard({
  board,
  selectedSquare,
  legalMoves,
  lastMove,
  checkedKingSquare,
  onSquareClick,
}) {
  const legalMoveMap = new Map();
  for (const move of legalMoves) {
    legalMoveMap.set(`${move.toRow}-${move.toCol}`, move);
  }

  return (
    <div className="chessboard-frame">
      <div
        className="chessboard-grid"
        role="grid"
        aria-label="8 by 8 Chessboard"
      >
        {board.map((rowArr, rowIdx) =>
          rowArr.map((piece, colIdx) => {
            const isSelected =
              selectedSquare?.row === rowIdx && selectedSquare?.col === colIdx;
            const legalMove = legalMoveMap.get(`${rowIdx}-${colIdx}`);
            const isLegalMove = Boolean(legalMove);
            const isLegalCapture = Boolean(legalMove?.isCapture);
            const isLastMove =
              (lastMove?.fromRow === rowIdx && lastMove?.fromCol === colIdx) ||
              (lastMove?.toRow === rowIdx && lastMove?.toCol === colIdx);
            const isCheckedKing =
              checkedKingSquare?.row === rowIdx &&
              checkedKingSquare?.col === colIdx;

            return (
              <ChessSquare
                key={`${rowIdx}-${colIdx}`}
                row={rowIdx}
                col={colIdx}
                piece={piece}
                isSelected={isSelected}
                isLegalMove={isLegalMove}
                isLegalCapture={isLegalCapture}
                isLastMove={isLastMove}
                isCheckedKing={isCheckedKing}
                onClick={onSquareClick}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
