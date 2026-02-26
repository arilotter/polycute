/**
 * Legend component
 * Shows relationship types with visibility toggles
 */

import { useMemo } from 'react'
import useStore from '../store/useStore'
import { scopeClaims } from '../data/permissions'
import { Button, Panel } from './primitives'

export function Legend() {
  const relConfigs = useStore((s) => s.relationshipTypeConfigs)
  const claims = useStore((s) => s.claims)
  const scope = useStore((s) => s.scope)
  const visibleTypes = useStore((s) => s.visibleRelationshipTypes)
  const legendVisible = useStore((s) => s.legendVisible)
  const toggleType = useStore((s) => s.toggleRelationshipTypeVisibility)
  const setLegendVisible = useStore((s) => s.setLegendVisible)

  // Memoize scoped claims to prevent infinite loops
  const scopedClaims = useMemo(() => {
    return scopeClaims(Array.from(claims.values()), scope)
  }, [claims, scope])

  if (!legendVisible) {
    return (
      <Button
        onClick={() => setLegendVisible(true)}
        className="absolute bottom-4 right-4"
      >
        show legend
      </Button>
    )
  }

  // Get types present in current view
  const typesInView = new Set<string>()
  for (const claim of scopedClaims) {
    typesInView.add(claim.type)
  }

  const types = Array.from(typesInView)
    .map((type) => ({
      type,
      config: relConfigs.get(type),
    }))
    .filter((item) => item.config !== undefined)

  if (types.length === 0) {
    return null
  }

  return (
    <Panel className="absolute bottom-4 right-4 p-3 max-w-xs font-mono">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs text">
          legend
        </h3>
        <Button
          onClick={() => setLegendVisible(false)}
          className="text-xs"
        >
          -
        </Button>
      </div>

      <div className="space-y-1">
        {types.map(({ type, config }) => {
          const isVisible = visibleTypes.has(type)
          const lineStyle = config?.lineStyle ?? 'solid'
          const dashArray = lineStyle === 'dashed' ? '5,5' : lineStyle === 'dotted' ? '2,2' : 'none'

          return (
            <label
              key={type}
              className="label flex items-center gap-2 cursor-pointer px-1 py-0.5"
            >
              <input
                type="checkbox"
                checked={isVisible}
                onChange={() => toggleType(type)}
                className="checkbox"
              />
              <svg width="20" height="2" className="flex-shrink-0">
                <line
                  x1="0"
                  y1="1"
                  x2="20"
                  y2="1"
                  stroke={config?.color ?? '#888'}
                  strokeWidth={config?.lineWidth ?? 2}
                  strokeDasharray={dashArray}
                />
              </svg>
              <span className="flex-1">
                {type}
              </span>
            </label>
          )
        })}
      </div>
    </Panel>
  )
}
