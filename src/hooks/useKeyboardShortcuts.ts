/**
 * Keyboard shortcuts hook
 * Centralized keyboard event handling for the application
 */

import { useEffect } from 'react'

export type ShortcutHandler = (e: KeyboardEvent) => void

export interface Shortcut {
  key: string
  ctrl?: boolean
  shift?: boolean
  alt?: boolean
  meta?: boolean
  handler: ShortcutHandler
  description: string
}

export function useKeyboardShortcuts(shortcuts: Shortcut[], enabled = true) {
  useEffect(() => {
    if (!enabled) return

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't fire shortcuts when typing in input fields (except Escape)
      const target = e.target as HTMLElement
      const isTyping = target.tagName === 'INPUT' ||
                       target.tagName === 'TEXTAREA' ||
                       target.tagName === 'SELECT' ||
                       target.isContentEditable

      // Allow Escape to work even in input fields
      if (isTyping && e.key !== 'Escape') {
        return
      }

      for (const shortcut of shortcuts) {
        const keyMatches = e.key.toLowerCase() === shortcut.key.toLowerCase()
        const ctrlMatches = shortcut.ctrl ? e.ctrlKey || e.metaKey : !e.ctrlKey && !e.metaKey
        const shiftMatches = shortcut.shift ? e.shiftKey : !e.shiftKey
        const altMatches = shortcut.alt ? e.altKey : !e.altKey
        const metaMatches = shortcut.meta ? e.metaKey : true

        if (keyMatches && ctrlMatches && shiftMatches && altMatches && metaMatches) {
          e.preventDefault()
          shortcut.handler(e)
          break
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [shortcuts, enabled])
}

// Global shortcuts registry for help display
export const GLOBAL_SHORTCUTS: Shortcut[] = [
  {
    key: 'Escape',
    description: 'Close panels and menus',
    handler: () => {},
  },
  {
    key: '?',
    shift: true,
    description: 'Show keyboard shortcuts',
    handler: () => {},
  },
  {
    key: 's',
    description: 'Toggle settings',
    handler: () => {},
  },
  {
    key: 'd',
    description: 'Toggle debug mode',
    handler: () => {},
  },
  {
    key: 't',
    description: 'Toggle theme',
    handler: () => {},
  },
  {
    key: 'i',
    description: 'Enter interview mode',
    handler: () => {},
  },
  {
    key: 'Delete',
    description: 'Delete selected item',
    handler: () => {},
  },
  {
    key: 'z',
    ctrl: true,
    description: 'Undo',
    handler: () => {},
  },
  {
    key: 'z',
    ctrl: true,
    shift: true,
    description: 'Redo',
    handler: () => {},
  },
]
