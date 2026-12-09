import { forwardRef, useImperativeHandle, useRef } from 'react'

/**
 * Photo-real delivery truck for the India map animation.
 *
 * The truck is a real photograph (public/images/delivery-truck.png, background removed, original logos
 * replaced by Bhairav Express branding drawn on top). Because a photo cannot hinge doors, the rear cargo
 * opening is covered by a roller shutter that rolls up, and the parcel then slides out of the opening.
 *
 * Local units: truck is W x Hh (photo faces LEFT). Ground contact is y = 0, horizontal centre = ANCHOR_X.
 * Imperative API (no React re-renders per frame):
 *   place({ x, y, scale, flip, lift, opacity })  flip = 1 -> truck faces right (photo mirrored), -1 -> faces left
 *   doorLeft(deg)                                 shutter 0 = closed ... ~178 = fully rolled up
 *   doorRight(deg)                                (unused; kept for API compatibility)
 *   heroStart() / parcel({ x, y, rot })            the parcel (x = left edge, y = bottom edge)
 *   lift({ ext, drop }) / zone(o)                  tail-lift platform and the lit drop spot
 *   geometry                                       key positions for sequencing the delivery
 *   reset()                                       shutter closed, parcel hidden
 */
const W = 100
const Hh = 71.6
const ANCHOR_X = 50
const GROUND = -4 // ground level at the rear of the truck (photo coords)
const OPEN = { x: 92.2, y: -59, w: 6.2, h: 31 } // rear cargo opening
const FLOOR_H = 19 // floor height above ground
const FLOOR_Y = OPEN.y + OPEN.h // cargo floor = bottom edge of the rear opening
const LIFT_X = OPEN.x + OPEN.w // tail-lift hinge (rear edge of the box)
const LIFT_W = 15 // tail-lift platform length
const DROP_X = LIFT_X + LIFT_W + 3 // where the parcel is set down on the ground
const BRAND_CX = 73

function Parcel({ w = 11, h = 9.5, d = 7 }) {
  const dx = d * 0.42, dy = d * 0.28
  return (
    <g strokeLinejoin="round">
      <polygon points={`${w},0 ${w},${-h} ${w + dx},${-h - dy} ${w + dx},${-dy}`} fill="#8f5d2e" />
      <polygon points={`0,${-h} ${w},${-h} ${w + dx},${-h - dy} ${dx},${-h - dy}`} fill="#dcab6c" />
      <rect x="0" y={-h} width={w} height={h} fill="#bd813f" />
      <rect x={w * 0.4} y={-h} width={w * 0.2} height={h} fill="#FF8A24" opacity="0.92" />
      <rect x={w * 0.08} y={-h * 0.45} width={w * 0.24} height={h * 0.28} fill="#f6efe4" opacity="0.92" />
      <g fill="none" stroke="#5a3a19" strokeWidth="0.35" opacity="0.7">
        <rect x="0" y={-h} width={w} height={h} />
      </g>
    </g>
  )
}

const CourierVan = forwardRef(function CourierVan(_, ref) {
  const root = useRef(null)
  const brand = useRef(null)
  const shutter = useRef(null)
  const outFace = useRef(null)
  const inFace = useRef(null)
  const heroEl = useRef(null)
  const heroShadow = useRef(null)
  const liftEl = useRef(null)
  const strutEl = useRef(null)
  const zoneEl = useRef(null)

  // rear door: hinged on the outer edge of the opening, swings open (scaleX 1 -> 0.14)
  const setShutter = (deg) => {
    const p = Math.min(1, Math.max(0, deg / 178))
    // door swings open to stand edge-on at the hinge, so it never blocks the parcel's path
    const sx = 1 - 0.86 * p
    shutter.current?.setAttribute('transform', `translate(${OPEN.x + OPEN.w} ${OPEN.y}) scale(${sx.toFixed(3)} 1)`)
    outFace.current?.setAttribute('display', sx >= 0 ? 'inline' : 'none')
    inFace.current?.setAttribute('display', sx >= 0 ? 'none' : 'inline')
  }

  useImperativeHandle(ref, () => ({
    place({ x, y, scale = 1, flip = 1, lift = 0, rot = 0, opacity }) {
      const el = root.current
      if (!el) return
      el.setAttribute(
        'transform',
        `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${(-flip * scale).toFixed(3)} ${scale.toFixed(3)}) translate(${-ANCHOR_X} ${(-lift).toFixed(2)})`,
      )
      // keep the branding readable when the photo is mirrored
      brand.current?.setAttribute('transform', flip > 0 ? `translate(${2 * BRAND_CX} 0) scale(-1 1)` : '')
      if (opacity !== undefined) el.style.opacity = opacity
    },
    doorLeft: (deg) => setShutter(deg),
    doorRight: () => {},
    heroStart() {
      if (heroEl.current) heroEl.current.style.display = 'inline'
    },
    /** Parcel position: x = left edge, y = bottom edge (truck units). */
    parcel({ x, y, rot = 0 }) {
      heroEl.current?.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)} 5.5 0)`)
      const sh = heroShadow.current
      if (sh) {
        const air = Math.max(0, GROUND - y) // height above the ground
        sh.setAttribute('cx', (x + 6.5).toFixed(2))
        sh.setAttribute('cy', (GROUND + 0.6).toFixed(2))
        sh.setAttribute('rx', (7.2 - Math.min(air, 24) * 0.12).toFixed(2))
        sh.setAttribute('opacity', x > LIFT_X - 2 ? (0.6 - Math.min(air, 24) * 0.018).toFixed(2) : 0)
      }
    },
    /** Tail-lift: ext 0..1 folds the platform out at floor level, drop 0..1 lowers it to the ground. */
    lift({ ext = 1, drop = 0 }) {
      const y = FLOOR_Y + (GROUND - FLOOR_Y) * drop
      liftEl.current?.setAttribute('transform', `translate(${LIFT_X} ${y.toFixed(2)}) scale(${Math.max(0.001, ext).toFixed(3)} 1)`)
      liftEl.current?.setAttribute('opacity', ext > 0.01 ? 1 : 0)
      strutEl.current?.setAttribute('d', `M${LIFT_X - 0.6} ${FLOOR_Y + 1} L${LIFT_X + 1.2} ${y.toFixed(2)} M${LIFT_X - 0.6} ${GROUND - 1} L${LIFT_X + 1.2} ${y.toFixed(2)}`)
      strutEl.current?.setAttribute('opacity', ext > 0.95 ? 1 : 0)
    },
    /** Glowing drop spot on the ground behind the truck. */
    zone(o) {
      zoneEl.current?.setAttribute('opacity', o)
    },
    geometry: { FLOOR_Y, LIFT_X, LIFT_W, DROP_X, GROUND, INSIDE_X: OPEN.x - 9 },
    reset() {
      setShutter(0)
      if (heroEl.current) heroEl.current.style.display = 'none'
      heroShadow.current?.setAttribute('opacity', 0)
      liftEl.current?.setAttribute('opacity', 0)
      strutEl.current?.setAttribute('opacity', 0)
      zoneEl.current?.setAttribute('opacity', 0)
    },
  }))

  return (
    <g ref={root} style={{ transition: 'opacity .5s ease' }} aria-hidden="true">
      <defs>
        <radialGradient id="cv-zone">
          <stop offset="0" stopColor="#FF8A24" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#FF8A24" stopOpacity="0.18" />
          <stop offset="1" stopColor="#FF8A24" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cv-shadow">
          <stop offset="0" stopColor="#020b17" stopOpacity="0.75" />
          <stop offset="1" stopColor="#020b17" stopOpacity="0" />
        </radialGradient>
        <clipPath id="cv-out">
          <rect x={OPEN.x + 0.4} y="-120" width="140" height="130" />
        </clipPath>
      </defs>

      <ellipse cx={W / 2 + 4} cy="-3" rx="62" ry="7" fill="url(#cv-shadow)" />
      {/* lit drop spot on the ground behind the truck */}
      <g ref={zoneEl} opacity="0">
        <ellipse cx={DROP_X + 6} cy={GROUND + 0.6} rx="17" ry="4.2" fill="url(#cv-zone)" />
        <ellipse cx={DROP_X + 6} cy={GROUND + 0.6} rx="11" ry="2.6" fill="none" stroke="#FF8A24" strokeOpacity="0.7" strokeWidth="0.5" strokeDasharray="1.6 1.2" />
      </g>

      <image href="/images/delivery-truck.png" x="0" y={-Hh} width={W} height={Hh} preserveAspectRatio="none" />

      {/* Bhairav Express livery on the cargo-box side panel (slight skew to follow the box perspective) */}
      <g ref={brand}>
        <g transform="translate(0 -51.5) skewY(5)">
          <image href="/images/bhairav-logo-128.png" x="55" y="-6" width="11" height="11" />
          <text x="67.5" y="-0.8" fontSize="4.5" fontWeight="800" fill="#092B55" letterSpacing="0.15" style={{ fontFamily: 'Manrope Variable, system-ui, sans-serif' }}>
            BHAIRAV
          </text>
          <text x="67.7" y="3.6" fontSize="2.8" fontWeight="800" fill="#e8730f" letterSpacing="0.9" style={{ fontFamily: 'Manrope Variable, system-ui, sans-serif' }}>
            EXPRESS
          </text>
        </g>
      </g>

      {/* rear door: swings open on its hinge before anything comes out */}
      <g ref={shutter} transform={`translate(${OPEN.x + OPEN.w} ${OPEN.y})`}>
        <g ref={outFace}>
          <rect x={-OPEN.w} y="0" width={OPEN.w} height={OPEN.h} fill="#dfe5ec" stroke="#aab6c5" strokeWidth="0.3" />
        </g>
        <g ref={inFace} display="none">
          <rect x={-OPEN.w} y="0" width={OPEN.w} height={OPEN.h} fill="#aab6c5" stroke="#8795aa" strokeWidth="0.3" />
          <rect x={-OPEN.w + 0.8} y="1" width={OPEN.w - 1.6} height={OPEN.h - 2} fill="#bcc7d5" />
        </g>
      </g>

      {/* tail-lift platform + support struts */}
      <path ref={strutEl} d="" stroke="#5d6b7e" strokeWidth="0.9" opacity="0" />
      <g ref={liftEl} opacity="0">
        <rect x="0" y="0" width={LIFT_W} height="1.6" rx="0.4" fill="#aeb9c7" />
        <rect x="0" y="1.6" width={LIFT_W} height="0.7" fill="#6b788b" />
        <path d={`M1.5 0.8H${LIFT_W - 1}`} stroke="#FF8A24" strokeWidth="0.45" strokeDasharray="1.4 1" />
      </g>

      {/* the parcel: comes out of the opening, rides the lift down, slides onto the drop spot */}
      <ellipse ref={heroShadow} cx="0" cy="0" rx="6" ry="1.5" fill="#020b17" opacity="0" />
      <g clipPath="url(#cv-out)">
        <g ref={heroEl} style={{ display: 'none' }}>
          <Parcel />
        </g>
      </g>
    </g>
  )
})

export default CourierVan
