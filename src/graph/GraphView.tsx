/**
 * GraphView component
 * React wrapper that renders an SVG and hands it to D3
 */

import { useRef, useCallback, useMemo, useEffect } from 'react'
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

  // Get stable function references
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)
  const updateNodePosition = useStore((s) => s.updateNodePosition)
  const setDetailPanel = useStore((s) => s.setDetailPanel)
  const setContextMenu = useStore((s) => s.setContextMenu)
  const addClaim = useStore((s) => s.addClaim)
  const setInteractionMode = useStore((s) => s.setInteractionMode)

  // Memoize derived values to prevent infinite loops
  const scopedClaims = useMemo(() => {
    return scopeClaims(Array.from(claims.values()), scope)
  }, [claims, scope])

  const visibleNodeIds = useMemo(() => {
    const ids = new Set<string>()
    for (const claim of scopedClaims) {
      ids.add(claim.sourceId)
      ids.add(claim.targetId)
    }
    return ids
  }, [scopedClaims])

  // Stable handlers
  const handleNodeClick = useCallback((id: string) => {
    // If in adding-relationship mode, complete the relationship
    if (interactionMode.kind === 'adding-relationship') {
      const { sourceId, type, mutual } = interactionMode

      // Don't allow self-relationships
      if (sourceId === id) {
        return
      }

      // Determine perspective ID
      if (scope.length === 0) {
        // In omniscient mode (empty array), can't add relationships - need a perspective
        alert('Please select a perspective first before adding relationships')
        return
      }

      // Use the first selected perspective (or only one if single)
      const perspectiveId = scope[0]
      if (!perspectiveId || !type) {
        return
      }

      // Add the claim
      addClaim(perspectiveId, sourceId, id, type, { mutual })

      // Return to normal mode
      setInteractionMode({ kind: 'normal' })

      return
    }

    // Normal mode: open person details
    setDetailPanel({ kind: 'person', id })
  }, [interactionMode, scope, addClaim, setInteractionMode, setDetailPanel])

  const handleNodeRightClick = useCallback((id: string, event: MouseEvent) => {
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      target: { kind: 'node', personId: id }
    })
  }, [setContextMenu])

  const handleEdgeClick = useCallback((claimId: string) => {
    setDetailPanel({ kind: 'claim', id: claimId })
  }, [setDetailPanel])

  const handleEdgeRightClick = useCallback((claimId: string, event: MouseEvent) => {
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      target: { kind: 'edge', claimId }
    })
  }, [setContextMenu])

  // D3 hooks - pass data directly, hook handles change detection
  useD3Graph(svgRef, {
    people,
    claims: scopedClaims,
    relConfigs,
    genderConfigs,
    visibleNodeIds,
    visibleTypes,
    isFrozen,
    theme,
    debugMode,
    getDisplayName: getPersonDisplayName,
    updateNodePosition,
    onNodeClick: handleNodeClick,
    onNodeRightClick: handleNodeRightClick,
    onEdgeClick: handleEdgeClick,
    onEdgeRightClick: handleEdgeRightClick,
  })

  // Dismiss context menu when zoom/pan starts
  const handleZoomStart = useCallback(() => {
    setContextMenu(null)
  }, [setContextMenu])

  useD3Zoom(svgRef, undefined, handleZoomStart)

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
        backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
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
    </svg>
  )
}
