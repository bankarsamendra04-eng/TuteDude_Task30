import React from 'react';
import ChessPiece from './ChessPiece.jsx';
import { PIECE_VALUES } from '../utils/chessLogic.js';

function sumMaterial(pieces) {
  return pieces.reduce((total, piece) => total + (PIECE_VALUES[piece.type] || 0), 0);
}

export default function CapturedPieces({ capturedPieces }) {
  const whiteMaterial = sumMaterial(capturedPieces.w);
  const blackMaterial = sumMaterial(capturedPieces.b);
  const whiteDiff = whiteMaterial - blackMaterial;
  const blackDiff = blackMaterial - whiteMaterial;

  return (
    <section className="panel-card captured-panel" aria-label="Captured Pieces">
      <h2 className="panel-title">Captured Pieces</h2>

      <div className="captured-row">
        <span className="captured-label">By White</span>
        <div className="captured-list">
          {capturedPieces.w.length === 0 ? (
            <span className="captured-empty">None</span>
          ) : (
            capturedPieces.w.map((piece, idx) => (
              <span key={`w-${idx}-${piece.type}`} className="captured-icon">
                <ChessPiece piece={piece} size="22px" />
              </span>
            ))
          )}
          {whiteDiff > 0 && <span className="material-diff">+{whiteDiff}</span>}
        </div>
      </div>

      <div className="captured-row">
        <span className="captured-label">By Black</span>
        <div className="captured-list">
          {capturedPieces.b.length === 0 ? (
            <span className="captured-empty">None</span>
          ) : (
            capturedPieces.b.map((piece, idx) => (
              <span key={`b-${idx}-${piece.type}`} className="captured-icon">
                <ChessPiece piece={piece} size="22px" />
              </span>
            ))
          )}
          {blackDiff > 0 && <span className="material-diff">+{blackDiff}</span>}
        </div>
      </div>
    </section>
  );
}
