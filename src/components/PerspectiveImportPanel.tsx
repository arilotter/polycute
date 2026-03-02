/**
 * Perspective Import Panel
 * Import a perspective with smart person matching
 */

import { useState, useRef } from 'react'
import useStore from '../store/useStore'
import { Button, Panel, Text } from './primitives'
import type { PerspectiveExportData, PersonMatch, Person } from '../types'
import { parseJSONFile } from '../data/export'

interface MatchSuggestion {
  personId: string
  personName: string
  confidence: 'high' | 'medium' | 'low'
}

interface ImportedPersonWithMatch {
  person: Person
  autoMatched: boolean
  suggestions: MatchSuggestion[]
  selectedMatchId: string | null // null = create new
}

export function PerspectiveImportPanel({ onClose }: { onClose: () => void }) {
  const people = useStore((s) => s.people)
  const importPerspective = useStore((s) => s.importPerspective)

  const [perspectiveData, setPerspectiveData] = useState<PerspectiveExportData | null>(null)
  const [matches, setMatches] = useState<ImportedPersonWithMatch[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Find UUID alias matches (automatic)
  const findUUIDMatch = (importedId: string): string | null => {
    for (const person of people.values()) {
      if (person.uuidAliases.includes(importedId)) {
        return person.id
      }
    }
    return null
  }

  // Fuzzy name matching
  const findNameSuggestions = (importedPerson: Person): MatchSuggestion[] => {
    const suggestions: MatchSuggestion[] = []

    for (const existingPerson of people.values()) {
      // Check for exact name matches
      for (const importedName of importedPerson.names) {
        for (const existingName of existingPerson.names) {
          if (importedName.toLowerCase() === existingName.toLowerCase()) {
            suggestions.push({
              personId: existingPerson.id,
              personName: existingPerson.names[0]!,
              confidence: 'high',
            })
            break
          }
        }
      }

      // Check for substring matches
      if (!suggestions.find((s) => s.personId === existingPerson.id)) {
        for (const importedName of importedPerson.names) {
          for (const existingName of existingPerson.names) {
            const iLower = importedName.toLowerCase()
            const eLower = existingName.toLowerCase()
            if (iLower.includes(eLower) || eLower.includes(iLower)) {
              suggestions.push({
                personId: existingPerson.id,
                personName: existingPerson.names[0]!,
                confidence: 'medium',
              })
              break
            }
          }
        }
      }
    }

    // Remove duplicates, keep highest confidence
    const seen = new Set<string>()
    return suggestions.filter((s) => {
      if (seen.has(s.personId)) return false
      seen.add(s.personId)
      return true
    })
  }

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const data = await parseJSONFile(file)

      // Validate it's a perspective export
      if (
        !data ||
        data.version !== 1 ||
        !data.perspectiveId ||
        !Array.isArray(data.people) ||
        !Array.isArray(data.claims)
      ) {
        alert('Invalid perspective export file')
        return
      }

      setPerspectiveData(data)

      // Build matches
      const matchList: ImportedPersonWithMatch[] = data.people.map((person: Person) => {
        const uuidMatch = findUUIDMatch(person.id)

        if (uuidMatch) {
          // Auto-matched via UUID alias
          return {
            person,
            autoMatched: true,
            suggestions: [],
            selectedMatchId: uuidMatch,
          }
        } else {
          // Find suggestions
          const suggestions = findNameSuggestions(person)
          return {
            person,
            autoMatched: false,
            suggestions,
            selectedMatchId: suggestions.length === 1 && suggestions[0]?.confidence === 'high'
              ? suggestions[0]!.personId
              : null,
          }
        }
      })

      setMatches(matchList)
    } catch (error) {
      alert(`Failed to load file: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleMatchChange = (importedId: string, matchId: string | null) => {
    setMatches((prev) =>
      prev.map((m) =>
        m.person.id === importedId ? { ...m, selectedMatchId: matchId } : m
      )
    )
  }

  const handleImport = () => {
    if (!perspectiveData) return

    const personMatches: PersonMatch[] = matches.map((m) => ({
      importedId: m.person.id,
      matchedId: m.selectedMatchId,
    }))

    importPerspective(perspectiveData, personMatches)
    alert(`Imported perspective: ${perspectiveData.perspectiveName}`)
    onClose()
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <Panel
        style={{
          width: '90%',
          maxWidth: '600px',
          maxHeight: '90vh',
          overflow: 'auto',
          padding: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <Text style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>
            Import Perspective
          </Text>
          <Button onClick={onClose}>close</Button>
        </div>

        {!perspectiveData ? (
          // File upload screen
          <div>
            <p style={{ marginBottom: '1rem' }}>
              Upload a perspective export file (.json) to import someone's view of the network.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />

            <Button onClick={() => fileInputRef.current?.click()}>
              select file
            </Button>
          </div>
        ) : (
          // Matching screen
          <div>
            <div style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
              <Text style={{ fontWeight: 'bold' }}>
                {perspectiveData.perspectiveName}'s perspective
              </Text>
              <div style={{ fontSize: '0.875rem', opacity: 0.7 }}>
                {perspectiveData.people.length} people, {perspectiveData.claims.length} claims
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <Text style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>
                Match People
              </Text>
              <div style={{ fontSize: '0.875rem', marginBottom: '1rem', opacity: 0.7 }}>
                For each imported person, select an existing person to match, or create a new one.
              </div>

              <div style={{ maxHeight: '400px', overflow: 'auto' }}>
                {matches.map((match) => {
                  const displayName = match.person.names[0] || 'Unnamed'

                  return (
                    <div
                      key={match.person.id}
                      style={{
                        marginBottom: '1rem',
                        padding: '0.75rem',
                        border: '1px solid var(--border)',
                        background: match.autoMatched ? '#00ff0010' : 'transparent',
                      }}
                    >
                      <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>
                        {displayName}
                        {match.autoMatched && (
                          <span style={{ marginLeft: '0.5rem', color: '#00ff00', fontSize: '0.875rem' }}>
                            ✓ auto-matched
                          </span>
                        )}
                      </div>

                      <select
                        value={match.selectedMatchId || '_new_'}
                        onChange={(e) =>
                          handleMatchChange(
                            match.person.id,
                            e.target.value === '_new_' ? null : e.target.value
                          )
                        }
                        style={{
                          width: '100%',
                          padding: '0.5rem',
                          background: 'var(--bg)',
                          color: 'var(--fg)',
                          border: '1px solid var(--border)',
                          fontFamily: 'inherit',
                        }}
                        disabled={match.autoMatched}
                      >
                        <option value="_new_">Create new person</option>
                        {match.suggestions.length > 0 && (
                          <optgroup label="Suggestions">
                            {match.suggestions.map((suggestion) => (
                              <option key={suggestion.personId} value={suggestion.personId}>
                                {suggestion.personName} ({suggestion.confidence} confidence)
                              </option>
                            ))}
                          </optgroup>
                        )}
                        <optgroup label="All People">
                          {Array.from(people.values()).map((person) => (
                            <option key={person.id} value={person.id}>
                              {person.names[0]}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </div>
                  )
                })}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Button onClick={handleImport}>import</Button>
              <Button onClick={() => setPerspectiveData(null)}>back</Button>
            </div>
          </div>
        )}
      </Panel>
    </div>
  )
}
