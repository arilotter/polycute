/**
 * AddRelationshipPanel component
 * Appears when user enters "adding-relationship" mode
 * Shows type selector and mutual toggle, then waits for target node click
 */

import { useState, useMemo } from 'react'
import useStore from '../store/useStore'
import { AutocompleteInput } from './AutocompleteInput'
import type { AutocompleteOption } from './AutocompleteInput'

export function AddRelationshipPanel() {
  const interactionMode = useStore((s) => s.interactionMode)
  const people = useStore((s) => s.people)
  const relationshipTypeConfigs = useStore((s) => s.relationshipTypeConfigs)
  const theme = useStore((s) => s.theme)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)
  const setInteractionMode = useStore((s) => s.setInteractionMode)

  // Only show if in adding-relationship mode
  if (interactionMode.kind !== 'adding-relationship') {
    return null
  }

  const { sourceId, type, mutual } = interactionMode
  const sourcePerson = people.get(sourceId)
  const sourceDisplayName = sourcePerson ? getPersonDisplayName(sourceId) : 'unknown'

  // If type is not yet set, show type selector
  const [showingTypeSelector, setShowingTypeSelector] = useState(!type)
  const [tempMutual, setTempMutual] = useState(mutual)

  // Build autocomplete options from existing relationship types
  const typeOptions: AutocompleteOption[] = useMemo(() => {
    return Array.from(relationshipTypeConfigs.values()).map((config) => ({
      label: config.type,
      value: config.type,
      count: config.usageCount,
    }))
  }, [relationshipTypeConfigs])

  const handleTypeSelect = (selectedType: string) => {
    // Update mode with the selected type
    setInteractionMode({
      kind: 'adding-relationship',
      sourceId,
      type: selectedType,
      mutual: tempMutual,
    })
    setShowingTypeSelector(false)
  }

  const handleMutualToggle = () => {
    const newMutual = !tempMutual
    setTempMutual(newMutual)
    if (type) {
      setInteractionMode({
        kind: 'adding-relationship',
        sourceId,
        type,
        mutual: newMutual,
      })
    }
  }

  const handleCancel = () => {
    setInteractionMode({ kind: 'normal' })
  }

  return (
    <div
      className="absolute left-1/2 top-20 -translate-x-1/2 w-80 font-mono text-xs z-50"
      style={{
        backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
        border: `2px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
        color: theme === 'dark' ? '#ffffff' : '#000000',
      }}
    >
      <div className="p-3">
        <div className="font-bold mb-3">add relationship</div>

        <div className="mb-3">
          <div className="mb-1">from:</div>
          <div className="px-2 py-1" style={{
            border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
            opacity: 0.5,
          }}>
            {sourceDisplayName}
          </div>
        </div>

        {showingTypeSelector ? (
          <>
            <div className="mb-3">
              <div className="mb-1">type:</div>
              <AutocompleteInput
                options={typeOptions}
                onSelect={handleTypeSelect}
                placeholder="relationship type..."
                autoFocus={true}
              />
            </div>

            <div className="mb-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tempMutual}
                  onChange={handleMutualToggle}
                  className="w-3 h-3"
                />
                <span>mutual (creates both A→B and B→A)</span>
              </label>
            </div>
          </>
        ) : (
          <>
            <div className="mb-3">
              <div className="mb-1">type:</div>
              <div className="px-2 py-1" style={{
                border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
              }}>
                {type}
              </div>
            </div>

            <div className="mb-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tempMutual}
                  onChange={handleMutualToggle}
                  className="w-3 h-3"
                />
                <span>mutual</span>
              </label>
            </div>

            <div className="mb-3 p-2" style={{
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
              backgroundColor: theme === 'dark' ? '#111111' : '#f5f5f5',
            }}>
              → click target node to complete
            </div>
          </>
        )}

        <div className="flex gap-2">
          <button
            onClick={handleCancel}
            className="px-2 py-1"
            style={{
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
            }}
          >
            cancel (esc)
          </button>
          {!showingTypeSelector && (
            <button
              onClick={() => setShowingTypeSelector(true)}
              className="px-2 py-1"
              style={{
                border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
              }}
            >
              change type
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
