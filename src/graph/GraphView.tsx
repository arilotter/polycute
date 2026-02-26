/**
 * GraphView component
 * React wrapper that renders an SVG and hands it to D3
 */

import { useRef, useCallback, useMemo } from 'react'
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

  // Get stable function references
  const getPersonDisplayName = useStore((s) => s.getPersonDisplayName)
  const updateNodePosition = useStore((s) => s.updateNodePosition)
  const togglePerspective = useStore((s) => s.togglePerspective)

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
  const handleNodeClick = useCallback((id: string, event: MouseEvent) => {
    togglePerspective(id)
  }, [togglePerspective])

  const handleNodeRightClick = useCallback((id: string, event: MouseEvent) => {
    console.log('Node right-clicked:', id, event)
    // TODO: Show context menu
  }, [])

  const handleEdgeRightClick = useCallback((claimId: string, event: MouseEvent) => {
    console.log('Edge right-clicked:', claimId, event)
    // TODO: Show context menu
  }, [])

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
    getDisplayName: getPersonDisplayName,
    updateNodePosition,
    onNodeClick: handleNodeClick,
    onNodeRightClick: handleNodeRightClick,
    onEdgeRightClick: handleEdgeRightClick,
  })

  useD3Zoom(svgRef)

  return (
    <svg
      ref={svgRef}
      className="w-full h-full"
      style={{
        display: 'block',
        backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
      }}
    >
      <defs />
      <g className="zoom-container">
        <g className="edges" />
        <g className="nodes" />
      </g>
    </svg>
  )
}
