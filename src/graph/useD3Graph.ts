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
  previewSourceId: string | null // when adding-relationship, the source node id for preview line
  searchQuery: string
  getDisplayName: (id: string) => string
  updateNodePosition: (id: string, x: number, y: number, vx: number, vy: number) => void
  onNodeClick?: (id: string, event: MouseEvent) => void
  onNodeRightClick?: (id: string, event: MouseEvent) => void
  onEdgeClick?: (claimId: string, event: MouseEvent) => void
  onEdgeRightClick?: (claimId: string, event: MouseEvent) => void
  onDragConnect?: (sourceId: string, targetId: string) => void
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
    previewSourceId,
    searchQuery,
    getDisplayName,
    updateNodePosition,
    onNodeClick,
    onNodeRightClick,
    onEdgeClick,
    onEdgeRightClick,
    onDragConnect,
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
    onDragConnect,
  })

  useEffect(() => {
    callbacksRef.current = {
      getDisplayName,
      updateNodePosition,
      onNodeClick,
      onNodeRightClick,
      onEdgeClick,
      onEdgeRightClick,
      onDragConnect,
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
          .strength(8)
          .distanceMin(50))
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
    renderNodes(svg, simulationNodes, genderConfigs, callbacksRef.current.getDisplayName, stableOnNodeClick.current, stableOnNodeRightClick.current, theme, searchQuery)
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

    // Right-click drag to connect nodes
    const zoomContainer = d3.select(svg).select<SVGGElement>('g.zoom-container')
    zoomContainer.select('line.drag-connect-line').remove()

    const dragConnectLine = zoomContainer
      .append('line')
      .attr('class', 'drag-connect-line')
      .attr('stroke', theme === 'dark' ? '#ffff00' : '#0000ff')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '4,3')
      .attr('opacity', 0)
      .style('pointer-events', 'none')

    let dragConnectSourceId: string | null = null

    d3.select(svg)
      .selectAll<SVGGElement, SimulationNode>('g.node')
      .on('mousedown.dragconnect', function (event: MouseEvent, d: SimulationNode) {
        if (event.button !== 2) return // only right-click
        event.preventDefault()
        event.stopPropagation()
        dragConnectSourceId = d.id

        dragConnectLine
          .attr('x1', d.x ?? 0)
          .attr('y1', d.y ?? 0)
          .attr('x2', d.x ?? 0)
          .attr('y2', d.y ?? 0)
          .attr('opacity', 0.8)

        const svgEl = svg

        const onMouseMove = (moveEvent: MouseEvent) => {
          if (!dragConnectSourceId) return
          // Get SVG point from mouse coordinates accounting for zoom transform
          const pt = svgEl.createSVGPoint()
          pt.x = moveEvent.clientX
          pt.y = moveEvent.clientY
          const zoomG = svgEl.querySelector<SVGGElement>('g.zoom-container')
          if (zoomG) {
            const ctm = zoomG.getScreenCTM()
            if (ctm) {
              const svgPt = pt.matrixTransform(ctm.inverse())
              dragConnectLine.attr('x2', svgPt.x).attr('y2', svgPt.y)
            }
          }
        }

        const onMouseUp = (upEvent: MouseEvent) => {
          document.removeEventListener('mousemove', onMouseMove)
          document.removeEventListener('mouseup', onMouseUp)
          document.removeEventListener('contextmenu', onContextMenu)
          dragConnectLine.attr('opacity', 0)

          if (!dragConnectSourceId) return

          // Find which node the mouse is over
          const target = document.elementFromPoint(upEvent.clientX, upEvent.clientY)
          const nodeGroup = target?.closest('g.node')
          const targetId = nodeGroup?.getAttribute('data-person-id')

          if (targetId && targetId !== dragConnectSourceId) {
            callbacksRef.current.onDragConnect?.(dragConnectSourceId, targetId)
          }

          dragConnectSourceId = null
        }

        // Suppress context menu during drag
        const onContextMenu = (e: Event) => {
          e.preventDefault()
        }

        document.addEventListener('mousemove', onMouseMove)
        document.addEventListener('mouseup', onMouseUp)
        document.addEventListener('contextmenu', onContextMenu)
      })

    // Preview line for adding-relationship mode
    zoomContainer.select('line.preview-line').remove()

    if (previewSourceId) {
      const previewLine = zoomContainer
        .append('line')
        .attr('class', 'preview-line')
        .attr('stroke', theme === 'dark' ? '#ffffff' : '#000000')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '6,4')
        .attr('opacity', 0)
        .style('pointer-events', 'none')

      // Find source node position
      const sourceNode = simulationNodes.find((n) => n.id === previewSourceId)

      d3.select(svg)
        .selectAll<SVGGElement, SimulationNode>('g.node')
        .on('mouseenter.preview', function (_event, d) {
          if (!sourceNode || d.id === previewSourceId) return
          previewLine
            .attr('x1', sourceNode.x ?? 0)
            .attr('y1', sourceNode.y ?? 0)
            .attr('x2', d.x ?? 0)
            .attr('y2', d.y ?? 0)
            .attr('opacity', 0.6)
        })
        .on('mouseleave.preview', function () {
          previewLine.attr('opacity', 0)
        })
    } else {
      // Remove preview-related handlers
      d3.select(svg)
        .selectAll<SVGGElement, SimulationNode>('g.node')
        .on('mouseenter.preview', null)
        .on('mouseleave.preview', null)
    }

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
    visibleTypes.size,
    previewSourceId,
    searchQuery,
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
