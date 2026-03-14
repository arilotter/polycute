/**
 * AutocompleteInput component
 * Reusable freeform input with dropdown suggestions
 * Used for person names, relationship types, and gender types
 */

import { useState, useRef, useEffect, useMemo } from 'react'
import { Input, Panel } from './primitives'

export interface AutocompleteOption {
  label: string
  value: string
  count?: number
  searchText?: string // additional text to match when searching (e.g. all aliases)
}

interface AutocompleteInputProps {
  options: AutocompleteOption[]
  onSelect: (value: string) => void
  onCreateNew?: (text: string) => void
  placeholder?: string
  allowCreate?: boolean
  autoFocus?: boolean
  initialValue?: string
}

export function AutocompleteInput({
  options,
  onSelect,
  onCreateNew,
  placeholder = '',
  allowCreate = true,
  autoFocus = false,
  initialValue = '',
}: AutocompleteInputProps) {
  const [inputValue, setInputValue] = useState(initialValue)
  const [isOpen, setIsOpen] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Focus input on mount if requested
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus()
    }
  }, [autoFocus])

  // Filter and sort options
  const filteredOptions = useMemo(() => {
    const query = inputValue.trim().toLowerCase()
    if (!query) {
      // Show all options sorted by count
      return [...options].sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
    }

    // Filter by substring match on label or searchText, sort by count
    return options
      .filter((opt) =>
        opt.label.toLowerCase().includes(query) ||
        (opt.searchText && opt.searchText.toLowerCase().includes(query))
      )
      .sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
  }, [inputValue, options])

  // Check if we have an exact match
  const hasExactMatch = useMemo(() => {
    const query = inputValue.trim().toLowerCase()
    return filteredOptions.some((opt) => opt.label.toLowerCase() === query)
  }, [inputValue, filteredOptions])

  // Show "create new" option if allowed and no exact match
  const showCreateOption = allowCreate && inputValue.trim() !== '' && !hasExactMatch

  // All selectable items (filtered options + optional create option)
  const allItems = useMemo(() => {
    const items = [...filteredOptions]
    if (showCreateOption) {
      items.push({
        label: `create new: ${inputValue.trim()}`,
        value: '__CREATE__',
      })
    }
    return items
  }, [filteredOptions, showCreateOption, inputValue])

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value)
    setIsOpen(true)
    setSelectedIndex(0)
  }

  // Sync input value when initialValue prop changes (e.g. switching between items)
  useEffect(() => {
    setInputValue(initialValue)
  }, [initialValue])

  // Handle option selection
  const handleSelect = (option: AutocompleteOption) => {
    if (option.value === '__CREATE__') {
      const newValue = inputValue.trim()
      if (onCreateNew) {
        onCreateNew(newValue)
      } else {
        onSelect(newValue)
      }
      setInputValue(newValue)
    } else {
      onSelect(option.value)
      setInputValue(option.label)
    }
    setIsOpen(false)
  }

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown') {
        setIsOpen(true)
        e.preventDefault()
      }
      return
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setSelectedIndex((prev) => (prev + 1) % allItems.length)
        break
      case 'ArrowUp':
        e.preventDefault()
        setSelectedIndex((prev) => (prev - 1 + allItems.length) % allItems.length)
        break
      case 'Enter':
        e.preventDefault()
        if (allItems[selectedIndex]) {
          handleSelect(allItems[selectedIndex])
        }
        break
      case 'Escape':
        e.preventDefault()
        setIsOpen(false)
        setInputValue(initialValue)
        break
    }
  }

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Scroll selected item into view
  useEffect(() => {
    if (isOpen && dropdownRef.current) {
      const selectedElement = dropdownRef.current.children[selectedIndex] as HTMLElement
      if (selectedElement) {
        selectedElement.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [selectedIndex, isOpen])

  return (
    <div className="relative">
      <Input
        ref={inputRef}
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        onFocus={() => setIsOpen(true)}
        placeholder={placeholder}
      />

      {isOpen && allItems.length > 0 && (
        <Panel
          ref={dropdownRef}
          className="absolute z-50 w-full max-h-48 overflow-y-auto font-mono text-xs"
          style={{
            borderTop: 'none',
            top: '100%',
            left: 0,
          }}
        >
          {allItems.map((option, index) => (
            <div
              key={option.value}
              onClick={() => handleSelect(option)}
              onMouseEnter={() => setSelectedIndex(index)}
              className="px-2 py-1 cursor-pointer"
              style={{
                backgroundColor:
                  index === selectedIndex
                    ? 'var(--bgSubtle)'
                    : 'transparent',
              }}
            >
              {option.label}
              {option.count !== undefined && option.count > 0 && (
                <span className="ml-2 text-subtle">({option.count})</span>
              )}
            </div>
          ))}
        </Panel>
      )}
    </div>
  )
}
