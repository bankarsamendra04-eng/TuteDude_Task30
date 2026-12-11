import React from 'react';

export default function GameControls({
  canUndo,
  onUndo,
  onNewGame,
}) {
  return (
    <div className="controls-row">
      <button
        type="button"
        className="btn btn-secondary"
        onClick={onUndo}
        disabled={!canUndo}
      >
        Undo Move
      </button>
      <button
        type="button"
        className="btn btn-primary"
        onClick={onNewGame}
      >
        New Game
      </button>
    </div>
  );
}
