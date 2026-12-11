import React, { useEffect, useMemo, useState } from 'react';
import ChessBoard from './components/ChessBoard.jsx';
import PlayerClock from './components/PlayerClock.jsx';
import CapturedPieces from './components/CapturedPieces.jsx';
import MoveHistory from './components/MoveHistory.jsx';
import GameControls from './components/GameControls.jsx';
import PromotionDialog from './components/PromotionDialog.jsx';
import {
  INITIAL_TIME_SECONDS,
  createInitialGameState,
} from './utils/chessLogic.js';
import { getLegalMovesForSquare } from './utils/moveValidation.js';
import {
  evaluateTimeout,
  executeMove,
  undoLastMove,
} from './utils/gameStatus.js';
import './App.css';

const GAME_OVER_STATUSES = new Set(['checkmate', 'stalemate', 'draw', 'timeout']);

function getStatusBanner(gameState) {
  const turnLabel = gameState.turn === 'w' ? 'White' : 'Black';
  const winnerLabel = gameState.winner === 'w' ? 'White' : 'Black';

  if (gameState.status === 'checkmate') {
    return {
      tone: 'gameover',
      text: `Checkmate! ${winnerLabel} wins.`,
    };
  }
  if (gameState.status === 'timeout') {
    return {
      tone: 'gameover',
      text: `Time expired! ${winnerLabel} wins on time.`,
    };
  }
  if (gameState.status === 'stalemate') {
    return {
      tone: 'draw',
      text: 'Draw by stalemate.',
    };
  }
  if (gameState.status === 'draw') {
    return {
      tone: 'draw',
      text: `Draw (${gameState.drawReason}).`,
    };
  }
  if (gameState.status === 'check') {
    return {
      tone: 'check',
      text: `${turnLabel} is in check!`,
    };
  }
  return {
    tone: 'normal',
    text: `${turnLabel} to move`,
  };
}

export default function App() {
  const [gameState, setGameState] = useState(() => createInitialGameState());
  const [timers, setTimers] = useState({
    w: INITIAL_TIME_SECONDS,
    b: INITIAL_TIME_SECONDS,
  });
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [showRestartConfirm, setShowRestartConfirm] = useState(false);

  const effectiveGameState = useMemo(() => {
    if (GAME_OVER_STATUSES.has(gameState.status)) return gameState;
    if (timers.w === 0) return evaluateTimeout(gameState, 'w');
    if (timers.b === 0) return evaluateTimeout(gameState, 'b');
    return gameState;
  }, [gameState, timers.w, timers.b]);

  const isGameOver = GAME_OVER_STATUSES.has(effectiveGameState.status);

  const legalMoves = useMemo(() => {
    if (!selectedSquare || isGameOver) return [];
    return getLegalMovesForSquare(
      effectiveGameState,
      selectedSquare.row,
      selectedSquare.col
    );
  }, [effectiveGameState, selectedSquare, isGameOver]);

  // Countdown clock: only the active player's timer ticks
  useEffect(() => {
    if (isGameOver) return undefined;

    const activeColor = effectiveGameState.turn;
    const intervalId = setInterval(() => {
      setTimers((prev) => {
        if (prev[activeColor] <= 0) return prev;
        return {
          ...prev,
          [activeColor]: prev[activeColor] - 1,
        };
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [effectiveGameState.turn, isGameOver]);

  function commitMove(move, promotionType = 'q') {
    setGameState((prev) => executeMove(prev, move, promotionType));
    setSelectedSquare(null);
    setPendingPromotion(null);
    setFeedback(null);
  }

  function handleSquareClick(row, col) {
    if (isGameOver || pendingPromotion) return;

    const clickedPiece = gameState.board[row][col];

    if (selectedSquare) {
      if (selectedSquare.row === row && selectedSquare.col === col) {
        setSelectedSquare(null);
        setFeedback(null);
        return;
      }

      const targetMove = legalMoves.find(
        (m) => m.toRow === row && m.toCol === col
      );

      if (targetMove) {
        if (targetMove.isPromotion) {
          setPendingPromotion({
            move: targetMove,
            color: gameState.turn,
          });
          setFeedback(null);
        } else {
          commitMove(targetMove);
        }
        return;
      }

      if (clickedPiece && clickedPiece.color === gameState.turn) {
        setSelectedSquare({ row, col });
        setFeedback(null);
        return;
      }

      setFeedback({
        type: 'error',
        text: 'Illegal move. Select one of the highlighted legal squares.',
      });
      return;
    }

    if (clickedPiece) {
      if (clickedPiece.color === gameState.turn) {
        setSelectedSquare({ row, col });
        setFeedback(null);
      } else {
        const activeLabel = gameState.turn === 'w' ? 'White' : 'Black';
        setFeedback({
          type: 'error',
          text: `It is ${activeLabel}'s turn.`,
        });
      }
    } else {
      setFeedback(null);
    }
  }

  function handleUndo() {
    if (pendingPromotion || gameState.undoStack.length === 0) return;
    // Note: Undo restores board/turn/history/status without granting extra clock time
    setGameState((prev) => undoLastMove(prev));
    setSelectedSquare(null);
    setFeedback({
      type: 'info',
      text: 'Last move undone.',
    });
  }

  function resetGame() {
    setGameState(createInitialGameState());
    setTimers({
      w: INITIAL_TIME_SECONDS,
      b: INITIAL_TIME_SECONDS,
    });
    setSelectedSquare(null);
    setPendingPromotion(null);
    setFeedback(null);
    setShowRestartConfirm(false);
  }

  function handleNewGameRequest() {
    if (gameState.moveHistory.length > 0 && !isGameOver) {
      setShowRestartConfirm(true);
    } else {
      resetGame();
    }
  }

  const statusBanner = getStatusBanner(effectiveGameState);

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Chess</h1>
        <div
          className={`status-banner status-${statusBanner.tone}`}
          role="status"
          aria-live="polite"
        >
          {statusBanner.text}
        </div>
      </header>

      {feedback && (
        <div
          className={`feedback-toast feedback-${feedback.type}`}
          role="alert"
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            className="feedback-close"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <main className="game-layout">
        <section className="board-column" aria-label="Chessboard Area">
          <PlayerClock
            color="b"
            label="Black"
            seconds={timers.b}
            isActive={effectiveGameState.turn === 'b'}
            isInCheck={effectiveGameState.inCheck && effectiveGameState.turn === 'b'}
            isGameOver={isGameOver}
          />

          <ChessBoard
            board={effectiveGameState.board}
            selectedSquare={selectedSquare}
            legalMoves={legalMoves}
            lastMove={effectiveGameState.lastMove}
            checkedKingSquare={effectiveGameState.checkedKingSquare}
            onSquareClick={handleSquareClick}
          />

          <PlayerClock
            color="w"
            label="White"
            seconds={timers.w}
            isActive={effectiveGameState.turn === 'w'}
            isInCheck={effectiveGameState.inCheck && effectiveGameState.turn === 'w'}
            isGameOver={isGameOver}
          />
        </section>

        <aside className="side-column" aria-label="Game Information and Controls">
          <GameControls
            canUndo={
              effectiveGameState.undoStack.length > 0 &&
              !pendingPromotion &&
              effectiveGameState.status !== 'timeout'
            }
            onUndo={handleUndo}
            onNewGame={handleNewGameRequest}
          />

          <CapturedPieces capturedPieces={effectiveGameState.capturedPieces} />

          <MoveHistory moveHistory={effectiveGameState.moveHistory} />
        </aside>
      </main>

      {pendingPromotion && (
        <PromotionDialog
          color={pendingPromotion.color}
          onSelect={(pieceType) => commitMove(pendingPromotion.move, pieceType)}
          onCancel={() => {
            setPendingPromotion(null);
            setSelectedSquare(null);
          }}
        />
      )}

      {showRestartConfirm && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="restart-title"
        >
          <div className="modal-card">
            <h2 id="restart-title" className="modal-title">
              Start New Game?
            </h2>
            <p className="modal-subtitle">
              The current game is still in progress. Starting a new game will reset
              the board, move history, and both clocks.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowRestartConfirm(false)}
              >
                Continue Game
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={resetGame}
              >
                Restart Game
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
