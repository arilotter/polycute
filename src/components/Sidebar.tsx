/**
 * Sidebar component
 * Shows people list with checkboxes for perspective selection
 */

import { useMemo } from 'react'
import useStore from '../store/useStore'

export function Sidebar() {
  const scope = useStore((s) => s.scope)
  const people = useStore((s) => s.people)
  const theme = useStore((s) => s.theme)
  const togglePerspective = useStore((s) => s.togglePerspective)
  const setScope = useStore((s) => s.setScope)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)

  // Memoize people array
  const peopleArray = useMemo(() => {
    return Array.from(people.values()).sort((a, b) => {
      const aName = a.names[0] ?? ''
      const bName = b.names[0] ?? ''
      return aName.localeCompare(bName)
    })
  }, [people])

  // Get selected person IDs
  const selectedIds = useMemo(() => {
    return new Set(scope)
  }, [scope])

  const handleSelectAll = () => {
    const allIds = Array.from(people.values()).map(p => p.id)
    setScope(allIds)
  }

  const handleDeselectAll = () => {
    setScope([])
  }

  return (
    <div
      className="absolute top-[33px] left-0 bottom-0 w-48 font-mono text-xs overflow-y-auto"
      style={{
        backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
        borderRight: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
        color: theme === 'dark' ? '#ffffff' : '#000000',
      }}
    >
      <div className="p-3 border-b" style={{
        borderColor: theme === 'dark' ? '#ffffff' : '#000000',
      }}>
        <div className="font-bold mb-2">perspectives</div>
        <div className="flex gap-2">
          <button
            onClick={handleSelectAll}
            className="px-2 py-0.5"
            style={{
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
            }}
          >
            all
          </button>
          <button
            onClick={handleDeselectAll}
            className="px-2 py-0.5"
            style={{
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
            }}
          >
            none
          </button>
        </div>
      </div>

      <div className="p-2">
        {peopleArray.map((person) => {
          const isSelected = selectedIds.has(person.id)
          const displayName = getPersonDisplayName(person.id)

          return (
            <label
              key={person.id}
              className="flex items-center gap-2 px-1 py-1 cursor-pointer hover:opacity-70"
            >
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => togglePerspective(person.id)}
                className="w-3 h-3"
              />
              <span className="flex-1 truncate">{displayName}</span>
            </label>
          )
        })}
      </div>
    </div>
  )
}
