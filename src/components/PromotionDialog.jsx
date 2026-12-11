import React from 'react';
import ChessPiece from './ChessPiece.jsx';

const PROMOTION_OPTIONS = [
  { type: 'q', label: 'Queen' },
  { type: 'r', label: 'Rook' },
  { type: 'b', label: 'Bishop' },
  { type: 'n', label: 'Knight' },
];

export default function PromotionDialog({ color, onSelect, onCancel }) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promotion-title"
    >
      <div className="modal-card">
        <h2 id="promotion-title" className="modal-title">
          Choose Promotion Piece
        </h2>
        <p className="modal-subtitle">
          Select a piece to promote your {color === 'w' ? 'White' : 'Black'} pawn:
        </p>

        <div className="promotion-grid">
          {PROMOTION_OPTIONS.map((opt) => (
            <button
              key={opt.type}
              type="button"
              className="promotion-btn"
              onClick={() => onSelect(opt.type)}
            >
              <span className="promotion-piece-icon">
                <ChessPiece piece={{ type: opt.type, color }} size="44px" />
              </span>
              <span>{opt.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-secondary modal-cancel"
          onClick={onCancel}
        >
          Cancel Move
        </button>
      </div>
    </div>
  );
}
