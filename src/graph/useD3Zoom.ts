/**
 * D3 zoom and pan behavior hook
 */

import { useEffect, useRef, RefObject } from 'react'
import * as d3 from 'd3-selection'
import * as d3Zoom from 'd3-zoom'

export function useD3Zoom(
  svgRef: RefObject<SVGSVGElement | null>,
  onZoomChange?: (transform: d3Zoom.ZoomTransform) => void,
  onZoomStart?: () => void
): {
  resetZoom: () => void
  setZoom: (transform: d3Zoom.ZoomTransform) => void
} {
  const zoomRef = useRef<d3Zoom.ZoomBehavior<SVGSVGElement, unknown> | null>(null)

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return

    const svgSelection = d3.select(svg)
    const zoomContainer = svgSelection.select<SVGGElement>('g.zoom-container')

    if (zoomContainer.empty()) return

    const zoom = d3Zoom.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('start', () => {
        onZoomStart?.()
      })
      .on('zoom', (event: d3Zoom.D3ZoomEvent<SVGSVGElement, unknown>) => {
        zoomContainer.attr('transform', event.transform.toString())
        onZoomChange?.(event.transform)
      })

    svgSelection.call(zoom)
    zoomRef.current = zoom

    // Cleanup
    return () => {
      svgSelection.on('.zoom', null)
      zoomRef.current = null
    }
  }, [svgRef, onZoomChange, onZoomStart])

  const resetZoom = () => {
    const svg = svgRef.current
    const zoom = zoomRef.current
    if (!svg || !zoom) return

    d3.select(svg).call(zoom.transform, d3Zoom.zoomIdentity)
  }

  const setZoom = (transform: d3Zoom.ZoomTransform) => {
    const svg = svgRef.current
    const zoom = zoomRef.current
    if (!svg || !zoom) return

    d3.select(svg).call(zoom.transform, transform)
  }

  return { resetZoom, setZoom }
}
