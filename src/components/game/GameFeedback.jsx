import { QUESTION_OUTCOMES } from '../../engine/gameEngine'
import { GAME_MODES } from '../../engine/schema'

function GameFeedback({ question, feedback, timedOut, isLastQuestion, onNext }) {
  if (!feedback) return null

  const isSequence = question.mode === GAME_MODES.SEQUENCE
  const isSkipped = feedback.outcome === QUESTION_OUTCOMES.SKIPPED
  const isTimedOut =
    timedOut || feedback.outcome === QUESTION_OUTCOMES.TIMED_OUT

  const statusHeading = feedback.isCorrect
    ? 'Correct!'
    : isSkipped
      ? 'Skipped'
      : isTimedOut
        ? "Time's up"
        : 'Incorrect'

  const statusToneClass = feedback.isCorrect
    ? 'feedback-correct'
    : isSkipped || isTimedOut
      ? 'feedback-neutral'
      : 'feedback-incorrect'

  const correctLabel = !isSequence
    ? question.options[feedback.correctAnswer]
    : null

  const correctSequence =
    isSequence && Array.isArray(feedback.correctAnswer)
      ? feedback.correctAnswer.map(idx => question.options[idx])
      : []

  return (
    <section
      className={`game-feedback ${statusToneClass}`}
      aria-live="polite"
    >
      <div className="feedback-header">
        <div className="feedback-status">
          <span className="feedback-badge">{statusHeading}</span>
          {feedback.isCorrect ? (
            <span className="feedback-xp">
              +{feedback.pointsEarned} XP
              {feedback.multiplier > 1 ? ` · ${feedback.multiplier}x streak bonus` : ''}
            </span>
          ) : (
            <span className="feedback-xp">
              +0 XP · {isSkipped || isTimedOut ? 'Not counted in accuracy' : 'Streak reset'}
            </span>
          )}
        </div>
      </div>

      {!feedback.isCorrect && !isSequence && correctLabel && (
        <p className="feedback-correct-answer">
          <strong>Correct answer:</strong> {correctLabel}
        </p>
      )}

      {!feedback.isCorrect && isSequence && correctSequence.length > 0 && (
        <div className="feedback-correct-sequence">
          <strong>Correct sequence:</strong>
          <ol>
            {correctSequence.map((stepText, index) => (
              <li key={`${question.id}-correct-${index}`}>{stepText}</li>
            ))}
          </ol>
        </div>
      )}

      <p className="feedback-explanation">{feedback.explanation}</p>

      <div className="feedback-actions">
        <button
          type="button"
          className="game-primary-button"
          onClick={onNext}
        >
          {isLastQuestion ? 'View results' : 'Next question'}
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  )
}

export default GameFeedback
