import { Suspense, lazy, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { MapPin, MousePointerClick, Package, Phone, ShieldCheck, Truck } from 'lucide-react'
import Button from '../Button'
import { Img } from '../Photo'
import RotatingText from '../reactbits/RotatingText'
import ShinyText from '../reactbits/ShinyText'
import SpotlightCard from '../reactbits/SpotlightCard'
import { SITE } from '../../config/site'

// The 3D highway (three.js) is loaded after the page so the first paint stays fast.
const Hyperspeed = lazy(() => import('../reactbits/Hyperspeed'))

const container = { hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.2 } } }
const item = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] } },
}

const CARDS = [
  { icon: Package, label: 'Parcel delivery', sub: 'Packages of every size, handled with care' },
  { icon: Truck, label: 'Cargo transportation', sub: 'Goods moved safely across routes' },
  { icon: ShieldCheck, label: 'Safe goods handling', sub: 'Care and updates at every step' },
]

/** The Bhairav Express 3D truck: drives with the traffic in the inner lane of our side of the road. */
const TRUCK = { lane: 2, speed: 30, grow: 70, end: 0.62 }

/** Brand-coloured highway: white/warm headlights one way, Bhairav orange tail-lights the other. */
function Highway({ onReady, onBoostStart, onBoostEnd }) {
  const [small, setSmall] = useState(false)
  useEffect(() => {
    setSmall(window.matchMedia('(max-width: 767px)').matches)
    const t = setTimeout(onReady, 120)
    return () => clearTimeout(t)
  }, [onReady])
  return (
    <Hyperspeed
      curve="gentle"
      curvature={0.45}
      speed={1}
      boost={3}
      lanes={3}
      roadWidth={10}
      medianWidth={small ? 0.4 : 2}
      density={small ? 26 : 52}
      lightSize={1.35}
      trailLength={1.25}
      dust={small ? 40 : 100}
      poles={small ? 12 : 20}
      glow={0.9}
      reflections={0.5}
      steer={0.3}
      headColors={['#ffffff', '#ffe3bd', '#cfe0ff']}
      tailColors={['#FF8A24', '#ff6a1a', '#ffb067']}
      poleColors={['#FF8A24']}
      roadColor="#061a33"
      roadOpacity={0.5}
      lineColor="#2d64a8"
      vehicle={TRUCK}
      onBoostStart={onBoostStart}
      onBoostEnd={onBoostEnd}
    />
  )
}

export default function Hero() {
  const [roadOn, setRoadOn] = useState(false)
  const [boosting, setBoosting] = useState(false)

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden bg-navy-950 text-white"
      style={{ clipPath: 'polygon(0 0,100% 0,100% 95%,0 100%)' }}
    >
      {/* fallback photograph (shown until / if the 3D road is unavailable) */}
      <div className={`absolute inset-0 -z-30 transition-opacity duration-1000 ${roadOn ? 'opacity-0' : 'opacity-60'}`}>
        <Img name="hero" priority sizes="100vw" className="object-[70%_50%]" />
      </div>

      {/* React Bits Hyperspeed: interactive 3D highway (click & hold to accelerate) */}
      {/* on phones the road fills the open space under the copy, so the truck drives in clear view */}
      <div
        className={`absolute inset-x-0 bottom-0 top-[48%] -z-20 transition-opacity duration-1000 [mask-image:linear-gradient(to_bottom,transparent,#000_16%)] lg:top-0 lg:[mask-image:none] ${roadOn ? 'opacity-100' : 'opacity-0'}`}
      >
        <Suspense fallback={null}>
          <Highway
            onReady={() => setRoadOn(true)}
            onBoostStart={() => setBoosting(true)}
            onBoostEnd={() => setBoosting(false)}
          />
        </Suspense>
      </div>

      {/* readability overlays: solid behind the copy, clear over the road */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-navy-950/95 via-navy-950/60 via-38% to-transparent to-62%" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-navy-950/70 via-transparent via-30% to-transparent" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-navy-950/25 lg:hidden" />

      {/* content layer lets presses through to the road, except on its own controls */}
      <div className="container-x pointer-events-none relative grid min-h-[100svh] items-center gap-12 pb-[21rem] pt-32 sm:pb-[23rem] lg:pb-44 lg:grid-cols-[1.35fr_0.65fr]">
        <motion.div variants={container} initial="hidden" animate="show" className="max-w-3xl">
          <motion.p variants={item} className="eyebrow eyebrow-light">
            <ShinyText text="Courier · Cargo · Logistics · Bengaluru" color="#FF8A24" shineColor="#ffffff" speed={3} delay={1.5} />
          </motion.p>

          <motion.h1 variants={item} id="hero-heading" className="h-display mt-6 !text-white">
            Delivering Trust.
            <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="text-orange">Connecting</span>
              <RotatingText
                texts={['Destinations', 'Businesses', 'Bengaluru', 'Kerala']}
                effect="flip"
                highlight
                highlightColor="#FF8A24"
                staggerDuration={0.025}
                staggerFrom="first"
                rotationInterval={2400}
                mainClassName="!inline-flex !rounded-none text-navy-950"
              />
            </span>
          </motion.h1>

          <motion.p variants={item} className="mt-6 max-w-lg text-base leading-relaxed text-white/80 sm:text-[1.05rem]">
            From important parcels to cargo transportation, Bhairav Express is committed to moving your shipments with care, reliability and dedicated customer support.
          </motion.p>

          <motion.div variants={item} className="pointer-events-auto mt-10 flex flex-col gap-4 sm:flex-row">
            <Button to="/quote">Request a Quote</Button>
            <Button to="/contact" variant="outline">
              Contact Us
            </Button>
          </motion.div>

          <motion.div variants={item} className="pointer-events-auto mt-10 flex flex-col gap-3 text-sm font-semibold text-white/80 sm:flex-row sm:items-center sm:gap-8">
            <a href={`tel:${SITE.phoneTel}`} className="inline-flex items-center gap-2 hover:text-orange">
              <Phone size={16} className="text-orange" aria-hidden="true" /> {SITE.phoneDisplay}
            </a>
            <span className="inline-flex items-center gap-2">
              <MapPin size={16} className="text-orange" aria-hidden="true" /> Mission Road, Bengaluru
            </span>
          </motion.div>

          <motion.p
            variants={item}
            className={`mt-8 inline-flex items-center gap-2 border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/60 backdrop-blur-sm transition-opacity duration-700 ${roadOn ? 'opacity-100' : 'opacity-0'}`}
            aria-hidden="true"
          >
            <MousePointerClick size={14} className="text-orange" /> Press &amp; hold the road to speed up
          </motion.p>
        </motion.div>

        {/* React Bits SpotlightCard: service cards that light up under the pointer */}
        <div className="pointer-events-auto hidden flex-col gap-4 lg:flex">
          {CARDS.map(({ icon: Icon, label, sub }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0, y: [0, -8, 0] }}
              transition={{
                opacity: { duration: 0.8, delay: 0.9 + i * 0.15 },
                x: { duration: 0.8, delay: 0.9 + i * 0.15, ease: [0.22, 1, 0.36, 1] },
                y: { duration: 6 + i, repeat: Infinity, ease: 'easeInOut', delay: 1.8 + i * 0.6 },
              }}
              className={i === 1 ? 'lg:-translate-x-10' : ''}
            >
              <SpotlightCard
                className="!rounded-none !p-5"
                spotlightColor="rgba(255, 138, 36, 0.35)"
                style={{ '--spotlight-card-surface': 'rgba(4, 22, 45, 0.62)', backdropFilter: 'blur(10px)' }}
              >
                <div className="flex items-center gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-orange text-navy">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <span className="leading-tight">
                    <span className="block font-extrabold text-white">{label}</span>
                    <span className="mt-1 block text-sm text-white/65">{sub}</span>
                  </span>
                </div>
              </SpotlightCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
