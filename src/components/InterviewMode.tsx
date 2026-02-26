/**
 * Interview mode panel for rapid data entry
 */

import { useState, useRef, useEffect } from 'react'
import useStore from '../store/useStore'
import { Button } from './primitives/Button'
import { Input } from './primitives/Input'
import { Panel } from './primitives/Panel'
import { Text } from './primitives/Text'
import type { SessionEntry } from '../types'
import { Checkbox } from './primitives/Checkbox'

export function InterviewMode() {
  const interviewModeState = useStore((s) => s.interviewModeState)
  const people = useStore((s) => s.people)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)
  const addPerson = useStore((s) => s.addPerson)
  const addClaim = useStore((s) => s.addClaim)
  const deleteClaim = useStore((s) => s.deleteClaim)
  const setInterviewMode = useStore((s) => s.setInterviewMode)
  const setScope = useStore((s) => s.setScope)

  const [fromPersonId, setFromPersonId] = useState<string | null>(null)
  const [toPersonName, setToPersonName] = useState('')
  const [relationshipType, setRelationshipType] = useState('')
  const [mutual, setMutual] = useState(false)

  const personInputRef = useRef<HTMLInputElement>(null)
  const typeInputRef = useRef<HTMLInputElement>(null)

  // Initialize fromPerson to interviewee
  useEffect(() => {
    if (interviewModeState && !fromPersonId) {
      setFromPersonId(interviewModeState.perspectiveId)
    }
  }, [interviewModeState, fromPersonId])

  if (!interviewModeState) return null

  const intervieweeName = getPersonDisplayName(interviewModeState.perspectiveId)
  const sessionEntries = interviewModeState.sessionEntries

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!fromPersonId || !toPersonName.trim() || !relationshipType.trim()) {
      return
    }

    // Find or create the target person
    let toPerson = Array.from(people.values()).find((p) =>
      p.names.some((n) => n.toLowerCase() === toPersonName.toLowerCase())
    )

    if (!toPerson) {
      toPerson = addPerson([toPersonName], 'unknown')
    }

    // Create the claim(s)
    const result = addClaim(
      interviewModeState.perspectiveId,
      fromPersonId,
      toPerson.id,
      relationshipType,
      { mutual }
    )

    // Add to session log
    const claims = Array.isArray(result) ? result : [result]
    const newEntries: SessionEntry[] = claims.map((claim) => ({
      id: claim.id,
      sourceId: claim.sourceId,
      targetId: claim.targetId,
      type: claim.type,
      timestamp: claim.createdAt,
    }))

    setInterviewMode({
      perspectiveId: interviewModeState.perspectiveId,
      sessionEntries: [...newEntries, ...sessionEntries],
    })

    // Clear fields
    setToPersonName('')
    setRelationshipType('')
    setMutual(false)

    // Focus back to person field
    personInputRef.current?.focus()
  }

  const handleDeleteEntry = (entryId: string) => {
    deleteClaim(entryId)
    setInterviewMode({
      perspectiveId: interviewModeState.perspectiveId,
      sessionEntries: sessionEntries.filter((e) => e.id !== entryId),
    })
  }

  const handleEndInterview = () => {
    setInterviewMode(null)
    setScope([])
  }

  const personOptions = Array.from(people.values()).map((p) => ({
    label: p.names[0] ?? 'Unnamed',
    value: p.id,
  }))

  return (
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
    >
      <Panel
        variant="bordered"
        style={{
          width: '600px',
          maxHeight: '80vh',
          padding: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: '1rem', fontWeight: 'bold' }}>
            Interview Mode: {intervieweeName}
          </Text>
          <Button onClick={handleEndInterview}>end interview</Button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: '0.5rem', alignItems: 'center' }}>
            <Text style={{ fontSize: '0.75rem' }}>from:</Text>
            <select
              className="select"
              value={fromPersonId ?? ''}
              onChange={(e) => setFromPersonId(e.target.value)}
              style={{ fontSize: '0.75rem' }}
            >
              {personOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: '0.5rem', alignItems: 'center' }}>
            <Text style={{ fontSize: '0.75rem' }}>to:</Text>
            <Input
              ref={personInputRef}
              value={toPersonName}
              onChange={(e) => setToPersonName(e.target.value)}
              placeholder="person name"
              autoFocus
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: '0.5rem', alignItems: 'center' }}>
            <Text style={{ fontSize: '0.75rem' }}>type:</Text>
            <Input
              ref={typeInputRef}
              value={relationshipType}
              onChange={(e) => setRelationshipType(e.target.value)}
              placeholder="relationship type"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: '0.5rem', alignItems: 'center' }}>
            <Text style={{ fontSize: '0.75rem' }}>mutual:</Text>
            <Checkbox
              className="checkbox"
              checked={mutual}
              onChange={(e) => setMutual(e.target.checked)}
            />
          </div>

          <Button type="submit" style={{ marginTop: '0.5rem' }}>
            add claim (enter)
          </Button>
        </form>

        <div className="divider" />

        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <Text style={{ fontSize: '0.75rem', fontWeight: 'bold' }}>Session Log:</Text>
          {sessionEntries.length === 0 && (
            <Text variant="subtle" style={{ fontSize: '0.75rem' }}>
              No claims added yet
            </Text>
          )}
          {sessionEntries.map((entry) => (
            <div
              key={entry.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.25rem',
                backgroundColor: 'var(--bgSubtle)',
                border: '1px solid var(--border)',
              }}
            >
              <Text style={{ fontSize: '0.75rem' }}>
                {getPersonDisplayName(entry.sourceId)} → {getPersonDisplayName(entry.targetId)} ({entry.type})
              </Text>
              <Button onClick={() => handleDeleteEntry(entry.id)} style={{ padding: '0 0.5rem' }}>
                ✕
              </Button>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}
