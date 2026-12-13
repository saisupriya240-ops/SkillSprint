import { useState } from 'react'
import { QUESTION_OUTCOMES } from '../../../engine/gameEngine'

const OPTION_LETTERS = ['A', 'B', 'C', 'D']

function SprintMode({ question, feedback, onSubmit, onSkip }) {
  const [selectedIndex, setSelectedIndex] = useState(null)
  const isLocked = Boolean(feedback)
  const wasSubmittedIncorrect =
    isLocked && feedback.outcome === QUESTION_OUTCOMES.INCORRECT

  function handleSubmit(event) {
    event.preventDefault()
    if (isLocked || selectedIndex === null) return
    onSubmit(selectedIndex)
  }

  return (
    <form className="mode-stage" onSubmit={handleSubmit}>
      <div className="question-meta">
        <span className="question-subtopic">{question.subtopic}</span>
      </div>

      <h2 className="question-prompt">{question.prompt}</h2>

      {question.codeSnippet && (
        <pre className="code-snippet">
          <code>{question.codeSnippet}</code>
        </pre>
      )}

      <div
        className="option-list"
        role="radiogroup"
        aria-label="Answer choices"
      >
        {question.options.map((option, index) => {
          const isSelected = selectedIndex === index
          const isCorrectOption = isLocked && feedback.correctAnswer === index
          const isWrongSelection = wasSubmittedIncorrect && isSelected

          const stateClass = isCorrectOption
            ? 'option-correct'
            : isWrongSelection
              ? 'option-incorrect'
              : isSelected && !isLocked
                ? 'option-selected'
                : ''

          return (
            <button
              key={`${question.id}-opt-${index}`}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={isLocked}
              className={`option-button ${stateClass}`}
              onClick={() => setSelectedIndex(index)}
            >
              <span className="option-key" aria-hidden="true">
                {OPTION_LETTERS[index] || index + 1}
              </span>
              <span className="option-text">{option}</span>
              {isCorrectOption && (
                <span className="option-tag option-tag-correct">Correct</span>
              )}
              {isWrongSelection && (
                <span className="option-tag option-tag-wrong">Your pick</span>
              )}
            </button>
          )
        })}
      </div>

      {!isLocked && (
        <div className="mode-actions">
          <button
            type="button"
            className="game-secondary-button"
            onClick={onSkip}
          >
            Skip question
          </button>
          <button
            type="submit"
            className="game-primary-button"
            disabled={selectedIndex === null}
          >
            Submit answer
          </button>
        </div>
      )}
    </form>
  )
}

export default SprintMode
