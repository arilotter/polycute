/**
 * GraphView component
 * React wrapper that renders an SVG and hands it to D3
 */

import { useRef, useCallback } from 'react'
import useStore from '../store/useStore'
import { useD3Graph } from './useD3Graph'
import { useD3Zoom } from './useD3Zoom'
import { shallow } from 'zustand/shallow'

export function GraphView() {
  const svgRef = useRef<SVGSVGElement>(null)

  // Get data from store with proper memoization
  const people = useStore((s) => s.people)
  const claims = useStore((s) => s.claims)
  const scope = useStore((s) => s.scope)
  const relConfigs = useStore((s) => s.relationshipTypeConfigs)
  const genderConfigs = useStore((s) => s.genderTypeConfigs)
  const visibleTypes = useStore((s) => s.visibleRelationshipTypes)
  const isFrozen = useStore((s) => s.isSimulationFrozen)

  // Get stable function references
  const { getScopedClaims, getVisibleNodeIds, getPersonDisplayName, updateNodePosition } = useStore(
    (s) => ({
      getScopedClaims: s.getScopedClaims,
      getVisibleNodeIds: s.getVisibleNodeIds,
      getPersonDisplayName: s.getPersonDisplayName,
      updateNodePosition: s.updateNodePosition,
    }),
    shallow
  )

  // Compute derived values (these will be memoized by the hook's dependencies)
  const scopedClaims = getScopedClaims()
  const visibleNodeIds = getVisibleNodeIds()

  // Stable handlers
  const handleNodeClick = useCallback((id: string, event: MouseEvent) => {
    console.log('Node clicked:', id, event)
    // TODO: Toggle perspective selection
  }, [])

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
    getDisplayName,
    updateNodePosition,
    onNodeClick: handleNodeClick,
    onNodeRightClick: handleNodeRightClick,
    onEdgeRightClick: handleEdgeRightClick,
  })

  useD3Zoom(svgRef)

  return (
    <svg
      ref={svgRef}
      className="w-full h-full bg-gray-950"
      style={{ display: 'block' }}
    >
      <defs />
      <g className="zoom-container">
        <g className="edges" />
        <g className="nodes" />
      </g>
    </svg>
  )
}
