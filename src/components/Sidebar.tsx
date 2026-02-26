/**
 * Sidebar component
 * Shows people list with checkboxes for perspective selection
 */

import { useMemo } from 'react'
import useStore from '../store/useStore'
import { Button, Panel } from './primitives'

export function Sidebar() {
  const scope = useStore((s) => s.scope)
  const people = useStore((s) => s.people)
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
    <Panel
      className="absolute top-[33px] left-0 bottom-0 w-48 font-mono text-xs overflow-y-auto"
      style={{
        borderRight: '1px solid var(--border)',
        borderTop: 'none',
        borderBottom: 'none',
        borderLeft: 'none',
      }}
    >
      <div className="p-3 divider border-b">
        <div className="font-bold mb-2">perspectives</div>
        <div className="flex gap-2">
          <Button onClick={handleSelectAll}>
            all
          </Button>
          <Button onClick={handleDeselectAll}>
            none
          </Button>
        </div>
      </div>

      <div className="p-2">
        {peopleArray.map((person) => {
          const isSelected = selectedIds.has(person.id)
          const displayName = getPersonDisplayName(person.id)

          return (
            <label
              key={person.id}
              className="label flex items-center gap-2 px-1 py-1 cursor-pointer hover:opacity-70"
            >
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => togglePerspective(person.id)}
                className="checkbox"
              />
              <span className="flex-1 truncate">{displayName}</span>
            </label>
          )
        })}
      </div>
    </Panel>
  )
}
