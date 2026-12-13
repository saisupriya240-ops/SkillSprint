import { TOPICS } from '../engine/schema.js'

export const TIME_FILTERS = [
  { id: 'all', label: 'All time', description: 'All recorded completed sessions' },
  {
    id: 'weekly',
    label: 'Weekly',
    description: 'Sessions completed in the last 7 calendar days'
  },
  {
    id: 'daily',
    label: 'Daily',
    description: 'Sessions completed since local midnight today'
  }
]

export const TOPIC_FILTERS = ['All', ...TOPICS]

const MS_PER_DAY = 24 * 60 * 60 * 1000

export function getTimeRangeStart(timeFilter, now = new Date()) {
  if (timeFilter === 'all' || !timeFilter) return null

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime()

  if (timeFilter === 'daily') {
    return startOfToday
  }

  if (timeFilter === 'weekly') {
    return startOfToday - 6 * MS_PER_DAY
  }

  return null
}

function getSafeTimestamp(session) {
  const raw = session?.completed_at || session?.created_at
  if (!raw) return null
  const ms = new Date(raw).getTime()
  return Number.isNaN(ms) ? null : ms
}

function isValidLeaderboardSession(session) {
  if (!session || typeof session !== 'object') return false
  if (typeof session.player_id !== 'string' || !session.player_id.trim()) {
    return false
  }
  if (!Number.isInteger(session.total_questions) || session.total_questions <= 0) {
    return false
  }
  if (
    !Number.isInteger(session.correct_answers) ||
    session.correct_answers < 0 ||
    session.correct_answers > session.total_questions
  ) {
    return false
  }
  if (!Number.isInteger(session.xp_earned) || session.xp_earned < 0) {
    return false
  }
  return true
}

export function deduplicateSessions(sessions) {
  if (!Array.isArray(sessions)) return []

  const seenIds = new Set()
  const clean = []

  for (const session of sessions) {
    if (!isValidLeaderboardSession(session)) continue

    const hasId = typeof session.id === 'string' && session.id.trim().length > 0
    if (hasId) {
      if (seenIds.has(session.id)) continue
      seenIds.add(session.id)
    }

    clean.push(session)
  }

  return clean
}

export function filterSessionsByScope(
  sessions,
  { topic = 'All', timeFilter = 'all', now = new Date() } = {}
) {
  const startMs = getTimeRangeStart(timeFilter, now)
  const nowMs = now.getTime()

  return sessions.filter(session => {
    if (topic !== 'All' && session.subject !== topic) {
      return false
    }

    if (startMs !== null) {
      const ts = getSafeTimestamp(session)
      if (ts === null || ts < startMs || ts > nowMs + 60_000) {
        return false
      }
    }

    return true
  })
}

export function compareLeaderboardEntries(a, b) {
  if (b.totalXP !== a.totalXP) {
    return b.totalXP - a.totalXP
  }

  const accA = typeof a.accuracy === 'number' ? a.accuracy : -1
  const accB = typeof b.accuracy === 'number' ? b.accuracy : -1
  if (accB !== accA) {
    return accB - accA
  }

  if (b.gamesPlayed !== a.gamesPlayed) {
    return b.gamesPlayed - a.gamesPlayed
  }

  const nameCompare = (a.displayName || '').localeCompare(
    b.displayName || '',
    'en',
    { sensitivity: 'base' }
  )
  if (nameCompare !== 0) return nameCompare

  return (a.playerId || '').localeCompare(b.playerId || '')
}

export function rankLeaderboardEntries(rawEntries, currentPlayerId = null) {
  if (!Array.isArray(rawEntries)) return []

  const sanitized = []

  for (const entry of rawEntries) {
    if (!entry || typeof entry !== 'object') continue

    const playerId = entry.playerId ?? entry.player_id
    if (typeof playerId !== 'string' || !playerId.trim()) continue

    const gamesPlayed = Number(entry.gamesPlayed ?? entry.games_played ?? 0)
    const totalXP = Number(entry.totalXP ?? entry.total_xp ?? 0)
    const rawAccuracy = entry.accuracy ?? entry.average_accuracy

    if (!Number.isFinite(gamesPlayed) || gamesPlayed <= 0) continue
    if (!Number.isFinite(totalXP) || totalXP < 0) continue

    const accuracy =
      rawAccuracy === null || rawAccuracy === undefined
        ? null
        : Number.isFinite(Number(rawAccuracy))
          ? Math.round(Number(rawAccuracy))
          : null

    const displayNameRaw = entry.displayName ?? entry.display_name
    const displayName =
      typeof displayNameRaw === 'string' && displayNameRaw.trim()
        ? displayNameRaw.trim()
        : 'Player'

    const roundedXP = Math.round(totalXP)

    sanitized.push({
      playerId,
      displayName,
      totalXP: roundedXP,
      level: Math.floor(roundedXP / 1000) + 1,
      gamesPlayed: Math.round(gamesPlayed),
      accuracy,
      isCurrentPlayer: Boolean(currentPlayerId && playerId === currentPlayerId)
    })
  }

  sanitized.sort(compareLeaderboardEntries)

  return sanitized.map((entry, index) => ({
    ...entry,
    rank: index + 1
  }))
}

export function buildLeaderboardFromSessions({
  players = [],
  sessions = [],
  topic = 'All',
  timeFilter = 'all',
  currentPlayerId = null,
  sessionOutcomes = {},
  now = new Date()
}) {
  const playerNames = new Map()

  if (Array.isArray(players)) {
    for (const p of players) {
      if (
        p &&
        typeof p.id === 'string' &&
        p.id.trim() &&
        typeof p.display_name === 'string' &&
        p.display_name.trim()
      ) {
        playerNames.set(p.id, p.display_name.trim())
      }
    }
  }

  const deduped = deduplicateSessions(sessions)
  const scoped = filterSessionsByScope(deduped, { topic, timeFilter, now })

  const byPlayer = new Map()

  for (const session of scoped) {
    const playerId = session.player_id
    if (!playerNames.has(playerId)) continue

    if (!byPlayer.has(playerId)) {
      byPlayer.set(playerId, {
        playerId,
        displayName: playerNames.get(playerId),
        totalXP: 0,
        gamesPlayed: 0,
        correctTotal: 0,
        attemptedTotal: 0
      })
    }

    const bucket = byPlayer.get(playerId)
    bucket.totalXP += session.xp_earned
    bucket.gamesPlayed += 1
    bucket.correctTotal += session.correct_answers

    const outcomeMeta =
      typeof session.id === 'string' && sessionOutcomes?.[session.id]
        ? sessionOutcomes[session.id]
        : null

    const attempted = Number.isInteger(session.attempted_questions)
      ? session.attempted_questions
      : outcomeMeta && Number.isInteger(outcomeMeta.attempted)
        ? outcomeMeta.attempted
        : session.total_questions

    bucket.attemptedTotal += Math.max(0, attempted)
  }

  const aggregated = Array.from(byPlayer.values()).map(bucket => ({
    playerId: bucket.playerId,
    displayName: bucket.displayName,
    totalXP: bucket.totalXP,
    gamesPlayed: bucket.gamesPlayed,
    accuracy:
      bucket.attemptedTotal > 0
        ? Math.round((bucket.correctTotal / bucket.attemptedTotal) * 100)
        : null
  }))

  return rankLeaderboardEntries(aggregated, currentPlayerId)
}

export function getCurrentPlayerStanding(rankedEntries, currentPlayerId) {
  if (!currentPlayerId || !Array.isArray(rankedEntries)) {
    return null
  }

  const index = rankedEntries.findIndex(e => e.playerId === currentPlayerId)
  if (index === -1) return null

  const entry = rankedEntries[index]
  if (index === 0) {
    return {
      ...entry,
      isLeader: true,
      xpToNextRank: 0,
      tiedWithNextRank: false,
      nextRankNumber: null
    }
  }

  const above = rankedEntries[index - 1]
  const xpDiff = Math.max(0, above.totalXP - entry.totalXP)

  return {
    ...entry,
    isLeader: false,
    xpToNextRank: xpDiff,
    tiedWithNextRank: xpDiff === 0,
    nextRankNumber: above.rank
  }
}
