/**
 * Synthesis engine
 * Runs SQL queries on scoped claims using alasql
 */

import alasql from 'alasql'
import type { Claim, Person, PermissionScope, QueryResult, SynthesisGraphData, SynthesisEdge } from '../types'
import { scopeClaims } from '../data/permissions'

interface PreparedClaim {
  id: string
  perspectiveId: string
  sourceId: string
  targetId: string
  type: string
  startDate: string | null
  endDate: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

interface PreparedPerson {
  id: string
  name: string
  names: string
  genderType: string
  location: string | null
  tags: string
  notes: string | null
}

function prepareClaims(claims: Claim[]): PreparedClaim[] {
  return claims.map((claim) => ({
    id: claim.id,
    perspectiveId: claim.perspectiveId,
    sourceId: claim.sourceId,
    targetId: claim.targetId,
    type: claim.type,
    startDate: claim.startDate,
    endDate: claim.endDate,
    notes: claim.notes,
    createdAt: claim.createdAt,
    updatedAt: claim.updatedAt,
  }))
}

function preparePeople(people: Person[]): PreparedPerson[] {
  return people.map((person) => ({
    id: person.id,
    name: person.names[0] ?? 'Unnamed',
    names: person.names.join(', '),
    genderType: person.genderType,
    location: person.location,
    tags: person.tags.join(', '),
    notes: person.notes,
  }))
}

export function runSynthesisQuery(
  sql: string,
  allClaims: Claim[],
  allPeople: Person[],
  scope: PermissionScope
): QueryResult {
  try {
    // Scope claims by permission
    const scopedClaims = scopeClaims(allClaims, scope)

    // Prepare data for alasql
    const claims = prepareClaims(scopedClaims)
    const people = preparePeople(allPeople)

    // Run query with parameterized tables
    let processedSQL = sql.trim()

    // Create temporary tables
    alasql('CREATE TABLE IF NOT EXISTS claims_temp')
    alasql('CREATE TABLE IF NOT EXISTS people_temp')

    // Load data into tables
    if (alasql.tables.claims_temp) {
      alasql.tables.claims_temp.data = claims
    }
    if (alasql.tables.people_temp) {
      alasql.tables.people_temp.data = people
    }

    // Replace table references
    processedSQL = processedSQL.replace(/\bclaims\b/gi, 'claims_temp')
    processedSQL = processedSQL.replace(/\bpeople\b/gi, 'people_temp')

    // Execute query
    const rows = alasql(processedSQL) as Record<string, unknown>[]

    // Get column names from first row
    const columns = rows.length > 0 && rows[0] ? Object.keys(rows[0]) : []

    // Cleanup
    alasql('DROP TABLE IF EXISTS claims_temp')
    alasql('DROP TABLE IF EXISTS people_temp')

    return {
      columns,
      rows,
      error: null,
    }
  } catch (err) {
    // Cleanup on error
    try {
      alasql('DROP TABLE IF EXISTS claims_temp')
      alasql('DROP TABLE IF EXISTS people_temp')
    } catch {
      // Ignore cleanup errors
    }

    const errorMessage = err instanceof Error ? err.message : String(err)
    return {
      columns: [],
      rows: [],
      error: errorMessage,
    }
  }
}

/**
 * Map query results to graph data
 * Validates required columns and converts rows to edges
 */
export function mapQueryResultToGraphData(
  result: QueryResult
): SynthesisGraphData | { error: string } {
  // Handle query errors
  if (result.error) {
    return { error: result.error }
  }

  // If no rows, return empty result (this is valid - no relationships match)
  if (result.rows.length === 0) {
    return {
      edges: [],
      nodeIds: new Set(),
    }
  }

  // Validate required columns
  if (!result.columns.includes('sourceId') || !result.columns.includes('targetId')) {
    return {
      error: 'Query results must include sourceId and targetId columns',
    }
  }

  // Convert rows to edges
  const edges: SynthesisEdge[] = []
  const nodeIds = new Set<string>()

  for (const row of result.rows) {
    const sourceId = String(row.sourceId)
    const targetId = String(row.targetId)

    // Skip invalid rows
    if (!sourceId || !targetId) {
      continue
    }

    // Collect node IDs
    nodeIds.add(sourceId)
    nodeIds.add(targetId)

    // Create edge with all columns
    const edge: SynthesisEdge = {
      sourceId,
      targetId,
      ...row,
    }

    edges.push(edge)
  }

  return {
    edges,
    nodeIds,
  }
}
