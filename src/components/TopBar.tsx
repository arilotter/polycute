/**
 * TopBar component
 * Shows active perspective and allows quick switching
 */

import { useMemo, useState } from 'react'
import useStore from '../store/useStore'
import { Button, Dropdown } from './primitives'
import { SettingsPanel } from './SettingsPanel'

export function TopBar() {
  const people = useStore((s) => s.people)
  const editPerspectiveId = useStore((s) => s.editPerspectiveId)
  const setEditPerspective = useStore((s) => s.setEditPerspective)
  const setScope = useStore((s) => s.setScope)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)
  const toggleTheme = useStore((s) => s.toggleTheme)
  const theme = useStore((s) => s.theme)

  const [settingsOpen, setSettingsOpen] = useState(false)

  const peopleArray = useMemo(() => {
    return Array.from(people.values()).sort((a, b) => {
      const aName = a.names[0] ?? ''
      const bName = b.names[0] ?? ''
      return aName.localeCompare(bName)
    })
  }, [people])

  return (
    <>
      <div
        className="panel"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          padding: '0.5rem 0.75rem',
          fontSize: '0.75rem',
          lineHeight: '1rem',
          fontFamily: 'monospace',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--border)',
        }}
      >
        {/* Left side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span>edit as:</span>
          <Dropdown
            value={editPerspectiveId ?? ''}
            onChange={(value) => {
              setEditPerspective(value)
              setScope([value])
              window.dispatchEvent(new CustomEvent('polycute:locate-node', { detail: { personId: value } }))
            }}
            options={
              peopleArray.map(p => ({
                value: p.id,
                label: getPersonDisplayName(p.id)
              }))}
          />
        </div>

        {/* Center: title */}
        <span style={{ fontWeight: 'bold' }}>{">w< ⊹₊˚‧︵‿₊୨ polycute ୧₊‿︵‧˚₊⊹ >w<"}</span>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Button
            onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? 'light' : 'dark'}
          </Button>
          <Button onClick={() => setSettingsOpen(true)} title="Open settings">
            settings
          </Button>
        </div>
      </div>

      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
    </>
  )
}
