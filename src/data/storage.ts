/**
 * localStorage persistence helpers
 *
 * Handles serialization of Maps and Sets, which don't JSON.stringify natively
 */

import type {
  DataState,
  ViewState,
  Person,
  Claim,
  RelationshipTypeConfig,
  GenderTypeConfig,
  SynthesisView,
} from '../types'

const DATA_STATE_KEY = 'ships-data'
const VIEW_STATE_KEY = 'ships-view'

// Serialization helpers

function mapToObject<K extends string, V>(map: Map<K, V>): Record<string, V> {
  const obj: Record<string, V> = {}
  for (const [key, value] of map) {
    obj[key] = value
  }
  return obj
}

function objectToMap<K extends string, V>(obj: Record<string, V>): Map<K, V> {
  const map = new Map<K, V>()
  for (const [key, value] of Object.entries(obj)) {
    map.set(key as K, value as V)
  }
  return map
}

function setToArray<T>(set: Set<T>): T[] {
  return Array.from(set)
}

function arrayToSet<T>(arr: T[]): Set<T> {
  return new Set(arr)
}

// Serializable types

interface SerializableDataState {
  people: Record<string, Person>
  claims: Record<string, Claim>
  relationshipTypeConfigs: Record<string, RelationshipTypeConfig>
  genderTypeConfigs: Record<string, GenderTypeConfig>
  synthesisViews: Record<string, SynthesisView>
}

interface SerializableViewState {
  scope: ViewState['scope']
  activeSynthesisViewId: string | null
  previousScope: ViewState['previousScope']
  isAnonymousMode: boolean
  isSimulationFrozen: boolean
  legendVisible: boolean
  visibleRelationshipTypes: string[]
  temporalFilter: 'all' | 'current' | 'ended'
  tagFilter: { tags: string[]; mode: 'or' | 'and' }
  searchQuery: string
  theme: 'light' | 'dark'
}

// Save functions

export function saveDataState(state: DataState): void {
  try {
    const serializable: SerializableDataState = {
      people: mapToObject(state.people),
      claims: mapToObject(state.claims),
      relationshipTypeConfigs: mapToObject(state.relationshipTypeConfigs),
      genderTypeConfigs: mapToObject(state.genderTypeConfigs),
      synthesisViews: mapToObject(state.synthesisViews),
    }

    localStorage.setItem(DATA_STATE_KEY, JSON.stringify(serializable))
  } catch (error) {
    console.error('Failed to save data state to localStorage:', error)
  }
}

export function saveViewState(state: ViewState): void {
  try {
    const serializable: SerializableViewState = {
      scope: state.scope,
      activeSynthesisViewId: state.activeSynthesisViewId,
      previousScope: state.previousScope,
      isAnonymousMode: state.isAnonymousMode,
      isSimulationFrozen: state.isSimulationFrozen,
      legendVisible: state.legendVisible,
      visibleRelationshipTypes: setToArray(state.visibleRelationshipTypes),
      temporalFilter: state.temporalFilter,
      tagFilter: state.tagFilter,
      searchQuery: state.searchQuery,
      theme: state.theme,
    }

    localStorage.setItem(VIEW_STATE_KEY, JSON.stringify(serializable))
  } catch (error) {
    console.error('Failed to save view state to localStorage:', error)
  }
}

// Load functions

export function loadDataState(): DataState | null {
  try {
    const json = localStorage.getItem(DATA_STATE_KEY)
    if (!json) return null

    const serializable: SerializableDataState = JSON.parse(json)

    return {
      people: objectToMap(serializable.people),
      claims: objectToMap(serializable.claims),
      relationshipTypeConfigs: objectToMap(
        serializable.relationshipTypeConfigs
      ),
      genderTypeConfigs: objectToMap(serializable.genderTypeConfigs),
      synthesisViews: objectToMap(serializable.synthesisViews),
    }
  } catch (error) {
    console.error('Failed to load data state from localStorage:', error)
    return null
  }
}

export function loadViewState(): Partial<ViewState> | null {
  try {
    const json = localStorage.getItem(VIEW_STATE_KEY)
    if (!json) return null

    const serializable: SerializableViewState = JSON.parse(json)

    return {
      scope: serializable.scope,
      activeSynthesisViewId: serializable.activeSynthesisViewId,
      previousScope: serializable.previousScope,
      isAnonymousMode: serializable.isAnonymousMode,
      isSimulationFrozen: serializable.isSimulationFrozen,
      legendVisible: serializable.legendVisible,
      visibleRelationshipTypes: arrayToSet(
        serializable.visibleRelationshipTypes
      ),
      temporalFilter: serializable.temporalFilter,
      tagFilter: serializable.tagFilter,
      searchQuery: serializable.searchQuery,
      theme: serializable.theme ?? 'dark',
    }
  } catch (error) {
    console.error('Failed to load view state from localStorage:', error)
    return null
  }
}

// Clear all

export function clearAllData(): void {
  try {
    localStorage.removeItem(DATA_STATE_KEY)
    localStorage.removeItem(VIEW_STATE_KEY)
  } catch (error) {
    console.error('Failed to clear localStorage:', error)
  }
}
