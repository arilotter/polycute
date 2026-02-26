/**
 * Theme system
 * Single source of truth for colors and theme values
 */

export const themes = {
  dark: {
    bg: '#000000',
    fg: '#ffffff',
    border: '#ffffff',
    bgSubtle: '#111111',
    fgSubtle: '#888888',
    danger: '#ff0000',
  },
  light: {
    bg: '#ffffff',
    fg: '#000000',
    border: '#000000',
    bgSubtle: '#f5f5f5',
    fgSubtle: '#666666',
    danger: '#ff0000',
  },
} as const

export type Theme = typeof themes.dark
export type ThemeMode = keyof typeof themes

/**
 * Inject theme CSS variables into document root
 */
export function injectThemeVars(mode: ThemeMode): void {
  const theme = themes[mode]
  const root = document.documentElement

  Object.entries(theme).forEach(([key, value]) => {
    root.style.setProperty(`--${key}`, value)
  })
}
