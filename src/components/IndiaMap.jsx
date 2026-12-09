import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { animate, motion, useInView, useReducedMotion } from 'framer-motion'
import CourierVan from './CourierVan'
import TopTruck from './TopTruck'

/**
 * Dot-matrix, India-inspired signal map with a Bhairav Express truck that drives the route and delivers a parcel.
 * While driving, a top-down truck steers nose-first along the road (like a navigation app);
 * at the destination it hands over to the side-view truck for the delivery scene.
 *
 * - Decorative only: NOT real-time shipment tracking, and routes are not a statement of coverage.
 *   Only Bengaluru (operating base) and Kerala (customer-mentioned cargo route) are labelled.
 * - Imperative API (via ref): burst(from) and send(from, to).
 *   `from` / `to` are city keys: 'bengaluru' | 'kerala' | 'delhi' | 'gujarat' | 'maharashtra' | 'westbengal' | 'telangana'.
 *   send() currently supports routes that start at 'bengaluru'.
 * - The van is positioned with getPointAtLength() on the SAME path data as the visible arc,
 *   using the same projection, so it can never drift off the route at any screen size.
 * - Stages: depart -> drive (decelerating to a full stop) -> doors open -> parcel slides out and bounces -> DELIVERED.
 */
import { DOTS_PATH, MAP, OUTLINE_PATH } from '../config/indiaMapData'

/* ---------- projection (generated with the map data, shared by dots, arcs, markers and parcel) ---------- */
const { LON0, LAT0, KX, KY, W, H } = MAP
const X = (lon) => (lon - LON0) * KX
const Y = (lat) => (LAT0 - lat) * KY

/* ---------- cities and routes ---------- */
// CONFIRM: destination states are illustrative. Edit this list to match the routes Bhairav Express actually serves.
// side: which side of the marker the name is written ('l' | 'r'); bend: arc curvature.
const CITIES = {
  bengaluru: { lon: 77.59, lat: 12.97 },
  kerala: { lon: 76.27, lat: 9.93, label: 'Kerala', side: 'l', bend: -0.22 },
  delhi: { lon: 77.21, lat: 28.61, label: 'Delhi', side: 'r', bend: 0.18 },
  gujarat: { lon: 72.57, lat: 23.02, label: 'Gujarat', side: 'l', bend: 0.2 },
  maharashtra: { lon: 73.86, lat: 18.52, label: 'Maharashtra', side: 'l', bend: 0.22 },
  westbengal: { lon: 88.36, lat: 22.57, label: 'West Bengal', side: 'r', bend: 0.2 },
  telangana: { lon: 78.49, lat: 17.38, label: 'Telangana', side: 'r', bend: 0.2 },
}
const pos = (k) => [X(CITIES[k].lon), Y(CITIES[k].lat)]
const ROUTE_KEYS = Object.keys(CITIES).filter((k) => k !== 'bengaluru')
const SEQUENCE = ['delhi', 'kerala', 'westbengal', 'maharashtra', 'gujarat', 'telangana']
const BLR = pos('bengaluru')

const arc = ([ax, ay], [bx, by], bend) => {
  const mx = (ax + bx) / 2, my = (ay + by) / 2
  const dx = bx - ax, dy = by - ay
  const len = Math.hypot(dx, dy)
  const cx = mx + (-dy / len) * len * bend
  const cy = my + (dx / len) * len * bend
  return `M${ax} ${ay} Q${cx} ${cy} ${bx} ${by}`
}
const ROUTE_D = Object.fromEntries(ROUTE_KEYS.map((k) => [k, arc(BLR, pos(k), CITIES[k].bend)]))

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
/** Promise wrapper around framer-motion's animate() for sequencing stages. */
const tween = (from, to, opts) =>
  new Promise((resolve) => {
    animate(from, to, { ...opts, onComplete: resolve })
  })
const VAN_H = 72 // truck's drawn height in its own units
/** Road heading (degrees) of a path at length l. */
const headingAt = (path, l, len) => {
  const a = path.getPointAtLength(Math.max(0, l - 2)), b = path.getPointAtLength(Math.min(len, l + 2))
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
}
/** Shortest signed turn from angle a to angle b. */
const turn = (a, b) => ((((b - a) % 360) + 540) % 360) - 180

const IndiaMap = forwardRef(function IndiaMap({ className = '', autoPlay = true }, ref) {
  const rootRef = useRef(null)
  const trailRefs = useRef({})
  const roadRefs = useRef({})
  const vanRef = useRef(null)
  const topRef = useRef(null)
  const heading = useRef(-90)
  const busy = useRef(false)
  const alive = useRef(true)
  const idRef = useRef(0)
  const [ripples, setRipples] = useState([])
  const [delivered, setDelivered] = useState(null)
  const [arrived, setArrived] = useState(null)
  const [near, setNear] = useState(null)
  const inView = useInView(rootRef, { amount: 0.35 })
  const reduce = useReducedMotion()

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const unitOf = () => (rootRef.current?.getBoundingClientRect().width || W) / W

  // Park the van at Bengaluru (also the static pose for reduced motion).
  useEffect(() => {
    const u = unitOf()
    vanRef.current?.reset()
    vanRef.current?.place({ x: BLR[0], y: BLR[1], scale: clamp(88 / (100 * u), 0.6, 1.3), flip: 1, opacity: 0 })
    const first = trailRefs.current[SEQUENCE[0]]
    if (first) heading.current = headingAt(first, 0, first.getTotalLength())
    topRef.current?.place({ x: BLR[0], y: BLR[1], angle: heading.current, scale: clamp(88 / (100 * u), 0.6, 1.3) * 1.05, opacity: 1 })
  }, [])

  /** Orange signal burst (expanding rings) from a city. */
  const burst = useCallback((from = 'bengaluru') => {
    if (!CITIES[from]) return
    const [x, y] = pos(from)
    const id = ++idRef.current
    setRipples((r) => [...r, { id, x, y }])
    setTimeout(() => alive.current && setRipples((r) => r.filter((i) => i.id !== id)), 2600)
  }, [])

  /** Van leaves `from` (Bengaluru), follows the arc, stops at `to`, opens its doors and delivers the parcel. */
  const send = useCallback(
    async (from = 'bengaluru', to) => {
      const trail = trailRefs.current[to]
      const van = vanRef.current
      if (from !== 'bengaluru' || !trail || !van || busy.current) return
      busy.current = true
      try {
        const len = trail.getTotalLength()
        const [dx, dy] = pos(to)
        const unit = unitOf()
        const sRoute = clamp(88 / (100 * unit), 0.6, 1.3)
        const sStop = clamp(165 / (100 * unit), 1.2, 2)
        const flip = dx >= BLR[0] ? 1 : -1
        const at = (x, y, scale, lift = 0, rot = 0, opacity = 1) => van.place({ x, y, scale, flip, lift, rot, opacity })
        const top = topRef.current
        const sTop = sRoute * 1.05
        const road = roadRefs.current[to]

        // Stage 1: pickup at Bengaluru, the truck turns on the spot to face its road
        van.reset()
        at(BLR[0], BLR[1], sRoute, 0, 0, 0)
        burst('bengaluru')
        const startAngle = heading.current
        const target = headingAt(trail, 0, len)
        await tween(0, 1, {
          duration: 0.7,
          ease: 'easeInOut',
          onUpdate: (t) => {
            heading.current = startAngle + turn(startAngle, target) * t
            top.place({ x: BLR[0], y: BLR[1], angle: heading.current, scale: sTop, opacity: 1, lights: t })
          },
        })
        if (!alive.current) return
        trail.style.opacity = 1
        if (road) road.style.opacity = 1

        let flagged = false
        // Drive: nose-first along the real path, steering with the road; eases to a stop at the destination
        await tween(0, 1, {
          duration: clamp(len / 95, 2.4, 4.4),
          ease: [0.4, 0, 0.12, 1],
          onUpdate: (t) => {
            const l = t * len
            const p = trail.getPointAtLength(l)
            heading.current += turn(heading.current, headingAt(trail, l, len)) * 0.35
            top.place({ x: p.x, y: p.y, angle: heading.current, scale: sTop, opacity: 1 })
            trail.setAttribute('stroke-dasharray', `${t} 2`)
            if (t > 0.78 && !flagged) {
              flagged = true
              setNear(to)
            }
          },
        })
        if (!alive.current) return

        // Stage 2: arrival glow; the top-down truck hands over to the side-view truck for the delivery
        setArrived({ key: to, id: ++idRef.current })
        burst(to)
        await tween(0, 1, {
          duration: 0.7,
          ease: 'easeInOut',
          onUpdate: (t) => {
            top.place({ x: dx, y: dy, angle: heading.current, scale: sTop * (1 + 0.25 * t), opacity: 1 - t })
            at(dx, dy, sRoute + (sStop - sRoute) * t, 0, 0, t)
          },
        })
        await sleep(450)
        if (!alive.current) return

        // Stage 3: both rear doors swing open on their own hinges
        await tween(0, 178, { duration: 1.2, ease: 'easeInOut', onUpdate: (d) => van.doorLeft(d) })
        await sleep(250)
        if (!alive.current) return

        // Stage 4: realistic unload with a tail-lift
        const G = van.geometry
        const restX = G.LIFT_X + 2 // parcel position on the platform
        van.lift({ ext: 0, drop: 0 })
        van.heroStart()
        van.parcel({ x: G.INSIDE_X, y: G.FLOOR_Y })
        // 4a. lift platform folds out at floor level, drop spot lights up
        await tween(0, 1, { duration: 0.5, ease: 'easeOut', onUpdate: (t) => { van.lift({ ext: t, drop: 0 }); van.zone(t) } })
        // 4b. parcel slides out of the cargo door onto the platform
        await tween(0, 1, { duration: 0.9, ease: [0.45, 0, 0.2, 1], onUpdate: (t) => van.parcel({ x: G.INSIDE_X + (restX - G.INSIDE_X) * t, y: G.FLOOR_Y }) })
        await sleep(150)
        if (!alive.current) return
        // 4c. platform lowers the parcel to the ground
        await tween(0, 1, {
          duration: 1,
          ease: 'easeInOut',
          onUpdate: (t) => {
            van.lift({ ext: 1, drop: t })
            van.parcel({ x: restX, y: G.FLOOR_Y + (G.GROUND - G.FLOOR_Y) * t })
          },
        })
        await sleep(120)
        // 4d. parcel slides off the platform onto the drop spot, with a small settle
        await tween(0, 1, {
          duration: 0.55,
          ease: 'easeOut',
          onUpdate: (t) => van.parcel({ x: restX + (G.DROP_X - restX) * t, y: G.GROUND, rot: Math.sin(Math.PI * t) * -3 }),
        })
        van.parcel({ x: G.DROP_X, y: G.GROUND })
        // 4e. platform folds back up
        await tween(0, 1, { duration: 0.6, ease: 'easeInOut', onUpdate: (t) => van.lift({ ext: 1 - t * 0.999, drop: 1 - t }) })
        if (!alive.current) return

        // Stage 5: confirmation
        burst(to)
        setDelivered({ key: to, id: ++idRef.current, top: VAN_H * sStop + 8, bs: clamp(0.85 / unit, 1, 1.5) })
        await sleep(2400)
        if (!alive.current) return

        // reset
        van.place({ x: dx, y: dy, scale: sStop, flip, opacity: 0 })
        trail.style.opacity = 0
        if (road) road.style.opacity = 0
        await sleep(650)
        setDelivered(null)
        setArrived(null)
        setNear(null)
        van.reset()
        trail.setAttribute('stroke-dasharray', '0 2')
        at(BLR[0], BLR[1], sRoute, 0, 0, 0)
        // truck reappears at Bengaluru for the next run
        await tween(0, 1, { duration: 0.4, onUpdate: (t) => top.place({ x: BLR[0], y: BLR[1], angle: heading.current, scale: sTop, opacity: t, lights: 0 }) })
      } finally {
        busy.current = false
      }
    },
    [burst],
  )

  useImperativeHandle(ref, () => ({ burst, send }), [burst, send])

  // Auto-play loop: only while visible and when the user has not asked for reduced motion.
  useEffect(() => {
    if (!autoPlay || reduce || !inView) return
    let stop = false
    ;(async () => {
      let i = 0
      await sleep(700)
      while (!stop && alive.current) {
        await send('bengaluru', SEQUENCE[i++ % SEQUENCE.length])
        await sleep(800)
      }
    })()
    return () => {
      stop = true
    }
  }, [autoPlay, reduce, inView, send])

  return (
    <svg
      ref={rootRef}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Animated illustration: a Bhairav Express delivery truck drives an orange route from Bengaluru across a dot-matrix map of India, rolls up its rear shutter and delivers a cardboard parcel. Decorative only, not live tracking."
      className={className}
    >
      <defs>
        <filter id="bx-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="bx-aura">
          <stop offset="0" stopColor="#FF8A24" stopOpacity="0.42" />
          <stop offset="1" stopColor="#FF8A24" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* India outline + dot-matrix land */}
      <path d={OUTLINE_PATH} fill="none" stroke="#FF8A24" strokeOpacity="0.28" strokeWidth="0.9" strokeLinejoin="round" />
      <path d={DOTS_PATH} fill="none" stroke="#fff" strokeOpacity="0.3" strokeWidth="2.3" strokeLinecap="round" />

      {/* signal arcs */}
      {ROUTE_KEYS.map((k, i) => (
        <motion.path
          key={k}
          d={ROUTE_D[k]}
          fill="none"
          stroke="#FF8A24"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.6, delay: 0.3 + i * 0.15, ease: 'easeOut' }}
        />
      ))}

      {/* road surface under the active route: the truck drives on this */}
      {ROUTE_KEYS.map((k) => (
        <g key={k} ref={(el) => (roadRefs.current[k] = el)} style={{ opacity: 0, transition: 'opacity .5s ease' }}>
          <path d={ROUTE_D[k]} fill="none" stroke="#6d93c9" strokeWidth="26" strokeLinecap="round" />
          <path d={ROUTE_D[k]} fill="none" stroke="#050e1c" strokeWidth="22" strokeLinecap="round" />
          <path d={ROUTE_D[k]} fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.1" strokeDasharray="5 7" />
        </g>
      ))}

      {/* glowing trail drawn behind the parcel (same path data; also used for measuring) */}
      {ROUTE_KEYS.map((k) => (
        <path
          key={k}
          ref={(el) => (trailRefs.current[k] = el)}
          d={ROUTE_D[k]}
          fill="none"
          stroke="#FF8A24"
          strokeWidth="3.2"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="0 2"
          filter="url(#bx-glow)"
          style={{ opacity: 0, transition: 'opacity .5s ease' }}
        />
      ))}

      {/* destination markers + state names */}
      {ROUTE_KEYS.map((k) => {
        const [x, y] = pos(k)
        const { label, side } = CITIES[k]
        const done = delivered?.key === k
        return (
          <g key={k}>
            <circle cx={x} cy={y} r="4.6" fill={done ? '#FF8A24' : '#092B55'} stroke="#FF8A24" strokeWidth="2.2" />
            <text
              x={side === 'l' ? x - 11 : x + 11}
              y={y + 4.5}
              textAnchor={side === 'l' ? 'end' : 'start'}
              fontSize="13.5"
              fontWeight="800"
              fill="#fff"
              stroke="#092B55"
              strokeWidth="4"
              paintOrder="stroke"
              style={{ opacity: done || near === k ? 0 : 1, transition: 'opacity .3s ease' }}
            >
              {label}
            </text>
          </g>
        )
      })}

      {/* Bengaluru: pickup */}
      <circle cx={BLR[0]} cy={BLR[1]} r="8" fill="#FF8A24" className="ping-ring" />
      <circle cx={BLR[0]} cy={BLR[1]} r="8" fill="#FF8A24" stroke="#fff" strokeWidth="2.5" filter="url(#bx-glow)" />

      {/* arrival glow */}
      {arrived && (
        <g key={arrived.id} transform={`translate(${pos(arrived.key)[0]} ${pos(arrived.key)[1]})`}>
          <circle r="64" fill="url(#bx-aura)" className="arrive-glow" />
        </g>
      )}

      {/* signal bursts */}
      {ripples.map((r) => (
        <g key={r.id} transform={`translate(${r.x} ${r.y})`}>
          {[0, 0.28, 0.56].map((d) => (
            <circle key={d} r="10" fill="none" stroke="#FF8A24" strokeWidth="2" className="ripple" style={{ animationDelay: `${d}s` }} />
          ))}
        </g>
      ))}

      {/* labels */}
      <text x={BLR[0] + 22} y={BLR[1] + 22} fontSize="18" fontWeight="800" fill="#fff" stroke="#092B55" strokeWidth="5" paintOrder="stroke">
        Bengaluru
      </text>
      <text x={BLR[0] + 22} y={BLR[1] + 38} fontSize="12.5" fontWeight="700" fill="#FF8A24" stroke="#092B55" strokeWidth="4" paintOrder="stroke">
        Parcel pickup · Mission Road
      </text>

      {/* the delivery van (drawn above map content, below the Delivered badge) */}
      <CourierVan ref={vanRef} />
      <TopTruck ref={topRef} />

      {/* Delivered badge */}
      {delivered && (
        <g key={delivered.id} transform={`translate(${pos(delivered.key)[0]} ${pos(delivered.key)[1] - delivered.top}) scale(${delivered.bs})`}>
          <g className="delivered-pop" style={{ filter: 'drop-shadow(0 0 7px rgba(255,138,36,.75))' }}>
            <path d="M-6 -2 L0 5 L6 -2 Z" fill="#FF8A24" />
            <rect x="-57" y="-30" width="114" height="28" rx="3" fill="#FF8A24" />
            <path d="M-45 -16 l4.5 4.5 l9 -10" fill="none" stroke="#092B55" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <text x="-25" y="-11" fontSize="13" fontWeight="800" fill="#092B55" letterSpacing="0.6">
              DELIVERED
            </text>
          </g>
        </g>
      )}
    </svg>
  )
})

export default IndiaMap
