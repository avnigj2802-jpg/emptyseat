import { areas } from './data/mockAreas'
import AreaCard from './components/AreaCard'

function App() {
  const seatAreas = areas.filter((a) => a.kind === 'seating')
  const freeSeats = seatAreas.reduce((sum, a) => sum + a.free, 0)
  const totalSeats = seatAreas.reduce((sum, a) => sum + a.total, 0)

  const groundAreas = areas.filter((a) => a.floor === 'ground')
  const firstAreas = areas.filter((a) => a.floor === 'first')

  return (
    <div className="app">
      <header>
        <h1>emptyseat</h1>
        <p className="subtitle">Library seat availability</p>
      </header>

      <section className="summary">
        <div className="big">{freeSeats}</div>
        <p>of {totalSeats} seats free right now</p>
      </section>

      <h2 className="floor-title">Ground Floor</h2>
      {groundAreas.map((area) => (
        <AreaCard key={area.id} area={area} />
      ))}

      <h2 className="floor-title">First Floor</h2>
      {firstAreas.map((area) => (
        <AreaCard key={area.id} area={area} />
      ))}
    </div>
  )
}

export default App