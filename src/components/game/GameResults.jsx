import { formatTime } from './gameConfig'

function renderSaveNotice(saveStatus) {
  if (!saveStatus || saveStatus.state === 'idle') return null

  if (saveStatus.state === 'saving') {
    return (
      <p className="results-save-status results-save-neutral" role="status">
        Saving session results...
      </p>
    )
  }

  if (saveStatus.state === 'saved') {
    return (
      <p className="results-save-status results-save-success" role="status">
        Session saved to your profile and synced to the cloud.
      </p>
    )
  }

  if (saveStatus.state === 'offline') {
    return (
      <p className="results-save-status results-save-info" role="status">
        Session saved locally on this device. It will sync automatically when online.
      </p>
    )
  }

  if (saveStatus.state === 'guest') {
    return (
      <p className="results-save-status results-save-info" role="status">
        Guest session completed. Create a player nickname on the dashboard to save future runs.
      </p>
    )
  }

  return (
    <p className="results-save-status results-save-warning" role="alert">
      Results could not be saved ({saveStatus.message || 'storage error'}), but your summary is shown below.
    </p>
  )
}

function GameResults({
  subject,
  modeTitle,
  session,
  report,
  durationSeconds,
  saveStatus,
  onRetry,
  onExit
}) {
  const accuracyText =
    report.accuracy === null ? 'No attempts' : `${report.accuracy}%`

  return (
    <section className="results-card" aria-labelledby="results-heading">
      <div className="results-header">
        <div className="game-hud-badges">
          <span className="hud-pill hud-pill-topic">{subject}</span>
          <span className="hud-pill hud-pill-mode">{modeTitle}</span>
        </div>
        <h1 id="results-heading">Sprint Complete</h1>
        <p>
          {report.attemptedCount > 0
            ? `You submitted ${report.attemptedCount} of ${report.presentedCount} challenges and answered ${report.correctCount} correctly.`
            : `No answers were submitted across ${report.presentedCount} presented challenges.`}
        </p>
      </div>

      {renderSaveNotice(saveStatus)}

      <div className="results-grid">
        <article className="result-stat result-stat-highlight">
          <span>XP earned</span>
          <strong>+{report.totalXP.toLocaleString()}</strong>
          <small>Total score: {session.score.toLocaleString()}</small>
        </article>

        <article className="result-stat">
          <span>Accuracy</span>
          <strong>{accuracyText}</strong>
          <small>
            {report.attemptedCount > 0
              ? `${report.correctCount} correct of ${report.attemptedCount} attempted`
              : 'Timeouts and skips excluded'}
          </small>
        </article>

        <article className="result-stat">
          <span>Best streak</span>
          <strong>{report.maxStreak}</strong>
          <small>Max consecutive correct answers</small>
        </article>

        <article className="result-stat">
          <span>Time taken</span>
          <strong>{formatTime(durationSeconds)}</strong>
          <small>{durationSeconds} seconds total</small>
        </article>
      </div>

      <dl className="results-breakdown">
        <div>
          <dt>Presented</dt>
          <dd>{report.presentedCount}</dd>
        </div>
        <div>
          <dt>Attempted</dt>
          <dd>{report.attemptedCount}</dd>
        </div>
        <div>
          <dt>Correct</dt>
          <dd>{report.correctCount}</dd>
        </div>
        <div>
          <dt>Incorrect</dt>
          <dd>{report.incorrectCount}</dd>
        </div>
        <div>
          <dt>Timed out</dt>
          <dd>{report.timedOutCount}</dd>
        </div>
        <div>
          <dt>Skipped</dt>
          <dd>{report.skippedCount}</dd>
        </div>
        <div>
          <dt>Unanswered</dt>
          <dd>{report.unansweredCount}</dd>
        </div>
        <div>
          <dt>Total score</dt>
          <dd>{session.score.toLocaleString()} pts</dd>
        </div>
      </dl>

      {report.badges.length > 0 && (
        <div className="results-badges">
          <h2>Badges earned</h2>
          <ul>
            {report.badges.map(badge => (
              <li key={badge.id}>{badge.label}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="results-actions">
        <button
          type="button"
          className="game-primary-button"
          onClick={onRetry}
        >
          Play again
        </button>
        <button
          type="button"
          className="game-secondary-button"
          onClick={onExit}
        >
          Back to dashboard
        </button>
      </div>
    </section>
  )
}

export default GameResults
