/**
 * SettingsModal component
 * Modal for app settings, localStorage management, and data generation
 */

import { useState, useRef, useEffect } from 'react'
import useStore from '../store/useStore'

export function SettingsModal() {
  const [isOpen, setIsOpen] = useState(false)
  const debugMode = useStore((s) => s.debugMode)
  const theme = useStore((s) => s.theme)
  const toggleDebugMode = useStore((s) => s.toggleDebugMode)
  const addPerson = useStore((s) => s.addPerson)
  const addClaim = useStore((s) => s.addClaim)

  const modalRef = useRef<HTMLDivElement>(null)

  // Handle click outside to close
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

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
    // Generate 8 people with various attributes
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

    // Create people
    names.forEach(([name], index) => {
      if (!name) return
      const person = addPerson([name], genderTypes[index] ?? 'unknown')
      personIds.push(person.id)
    })

    // Create some relationships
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
    setIsOpen(false)
  }

  return (
    <>
      {/* Settings button */}
      <button
        onClick={() => setIsOpen(true)}
        className="absolute top-4 right-20 px-2 py-1 font-mono text-xs"
        style={{
          backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
          color: theme === 'dark' ? '#ffffff' : '#000000',
          border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
        }}
        title="Open settings"
      >
        settings
      </button>

      {/* Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
          }}
        >
          <div
            ref={modalRef}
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
                  onClick={() => setIsOpen(false)}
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
