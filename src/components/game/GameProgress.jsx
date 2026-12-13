function GameProgress({ currentNumber, totalQuestions, answeredCount }) {
  const safeTotal = Math.max(1, totalQuestions)
  const clampedAnswered = Math.min(safeTotal, Math.max(0, answeredCount))
  const progressPercent = Math.round((clampedAnswered / safeTotal) * 100)

  return (
    <div className="game-progress">
      <div className="game-progress-meta">
        <span>
          Challenge {Math.min(currentNumber, safeTotal)} of {safeTotal}
        </span>
        <span>{progressPercent}% completed</span>
      </div>
      <div
        className="game-progress-track"
        role="progressbar"
        aria-label="Session progress"
        aria-valuemin={0}
        aria-valuemax={safeTotal}
        aria-valuenow={clampedAnswered}
      >
        <span style={{ width: `${progressPercent}%` }} />
      </div>
    </div>
  )
}

export default GameProgress
