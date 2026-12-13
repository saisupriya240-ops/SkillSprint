import { useCallback, useEffect, useState } from 'react'
import { createPlayer, getSavedPlayer } from './services/playerService'
import {
  getPlayerSessions,
  saveGameSession,
  syncPendingSessions
} from './services/sessionService'
import {
  getPlayerEarnedBadges,
  getPlayerSessionOutcomes,
  recordPlayerBadges,
  recordPlayerSessionOutcome
} from './utils/masteryMetrics'
import HomeView from './components/dashboard/HomeView'
import GameArena from './components/game/GameArena'
import MasteryView from './components/mastery/MasteryView'

function App() {
  const [player, setPlayer] = useState(null)
  const [playerLoading, setPlayerLoading] = useState(true)
  const [playerError, setPlayerError] = useState('')
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [earnedBadgeIds, setEarnedBadgeIds] = useState([])
  const [sessionOutcomes, setSessionOutcomes] = useState({})
  const [statusMessage, setStatusMessage] = useState('')
  const [activeView, setActiveView] = useState('home')
  const [activeGame, setActiveGame] = useState(null)

  const refreshHistory = useCallback(async playerId => {
    if (!playerId) return

    setHistoryLoading(true)
    setHistoryError('')

    const result = await getPlayerSessions(playerId)

    if (result.success) {
      setHistory(result.sessions)
    } else {
      setHistoryError(result.error)
    }

    setHistoryLoading(false)
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadPlayer() {
      const result = await getSavedPlayer()

      if (cancelled) return

      if (result.success && result.player) {
        setPlayer(result.player)
        setEarnedBadgeIds(getPlayerEarnedBadges(result.player.id))
        setSessionOutcomes(getPlayerSessionOutcomes(result.player.id))
      } else if (result.success) {
        setPlayer(null)
        setEarnedBadgeIds([])
        setSessionOutcomes({})
      } else {
        setPlayerError(result.error)
      }

      setPlayerLoading(false)
    }

    loadPlayer()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    if (!player) return () => {}

    async function loadHistory() {
      setHistoryLoading(true)
      setHistoryError('')

      const result = await getPlayerSessions(player.id)

      if (cancelled) return

      if (result.success) {
        setHistory(result.sessions)
      } else {
        setHistoryError(result.error)
      }

      setHistoryLoading(false)
    }

    loadHistory()

    return () => {
      cancelled = true
    }
  }, [player])

  useEffect(() => {
    async function syncSessions() {
      const result = await syncPendingSessions()
      if (result?.success && result.synced > 0 && player?.id) {
        await refreshHistory(player.id)
      }
    }

    if (navigator.onLine) {
      syncSessions()
    }

    window.addEventListener('online', syncSessions)

    return () => {
      window.removeEventListener('online', syncSessions)
    }
  }, [player, refreshHistory])

  async function handleCreatePlayer(nickname) {
    const result = await createPlayer(nickname)

    if (result.success) {
      setPlayer(result.player)
      setEarnedBadgeIds(getPlayerEarnedBadges(result.player?.id))
      setSessionOutcomes(getPlayerSessionOutcomes(result.player?.id))
      setPlayerError('')
    }

    return result
  }

  function handleStartGame(selection) {
    setStatusMessage('')
    setActiveGame({
      subject: selection.subject,
      mode: selection.mode,
      sessionKey: Date.now()
    })
  }

  async function handleSessionComplete(sessionPayload, report) {
    if (sessionPayload.player_id && report?.badges?.length) {
      const updatedBadges = recordPlayerBadges(
        sessionPayload.player_id,
        report.badges
      )
      setEarnedBadgeIds(updatedBadges)
    }

    const result = await saveGameSession(sessionPayload)

    if (result.success && sessionPayload.player_id) {
      if (result.session?.id && report) {
        const updatedOutcomes = recordPlayerSessionOutcome(
          sessionPayload.player_id,
          result.session.id,
          report
        )
        setSessionOutcomes(updatedOutcomes)
      }
      await refreshHistory(sessionPayload.player_id)
    }

    return result
  }

  function handleRetryGame() {
    setActiveGame(prev =>
      prev
        ? {
            ...prev,
            sessionKey: Date.now()
          }
        : null
    )
  }

  function handleExitGame() {
    setActiveGame(null)
  }

  function handleNavigate(destination) {
    if (destination === 'home') {
      setActiveGame(null)
      setActiveView('home')
      setStatusMessage('')
      return
    }

    if (destination === 'mastery') {
      setActiveGame(null)
      setActiveView('mastery')
      setStatusMessage('')
      return
    }

    const labels = {
      arena: 'Game Arena',
      leaderboard: 'Leaderboard'
    }

    setStatusMessage(
      `${labels[destination] || 'This view'} is available in a later phase.`
    )
  }

  if (activeGame) {
    return (
      <GameArena
        key={`${activeGame.subject}-${activeGame.mode}-${activeGame.sessionKey}`}
        subject={activeGame.subject}
        mode={activeGame.mode}
        player={player}
        onSessionComplete={handleSessionComplete}
        onRetry={handleRetryGame}
        onExit={handleExitGame}
      />
    )
  }

  if (activeView === 'mastery') {
    return (
      <MasteryView
        player={player}
        playerLoading={playerLoading}
        history={history}
        historyLoading={historyLoading}
        historyError={historyError}
        earnedBadgeIds={earnedBadgeIds}
        sessionOutcomes={sessionOutcomes}
        onNavigate={handleNavigate}
        onStartGame={handleStartGame}
        statusMessage={statusMessage}
      />
    )
  }

  return (
    <HomeView
      player={player}
      playerLoading={playerLoading}
      playerError={playerError}
      history={history}
      historyLoading={historyLoading}
      historyError={historyError}
      sessionOutcomes={sessionOutcomes}
      onCreatePlayer={handleCreatePlayer}
      onStartGame={handleStartGame}
      onNavigate={handleNavigate}
      statusMessage={statusMessage}
    />
  )
}

export default App
