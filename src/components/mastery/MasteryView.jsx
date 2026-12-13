import { useMemo } from 'react'
import { computeMasteryAnalytics } from '../../utils/masteryMetrics'
import { formatTime } from '../game/gameConfig'
import './MasteryView.css'

function formatSessionDate(value) {
  if (!value) return 'Date unavailable'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date)
}

function getShortSubject(subject) {
  switch (subject) {
    case 'Python':
      return 'Py'
    case 'Data Science':
      return 'DS'
    case 'Web Development':
      return 'Web'
    case 'SQL & Logic':
      return 'SQL'
    default:
      return 'Run'
  }
}

function formatOutcomeExtras(entry) {
  const parts = []
  if (entry.timedOutCount > 0) parts.push(`${entry.timedOutCount} timed out`)
  if (entry.skippedCount > 0) parts.push(`${entry.skippedCount} skipped`)
  if (entry.unansweredCount > 0) parts.push(`${entry.unansweredCount} unanswered`)
  return parts.join(' · ')
}

function MasteryView({
  player,
  playerLoading = false,
  history = [],
  historyLoading = false,
  historyError = '',
  earnedBadgeIds = [],
  sessionOutcomes = {},
  onNavigate,
  onStartGame,
  statusMessage = ''
}) {
  const analytics = useMemo(
    () => computeMasteryAnalytics(history, earnedBadgeIds, sessionOutcomes),
    [history, earnedBadgeIds, sessionOutcomes]
  )

  const { overall, topicPerformance, weakAreas, progress, badges } = analytics
  const chartSessions = progress.timeline.slice(-10)
  const earnedCount = badges.filter(b => b.earned).length
  const overallNonAttemptSummary = formatOutcomeExtras({
    timedOutCount: overall.totalTimedOut,
    skippedCount: overall.totalSkipped,
    unansweredCount: overall.totalUnanswered
  })

  return (
    <div className="mastery-shell">
      <header className="dashboard-header">
        <button
          className="brand"
          type="button"
          onClick={() => onNavigate?.('home')}
          aria-label="Go to SkillSprint home"
        >
          <span className="brand-mark" aria-hidden="true">
            S
          </span>
          <span>SkillSprint</span>
        </button>

        <nav className="primary-nav" aria-label="Primary navigation">
          <button
            className="nav-link"
            type="button"
            onClick={() => onNavigate?.('home')}
          >
            Home
          </button>
          <button
            className="nav-link active"
            type="button"
            onClick={() => onNavigate?.('mastery')}
            aria-current="page"
          >
            Mastery
          </button>
          <button
            className="nav-link"
            type="button"
            onClick={() => onNavigate?.('leaderboard')}
          >
            Leaderboard
          </button>
        </nav>

        <div className="header-profile">
          <span className="profile-avatar" aria-hidden="true">
            {player?.display_name?.charAt(0).toUpperCase() || 'S'}
          </span>
          <span className="header-profile-copy">
            <span className="header-profile-label">Player</span>
            <strong>{player?.display_name || 'Guest'}</strong>
          </span>
        </div>
      </header>

      <main className="mastery-main">
        {statusMessage && (
          <div className="dashboard-notice" role="status">
            {statusMessage}
          </div>
        )}

        <section className="mastery-hero" aria-labelledby="mastery-heading">
          <div className="mastery-hero-copy">
            <span className="eyebrow">Mastery analytics</span>
            <h1 id="mastery-heading">
              {player ? `${player.display_name}'s Mastery` : 'Mastery Dashboard'}
            </h1>
            <p>
              Track accuracy across all four subjects, pinpoint weaker topics, and
              monitor XP progression from your saved game sessions.
            </p>
          </div>

          <div className="mastery-level-card">
            {playerLoading || historyLoading ? (
              <p className="mastery-status-text" role="status">
                Loading your mastery progress...
              </p>
            ) : !player ? (
              <div className="mastery-guest-box">
                <strong>Guest mode</strong>
                <p>
                  Create a nickname on Home to save sprints and build your mastery
                  record.
                </p>
                <button
                  type="button"
                  className="mastery-primary-button"
                  onClick={() => onNavigate?.('home')}
                >
                  Go to Home
                </button>
              </div>
            ) : (
              <>
                <div className="mastery-level-top">
                  <div>
                    <span>Current rank</span>
                    <h2>Level {overall.level}</h2>
                  </div>
                  <span className="mastery-xp-pill">
                    {overall.totalXP.toLocaleString()} XP
                  </span>
                </div>
                <div className="mastery-level-bar-wrap">
                  <div className="mastery-level-bar-meta">
                    <span>Progress to Level {overall.level + 1}</span>
                    <strong>{overall.levelProgress} / 1000 XP</strong>
                  </div>
                  <div
                    className="mastery-progress-track"
                    role="progressbar"
                    aria-label={`Progress to level ${overall.level + 1}`}
                    aria-valuemin={0}
                    aria-valuemax={1000}
                    aria-valuenow={overall.levelProgress}
                  >
                    <span style={{ width: `${overall.levelProgress / 10}%` }} />
                  </div>
                  <small>{overall.xpToNextLevel} XP needed for next level</small>
                </div>
              </>
            )}
          </div>
        </section>

        {historyError && (
          <div className="mastery-error-banner" role="alert">
            Could not load full session history: {historyError}
          </div>
        )}

        <section className="mastery-section" aria-labelledby="overall-heading">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Overall performance</span>
              <h2 id="overall-heading">Summary metrics</h2>
            </div>
            <p>
              Accuracy counts submitted answers only; timeouts and skips are tracked
              separately.
            </p>
          </div>

          <div className="mastery-kpi-grid">
            <article className="mastery-kpi-card">
              <span>Games completed</span>
              <strong>{historyLoading ? '...' : overall.totalGames}</strong>
              <small>{overall.totalPresented} questions presented</small>
            </article>

            <article className="mastery-kpi-card">
              <span>Questions attempted</span>
              <strong>
                {historyLoading ? '...' : overall.totalQuestionsAttempted}
              </strong>
              <small>
                {overall.totalCorrect} correct · {overall.totalIncorrect} incorrect
                {overallNonAttemptSummary ? ` · ${overallNonAttemptSummary}` : ''}
              </small>
            </article>

            <article className="mastery-kpi-card">
              <span>Overall accuracy</span>
              <strong>
                {historyLoading
                  ? '...'
                  : overall.overallAccuracy === null
                    ? 'No attempts'
                    : `${overall.overallAccuracy}%`}
              </strong>
              <small>
                {overall.overallAccuracy === null
                  ? 'Submit an answer to measure accuracy'
                  : `${overall.totalCorrect} of ${overall.totalQuestionsAttempted} attempted`}
              </small>
            </article>

            <article className="mastery-kpi-card">
              <span>Total XP &amp; level</span>
              <strong>
                {historyLoading ? '...' : `${overall.totalXP.toLocaleString()} XP`}
              </strong>
              <small>Level {overall.level}</small>
            </article>
          </div>

          {overall.hasLegacySessions && (
            <p className="legacy-note">
              Older sessions saved without timeout or skip metadata treat all
              presented questions as attempted.
            </p>
          )}
        </section>

        <section className="mastery-section" aria-labelledby="topics-heading">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Subject breakdown</span>
              <h2 id="topics-heading">Topic-wise performance</h2>
            </div>
            <p>Unplayed or unattempted tracks never count as incorrect.</p>
          </div>

          <div className="topic-mastery-grid">
            {topicPerformance.map(item => {
              const extras = formatOutcomeExtras(item)
              const badgeLabel =
                item.accuracy !== null
                  ? `${item.accuracy}%`
                  : item.hasData
                    ? 'No attempts'
                    : 'Not attempted'

              return (
                <article className="topic-mastery-card" key={item.topic}>
                  <div className="topic-mastery-top">
                    <div>
                      <h3>{item.topic}</h3>
                      <span>
                        {item.gamesPlayed}{' '}
                        {item.gamesPlayed === 1 ? 'game played' : 'games played'}
                        {extras ? ` · ${extras}` : ''}
                      </span>
                    </div>
                    <span
                      className={`topic-accuracy-badge ${
                        item.accuracy === null
                          ? 'badge-neutral'
                          : item.accuracy >= 80
                            ? 'badge-strong'
                            : 'badge-focus'
                      }`}
                    >
                      {badgeLabel}
                    </span>
                  </div>

                  <div
                    className="mastery-progress-track"
                    role="progressbar"
                    aria-label={`${item.topic} accuracy`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={item.accuracy ?? 0}
                  >
                    <span style={{ width: `${item.accuracy ?? 0}%` }} />
                  </div>

                  <dl className="topic-mastery-stats">
                    <div>
                      <dt>Attempted</dt>
                      <dd>
                        {item.questionsAttempted}/{item.questionsPresented}
                      </dd>
                    </div>
                    <div>
                      <dt>Correct</dt>
                      <dd>{item.correctAnswers}</dd>
                    </div>
                    <div>
                      <dt>XP earned</dt>
                      <dd>+{item.xpEarned.toLocaleString()}</dd>
                    </div>
                  </dl>
                </article>
              )
            })}
          </div>
        </section>

        <section className="mastery-section" aria-labelledby="weak-areas-heading">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Targeted practice</span>
              <h2 id="weak-areas-heading">Weak areas &amp; recommendations</h2>
            </div>
            <p>Based strictly on attempted topics below 80% accuracy.</p>
          </div>

          {overall.totalGames === 0 || weakAreas.attemptedCount === 0 ? (
            <div className="mastery-empty-card">
              <h3>No attempted answer data yet</h3>
              <p>
                Submit answers in a sprint to identify weak subjects and receive
                practice recommendations.
              </p>
              <button
                type="button"
                className="mastery-primary-button"
                onClick={() => onNavigate?.('home')}
              >
                Start a sprint
              </button>
            </div>
          ) : weakAreas.weakTopics.length > 0 ? (
            <div className="weak-list">
              {weakAreas.weakTopics.map(weak => (
                <article className="weak-card" key={weak.topic}>
                  <div className="weak-card-info">
                    <div className="weak-card-heading">
                      <h3>{weak.topic}</h3>
                      <span className="topic-accuracy-badge badge-focus">
                        {weak.accuracy}% accuracy
                      </span>
                    </div>
                    <p>{weak.recommendation}</p>
                    <small>
                      {weak.correctAnswers} of {weak.questionsAttempted} attempted
                      answers correct across {weak.gamesPlayed}{' '}
                      {weak.gamesPlayed === 1 ? 'session' : 'sessions'}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="mastery-primary-button"
                    onClick={() =>
                      onStartGame?.({
                        subject: weak.topic,
                        mode: weak.recommendedMode
                      })
                    }
                  >
                    Practise {weak.topic}
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="mastery-empty-card">
              <h3>Strong performance across attempted tracks</h3>
              <p>
                Every subject you have attempted so far is at or above 80% accuracy
                {weakAreas.lowestAttempted
                  ? ` (lowest attempted: ${weakAreas.lowestAttempted.topic} at ${weakAreas.lowestAttempted.accuracy}%).`
                  : '.'}
              </p>
              {weakAreas.unattemptedTopics.length > 0 && (
                <p className="unattempted-note">
                  Unexplored tracks:{' '}
                  {weakAreas.unattemptedTopics.map(t => t.topic).join(', ')}.
                </p>
              )}
            </div>
          )}
        </section>

        <section className="mastery-section" aria-labelledby="progress-heading">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Chronological trend</span>
              <h2 id="progress-heading">Learning progress</h2>
            </div>
            <p>Accuracy and XP progression across your completed sessions.</p>
          </div>

          {progress.timeline.length === 0 ? (
            <div className="mastery-empty-card">
              <h3>No completed sessions yet</h3>
              <p>
                Once you finish a game, your chronological accuracy trend and XP
                history will appear here.
              </p>
            </div>
          ) : (
            <div className="progress-layout">
              <article className="trend-card">
                <div className="trend-card-header">
                  <div>
                    <h3>Session accuracy trend</h3>
                    <span>
                      Latest {chartSessions.length}{' '}
                      {chartSessions.length === 1 ? 'session' : 'sessions'} (oldest
                      to newest)
                    </span>
                  </div>
                  {progress.accuracyTrend ? (
                    <span
                      className={`trend-pill trend-${progress.accuracyTrend.direction}`}
                    >
                      {progress.accuracyTrend.delta > 0
                        ? `+${progress.accuracyTrend.delta}%`
                        : `${progress.accuracyTrend.delta}%`}{' '}
                      vs previous
                    </span>
                  ) : (
                    <span className="trend-pill trend-flat">
                      {progress.timeline.length === 1
                        ? '1 session recorded'
                        : 'Needs 2 attempted sessions'}
                    </span>
                  )}
                </div>

                <div
                  className="trend-bars"
                  role="list"
                  aria-label="Accuracy percentage per completed session"
                >
                  {chartSessions.map(entry => (
                    <div
                      className="trend-bar-item"
                      role="listitem"
                      key={entry.id}
                    >
                      <span className="trend-bar-value">
                        {entry.accuracy === null ? '—' : `${entry.accuracy}%`}
                      </span>
                      <div className="trend-bar-track">
                        <span
                          className="trend-bar-fill"
                          style={{
                            height:
                              entry.accuracy === null
                                ? '0%'
                                : `${Math.max(8, entry.accuracy)}%`
                          }}
                        />
                      </div>
                      <span className="trend-bar-label">
                        #{entry.order} · {getShortSubject(entry.subject)}
                      </span>
                      <small className="trend-bar-xp">
                        {entry.cumulativeXP.toLocaleString()} XP
                      </small>
                    </div>
                  ))}
                </div>
              </article>

              <article className="history-log-card">
                <div className="trend-card-header">
                  <div>
                    <h3>Completed session history</h3>
                    <span>Most recent first</span>
                  </div>
                  <span className="history-count-label">
                    {progress.recentSessions.length} total
                  </span>
                </div>

                <ul className="mastery-session-list">
                  {progress.recentSessions.slice(0, 8).map(entry => {
                    const extras = formatOutcomeExtras(entry)
                    const accuracyCopy =
                      entry.accuracy === null
                        ? 'No submitted answers'
                        : `${entry.correctAnswers}/${entry.attemptedQuestions} attempted (${entry.accuracy}%)`

                    return (
                      <li key={entry.id}>
                        <div className="session-main-info">
                          <strong>
                            {entry.subject} · {entry.modeLabel}
                          </strong>
                          <span>
                            {formatSessionDate(entry.completedAt)} · {accuracyCopy}
                            {extras ? ` · ${extras}` : ''} ·{' '}
                            {formatTime(entry.durationSeconds)}
                          </span>
                        </div>
                        <span className="session-xp-badge">
                          +{entry.xpEarned.toLocaleString()} XP
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </article>
            </div>
          )}
        </section>

        <section className="mastery-section" aria-labelledby="badges-heading">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Achievements</span>
              <h2 id="badges-heading">
                Badges ({earnedCount} of {badges.length} earned)
              </h2>
            </div>
            <p>Unlocked only when you meet each badge&apos;s exact condition.</p>
          </div>

          <div className="badges-grid">
            {badges.map(badge => (
              <article
                key={badge.id}
                className={`badge-card ${
                  badge.earned ? 'badge-card-earned' : 'badge-card-locked'
                }`}
              >
                <div className="badge-card-top">
                  <span className="badge-status-pill">
                    {badge.earned ? 'Earned' : 'Locked'}
                  </span>
                </div>
                <h3>{badge.label}</h3>
                <p>{badge.requirement}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="dashboard-footer">
        <span>SkillSprint</span>
        <span>Real mastery built session by session.</span>
      </footer>
    </div>
  )
}

export default MasteryView
