/**
 * GraphView component
 * React wrapper that renders an SVG and hands it to D3
 */

import { useRef, useCallback, useMemo, useEffect } from 'react'
import { zoomIdentity } from 'd3-zoom'
import useStore from '../store/useStore'
import { useD3Graph } from './useD3Graph'
import { useD3Zoom } from './useD3Zoom'
import { scopeClaims } from '../data/permissions'

export function GraphView() {
  const svgRef = useRef<SVGSVGElement>(null)

  // Get primitive data from store
  const people = useStore((s) => s.people)
  const claims = useStore((s) => s.claims)
  const scope = useStore((s) => s.scope)
  const relConfigs = useStore((s) => s.relationshipTypeConfigs)
  const genderConfigs = useStore((s) => s.genderTypeConfigs)
  const visibleTypes = useStore((s) => s.visibleRelationshipTypes)
  const isFrozen = useStore((s) => s.isSimulationFrozen)
  const theme = useStore((s) => s.theme)
  const debugMode = useStore((s) => s.debugMode)
  const interactionMode = useStore((s) => s.interactionMode)
  const activeSynthesisViewId = useStore((s) => s.activeSynthesisViewId)
  const synthesisViews = useStore((s) => s.synthesisViews)
  const runSynthesisQuery = useStore((s) => s.runSynthesisQuery)

  // Get stable function references
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)
  const updateNodePosition = useStore((s) => s.updateNodePosition)
  const setDetailPanel = useStore((s) => s.setDetailPanel)
  const setContextMenu = useStore((s) => s.setContextMenu)
  const setInteractionMode = useStore((s) => s.setInteractionMode)

  // Memoize derived values to prevent infinite loops
  const scopedClaims = useMemo(() => {
    // Check if a synthesis view is active
    if (activeSynthesisViewId) {
      const view = synthesisViews.get(activeSynthesisViewId)
      if (view) {
        // Run synthesis query
        const result = runSynthesisQuery(view.sql)

        // Handle errors
        if ('error' in result) {
          console.error('Synthesis query error:', result.error)
          return []
        }

        // Convert synthesis edges to Claim-like objects
        // Use the real claim ID when available so detail panels can look up the claim
        const syntheticClaims = result.edges.map((edge) => ({
          id: (edge.id as string) || `synth-${edge.sourceId}-${edge.targetId}-${edge.type || 'unknown'}`,
          perspectiveId: edge.perspectiveId as string || 'synthesis',
          sourceId: edge.sourceId,
          targetId: edge.targetId,
          type: edge.type as string || 'relationship',
          startDate: (edge.startDate as string) ?? null,
          endDate: (edge.endDate as string) ?? null,
          notes: (edge.notes as string) ?? null,
          createdAt: (edge.createdAt as string) || new Date().toISOString(),
          updatedAt: (edge.updatedAt as string) || new Date().toISOString(),
        }))

        return syntheticClaims
      }
    }

    // Default: use scoped claims
    return scopeClaims(Array.from(claims.values()), scope)
  }, [claims, scope, activeSynthesisViewId, synthesisViews, runSynthesisQuery])

  // Stable handlers
  const handleNodeClick = useCallback((id: string) => {
    // If in adding-relationship mode, set the target in the panel
    if (interactionMode.kind === 'adding-relationship') {
      if (interactionMode.sourceId === id) return
      window.dispatchEvent(new CustomEvent('polycute:set-relationship-target', { detail: { targetId: id } }))
      return
    }

    // Normal mode: open person details
    setDetailPanel({ kind: 'person', id })
  }, [interactionMode, setDetailPanel])

  const handleEdgeClick = useCallback((claimId: string) => {
    setDetailPanel({ kind: 'claim', id: claimId })
  }, [setDetailPanel])

  const handleDragConnect = useCallback((sourceId: string, targetId: string | null) => {
    // Enter adding-relationship mode with source pre-set
    setInteractionMode({ kind: 'adding-relationship', sourceId, type: '', mutual: true })
    // If we have a target (from drag), pre-fill it
    if (targetId) {
      window.dispatchEvent(new CustomEvent('polycute:drag-connect-target', { detail: { targetId } }))
    }
  }, [setInteractionMode])

  const handleEdgeRightClick = useCallback((claimId: string, event: MouseEvent) => {
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      target: { kind: 'edge', claimId }
    })
  }, [setContextMenu])

  // D3 hooks - pass data directly, hook handles change detection
  const previewSourceId = interactionMode.kind === 'adding-relationship' && interactionMode.type
    ? interactionMode.sourceId
    : null

  useD3Graph(svgRef, {
    people,
    claims: scopedClaims,
    relConfigs,
    genderConfigs,
    visibleTypes,
    isFrozen,
    theme,
    debugMode,
    previewSourceId,
    getDisplayName: getPersonDisplayName,
    updateNodePosition,
    onNodeClick: handleNodeClick,
    onEdgeClick: handleEdgeClick,
    onEdgeRightClick: handleEdgeRightClick,
    onDragConnect: handleDragConnect,
  })

  // Dismiss context menu when zoom/pan starts
  const handleZoomStart = useCallback(() => {
    setContextMenu(null)
  }, [setContextMenu])

  const { setZoom } = useD3Zoom(svgRef, undefined, handleZoomStart)

  // Listen for locate-node events from sidebar
  useEffect(() => {
    const handler = (e: Event) => {
      const personId = (e as CustomEvent).detail?.personId
      console.log('[locate] event fired for personId:', personId)
      if (!personId) return

      const svg = svgRef.current
      if (!svg) { console.log('[locate] no svg ref'); return }

      // Read the node's current position from the DOM (updated by D3 on every tick)
      // rather than the store, which may be slightly stale
      const nodeEl = svg.querySelector(`g.node[data-person-id="${personId}"]`)
      console.log('[locate] nodeEl found:', !!nodeEl)
      console.log('[locate] total g.node elements:', svg.querySelectorAll('g.node').length)
      if (!nodeEl) return

      const transformAttr = nodeEl.getAttribute('transform')
      console.log('[locate] transform attr:', transformAttr)
      const match = transformAttr?.match(/translate\(([-\d.]+),\s*([-\d.]+)\)/)
      if (!match) { console.log('[locate] no transform match'); return }

      const nx = parseFloat(match[1]!)
      const ny = parseFloat(match[2]!)

      const { width, height } = svg.getBoundingClientRect()
      console.log('[locate] node pos:', { nx, ny }, 'svg size:', { width, height })
      const scale = 1.5
      const transform = zoomIdentity
        .translate(width / 2 - nx * scale, height / 2 - ny * scale)
        .scale(scale)
      console.log('[locate] zoom transform:', { x: transform.x, y: transform.y, k: transform.k })
      setZoom(transform)
    }
    window.addEventListener('polycute:locate-node', handler)
    return () => window.removeEventListener('polycute:locate-node', handler)
  }, [setZoom])

  // Background click handler (to dismiss context menu)
  const handleBackgroundClick = useCallback((event: React.MouseEvent) => {
    // Dismiss context menu on background click
    const target = event.target as HTMLElement
    if (target.tagName === 'svg' || target.classList.contains('background-rect')) {
      setContextMenu(null)
    }
  }, [setContextMenu])

  // Background right-click handler
  const handleBackgroundRightClick = useCallback((event: React.MouseEvent) => {
    const target = event.target as HTMLElement
    if (target.tagName === 'svg' || target.classList.contains('background-rect')) {
      event.preventDefault()
      setContextMenu({
        x: event.clientX,
        y: event.clientY,
        target: { kind: 'background' }
      })
    }
  }, [setContextMenu])

  // Handle Escape key to cancel interaction modes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (interactionMode.kind !== 'normal') {
          setInteractionMode({ kind: 'normal' })
          e.preventDefault()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [interactionMode, setInteractionMode])

  return (
    <svg
      ref={svgRef}
      className="w-full h-full"
      style={{
        display: 'block',
      }}
      onClick={handleBackgroundClick}
      onContextMenu={handleBackgroundRightClick}
    >
      <defs />
      <g className="zoom-container">
        {/* Background rect to catch clicks */}
        <rect
          className="background-rect"
          x="-10000"
          y="-10000"
          width="20000"
          height="20000"
          fill="transparent"
          style={{ pointerEvents: 'all' }}
        />
        <g className="edges" />
        <g className="nodes" />
      </g>
        {scopedClaims.length  === 0&& <text x="50%" y="50%" className='fill-[var(--fg)] [text-anchor:middle]'>no nodes visible in this view. pick a different perspective or filter.</text>}

    </svg>
  )
}
