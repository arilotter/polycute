/**
 * SettingsPanel component
 * Modal with app settings, data management, and type config submenus
 */

import { useMemo, useRef, useState } from 'react'
import useStore from '../store/useStore'
import { Button, Panel } from './primitives'
import { Checkbox } from './primitives/Checkbox'
import { generateSampleData } from '../data/sampleData'
import { downloadJSON, parseJSONFile, validateDatabaseExport } from '../data/export'
import { PerspectiveImportPanel } from './PerspectiveImportPanel'
import { COLOR_PALETTE } from '../utils/colors'
import { getShapePath, NODE_SHAPES } from '../utils/colors'

interface SettingsPanelProps {
  onClose: () => void
}

export function SettingsPanel({ onClose }: SettingsPanelProps) {
  const people = useStore((s) => s.people)
  const debugMode = useStore((s) => s.debugMode)
  const toggleDebugMode = useStore((s) => s.toggleDebugMode)
  const exportAll = useStore((s) => s.exportAll)
  const importAll = useStore((s) => s.importAll)
  const anonymousMode = useStore((s) => s.isAnonymousMode)
  const setAnonymousMode = useStore((s) => s.setAnonymousMode)
  const relConfigs = useStore((s) => s.relationshipTypeConfigs)
  const genderConfigs = useStore((s) => s.genderTypeConfigs)
  const updateRelTypeConfig = useStore((s) => s.updateRelTypeConfig)
  const updateGenderTypeConfig = useStore((s) => s.updateGenderTypeConfig)

  const [showPerspectiveImport, setShowPerspectiveImport] = useState(false)
  const [expandedRelType, setExpandedRelType] = useState<string | null>(null)
  const [expandedGenderType, setExpandedGenderType] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const peopleCount = people.size

  const sortedRelConfigs = useMemo(() => {
    return Array.from(relConfigs.values()).sort((a, b) => b.usageCount - a.usageCount)
  }, [relConfigs])

  const sortedGenderConfigs = useMemo(() => {
    return Array.from(genderConfigs.values()).sort((a, b) => b.usageCount - a.usageCount)
  }, [genderConfigs])

  const handleWipeLocalStorage = () => {
    const confirmation = prompt('Type "im sure" to wipe all localStorage data:')
    if (confirmation === 'im sure') {
      localStorage.clear()
      window.location.reload()
    } else if (confirmation !== null) {
      alert('Confirmation text did not match. localStorage was not wiped.')
    }
  }

  const handleExportDatabase = () => {
    const data = exportAll()
    const timestamp = new Date().toISOString().split('T')[0]
    downloadJSON(`polycute-export-${timestamp}.json`, data)
    onClose()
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
        onClose()
      }
    } catch (error) {
      alert(`Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <>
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
          if (e.target === e.currentTarget) onClose()
        }}
      >
        <Panel
          variant="bordered"
          style={{
            fontFamily: 'monospace',
            fontSize: '0.75rem',
            lineHeight: '1rem',
            width: '28rem',
            maxHeight: '80vh',
            overflowY: 'auto',
          }}
        >
          <div className="p-[1ch] flex flex-col gap-2">
            <div className="flex items-center justify-end">
              <Button onClick={onClose}>x</Button>
            </div>

            {/* Options */}
            <div className="font-bold">options</div>
            <label className="flex align-center gap-[1ch] cursor-pointer">
              <Checkbox
                checked={anonymousMode}
                onChange={() => setAnonymousMode(!anonymousMode)}
              />
              <span>hide all identities</span>
            </label>

            <div className="divider" />

            {/* Relationship Types */}
            <div className="font-bold">relationship types</div>
            {sortedRelConfigs.length === 0 ? (
              <div className="opacity-50">no relationship types yet</div>
            ) : (
              <div className="flex flex-col gap-1">
                {sortedRelConfigs.map((config) => {
                  const isExpanded = expandedRelType === config.type
                  const dashArray =
                    config.lineStyle === 'dashed' ? '5,5' : config.lineStyle === 'dotted' ? '2,2' : 'none'
                  return (
                    <div key={config.type}>
                      <button
                        className="w-full text-left flex items-center gap-2 px-1 py-0.5 cursor-pointer hover:opacity-70"
                        onClick={() => setExpandedRelType(isExpanded ? null : config.type)}
                      >
                        <span className="opacity-50">{isExpanded ? '▾' : '▸'}</span>
                        <svg width="24" height="4" className="flex-shrink-0">
                          <line
                            x1="0" y1="2" x2="24" y2="2"
                            stroke={config.color}
                            strokeWidth={config.lineWidth}
                            strokeDasharray={dashArray}
                          />
                        </svg>
                        <span className="flex-1">{config.type}</span>
                        <span className="opacity-40">({config.usageCount})</span>
                      </button>
                      {isExpanded && (
                        <div className="pl-6 py-1 flex flex-col gap-2">
                          {/* Color */}
                          <div>
                            <div className="opacity-60 mb-1">color</div>
                            <div className="flex flex-wrap gap-1">
                              {COLOR_PALETTE.map((color) => (
                                <button
                                  key={color}
                                  onClick={() => updateRelTypeConfig(config.type, { color })}
                                  style={{
                                    width: '16px',
                                    height: '16px',
                                    backgroundColor: color,
                                    border: color === config.color ? '2px solid var(--fg)' : '1px solid var(--border)',
                                    cursor: 'pointer',
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                          {/* Line Width */}
                          <div>
                            <div className="opacity-60 mb-1">width</div>
                            <div className="flex gap-1">
                              {[1, 2, 3, 4].map((w) => (
                                <Button
                                  key={w}
                                  onClick={() => updateRelTypeConfig(config.type, { lineWidth: w })}
                                  style={{
                                    opacity: w === config.lineWidth ? 1 : 0.4,
                                  }}
                                >
                                  {w}
                                </Button>
                              ))}
                            </div>
                          </div>
                          {/* Line Style */}
                          <div>
                            <div className="opacity-60 mb-1">style</div>
                            <div className="flex gap-1">
                              {(['solid', 'dashed', 'dotted'] as const).map((style) => (
                                <Button
                                  key={style}
                                  onClick={() => updateRelTypeConfig(config.type, { lineStyle: style })}
                                  style={{
                                    opacity: style === config.lineStyle ? 1 : 0.4,
                                  }}
                                >
                                  {style}
                                </Button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            <div className="divider" />

            {/* Gender Types */}
            <div className="font-bold">gender types</div>
            {sortedGenderConfigs.length === 0 ? (
              <div className="opacity-50">no gender types yet</div>
            ) : (
              <div className="flex flex-col gap-1">
                {sortedGenderConfigs.map((config) => {
                  const isExpanded = expandedGenderType === config.type
                  return (
                    <div key={config.type}>
                      <button
                        className="w-full text-left flex items-center gap-2 px-1 py-0.5 cursor-pointer hover:opacity-70"
                        onClick={() => setExpandedGenderType(isExpanded ? null : config.type)}
                      >
                        <span className="opacity-50">{isExpanded ? '▾' : '▸'}</span>
                        <svg width="16" height="16" viewBox="-10 -10 20 20" className="flex-shrink-0">
                          <path
                            d={getShapePath(config.shape, 16)}
                            fill={config.color}
                            stroke="var(--fg)"
                            strokeWidth="1"
                          />
                        </svg>
                        <span className="flex-1">{config.type}</span>
                        <span className="opacity-40">({config.usageCount})</span>
                      </button>
                      {isExpanded && (
                        <div className="pl-6 py-1 flex flex-col gap-2">
                          {/* Color */}
                          <div>
                            <div className="opacity-60 mb-1">color</div>
                            <div className="flex flex-wrap gap-1">
                              {COLOR_PALETTE.map((color) => (
                                <button
                                  key={color}
                                  onClick={() => updateGenderTypeConfig(config.type, { color })}
                                  style={{
                                    width: '16px',
                                    height: '16px',
                                    backgroundColor: color,
                                    border: color === config.color ? '2px solid var(--fg)' : '1px solid var(--border)',
                                    cursor: 'pointer',
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                          {/* Shape */}
                          <div>
                            <div className="opacity-60 mb-1">shape</div>
                            <div className="flex gap-2">
                              {NODE_SHAPES.map((shape) => (
                                <button
                                  key={shape}
                                  onClick={() => updateGenderTypeConfig(config.type, { shape })}
                                  style={{
                                    cursor: 'pointer',
                                    opacity: shape === config.shape ? 1 : 0.4,
                                    background: 'none',
                                    border: 'none',
                                    padding: '2px',
                                  }}
                                  title={shape}
                                >
                                  <svg width="20" height="20" viewBox="-12 -12 24 24">
                                    <path
                                      d={getShapePath(shape, 18)}
                                      fill={config.color}
                                      stroke="var(--fg)"
                                      strokeWidth="1"
                                    />
                                  </svg>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            <div className="divider" />

            {/* Manage Data */}
            <div className="font-bold">manage data</div>

            <Button onClick={handleExportDatabase}>
              export database
            </Button>
            <div className="text-xs opacity-70">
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
            <div className="text-xs opacity-70">
              upload JSON file (replaces all data)
            </div>

            <div className="divider" />

            <Button onClick={() => setShowPerspectiveImport(true)}>
              import perspective
            </Button>
            <div className="text-xs opacity-70">
              import someone's view with smart matching
            </div>

            <div className="divider" />

            <Button
              variant="danger"
              onClick={handleWipeLocalStorage}
            >
              wipe localStorage
            </Button>
            <div>
              warning: this will delete all data and reload the page
            </div>

            <div className="divider" />

            {/* Devtools */}
            <div>
              <div className="font-bold">devtools</div>
              <label className="flex align-center gap-[1ch] cursor-pointer">
                <Checkbox
                  checked={debugMode}
                  onChange={toggleDebugMode}
                />
                <span>show edge hitboxes</span>
              </label>
            </div>
            {peopleCount === 0 && (
              <Button onClick={() => generateSampleData()}>
                generate dummy data
              </Button>
            )}
          </div>
        </Panel>
      </div>

      {showPerspectiveImport && (
        <PerspectiveImportPanel onClose={() => setShowPerspectiveImport(false)} />
      )}
    </>
  )
}
