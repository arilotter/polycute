/**
 * ContextMenu component
 * Displays right-click menu at cursor position
 */

import { useEffect, useRef } from 'react'
import useStore from '../store/useStore'

export function ContextMenu() {
  const contextMenu = useStore((s) => s.contextMenu)
  const theme = useStore((s) => s.theme)
  const setContextMenu = useStore((s) => s.setContextMenu)
  const setDetailPanel = useStore((s) => s.setDetailPanel)
  const setInteractionMode = useStore((s) => s.setInteractionMode)
  const deletePerson = useStore((s) => s.deletePerson)
  const deleteClaim = useStore((s) => s.deleteClaim)
  const setScope = useStore((s) => s.setScope)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)

  const menuRef = useRef<HTMLDivElement>(null)

  // Handle click outside
  useEffect(() => {
    if (!contextMenu) return

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu(null)
      }
    }

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setContextMenu(null)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [contextMenu, setContextMenu])

  if (!contextMenu) return null

  // Calculate position, clamping to viewport
  const menuWidth = 150
  const menuHeight = 150 // Estimate
  let x = contextMenu.x
  let y = contextMenu.y

  if (x + menuWidth > window.innerWidth) {
    x = window.innerWidth - menuWidth - 10
  }
  if (y + menuHeight > window.innerHeight) {
    y = window.innerHeight - menuHeight - 10
  }

  const handleAction = (action: () => void) => {
    action()
    setContextMenu(null)
  }

  // Node menu
  if (contextMenu.target.kind === 'node') {
    const personId = contextMenu.target.personId
    const displayName = getPersonDisplayName(personId)

    return (
      <div
        ref={menuRef}
        className="fixed font-mono text-xs z-50"
        style={{
          left: `${x}px`,
          top: `${y}px`,
          backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
          border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
          color: theme === 'dark' ? '#ffffff' : '#000000',
        }}
      >
        <div className="py-1">
          <button
            className="w-full text-left px-3 py-1 hover:opacity-70"
            onClick={() => handleAction(() => {
              setDetailPanel({ kind: 'person', id: personId })
            })}
          >
            view details
          </button>
          <button
            className="w-full text-left px-3 py-1 hover:opacity-70"
            onClick={() => handleAction(() => {
              // Enter adding-relationship mode with empty type (panel will show type selector)
              setInteractionMode({ kind: 'adding-relationship', sourceId: personId, type: '', mutual: false })
            })}
          >
            add relationship
          </button>
          <button
            className="w-full text-left px-3 py-1 hover:opacity-70"
            onClick={() => handleAction(() => {
              const newName = prompt(`rename ${displayName}:`, displayName)
              if (newName && newName.trim()) {
                const store = useStore.getState()
                const person = store.people.get(personId)
                if (person) {
                  const names = [...person.names]
                  names[0] = newName.trim()
                  store.updatePerson(personId, { names })
                }
              }
            })}
          >
            rename
          </button>
          <div className="border-t my-1" style={{ borderColor: theme === 'dark' ? '#ffffff' : '#000000' }} />
          <button
            className="w-full text-left px-3 py-1 hover:opacity-70"
            onClick={() => handleAction(() => {
              const confirmed = confirm(`delete ${displayName}? this will also delete all associated claims.`)
              if (confirmed) {
                deletePerson(personId)
              }
            })}
          >
            delete
          </button>
        </div>
      </div>
    )
  }

  // Edge menu
  if (contextMenu.target.kind === 'edge') {
    const claimId = contextMenu.target.claimId

    return (
      <div
        ref={menuRef}
        className="fixed font-mono text-xs z-50"
        style={{
          left: `${x}px`,
          top: `${y}px`,
          backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
          border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
          color: theme === 'dark' ? '#ffffff' : '#000000',
        }}
      >
        <div className="py-1">
          <button
            className="w-full text-left px-3 py-1 hover:opacity-70"
            onClick={() => handleAction(() => {
              setDetailPanel({ kind: 'claim', id: claimId })
            })}
          >
            view details
          </button>
          <button
            className="w-full text-left px-3 py-1 hover:opacity-70"
            onClick={() => handleAction(() => {
              const newType = prompt('change type to:')
              if (newType && newType.trim()) {
                const store = useStore.getState()
                store.updateClaim(claimId, { type: newType.trim() })
              }
            })}
          >
            change type
          </button>
          <div className="border-t my-1" style={{ borderColor: theme === 'dark' ? '#ffffff' : '#000000' }} />
          <button
            className="w-full text-left px-3 py-1 hover:opacity-70"
            onClick={() => handleAction(() => {
              deleteClaim(claimId)
            })}
          >
            delete
          </button>
        </div>
      </div>
    )
  }

  // Background menu
  return (
    <div
      ref={menuRef}
      className="fixed font-mono text-xs z-50"
      style={{
        left: `${x}px`,
        top: `${y}px`,
        backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
        border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
        color: theme === 'dark' ? '#ffffff' : '#000000',
      }}
    >
      <div className="py-1">
        <button
          className="w-full text-left px-3 py-1 hover:opacity-70"
          onClick={() => handleAction(() => {
            const name = prompt('person name:')
            if (name && name.trim()) {
              const genderType = prompt('gender type:', 'unknown')
              const store = useStore.getState()
              store.addPerson([name.trim()], genderType?.trim() ?? 'unknown')
            }
          })}
        >
          add person
        </button>
        <button
          className="w-full text-left px-3 py-1 hover:opacity-70"
          onClick={() => handleAction(() => {
            setScope([])
          })}
        >
          reset view
        </button>
      </div>
    </div>
  )
}
