// Self-contained (`claude plugin validate` refuses imports): keep in step with COLOR_IDS in
// hooks/looks.ts and BACKGROUND_IDS in hooks/scenes.ts.
export type Applied = {
  color: 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'purple' | 'pink' | 'off'
  background: 'dots' | 'contour' | 'ember'
}

declare module 'claude-code' {
  interface PluginState {
    'ctxline-desktop-themes': {
      // What this session shows; a failed save leaves it apart from $.store.
      applied: Applied
    }
  }
}
