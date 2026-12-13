import { useState } from 'react'
import { QUESTION_OUTCOMES } from '../../../engine/gameEngine'

const OPTION_LETTERS = ['A', 'B', 'C', 'D']

function BugMode({ question, feedback, onSubmit, onSkip }) {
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
        <span className="question-hint">Inspect the code carefully</span>
      </div>

      <h2 className="question-prompt">{question.prompt}</h2>

      {question.codeSnippet && (
        <div className="code-panel" aria-label="Code snippet to debug">
          <div className="code-panel-bar">
            <span>Code Snippet</span>
            <span>{question.topic}</span>
          </div>
          <pre className="code-snippet">
            <code>{question.codeSnippet}</code>
          </pre>
        </div>
      )}

      <div
        className="option-list"
        role="radiogroup"
        aria-label="Bug diagnosis choices"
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
              key={`${question.id}-bug-${index}`}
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
                <span className="option-tag option-tag-correct">Bug cause</span>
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
            Submit diagnosis
          </button>
        </div>
      )}
    </form>
  )
}

export default BugMode
