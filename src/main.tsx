import React from 'react'
import ReactDOM from 'react-dom/client'
import { enableMapSet } from 'immer'
import App from './App'
import './index.css'
import './styles/primitives.css'
import { initPersistence } from './data/persistence'
import useStore from './store/useStore'
import { injectThemeVars } from './styles/theme'

// Enable Immer MapSet plugin (required for Map and Set support)
enableMapSet()

// Initialize persistence (loads data + sets up auto-save)
initPersistence()

// Initialize theme variables
const savedTheme = (localStorage.getItem('theme') as 'dark' | 'light') || 'dark'
injectThemeVars(savedTheme)

// Expose store on window for console testing (Phase 1 verification)
if (typeof window !== 'undefined') {
  ;(window as any).store = useStore
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
