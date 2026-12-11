import React, { useEffect, useRef } from 'react';

export default function MoveHistory({ moveHistory }) {
  const listEndRef = useRef(null);

  useEffect(() => {
    if (listEndRef.current) {
      listEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [moveHistory.length]);

  const pairs = [];
  for (let i = 0; i < moveHistory.length; i += 2) {
    pairs.push({
      moveNumber: moveHistory[i].moveNumber,
      white: moveHistory[i],
      black: moveHistory[i + 1] || null,
    });
  }

  return (
    <section className="panel-card history-panel" aria-label="Move History">
      <h2 className="panel-title">Move History</h2>

      {pairs.length === 0 ? (
        <p className="history-empty">No moves played yet. White moves first.</p>
      ) : (
        <div className="history-scroll">
          <table className="history-table">
            <thead>
              <tr>
                <th>#</th>
                <th>White</th>
                <th>Black</th>
              </tr>
            </thead>
            <tbody>
              {pairs.map((pair, idx) => {
                const isLastWhite = idx === pairs.length - 1 && !pair.black;
                const isLastBlack = idx === pairs.length - 1 && Boolean(pair.black);
                return (
                  <tr key={pair.moveNumber}>
                    <td className="move-num">{pair.moveNumber}.</td>
                    <td className={`move-san ${isLastWhite ? 'move-latest' : ''}`}>
                      {pair.white.san}
                    </td>
                    <td className={`move-san ${isLastBlack ? 'move-latest' : ''}`}>
                      {pair.black ? pair.black.san : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div ref={listEndRef} />
        </div>
      )}
    </section>
  );
}
