/**
 * GraphView component
 * React wrapper that renders an SVG and hands it to D3
 */

import { useRef, useMemo, useCallback } from 'react'
import useStore from '../store/useStore'
import { useD3Graph } from './useD3Graph'
import { useD3Zoom } from './useD3Zoom'

export function GraphView() {
  const svgRef = useRef<SVGSVGElement>(null)

  // Get data from store - use shallow selectors to avoid unnecessary re-renders
  const people = useStore((s) => s.people)
  const scopedClaims = useStore((s) => s.getScopedClaims())
  const relConfigs = useStore((s) => s.relationshipTypeConfigs)
  const genderConfigs = useStore((s) => s.genderTypeConfigs)
  const visibleNodeIds = useStore((s) => s.getVisibleNodeIds())
  const visibleTypes = useStore((s) => s.visibleRelationshipTypes)
  const isFrozen = useStore((s) => s.isSimulationFrozen)
  const getDisplayName = useStore((s) => s.getPersonDisplayName)
  const updateNodePosition = useStore((s) => s.updateNodePosition)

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
