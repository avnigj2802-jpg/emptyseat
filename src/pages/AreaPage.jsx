import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import BookingSheet from '../components/BookingSheet.jsx'

const STATUS_TEXT = { free: 'Free', reserved: 'Reserved', occupied: 'In use' }

function clockLabel(t) {
  const [h, m] = t.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return m ? `${h12}:${String(m).padStart(2, '0')} ${suffix}` : `${h12} ${suffix}`
}

function AreaPage() {
  const { areaId } = useParams()
  const [area, setArea] = useState(null)
  const [spaces, setSpaces] = useState([])
  const [selected, setSelected] = useState(null)
  const [notice, setNotice] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      await supabase.rpc('release_no_shows')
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
  }, [areaId, reloadKey])

  useEffect(() => {
    const timer = setInterval(() => setReloadKey((k) => k + 1), 30000)
    return () => clearInterval(timer)
  }, [])

  if (loading) return <div className="app"><p>Loading...</p></div>
  if (error) return <div className="app"><p>Error: {error}</p></div>
  if (area.kind === 'seating') return <Navigate to="/" replace />

  const freeCount = spaces.filter((s) => s.status === 'free').length

  return (
    <div className={selected ? 'app has-sheet' : 'app'}>
      <Link to="/" className="back">← Back to floor plan</Link>
      <h1>{area.name}</h1>
      <p className="subtitle">
        {freeCount} of {spaces.length} free · Open {clockLabel(area.opens_at)} to {clockLabel(area.closes_at)}
      </p>

      {notice && <div className="notice">{notice}</div>}

      <div style={{ marginTop: 12 }}>
        {spaces.map((s) => (
          <div className="card" key={s.id}>
            <div className="card-top">
              <h3>{s.label}</h3>
              <span className={`pill ${s.status}`}>{STATUS_TEXT[s.status]}</span>
            </div>
            {s.type === 'room' && (
              <p className="hours">
                Seats up to {s.capacity} · minimum group of {s.min_group}
              </p>
            )}
            {s.type === 'charging' && (
              <p className="hours">Time limit {area.max_booking_minutes} minutes</p>
            )}
            {s.status === 'free' ? (
              <button
                className="book-btn"
                onClick={() => { setSelected(s); setNotice(null) }}
              >
                {s.type === 'room' ? 'Book this room' : 'Book this spot'}
              </button>
            ) : (
              <p className="unavail">Not available right now</p>
            )}
          </div>
        ))}
      </div>

      {selected && (
        <BookingSheet
          key={selected.id}
          space={selected}
          area={area}
          onClose={() => setSelected(null)}
          onBooked={() => {
            setSelected(null)
            setNotice('Booked. Open My booking to see it and scan the QR code when you arrive.')
            setReloadKey((k) => k + 1)
          }}
          onTaken={() => {
            setSelected(null)
            setNotice('Someone just booked that one. Please pick another.')
            setReloadKey((k) => k + 1)
          }}
        />
      )}
    </div>
  )
}

export default AreaPage