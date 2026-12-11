import React from 'react';

function formatClock(totalSeconds) {
  const safeSeconds = Math.max(0, totalSeconds);
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function PlayerClock({
  color,
  label,
  seconds,
  isActive,
  isInCheck,
  isGameOver,
}) {
  const isLowTime = seconds <= 60 && seconds > 0;
  const isTimedOut = seconds === 0;

  return (
    <div
      className={[
        'player-card',
        isActive && !isGameOver ? 'player-card-active' : '',
        isInCheck ? 'player-card-check' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="player-identity">
        <span
          className={`player-color-badge ${color === 'w' ? 'badge-white' : 'badge-black'}`}
          aria-hidden="true"
        />
        <span className="player-name">{label}</span>
        {isActive && !isGameOver && (
          <span className="turn-pill">Turn</span>
        )}
        {isInCheck && !isGameOver && (
          <span className="check-pill">Check</span>
        )}
      </div>

      <div
        className={[
          'clock-display',
          isActive && !isGameOver ? 'clock-active' : '',
          isLowTime ? 'clock-low' : '',
          isTimedOut ? 'clock-timeout' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label={`${label} clock: ${formatClock(seconds)}`}
      >
        {formatClock(seconds)}
      </div>
    </div>
  );
}
