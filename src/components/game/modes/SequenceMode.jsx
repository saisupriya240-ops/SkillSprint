import { useState } from 'react'
import { QUESTION_OUTCOMES } from '../../../engine/gameEngine'

function buildInitialOrder(question) {
  if (Array.isArray(question.shuffledSequence) && question.shuffledSequence.length > 0) {
    return question.shuffledSequence
  }
  return question.options.map((text, originalIdx) => ({ text, originalIdx }))
}

function SequenceMode({ question, feedback, onSubmit, onSkip }) {
  const [orderedSteps, setOrderedSteps] = useState(() => buildInitialOrder(question))
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)
  const isLocked = Boolean(feedback)
  const wasSubmitted =
    isLocked &&
    (feedback.outcome === QUESTION_OUTCOMES.CORRECT ||
      feedback.outcome === QUESTION_OUTCOMES.INCORRECT)

  function moveStep(fromIndex, toIndex) {
    if (isLocked) return
    if (toIndex < 0 || toIndex >= orderedSteps.length || fromIndex === toIndex) {
      return
    }

    setOrderedSteps(prev => {
      const next = [...prev]
      const [moved] = next.splice(fromIndex, 1)
      next.splice(toIndex, 0, moved)
      return next
    })
  }

  function handleDragStart(event, index) {
    if (isLocked) return
    setDraggedIndex(index)
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(index))
  }

  function handleDragOver(event, index) {
    if (isLocked) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (dragOverIndex !== index) {
      setDragOverIndex(index)
    }
  }

  function handleDrop(event, targetIndex) {
    if (isLocked) return
    event.preventDefault()

    const sourceIndex =
      draggedIndex !== null
        ? draggedIndex
        : Number.parseInt(event.dataTransfer.getData('text/plain'), 10)

    if (!Number.isNaN(sourceIndex)) {
      moveStep(sourceIndex, targetIndex)
    }

    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  function handleDragEnd() {
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (isLocked) return
    const submittedOrder = orderedSteps.map(step => step.originalIdx)
    onSubmit(submittedOrder)
  }

  return (
    <form className="mode-stage" onSubmit={handleSubmit}>
      <div className="question-meta">
        <span className="question-subtopic">{question.subtopic}</span>
        <span className="question-hint">
          Drag steps or use the arrow buttons to set the order
        </span>
      </div>

      <h2 className="question-prompt">{question.prompt}</h2>

      <ol className="sequence-list" aria-label="Ordered steps">
        {orderedSteps.map((step, index) => {
          const isPositionCorrect =
            wasSubmitted &&
            Array.isArray(feedback.correctAnswer) &&
            feedback.correctAnswer[index] === step.originalIdx

          const statusClass = wasSubmitted
            ? isPositionCorrect
              ? 'sequence-step-correct'
              : 'sequence-step-incorrect'
            : dragOverIndex === index && draggedIndex !== index
              ? 'sequence-step-drop-target'
              : draggedIndex === index
                ? 'sequence-step-dragging'
                : ''

          return (
            <li
              key={`${question.id}-step-${step.originalIdx}`}
              className={`sequence-step ${statusClass}`}
              draggable={!isLocked}
              onDragStart={event => handleDragStart(event, index)}
              onDragOver={event => handleDragOver(event, index)}
              onDrop={event => handleDrop(event, index)}
              onDragEnd={handleDragEnd}
            >
              <span className="sequence-number" aria-hidden="true">
                {index + 1}
              </span>

              <span className="sequence-text">{step.text}</span>

              {wasSubmitted ? (
                <span
                  className={`option-tag ${
                    isPositionCorrect ? 'option-tag-correct' : 'option-tag-wrong'
                  }`}
                >
                  {isPositionCorrect ? 'Right spot' : 'Wrong spot'}
                </span>
              ) : isLocked ? (
                <span className="option-tag">Not submitted</span>
              ) : (
                <div className="sequence-controls">
                  <button
                    type="button"
                    className="sequence-move-button"
                    onClick={() => moveStep(index, index - 1)}
                    disabled={index === 0}
                    aria-label={`Move step "${step.text}" up`}
                    title="Move up"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="sequence-move-button"
                    onClick={() => moveStep(index, index + 1)}
                    disabled={index === orderedSteps.length - 1}
                    aria-label={`Move step "${step.text}" down`}
                    title="Move down"
                  >
                    ↓
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ol>

      {!isLocked && (
        <div className="mode-actions">
          <button
            type="button"
            className="game-secondary-button"
            onClick={onSkip}
          >
            Skip question
          </button>
          <button type="submit" className="game-primary-button">
            Submit sequence
          </button>
        </div>
      )}
    </form>
  )
}

export default SequenceMode
