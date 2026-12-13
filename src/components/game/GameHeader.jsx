import { formatTime } from './gameConfig'

function GameHeader({
  subject,
  modeTitle,
  modeBadge,
  currentNumber,
  totalQuestions,
  timeLeft,
  timeLimit,
  score,
  streak,
  isPaused,
  showExitConfirm,
  onRequestExit,
  onCancelExit,
  onConfirmExit
}) {
  const isLowTime = timeLeft <= 5 && timeLeft > 0 && !isPaused

  return (
    <header className="game-hud">
      <div className="game-hud-top">
        <div className="game-hud-identity">
          <div className="game-hud-badges">
            <span className="hud-pill hud-pill-topic">{subject}</span>
            <span className="hud-pill hud-pill-mode">{modeTitle}</span>
            <span className="hud-pill hud-pill-sub">{modeBadge}</span>
          </div>
          <p className="game-hud-counter">
            Question <strong>{Math.min(currentNumber, totalQuestions)}</strong> of{' '}
            <strong>{totalQuestions}</strong>
          </p>
        </div>

        <button
          type="button"
          className="hud-exit-button"
          onClick={onRequestExit}
        >
          Exit to dashboard
        </button>
      </div>

      <div className="game-hud-metrics" aria-label="Game status metrics">
        <div
          className={`hud-metric ${isLowTime ? 'hud-metric-warning' : ''}`}
          aria-live={isLowTime ? 'polite' : 'off'}
        >
          <span>Time left</span>
          <strong>
            {formatTime(timeLeft)}
            <small> / {timeLimit}s</small>
          </strong>
        </div>

        <div className="hud-metric">
          <span>Score &amp; XP</span>
          <strong>{score.toLocaleString()} XP</strong>
        </div>

        <div className="hud-metric">
          <span>Streak</span>
          <strong>
            {streak} {streak === 1 ? 'correct' : 'in a row'}
          </strong>
        </div>
      </div>

      {showExitConfirm && (
        <div
          className="exit-confirm-banner"
          role="alertdialog"
          aria-labelledby="exit-confirm-title"
          aria-describedby="exit-confirm-desc"
        >
          <div>
            <strong id="exit-confirm-title">Leave this sprint?</strong>
            <p id="exit-confirm-desc">
              Your current session progress and unsaved XP will be lost.
            </p>
          </div>
          <div className="exit-confirm-actions">
            <button
              type="button"
              className="game-secondary-button"
              onClick={onCancelExit}
            >
              Resume sprint
            </button>
            <button
              type="button"
              className="game-danger-button"
              onClick={onConfirmExit}
            >
              Leave session
            </button>
          </div>
        </div>
      )}
    </header>
  )
}

export default GameHeader
