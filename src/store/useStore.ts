import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import type {
  AppState,
  StoreActions,
  Person,
  Claim,
  RelationshipTypeConfig,
  GenderTypeConfig,
  SynthesisView,
  PermissionScope,
  VisualMapping,
  ExportData,
  PerspectiveExportData,
  PersonMatch,
  DataState,
  SynthesisGraphData,
} from '../types'
import { generateId } from '../utils/ids'
import { now } from '../utils/dates'
import { getNextColor, getNextShape } from '../utils/colors'
import { scopeClaims } from '../data/permissions'
import { anonymousMapper } from '../utils/anonymous'
import { injectThemeVars } from '../styles/theme'
import { runSynthesisQuery as runQuery, mapQueryResultToGraphData } from '../synthesis/engine'

type Store = AppState & StoreActions

const DEFAULT_SCOPE: PermissionScope = []

const useStore = create<Store>()(
  subscribeWithSelector(
    immer((set, get) => ({
      // DataState
      people: new Map(),
      claims: new Map(),
      relationshipTypeConfigs: new Map(),
      genderTypeConfigs: new Map(),
      synthesisViews: new Map(),

      // ViewState
      scope: DEFAULT_SCOPE,
      activeSynthesisViewId: null,
      previousScope: null,
      isAnonymousMode: false,
      isSimulationFrozen: false,
      legendVisible: true,
      visibleRelationshipTypes: new Set(),
      temporalFilter: 'all',
      tagFilter: { tags: [], mode: 'or' },
      searchQuery: '',
      theme: 'dark',

      // UIState
      selectedNodeId: null,
      selectedEdgeId: null,
      contextMenu: null,
      interactionMode: { kind: 'normal' },
      detailPanelState: null,
      interviewModeState: null,
      debugMode: false,
      editPerspectiveId: null,

      // History
      history: {
        snapshots: [],
        currentIndex: -1,
      },

      // People actions
      addPerson: (names: string[], genderType: string) => {
        const id = generateId()
        const person: Person = {
          id,
          names,
          uuidAliases: [],
          genderType,
          location: null,
          socialMediaLink: null,
          notes: null,
          tags: [],
          x: undefined,
          y: undefined,
          vx: undefined,
          vy: undefined,
          createdAt: now(),
          updatedAt: now(),
        }

        set((s) => {
          s.people.set(id, person)
        })

        get().ensureGenderTypeConfig(genderType)
        get().pushHistorySnapshot()

        return person
      },

      updatePerson: (id: string, partial: Partial<Person>) => {
        let updated!: Person

        set((s) => {
          const person = s.people.get(id)
          if (!person) throw new Error(`Person ${id} not found`)

          // Don't update updatedAt for layout changes
          const isLayoutOnly =
            Object.keys(partial).every((k) =>
              ['x', 'y', 'vx', 'vy'].includes(k)
            )

          Object.assign(person, partial)
          if (!isLayoutOnly) {
            person.updatedAt = now()
          }

          updated = person
        })

        // If gender type changed, ensure config exists
        if (partial.genderType) {
          get().ensureGenderTypeConfig(partial.genderType)
        }

        // Only push history if not layout-only
        const isLayoutOnly =
          Object.keys(partial).every((k) => ['x', 'y', 'vx', 'vy'].includes(k))
        if (!isLayoutOnly) {
          get().pushHistorySnapshot()
        }

        return updated
      },

      deletePerson: (id: string) => {
        set((s) => {
          // Cascade delete: remove all claims involving this person
          const claimsToDelete: string[] = []
          for (const [claimId, claim] of s.claims) {
            if (
              claim.perspectiveId === id ||
              claim.sourceId === id ||
              claim.targetId === id
            ) {
              claimsToDelete.push(claimId)
            }
          }

          for (const claimId of claimsToDelete) {
            s.claims.delete(claimId)
          }

          s.people.delete(id)
        })

        get().pushHistorySnapshot()
      },

      updateNodePosition: (
        id: string,
        x: number,
        y: number,
        vx: number,
        vy: number
      ) => {
        set((s) => {
          const person = s.people.get(id)
          if (person) {
            person.x = x
            person.y = y
            person.vx = vx
            person.vy = vy
            // Do NOT update updatedAt for layout changes
          }
        })
      },

      // Claims actions
      addClaim: (
        perspectiveId: string,
        sourceId: string,
        targetId: string,
        type: string,
        options = {}
      ) => {
        const { mutual = false, startDate, endDate, notes } = options

        const createClaim = (src: string, tgt: string): Claim => {
          const id = generateId()
          const claim: Claim = {
            id,
            perspectiveId,
            sourceId: src,
            targetId: tgt,
            type,
            startDate: startDate ?? null,
            endDate: endDate ?? null,
            notes: notes ?? null,
            createdAt: now(),
            updatedAt: now(),
          }

          set((s) => {
            s.claims.set(id, claim)
          })

          return claim
        }

        const claim1 = createClaim(sourceId, targetId)

        get().ensureRelTypeConfig(type)
        get().pushHistorySnapshot()

        if (mutual) {
          const claim2 = createClaim(targetId, sourceId)
          return [claim1, claim2]
        }

        return claim1
      },

      updateClaim: (id: string, partial: Partial<Claim>) => {
        let updated!: Claim

        set((s) => {
          const claim = s.claims.get(id)
          if (!claim) throw new Error(`Claim ${id} not found`)

          Object.assign(claim, partial)
          claim.updatedAt = now()

          updated = claim
        })

        if (partial.type) {
          get().ensureRelTypeConfig(partial.type)
        }

        get().pushHistorySnapshot()

        return updated
      },

      deleteClaim: (id: string) => {
        set((s) => {
          s.claims.delete(id)
        })

        get().pushHistorySnapshot()
      },

      // Type config actions
      ensureRelTypeConfig: (type: string) => {
        const existing = get().relationshipTypeConfigs.get(type)
        if (existing) {
          return existing
        }

        const config: RelationshipTypeConfig = {
          type,
          color: getNextColor(),
          lineWidth: 2,
          lineStyle: 'solid',
          endedOpacity: 0.4,
          endedLineStyle: 'dashed',
          usageCount: 1,
        }

        set((s) => {
          s.relationshipTypeConfigs.set(type, config)
          // Auto-add to visible types
          s.visibleRelationshipTypes.add(type)
        })

        return config
      },

      updateRelTypeConfig: (
        type: string,
        partial: Partial<RelationshipTypeConfig>
      ) => {
        let updated!: RelationshipTypeConfig

        set((s) => {
          const config = s.relationshipTypeConfigs.get(type)
          if (!config) throw new Error(`RelTypeConfig ${type} not found`)

          Object.assign(config, partial)
          updated = config
        })

        return updated
      },

      ensureGenderTypeConfig: (type: string) => {
        const existing = get().genderTypeConfigs.get(type)
        if (existing) {
          return existing
        }

        const config: GenderTypeConfig = {
          type,
          color: getNextColor(),
          shape: getNextShape(),
          usageCount: 1,
        }

        set((s) => {
          s.genderTypeConfigs.set(type, config)
        })

        return config
      },

      updateGenderTypeConfig: (
        type: string,
        partial: Partial<GenderTypeConfig>
      ) => {
        let updated!: GenderTypeConfig

        set((s) => {
          const config = s.genderTypeConfigs.get(type)
          if (!config) throw new Error(`GenderTypeConfig ${type} not found`)

          Object.assign(config, partial)
          updated = config
        })

        return updated
      },

      // Synthesis actions
      addSynthesisView: (
        name: string,
        description  :string,
        sql: string,
        visualMapping: VisualMapping
      ) => {
        const id = generateId()
        const view: SynthesisView = {
          id,
          name,
          description,
          sql,
          visualMapping,
          isBuiltin: false,
          createdAt: now(),
          updatedAt: now(),
        }

        set((s) => {
          s.synthesisViews.set(id, view)
        })

        get().pushHistorySnapshot()

        return view
      },

      updateSynthesisView: (id: string, partial: Partial<SynthesisView>) => {
        let updated!: SynthesisView

        set((s) => {
          const view = s.synthesisViews.get(id)
          if (!view) throw new Error(`SynthesisView ${id} not found`)

          Object.assign(view, partial)
          view.updatedAt = now()

          updated = view
        })

        get().pushHistorySnapshot()

        return updated
      },

      deleteSynthesisView: (id: string) => {
        set((s) => {
          const view = s.synthesisViews.get(id)
          if (view?.isBuiltin) {
            throw new Error('Cannot delete builtin synthesis view')
          }
          s.synthesisViews.delete(id)

          // If this was the active view, clear it
          if (s.activeSynthesisViewId === id) {
            s.activeSynthesisViewId = null
          }
        })

        get().pushHistorySnapshot()
      },

      setActiveSynthesisView: (id: string | null) => {
        set((s) => {
          if (id && !s.previousScope) {
            // Save current scope before switching to synthesis
            s.previousScope = s.scope
          }

          s.activeSynthesisViewId = id

          if (id) {
            // Switch to omniscient for synthesis (empty array = everyone)
            s.scope = []
          } else if (s.previousScope) {
            // Restore previous scope
            s.scope = s.previousScope
            s.previousScope = null
          }
        })
      },

      runSynthesisQuery: (
        sql: string
      ): SynthesisGraphData | { error: string } => {
        const state = get()

        // Get all claims and people
        const allClaims = Array.from(state.claims.values())
        const allPeople = Array.from(state.people.values())

        // Run the query with current scope
        const result = runQuery(sql, allClaims, allPeople, state.scope)

        // Map results to graph data
        return mapQueryResultToGraphData(result)
      },

      // Scope & filtering actions
      setScope: (scope: PermissionScope) => {
        set((s) => {
          s.scope = scope
        })
      },

      togglePerspective: (personId: string) => {
        set((s) => {
          const currentIds = s.scope
          const hasId = currentIds.includes(personId)

          if (hasId) {
            // Remove this person
            s.scope = currentIds.filter((id) => id !== personId)
          } else {
            // Add this person
            s.scope = [...currentIds, personId]
          }
        })
      },

      getScopedClaims: () => {
        const { claims, scope } = get()
        return scopeClaims(Array.from(claims.values()), scope)
      },

      toggleRelationshipTypeVisibility: (type: string) => {
        set((s) => {
          if (s.visibleRelationshipTypes.has(type)) {
            s.visibleRelationshipTypes.delete(type)
          } else {
            s.visibleRelationshipTypes.add(type)
          }
        })
      },

      setTemporalFilter: (filter) => {
        set((s) => {
          s.temporalFilter = filter
        })
      },

      setTagFilter: (tags, mode) => {
        set((s) => {
          s.tagFilter = { tags, mode }
        })
      },

      setSearchQuery: (query) => {
        set((s) => {
          s.searchQuery = query
        })
      },

      // UI state actions
      setSelectedNode: (id) => {
        set((s) => {
          s.selectedNodeId = id
        })
      },

      setSelectedEdge: (id) => {
        set((s) => {
          s.selectedEdgeId = id
        })
      },

      setContextMenu: (state) => {
        set((s) => {
          s.contextMenu = state
        })
      },

      setInteractionMode: (mode) => {
        set((s) => {
          s.interactionMode = mode
        })
      },

      setDetailPanel: (state) => {
        set((s) => {
          s.detailPanelState = state
        })
      },

      setInterviewMode: (state) => {
        set((s) => {
          s.interviewModeState = state
        })
      },

      setAnonymousMode: (enabled) => {
        set((s) => {
          s.isAnonymousMode = enabled
        })
        if (!enabled) {
          anonymousMapper.clear()
        }
      },

      setSimulationFrozen: (frozen) => {
        set((s) => {
          s.isSimulationFrozen = frozen
        })
      },

      setLegendVisible: (visible) => {
        set((s) => {
          s.legendVisible = visible
        })
      },

      setTheme: (theme) => {
        set((s) => {
          s.theme = theme
        })
      },

      toggleTheme: () => {
        set((s) => {
          s.theme = s.theme === 'dark' ? 'light' : 'dark'
          injectThemeVars(s.theme)
        })
      },

      setDebugMode: (enabled) => {
        set((s) => {
          s.debugMode = enabled
        })
      },

      toggleDebugMode: () => {
        set((s) => {
          s.debugMode = !s.debugMode
        })
      },

      setEditPerspective: (id) => {
        set((s) => {
          s.editPerspectiveId = id
        })
      },

      // Layout actions
      wipeLayout: () => {
        set((s) => {
          for (const person of s.people.values()) {
            person.x = undefined
            person.y = undefined
            person.vx = undefined
            person.vy = undefined
          }
        })
      },

      // Undo/redo - these will be implemented after the helper
      undo: () => {
        const { history } = get()
        if (history.currentIndex > 0) {
          const snapshot = history.snapshots[history.currentIndex - 1]
          if (snapshot) {
            get().restoreSnapshot(snapshot, history.currentIndex - 1)
          }
        }
      },

      redo: () => {
        const { history } = get()
        if (history.currentIndex < history.snapshots.length - 1) {
          const snapshot = history.snapshots[history.currentIndex + 1]
          if (snapshot) {
            get().restoreSnapshot(snapshot, history.currentIndex + 1)
          }
        }
      },

      canUndo: () => {
        return get().history.currentIndex > 0
      },

      canRedo: () => {
        const { history } = get()
        return history.currentIndex < history.snapshots.length - 1
      },

      // Helper for undo/redo
      pushHistorySnapshot: () => {
        set((s) => {
          const snapshot = extractDataState(s)

          // If we're not at the end, truncate future
          if (s.history.currentIndex < s.history.snapshots.length - 1) {
            s.history.snapshots = s.history.snapshots.slice(
              0,
              s.history.currentIndex + 1
            )
          }

          s.history.snapshots.push(snapshot)
          s.history.currentIndex = s.history.snapshots.length - 1

          // Limit history size (optional, for now keep unlimited)
          // Could add: if (s.history.snapshots.length > 100) { ... }
        })
      },

      restoreSnapshot: (snapshot: DataState, index: number) => {
        set((s) => {
          // Save current layout positions
          const layoutPositions = new Map<string, { x: number | undefined; y: number | undefined; vx: number | undefined; vy: number | undefined }>()
          for (const [id, person] of s.people) {
            layoutPositions.set(id, {
              x: person.x,
              y: person.y,
              vx: person.vx,
              vy: person.vy,
            })
          }

          // Clear existing Maps (Immer doesn't allow reassignment)
          s.people.clear()
          s.claims.clear()
          s.relationshipTypeConfigs.clear()
          s.genderTypeConfigs.clear()
          s.synthesisViews.clear()

          // Repopulate from snapshot with deep copies
          for (const [id, person] of snapshot.people) {
            s.people.set(id, { ...person })
          }
          for (const [id, claim] of snapshot.claims) {
            s.claims.set(id, { ...claim })
          }
          for (const [type, config] of snapshot.relationshipTypeConfigs) {
            s.relationshipTypeConfigs.set(type, { ...config })
          }
          for (const [type, config] of snapshot.genderTypeConfigs) {
            s.genderTypeConfigs.set(type, { ...config })
          }
          for (const [id, view] of snapshot.synthesisViews) {
            s.synthesisViews.set(id, { ...view, visualMapping: { ...view.visualMapping } })
          }

          // Re-apply layout positions
          for (const [id, person] of s.people) {
            const layout = layoutPositions.get(id)
            if (layout) {
              person.x = layout.x
              person.y = layout.y
              person.vx = layout.vx
              person.vy = layout.vy
            }
          }

          s.history.currentIndex = index
        })
      },

      // Import/export actions
      exportAll: () => {
        const state = get()
        return {
          version: 1,
          exportedAt: now(),
          people: Array.from(state.people.values()),
          claims: Array.from(state.claims.values()),
          relationshipTypeConfigs: Array.from(
            state.relationshipTypeConfigs.values()
          ),
          genderTypeConfigs: Array.from(state.genderTypeConfigs.values()),
          synthesisViews: Array.from(state.synthesisViews.values()),
        }
      },

      importAll: (data: ExportData) => {
        set((s) => {
          s.people = new Map(data.people.map((p) => [p.id, p]))
          s.claims = new Map(data.claims.map((c) => [c.id, c]))
          s.relationshipTypeConfigs = new Map(
            data.relationshipTypeConfigs.map((rc) => [rc.type, rc])
          )
          s.genderTypeConfigs = new Map(
            data.genderTypeConfigs.map((gc) => [gc.type, gc])
          )
          s.synthesisViews = new Map(
            data.synthesisViews.map((sv) => [sv.id, sv])
          )

          // Reset history
          s.history = { snapshots: [], currentIndex: -1 }
        })

        get().pushHistorySnapshot()
      },

      exportPerspective: (perspectiveId: string) => {
        const state = get()
        const perspective = state.people.get(perspectiveId)
        if (!perspective) throw new Error('Perspective not found')

        const claims = Array.from(state.claims.values()).filter(
          (c) => c.perspectiveId === perspectiveId
        )

        const involvedPeopleIds = new Set<string>([perspectiveId])
        for (const claim of claims) {
          involvedPeopleIds.add(claim.sourceId)
          involvedPeopleIds.add(claim.targetId)
        }

        const people = Array.from(involvedPeopleIds)
          .map((id) => state.people.get(id))
          .filter((p): p is Person => p !== undefined)

        return {
          version: 1,
          exportedAt: now(),
          perspectiveId,
          perspectiveName: perspective.names[0] ?? 'unknown',
          people,
          claims,
        }
      },

      importPerspective: (data: PerspectiveExportData, matches: PersonMatch[]) => {
        // Create ID mapping: imported ID -> canonical ID
        const idMap = new Map<string, string>()
        const newPeople: Person[] = []

        for (const match of matches) {
          if (match.matchedId) {
            // Existing person
            idMap.set(match.importedId, match.matchedId)

            // Add UUID alias and merge names
            set((s) => {
              const person = s.people.get(match.matchedId!)
              if (person) {
                if (!person.uuidAliases.includes(match.importedId)) {
                  person.uuidAliases.push(match.importedId)
                }

                // Find imported person's names
                const importedPerson = data.people.find(
                  (p) => p.id === match.importedId
                )
                if (importedPerson) {
                  for (const name of importedPerson.names) {
                    if (!person.names.includes(name)) {
                      person.names.push(name)
                    }
                  }
                }
              }
            })
          } else {
            // New person
            const importedPerson = data.people.find(
              (p) => p.id === match.importedId
            )
            if (importedPerson) {
              const newId = generateId()
              idMap.set(match.importedId, newId)

              const person: Person = {
                ...importedPerson,
                id: newId,
                uuidAliases: [match.importedId],
              }
              newPeople.push(person)
            }
          }
        }

        // Add new people
        set((s) => {
          for (const person of newPeople) {
            s.people.set(person.id, person)
            get().ensureGenderTypeConfig(person.genderType)
          }
        })

        // Remap and import claims
        const remappedClaims = data.claims.map((claim) => ({
          ...claim,
          id: generateId(),
          perspectiveId: idMap.get(claim.perspectiveId) ?? claim.perspectiveId,
          sourceId: idMap.get(claim.sourceId) ?? claim.sourceId,
          targetId: idMap.get(claim.targetId) ?? claim.targetId,
        }))

        set((s) => {
          for (const claim of remappedClaims) {
            // Deduplicate: skip if identical claim exists
            const isDuplicate = Array.from(s.claims.values()).some(
              (existing) =>
                existing.perspectiveId === claim.perspectiveId &&
                existing.sourceId === claim.sourceId &&
                existing.targetId === claim.targetId &&
                existing.type === claim.type
            )

            if (!isDuplicate) {
              s.claims.set(claim.id, claim)
              get().ensureRelTypeConfig(claim.type)
            }
          }
        })

        get().pushHistorySnapshot()
      },

      // Helpers
      getPersonDisplayName: (id: string) => {
        const { people, isAnonymousMode } = get()
        const person = people.get(id)
        if (!person) return 'Unknown'

        if (isAnonymousMode) {
          return anonymousMapper.getAnonymousName(id)
        }

        return person.names[0] ?? 'Unnamed'
      },

      getVisibleNodeIds: () => {
        const scopedClaims = get().getScopedClaims()
        const ids = new Set<string>()
        for (const claim of scopedClaims) {
          ids.add(claim.sourceId)
          ids.add(claim.targetId)
        }
        return ids
      },
    }))
  )
)

// Helper to extract DataState from AppState
function extractDataState(state: AppState): DataState {
  return {
    people: new Map(state.people),
    claims: new Map(state.claims),
    relationshipTypeConfigs: new Map(state.relationshipTypeConfigs),
    genderTypeConfigs: new Map(state.genderTypeConfigs),
    synthesisViews: new Map(state.synthesisViews),
  }
}

export default useStore
