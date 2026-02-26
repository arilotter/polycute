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
        className="absolute bottom-4 right-4 px-3 py-2 rounded text-sm transition-colors"
        style={{
          backgroundColor: theme === 'dark' ? '#374151' : '#e5e7eb',
          color: theme === 'dark' ? '#d1d5db' : '#374151',
        }}
      >
        Show Legend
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
      className="absolute bottom-4 right-4 rounded-lg shadow-xl p-4 max-w-xs transition-colors"
      style={{
        backgroundColor: theme === 'dark' ? '#1f2937' : '#ffffff',
        border: theme === 'dark' ? 'none' : '1px solid #e5e7eb',
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <h3
          className="text-sm font-semibold"
          style={{ color: theme === 'dark' ? '#e5e7eb' : '#1f2937' }}
        >
          Legend
        </h3>
        <button
          onClick={() => setLegendVisible(false)}
          className="text-xs"
          style={{ color: theme === 'dark' ? '#9ca3af' : '#6b7280' }}
        >
          Hide
        </button>
      </div>

      <div className="space-y-2">
        {types.map(({ type, config }) => {
          const isVisible = visibleTypes.has(type)
          const lineStyle = config?.lineStyle ?? 'solid'
          const dashArray = lineStyle === 'dashed' ? '5,5' : lineStyle === 'dotted' ? '2,2' : 'none'

          return (
            <label
              key={type}
              className="flex items-center gap-3 cursor-pointer px-2 py-1 rounded transition-colors"
              style={{
                backgroundColor: isVisible
                  ? theme === 'dark'
                    ? '#374151'
                    : '#f3f4f6'
                  : 'transparent',
              }}
            >
              <input
                type="checkbox"
                checked={isVisible}
                onChange={() => toggleType(type)}
                className="w-4 h-4"
              />
              <svg width="30" height="2" className="flex-shrink-0">
                <line
                  x1="0"
                  y1="1"
                  x2="30"
                  y2="1"
                  stroke={config?.color ?? '#888'}
                  strokeWidth={config?.lineWidth ?? 2}
                  strokeDasharray={dashArray}
                />
              </svg>
              <span
                className="text-sm flex-1"
                style={{ color: theme === 'dark' ? '#d1d5db' : '#374151' }}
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
