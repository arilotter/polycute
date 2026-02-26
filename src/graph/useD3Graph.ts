/**
 * D3 force simulation hook
 * Manages the force-directed graph layout
 */

import { useEffect, useRef, RefObject } from 'react'
import * as d3 from 'd3-selection'
import * as d3Force from 'd3-force'
import * as d3Drag from 'd3-drag'
import type { Person, Claim, SimulationNode, SimulationLink, RelationshipTypeConfig, GenderTypeConfig } from '../types'
import {
  renderNodes,
  renderEdges,
  updateNodePositions,
  updateEdgePositions,
  createArrowheadMarkers,
} from './rendering'
import { initializeNodePositions, saveLayoutPositions } from './layout'

interface UseD3GraphProps {
  people: Map<string, Person>
  claims: Claim[]
  relConfigs: Map<string, RelationshipTypeConfig>
  genderConfigs: Map<string, GenderTypeConfig>
  visibleNodeIds: Set<string>
  visibleTypes: Set<string>
  isFrozen: boolean
  theme: 'light' | 'dark'
  debugMode: boolean
  getDisplayName: (id: string) => string
  updateNodePosition: (id: string, x: number, y: number, vx: number, vy: number) => void
  onNodeClick?: (id: string, event: MouseEvent) => void
  onNodeRightClick?: (id: string, event: MouseEvent) => void
  onEdgeClick?: (claimId: string, event: MouseEvent) => void
  onEdgeRightClick?: (claimId: string, event: MouseEvent) => void
}

export function useD3Graph(
  svgRef: RefObject<SVGSVGElement | null>,
  props: UseD3GraphProps
): void {
  const {
    people,
    claims,
    relConfigs,
    genderConfigs,
    visibleNodeIds,
    visibleTypes,
    isFrozen,
    theme,
    debugMode,
    getDisplayName,
    updateNodePosition,
    onNodeClick,
    onNodeRightClick,
    onEdgeClick,
    onEdgeRightClick,
  } = props

  const simulationRef = useRef<d3Force.Simulation<SimulationNode, SimulationLink> | null>(null)

  // Use refs for callbacks to avoid dependency issues
  const callbacksRef = useRef({
    getDisplayName,
    updateNodePosition,
    onNodeClick,
    onNodeRightClick,
    onEdgeClick,
    onEdgeRightClick,
  })

  useEffect(() => {
    callbacksRef.current = {
      getDisplayName,
      updateNodePosition,
      onNodeClick,
      onNodeRightClick,
      onEdgeClick,
      onEdgeRightClick,
    }
  })

  // Create stable wrapper functions that always call the latest callback from the ref
  const stableOnNodeClick = useRef((id: string, event: MouseEvent) => {
    callbacksRef.current.onNodeClick?.(id, event)
  })
  const stableOnNodeRightClick = useRef((id: string, event: MouseEvent) => {
    callbacksRef.current.onNodeRightClick?.(id, event)
  })
  const stableOnEdgeClick = useRef((claimId: string, event: MouseEvent) => {
    callbacksRef.current.onEdgeClick?.(claimId, event)
  })
  const stableOnEdgeRightClick = useRef((claimId: string, event: MouseEvent) => {
    callbacksRef.current.onEdgeRightClick?.(claimId, event)
  })

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return

    const width = svg.clientWidth
    const height = svg.clientHeight

    // Prepare data: filter people to only visible nodes
    const visiblePeople = Array.from(people.values()).filter((p) =>
      visibleNodeIds.has(p.id)
    )

    const nodes: SimulationNode[] = visiblePeople.map((p) => ({ ...p }))
    const links: SimulationLink[] = claims.map((c) => ({
      source: c.sourceId,
      target: c.targetId,
      claim: c,
    }))
    const edges = links.filter(link  => visibleTypes.has(link.claim.type))

    // Create or update simulation
    if (!simulationRef.current) {
      // First time: create simulation
      const simulation = d3Force.forceSimulation<SimulationNode, SimulationLink>(nodes)
        .force('link', d3Force.forceLink<SimulationNode, SimulationLink>(edges)
          .id((d) => d.id)
          .distance(120))
        .force('charge', d3Force.forceManyBody<SimulationNode>().strength(-300))
        .force('center', d3Force.forceCenter(width / 2, height / 2).strength(0.05))
        .force('collide', d3Force.forceCollide<SimulationNode>().radius(30))
        // Add gentle attractive force to keep isolated nodes from drifting away
        .force('gravity', d3Force.forceManyBody<SimulationNode>()
          .strength(2) // Very weak attraction
          .distanceMin(50)
          .distanceMax(800)) // Long range to catch distant nodes
        .on('tick', () => {
          updateNodePositions(svg)
          updateEdgePositions(svg)

          // Save positions when simulation settles
          saveLayoutPositions(nodes, callbacksRef.current.updateNodePosition, simulation.alpha())
        })

      // Initialize positions (from saved or random)
      initializeNodePositions(nodes, width, height)

      // Lower alpha for initial layout if we have saved positions
      const hasSavedPositions = visiblePeople.some((p) => p.x !== undefined)
      simulation.alpha(hasSavedPositions ? 0.3 : 1)

      simulationRef.current = simulation
    } else {
      // Update existing simulation
      const simulation = simulationRef.current

      // Diff nodes: keep existing, add new, remove deleted
      const currentNodes = simulation.nodes()
      const currentNodeIds = new Set(currentNodes.map((n) => n.id))
      const newNodeIds = new Set(nodes.map((n) => n.id))

      // Remove deleted nodes
      const nodesToKeep = currentNodes.filter((n) => newNodeIds.has(n.id))

      // Add new nodes
      for (const node of nodes) {
        if (!currentNodeIds.has(node.id)) {
          // Initialize new node position near center or connected nodes
          node.x = width / 2 + (Math.random() - 0.5) * 50
          node.y = height / 2 + (Math.random() - 0.5) * 50
          nodesToKeep.push(node)
        } else {
          // Update existing node data (but keep position)
          const existing = currentNodes.find((n) => n.id === node.id)
          if (existing) {
            // Update properties but keep x, y, vx, vy
            Object.assign(existing, node, {
              x: existing.x,
              y: existing.y,
              vx: existing.vx,
              vy: existing.vy,
              fx: existing.fx,
              fy: existing.fy,
            })
          }
        }
      }

      simulation.nodes(nodesToKeep)

      // Update links
      const linkForce = simulation.force<d3Force.ForceLink<SimulationNode, SimulationLink>>('link')
      if (linkForce) {
        linkForce.links(edges)
      }

      // Reheat gently (don't restart from scratch)
      simulation.alpha(0.3).restart()
    }

    // Handle freeze/unfreeze
    if (simulationRef.current) {
      if (isFrozen) {
        simulationRef.current.stop()
      } else {
        if (simulationRef.current.alpha() < 0.01) {
          simulationRef.current.alpha(0.3).restart()
        }
      }
    }

    // Get the actual nodes from the simulation (with current positions)
    const simulationNodes = simulationRef.current?.nodes() ?? nodes

    // Render nodes and edges
    createArrowheadMarkers(svg, relConfigs)
    renderNodes(svg, simulationNodes, genderConfigs, callbacksRef.current.getDisplayName, stableOnNodeClick.current, stableOnNodeRightClick.current, theme)
    renderEdges(svg, edges, relConfigs, stableOnEdgeClick.current, stableOnEdgeRightClick.current, debugMode)

    // Immediately update positions after rendering to sync edges with nodes
    updateNodePositions(svg)
    updateEdgePositions(svg)

    // Add drag behavior to nodes
    const dragBehavior = d3Drag.drag<SVGGElement, SimulationNode>()
      .on('start', function (event) {
        if (!event.active && simulationRef.current) {
          simulationRef.current.alphaTarget(0.3).restart()
        }
        event.subject.fx = event.subject.x
        event.subject.fy = event.subject.y
      })
      .on('drag', function (event) {
        event.subject.fx = event.x
        event.subject.fy = event.y
      })
      .on('end', function (event) {
        if (!event.active && simulationRef.current) {
          simulationRef.current.alphaTarget(0)
        }
        event.subject.fx = null
        event.subject.fy = null
      })

    d3.select(svg)
      .selectAll<SVGGElement, SimulationNode>('g.node')
      .call(dragBehavior)

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    people.size,
    claims.length,
    relConfigs.size,
    genderConfigs.size,
    visibleNodeIds.size,
    isFrozen,
    theme,
    debugMode,
    visibleTypes.size
  ])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (simulationRef.current) {
        simulationRef.current.stop()
      }
    }
  }, [])
}
