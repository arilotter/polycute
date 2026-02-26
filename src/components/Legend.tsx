/**
 * Legend component
 * Shows relationship types with visibility toggles
 */

import { useMemo } from 'react'
import useStore from '../store/useStore'
import { scopeClaims } from '../data/permissions'

export function Legend() {
  const relConfigs = useStore((s) => s.relationshipTypeConfigs)
  const claims = useStore((s) => s.claims)
  const scope = useStore((s) => s.scope)
  const visibleTypes = useStore((s) => s.visibleRelationshipTypes)
  const legendVisible = useStore((s) => s.legendVisible)
  const theme = useStore((s) => s.theme)
  const toggleType = useStore((s) => s.toggleRelationshipTypeVisibility)
  const setLegendVisible = useStore((s) => s.setLegendVisible)

  // Memoize scoped claims to prevent infinite loops
  const scopedClaims = useMemo(() => {
    return scopeClaims(Array.from(claims.values()), scope)
  }, [claims, scope])

  if (!legendVisible) {
    return (
      <button
        onClick={() => setLegendVisible(true)}
        className="absolute bottom-4 right-4 px-2 py-1 font-mono text-xs transition-colors"
        style={{
          backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
          color: theme === 'dark' ? '#ffffff' : '#000000',
          border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
        }}
      >
        show legend
      </button>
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
    <div
      className="absolute bottom-4 right-4 p-3 max-w-xs transition-colors font-mono"
      style={{
        backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
        border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <h3
          className="text-xs"
          style={{ color: theme === 'dark' ? '#ffffff' : '#000000' }}
        >
          legend
        </h3>
        <button
          onClick={() => setLegendVisible(false)}
          className="text-xs"
          style={{ color: theme === 'dark' ? '#ffffff' : '#000000' }}
        >
          [x]
        </button>
      </div>

      <div className="space-y-1">
        {types.map(({ type, config }) => {
          const isVisible = visibleTypes.has(type)
          const lineStyle = config?.lineStyle ?? 'solid'
          const dashArray = lineStyle === 'dashed' ? '5,5' : lineStyle === 'dotted' ? '2,2' : 'none'

          return (
            <label
              key={type}
              className="flex items-center gap-2 cursor-pointer px-1 py-0.5 text-xs"
            >
              <input
                type="checkbox"
                checked={isVisible}
                onChange={() => toggleType(type)}
                className="w-3 h-3"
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
              <span
                className="flex-1"
                style={{ color: theme === 'dark' ? '#ffffff' : '#000000' }}
              >
                {type}
              </span>
            </label>
          )
        })}
      </div>
    </div>
  )
}
