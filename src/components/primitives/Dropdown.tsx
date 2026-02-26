/**
 * Dropdown primitive
 * Custom dropdown that supports arbitrary React components for display and options
 */

import { useState, useRef, useEffect } from 'react'

export interface DropdownOption<T = string> {
  value: T
  label: string
  render?: () => React.ReactNode
}

interface DropdownProps<T = string> {
  value: T
  options: DropdownOption<T>[]
  onChange: (value: T) => void
  className?: string
  renderSelected?: (option: DropdownOption<T>) => React.ReactNode
  renderOption?: (option: DropdownOption<T>) => React.ReactNode
}

export function Dropdown<T = string>({
  value,
  options,
  onChange,
  className = '',
  renderSelected,
  renderOption,
}: DropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const selectedOption = options.find((opt) => opt.value === value)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleSelect = (option: DropdownOption<T>) => {
    onChange(option.value)
    setIsOpen(false)
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Selected value display */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-left font-mono text-xs flex gap-[1ch] items-center"
        style={{
          padding: '0.1rem 1ch',
          backgroundColor: 'var(--bg)',
          color: 'var(--fg)',
          border: '1px solid var(--border)',
          cursor: 'pointer',
        }}
      >
        ▾
        {selectedOption ? (
          renderSelected ? (
            renderSelected(selectedOption)
          ) : selectedOption.render ? (
            selectedOption.render()
          ) : (
            selectedOption.label
          )
        ) : (
          <span className="opacity-60">select...</span>
        )}
      </button>

      {/* Dropdown menu */}
      {isOpen && (
        <div
          className="absolute w-full font-mono text-xs z-50"
          style={{
            top: 'calc(100% + 1px)',
            left: 0,
            maxHeight: '400px',
            overflowY: 'auto',
            backgroundColor: 'var(--bg)',
            border: '1px solid var(--border)',
          }}
        >
          {options.map((option, index) => (
            <button
              key={index}
              onClick={() => handleSelect(option)}
              className="w-full text-left transition-opacity hover:opacity-70"
              style={{
                padding: '0.5rem',
                backgroundColor: option.value === value ? 'var(--bg)' : 'transparent',
                borderBottom: index < options.length - 1 ? '1px solid var(--border)' : 'none',
                opacity: option.value === value ? 1 : 0.6,
              }}
            >
              {renderOption ? (
                renderOption(option)
              ) : option.render ? (
                option.render()
              ) : (
                option.label
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
