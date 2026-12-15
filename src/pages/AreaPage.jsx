import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function AreaPage() {
  const { areaId } = useParams()
  const [area, setArea] = useState(null)
  const [spaces, setSpaces] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      const areaRes = await supabase.from('areas').select('*').eq('id', areaId).single()
      const spacesRes = await supabase
        .from('spaces_live')
        .select('*')
        .eq('area_id', areaId)
        .order('id')

      if (areaRes.error || spacesRes.error) {
        setError((areaRes.error || spacesRes.error).message)
      } else {
        setArea(areaRes.data)
        setSpaces(spacesRes.data)
      }
      setLoading(false)
    }
    load()
  }, [areaId])

  if (loading) return <div className="app"><p>Loading...</p></div>
  if (error) return <div className="app"><p>Error: {error}</p></div>

  const freeCount = spaces.filter((s) => s.status === 'free').length

  // group seats by table number
  const tables = {}
  spaces.forEach((s) => {
    if (!tables[s.table_no]) tables[s.table_no] = []
    tables[s.table_no].push(s)
  })

  return (
    <div className="app">
      <Link to="/" className="back">← Back</Link>
      <h1>{area.name}</h1>
      <p className="subtitle">
        {freeCount} of {spaces.length} free · {area.is_silent ? 'Silent zone' : 'Group talk OK'}
      </p>

      <div className="legend">
        <span><span className="dot free"></span>Free</span>
        <span><span className="dot reserved"></span>Reserved</span>
        <span><span className="dot occupied"></span>Occupied</span>
      </div>

      {area.kind === 'seating' && (
        <div className="tables">
          {Object.keys(tables).map((tableNo) => (
            <div className="table" key={tableNo}>
              <div className="table-label">Table {tableNo}</div>
              <div className="seats">
                {tables[tableNo].map((seat) => (
                  <button
                    key={seat.id}
                    className={`seat ${seat.status}`}
                    disabled={seat.status !== 'free'}
                    title={seat.label}
                  >
                    {seat.seat_no}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {area.kind !== 'seating' &&
        spaces.map((s) => (
          <div className="card" key={s.id}>
            <div className="card-top">
              <h3>{s.label}</h3>
              <span className={`pill ${s.status}`}>{s.status}</span>
            </div>
            {s.type === 'room' && (
              <p className="hours">
                Seats {s.capacity} · minimum group of {s.min_group}
              </p>
            )}
          </div>
        ))}
    </div>
  )
}

export default AreaPage