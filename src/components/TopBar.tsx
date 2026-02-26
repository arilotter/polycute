/**
 * TopBar component
 * Shows active perspective and allows quick switching
 */

import { useMemo } from 'react'
import useStore from '../store/useStore'

export function TopBar() {
  const scope = useStore((s) => s.scope)
  const people = useStore((s) => s.people)
  const theme = useStore((s) => s.theme)
  const setScope = useStore((s) => s.setScope)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)

  // Memoize people array to prevent re-renders
  const peopleArray = useMemo(() => {
    return Array.from(people.values()).sort((a, b) =>
      a.names[0].localeCompare(b.names[0])
    )
  }, [people])

  // Get display text for current scope
  const scopeDisplay = useMemo(() => {
    if (scope.mode === 'omniscient') {
      return 'everyone'
    }

    const ids = scope.perspectiveIds ?? []
    if (ids.length === 0) {
      return 'everyone'
    }

    if (ids.length === 1) {
      const person = people.get(ids[0])
      return person ? getPersonDisplayName(person.id) : 'unknown'
    }

    // Multi mode: show comma-separated names
    const names = ids
      .map((id) => {
        const person = people.get(id)
        return person ? getPersonDisplayName(person.id) : null
      })
      .filter(Boolean)

    return names.join(' + ')
  }, [scope, people, getPersonDisplayName])

  return (
    <div
      className="absolute top-0 left-0 right-0 px-3 py-2 font-mono text-xs flex items-center gap-3"
      style={{
        backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
        borderBottom: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
        color: theme === 'dark' ? '#ffffff' : '#000000',
      }}
    >
      <span>viewing:</span>
      <select
        value={scope.mode === 'single' ? scope.perspectiveIds?.[0] ?? '' : ''}
        onChange={(e) => {
          const value = e.target.value
          if (value === '') {
            setScope({ mode: 'omniscient' })
          } else {
            setScope({ mode: 'single', perspectiveIds: [value] })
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
      {scope.mode !== 'omniscient' && scope.mode !== 'single' && (
        <span className="opacity-70">({scopeDisplay})</span>
      )}
    </div>
  )
}
