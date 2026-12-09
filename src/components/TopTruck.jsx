import { forwardRef, useImperativeHandle, useRef } from 'react'

/**
 * Top-down Bhairav Express truck for the India map (the way vehicles move in a navigation app).
 * Drawn facing +x, centred on (0, 0). It rotates to follow the road, so it always drives
 * nose-first along the route instead of sliding sideways.
 *
 * Imperative API (no React re-render per frame):
 *   place({ x, y, angle, scale, opacity })   angle in degrees (0 = heading right / east)
 */
const L = 60 // overall length (map units at scale 1)

const TopTruck = forwardRef(function TopTruck(_, ref) {
  const root = useRef(null)
  const brand = useRef(null)
  const beams = useRef(null)

  useImperativeHandle(ref, () => ({
    place({ x, y, angle = 0, scale = 1, opacity, lights }) {
      const el = root.current
      if (!el) return
      el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)}) scale(${scale.toFixed(3)})`)
      // keep the roof lettering upright when the truck heads west
      const a = ((angle % 360) + 360) % 360
      brand.current?.setAttribute('transform', a > 90 && a < 270 ? 'rotate(180 -9 0)' : '')
      if (opacity !== undefined) el.style.opacity = opacity
      if (lights !== undefined && beams.current) beams.current.style.opacity = lights
    },
  }))

  return (
    <g ref={root} style={{ opacity: 0 }} aria-hidden="true">
      <defs>
        <linearGradient id="tt-beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffe6b8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffe6b8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tt-roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#f1f5fa" />
          <stop offset="1" stopColor="#d3dce8" />
        </linearGradient>
        <filter id="tt-shadow" x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>

      {/* headlight beams on the road ahead */}
      <g ref={beams}>
        <path d="M28 -7 L62 -17 L62 1 Z" fill="url(#tt-beam)" />
        <path d="M28 7 L62 -1 L62 17 Z" fill="url(#tt-beam)" />
      </g>

      {/* soft ground shadow */}
      <rect x={-L / 2 + 2} y="-9" width={L} height="22" rx="5" fill="#000" opacity="0.55" filter="url(#tt-shadow)" />

      {/* cargo box (roof) */}
      <rect x="-30" y="-11" width="41" height="22" rx="2.4" fill="url(#tt-roof)" stroke="#9fb1c8" strokeWidth="0.6" />
      <rect x="-30" y="-11" width="41" height="2.4" fill="#FF8A24" />
      <rect x="-30" y="8.6" width="41" height="2.4" fill="#FF8A24" />
      {/* roof ribs */}
      <path d="M-22 -8.6V8.6M-14 -8.6V8.6M-6 -8.6V8.6M2 -8.6V8.6" stroke="#0b2546" strokeOpacity="0.07" strokeWidth="0.8" />
      {/* tail lights */}
      <rect x="-31" y="-9.5" width="1.6" height="4" rx="0.6" fill="#e5281d" />
      <rect x="-31" y="5.5" width="1.6" height="4" rx="0.6" fill="#e5281d" />

      {/* Bhairav Express branding on the roof */}
      <g ref={brand}>
        <circle cx="-22" cy="0" r="7.4" fill="#FF8A24" />
        <image href="/images/bhairav-logo-128.png" x="-28.6" y="-6.6" width="13.2" height="13.2" />
        <text x="-13" y="1.2" fontFamily="Manrope Variable, Manrope, Arial, sans-serif" fontWeight="800" fontSize="6.2" fill="#092B55" letterSpacing="0.2">
          BHAIRAV
        </text>
        <text x="-12.6" y="6.4" fontFamily="Manrope Variable, Manrope, Arial, sans-serif" fontWeight="800" fontSize="3.4" fill="#d96a0b" letterSpacing="1.15">
          EXPRESS
        </text>
      </g>

      {/* cab */}
      <rect x="11.6" y="-3" width="2.4" height="6" fill="#0b1626" />
      <path d="M13.5 -9.6H24Q29.5 -9.6 29.5 -4V4Q29.5 9.6 24 9.6H13.5Z" fill="url(#tt-roof)" stroke="#9fb1c8" strokeWidth="0.6" />
      {/* windscreen */}
      <path d="M21.5 -8H24.5Q27.4 -8 27.4 -4.5V4.5Q27.4 8 24.5 8H21.5Z" fill="#1d3658" />
      <path d="M22.4 -6.5L25.4 -6.5" stroke="#8fb3e0" strokeOpacity="0.6" strokeWidth="0.8" />
      {/* side mirrors */}
      <rect x="20" y="-12.6" width="2.8" height="2.6" rx="0.8" fill="#0b1626" />
      <rect x="20" y="10" width="2.8" height="2.6" rx="0.8" fill="#0b1626" />
      {/* headlights */}
      <rect x="28.4" y="-8" width="1.8" height="3.4" rx="0.8" fill="#fff4d6" />
      <rect x="28.4" y="4.6" width="1.8" height="3.4" rx="0.8" fill="#fff4d6" />
    </g>
  )
})

export default TopTruck
