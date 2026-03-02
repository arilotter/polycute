import { useState, useEffect } from 'react'
import { GraphView } from './graph/GraphView'
import { Legend } from './components/Legend'
import { TopBar } from './components/TopBar'
import { ViewsPanel } from './components/ViewsPanel'
import { ContextMenu } from './components/ContextMenu'
import { AddRelationshipPanel } from './components/AddRelationshipPanel'
import { AddPersonModal } from './components/AddPersonModal'
import { PersonDetailPanel } from './components/PersonDetailPanel'
import { ClaimDetailPanel } from './components/ClaimDetailPanel'
import { KeyboardShortcutsHelp } from './components/KeyboardShortcutsHelp'
import { InterviewMode } from './components/InterviewMode'
import useStore from './store/useStore'
import { useKeyboardShortcuts, type Shortcut } from './hooks/useKeyboardShortcuts'

export default function App() {
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false)
  const [showIntervieweeSelector, setShowIntervieweeSelector] = useState(false)
  const [showAddPersonModal, setShowAddPersonModal] = useState(false)

  const toggleTheme = useStore((s) => s.toggleTheme)
  const toggleDebugMode = useStore((s) => s.toggleDebugMode)
  const setContextMenu = useStore((s) => s.setContextMenu)
  const setInteractionMode = useStore((s) => s.setInteractionMode)
  const setDetailPanel = useStore((s) => s.setDetailPanel)
  const setInterviewMode = useStore((s) => s.setInterviewMode)
  const setScope = useStore((s) => s.setScope)
  const setEditPerspective = useStore((s) => s.setEditPerspective)
  const people = useStore((s) => s.people)
  const addPerson = useStore((s) => s.addPerson)
  const undo = useStore((s) => s.undo)
  const redo = useStore((s) => s.redo)
  const canUndo = useStore((s) => s.canUndo)
  const canRedo = useStore((s) => s.canRedo)

  const shortcuts: Shortcut[] = [
    {
      key: 'Escape',
      description: 'Close panels and menus',
      handler: () => {
        if (showShortcutsHelp) {
          setShowShortcutsHelp(false)
        } else if (showIntervieweeSelector) {
          setShowIntervieweeSelector(false)
        } else {
          setContextMenu(null)
          setInteractionMode({ kind: 'normal' })
          setDetailPanel(null)
          setInterviewMode(null)
        }
      },
    },
    {
      key: '?',
      shift: true,
      description: 'Show keyboard shortcuts',
      handler: () => setShowShortcutsHelp(!showShortcutsHelp),
    },
    {
      key: 't',
      description: 'Toggle theme',
      handler: () => toggleTheme(),
    },
    {
      key: 'd',
      description: 'Toggle debug mode',
      handler: () => toggleDebugMode(),
    },
    {
      key: 'i',
      description: 'Enter interview mode',
      handler: () => setShowIntervieweeSelector(true),
    },
    {
      key: 'z',
      ctrl: true,
      description: 'Undo',
      handler: () => {
        if (canUndo()) {
          undo()
        }
      },
    },
    {
      key: 'z',
      ctrl: true,
      shift: true,
      description: 'Redo',
      handler: () => {
        if (canRedo()) {
          redo()
        }
      },
    },
  ]

  const handleSelectInterviewee = (personId: string) => {
    setInterviewMode({
      perspectiveId: personId,
      sessionEntries: [],
    })
    setScope([personId])
    setEditPerspective(personId)
    setShowIntervieweeSelector(false)
  }

  const handleCreateInterviewee = (name: string) => {
    const person = addPerson([name], 'unknown')
    handleSelectInterviewee(person.id)
  }

  // Listen for custom event to show add person modal
  useEffect(() => {
    const handler = () => setShowAddPersonModal(true)
    window.addEventListener('polycute:show-add-person', handler)
    return () => window.removeEventListener('polycute:show-add-person', handler)
  }, [])

  useKeyboardShortcuts(shortcuts)

  return (
    <div
      className="relative w-full h-full"
      style={{
        backgroundColor: 'var(--bg)',
      }}
    >
      <TopBar />
      <div
        className="absolute top-[33px] left-0 bottom-0 w-64"
        style={{
          borderRight: '1px solid var(--border)',
        }}
      >
        <ViewsPanel />
      </div>
      <div
        className="absolute"
        style={{
          top: '33px',
          left: '257px', // w-64 = 256px + 1px border
          right: 0,
          bottom: 0,
        }}
      >
        <GraphView />
      </div>
      <Legend />
      <ContextMenu />
      <AddRelationshipPanel />
      <PersonDetailPanel />
      <ClaimDetailPanel />
      {showShortcutsHelp && (
        <KeyboardShortcutsHelp shortcuts={shortcuts} onClose={() => setShowShortcutsHelp(false)} />
      )}
      {showIntervieweeSelector && (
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
          onClick={() => setShowIntervieweeSelector(false)}
        >
          <div
            className="panel-bordered"
            style={{
              padding: '1rem',
              minWidth: '400px',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
              Select Interviewee
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', maxHeight: '400px', overflowY: 'auto' }}>
              {Array.from(people.values()).map((person) => (
                <button
                  key={person.id}
                  className="btn"
                  onClick={() => handleSelectInterviewee(person.id)}
                  style={{ textAlign: 'left', width: '100%' }}
                >
                  {person.names[0] ?? 'Unnamed'}
                </button>
              ))}
            </div>
            <div className="divider" style={{ margin: '0.5rem 0' }} />
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                className="input"
                placeholder="New person name"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                    handleCreateInterviewee(e.currentTarget.value)
                  }
                }}
                style={{ flex: 1 }}
              />
              <button
                className="btn"
                onClick={(e) => {
                  const input = e.currentTarget.previousElementSibling as HTMLInputElement
                  if (input?.value.trim()) {
                    handleCreateInterviewee(input.value)
                  }
                }}
              >
                create
              </button>
            </div>
          </div>
        </div>
      )}
      {showAddPersonModal && (
        <AddPersonModal onClose={() => setShowAddPersonModal(false)} />
      )}
      <InterviewMode />
    </div>
  )
}
