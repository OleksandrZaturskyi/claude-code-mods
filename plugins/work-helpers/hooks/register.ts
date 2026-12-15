import type { Register } from 'claude-code'

import { registerDoneSound } from './done-sound'
import { registerNoPush } from './no-push'
import { registerPromptDate } from './prompt-date'
import { registerToolWeight } from './tool-weight'

// One hooks module per plugin: each helper lives in its own file and is switched on by its userConfig field
// (plugin.json; /config or `claude plugin configure work-helpers` changes them, and a change reloads the module)
export const register: Register = (on, options) => {
  if (options.noPush !== false) registerNoPush(on, options)
  if (options.promptDate !== false) registerPromptDate(on, options)
  if (options.doneSound !== false) registerDoneSound(on, options)
  if (options.toolWeight !== false) registerToolWeight(on, options)
}
