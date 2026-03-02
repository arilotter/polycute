/**
 * ContextMenu component
 * Displays right-click menu at cursor position
 */

import { useEffect, useRef } from 'react'
import useStore from '../store/useStore'
import { Panel } from './primitives'

export function ContextMenu() {
  const contextMenu = useStore((s) => s.contextMenu)
  const setContextMenu = useStore((s) => s.setContextMenu)
  const setDetailPanel = useStore((s) => s.setDetailPanel)
  const setInteractionMode = useStore((s) => s.setInteractionMode)
  const deleteClaim = useStore((s) => s.deleteClaim)
  const setScope = useStore((s) => s.setScope)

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

  // Edge menu
  if (contextMenu.target.kind === 'edge') {
    const claimId = contextMenu.target.claimId

    return (
      <Panel
        ref={menuRef}
        className="fixed font-mono text-xs z-50"
        style={{
          left: `${x}px`,
          top: `${y}px`,
        }}
      >
        <div className="py-1">
          <button
            className="w-full text-left px-3 py-1"
            onClick={() => handleAction(() => {
              setDetailPanel({ kind: 'claim', id: claimId })
            })}
          >
            edit
          </button>
          <div className="divider my-1" />
          <button
            className="w-full text-left px-3 py-1"
            onClick={() => handleAction(() => {
              deleteClaim(claimId)
            })}
          >
            delete
          </button>
        </div>
      </Panel>
    )
  }

  // Background menu
  return (
    <Panel
      ref={menuRef}
      className="fixed font-mono text-xs z-50"
      style={{
        left: `${x}px`,
        top: `${y}px`,
      }}
    >
      <div className="py-1">
        <button
          className="w-full text-left px-3 py-1"
          onClick={() => handleAction(() => {
            window.dispatchEvent(new CustomEvent('polycute:show-add-person'))
          })}
        >
          add person
        </button>
        <button
          className="w-full text-left px-3 py-1"
          onClick={() => handleAction(() => {
            setInteractionMode({ kind: 'adding-relationship', sourceId: '', type: '', mutual: true })
          })}
        >
          add relationship
        </button>
        <div className="divider my-1" />
        <button
          className="w-full text-left px-3 py-1"
          onClick={() => handleAction(() => {
            setScope([])
          })}
        >
          reset view
        </button>
      </div>
    </Panel>
  )
}
