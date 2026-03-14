/**
 * ClaimDetailPanel component
 * Slide-out panel showing all metadata for a claim
 * All fields are editable inline with debouncing
 */

import { useState, useEffect, useMemo } from 'react'
import useStore from '../store/useStore'
import { AutocompleteInput } from './AutocompleteInput'
import type { AutocompleteOption } from './AutocompleteInput'
import { Button, Input, Textarea, Panel } from './primitives'

export function ClaimDetailPanel() {
  const detailPanelState = useStore((s) => s.detailPanelState)
  const claims = useStore((s) => s.claims)
  const relationshipTypeConfigs = useStore((s) => s.relationshipTypeConfigs)
  const updateClaim = useStore((s) => s.updateClaim)
  const deleteClaim = useStore((s) => s.deleteClaim)
  const setDetailPanel = useStore((s) => s.setDetailPanel)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)

  // Get claim data before any hooks
  const claimId = detailPanelState?.kind === 'claim' ? detailPanelState.id : null
  const claim = claimId ? claims.get(claimId) : null

  // Local state for text inputs with debouncing (always initialize hooks)
  const [localNotes, setLocalNotes] = useState('')
  const [localStartDate, setLocalStartDate] = useState('')
  const [localEndDate, setLocalEndDate] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Update local state when claim changes
  useEffect(() => {
    if (claim) {
      setLocalNotes(claim.notes ?? '')
      setLocalStartDate(claim.startDate ?? '')
      setLocalEndDate(claim.endDate ?? '')
      setConfirmDelete(false)
    }
  }, [claim])

  // Debounced update handlers
  useEffect(() => {
    if (!claim || !claimId) return
    const timeout = setTimeout(() => {
      if (localNotes !== (claim.notes ?? '')) {
        updateClaim(claimId, { notes: localNotes || null })
      }
    }, 500)
    return () => clearTimeout(timeout)
  }, [localNotes, claim, claimId, updateClaim])

  useEffect(() => {
    if (!claim || !claimId) return
    const timeout = setTimeout(() => {
      if (localStartDate !== (claim.startDate ?? '')) {
        updateClaim(claimId, { startDate: localStartDate || null })
      }
    }, 500)
    return () => clearTimeout(timeout)
  }, [localStartDate, claim, claimId, updateClaim])

  useEffect(() => {
    if (!claim || !claimId) return
    const timeout = setTimeout(() => {
      if (localEndDate !== (claim.endDate ?? '')) {
        updateClaim(claimId, { endDate: localEndDate || null })
      }
    }, 500)
    return () => clearTimeout(timeout)
  }, [localEndDate, claim, claimId, updateClaim])

  // Relationship type autocomplete options
  const typeOptions: AutocompleteOption[] = useMemo(() => {
    return Array.from(relationshipTypeConfigs.values()).map((config) => ({
      label: config.type,
      value: config.type,
      count: config.usageCount,
    }))
  }, [relationshipTypeConfigs])

  const handleTypeSelect = (value: string) => {
    if (claimId) {
      updateClaim(claimId, { type: value })
    }
  }

  const handleClose = () => {
    setDetailPanel(null)
  }

  const handleDelete = () => {
    if (claimId) {
      deleteClaim(claimId)
      setDetailPanel(null)
    }
  }

  // Only show if detail panel is for a claim and claim exists
  if (!detailPanelState || detailPanelState.kind !== 'claim' || !claim) {
    return null
  }

  const perspectiveName = getPersonDisplayName(claim.perspectiveId)
  const sourceName = getPersonDisplayName(claim.sourceId)
  const targetName = getPersonDisplayName(claim.targetId)

  return (
    <Panel
      variant="bordered"
      className="fixed right-0 top-0 bottom-0 w-96 font-mono text-xs overflow-y-auto z-40"
      style={{
        borderLeft: '2px solid var(--border)',
        borderTop: 'none',
        borderRight: 'none',
        borderBottom: 'none',
      }}
    >
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="font-bold text-base">claim details</div>
          <Button onClick={handleClose}>close</Button>
        </div>

        {/* Perspective */}
        <div className="mb-4">
          <div className="font-bold mb-2">perspective</div>
          <div className="text-xs opacity-70 mb-2">who reported this (not editable)</div>
          <Panel className="px-2 py-1 opacity-50">
            {perspectiveName}
          </Panel>
        </div>

        {/* Source */}
        <div className="mb-4">
          <div className="font-bold mb-2">source</div>
          <Panel
            className="px-2 py-1 cursor-pointer hover:opacity-70"
            onClick={() => setDetailPanel({ kind: 'person', id: claim.sourceId })}
          >
            {sourceName}
          </Panel>
        </div>

        {/* Target */}
        <div className="mb-4">
          <div className="font-bold mb-2">target</div>
          <Panel
            className="px-2 py-1 cursor-pointer hover:opacity-70"
            onClick={() => setDetailPanel({ kind: 'person', id: claim.targetId })}
          >
            {targetName}
          </Panel>
        </div>

        {/* Relationship */}
        <div className="mb-4">
          <Panel variant="subtle" className="px-3 py-2 text-center">
            {sourceName} → {targetName}
          </Panel>
        </div>

        {/* Type */}
        <div className="mb-4">
          <div className="font-bold mb-2">relationship type</div>
          <AutocompleteInput
            options={typeOptions}
            onSelect={handleTypeSelect}
            placeholder="relationship type..."
            initialValue={claim.type}
          />
        </div>

        {/* Start Date */}
        <div className="mb-4">
          <div className="font-bold mb-2">start date</div>
          <Input
            type="date"
            value={localStartDate}
            onChange={(e) => setLocalStartDate(e.target.value)}
          />
        </div>

        {/* End Date */}
        <div className="mb-4">
          <div className="font-bold mb-2">end date</div>
          <Input
            type="date"
            value={localEndDate}
            onChange={(e) => setLocalEndDate(e.target.value)}
          />
        </div>

        {/* Notes */}
        <div className="mb-4">
          <div className="font-bold mb-2">notes</div>
          <Textarea
            value={localNotes}
            onChange={(e) => setLocalNotes(e.target.value)}
            placeholder="notes..."
            rows={4}
          />
        </div>

        {/* Delete */}
        <div className="mb-4">
          {confirmDelete ? (
            <div className="flex gap-2">
              <Button onClick={handleDelete}>yes, delete</Button>
              <Button onClick={() => setConfirmDelete(false)}>cancel</Button>
            </div>
          ) : (
            <Button onClick={() => setConfirmDelete(true)}>delete claim</Button>
          )}
        </div>
      </div>
    </Panel>
  )
}
