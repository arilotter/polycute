import { GraphView } from './graph/GraphView'
import { Legend } from './components/Legend'

export default function App() {
  return (
    <div className="relative w-full h-full">
      <GraphView />
      <Legend />
    </div>
  )
}
