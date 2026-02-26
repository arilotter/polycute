/**
 * Debug mode toggle button
 */

import useStore from '../store/useStore'

export function DebugToggle() {
  const debugMode = useStore((s) => s.debugMode)
  const theme = useStore((s) => s.theme)
  const toggleDebugMode = useStore((s) => s.toggleDebugMode)

  return (
    <button
      onClick={toggleDebugMode}
      className="absolute top-4 right-20 px-2 py-1 font-mono text-xs transition-colors"
      style={{
        backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
        color: theme === 'dark' ? '#ffffff' : '#000000',
        border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
        opacity: debugMode ? 1 : 0.5,
      }}
      title="Toggle debug mode (shows edge hitboxes)"
    >
      debug
    </button>
  )
}
