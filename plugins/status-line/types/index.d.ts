declare module 'claude-code' {
  interface PluginState {
    'status-line': {
      /** The status line as drawn, with SGR colours; null until the first build. */
      line: Shaped<string | null>
    }
  }
}
