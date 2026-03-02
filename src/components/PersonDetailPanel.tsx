/**
 * PersonDetailPanel component
 * Slide-out panel showing all metadata for a person
 * All fields are editable inline with debouncing
 */

import { useState, useEffect, useMemo } from 'react'
import useStore from '../store/useStore'
import { AutocompleteInput } from './AutocompleteInput'
import type { AutocompleteOption } from './AutocompleteInput'
import { scopeClaims } from '../data/permissions'
import { Button, Input, Textarea, Panel } from './primitives'
import { downloadJSON } from '../data/export'

export function PersonDetailPanel() {
  const detailPanelState = useStore((s) => s.detailPanelState)
  const people = useStore((s) => s.people)
  const claims = useStore((s) => s.claims)
  const scope = useStore((s) => s.scope)
  const genderTypeConfigs = useStore((s) => s.genderTypeConfigs)
  const updatePerson = useStore((s) => s.updatePerson)
  const setDetailPanel = useStore((s) => s.setDetailPanel)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)
  const exportPerspective = useStore((s) => s.exportPerspective)

  // Get person data before any hooks
  const personId = detailPanelState?.kind === 'person' ? detailPanelState.id : null
  const person = personId ? people.get(personId) : null

  // Local state for text inputs with debouncing (always initialize hooks)
  const [localLocation, setLocalLocation] = useState('')
  const [localSocialMediaLink, setLocalSocialMediaLink] = useState('')
  const [localNotes, setLocalNotes] = useState('')
  const [localTags, setLocalTags] = useState('')

  // Update local state when person changes
  useEffect(() => {
    if (person) {
      setLocalLocation(person.location ?? '')
      setLocalSocialMediaLink(person.socialMediaLink ?? '')
      setLocalNotes(person.notes ?? '')
      setLocalTags(person.tags.join(', '))
    }
  }, [person])

  // Debounced update handlers
  useEffect(() => {
    if (!person || !personId) return
    const timeout = setTimeout(() => {
      if (localLocation !== (person.location ?? '')) {
        updatePerson(personId, { location: localLocation || null })
      }
    }, 500)
    return () => clearTimeout(timeout)
  }, [localLocation, person, personId, updatePerson])

  useEffect(() => {
    if (!person || !personId) return
    const timeout = setTimeout(() => {
      if (localSocialMediaLink !== (person.socialMediaLink ?? '')) {
        updatePerson(personId, { socialMediaLink: localSocialMediaLink || null })
      }
    }, 500)
    return () => clearTimeout(timeout)
  }, [localSocialMediaLink, person, personId, updatePerson])

  useEffect(() => {
    if (!person || !personId) return
    const timeout = setTimeout(() => {
      if (localNotes !== (person.notes ?? '')) {
        updatePerson(personId, { notes: localNotes || null })
      }
    }, 500)
    return () => clearTimeout(timeout)
  }, [localNotes, person, personId, updatePerson])

  useEffect(() => {
    if (!person || !personId) return
    const timeout = setTimeout(() => {
      const newTags = localTags
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t !== '')
      if (JSON.stringify(newTags) !== JSON.stringify(person.tags)) {
        updatePerson(personId, { tags: newTags })
      }
    }, 500)
    return () => clearTimeout(timeout)
  }, [localTags, person, personId, updatePerson])

  // Gender type autocomplete options
  const genderOptions: AutocompleteOption[] = useMemo(() => {
    return Array.from(genderTypeConfigs.values()).map((config) => ({
      label: config.type,
      value: config.type,
      count: config.usageCount,
    }))
  }, [genderTypeConfigs])

  const handleGenderTypeSelect = (value: string) => {
    if (personId) {
      updatePerson(personId, { genderType: value })
    }
  }

  // Names management
  const handleAddName = () => {
    if (!person || !personId) return
    const newName = prompt('Enter new name:')
    if (newName && newName.trim() !== '') {
      updatePerson(personId, { names: [...person.names, newName.trim()] })
    }
  }

  const handleRemoveName = (index: number) => {
    if (!person || !personId) return
    if (person.names.length === 1) {
      alert('Cannot remove the only name')
      return
    }
    const newNames = person.names.filter((_, i) => i !== index)
    updatePerson(personId, { names: newNames })
  }

  const handleMoveNameUp = (index: number) => {
    if (!person || !personId) return
    if (index === 0) return
    const newNames = [...person.names]
    const prev = newNames[index - 1]
    const curr = newNames[index]
    if (!prev || !curr) return
    ;[newNames[index - 1], newNames[index]] = [curr, prev]
    updatePerson(personId, { names: newNames })
  }

  const handleMoveNameDown = (index: number) => {
    if (!person || !personId) return
    if (index === person.names.length - 1) return
    const newNames = [...person.names]
    const curr = newNames[index]
    const next = newNames[index + 1]
    if (!curr || !next) return
    ;[newNames[index], newNames[index + 1]] = [next, curr]
    updatePerson(personId, { names: newNames })
  }

  // Get claims involving this person
  const scopedClaims = useMemo(() => {
    return scopeClaims(Array.from(claims.values()), scope)
  }, [claims, scope])

  const relevantClaims = useMemo(() => {
    return scopedClaims.filter(
      (claim) => claim.sourceId === personId || claim.targetId === personId
    )
  }, [scopedClaims, personId])

  const handleClose = () => {
    setDetailPanel(null)
  }

  // Only show if detail panel is for a person and person exists
  if (!detailPanelState || detailPanelState.kind !== 'person' || !person) {
    return null
  }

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
          <div className="font-bold text-base">person details</div>
          <Button onClick={handleClose}>close</Button>
        </div>

        {/* Names */}
        <div className="mb-4">
          <div className="font-bold mb-2">names</div>
          <div className="text-xs opacity-70 mb-2">first name is display name</div>
          {person.names.map((name, index) => (
            <div key={index} className="flex items-center gap-2 mb-2">
              <Panel className="flex-1 px-2 py-1">
                {name}
              </Panel>
              <Button
                onClick={() => handleMoveNameUp(index)}
                disabled={index === 0}
              >
                ↑
              </Button>
              <Button
                onClick={() => handleMoveNameDown(index)}
                disabled={index === person.names.length - 1}
              >
                ↓
              </Button>
              <Button onClick={() => handleRemoveName(index)}>
                ✕
              </Button>
            </div>
          ))}
          <Button onClick={handleAddName} className="w-full">
            + add name
          </Button>
        </div>

        {/* Gender Type */}
        <div className="mb-4">
          <div className="font-bold mb-2">gender type</div>
          <AutocompleteInput
            options={genderOptions}
            onSelect={handleGenderTypeSelect}
            placeholder="gender type..."
            initialValue={person.genderType}
          />
        </div>

        {/* Location */}
        <div className="mb-4">
          <div className="font-bold mb-2">location</div>
          <Input
            type="text"
            value={localLocation}
            onChange={(e) => setLocalLocation(e.target.value)}
            placeholder="location..."
          />
        </div>

        {/* Social Media Link */}
        <div className="mb-4">
          <div className="font-bold mb-2">social media link</div>
          <Input
            type="url"
            value={localSocialMediaLink}
            onChange={(e) => setLocalSocialMediaLink(e.target.value)}
            placeholder="https://..."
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

        {/* Tags */}
        <div className="mb-4">
          <div className="font-bold mb-2">tags</div>
          <Input
            type="text"
            value={localTags}
            onChange={(e) => setLocalTags(e.target.value)}
            placeholder="tag1, tag2, tag3..."
          />
        </div>

        {/* Claims */}
        <div className="mb-4">
          <div className="font-bold mb-2">claims ({relevantClaims.length})</div>
          {relevantClaims.length === 0 ? (
            <div className="opacity-50 px-2 py-1">no claims involving this person</div>
          ) : (
            <div>
              {relevantClaims.map((claim) => {
                const sourceName = getPersonDisplayName(claim.sourceId)
                const targetName = getPersonDisplayName(claim.targetId)
                const perspectiveName = getPersonDisplayName(claim.perspectiveId)

                return (
                  <Panel
                    key={claim.id}
                    className="px-2 py-2 mb-2 cursor-pointer hover:opacity-70"
                    onClick={() => setDetailPanel({ kind: 'claim', id: claim.id })}
                  >
                    <div>
                      {sourceName} → {targetName}
                    </div>
                    <div className="opacity-70">
                      type: {claim.type} · perspective: {perspectiveName}
                    </div>
                  </Panel>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </Panel>
  )
}
