/**
 * TopBar component
 * Shows active perspective and allows quick switching
 */

import { useMemo, useState, useEffect, useRef } from 'react'
import useStore from '../store/useStore'
import { Button, Dropdown, Panel } from './primitives'
import { Checkbox } from './primitives/Checkbox'
import { generateSampleData } from '../data/sampleData'
import { downloadJSON, parseJSONFile, validateDatabaseExport } from '../data/export'
import { PerspectiveImportPanel } from './PerspectiveImportPanel'

export function TopBar() {
  const people = useStore((s) => s.people)
  const editPerspectiveId = useStore((s) => s.editPerspectiveId)
  const setEditPerspective = useStore((s) => s.setEditPerspective)
  const setScope = useStore((s) => s.setScope)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)
  const toggleTheme = useStore((s) => s.toggleTheme)
  const theme = useStore((s) => s.theme)
  const debugMode = useStore((s) => s.debugMode)
  const toggleDebugMode = useStore((s) => s.toggleDebugMode)
  const exportAll = useStore((s) => s.exportAll)
  const importAll = useStore((s) => s.importAll)
  const searchQuery = useStore((s) => s.searchQuery)
  const setSearchQuery = useStore((s) => s.setSearchQuery)

  const anonymousMode = useStore( s => s.isAnonymousMode)
  const setAnonymousMode = useStore( s => s.setAnonymousMode)

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [showPerspectiveImport, setShowPerspectiveImport] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Memoize people array to prevent re-renders
  const peopleArray = useMemo(() => {
    return Array.from(people.values()).sort((a, b) => {
      const aName = a.names[0] ?? ''
      const bName = b.names[0] ?? ''
      return aName.localeCompare(bName)
    })
  }, [people])

  // Auto-select first person if no edit perspective is set
  useEffect(() => {
    if (!editPerspectiveId && peopleArray.length > 0 && peopleArray[0]) {
      const firstPersonId = peopleArray[0].id
      setEditPerspective(firstPersonId)
      setScope([firstPersonId])
    }
  }, [editPerspectiveId, peopleArray, setEditPerspective, setScope])

  const handleWipeLocalStorage = () => {
    const confirmation = prompt('Type "im sure" to wipe all localStorage data:')
    if (confirmation === 'im sure') {
      localStorage.clear()
      window.location.reload()
    } else if (confirmation !== null) {
      alert('Confirmation text did not match. localStorage was not wiped.')
    }
  }

  const handleGenerateDummyData = () => {
    generateSampleData()
  }

  const handleExportDatabase = () => {
    const data = exportAll()
    const timestamp = new Date().toISOString().split('T')[0]
    downloadJSON(`polycute-export-${timestamp}.json`, data)
    setSettingsOpen(false)
  }

  const handleImportDatabase = async () => {
    if (!fileInputRef.current?.files?.[0]) return

    const file = fileInputRef.current.files[0]

    try {
      const data = await parseJSONFile(file)
      const validation = validateDatabaseExport(data)

      if (!validation.valid) {
        alert(`Import failed: ${validation.error}`)
        return
      }

      const confirmed = confirm(
        'This will replace ALL existing data with the imported data. Are you sure?'
      )

      if (confirmed) {
        importAll(data)
        alert('Database imported successfully!')
        setSettingsOpen(false)
      }
    } catch (error) {
      alert(`Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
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
          <span>edit as:</span>
          <Dropdown
            value={editPerspectiveId ?? ''}
            onChange={(value) => {
              setEditPerspective(value)
              setScope([value])
            }}
            options={
              peopleArray.map(p => ({
                value: p.id,
                label: getPersonDisplayName(p.id)
              }))}
          />
        </div>

        {/* Center: search + title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontWeight: 'bold' }}>{">w< ⊹₊˚‧︵‿₊୨ polycute ୧₊‿︵‧˚₊⊹ >w<"}</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="search..."
            style={{
              width: '150px',
              padding: '0.1rem 0.5rem',
              backgroundColor: 'var(--bg)',
              color: 'var(--fg)',
              border: '1px solid var(--border)',
              fontFamily: 'monospace',
              fontSize: 'inherit',
              outline: 'none',
            }}
          />
        </div>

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
            <div className='p-[1ch] flex flex-col gap-2'>
              <div className='flex items-center justify-end'>
                <Button onClick={() => setSettingsOpen(false)}>x</Button>
              </div>

                <div className='font-bold'>options</div>
                <label className='flex align-center gap-[1ch] cursor-pointer'>
                  <Checkbox
                    checked={anonymousMode}
                    onChange={() => setAnonymousMode(!anonymousMode)}
                    className="checkbox"
                  />
                  <span>hide all identities</span>
                </label>

                <div className='font-bold'>manage data</div>

                <Button onClick={handleExportDatabase}>
                  export database
                </Button>
                <div className='text-xs opacity-70'>
                  download all data as JSON
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImportDatabase}
                  style={{ display: 'none' }}
                />
                <Button onClick={() => fileInputRef.current?.click()}>
                  import database
                </Button>
                <div className='text-xs opacity-70'>
                  upload JSON file (replaces all data)
                </div>

                <div className='divider' />

                <Button onClick={() => setShowPerspectiveImport(true)}>
                  import perspective
                </Button>
                <div className='text-xs opacity-70'>
                  import someone's view with smart matching
                </div>

                <div className='divider' />

                <Button
                  variant="danger"
                  onClick={handleWipeLocalStorage}
                >
                  wipe localStorage
                </Button>
                <div>
                  warning: this will delete all data and reload the page
                </div>


              <div className='divider' />
              <div>
                <div className='font-bold'>devtools</div>
                <label className='flex align-center gap-[1ch] cursor-pointer'>
                  <Checkbox
                    checked={debugMode}
                    onChange={toggleDebugMode}
                    className="checkbox"
                  />
                  <span>show edge hitboxes</span>
                </label>
              </div>
              {/* only show data gen if we have no data */}
              {peopleArray.length === 0 && <Button
                onClick={handleGenerateDummyData}
              >
                generate dummy data
              </Button>}
            </div>
          </Panel>
        </div>
      )}

      {showPerspectiveImport && (
        <PerspectiveImportPanel onClose={() => setShowPerspectiveImport(false)} />
      )}
    </>
  )
}
