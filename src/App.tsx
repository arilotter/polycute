import { GraphView } from './graph/GraphView'
import { Legend } from './components/Legend'
import { ThemeToggle } from './components/ThemeToggle'
import { TopBar } from './components/TopBar'
import { Sidebar } from './components/Sidebar'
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
      <TopBar />
      <Sidebar />
      <div
        className="absolute"
        style={{
          top: '33px',
          left: '193px',
          right: 0,
          bottom: 0,
        }}
      >
        <GraphView />
      </div>
      <Legend />
      <ThemeToggle />
    </div>
  )
}
