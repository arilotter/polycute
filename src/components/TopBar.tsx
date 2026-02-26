/**
 * TopBar component
 * Shows active perspective and allows quick switching
 */

import { useMemo, useState } from 'react'
import useStore from '../store/useStore'

export function TopBar() {
  const scope = useStore((s) => s.scope)
  const people = useStore((s) => s.people)
  const theme = useStore((s) => s.theme)
  const setScope = useStore((s) => s.setScope)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)
  const toggleTheme = useStore((s) => s.toggleTheme)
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
        className="absolute top-0 left-0 right-0 px-3 py-2 font-mono text-xs flex items-center justify-between"
        style={{
          backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
          borderBottom: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
          color: theme === 'dark' ? '#ffffff' : '#000000',
        }}
      >
        {/* Left side */}
        <div className="flex items-center gap-3">
          <span>viewing:</span>
          <select
            value={scope.length === 1 ? scope[0] : ''}
            onChange={(e) => {
              const value = e.target.value
              if (value === '') {
                setScope([])
              } else {
                setScope([value])
              }
            }}
            className="px-2 py-0.5 font-mono text-xs"
            style={{
              backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
              color: theme === 'dark' ? '#ffffff' : '#000000',
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
            }}
          >
            <option value="">everyone</option>
            {peopleArray.map((person) => (
              <option key={person.id} value={person.id}>
                {getPersonDisplayName(person.id)}
              </option>
            ))}
          </select>
          {scope.length > 1 && (
            <span className="opacity-70">({scopeDisplay})</span>
          )}
        </div>

{/* Center */ }
          <span className="font-bold">polycute</span>


        {/* Right side */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="px-2 py-1 font-mono text-xs"
            style={{
              backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
              color: theme === 'dark' ? '#ffffff' : '#000000',
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
            }}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? 'light' : 'dark'}
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="px-2 py-1 font-mono text-xs"
            style={{
              backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
              color: theme === 'dark' ? '#ffffff' : '#000000',
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
            }}
            title="Open settings"
          >
            settings
          </button>
        </div>
      </div>

      {/* Settings Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSettingsOpen(false)
            }
          }}
        >
          <div
            className="font-mono text-xs w-96"
            style={{
              backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
              border: `2px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
              color: theme === 'dark' ? '#ffffff' : '#000000',
            }}
          >
            <div className="p-4">
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="font-bold text-base">settings</div>
                <button
                  onClick={() => setSettingsOpen(false)}
                  className="px-2 py-1"
                  style={{
                    border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
                  }}
                >
                  close
                </button>
              </div>

              {/* Debug mode toggle */}
              <div className="mb-4 pb-4" style={{
                borderBottom: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
              }}>
                <div className="font-bold mb-2">debug mode</div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={debugMode}
                    onChange={toggleDebugMode}
                    className="w-3 h-3"
                  />
                  <span>show edge hitboxes</span>
                </label>
              </div>

              {/* Data management */}
              <div className="mb-4">
                <div className="font-bold mb-2">data management</div>

                <button
                  onClick={handleGenerateDummyData}
                  className="w-full px-2 py-2 mb-2"
                  style={{
                    border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
                  }}
                >
                  generate dummy data
                </button>

                <button
                  onClick={handleWipeLocalStorage}
                  className="w-full px-2 py-2"
                  style={{
                    border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
                    color: '#ff0000',
                    borderColor: '#ff0000',
                  }}
                >
                  wipe localStorage
                </button>
                <div className="text-xs opacity-70 mt-1">
                  warning: this will delete all data and reload the page
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
