import { useMemo, useState } from 'react'
import { GAME_MODES, TOPICS } from '../../engine/schema'
import questions from '../../data/questions.json'
import { computeMasteryAnalytics } from '../../utils/masteryMetrics'
import './HomeView.css'

const TRACKS = [
  {
    topic: TOPICS[0],
    icon: 'Py',
    description: 'Master Python syntax, functions, and problem-solving patterns.',
    accent: 'python'
  },
  {
    topic: TOPICS[1],
    icon: 'DS',
    description: 'Build confidence with data, models, metrics, and pipelines.',
    accent: 'data-science'
  },
  {
    topic: TOPICS[2],
    icon: '</>',
    description: 'Sharpen HTML, CSS, JavaScript, and browser fundamentals.',
    accent: 'web-dev'
  },
  {
    topic: TOPICS[3],
    icon: 'SQL',
    description: 'Practice queries, joins, aggregation, and logical reasoning.',
    accent: 'sql'
  }
]

const MODE_OPTIONS = [
  {
    id: GAME_MODES.SPRINT,
    title: 'Concept Sprint',
    icon: 'bolt',
    description: 'Rapid multiple-choice challenges with speed-based scoring.',
    detail: 'Quick knowledge checks'
  },
  {
    id: GAME_MODES.BUG,
    title: 'Spot-the-Bug',
    icon: 'bug',
    description: 'Find errors in code and learn the reason behind each fix.',
    detail: 'Debugging challenges'
  },
  {
    id: GAME_MODES.SEQUENCE,
    title: 'Logic Sequence Builder',
    icon: 'sequence',
    description: 'Arrange logical steps in the correct execution order.',
    detail: 'Sequence validation'
  }
]

const MODE_LABELS = {
  [GAME_MODES.SPRINT]: 'Concept Sprint',
  [GAME_MODES.BUG]: 'Spot-the-Bug',
  [GAME_MODES.SEQUENCE]: 'Logic Sequence Builder'
}

function ModeIcon({ type }) {
  if (type === 'bug') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8.5 8.5h7v7h-7zM12 2v3M4.5 5.5l2.2 2.2M19.5 5.5l-2.2 2.2M3 12h3M18 12h3M5 18l2.5-2.5M19 18l-2.5-2.5M12 15.5V22" />
      </svg>
    )
  }

  if (type === 'sequence') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 7h11M5 12h11M5 17h11M19 7l2 2-2 2M19 12l2 2-2 2M19 17l2 2-2 2" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13.5 2 5 13h6l-.5 9L19 11h-6z" />
    </svg>
  )
}

function getDashboardStats(history, sessionOutcomes) {
  const analytics = computeMasteryAnalytics(history, [], sessionOutcomes)
  const { overall } = analytics

  return {
    totalXP: overall.totalXP,
    level: overall.level,
    levelProgress: overall.levelProgress,
    completedSessions: overall.totalGames,
    accuracy: overall.overallAccuracy,
    currentStreak:
      history[0]?.streak ?? history[0]?.current_streak ?? null
  }
}

function formatActivityDate(value) {
  if (!value) return 'Date unavailable'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date)
}

function HomeView({
  player,
  playerLoading = false,
  playerError = '',
  history = [],
  historyLoading = false,
  historyError = '',
  sessionOutcomes = {},
  onCreatePlayer,
  onStartGame,
  onNavigate,
  statusMessage = ''
}) {
  const [nickname, setNickname] = useState('')
  const [isCreatingPlayer, setIsCreatingPlayer] = useState(false)
  const [onboardingError, setOnboardingError] = useState('')
  const [selectedSubject, setSelectedSubject] = useState(null)
  const [selectedMode, setSelectedMode] = useState(null)
  const [selectionError, setSelectionError] = useState('')

  const questionCounts = useMemo(
    () =>
      TOPICS.reduce((counts, topic) => {
        counts[topic] = questions.filter(
          question => question.topic === topic
        ).length
        return counts
      }, {}),
    []
  )

  const stats = useMemo(
    () => getDashboardStats(history, sessionOutcomes),
    [history, sessionOutcomes]
  )

  async function handleCreatePlayer(event) {
    event.preventDefault()
    const trimmedName = nickname.trim()

    if (!trimmedName) {
      setOnboardingError('Enter a nickname to continue.')
      return
    }

    setIsCreatingPlayer(true)
    setOnboardingError('')

    try {
      const result = await onCreatePlayer(trimmedName)

      if (!result?.success) {
        setOnboardingError(result?.error || 'Could not create your player.')
      }
    } catch {
      setOnboardingError('Could not create your player. Please try again.')
    } finally {
      setIsCreatingPlayer(false)
    }
  }

  function selectSubject(topic) {
    setSelectedSubject(topic)
    setSelectionError('')
  }

  function selectMode(mode) {
    setSelectedMode(mode)
    setSelectionError('')
  }

  function handleStartGame() {
    if (!selectedSubject || !selectedMode) {
      setSelectionError('Choose a learning track and game mode to start.')
      return
    }

    setSelectionError('')
    onStartGame?.({
      subject: selectedSubject,
      mode: selectedMode
    })
  }

  const currentStreak =
    stats.currentStreak === null
      ? 'No streak data'
      : `${stats.currentStreak} correct`

  return (
    <div className="home-shell">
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
            className="nav-link active"
            type="button"
            onClick={() => onNavigate?.('home')}
            aria-current="page"
          >
            Home
          </button>
          <button
            className="nav-link"
            type="button"
            onClick={() => onNavigate?.('mastery')}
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

      <main className="dashboard-main">
        {statusMessage && (
          <div className="dashboard-notice" role="status">
            {statusMessage}
          </div>
        )}

        <section className="hero-panel" aria-labelledby="dashboard-heading">
          <div className="hero-copy">
            <span className="eyebrow">Your learning sprint starts here</span>
            <h1 id="dashboard-heading">
              Learn fast.
              <span> Level up smarter.</span>
            </h1>
            <p>
              Choose a subject, pick a challenge, and turn quick practice into
              lasting mastery.
            </p>
          </div>

          <div className="profile-card">
            {playerLoading ? (
              <div className="profile-loading" role="status">
                Loading your profile...
              </div>
            ) : player ? (
              <>
                <div className="profile-card-heading">
                  <span className="profile-avatar large" aria-hidden="true">
                    {player.display_name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <span>Welcome back</span>
                    <h2>{player.display_name}</h2>
                  </div>
                </div>

                <div className="profile-metrics">
                  <div>
                    <span>Total XP</span>
                    <strong>
                      {historyLoading
                        ? '...'
                        : historyError
                          ? 'Unavailable'
                          : stats.totalXP.toLocaleString()}
                    </strong>
                  </div>
                  <div>
                    <span>Level</span>
                    <strong>
                      {historyLoading
                        ? '...'
                        : historyError
                          ? 'Unavailable'
                          : stats.level}
                    </strong>
                  </div>
                  <div>
                    <span>Current streak</span>
                    <strong>
                      {historyLoading
                        ? '...'
                        : historyError
                          ? 'Unavailable'
                          : currentStreak}
                    </strong>
                  </div>
                </div>

                <div className="level-progress">
                  {historyLoading ? (
                    <p className="progress-status" role="status">
                      Loading level progress...
                    </p>
                  ) : historyError ? (
                    <p className="progress-status" role="alert">
                      Level progress unavailable
                    </p>
                  ) : (
                    <>
                      <div>
                        <span>Progress to level {stats.level + 1}</span>
                        <strong>{stats.levelProgress} / 1000 XP</strong>
                      </div>
                      <div
                        className="level-progress-track"
                        role="progressbar"
                        aria-label={`Progress to level ${stats.level + 1}`}
                        aria-valuemin="0"
                        aria-valuemax="1000"
                        aria-valuenow={stats.levelProgress}
                      >
                        <span
                          style={{ width: `${stats.levelProgress / 10}%` }}
                        />
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <form className="onboarding-form" onSubmit={handleCreatePlayer}>
                <span className="eyebrow">First sprint</span>
                <h2>Create your player</h2>
                <p>Pick a nickname to save progress on this device.</p>
                <label htmlFor="nickname">Nickname</label>
                <input
                  id="nickname"
                  name="nickname"
                  type="text"
                  value={nickname}
                  onChange={event => setNickname(event.target.value)}
                  placeholder="Your nickname"
                  maxLength="24"
                  autoComplete="nickname"
                  disabled={isCreatingPlayer}
                />
                {(onboardingError || playerError) && (
                  <p className="form-error" role="alert">
                    {onboardingError || playerError}
                  </p>
                )}
                <button
                  className="primary-button"
                  type="submit"
                  disabled={isCreatingPlayer}
                >
                  {isCreatingPlayer ? 'Creating...' : 'Create player'}
                </button>
              </form>
            )}
          </div>
        </section>

        <section className="dashboard-section" aria-labelledby="tracks-heading">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Choose your track</span>
              <h2 id="tracks-heading">Learning tracks</h2>
            </div>
            <p>Select a subject to tailor your next challenge.</p>
          </div>

          <div className="track-grid">
            {TRACKS.map(track => {
              const isSelected = selectedSubject === track.topic

              return (
                <button
                  className={`track-card ${track.accent} ${
                    isSelected ? 'selected' : ''
                  }`}
                  type="button"
                  key={track.topic}
                  onClick={() => selectSubject(track.topic)}
                  aria-pressed={isSelected}
                >
                  <span className="track-icon" aria-hidden="true">
                    {track.icon}
                  </span>
                  <span className="track-card-copy">
                    <strong>{track.topic}</strong>
                    <span>{track.description}</span>
                  </span>
                  <span className="question-count">
                    {questionCounts[track.topic]} questions
                  </span>
                  <span className="selection-indicator">
                    {isSelected ? 'Selected' : 'Select track'}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="dashboard-section" aria-labelledby="modes-heading">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Pick a challenge</span>
              <h2 id="modes-heading">Game modes</h2>
            </div>
            <p>Every mode uses the same learning data with a different challenge.</p>
          </div>

          <div className="mode-grid">
            {MODE_OPTIONS.map(mode => {
              const isSelected = selectedMode === mode.id

              return (
                <button
                  className={`mode-card ${isSelected ? 'selected' : ''}`}
                  type="button"
                  key={mode.id}
                  onClick={() => selectMode(mode.id)}
                  aria-pressed={isSelected}
                >
                  <span className="mode-icon">
                    <ModeIcon type={mode.icon} />
                  </span>
                  <span className="mode-card-copy">
                    <strong>{mode.title}</strong>
                    <span>{mode.description}</span>
                    <small>{mode.detail}</small>
                  </span>
                  <span className="mode-selection">
                    {isSelected ? 'Selected' : 'Select mode'}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="start-panel" aria-labelledby="start-heading">
          <div>
            <span className="eyebrow">Ready to sprint?</span>
            <h2 id="start-heading">
              {selectedSubject && selectedMode
                ? `${selectedSubject} · ${MODE_LABELS[selectedMode]}`
                : 'Build your challenge'}
            </h2>
            <p>
              {selectedSubject && selectedMode
                ? 'Your subject and game mode are ready.'
                : 'Choose one learning track and one game mode.'}
            </p>
          </div>
          <div className="start-actions">
            {selectionError && (
              <p className="form-error" role="alert">
                {selectionError}
              </p>
            )}
            <button
              className="primary-button start-button"
              type="button"
              onClick={handleStartGame}
            >
              Start game
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>

        <section className="dashboard-section activity-section" aria-labelledby="activity-heading">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Your progress</span>
              <h2 id="activity-heading">Dashboard stats</h2>
            </div>
            <p>All progress comes from your saved game history.</p>
          </div>

          <div className="stat-grid">
            <article className="stat-card">
              <span>Completed sessions</span>
              <strong>
                {historyLoading
                  ? 'Loading'
                  : historyError
                    ? 'Unavailable'
                    : stats.completedSessions}
              </strong>
              <small>Saved game runs</small>
            </article>
            <article className="stat-card">
              <span>Overall accuracy</span>
              <strong>
                {historyLoading
                  ? 'Loading'
                  : historyError
                    ? 'Unavailable'
                    : stats.accuracy === null
                      ? 'No results'
                      : `${stats.accuracy}%`}
              </strong>
              <small>Correct answers across sessions</small>
            </article>
            <article className="stat-card">
              <span>Total XP</span>
              <strong>
                {historyLoading
                  ? 'Loading'
                  : historyError
                    ? 'Unavailable'
                    : stats.totalXP.toLocaleString()}
              </strong>
              <small>XP earned from completed games</small>
            </article>
          </div>

          <div className="activity-card">
            <div className="activity-heading">
              <h3>Recent activity</h3>
              <span>Latest saved sessions</span>
            </div>

            {historyLoading ? (
              <p className="empty-state">Loading recent activity...</p>
            ) : historyError ? (
              <p className="empty-state">{historyError}</p>
            ) : history.length === 0 ? (
              <p className="empty-state">
                No completed sessions yet. Your first game will appear here.
              </p>
            ) : (
              <ul className="activity-list">
                {history.slice(0, 3).map((session, index) => (
                  <li key={session.id || `${session.completed_at}-${index}`}>
                    <span className="activity-dot" aria-hidden="true" />
                    <div>
                      <strong>{session.subject || 'Unknown subject'}</strong>
                      <span>
                        {MODE_LABELS[session.game_mode] || session.game_mode}
                        {' · '}
                        {formatActivityDate(session.completed_at)}
                      </span>
                    </div>
                    <span className="activity-score">
                      {Number.isInteger(session.xp_earned)
                        ? `+${session.xp_earned} XP`
                        : 'XP unavailable'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>

      <footer className="dashboard-footer">
        <span>SkillSprint</span>
        <span>Small lessons. Real momentum.</span>
      </footer>
    </div>
  )
}

export default HomeView
