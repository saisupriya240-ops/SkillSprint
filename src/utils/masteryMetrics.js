import { GAME_MODES, TOPICS } from '../engine/schema.js'

const BADGE_STORAGE_PREFIX = 'skillsprint_badges_'
const OUTCOME_STORAGE_PREFIX = 'skillsprint_session_outcomes_'

export const BADGE_DEFINITIONS = [
  {
    id: 'flawless',
    label: 'Flawless Run (100%)',
    requirement: 'Answer every presented question in a completed sprint correctly.'
  },
  {
    id: 'hot_streak',
    label: '3x Hot Streak',
    requirement: 'Answer 3 questions in a row correctly in a single session.'
  },
  {
    id: 'unstoppable',
    label: '5x Unstoppable Streak',
    requirement: 'Answer 5 questions in a row correctly in a single session.'
  },
  {
    id: 'speed_demon',
    label: 'Speed Demon',
    requirement: 'Get 3+ correct answers with at least 10s average time remaining.'
  }
]

export const MODE_LABELS = {
  [GAME_MODES.SPRINT]: 'Concept Sprint',
  [GAME_MODES.BUG]: 'Spot the Bug',
  [GAME_MODES.SEQUENCE]: 'Logic Sequence Builder'
}

export function getPlayerEarnedBadges(playerId) {
  if (!playerId || typeof localStorage === 'undefined') return []

  const key = `${BADGE_STORAGE_PREFIX}${playerId}`
  const raw = localStorage.getItem(key)
  if (!raw) return []

  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      localStorage.removeItem(key)
      return []
    }
    return parsed.filter(id => typeof id === 'string')
  } catch {
    localStorage.removeItem(key)
    return []
  }
}

export function recordPlayerBadges(playerId, badges = []) {
  if (!playerId || !Array.isArray(badges) || badges.length === 0) {
    return getPlayerEarnedBadges(playerId)
  }
  if (typeof localStorage === 'undefined') return []

  const existing = getPlayerEarnedBadges(playerId)
  const merged = Array.from(
    new Set([
      ...existing,
      ...badges.map(b => (typeof b === 'string' ? b : b?.id)).filter(Boolean)
    ])
  )

  try {
    localStorage.setItem(`${BADGE_STORAGE_PREFIX}${playerId}`, JSON.stringify(merged))
  } catch {
    // Ignore storage quota issues without disrupting gameplay
  }

  return merged
}

export function getPlayerSessionOutcomes(playerId) {
  if (!playerId || typeof localStorage === 'undefined') return {}

  const key = `${OUTCOME_STORAGE_PREFIX}${playerId}`
  const raw = localStorage.getItem(key)
  if (!raw) return {}

  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      localStorage.removeItem(key)
      return {}
    }
    return parsed
  } catch {
    localStorage.removeItem(key)
    return {}
  }
}

export function recordPlayerSessionOutcome(playerId, sessionId, report) {
  if (!playerId || !sessionId || !report || typeof localStorage === 'undefined') {
    return getPlayerSessionOutcomes(playerId)
  }

  const existing = getPlayerSessionOutcomes(playerId)
  const updated = {
    ...existing,
    [sessionId]: {
      presented: report.presentedCount ?? report.totalQuestions ?? 0,
      attempted: report.attemptedCount ?? 0,
      correct: report.correctCount ?? 0,
      incorrect: report.incorrectCount ?? 0,
      timedOut: report.timedOutCount ?? 0,
      skipped: report.skippedCount ?? 0,
      unanswered: report.unansweredCount ?? 0
    }
  }

  try {
    localStorage.setItem(`${OUTCOME_STORAGE_PREFIX}${playerId}`, JSON.stringify(updated))
  } catch {
    // Ignore storage quota issues without disrupting gameplay
  }

  return updated
}

function isNonNegInt(value) {
  return Number.isInteger(value) && value >= 0
}

function resolveSessionCounts(session, outcomeMap = {}) {
  if (!session || typeof session !== 'object') return null

  const presented = session.total_questions
  const correct = session.correct_answers

  if (!Number.isInteger(presented) || presented <= 0) return null
  if (!isNonNegInt(correct) || correct > presented) return null

  const stored =
    typeof session.id === 'string' && outcomeMap && outcomeMap[session.id]
      ? outcomeMap[session.id]
      : null

  const hasExplicitFields =
    stored !== null ||
    session.attempted_questions !== undefined ||
    session.incorrect_answers !== undefined ||
    session.timed_out_count !== undefined ||
    session.skipped_count !== undefined ||
    session.unanswered_count !== undefined

  if (!hasExplicitFields) {
    // Legacy record without timeout/skip/unanswered metadata
    return {
      presented,
      attempted: presented,
      correct,
      incorrect: presented - correct,
      timedOut: 0,
      skipped: 0,
      unanswered: 0,
      hasDetailedOutcomes: false
    }
  }

  const source = stored || session
  const timedOut = source.timed_out_count ?? source.timedOut ?? 0
  const skipped = source.skipped_count ?? source.skipped ?? 0

  if (!isNonNegInt(timedOut) || !isNonNegInt(skipped)) return null

  const rawIncorrect = source.incorrect_answers ?? source.incorrect
  const rawAttempted = source.attempted_questions ?? source.attempted
  const rawUnanswered = source.unanswered_count ?? source.unanswered

  let incorrect
  let attempted

  if (rawIncorrect !== undefined && rawAttempted !== undefined) {
    if (!isNonNegInt(rawIncorrect) || !isNonNegInt(rawAttempted)) return null
    if (rawAttempted !== correct + rawIncorrect) return null
    incorrect = rawIncorrect
    attempted = rawAttempted
  } else if (rawIncorrect !== undefined) {
    if (!isNonNegInt(rawIncorrect)) return null
    incorrect = rawIncorrect
    attempted = correct + incorrect
  } else if (rawAttempted !== undefined) {
    if (!isNonNegInt(rawAttempted) || rawAttempted < correct) return null
    attempted = rawAttempted
    incorrect = attempted - correct
  } else {
    attempted = Math.max(0, presented - timedOut - skipped - (isNonNegInt(rawUnanswered) ? rawUnanswered : 0))
    if (attempted < correct) return null
    incorrect = attempted - correct
  }

  const unanswered =
    rawUnanswered !== undefined
      ? rawUnanswered
      : Math.max(0, presented - (attempted + timedOut + skipped))

  if (!isNonNegInt(unanswered)) return null
  if (attempted + timedOut + skipped + unanswered > presented) return null

  return {
    presented,
    attempted,
    correct,
    incorrect,
    timedOut,
    skipped,
    unanswered,
    hasDetailedOutcomes: true
  }
}

function getSafeTimestamp(session) {
  const raw = session.completed_at || session.created_at
  if (!raw) return null
  const ms = new Date(raw).getTime()
  return Number.isNaN(ms) ? null : ms
}

function deduplicateAndResolveSessions(rawHistory, outcomeMap) {
  if (!Array.isArray(rawHistory)) {
    return { resolvedSessions: [], ignoredCount: 0 }
  }

  const seenIds = new Set()
  const resolvedSessions = []
  let ignoredCount = 0

  for (const item of rawHistory) {
    const counts = resolveSessionCounts(item, outcomeMap)
    if (!counts) {
      ignoredCount += 1
      continue
    }

    const hasId = typeof item.id === 'string' && item.id.trim().length > 0
    if (hasId) {
      if (seenIds.has(item.id)) {
        continue
      }
      seenIds.add(item.id)
    }

    resolvedSessions.push({ session: item, counts })
  }

  return { resolvedSessions, ignoredCount }
}

function getSafeXP(session) {
  return Number.isInteger(session.xp_earned) && session.xp_earned >= 0
    ? session.xp_earned
    : 0
}

function getSafeDuration(session) {
  return Number.isInteger(session.duration_seconds) && session.duration_seconds >= 0
    ? session.duration_seconds
    : 0
}

function pickRecommendedMode(topicEntries) {
  const modeStats = {}

  for (const { session, counts } of topicEntries) {
    const mode = session.game_mode
    if (!Object.values(GAME_MODES).includes(mode)) continue

    if (!modeStats[mode]) {
      modeStats[mode] = { mode, attempted: 0, correct: 0 }
    }
    modeStats[mode].attempted += counts.attempted
    modeStats[mode].correct += counts.correct
  }

  const entries = Object.values(modeStats).filter(e => e.attempted > 0)
  if (entries.length === 0) {
    return { mode: GAME_MODES.SPRINT, lowestModeAccuracy: null }
  }

  entries.sort((a, b) => a.correct / a.attempted - b.correct / b.attempted)

  const weakest = entries[0]
  const lowestModeAccuracy = Math.round((weakest.correct / weakest.attempted) * 100)
  return { mode: weakest.mode, lowestModeAccuracy }
}

export function computeMasteryAnalytics(
  rawHistory,
  recordedBadgeIds = [],
  outcomeMap = {}
) {
  const { resolvedSessions, ignoredCount } = deduplicateAndResolveSessions(
    rawHistory,
    outcomeMap
  )

  const totalGames = resolvedSessions.length
  const totalPresented = resolvedSessions.reduce(
    (sum, r) => sum + r.counts.presented,
    0
  )
  const totalQuestionsAttempted = resolvedSessions.reduce(
    (sum, r) => sum + r.counts.attempted,
    0
  )
  const totalCorrect = resolvedSessions.reduce(
    (sum, r) => sum + r.counts.correct,
    0
  )
  const totalIncorrect = resolvedSessions.reduce(
    (sum, r) => sum + r.counts.incorrect,
    0
  )
  const totalTimedOut = resolvedSessions.reduce(
    (sum, r) => sum + r.counts.timedOut,
    0
  )
  const totalSkipped = resolvedSessions.reduce(
    (sum, r) => sum + r.counts.skipped,
    0
  )
  const totalUnanswered = resolvedSessions.reduce(
    (sum, r) => sum + r.counts.unanswered,
    0
  )
  const overallAccuracy =
    totalQuestionsAttempted > 0
      ? Math.round((totalCorrect / totalQuestionsAttempted) * 100)
      : null
  const hasLegacySessions = resolvedSessions.some(
    r => !r.counts.hasDetailedOutcomes
  )

  const totalXP = resolvedSessions.reduce(
    (sum, r) => sum + getSafeXP(r.session),
    0
  )
  const level = Math.floor(totalXP / 1000) + 1
  const levelProgress = totalXP % 1000
  const xpToNextLevel = 1000 - levelProgress

  // Topic-wise breakdown across all 4 learning tracks
  const topicPerformance = TOPICS.map(topic => {
    const topicEntries = resolvedSessions.filter(r => r.session.subject === topic)
    const gamesPlayed = topicEntries.length
    const questionsPresented = topicEntries.reduce(
      (sum, r) => sum + r.counts.presented,
      0
    )
    const questionsAttempted = topicEntries.reduce(
      (sum, r) => sum + r.counts.attempted,
      0
    )
    const correctAnswers = topicEntries.reduce(
      (sum, r) => sum + r.counts.correct,
      0
    )
    const incorrectAnswers = topicEntries.reduce(
      (sum, r) => sum + r.counts.incorrect,
      0
    )
    const timedOutCount = topicEntries.reduce(
      (sum, r) => sum + r.counts.timedOut,
      0
    )
    const skippedCount = topicEntries.reduce(
      (sum, r) => sum + r.counts.skipped,
      0
    )
    const unansweredCount = topicEntries.reduce(
      (sum, r) => sum + r.counts.unanswered,
      0
    )
    const accuracy =
      questionsAttempted > 0
        ? Math.round((correctAnswers / questionsAttempted) * 100)
        : null
    const xpEarned = topicEntries.reduce((sum, r) => sum + getSafeXP(r.session), 0)

    return {
      topic,
      gamesPlayed,
      questionsPresented,
      questionsAttempted,
      correctAnswers,
      incorrectAnswers,
      timedOutCount,
      skippedCount,
      unansweredCount,
      accuracy,
      xpEarned,
      hasData: gamesPlayed > 0
    }
  })

  // Weak areas derived strictly from attempted topics
  const attemptedTopics = topicPerformance.filter(t => t.hasData && t.accuracy !== null)
  const sortedAttempted = [...attemptedTopics].sort((a, b) => {
    if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy
    return a.xpEarned - b.xpEarned
  })

  const weakTopics = sortedAttempted
    .filter(t => t.accuracy < 80)
    .map(t => {
      const topicEntries = resolvedSessions.filter(
        r => r.session.subject === t.topic
      )
      const { mode, lowestModeAccuracy } = pickRecommendedMode(topicEntries)
      const modeTitle = MODE_LABELS[mode] || 'Concept Sprint'
      const recommendation =
        lowestModeAccuracy !== null && lowestModeAccuracy < 80
          ? `Your accuracy in ${t.topic} (${modeTitle}) is ${lowestModeAccuracy}%. Replay ${modeTitle} to push ${t.topic} above 80%.`
          : `Practise ${t.topic} in ${modeTitle} to turn missed questions into steady mastery.`

      return {
        ...t,
        recommendedMode: mode,
        recommendedModeLabel: modeTitle,
        recommendation
      }
    })

  const unattemptedTopics = topicPerformance.filter(t => !t.hasData)

  // Chronological progress (oldest -> newest)
  const chronologicalSessions = [...resolvedSessions]
    .map((entry, originalIndex) => ({
      ...entry,
      originalIndex,
      timestamp: getSafeTimestamp(entry.session)
    }))
    .sort((a, b) => {
      if (a.timestamp !== null && b.timestamp !== null) {
        return a.timestamp - b.timestamp
      }
      if (a.timestamp !== null) return -1
      if (b.timestamp !== null) return 1
      return b.originalIndex - a.originalIndex
    })

  let runningXP = 0
  const timeline = chronologicalSessions.map(({ session, counts, timestamp }, idx) => {
    const xp = getSafeXP(session)
    runningXP += xp
    const accuracy =
      counts.attempted > 0
        ? Math.round((counts.correct / counts.attempted) * 100)
        : null

    return {
      id: session.id || `session-${idx}`,
      order: idx + 1,
      subject: TOPICS.includes(session.subject) ? session.subject : 'Other',
      gameMode: session.game_mode,
      modeLabel: MODE_LABELS[session.game_mode] || session.game_mode || 'Sprint',
      presentedQuestions: counts.presented,
      attemptedQuestions: counts.attempted,
      totalQuestions: counts.presented,
      correctAnswers: counts.correct,
      incorrectAnswers: counts.incorrect,
      timedOutCount: counts.timedOut,
      skippedCount: counts.skipped,
      unansweredCount: counts.unanswered,
      hasDetailedOutcomes: counts.hasDetailedOutcomes,
      accuracy,
      xpEarned: xp,
      cumulativeXP: runningXP,
      durationSeconds: getSafeDuration(session),
      completedAt: session.completed_at || session.created_at || null,
      timestamp
    }
  })

  const scoredTimeline = timeline.filter(entry => entry.accuracy !== null)
  let accuracyTrend = null
  if (scoredTimeline.length >= 2) {
    const latest = scoredTimeline[scoredTimeline.length - 1]
    const previous = scoredTimeline[scoredTimeline.length - 2]
    const delta = latest.accuracy - previous.accuracy
    accuracyTrend = {
      delta,
      latestAccuracy: latest.accuracy,
      previousAccuracy: previous.accuracy,
      direction: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'
    }
  }

  // Badge eligibility strictly from real session outcomes & recorded engine badges
  const hasFlawlessSession = resolvedSessions.some(
    ({ counts }) =>
      counts.presented > 0 &&
      counts.correct === counts.presented &&
      counts.timedOut === 0 &&
      counts.skipped === 0 &&
      counts.unanswered === 0
  )
  const recordedSet = new Set(
    Array.isArray(recordedBadgeIds) ? recordedBadgeIds : []
  )

  const badges = BADGE_DEFINITIONS.map(def => {
    const earned =
      def.id === 'flawless'
        ? hasFlawlessSession || recordedSet.has('flawless')
        : recordedSet.has(def.id)

    return {
      ...def,
      earned
    }
  })

  return {
    overall: {
      totalGames,
      totalPresented,
      totalQuestionsAttempted,
      totalCorrect,
      totalIncorrect,
      totalTimedOut,
      totalSkipped,
      totalUnanswered,
      overallAccuracy,
      hasLegacySessions,
      totalXP,
      level,
      levelProgress,
      xpToNextLevel
    },
    topicPerformance,
    weakAreas: {
      weakTopics,
      attemptedCount: attemptedTopics.length,
      lowestAttempted: sortedAttempted[0] || null,
      unattemptedTopics
    },
    progress: {
      timeline,
      recentSessions: [...timeline].reverse(),
      accuracyTrend
    },
    badges,
    ignoredMalformedCount: ignoredCount
  }
}
