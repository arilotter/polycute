// Curated color palette for relationship types
// 16 distinct, colorblind-friendly colors

export const COLOR_PALETTE = [
  '#e74c3c', // red
  '#3498db', // blue
  '#2ecc71', // green
  '#f39c12', // orange
  '#9b59b6', // purple
  '#1abc9c', // turquoise
  '#e91e63', // pink
  '#00bcd4', // cyan
  '#ff9800', // amber
  '#4caf50', // light green
  '#673ab7', // deep purple
  '#ff5722', // deep orange
  '#009688', // teal
  '#8bc34a', // lime
  '#ffc107', // yellow
  '#03a9f4', // light blue
]

let nextColorIndex = 0

export function getNextColor(): string {
  const color = COLOR_PALETTE[nextColorIndex % COLOR_PALETTE.length]
  if (color === undefined) {
    // This should never happen, but satisfy TypeScript
    return '#888888'
  }
  nextColorIndex++
  return color
}

export function resetColorIndex(): void {
  nextColorIndex = 0
}

// Node shapes for gender types
export const NODE_SHAPES = ['circle', 'rectangle', 'diamond', 'hexagon'] as const

let nextShapeIndex = 0

export function getNextShape(): (typeof NODE_SHAPES)[number] {
  const shape = NODE_SHAPES[nextShapeIndex % NODE_SHAPES.length]
  if (shape === undefined) {
    return 'circle'
  }
  nextShapeIndex++
  return shape
}

export function resetShapeIndex(): void {
  nextShapeIndex = 0
}

// Generate SVG path for node shapes
export function getShapePath(shape: string, size = 20): string {
  const r = size / 2
  switch (shape) {
    case 'circle':
      // circle is handled with <circle> not <path>, but for consistency:
      return `M 0,${-r} A ${r},${r} 0 1,1 0,${r} A ${r},${r} 0 1,1 0,${-r}`
    case 'rectangle':
      return `M ${-r},${-r} L ${r},${-r} L ${r},${r} L ${-r},${r} Z`
    case 'diamond':
      return `M 0,${-r} L ${r},0 L 0,${r} L ${-r},0 Z`
    case 'hexagon': {
      const h = r * Math.cos(Math.PI / 6)
      return `M 0,${-r} L ${h},${-r / 2} L ${h},${r / 2} L 0,${r} L ${-h},${r / 2} L ${-h},${-r / 2} Z`
    }
    default:
      return `M 0,${-r} A ${r},${r} 0 1,1 0,${r} A ${r},${r} 0 1,1 0,${-r}`
  }
}
