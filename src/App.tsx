import { GraphView } from './graph/GraphView'
import { Legend } from './components/Legend'
import { ThemeToggle } from './components/ThemeToggle'
import useStore from './store/useStore'

export default function App() {
  const theme = useStore((s) => s.theme)

  return (
    <div
      className="relative w-full h-full transition-colors"
      style={{
        backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
      }}
    >
      <GraphView />
      <Legend />
      <ThemeToggle />
    </div>
  )
}
