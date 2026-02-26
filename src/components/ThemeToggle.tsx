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
      className="absolute top-4 right-4 px-2 py-1 font-mono text-xs transition-colors"
      style={{
        backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
        color: theme === 'dark' ? '#ffffff' : '#000000',
        border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
      }}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? 'light' : 'dark'}
    </button>
  )
}
