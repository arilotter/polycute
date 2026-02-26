// Core data types

export interface Person {
  id: string
  names: string[] // all names are equal, first one is display name
  uuidAliases: string[] // foreign UUIDs from imports
  genderType: string // freeform
  location: string | null
  socialMediaLink: string | null
  notes: string | null
  tags: string[]
  // layout state (not participates in undo/redo, doesn't update updatedAt)
  x: number | undefined
  y: number | undefined
  vx: number | undefined
  vy: number | undefined
  createdAt: string // ISO 8601
  updatedAt: string // ISO 8601
}

export interface Claim {
  id: string
  perspectiveId: string // who reported this
  sourceId: string // relationship source
  targetId: string // relationship target
  type: string // freeform relationship type
  startDate: string | null // ISO 8601
  endDate: string | null // ISO 8601
  notes: string | null
  createdAt: string // ISO 8601
  updatedAt: string // ISO 8601
}

export interface RelationshipTypeConfig {
  type: string
  color: string // hex
  lineWidth: number
  lineStyle: 'solid' | 'dashed' | 'dotted'
  endedOpacity: number // 0-1, for relationships with endDate
  endedLineStyle: 'solid' | 'dashed' | 'dotted' | null // null = same as lineStyle
  usageCount: number // for autocomplete ranking
}

export interface GenderTypeConfig {
  type: string
  color: string // hex
  shape: 'circle' | 'rectangle' | 'diamond' | 'hexagon'
  usageCount: number
}

// Permission/scope types

// Perspective IDs to filter by. Empty array = show everyone (omniscient view)
export type PermissionScope = string[]

// Synthesis types

export interface SynthesisView {
  id: string
  name: string
  description: string
  sql: string
  visualMapping: VisualMapping
  isBuiltin: boolean
  createdAt: string
  updatedAt: string
}

export interface VisualMapping {
  edgeColor: 'type' | 'fixed' | string // string = column name
  edgeWidth: 'fixed' | string // string = column name
  edgeOpacity: 'fixed' | string
  edgeStyle: 'type' | 'fixed'
  nodeSize: 'fixed' | 'degree'
  fixedEdgeColor?: string // used when edgeColor = 'fixed'
  fixedEdgeWidth?: number // used when edgeWidth = 'fixed'
  fixedEdgeOpacity?: number // used when edgeOpacity = 'fixed'
}

export interface QueryResult {
  columns: string[]
  rows: Record<string, unknown>[]
  error: string | null
}

export interface SynthesisEdge {
  sourceId: string
  targetId: string
  type?: string
  [key: string]: unknown // any extra columns from query
}

export interface SynthesisGraphData {
  edges: SynthesisEdge[]
  nodeIds: Set<string>
}

// Store state types

export interface DataState {
  people: Map<string, Person>
  claims: Map<string, Claim>
  relationshipTypeConfigs: Map<string, RelationshipTypeConfig>
  genderTypeConfigs: Map<string, GenderTypeConfig>
  synthesisViews: Map<string, SynthesisView>
}

export interface ViewState {
  scope: PermissionScope
  activeSynthesisViewId: string | null
  previousScope: PermissionScope | null // for restoring after synthesis
  isAnonymousMode: boolean
  isSimulationFrozen: boolean
  legendVisible: boolean
  visibleRelationshipTypes: Set<string>
  temporalFilter: 'all' | 'current' | 'ended'
  tagFilter: {
    tags: string[]
    mode: 'or' | 'and'
  }
  searchQuery: string
  theme: 'light' | 'dark'
}

export interface UIState {
  selectedNodeId: string | null
  selectedEdgeId: string | null
  contextMenu: ContextMenuState | null
  interactionMode: InteractionMode
  detailPanelState: DetailPanelState | null
  interviewModeState: InterviewModeState | null
  debugMode: boolean
  editPerspectiveId: string | null // null = omniscient (no specific perspective)
}

export type InteractionMode =
  | { kind: 'normal' }
  | { kind: 'adding-relationship'; sourceId: string; type: string; mutual: boolean }
  | { kind: 'interview' }
  | { kind: 'path-finding'; startNodeId: string | null }

export interface ContextMenuState {
  x: number
  y: number
  target:
    | { kind: 'node'; personId: string }
    | { kind: 'edge'; claimId: string }
    | { kind: 'background' }
}

export interface DetailPanelState {
  kind: 'person' | 'claim'
  id: string
}

export interface InterviewModeState {
  perspectiveId: string
  sessionEntries: SessionEntry[]
}

export interface SessionEntry {
  id: string
  sourceId: string
  targetId: string
  type: string
  timestamp: string
}

// History types

export interface HistoryState {
  snapshots: DataState[]
  currentIndex: number
}

// Complete app state

export interface AppState extends DataState, ViewState, UIState {
  history: HistoryState
}

// Store actions

export interface StoreActions {
  // People
  addPerson: (names: string[], genderType: string) => Person
  updatePerson: (id: string, partial: Partial<Person>) => Person
  deletePerson: (id: string) => void
  updateNodePosition: (id: string, x: number, y: number, vx: number, vy: number) => void

  // Internal helpers
  pushHistorySnapshot: () => void
  restoreSnapshot: (snapshot: DataState, index: number) => void

  // Claims
  addClaim: (
    perspectiveId: string,
    sourceId: string,
    targetId: string,
    type: string,
    options?: { mutual?: boolean; startDate?: string; endDate?: string; notes?: string }
  ) => Claim | Claim[] // returns array if mutual
  updateClaim: (id: string, partial: Partial<Claim>) => Claim
  deleteClaim: (id: string) => void

  // Type configs
  ensureRelTypeConfig: (type: string) => RelationshipTypeConfig
  updateRelTypeConfig: (type: string, partial: Partial<RelationshipTypeConfig>) => RelationshipTypeConfig
  ensureGenderTypeConfig: (type: string) => GenderTypeConfig
  updateGenderTypeConfig: (type: string, partial: Partial<GenderTypeConfig>) => GenderTypeConfig

  // Synthesis
  addSynthesisView: (name: string, description: string, sql: string, visualMapping: VisualMapping) => SynthesisView
  updateSynthesisView: (id: string, partial: Partial<SynthesisView>) => SynthesisView
  deleteSynthesisView: (id: string) => void
  setActiveSynthesisView: (id: string | null) => void
  runSynthesisQuery: (sql: string) => SynthesisGraphData | { error: string }

  // Scope & filtering
  setScope: (scope: PermissionScope) => void
  togglePerspective: (personId: string) => void
  getScopedClaims: () => Claim[]
  toggleRelationshipTypeVisibility: (type: string) => void
  setTemporalFilter: (filter: 'all' | 'current' | 'ended') => void
  setTagFilter: (tags: string[], mode: 'or' | 'and') => void
  setSearchQuery: (query: string) => void

  // UI state
  setSelectedNode: (id: string | null) => void
  setSelectedEdge: (id: string | null) => void
  setContextMenu: (state: ContextMenuState | null) => void
  setInteractionMode: (mode: InteractionMode) => void
  setDetailPanel: (state: DetailPanelState | null) => void
  setInterviewMode: (state: InterviewModeState | null) => void
  setAnonymousMode: (enabled: boolean) => void
  setSimulationFrozen: (frozen: boolean) => void
  setLegendVisible: (visible: boolean) => void
  setTheme: (theme: 'light' | 'dark') => void
  toggleTheme: () => void
  setDebugMode: (enabled: boolean) => void
  toggleDebugMode: () => void
  setEditPerspective: (id: string | null) => void

  // Layout
  wipeLayout: () => void

  // Undo/redo
  undo: () => void
  redo: () => void
  canUndo: () => boolean
  canRedo: () => boolean

  // Import/export
  exportAll: () => ExportData
  importAll: (data: ExportData) => void
  exportPerspective: (perspectiveId: string) => PerspectiveExportData
  importPerspective: (data: PerspectiveExportData, matches: PersonMatch[]) => void

  // Helpers
  getPersonDisplayName: (id: string) => string
  getVisibleNodeIds: () => Set<string>
}

// Export types

export interface ExportData {
  version: number
  exportedAt: string
  people: Person[]
  claims: Claim[]
  relationshipTypeConfigs: RelationshipTypeConfig[]
  genderTypeConfigs: GenderTypeConfig[]
  synthesisViews: SynthesisView[]
}

export interface PerspectiveExportData {
  version: number
  exportedAt: string
  perspectiveId: string
  perspectiveName: string
  people: Person[]
  claims: Claim[]
}

export interface PersonMatch {
  importedId: string
  matchedId: string | null // null = create new
}

// Helper types for D3 force simulation

export interface SimulationNode extends Person {
  // d3-force adds these during simulation
  index?: number
  fx?: number | null
  fy?: number | null
}

export interface SimulationLink {
  source: string | SimulationNode
  target: string | SimulationNode
  claim: Claim
}
