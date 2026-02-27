/**
 * ViewsPanel component
 * Unified panel for perspectives + synthesis views
 */

import { useCallback, useMemo, useState } from 'react'
import useStore from '../store/useStore'
import { Button, Panel, Dropdown } from './primitives'
import type { DropdownOption } from './primitives'
import { Checkbox } from './primitives/Checkbox'
import { SynthesisView } from '../types'
import { SQLEditorPanel } from './SQLEditorPanel'

export function ViewsPanel() {
  const people = useStore((s) => s.people)
  const scope = useStore((s) => s.scope)
  const togglePerspective = useStore((s) => s.togglePerspective)
  const setScope = useStore((s) => s.setScope)
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)

  const synthesisViews = useStore((s) => s.synthesisViews)
  const activeSynthesisViewId = useStore((s) => s.activeSynthesisViewId)
  const setActiveSynthesisView = useStore((s) => s.setActiveSynthesisView)

  const [showSQLEditor, setShowSQLEditor] = useState(false)
  const [editingViewId, setEditingViewId] = useState<string | null>(null)

  const peopleArray = useMemo(() => {
    return Array.from(people.values()).sort((a, b) => {
      const aName = a.names[0] ?? ''
      const bName = b.names[0] ?? ''
      return aName.localeCompare(bName)
    })
  }, [people])

  const selectedIds = useMemo(() => new Set(scope), [scope])

  const handleSelectAll = useCallback(() => {
    const allIds = Array.from(people.values()).map((p) => p.id)
    setScope(allIds)
  }, [people, setScope])

  const handleDeselectAll = useCallback(() => setScope([]), [setScope])

  // Separate prebuilt and custom views
  const { prebuiltViews, customViews } = useMemo(() => {
    const views = Array.from(synthesisViews.values())
    return {
      prebuiltViews: views.filter((v) => v.isBuiltin),
      customViews: views.filter((v) => !v.isBuiltin),
    }
  }, [synthesisViews])

  // Create dropdown options with custom rendering
  const synthesisOptions = useMemo((): DropdownOption<string>[] => {
    function render(view: SynthesisView) {
      return  () => (
      <div>
        <div className="font-bold">{view.name}</div>
        {(view).description}
        {!view.isBuiltin &&<div>custom</div>}
      </div>
    )
  }
    return [
      ...prebuiltViews.map((view) => ({
        value: view.id,
        label: view.name,
        render: render(view),
      })),
      ...customViews.map((view) => ({
        value: view.id,
        label: view.name,
        render: render(view),
      })),
    ]
  }, [prebuiltViews, customViews])

  return (
    <Panel
      className="absolute top-0 left-0 right-0 bottom-0 font-mono text-xs overflow-y-auto [&>*]:p-2"
    >
      <Dropdown
        value={activeSynthesisViewId || ''}
        options={synthesisOptions}
        onChange={(viewId) => setActiveSynthesisView(viewId || null)}
        className="w-full"
      />

      <div>
        <Button
          onClick={() => {
            setEditingViewId(null)
            setShowSQLEditor(true)
          }}
          className="w-full"
        >
          + create custom view
        </Button>
      </div>
      <div className="divider flex items-center justify-between">
        <div className='font-bold'>perspectives</div>
        <div className='flex gap-2'>
          <Button onClick={handleSelectAll}>all</Button>
          <Button onClick={handleDeselectAll}>none</Button>
        </div>
      </div>

      <div className="p-2">
        {peopleArray.map((person) => {
          const isSelected = selectedIds.has(person.id)
          const displayName = getPersonDisplayName(person.id)

          return (
            <label
              key={person.id}
              className="label flex items-center gap-2 px-1 py-1 cursor-pointer hover:opacity-70"
            >
              <Checkbox
                checked={isSelected}
                onChange={() => togglePerspective(person.id)}
              />
              <span className="flex-1 truncate">{displayName}</span>
            </label>
          )
        })}
      </div>

      {showSQLEditor && (
        <SQLEditorPanel
          editingViewId={editingViewId}
          onClose={() => {
            setShowSQLEditor(false)
            setEditingViewId(null)
          }}
        />
      )}
    </Panel>
  )
}
