import React from 'react';
import ChessPiece from './ChessPiece.jsx';
import { FILES, RANKS, getPieceLabel } from '../utils/chessLogic.js';

export default function ChessSquare({
  row,
  col,
  piece,
  isSelected,
  isLegalMove,
  isLegalCapture,
  isLastMove,
  isCheckedKing,
  onClick,
}) {
  const isLight = (row + col) % 2 === 0;
  const coord = `${FILES[col]}${RANKS[row]}`;

  const classNames = [
    'chess-square',
    isLight ? 'square-light' : 'square-dark',
    isSelected ? 'square-selected' : '',
    isLastMove ? 'square-last-move' : '',
    isCheckedKing ? 'square-in-check' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const labelParts = [coord];
  if (piece) labelParts.push(getPieceLabel(piece));
  else labelParts.push('empty');
  if (isSelected) labelParts.push('selected');
  if (isLegalCapture) labelParts.push('legal capture');
  else if (isLegalMove) labelParts.push('legal move');
  if (isCheckedKing) labelParts.push('in check');

  return (
    <button
      type="button"
      className={classNames}
      onClick={() => onClick(row, col)}
      aria-label={labelParts.join(', ')}
      data-coord={coord}
    >
      {col === 0 && (
        <span className="coord-label coord-rank" aria-hidden="true">
          {RANKS[row]}
        </span>
      )}
      {row === 7 && (
        <span className="coord-label coord-file" aria-hidden="true">
          {FILES[col]}
        </span>
      )}

      {piece && (
        <span className="piece-wrapper">
          <ChessPiece piece={piece} />
        </span>
      )}

      {isLegalMove && !isLegalCapture && (
        <span className="legal-move-dot" aria-hidden="true" />
      )}
      {isLegalCapture && (
        <span className="legal-capture-ring" aria-hidden="true" />
      )}
    </button>
  );
}
