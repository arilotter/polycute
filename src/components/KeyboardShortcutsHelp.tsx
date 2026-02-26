/**
 * Keyboard shortcuts help panel
 */

import { Button } from './primitives/Button'
import { Panel } from './primitives/Panel'
import { Text } from './primitives/Text'
import type { Shortcut } from '../hooks/useKeyboardShortcuts'

interface KeyboardShortcutsHelpProps {
  shortcuts: Shortcut[]
  onClose: () => void
}

export function KeyboardShortcutsHelp({ shortcuts, onClose }: KeyboardShortcutsHelpProps) {
  const formatKey = (shortcut: Shortcut): string => {
    const parts: string[] = []
    if (shortcut.ctrl) parts.push('Ctrl')
    if (shortcut.shift) parts.push('Shift')
    if (shortcut.alt) parts.push('Alt')
    if (shortcut.meta) parts.push('Meta')
    parts.push(shortcut.key)
    return parts.join(' + ')
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
      }}
      onClick={onClose}
    >
      <Panel
        variant="bordered"
        style={{
          padding: '1rem',
          minWidth: '400px',
          maxWidth: '600px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: '1rem', fontWeight: 'bold' }}>Keyboard Shortcuts</Text>
          <Button onClick={onClose}>close</Button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {shortcuts.map((shortcut, i) => (
            <div
              key={i}
              style={{
                display: 'grid',
                gridTemplateColumns: '140px 1fr',
                gap: '1rem',
                padding: '0.25rem 0',
              }}
            >
              <code
                style={{
                  fontFamily: 'monospace',
                  fontSize: '0.75rem',
                  color: 'var(--fgSubtle)',
                }}
              >
                {formatKey(shortcut)}
              </code>
              <Text style={{ fontSize: '0.75rem' }}>{shortcut.description}</Text>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}
