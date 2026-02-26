/**
 * AddRelationshipPanel component
 * Appears when user enters "adding-relationship" mode
 * Shows type selector and mutual toggle, then waits for target node click
 */

import { useState, useMemo, useEffect } from 'react'
import useStore from '../store/useStore'
import { AutocompleteInput } from './AutocompleteInput'
import type { AutocompleteOption } from './AutocompleteInput'
import { Button, Input, Panel } from './primitives'
import { Checkbox } from './primitives/Checkbox'

export function AddRelationshipPanel() {
  const interactionMode = useStore((s) => s.interactionMode)
  const people = useStore((s) => s.people)
  const relationshipTypeConfigs = useStore((s) => s.relationshipTypeConfigs)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)
  const setInteractionMode = useStore((s) => s.setInteractionMode)

  // All hooks MUST be called before any conditional returns
  const isAddingRelationship = interactionMode.kind === 'adding-relationship'
  const sourceId = isAddingRelationship ? interactionMode.sourceId : ''
  const type = isAddingRelationship ? interactionMode.type : ''
  const mutual = isAddingRelationship ? interactionMode.mutual : false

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

  // Sync state when mode changes
  useEffect(() => {
    if (isAddingRelationship) {
      setShowingTypeSelector(!type)
      setTempMutual(mutual)
    }
  }, [isAddingRelationship, type, mutual])

  // Only show if in adding-relationship mode
  if (!isAddingRelationship) {
    return null
  }

  const sourcePerson = people.get(sourceId)
  const sourceDisplayName = sourcePerson ? getPersonDisplayName(sourceId) : 'unknown'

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
    <Panel
      variant="bordered"
      className="absolute left-1/2 top-20 -translate-x-1/2 w-80 font-mono text-xs z-50"
    >
      <div className="p-3">
        <div className="font-bold mb-3">add relationship</div>

        <div className="mb-3">
          <div className="mb-1">from:</div>
          <Input
            value={sourceDisplayName}
            disabled
            className="opacity-50"
          />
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
              <label className="label flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={tempMutual}
                  onChange={handleMutualToggle}
                />
                <span>mutual (creates both A→B and B→A)</span>
              </label>
            </div>
          </>
        ) : (
          <>
            <div className="mb-3">
              <div className="mb-1">type:</div>
              <Input
                value={type}
                disabled
              />
            </div>

            <div className="mb-3">
              <label className="label flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={tempMutual}
                  onChange={handleMutualToggle}
                />
                <span>mutual</span>
              </label>
            </div>

            <Panel variant="subtle" className="mb-3 p-2">
              → click target node to complete
            </Panel>
          </>
        )}

        <div className="flex gap-2">
          <Button onClick={handleCancel}>
            cancel (esc)
          </Button>
          {!showingTypeSelector && (
            <Button onClick={() => setShowingTypeSelector(true)}>
              change type
            </Button>
          )}
        </div>
      </div>
    </Panel>
  )
}
