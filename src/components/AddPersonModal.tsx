/**
 * AddPersonModal component
 * Modal for adding a new person (replaces prompt())
 */

import { useState, useRef, useEffect } from 'react'
import { Button, Input, Panel } from './primitives'
import { AutocompleteInput } from './AutocompleteInput'
import type { AutocompleteOption } from './AutocompleteInput'
import useStore from '../store/useStore'

interface AddPersonModalProps {
  onClose: () => void
}

export function AddPersonModal({ onClose }: AddPersonModalProps) {
  const addPerson = useStore((s) => s.addPerson)
  const genderConfigs = useStore((s) => s.genderTypeConfigs)

  const [name, setName] = useState('')
  const [genderType, setGenderType] = useState('unknown')
  const nameInputRef = useRef<HTMLInputElement>(null)

  const genderOptions: AutocompleteOption[] = Array.from(genderConfigs.values()).map((c) => ({
    label: c.type,
    value: c.type,
    count: c.usageCount,
  }))

  useEffect(() => {
    nameInputRef.current?.focus()
  }, [])

  const handleSubmit = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    addPerson([trimmed], genderType.trim() || 'unknown')
    onClose()
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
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
          width: '20rem',
        }}
      >
        <div className="p-[1ch] flex flex-col gap-2">
          <div className="font-bold">add person</div>

          <div>
            <div className="mb-1">name</div>
            <Input
              ref={nameInputRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSubmit()
                if (e.key === 'Escape') onClose()
              }}
              placeholder="person name"
            />
          </div>

          <div>
            <div className="mb-1">gender type</div>
            <AutocompleteInput
              options={genderOptions}
              onSelect={setGenderType}
              placeholder="unknown"
              initialValue={genderType}
              allowCreate={true}
            />
          </div>

          <div className="flex gap-2 mt-1">
            <Button onClick={handleSubmit} disabled={!name.trim()}>
              add
            </Button>
            <Button onClick={onClose}>
              cancel
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  )
}
