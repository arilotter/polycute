/**
 * Dropdown primitive
 * Custom dropdown that supports arbitrary React components for display and options
 * Includes a search input when there are many options
 */

import { useState, useRef, useEffect, useMemo } from 'react'

export interface DropdownOption<T = string> {
  value: T
  label: string
  searchText?: string // additional text to match when searching (e.g. all aliases)
  render?: () => React.ReactNode
}

interface DropdownProps<T = string> {
  value: T
  options: DropdownOption<T>[]
  onChange: (value: T) => void
  className?: string
  searchable?: boolean
  renderSelected?: (option: DropdownOption<T>) => React.ReactNode
  renderOption?: (option: DropdownOption<T>) => React.ReactNode
}

export function Dropdown<T = string>({
  value,
  options,
  onChange,
  className = '',
  searchable = true,
  renderSelected,
  renderOption,
}: DropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const selectedOption = options.find((opt) => opt.value === value)

  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options
    const q = searchQuery.toLowerCase()
    return options.filter((opt) =>
      opt.label.toLowerCase().includes(q) ||
      (opt.searchText && opt.searchText.toLowerCase().includes(q))
    )
  }, [options, searchQuery])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        setSearchQuery('')
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [isOpen, searchable])

  const handleSelect = (option: DropdownOption<T>) => {
    onChange(option.value)
    setIsOpen(false)
    setSearchQuery('')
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
        <span>▾</span>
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
            minWidth: '200px',
            backgroundColor: 'var(--bg)',
            border: '1px solid var(--border)',
          }}
        >
          {/* Search input */}
          {searchable && options.length > 5 && (
            <div style={{ padding: '0.25rem', borderBottom: '1px solid var(--border)' }}>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsOpen(false)
                    setSearchQuery('')
                  } else if (e.key === 'Enter' && filteredOptions.length === 1) {
                    handleSelect(filteredOptions[0]!)
                  }
                }}
                placeholder="search..."
                style={{
                  width: '100%',
                  padding: '0.25rem 0.5rem',
                  backgroundColor: 'var(--bg)',
                  color: 'var(--fg)',
                  border: '1px solid var(--border)',
                  fontSize: 'inherit',
                  outline: 'none',
                }}
              />
            </div>
          )}

          <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
            {filteredOptions.map((option, index) => (
              <button
                key={index}
                onClick={() => handleSelect(option)}
                className="w-full text-left transition-opacity hover:opacity-70"
                style={{
                  padding: '0.5rem',
                  backgroundColor: option.value === value ? 'var(--bg)' : 'transparent',
                  borderBottom: index < filteredOptions.length - 1 ? '1px solid var(--border)' : 'none',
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
            {filteredOptions.length === 0 && (
              <div style={{ padding: '0.5rem', opacity: 0.5 }}>no matches</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
