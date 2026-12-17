import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext.jsx'

const GRACE_MS = 15 * 60 * 1000

function countdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function clock(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function MyBooking() {
  const { user, ready } = useAuth()
  const navigate = useNavigate()
  const userId = user ? user.id : null

  const [bookings, setBookings] = useState([])
  const [now, setNow] = useState(Date.now())
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000)
    const refresh = setInterval(() => setReloadKey((k) => k + 1), 30000)
    return () => {
      clearInterval(tick)
      clearInterval(refresh)
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    if (!userId) {
      navigate('/login', { state: { from: '/my-booking' } })
      return
    }

    async function load() {
      await supabase.rpc('release_no_shows')

      const { data, error: loadError } = await supabase
        .from('reservations')
        .select('id, start_time, end_time, status, group_size, spaces(label, table_no, seat_no, areas(name))')
        .eq('user_id', userId)
        .in('status', ['reserved', 'checked_in'])
        .gt('end_time', new Date().toISOString())
        .order('start_time')

      if (loadError) setError(loadError.message)
      else setBookings(data)
      setLoading(false)
    }
    load()
  }, [ready, userId, reloadKey, navigate])

  async function changeStatus(id, status) {
    setError(null)
    const { error: updateError } = await supabase
      .from('reservations')
      .update({ status })
      .eq('id', id)
    if (updateError) setError(updateError.message)
    setReloadKey((k) => k + 1)
  }

  if (!ready || loading) return <div className="app"><p>Loading...</p></div>

  return (
    <div className="app">
      <Link to="/" className="back">← Back to floor plan</Link>
      <h1>My booking</h1>

      {error && <div className="auth-msg error">{error}</div>}

      {bookings.length === 0 && (
        <div className="card">
          <p>You have no active booking.</p>
          <Link to="/" className="link-btn">Find a seat</Link>
        </div>
      )}

      {bookings.map((b) => {
        const start = new Date(b.start_time).getTime()
        const end = new Date(b.end_time).getTime()
        const msLeftToCheckIn = start + GRACE_MS - now
        const space = b.spaces
        const areaName = space && space.areas ? space.areas.name : ''

        return (
          <div className="booking-card" key={b.id}>
            <div className="card-top">
              <h3>{areaName}</h3>
              <span className={`pill ${b.status === 'checked_in' ? 'occupied' : 'reserved'}`}>
                {b.status === 'checked_in' ? 'Checked in' : 'Waiting for check-in'}
              </span>
            </div>
              <p className="booking-seat">
                {space && space.table_no
                  ? `Table ${space.table_no} · Seat ${space.seat_no}`
                  :space ? space.label : ''}
            </p>
            {b.group_size > 1 && <p className="hours">Group of {b.group_size}</p>}
            <p className="hours">
              {clock(b.start_time)} to {clock(b.end_time)}
            </p>

            
            {b.status === 'checked_in' && (
              <p className="countdown ok">Time left: {countdown(end - now)}</p>
            )}
                        {b.status === 'reserved' && msLeftToCheckIn > 0 && (
              <p className="scan-hint">
                To check in, scan the QR code on your seat with your phone camera.
              </p>
            )}
            <div className="btn-row">
              {b.status === 'reserved' && msLeftToCheckIn > 0 && (
                <button className="reserve-btn" onClick={() => changeStatus(b.id, 'checked_in')}>
                  Check in
                </button>
              )}
              <button className="btn-secondary" onClick={() => changeStatus(b.id, 'cancelled')}>
                Cancel booking
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default MyBooking