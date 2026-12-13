import { useEffect, useMemo, useRef, useState } from 'react'
import questionsData from '../../data/questions.json'
import {
  QUESTION_OUTCOMES,
  createGameSession,
  generateMasteryReport,
  submitAnswer
} from '../../engine/gameEngine'
import { GAME_MODES, validateQuestion } from '../../engine/schema'
import GameFeedback from './GameFeedback'
import GameHeader from './GameHeader'
import GameProgress from './GameProgress'
import GameResults from './GameResults'
import { MODE_META } from './gameConfig'
import BugMode from './modes/BugMode'
import SequenceMode from './modes/SequenceMode'
import SprintMode from './modes/SprintMode'
import './GameArena.css'

function GameArena({ subject, mode, player, onSessionComplete, onRetry, onExit }) {
  const modeMeta = MODE_META[mode] || MODE_META[GAME_MODES.SPRINT]
  const timeLimit = modeMeta.timeLimitSeconds

  const [session, setSession] = useState(() => {
    const validQuestions = questionsData.filter(validateQuestion)
    return createGameSession(validQuestions, {
      topic: subject,
      mode,
      limit: 10
    })
  })
  const [feedback, setFeedback] = useState(null)
  const [timedOut, setTimedOut] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const [timeLeft, setTimeLeft] = useState(timeLimit)
  const [durationSeconds, setDurationSeconds] = useState(0)
  const [saveStatus, setSaveStatus] = useState({ state: 'idle', message: '' })

  const remainingRef = useRef(timeLimit)
  const startedAtRef = useRef(null)
  const submittedIndexRef = useRef(-1)
  const hasSavedRef = useRef(false)
  const timeoutHandlerRef = useRef(null)

  const totalQuestions = session.questions.length
  const hasQuestions = totalQuestions > 0

  const activeQuestionIndex = feedback
    ? Math.max(0, session.history.length - 1)
    : session.currentIndex
  const currentQuestion = hasQuestions
    ? session.questions[activeQuestionIndex] || null
    : null

  const isTimerRunning =
    hasQuestions && !showResults && !feedback && !showExitConfirm

  useEffect(() => {
    startedAtRef.current = Date.now()
  }, [])

  async function persistCompletedSession(completedSession, elapsedSeconds) {
    if (hasSavedRef.current) return
    hasSavedRef.current = true

    if (!player?.id) {
      setSaveStatus({ state: 'guest', message: '' })
      return
    }

    const report = generateMasteryReport(completedSession)
    if (report.totalQuestions <= 0) return

    setSaveStatus({ state: 'saving', message: '' })

    try {
      const result = await onSessionComplete?.(
        {
          player_id: player.id,
          subject,
          game_mode: mode,
          total_questions: report.totalQuestions,
          correct_answers: report.correctCount,
          xp_earned: report.totalXP,
          duration_seconds: elapsedSeconds
        },
        report
      )

      if (result?.success) {
        setSaveStatus({
          state: result.offline ? 'offline' : 'saved',
          message: ''
        })
      } else {
        setSaveStatus({
          state: 'error',
          message: result?.error || 'Could not save session.'
        })
      }
    } catch (error) {
      setSaveStatus({
        state: 'error',
        message: error?.message || 'Could not save session.'
      })
    }
  }

  function processSubmission(userAnswer, submissionType = 'submitted') {
    if (
      !hasQuestions ||
      session.isComplete ||
      feedback ||
      submittedIndexRef.current === session.currentIndex
    ) {
      return
    }

    submittedIndexRef.current = session.currentIndex
    const isTimeout = submissionType === QUESTION_OUTCOMES.TIMED_OUT
    const isSkip = submissionType === QUESTION_OUTCOMES.SKIPPED
    const secondsLeft = isTimeout || isSkip ? 0 : remainingRef.current

    const submitOptions = isSkip
      ? { outcome: QUESTION_OUTCOMES.SKIPPED }
      : isTimeout
        ? { outcome: QUESTION_OUTCOMES.TIMED_OUT }
        : {}

    const { nextSession, feedback: answerFeedback } = submitAnswer(
      session,
      isTimeout || isSkip ? null : userAnswer,
      secondsLeft,
      submitOptions
    )

    setSession(nextSession)
    setTimedOut(isTimeout)
    setFeedback(answerFeedback)

    if (nextSession.isComplete) {
      const elapsed = startedAtRef.current
        ? Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000))
        : 0
      setDurationSeconds(elapsed)
      persistCompletedSession(nextSession, elapsed)
    }
  }

  useEffect(() => {
    timeoutHandlerRef.current = () => {
      processSubmission(null, QUESTION_OUTCOMES.TIMED_OUT)
    }
  })

  useEffect(() => {
    if (!isTimerRunning) return undefined

    const deadline = Date.now() + remainingRef.current * 1000
    const intervalId = window.setInterval(() => {
      const nextLeft = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      remainingRef.current = nextLeft
      setTimeLeft(nextLeft)

      if (nextLeft <= 0) {
        window.clearInterval(intervalId)
        timeoutHandlerRef.current?.()
      }
    }, 250)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [isTimerRunning])

  function handleNextQuestion() {
    if (session.isComplete) {
      setFeedback(null)
      setTimedOut(false)
      setShowResults(true)
      return
    }

    remainingRef.current = timeLimit
    setTimeLeft(timeLimit)
    setFeedback(null)
    setTimedOut(false)
  }

  function handleRequestExit() {
    if (!hasQuestions || showResults || session.isComplete) {
      onExit?.()
      return
    }
    setShowExitConfirm(true)
  }

  const masteryReport = useMemo(
    () => (showResults ? generateMasteryReport(session) : null),
    [session, showResults]
  )

  if (!hasQuestions) {
    return (
      <div className="arena-shell">
        <main className="arena-main">
          <section className="arena-empty-card" aria-labelledby="empty-arena-heading">
            <div className="game-hud-badges">
              <span className="hud-pill hud-pill-topic">{subject}</span>
              <span className="hud-pill hud-pill-mode">{modeMeta.title}</span>
            </div>
            <h1 id="empty-arena-heading">No challenges available</h1>
            <p>
              There are currently no questions matching{' '}
              <strong>{subject}</strong> in <strong>{modeMeta.title}</strong>.
            </p>
            <button
              type="button"
              className="game-primary-button"
              onClick={onExit}
            >
              Back to dashboard
            </button>
          </section>
        </main>
      </div>
    )
  }

  if (showResults && masteryReport) {
    return (
      <div className="arena-shell">
        <main className="arena-main">
          <GameResults
            subject={subject}
            modeTitle={modeMeta.title}
            session={session}
            report={masteryReport}
            durationSeconds={durationSeconds}
            saveStatus={saveStatus}
            onRetry={onRetry}
            onExit={onExit}
          />
        </main>
      </div>
    )
  }

  return (
    <div className="arena-shell">
      <main className="arena-main">
        <GameHeader
          subject={subject}
          modeTitle={modeMeta.title}
          modeBadge={modeMeta.badge}
          currentNumber={activeQuestionIndex + 1}
          totalQuestions={totalQuestions}
          timeLeft={timeLeft}
          timeLimit={timeLimit}
          score={session.score}
          streak={session.streak}
          isPaused={Boolean(feedback) || showExitConfirm}
          showExitConfirm={showExitConfirm}
          onRequestExit={handleRequestExit}
          onCancelExit={() => setShowExitConfirm(false)}
          onConfirmExit={() => onExit?.()}
        />

        <GameProgress
          currentNumber={activeQuestionIndex + 1}
          totalQuestions={totalQuestions}
          answeredCount={session.history.length}
        />

        <section className="arena-stage-card" aria-label="Active challenge">
          <p className="mode-instruction">{modeMeta.instruction}</p>

          {currentQuestion && currentQuestion.mode === GAME_MODES.SPRINT && (
            <SprintMode
              key={currentQuestion.id}
              question={currentQuestion}
              feedback={feedback}
              onSubmit={answer => processSubmission(answer, 'submitted')}
              onSkip={() => processSubmission(null, QUESTION_OUTCOMES.SKIPPED)}
            />
          )}

          {currentQuestion && currentQuestion.mode === GAME_MODES.BUG && (
            <BugMode
              key={currentQuestion.id}
              question={currentQuestion}
              feedback={feedback}
              onSubmit={answer => processSubmission(answer, 'submitted')}
              onSkip={() => processSubmission(null, QUESTION_OUTCOMES.SKIPPED)}
            />
          )}

          {currentQuestion && currentQuestion.mode === GAME_MODES.SEQUENCE && (
            <SequenceMode
              key={currentQuestion.id}
              question={currentQuestion}
              feedback={feedback}
              onSubmit={order => processSubmission(order, 'submitted')}
              onSkip={() => processSubmission(null, QUESTION_OUTCOMES.SKIPPED)}
            />
          )}

          {currentQuestion && (
            <GameFeedback
              question={currentQuestion}
              feedback={feedback}
              timedOut={timedOut}
              isLastQuestion={session.isComplete}
              onNext={handleNextQuestion}
            />
          )}
        </section>
      </main>
    </div>
  )
}

export default GameArena
