import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView } from 'framer-motion'
import { Handshake } from 'lucide-react'
import SectionHeading from './SectionHeading'
import { CLIENTS } from '../config/clients'

function LogoCard({ name, logo, hidden }) {
  return (
    <li
      aria-hidden={hidden || undefined}
      className="client-card group relative flex w-[158px] shrink-0 flex-col bg-white shadow-soft sm:w-[230px]"
    >
      {/* orange bar that sweeps in on hover */}
      <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-orange transition-transform duration-500 group-hover:scale-x-100" />
      <div className="flex h-24 items-center justify-center px-4 sm:h-32 sm:px-6">
        <img
          src={`/images/clients/${logo}`}
          alt={hidden ? '' : `${name} logo`}
          loading="eager"
          decoding="async"
          draggable="false"
          className="max-h-[78%] max-w-full object-contain transition-transform duration-500 ease-out group-hover:scale-110"
        />
      </div>
      <p className="flex min-h-[3.4rem] items-center justify-center border-t border-navy/10 px-2 py-2 text-center text-[0.72rem] sm:px-3 sm:text-[0.78rem] font-bold leading-snug text-navy/75 transition-colors duration-300 group-hover:bg-navy group-hover:text-white">
        {name}
      </p>
    </li>
  )
}

/** Infinite, seamless lane: the list is rendered twice and shifted by exactly one copy. */
function Marquee({ items, reverse = false, duration = 38 }) {
  return (
    <div className="marquee-mask group/lane relative overflow-hidden py-4">
      <div
        className={`marquee-track flex w-max ${reverse ? 'marquee-reverse' : ''}`}
        style={{ '--marquee-dur': `${duration}s` }}
      >
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0 gap-4 pr-4 sm:gap-6 sm:pr-6" aria-hidden={copy === 1 || undefined}>
            {/* each copy repeats the row twice so a lane is always wider than the screen */}
            {[...items, ...items].map((c, i) => (
              <LogoCard key={`${c.name}-${i}`} {...c} hidden={copy === 1 || i >= items.length} />
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}

function CountUp({ to }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!inView) return
    const controls = animate(0, to, { duration: 1.4, ease: 'easeOut', onUpdate: (v) => setValue(Math.round(v)) })
    return () => controls.stop()
  }, [inView, to])
  return <span ref={ref}>{value}</span>
}

/** Animated client-logo strip. Used on every page; `tone` picks the background to suit the section above it. */
export default function Clients({ tone = 'mist' }) {
  return (
    <section id="clients" className={`section-y relative isolate overflow-hidden ${tone === 'white' ? 'bg-white' : 'bg-mist'}`} aria-labelledby="clients-heading">
      {/* drifting glow + dot grid backdrop */}
      <div className="clients-dots absolute inset-0 -z-10" aria-hidden="true" />
      <div className="clients-orb clients-orb-a -z-10" aria-hidden="true" />
      <div className="clients-orb clients-orb-b -z-10" aria-hidden="true" />

      <div className="container-x">
        <SectionHeading
          id="clients-heading"
          center
          eyebrow="Our Clients"
          title="Businesses That Ship With Us"
          text="We are proud to move parcels and cargo for these businesses across Bengaluru and beyond."
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-8 flex w-fit items-center gap-3 bg-navy px-4 py-3 sm:px-5 text-white shadow-lift"
        >
          <Handshake size={22} className="text-orange" aria-hidden="true" />
          <span className="text-2xl font-extrabold tabular-nums text-orange">
            <CountUp to={CLIENTS.length} />
          </span>
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-white/85 sm:text-sm sm:tracking-[0.18em]">Trusted business partners</span>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="mt-10"
      >
        {/* all clients in one continuous row */}
        <Marquee items={CLIENTS} duration={55} />
      </motion.div>

      <p className="container-x mt-8 hidden text-center md:block text-sm text-ink/55">Hover over a logo to pause the scroll.</p>
    </section>
  )
}
