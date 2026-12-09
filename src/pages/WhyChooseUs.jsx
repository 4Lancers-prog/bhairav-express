import { ClipboardList, MessageCircle, PackageCheck, Truck } from 'lucide-react'
import SEO from '../components/SEO'
import PageHero from '../components/PageHero'
import WhyChoose from '../components/home/WhyChoose'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import Clients from '../components/Clients'
import CTASection from '../components/CTASection'

const STEPS = [
  { icon: ClipboardList, title: 'Tell us what you are sending', text: 'Share the item, size and destination by phone, WhatsApp or the quote form.' },
  { icon: PackageCheck, title: 'Pickup and careful packing', text: 'Your parcel or consignment is collected and handled with care from the start.' },
  { icon: Truck, title: 'Safe transportation', text: 'We move your shipment on the agreed route and keep it moving on schedule.' },
  { icon: MessageCircle, title: 'Updates until delivery', text: 'Our team stays reachable and keeps you informed until it is delivered.' },
]

export default function WhyChooseUs() {
  return (
    <>
      <SEO
        path="/why-choose-us"
        title="Why Choose Bhairav Express | Courier & Cargo Service in Bengaluru"
        description="Why customers choose Bhairav Express: customer-focused service, careful goods handling, timely transportation and responsive communication from Mission Road, Bengaluru."
      />
      <PageHero
        crumb="Why Choose Us"
        eyebrow="Why Choose Us"
        title="Service you can count on, shipment after shipment"
        intro="Careful handling, clear communication and dependable transportation: the reasons customers keep sending with Bhairav Express."
        image="warehouse"
      />

      <WhyChoose />

      <section className="section-y" aria-labelledby="how-heading">
        <div className="container-x">
          <SectionHeading
            id="how-heading"
            center
            eyebrow="How We Work"
            title="Simple from enquiry to delivery"
            text="A clear process, so you always know what happens next with your shipment."
          />
          <ol className="mt-14 grid gap-px border border-navy/10 bg-navy/10 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <Reveal as="li" key={title} delay={i * 0.08} className="group relative bg-white p-7 transition-shadow duration-300 hover:z-10 hover:shadow-lift">
                <span className="absolute right-6 top-5 text-5xl font-extrabold text-navy/[0.07]" aria-hidden="true">
                  0{i + 1}
                </span>
                <span className="flex h-12 w-12 items-center justify-center bg-navy text-orange transition-colors duration-300 group-hover:bg-orange group-hover:text-navy">
                  <Icon size={24} aria-hidden="true" />
                </span>
                <h3 className="mt-6 text-lg font-extrabold text-navy">{title}</h3>
                <p className="mt-2 leading-relaxed text-ink/70">{text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <Clients />

      <CTASection />
    </>
  )
}
