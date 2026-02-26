/**
 * Layout persistence utilities
 * Handles saving and restoring node positions
 */

import type { SimulationNode } from '../types'

/**
 * Save node positions to store (debounced)
 */
let saveTimeout: ReturnType<typeof setTimeout> | null = null

export function saveLayoutPositions(
  nodes: SimulationNode[],
  updateNodePosition: (id: string, x: number, y: number, vx: number, vy: number) => void,
  alpha: number
): void {
  // Only save when simulation is settling or settled
  if (alpha > 0.05) return

  if (saveTimeout) clearTimeout(saveTimeout)

  saveTimeout = setTimeout(() => {
    for (const node of nodes) {
      if (node.x !== undefined && node.y !== undefined) {
        updateNodePosition(
          node.id,
          node.x,
          node.y,
          node.vx ?? 0,
          node.vy ?? 0
        )
      }
    }
  }, 1000)
}

/**
 * Initialize node positions from saved layout or random
 */
export function initializeNodePositions(
  nodes: SimulationNode[],
  width: number,
  height: number
): void {
  for (const node of nodes) {
    if (node.x === null || node.x === undefined) {
      // No saved position, randomize around center
      node.x = width / 2 + (Math.random() - 0.5) * 100
      node.y = height / 2 + (Math.random() - 0.5) * 100
    }
    // Else: use saved x/y from Person object
  }
}
