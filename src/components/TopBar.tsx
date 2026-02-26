/**
 * TopBar component
 * Shows active perspective and allows quick switching
 */

import { useMemo, useState } from 'react'
import useStore from '../store/useStore'
import { Button, Select, Panel } from './primitives'
import { Checkbox } from './primitives/Checkbox'

export function TopBar() {
  const scope = useStore((s) => s.scope)
  const people = useStore((s) => s.people)
  const setScope = useStore((s) => s.setScope)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)
  const toggleTheme = useStore((s) => s.toggleTheme)
  const theme = useStore((s) => s.theme)
  const debugMode = useStore((s) => s.debugMode)
  const toggleDebugMode = useStore((s) => s.toggleDebugMode)
  const addPerson = useStore((s) => s.addPerson)
  const addClaim = useStore((s) => s.addClaim)

  const [settingsOpen, setSettingsOpen] = useState(false)

  // Memoize people array to prevent re-renders
  const peopleArray = useMemo(() => {
    return Array.from(people.values()).sort((a, b) => {
      const aName = a.names[0] ?? ''
      const bName = b.names[0] ?? ''
      return aName.localeCompare(bName)
    })
  }, [people])

  // Get display text for current scope
  const scopeDisplay = useMemo(() => {
    if (scope.length === 0) {
      return 'everyone'
    }

    if (scope.length === 1 && scope[0]) {
      const person = people.get(scope[0])
      return person ? getPersonDisplayName(person.id) : 'unknown'
    }

    // Multi mode: show comma-separated names
    const names = scope
      .map((id) => {
        const person = people.get(id)
        return person ? getPersonDisplayName(person.id) : null
      })
      .filter((name): name is string => name !== null)

    return names.join(' + ')
  }, [scope, people, getPersonDisplayName])

  const handleWipeLocalStorage = () => {
    const confirmation = prompt('Type "im sure" to wipe all localStorage data:')
    if (confirmation === 'im sure') {
      localStorage.clear()
      alert('localStorage wiped! Reloading page...')
      window.location.reload()
    } else if (confirmation !== null) {
      alert('Confirmation text did not match. localStorage was not wiped.')
    }
  }

  const handleGenerateDummyData = () => {
    const names = [
      ['Alice', 'Alice Johnson'],
      ['Bob', 'Robert Smith'],
      ['Charlie', 'Charles Brown'],
      ['Diana', 'Diana Prince'],
      ['Eve', 'Evelyn Davis'],
      ['Frank', 'Franklin Miller'],
      ['Grace', 'Grace Hopper'],
      ['Henry', 'Henry Wilson'],
    ]

    const genderTypes = ['female', 'male', 'male', 'female', 'female', 'male', 'female', 'male']

    const personIds: string[] = []

    names.forEach(([name], index) => {
      if (!name) return
      const person = addPerson([name], genderTypes[index] ?? 'unknown')
      personIds.push(person.id)
    })

    if (personIds[0] && personIds[1]) {
      addClaim(personIds[0], personIds[0], personIds[1], 'friend', { mutual: true })
    }
    if (personIds[0] && personIds[2]) {
      addClaim(personIds[0], personIds[0], personIds[2], 'colleague', { mutual: true })
    }
    if (personIds[1] && personIds[3]) {
      addClaim(personIds[1], personIds[1], personIds[3], 'partner', { mutual: true })
    }
    if (personIds[2] && personIds[4]) {
      addClaim(personIds[2], personIds[2], personIds[4], 'mentor', { mutual: false })
    }
    if (personIds[3] && personIds[5]) {
      addClaim(personIds[3], personIds[3], personIds[5], 'sibling', { mutual: true })
    }
    if (personIds[4] && personIds[6]) {
      addClaim(personIds[4], personIds[4], personIds[6], 'friend', { mutual: true })
    }
    if (personIds[5] && personIds[7]) {
      addClaim(personIds[5], personIds[5], personIds[7], 'colleague', { mutual: true })
    }
    if (personIds[6] && personIds[0]) {
      addClaim(personIds[6], personIds[6], personIds[0], 'mentor', { mutual: false })
    }

    alert('Dummy data generated! Created 8 people with relationships.')
    setSettingsOpen(false)
  }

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
          <span>viewing:</span>
          <Select
            value={scope.length === 1 ? scope[0] : ''}
            onChange={(e) => {
              const value = e.target.value
              if (value === '') {
                setScope([])
              } else {
                setScope([value])
              }
            }}
          >
            <option value="">everyone</option>
            {peopleArray.map((person) => (
              <option key={person.id} value={person.id}>
                {getPersonDisplayName(person.id)}
              </option>
            ))}
          </Select>
          {scope.length > 1 && (
            <span style={{ opacity: 0.7 }}>({scopeDisplay})</span>
          )}
        </div>

        {/* Center */}
        <span style={{ fontWeight: 'bold' }}>polycute</span>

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

      {/* Settings Modal */}
      {settingsOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSettingsOpen(false)
            }
          }}
        >
          <Panel
            variant="bordered"
            style={{
              fontFamily: 'monospace',
              fontSize: '0.75rem',
              lineHeight: '1rem',
              width: '24rem',
            }}
          >
            <div style={{ padding: '1rem' }}>
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <div style={{ fontWeight: 'bold', fontSize: '1rem' }}>settings</div>
                <Button onClick={() => setSettingsOpen(false)}>close</Button>
              </div>

              {/* Debug mode toggle */}
              <div style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>debug mode</div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <Checkbox
                    checked={debugMode}
                    onChange={toggleDebugMode}
                    className="checkbox"
                  />
                  <span>show edge hitboxes</span>
                </label>
              </div>

              {/* Data management */}
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>data management</div>

                <Button
                  onClick={handleGenerateDummyData}
                  style={{ width: '100%', padding: '0.5rem', marginBottom: '0.5rem' }}
                >
                  generate dummy data
                </Button>

                <Button
                  variant="danger"
                  onClick={handleWipeLocalStorage}
                  style={{ width: '100%', padding: '0.5rem' }}
                >
                  wipe localStorage
                </Button>
                <div style={{ fontSize: '0.75rem', opacity: 0.7, marginTop: '0.25rem' }}>
                  warning: this will delete all data and reload the page
                </div>
              </div>
            </div>
          </Panel>
        </div>
      )}
    </>
  )
}
