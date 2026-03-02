/**
 * D3 rendering functions for nodes and edges
 * These create and update SVG elements imperatively
 */

import * as d3 from 'd3-selection'
import 'd3-transition' // extends d3-selection with .transition()
import type { SimulationNode, SimulationLink, RelationshipTypeConfig, GenderTypeConfig } from '../types'
import { getShapePath } from '../utils/colors'

const NODE_SIZE = 20

/**
 * Render nodes (people) as shapes with labels
 */
export function renderNodes(
  svg: SVGSVGElement,
  nodes: SimulationNode[],
  genderConfigs: Map<string, GenderTypeConfig>,
  getDisplayName: (id: string) => string,
  onNodeClick?: (id: string, event: MouseEvent) => void,
  onNodeRightClick?: (id: string, event: MouseEvent) => void,
  theme: 'light' | 'dark' = 'dark',
  searchQuery: string = ''
): void {
  const nodeGroup = d3.select(svg).select<SVGGElement>('g.nodes')

  // Bind data
  const nodeSelection = nodeGroup
    .selectAll<SVGGElement, SimulationNode>('g.node')
    .data(nodes, (d) => d.id)

  // Remove exited nodes
  nodeSelection.exit().remove()

  // Add new nodes
  const nodeEnter = nodeSelection
    .enter()
    .append('g')
    .attr('class', 'node')
    .attr('data-person-id', (d) => d.id)
    .style('cursor', 'pointer')

  // Add shape
  nodeEnter
    .append('path')
    .attr('class', 'node-shape')
    .attr('stroke-width', 1)

  // Add label
  nodeEnter
    .append('text')
    .attr('class', 'node-label')
    .attr('text-anchor', 'middle')
    .attr('dy', NODE_SIZE + 15)
    .attr('font-size', '11px')
    .attr('font-family', 'monospace')
    .style('pointer-events', 'none')
    .style('user-select', 'none')

  // Merge enter + update
  const nodeMerge = nodeEnter.merge(nodeSelection)

  // Update shape and color
  nodeMerge.select('path.node-shape')
    .attr('d', (d) => {
      const config = genderConfigs.get(d.genderType)
      const shape = config?.shape ?? 'circle'
      return getShapePath(shape, NODE_SIZE)
    })
    .attr('fill', (d) => {
      const config = genderConfigs.get(d.genderType)
      return config?.color ?? '#888888'
    })
    .attr('stroke', theme === 'dark' ? '#ffffff' : '#000000')
    .attr('stroke-width', 1)

  // Update label text
  nodeMerge.select('text.node-label')
    .text((d) => getDisplayName(d.id))
    .attr('fill', theme === 'dark' ? '#ffffff' : '#000000')
    .attr('font-family', 'monospace')

  // Apply search highlighting: dim non-matching nodes
  const query = searchQuery.trim().toLowerCase()
  if (query) {
    nodeMerge
      .attr('opacity', (d) => {
        const name = getDisplayName(d.id).toLowerCase()
        return name.includes(query) ? 1 : 0.15
      })
  } else {
    nodeMerge.attr('opacity', 1)
  }

  // Add hover handlers for scale-up effect
  nodeMerge
    .on('mouseenter', function () {
      d3.select(this)
        .select('path.node-shape')
        .transition()
        .duration(100)
        .attr('transform', 'scale(1.3)')
        .attr('stroke-width', 2)
      d3.select(this)
        .select('text.node-label')
        .transition()
        .duration(100)
        .attr('font-weight', 'bold')
    })
    .on('mouseleave', function () {
      d3.select(this)
        .select('path.node-shape')
        .transition()
        .duration(100)
        .attr('transform', 'scale(1)')
        .attr('stroke-width', 1)
      d3.select(this)
        .select('text.node-label')
        .transition()
        .duration(100)
        .attr('font-weight', 'normal')
    })

  // Add click handlers
  if (onNodeClick) {
    nodeMerge.on('click', (event, d) => {
      event.stopPropagation()
      onNodeClick(d.id, event)
    })
  }

  if (onNodeRightClick) {
    nodeMerge.on('contextmenu', (event, d) => {
      event.preventDefault()
      event.stopPropagation()
      onNodeRightClick(d.id, event)
    })
  }
}

/**
 * Render edges (claims) as lines with arrowheads
 */
export function renderEdges(
  svg: SVGSVGElement,
  links: SimulationLink[],
  relConfigs: Map<string, RelationshipTypeConfig>,
  onEdgeClick?: (claimId: string, event: MouseEvent) => void,
  onEdgeRightClick?: (claimId: string, event: MouseEvent) => void,
  debugMode: boolean = false
): void {
  const edgeGroup = d3.select(svg).select<SVGGElement>('g.edges')
  // Bind data
  const edgeSelection = edgeGroup
    .selectAll<SVGGElement, SimulationLink>('g.edge')
    .data(links, (d) => d.claim.id)

  // Remove exited edges
  edgeSelection.exit().remove()

  // Add new edges
  const edgeEnter = edgeSelection
    .enter()
    .append('g')
    .attr('class', 'edge')
    .attr('data-claim-id', (d) => d.claim.id)

  // Add invisible hit area for easier clicking
  edgeEnter
    .append('line')
    .attr('class', 'hit-area')
    .attr('stroke', 'transparent')
    .attr('stroke-width', 30)
    .style('cursor', 'pointer')

  // Add visible line
  edgeEnter
    .append('line')
    .attr('class', 'visual')
    .style('pointer-events', 'none')

  // Merge enter + update
  const edgeMerge = edgeEnter.merge(edgeSelection)

  // Update hit area stroke based on debug mode
  edgeMerge.select('line.hit-area')
    .attr('stroke', debugMode ? 'rgba(255, 0, 0, 0.3)' : 'transparent')

  // Update visual line styles only
  edgeMerge.select<SVGLineElement>('line.visual')
    .attr('stroke', (d: SimulationLink) => {
      const config = relConfigs.get(d.claim.type)
      return config?.color ?? '#888888'
    })
    .attr('stroke-width', (d: SimulationLink) => {
      const config = relConfigs.get(d.claim.type)
      return config?.lineWidth ?? 2
    })
    .attr('stroke-dasharray', (d: SimulationLink) => {
      const config = relConfigs.get(d.claim.type)
      const ended = d.claim.endDate !== null
      const style = ended ? (config?.endedLineStyle ?? config?.lineStyle) : config?.lineStyle

      switch (style) {
        case 'dashed': return '5,5'
        case 'dotted': return '2,2'
        default: return 'none'
      }
    })
    .attr('opacity', (d: SimulationLink) => {
      const config = relConfigs.get(d.claim.type)
      return d.claim.endDate !== null ? (config?.endedOpacity ?? 0.4) : 1
    })
    .attr('marker-end', (d: SimulationLink) => {
      const config = relConfigs.get(d.claim.type)
      const color = config?.color ?? '#888888'
      // Create a safe marker ID from the color
      const markerId = `arrowhead-${color.replace('#', '')}`
      return `url(#${markerId})`
    })

  // Add click handler
  if (onEdgeClick) {
    edgeMerge.select('line.hit-area').on('click', (event, d) => {
      event.preventDefault()
      event.stopPropagation()
      onEdgeClick(d.claim.id, event)
    })
  }

  // Add right-click handler
  if (onEdgeRightClick) {
    edgeMerge.select('line.hit-area').on('contextmenu', (event, d) => {
      event.preventDefault()
      event.stopPropagation()
      onEdgeRightClick(d.claim.id, event)
    })
  }
}

/**
 * Update node positions (called on every simulation tick)
 */
export function updateNodePositions(svg: SVGSVGElement): void {
  d3.select(svg)
    .selectAll<SVGGElement, SimulationNode>('g.node')
    .attr('transform', (d) => `translate(${d.x ?? 0}, ${d.y ?? 0})`)
}

/**
 * Update edge positions (called on every simulation tick)
 */
export function updateEdgePositions(svg: SVGSVGElement): void {
  d3.select(svg)
    .selectAll<SVGGElement, SimulationLink>('g.edge')
    .each(function(d: SimulationLink) {
      const source = typeof d.source === 'object' ? d.source : null
      const target = typeof d.target === 'object' ? d.target : null

      if (!source || !target) return

      const x1 = source.x ?? 0
      const y1 = source.y ?? 0
      const x2 = target.x ?? 0
      const y2 = target.y ?? 0

      d3.select(this).selectAll<SVGLineElement, SimulationLink>('line')
        .attr('x1', x1)
        .attr('y1', y1)
        .attr('x2', x2)
        .attr('y2', y2)
    })
}

/**
 * Create arrowhead markers for relationship types
 */
export function createArrowheadMarkers(
  svg: SVGSVGElement,
  relConfigs: Map<string, RelationshipTypeConfig>
): void {
  const defs = d3.select(svg).select('defs')

  // Create a marker for each unique color
  const colors = new Set<string>()
  for (const config of relConfigs.values()) {
    colors.add(config.color)
  }

  for (const color of colors) {
    const markerId = `arrowhead-${color.replace('#', '')}`

    // Remove existing marker if it exists
    defs.select(`#${markerId}`).remove()

    // Create new marker
    defs.append('marker')
      .attr('id', markerId)
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 25) // Offset from node edge
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', color)
  }
}
