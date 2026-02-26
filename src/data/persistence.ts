/**
 * Persistence layer
 *
 * Initializes auto-save subscriptions and handles data loading on startup
 */

import useStore from '../store/useStore'
import { loadDataState, loadViewState, saveDataState, saveViewState } from './storage'
import { PREBUILT_VIEWS } from '../types/synthesis'
import type { SynthesisView } from '../types'
import { injectThemeVars } from '../styles/theme'

let dataSaveTimeout: ReturnType<typeof setTimeout> | null = null
let viewSaveTimeout: ReturnType<typeof setTimeout> | null = null

const DATA_SAVE_DEBOUNCE_MS = 500
const VIEW_SAVE_DEBOUNCE_MS = 300

export function initPersistence(): void {
  const store = useStore.getState()

  // Load saved data
  const savedDataState = loadDataState()
  if (savedDataState) {
    useStore.setState({
      people: savedDataState.people,
      claims: savedDataState.claims,
      relationshipTypeConfigs: savedDataState.relationshipTypeConfigs,
      genderTypeConfigs: savedDataState.genderTypeConfigs,
      synthesisViews: savedDataState.synthesisViews,
    })
  }

  // Load prebuilt synthesis views (always, they're code-defined)
  const synthesisViews = new Map(useStore.getState().synthesisViews)
  for (const prebuilt of PREBUILT_VIEWS) {
    if (!synthesisViews.has(prebuilt.id)) {
      const view: SynthesisView = {
        ...prebuilt
      }
      synthesisViews.set(prebuilt.id, view)
    }
  }
  useStore.setState({ synthesisViews })

  // Set default active synthesis view to "omniscient" if none is set
  const currentActiveSynthesisViewId = useStore.getState().activeSynthesisViewId
  if (!currentActiveSynthesisViewId) {
    useStore.setState({ activeSynthesisViewId: 'omniscient' })
  }

  // Load saved view state
  const savedViewState = loadViewState()
  if (savedViewState) {
    useStore.setState(savedViewState)
  }

  // Always inject theme vars after loading state to ensure they match
  const currentTheme = useStore.getState().theme
  injectThemeVars(currentTheme)

  // Take initial history snapshot
  store.pushHistorySnapshot()

  // Subscribe to data state changes with debounce
  useStore.subscribe(
    (state) => ({
      people: state.people,
      claims: state.claims,
      relationshipTypeConfigs: state.relationshipTypeConfigs,
      genderTypeConfigs: state.genderTypeConfigs,
      synthesisViews: state.synthesisViews,
    }),
    (dataState) => {
      if (dataSaveTimeout) clearTimeout(dataSaveTimeout)
      dataSaveTimeout = setTimeout(() => {
        saveDataState(dataState)
      }, DATA_SAVE_DEBOUNCE_MS)
    },
    { equalityFn: () => false } // Always trigger (we're debouncing anyway)
  )

  // Subscribe to view state changes with debounce
  useStore.subscribe(
    (state) => ({
      scope: state.scope,
      activeSynthesisViewId: state.activeSynthesisViewId,
      previousScope: state.previousScope,
      isAnonymousMode: state.isAnonymousMode,
      isSimulationFrozen: state.isSimulationFrozen,
      legendVisible: state.legendVisible,
      visibleRelationshipTypes: state.visibleRelationshipTypes,
      temporalFilter: state.temporalFilter,
      tagFilter: state.tagFilter,
      searchQuery: state.searchQuery,
      theme: state.theme,
    }),
    (viewState) => {
      if (viewSaveTimeout) clearTimeout(viewSaveTimeout)
      viewSaveTimeout = setTimeout(() => {
        saveViewState(viewState)
      }, VIEW_SAVE_DEBOUNCE_MS)
    },
    { equalityFn: () => false }
  )
}
