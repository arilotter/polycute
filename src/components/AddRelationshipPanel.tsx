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
  const addClaim = useStore((s) => s.addClaim)
  const editPerspectiveId = useStore((s) => s.editPerspectiveId)

  // All hooks MUST be called before any conditional returns
  const isAddingRelationship = interactionMode.kind === 'adding-relationship'
  const sourceId = isAddingRelationship ? interactionMode.sourceId : ''
  const type = isAddingRelationship ? interactionMode.type : ''
  const mutual = isAddingRelationship ? interactionMode.mutual : true

  const [tempMutual, setTempMutual] = useState(mutual)
  const [pendingSourceId, setPendingSourceId] = useState<string | null>(null)
  const [pendingTargetId, setPendingTargetId] = useState<string | null>(null)
  const [dragConnectTargetId, setDragConnectTargetId] = useState<string | null>(null)

  const effectiveSourceId = sourceId || pendingSourceId

  // Build autocomplete options from existing relationship types
  const typeOptions: AutocompleteOption[] = useMemo(() => {
    return Array.from(relationshipTypeConfigs.values()).map((config) => ({
      label: config.type,
      value: config.type,
      count: config.usageCount,
    }))
  }, [relationshipTypeConfigs])

  // Build autocomplete options for person selection (source and target)
  const allPersonOptions: AutocompleteOption[] = useMemo(() => {
    return Array.from(people.values())
      .map((p) => ({
        label: getPersonDisplayName(p.id),
        value: p.id,
        searchText: p.names.join(' '),
      }))
      .sort((a, b) => a.label.localeCompare(b.label))
  }, [people, getPersonDisplayName])

  // Target options exclude the effective source
  const targetPersonOptions = useMemo(() => {
    if (!effectiveSourceId) return allPersonOptions
    return allPersonOptions.filter((p) => p.value !== effectiveSourceId)
  }, [allPersonOptions, effectiveSourceId])

  // Listen for drag-connect target events
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (detail?.targetId) {
        setDragConnectTargetId(detail.targetId)
      }
    }
    window.addEventListener('polycute:drag-connect-target', handler)
    return () => window.removeEventListener('polycute:drag-connect-target', handler)
  }, [])

  // Listen for graph node clicks setting the target
  useEffect(() => {
    const handler = (e: Event) => {
      const targetId = (e as CustomEvent).detail?.targetId
      if (targetId) setPendingTargetId(targetId)
    }
    window.addEventListener('polycute:set-relationship-target', handler)
    return () => window.removeEventListener('polycute:set-relationship-target', handler)
  }, [])

  // Sync state when mode changes
  useEffect(() => {
    if (isAddingRelationship) {
      setTempMutual(mutual)
    } else {
      setPendingSourceId(null)
      setDragConnectTargetId(null)
      setPendingTargetId(null)
    }
  }, [isAddingRelationship, type, mutual])

  // Only show if in adding-relationship mode
  if (!isAddingRelationship) {
    return null
  }

  const effectiveTargetId = pendingTargetId ?? dragConnectTargetId

  const handleSourceSelect = (id: string) => {
    setPendingSourceId(id)
  }

  const handleTypeSelect = (selectedType: string) => {
    setInteractionMode({
      kind: 'adding-relationship',
      sourceId: effectiveSourceId || '',
      type: selectedType,
      mutual: tempMutual,
    })
  }

  const handleMutualToggle = () => {
    const newMutual = !tempMutual
    setTempMutual(newMutual)
    if (type) {
      setInteractionMode({
        kind: 'adding-relationship',
        sourceId: effectiveSourceId || '',
        type,
        mutual: newMutual,
      })
    }
  }

  const handleTargetSelect = (targetId: string) => {
    if (targetId === effectiveSourceId) return
    setPendingTargetId(targetId)
  }

  const handleConfirm = () => {
    const targetId = pendingTargetId ?? dragConnectTargetId
    if (!editPerspectiveId || !effectiveSourceId || !type || !targetId) return
    addClaim(editPerspectiveId, effectiveSourceId, targetId, type, { mutual: tempMutual })
    setInteractionMode({ kind: 'normal' })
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
          {effectiveSourceId ? (
            <div className="flex gap-2 items-center">
              <Input
                value={getPersonDisplayName(effectiveSourceId)}
                disabled
                className="flex-1 opacity-50"
              />
              {!sourceId && (
                <Button onClick={() => setPendingSourceId(null)}>
                  clear
                </Button>
              )}
            </div>
          ) : (
            <AutocompleteInput
              options={allPersonOptions}
              onSelect={handleSourceSelect}
              placeholder="search person..."
              allowCreate={false}
              autoFocus={true}
            />
          )}
        </div>

        <div className="mb-3">
          <div className="mb-1">type:</div>
          <AutocompleteInput
            options={typeOptions}
            onSelect={handleTypeSelect}
            placeholder="relationship type..."
            autoFocus={!!effectiveSourceId && !type}
            initialValue={type}
          />
        </div>

        <div className="mb-3">
          <div className="mb-1">to: {type ? '(click node or search)' : '(select type first)'}</div>
          {effectiveTargetId ? (
            <div className="flex gap-2 items-center">
              <Input
                value={getPersonDisplayName(effectiveTargetId)}
                disabled
                className="flex-1 opacity-50"
              />
              <Button onClick={() => { setPendingTargetId(null); setDragConnectTargetId(null) }}>
                clear
              </Button>
            </div>
          ) : type ? (
            <AutocompleteInput
              options={targetPersonOptions}
              onSelect={handleTargetSelect}
              placeholder="search person..."
              allowCreate={false}
              autoFocus={true}
            />
          ) : (
            <Input placeholder="select type first..." disabled className="opacity-50" />
          )}
        </div>

        <div className="mb-3">
          <label className="label flex items-center gap-2 cursor-pointer">
            <Checkbox
              checked={tempMutual}
              onChange={handleMutualToggle}
            />
            <span>mutual (A→B and B→A)</span>
          </label>
        </div>

        <div className="flex gap-2">
          <Button onClick={handleCancel}>
            cancel (esc)
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!effectiveSourceId || !type || !effectiveTargetId || !editPerspectiveId}
          >
            add
          </Button>
        </div>
      </div>
    </Panel>
  )
}
