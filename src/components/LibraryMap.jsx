import { useEffect, useRef, useState } from 'react'

const GREEN = '#1f9d63'
const AMBER = '#d98a00'
const RED = '#d64545'
const BLUE = '#2f6fed'
const TINT = { good: '#e4f5ec', medium: '#fdf1d9', low: '#fbe3e3', none: '#eef0f3' }
const EDGE = { good: GREEN, medium: AMBER, low: RED, none: '#b8bec9' }
const FONT = 'system-ui, sans-serif'
const NOCLICK = { pointerEvents: 'none' }

const VB0 = [40, 20, 600, 410]

const ZONE_RECT = {
  reading_west: [64, 74, 130, 270],
  reading_east: [486, 74, 130, 270],
  central_library: [250, 112, 180, 120],
}
const READING_COLS = { reading_west: [98, 160], reading_east: [520, 582] }
const ZONE_NAME = {
  reading_west: 'Reading Room West',
  reading_east: 'Reading Room East',
  central_library: 'Central Library',
  first_floor: 'First Floor',
}
const ZONE_HEADER = {
  reading_west: [129, 86, 'West'],
  reading_east: [551, 86, 'East'],
  central_library: [340, 127, 'Central Library'],
}
const ROOM_SPOTS = [
  [250, 74, 40, 30],
  [297, 74, 40, 30],
  [344, 74, 40, 30],
  [391, 74, 40, 30],
  [208, 124, 34, 96],
  [438, 124, 34, 96],
]

function levelOf(free, total) {
  if (total === 0) return 'none'
  const p = free / total
  if (p >= 0.5) return 'good'
  if (p >= 0.2) return 'medium'
  return 'low'
}

function clamp(v) {
  return Math.max(0, Math.min(1, v))
}

function podsFor(areaId, n) {
  const out = []
  for (let i = 0; i < n; i++) {
    if (areaId === 'reading_west' || areaId === 'reading_east') {
      out.push({
        x: READING_COLS[areaId][i % 2],
        y: 118 + Math.floor(i / 2) * 66,
        w: 46,
        h: 36,
        fa: 9,
        fb: 7,
      })
    } else if (areaId === 'central_library') {
      const th = ((180 - (i + 0.5) * (180 / n)) * Math.PI) / 180
      out.push({
        x: 340 + 76 * Math.cos(th),
        y: 222 - 76 * Math.sin(th),
        w: 26,
        h: 19,
        fa: 6,
        fb: 4.6,
      })
    } else {
      const a = ((-90 + (i * 360) / n) * Math.PI) / 180
      out.push({
        x: 300 + 105 * Math.cos(a),
        y: 215 + 105 * Math.sin(a),
        r: 32,
        fa: 11,
        fb: 8.5,
      })
    }
  }
  return out
}

function areaVB(areaId) {
  if (areaId === 'central_library') return [232, 100, 216, 144]
  if (areaId === 'first_floor') return [160, 62, 280, 306]
  const r = ZONE_RECT[areaId]
  return [r[0] - 10, r[1] - 14, r[2] + 20, r[3] + 28]
}

function tableVB(pod) {
  return pod.r
    ? [pod.x - 40, pod.y - 40, 80, 80]
    : [pod.x - 46, pod.y - 31, 92, 62]
}

function Chair({ seat, cx, cy, rot, selectedId }) {
  const sel = seat.id === selectedId
  const free = seat.status === 'free'
  let fill = GREEN
  if (seat.status === 'reserved') fill = AMBER
  if (seat.status === 'occupied') fill = RED
  if (sel) fill = BLUE

  return (
    <g
      transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) rotate(${rot})`}
      data-act={free || sel ? 'chair' : 'chair-taken'}
      data-seat={seat.id}
      opacity={free || sel ? 1 : 0.6}
    >
      <rect
        x="-5.5" y="-4.5" width="11" height="9" rx="3" fill={fill}
        stroke={sel ? '#bcd0fa' : 'none'} strokeWidth="1.2"
      />
      <rect x="-5.5" y="-7.5" width="11" height="3" rx="1.5" fill="#000" opacity="0.16" />
      <text
        transform={`rotate(${-rot})`} x="0" y="0" textAnchor="middle"
        dominantBaseline="central" fontSize="4.6" fontWeight="700" fill="#fff" style={NOCLICK}
      >
        {seat.seat_no}
      </text>
    </g>
  )
}

function RectDetail({ table, selectedId }) {
  const n = table.seats.length
  const per = Math.ceil(n / 2)
  const w = per * 14 + 4
  return (
    <>
      <rect x={-w / 2} y="-6" width={w} height="12" rx="3" fill="#e9edf3" stroke="#cfd6e0" strokeWidth="0.6" />
      <text
        x="0" y="0" textAnchor="middle" dominantBaseline="central"
        fontSize="5" fontWeight="600" fill="#6b7280" style={NOCLICK}
      >
        Table {table.tableNo}
      </text>
      {table.seats.map((seat, j) => {
        const top = j < per
        const idx = top ? j : j - per
        const rowN = top ? per : n - per
        const cx = (idx - (rowN - 1) / 2) * 14
        return (
          <Chair
            key={seat.id} seat={seat} cx={cx} cy={top ? -14 : 14}
            rot={top ? 0 : 180} selectedId={selectedId}
          />
        )
      })}
    </>
  )
}

function RoundDetail({ table, selectedId }) {
  const n = table.seats.length
  return (
    <>
      <circle r="11" fill="#e9edf3" stroke="#cfd6e0" strokeWidth="0.6" />
      <text
        x="0" y="0" textAnchor="middle" dominantBaseline="central"
        fontSize="5" fontWeight="600" fill="#6b7280" style={NOCLICK}
      >
        T{table.tableNo}
      </text>
      {table.seats.map((seat, j) => {
        const sa = -90 + (j * 360) / n
        const r = (sa * Math.PI) / 180
        return (
          <Chair
            key={seat.id} seat={seat} cx={19 * Math.cos(r)} cy={19 * Math.sin(r)}
            rot={sa + 90} selectedId={selectedId}
          />
        )
      })}
    </>
  )
}

function Pod({ areaId, pod, table }) {
  const free = table.seats.filter((s) => s.status === 'free').length
  const lv = levelOf(free, table.seats.length)
  const label = free === 0 ? 'Full' : `${free} free`

  if (pod.r) {
    return (
      <g data-act="table" data-a={areaId} data-t={table.tableNo}>
        <circle cx={pod.x} cy={pod.y} r={pod.r} fill={TINT[lv]} stroke={EDGE[lv]} strokeWidth="2" />
        <text x={pod.x} y={pod.y - 4} textAnchor="middle" fontSize={pod.fa} fontWeight="700" fill="#1c1f26" style={NOCLICK}>
          T{table.tableNo}
        </text>
        <text x={pod.x} y={pod.y + 9} textAnchor="middle" fontSize={pod.fb} fill="#4b5260" style={NOCLICK}>
          {label}
        </text>
      </g>
    )
  }

  return (
    <g data-act="table" data-a={areaId} data-t={table.tableNo}>
      <rect
        x={pod.x - pod.w / 2} y={pod.y - pod.h / 2} width={pod.w} height={pod.h} rx="6"
        fill={TINT[lv]} stroke={EDGE[lv]} strokeWidth="1"
      />
      <text x={pod.x} y={pod.y - pod.h * 0.08} textAnchor="middle" fontSize={pod.fa} fontWeight="700" fill="#1c1f26" style={NOCLICK}>
        T{table.tableNo}
      </text>
      <text x={pod.x} y={pod.y + pod.h * 0.3} textAnchor="middle" fontSize={pod.fb} fill="#4b5260" style={NOCLICK}>
        {label}
      </text>
    </g>
  )
}

function LibraryMap({
  floor, tablesByArea, stats, thinking, charging,
  selectedId, onPickSeat, onOpenList, onNote,dark,
}) {
  const svgRef = useRef(null)
  const mapRef = useRef(null)
  const viewRef = useRef({ vb: VB0.slice(), p: 0 })
  const navRef = useRef({ level: 0, areaId: null, tableNo: null })
  const shownArea = useRef(null)
  const shownTable = useRef(null)
  const animRef = useRef(null)
  const [nav, setNav] = useState(navRef.current)

  const seatAreas = floor === 'ground'
    ? ['reading_west', 'reading_east', 'central_library']
    : ['first_floor']

  const pods = {}
  const seatById = {}
  seatAreas.forEach((id) => {
    const tables = tablesByArea[id] || []
    pods[id] = podsFor(id, tables.length)
    tables.forEach((t) => t.seats.forEach((s) => { seatById[s.id] = s }))
  })

  const st = (id) => stats[id] || { free: 0, total: 0 }

  function applyZoom() {
    const svg = svgRef.current
    if (!svg) return
    const { vb, p } = viewRef.current
    const l0 = 1 - clamp(p / 0.8)
    const mid = clamp((p - 0.3) / 0.6) * (1 - clamp((p - 1.2) / 0.6))
    const midFirst = 1 - clamp((p - 1.2) / 0.6)
    const det = clamp((p - 1.4) / 0.6)
    const cur = navRef.current

    svg.querySelectorAll('[data-l0]').forEach((el) => el.setAttribute('opacity', l0))

    svg.querySelectorAll('[data-pods],[data-hdr]').forEach((el) => {
      const a = el.getAttribute('data-pods') || el.getAttribute('data-hdr')
      const isPods = el.hasAttribute('data-pods')
      let o = 0
      if (a === 'first_floor' && isPods) o = midFirst
      else if (a === shownArea.current) o = mid
      el.setAttribute('opacity', o)
      el.style.pointerEvents =
        isPods && (a === 'first_floor' || a === cur.areaId) && cur.level <= 1 ? 'auto' : 'none'
    })

    svg.querySelectorAll('[data-detail]').forEach((el) => {
      const on = el.getAttribute('data-detail') === `${shownArea.current}:${shownTable.current}`
      el.setAttribute('opacity', on ? det : 0)
      el.style.pointerEvents = on && cur.level === 2 ? 'auto' : 'none'
    })

    svg.setAttribute('viewBox', vb.map((v) => v.toFixed(2)).join(' '))
  }

  function animateTo(target, p1, done) {
    if (animRef.current) cancelAnimationFrame(animRef.current)
    const from = viewRef.current.vb.slice()
    const p0 = viewRef.current.p
    const t0 = performance.now()
    const dur = 650

    function step(now) {
      const t = Math.min(1, (now - t0) / dur)
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
      viewRef.current = {
        vb: from.map((v, k) => v + (target[k] - v) * e),
        p: p0 + (p1 - p0) * e,
      }
      applyZoom()
      if (t < 1) animRef.current = requestAnimationFrame(step)
      else if (done) done()
    }
    animRef.current = requestAnimationFrame(step)
  }

  function go(level, areaId, tableNo) {
    const next = { level, areaId, tableNo }
    navRef.current = next
    setNav(next)
    if (areaId) shownArea.current = areaId
    if (tableNo != null) shownTable.current = tableNo

    let target = VB0
    if (level === 1) target = areaVB(areaId)
    if (level === 2) {
      const idx = (tablesByArea[areaId] || []).findIndex((t) => t.tableNo === tableNo)
      if (idx >= 0) target = tableVB(pods[areaId][idx])
    }

    animateTo(target, level, () => {
      if (level < 2) shownTable.current = null
      if (level === 0) shownArea.current = null
      applyZoom()
    })
  }

  function zoomOut() {
    const cur = navRef.current
    if (cur.level === 2) {
      onPickSeat(null)
      go(1, cur.areaId, null)
    } else if (cur.level === 1) {
      go(0, null, null)
    }
  }

  function goTo(level) {
    const cur = navRef.current
    if (level === 0 && cur.level > 0) {
      if (cur.level === 2) onPickSeat(null)
      go(0, null, null)
    } else if (level === 1 && cur.level === 2) {
      onPickSeat(null)
      go(1, cur.areaId, null)
    }
  }

  function onMapClick(e) {
    const el = e.target.closest ? e.target.closest('[data-act]') : null
    const act = el ? el.getAttribute('data-act') : null
    const a = el ? el.getAttribute('data-a') : null
    const cur = navRef.current

    if (cur.level === 2 && act === 'chair') {
      const seat = seatById[Number(el.getAttribute('data-seat'))]
      if (seat) onPickSeat(seat.id === selectedId ? null : seat)
      return
    }
    if (cur.level === 2 && act === 'chair-taken') {
      onNote('That seat is taken. Please pick a green one.')
      return
    }
    if (cur.level === 1 && act === 'table' && a === cur.areaId) {
      go(2, a, Number(el.getAttribute('data-t')))
      return
    }
    if (cur.level === 0 && (act === 'table' || act === 'area')) {
      go(1, a, null)
      return
    }
    if (cur.level === 0 && act === 'list') {
      onOpenList(a)
      return
    }
    zoomOut()
  }
  function moveLight(e) {
    const box = mapRef.current.getBoundingClientRect()
    mapRef.current.style.setProperty('--x', `${e.clientX - box.left}px`)
    mapRef.current.style.setProperty('--y', `${e.clientY - box.top}px`)
  }
  useEffect(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current)
    if (floor === 'first') {
      navRef.current = { level: 1, areaId: 'first_floor', tableNo: null }
      shownArea.current = 'first_floor'
      viewRef.current = { vb: areaVB('first_floor'), p: 1 }
    } else {
      navRef.current = { level: 0, areaId: null, tableNo: null }
      shownArea.current = null
      viewRef.current = { vb: VB0.slice(), p: 0 }
    }
    shownTable.current = null
    setNav(navRef.current)
    applyZoom()
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current)
    }
  }, [floor])

  useEffect(() => {
    applyZoom()
  })

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') zoomOut()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const thinkingFree = thinking.filter((s) => s.status === 'free').length
  const chargingFree = charging.filter((s) => s.status === 'free').length

  let hint = 'Tap an area to zoom in.'
  if (floor === 'first' && nav.level === 0) hint = 'Tap the ring to zoom in, or the charging spots to see their list.'
  if (nav.level === 1) hint = 'Tap a table. Tap anywhere else to zoom out.'
  if (nav.level === 2) hint = 'Tap a green chair. Tap anywhere else to zoom out.'

  return (
    <div>
      <div className="map-bar">
        <button className={nav.level === 0 ? 'crumb cur' : 'crumb'} onClick={() => goTo(0)}>
          {floor === 'ground' ? 'Ground floor' : 'First floor'}
        </button>
        {nav.level >= 1 && (
          <>
            <span className="sep">›</span>
            <button className={nav.level === 1 ? 'crumb cur' : 'crumb'} onClick={() => goTo(1)}>
              {ZONE_NAME[nav.areaId]}
            </button>
          </>
        )}
        {nav.level === 2 && (
          <>
            <span className="sep">›</span>
            <span className="crumb cur">Table {nav.tableNo}</span>
          </>
        )}
        {nav.level > 0 && (
          <button className="zoom-out-btn" onClick={zoomOut}>Zoom out</button>
        )}
      </div>

      <div
        className={dark ? 'zoommap is-dark' : 'zoommap'}
        ref={mapRef}
        onPointerMove={dark ? moveLight : undefined}
        onPointerDown={dark ? moveLight : undefined}
      >
        <svg ref={svgRef} viewBox="40 20 600 410" onClick={onMapClick} role="group" aria-label="Library map">
          <defs>
            <marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0L10 5L0 10z" fill="#9aa1ad" />
            </marker>
          </defs>
          <rect x="40" y="20" width="600" height="410" rx="24" fill="#f7f8fa" stroke="#e3e6eb" />

          {floor === 'ground' && (
            <>
              {['reading_west', 'reading_east', 'central_library'].map((id) => {
                const [x, y, w, h] = ZONE_RECT[id]
                const lv = levelOf(st(id).free, st(id).total)
                return (
                  <g key={id} data-act="area" data-a={id}>
                    <rect x={x} y={y} width={w} height={h} rx="8" fill={TINT[lv]} stroke={EDGE[lv]} strokeWidth="1.5" />
                  </g>
                )
              })}

              {ROOM_SPOTS.map((r, i) => {
                const room = thinking[i]
                    const lv = !room ? 'none' : room.status === 'free' ? 'good' : room.status === 'reserved' ? 'medium' : 'low'
                return (
                  <g key={i} data-act="list" data-a="thinking_rooms">
                    <rect x={r[0]} y={r[1]} width={r[2]} height={r[3]} rx="4" fill={TINT[lv]} stroke={EDGE[lv]} strokeWidth="1.5" />
                    <text
                      x={r[0] + r[2] / 2} y={r[1] + r[3] / 2} textAnchor="middle"
                      dominantBaseline="central" fontSize="12" fill="#1c1f26" fontFamily={FONT} style={NOCLICK}
                    >
                      {i + 1}
                    </text>
                  </g>
                )
              })}

              <rect x="250" y="250" width="180" height="94" rx="8" fill="#eef0f3" stroke="#b8bec9" strokeWidth="1.5" style={NOCLICK} />
              <line x1="340" y1="386" x2="340" y2="352" stroke="#9aa1ad" strokeWidth="1.5" markerEnd="url(#ah)" style={NOCLICK} />

              <g data-l0="1" fontFamily={FONT} style={NOCLICK}>
                <text x="340" y="64" textAnchor="middle" fontSize="12" fill="#6b7280">
                  Thinking rooms · {thinkingFree} of {thinking.length} free
                </text>
                <text x="129" y="196" textAnchor="middle" fontSize="14" fontWeight="600" fill="#1c1f26">Reading room</text>
                <text x="129" y="216" textAnchor="middle" fontSize="14" fontWeight="600" fill="#1c1f26">West</text>
                <text x="129" y="238" textAnchor="middle" fontSize="13" fill="#4b5260">{st('reading_west').free} free</text>
                <text x="551" y="196" textAnchor="middle" fontSize="14" fontWeight="600" fill="#1c1f26">Reading room</text>
                <text x="551" y="216" textAnchor="middle" fontSize="14" fontWeight="600" fill="#1c1f26">East</text>
                <text x="551" y="238" textAnchor="middle" fontSize="13" fill="#4b5260">{st('reading_east').free} free</text>
                <text x="340" y="160" textAnchor="middle" fontSize="15" fontWeight="600" fill="#1c1f26">Central library</text>
                <text x="340" y="182" textAnchor="middle" fontSize="13" fill="#4b5260">
                  {st('central_library').free} of {st('central_library').total} free
                </text>
                <text x="340" y="297" textAnchor="middle" fontSize="13" fill="#6b7280">Lobby</text>
                <text x="340" y="406" textAnchor="middle" fontSize="12" fill="#6b7280">Entrance</text>
              </g>
            </>
          )}

          {floor === 'first' && (
            <>
              {(() => {
                const lv = levelOf(st('first_floor').free, st('first_floor').total)
                return (
                  <g data-act="area" data-a="first_floor">
                    <circle cx="300" cy="215" r="150" fill={TINT[lv]} stroke={EDGE[lv]} strokeWidth="1.5" />
                  </g>
                )
              })()}
              <circle cx="300" cy="215" r="46" fill="#f4f6f9" style={NOCLICK} />
              <text x="300" y="211" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1c1f26" fontFamily={FONT} style={NOCLICK}>
                First Floor
              </text>
              <text x="300" y="228" textAnchor="middle" fontSize="8.5" fill="#6b7280" fontFamily={FONT} style={NOCLICK}>
                {st('first_floor').free} of {st('first_floor').total} free
              </text>

              {(() => {
                const lv = levelOf(chargingFree, charging.length)
                return (
                  <g data-act="list" data-a="charging_spots">
                    <rect x="500" y="88" width="120" height="272" rx="10" fill={TINT[lv]} stroke={EDGE[lv]} strokeWidth="1.5" />
                    {charging.slice(0, 10).map((s, i) => {
                      let fill = GREEN
                      if (s.status === 'reserved') fill = AMBER
                      if (s.status === 'occupied') fill = RED
                      return (
                        <g key={s.id}>
                          <circle cx={530 + (i % 2) * 60} cy={150 + Math.floor(i / 2) * 42} r="11" fill={fill} />
                          <text
                            x={530 + (i % 2) * 60} y={150 + Math.floor(i / 2) * 42} textAnchor="middle"
                            dominantBaseline="central" fontSize="9" fontWeight="700" fill="#fff" fontFamily={FONT} style={NOCLICK}
                          >
                            {i + 1}
                          </text>
                        </g>
                      )
                    })}
                  </g>
                )
              })()}
              <g data-l0="1" fontFamily={FONT} style={NOCLICK}>
                <text x="560" y="112" textAnchor="middle" fontSize="13" fontWeight="600" fill="#1c1f26">Charging spots</text>
                <text x="560" y="348" textAnchor="middle" fontSize="12" fill="#4b5260">
                  {chargingFree} of {charging.length} free
                </text>
              </g>
            </>
          )}

          {seatAreas.map((id) => (
            <g key={'pods-' + id} data-pods={id} fontFamily={FONT}>
              {(tablesByArea[id] || []).map((t, i) =>
                pods[id][i] ? <Pod key={t.tableNo} areaId={id} pod={pods[id][i]} table={t} /> : null
              )}
            </g>
          ))}

          {seatAreas.filter((id) => ZONE_HEADER[id]).map((id) => {
            const [hx, hy, name] = ZONE_HEADER[id]
            return (
              <text
                key={'hdr-' + id} data-hdr={id} x={hx} y={hy} textAnchor="middle"
                fontSize={id === 'central_library' ? 6.5 : 6} fontWeight="600" fill="#1c1f26"
                fontFamily={FONT} style={NOCLICK}
              >
                {name} · {st(id).free} of {st(id).total} free
              </text>
            )
          })}

          {seatAreas.map((id) =>
            (tablesByArea[id] || []).map((t, i) => {
              const pod = pods[id][i]
              if (!pod) return null
              return (
                <g
                  key={`d-${id}-${t.tableNo}`}
                  data-detail={`${id}:${t.tableNo}`}
                  transform={`translate(${pod.x.toFixed(2)} ${pod.y.toFixed(2)})`}
                  fontFamily={FONT}
                >
                  {pod.r
                    ? <RoundDetail table={t} selectedId={selectedId} />
                    : <RectDetail table={t} selectedId={selectedId} />}
                </g>
              )
            })
          )}
        </svg>
        {dark && <div className="dark-overlay" />}
      </div>
      <p className="map-hint">{hint}</p>
    </div>
  )
}

export default LibraryMap