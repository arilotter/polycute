/**
 * ClaimDetailPanel component
 * Slide-out panel showing all metadata for a claim
 * All fields are editable inline with debouncing
 */

import { useState, useEffect, useMemo } from 'react'
import useStore from '../store/useStore'
import { AutocompleteInput } from './AutocompleteInput'
import type { AutocompleteOption } from './AutocompleteInput'

export function ClaimDetailPanel() {
  const detailPanelState = useStore((s) => s.detailPanelState)
  const claims = useStore((s) => s.claims)
  const relationshipTypeConfigs = useStore((s) => s.relationshipTypeConfigs)
  const theme = useStore((s) => s.theme)
  const updateClaim = useStore((s) => s.updateClaim)
  const setDetailPanel = useStore((s) => s.setDetailPanel)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)

  // Get claim data before any hooks
  const claimId = detailPanelState?.kind === 'claim' ? detailPanelState.id : null
  const claim = claimId ? claims.get(claimId) : null

  // Local state for text inputs with debouncing (always initialize hooks)
  const [localNotes, setLocalNotes] = useState('')
  const [localStartDate, setLocalStartDate] = useState('')
  const [localEndDate, setLocalEndDate] = useState('')

  // Update local state when claim changes
  useEffect(() => {
    if (claim) {
      setLocalNotes(claim.notes ?? '')
      setLocalStartDate(claim.startDate ?? '')
      setLocalEndDate(claim.endDate ?? '')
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

  // Only show if detail panel is for a claim and claim exists
  if (!detailPanelState || detailPanelState.kind !== 'claim' || !claim) {
    return null
  }

  const perspectiveName = getPersonDisplayName(claim.perspectiveId)
  const sourceName = getPersonDisplayName(claim.sourceId)
  const targetName = getPersonDisplayName(claim.targetId)

  return (
    <div
      className="fixed right-0 top-0 bottom-0 w-96 font-mono text-xs overflow-y-auto z-40"
      style={{
        backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
        borderLeft: `2px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
        color: theme === 'dark' ? '#ffffff' : '#000000',
      }}
    >
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="font-bold text-base">claim details</div>
          <button
            onClick={handleClose}
            className="px-2 py-1"
            style={{
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
            }}
          >
            close
          </button>
        </div>

        {/* Perspective */}
        <div className="mb-4">
          <div className="font-bold mb-2">perspective</div>
          <div className="text-xs opacity-70 mb-2">who reported this (not editable)</div>
          <div
            className="px-2 py-1"
            style={{
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
              opacity: 0.5,
            }}
          >
            {perspectiveName}
          </div>
        </div>

        {/* Source */}
        <div className="mb-4">
          <div className="font-bold mb-2">source</div>
          <div
            className="px-2 py-1 cursor-pointer hover:opacity-70"
            style={{
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
            }}
            onClick={() => setDetailPanel({ kind: 'person', id: claim.sourceId })}
          >
            {sourceName}
          </div>
        </div>

        {/* Target */}
        <div className="mb-4">
          <div className="font-bold mb-2">target</div>
          <div
            className="px-2 py-1 cursor-pointer hover:opacity-70"
            style={{
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
            }}
            onClick={() => setDetailPanel({ kind: 'person', id: claim.targetId })}
          >
            {targetName}
          </div>
        </div>

        {/* Relationship */}
        <div className="mb-4">
          <div className="px-3 py-2 text-center" style={{
            border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
            backgroundColor: theme === 'dark' ? '#111111' : '#f5f5f5',
          }}>
            {sourceName} → {targetName}
          </div>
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
          <input
            type="date"
            value={localStartDate}
            onChange={(e) => setLocalStartDate(e.target.value)}
            className="w-full px-2 py-1"
            style={{
              backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
              color: theme === 'dark' ? '#ffffff' : '#000000',
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
            }}
          />
        </div>

        {/* End Date */}
        <div className="mb-4">
          <div className="font-bold mb-2">end date</div>
          <input
            type="date"
            value={localEndDate}
            onChange={(e) => setLocalEndDate(e.target.value)}
            className="w-full px-2 py-1"
            style={{
              backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
              color: theme === 'dark' ? '#ffffff' : '#000000',
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
            }}
          />
        </div>

        {/* Notes */}
        <div className="mb-4">
          <div className="font-bold mb-2">notes</div>
          <textarea
            value={localNotes}
            onChange={(e) => setLocalNotes(e.target.value)}
            placeholder="notes..."
            rows={4}
            className="w-full px-2 py-1 font-mono"
            style={{
              backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
              color: theme === 'dark' ? '#ffffff' : '#000000',
              border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
              resize: 'vertical',
            }}
          />
        </div>
      </div>
    </div>
  )
}
