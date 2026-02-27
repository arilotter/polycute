/**
 * SQL Editor Panel
 * Write, test, and save custom synthesis views
 */

import { useState } from 'react'
import useStore from '../store/useStore'
import { Button, Input, Panel, Text } from './primitives'
import type { VisualMapping } from '../types'
import { PREBUILT_VIEWS } from '../types/synthesis'

interface SQLEditorPanelProps {
  onClose: () => void
  editingViewId?: string | null
}

export function SQLEditorPanel({ onClose, editingViewId }: SQLEditorPanelProps) {
  const synthesisViews = useStore((s) => s.synthesisViews)
  const addSynthesisView = useStore((s) => s.addSynthesisView)
  const updateSynthesisView = useStore((s) => s.updateSynthesisView)
  const runSynthesisQuery = useStore((s) => s.runSynthesisQuery)
  const setActiveSynthesisView = useStore((s) => s.setActiveSynthesisView)

  // Load existing view if editing
  const existingView = editingViewId ? synthesisViews.get(editingViewId) : null

  const [name, setName] = useState(existingView?.name || '')
  const [description, setDescription] = useState(existingView?.description || '')
  const [sql, setSql] = useState(
    existingView?.sql || 'SELECT sourceId, targetId, type\nFROM claims\nWHERE type = \'friend\''
  )
  const [edgeColorMapping, setEdgeColorMapping] = useState<'type' | 'fixed'>(
    (existingView?.visualMapping.edgeColor === 'type' || existingView?.visualMapping.edgeColor === 'fixed')
      ? existingView.visualMapping.edgeColor
      : 'type'
  )
  const [edgeWidthMapping, setEdgeWidthMapping] = useState<'fixed' | string>(
    existingView?.visualMapping.edgeWidth || 'fixed'
  )
  const [fixedEdgeWidth, setFixedEdgeWidth] = useState(
    existingView?.visualMapping.fixedEdgeWidth || 2
  )

  const [error, setError] = useState<string | null>(null)
  const [previewResults, setPreviewResults] = useState<any[] | null>(null)
  const [showHelp, setShowHelp] = useState(false)

  const handleRun = () => {
    setError(null)
    setPreviewResults(null)

    // Test run the query
    const result = runSynthesisQuery(sql)

    if ('error' in result) {
      setError(result.error)
    } else {
      // Success - show preview
      setPreviewResults(result.edges.slice(0, 5)) // First 5 results
      // Also activate the view temporarily to show in graph
      // (We'll create a temp view ID)
    }
  }

  const handleSave = () => {
    if (!name.trim()) {
      setError('Please enter a name for this view')
      return
    }

    const visualMapping: VisualMapping = {
      edgeColor: edgeColorMapping,
      edgeWidth: edgeWidthMapping,
      edgeOpacity: 'fixed',
      edgeStyle: 'type',
      nodeSize: 'fixed',
      fixedEdgeWidth: edgeWidthMapping === 'fixed' ? fixedEdgeWidth : undefined,
      fixedEdgeOpacity: 1,
    }

    if (editingViewId && existingView) {
      // Update existing
      updateSynthesisView(editingViewId, {
        name,
        description,
        sql,
        visualMapping,
      })
      setActiveSynthesisView(editingViewId)
    } else {
      // Create new
      const view = addSynthesisView(name, description, sql, visualMapping)
      setActiveSynthesisView(view.id)
    }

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
          maxWidth: '800px',
          maxHeight: '90vh',
          overflow: 'auto',
          padding: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <Text style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>
            {editingViewId ? 'Edit Custom View' : 'Create Custom View'}
          </Text>
          <Button onClick={onClose}>close</Button>
        </div>

        {/* Name and Description */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 'bold' }}>
            name
          </label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Custom View"
            style={{ width: '100%' }}
          />
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 'bold' }}>
            description (optional)
          </label>
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What does this view show?"
            style={{ width: '100%' }}
          />
        </div>

        {/* SQL Query */}
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
            <label style={{ fontWeight: 'bold' }}>SQL query</label>
            <Button onClick={() => setShowHelp(!showHelp)} style={{ padding: '0.25rem 0.5rem' }}>
              {showHelp ? 'hide help' : 'show help'}
            </Button>
          </div>

          {showHelp && (
            <div
              style={{
                marginBottom: '0.5rem',
                padding: '0.75rem',
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                fontSize: '0.875rem',
              }}
            >
              <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>Available Tables:</div>
              <div style={{ marginBottom: '0.5rem' }}>
                <strong>claims</strong>: id, perspectiveId, sourceId, targetId, type, startDate, endDate, notes, createdAt, updatedAt
              </div>
              <div style={{ marginBottom: '0.5rem' }}>
                <strong>people</strong>: id, name, names, genderType, location, tags, notes
              </div>
              <div style={{ fontWeight: 'bold', marginTop: '1rem', marginBottom: '0.5rem' }}>
                Required Columns:
              </div>
              <div style={{ marginBottom: '0.5rem' }}>
                Your query MUST return <code>sourceId</code> and <code>targetId</code> columns for edges to render.
              </div>
              <div style={{ fontWeight: 'bold', marginTop: '1rem', marginBottom: '0.5rem' }}>
                Example Queries:
              </div>
              {PREBUILT_VIEWS.slice(0, 3).map((view) => (
                <details key={view.id} style={{ marginBottom: '0.5rem' }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 'bold' }}>{view.name}</summary>
                  <pre
                    style={{
                      marginTop: '0.25rem',
                      padding: '0.5rem',
                      background: 'var(--bg)',
                      border: '1px solid var(--border)',
                      overflow: 'auto',
                      fontSize: '0.75rem',
                    }}
                  >
                    {view.sql}
                  </pre>
                </details>
              ))}
            </div>
          )}

          <textarea
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            placeholder="SELECT sourceId, targetId, type FROM claims"
            style={{
              width: '100%',
              minHeight: '200px',
              fontFamily: 'monospace',
              fontSize: '0.875rem',
              padding: '0.5rem',
              background: 'var(--bg)',
              color: 'var(--fg)',
              border: '1px solid var(--border)',
              resize: 'vertical',
            }}
          />
        </div>

        {/* Visual Mapping */}
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>Visual Mapping</div>

          <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.5rem' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem' }}>
                edge color
              </label>
              <select
                value={edgeColorMapping}
                onChange={(e) => setEdgeColorMapping(e.target.value as 'type' | 'fixed')}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  background: 'var(--bg)',
                  color: 'var(--fg)',
                  border: '1px solid var(--border)',
                  fontFamily: 'inherit',
                }}
              >
                <option value="type">from relationship type</option>
                <option value="fixed">fixed color</option>
              </select>
            </div>

            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem' }}>
                edge width
              </label>
              <select
                value={edgeWidthMapping}
                onChange={(e) => setEdgeWidthMapping(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  background: 'var(--bg)',
                  color: 'var(--fg)',
                  border: '1px solid var(--border)',
                  fontFamily: 'inherit',
                }}
              >
                <option value="fixed">fixed width</option>
                <option value="witnesses">from witnesses column</option>
              </select>
            </div>
          </div>

          {edgeWidthMapping === 'fixed' && (
            <div>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem' }}>
                fixed width (px)
              </label>
              <Input
                type="number"
                min="1"
                max="10"
                value={fixedEdgeWidth}
                onChange={(e) => setFixedEdgeWidth(Number(e.target.value))}
                style={{ width: '100px' }}
              />
            </div>
          )}
        </div>

        {/* Run Button and Error */}
        <div style={{ marginBottom: '1rem' }}>
          <Button onClick={handleRun} style={{ marginBottom: '0.5rem' }}>
            run query
          </Button>

          {error && (
            <div
              style={{
                padding: '0.75rem',
                background: '#ff000020',
                border: '1px solid #ff0000',
                color: '#ff0000',
                fontFamily: 'monospace',
                fontSize: '0.875rem',
              }}
            >
              {error}
            </div>
          )}

          {previewResults && (
            <div
              style={{
                padding: '0.75rem',
                background: '#00ff0020',
                border: '1px solid #00ff00',
                fontSize: '0.875rem',
              }}
            >
              <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>
                ✓ Query successful ({previewResults.length} result{previewResults.length !== 1 ? 's' : ''} shown)
              </div>
              {previewResults.length > 0 && (
                <div style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>
                  {previewResults.map((edge, idx) => (
                    <div key={idx}>
                      {edge.sourceId} → {edge.targetId} ({edge.type || 'no type'})
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button onClick={handleSave} disabled={!name.trim()}>
            {editingViewId ? 'update' : 'save'}
          </Button>
          <Button onClick={onClose}>cancel</Button>
        </div>
      </Panel>
    </div>
  )
}
