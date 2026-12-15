declare module 'claude-code' {
  interface PluginState {
    'context-line': {
      /** The row drawn under the status line; null until the first estimate. */
      line: Shaped<string | null>
    }
  }
}
