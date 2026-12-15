import type { Register } from 'claude-code'

import { registerDoneSound } from './done-sound'
import { registerNoPush } from './no-push'
import { registerPromptDate } from './prompt-date'
import { registerToolWeight } from './tool-weight'

// One hooks module per plugin: each helper lives in its own file and registers its hooks here
export const register: Register = (on, options) => {
  registerNoPush(on, options)
  registerPromptDate(on, options)
  registerDoneSound(on, options)
  registerToolWeight(on, options)
}
