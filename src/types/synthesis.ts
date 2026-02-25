// Additional synthesis-specific types

export interface PrebuiltView {
  id: string
  name: string
  description: string
  sql: string
  visualMapping: import('./index').VisualMapping
}

// Prebuilt synthesis view definitions
// These are loaded into the store on startup

export const PREBUILT_VIEWS: PrebuiltView[] = [
  {
    id: 'omniscient',
    name: 'Omniscient',
    description: 'Show all claims from every perspective',
    sql: 'SELECT * FROM claims',
    visualMapping: {
      edgeColor: 'type',
      edgeWidth: 'fixed',
      edgeOpacity: 'fixed',
      edgeStyle: 'type',
      nodeSize: 'fixed',
      fixedEdgeWidth: 2,
      fixedEdgeOpacity: 1,
    },
  },
  {
    id: 'corroborated',
    name: 'Corroborated',
    description: 'Relationships confirmed by 2+ people',
    sql: `
      SELECT
        sourceId,
        targetId,
        type,
        COUNT(DISTINCT perspectiveId) AS witnesses
      FROM claims
      GROUP BY sourceId, targetId, type
      HAVING witnesses > 1
    `,
    visualMapping: {
      edgeColor: 'type',
      edgeWidth: 'witnesses',
      edgeOpacity: 'fixed',
      edgeStyle: 'type',
      nodeSize: 'degree',
      fixedEdgeOpacity: 1,
    },
  },
  {
    id: 'self-reported',
    name: 'Self-Reported',
    description: 'Claims where the reporter is a participant',
    sql: `
      SELECT * FROM claims
      WHERE perspectiveId = sourceId OR perspectiveId = targetId
    `,
    visualMapping: {
      edgeColor: 'type',
      edgeWidth: 'fixed',
      edgeOpacity: 'fixed',
      edgeStyle: 'type',
      nodeSize: 'fixed',
      fixedEdgeWidth: 2,
      fixedEdgeOpacity: 1,
    },
  },
  {
    id: 'third-party',
    name: 'Third-Party',
    description: 'Claims where the reporter is NOT a participant',
    sql: `
      SELECT * FROM claims
      WHERE perspectiveId != sourceId AND perspectiveId != targetId
    `,
    visualMapping: {
      edgeColor: 'type',
      edgeWidth: 'fixed',
      edgeOpacity: 'fixed',
      edgeStyle: 'type',
      nodeSize: 'fixed',
      fixedEdgeWidth: 2,
      fixedEdgeOpacity: 0.7,
    },
  },
  {
    id: 'consensus',
    name: 'Consensus',
    description: 'Most commonly reported type for each relationship',
    sql: `
      SELECT
        sourceId,
        targetId,
        type,
        COUNT(*) as votes
      FROM claims
      GROUP BY sourceId, targetId, type
      ORDER BY sourceId, targetId, votes DESC
    `,
    visualMapping: {
      edgeColor: 'type',
      edgeWidth: 'votes',
      edgeOpacity: 'fixed',
      edgeStyle: 'type',
      nodeSize: 'degree',
      fixedEdgeOpacity: 1,
    },
  },
]
