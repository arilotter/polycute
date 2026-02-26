/**
 * Theme toggle button
 */

import useStore from '../store/useStore'

export function ThemeToggle() {
  const theme = useStore((s) => s.theme)
  const toggleTheme = useStore((s) => s.toggleTheme)

  return (
    <button
      onClick={toggleTheme}
      className="absolute top-4 right-4 px-3 py-2 rounded-lg font-medium transition-colors"
      style={{
        backgroundColor: theme === 'dark' ? '#374151' : '#e5e7eb',
        color: theme === 'dark' ? '#e5e7eb' : '#1f2937',
      }}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  )
}
