import { GAME_MODES } from '../../engine/schema.js'

export const MODE_META = {
  [GAME_MODES.SPRINT]: {
    id: GAME_MODES.SPRINT,
    title: 'Concept Sprint',
    badge: 'Timed MCQ',
    timeLimitSeconds: 20,
    instruction: 'Select the best answer before time runs out.'
  },
  [GAME_MODES.BUG]: {
    id: GAME_MODES.BUG,
    title: 'Spot the Bug',
    badge: 'Debugging',
    timeLimitSeconds: 30,
    instruction: 'Inspect the code snippet and identify what causes the bug.'
  },
  [GAME_MODES.SEQUENCE]: {
    id: GAME_MODES.SEQUENCE,
    title: 'Logic Sequence Builder',
    badge: 'Ordering',
    timeLimitSeconds: 35,
    instruction: 'Arrange all steps into the correct execution order.'
  }
}

export function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safeSeconds / 60)
  const seconds = safeSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}
