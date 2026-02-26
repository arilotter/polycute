import { GraphView } from './graph/GraphView'
import { Legend } from './components/Legend'
import { ThemeToggle } from './components/ThemeToggle'
import useStore from './store/useStore'

export default function App() {
  const theme = useStore((s) => s.theme)

  return (
    <div
      className="relative w-full h-full transition-colors duration-200"
      style={{
        backgroundColor: theme === 'dark' ? '#0a0a0a' : '#f9fafb',
      }}
    >
      <GraphView />
      <Legend />
      <ThemeToggle />
    </div>
  )
}
