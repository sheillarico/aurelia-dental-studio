import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import ScrollReveal from '../../shared/ui/ScrollReveal'

const SERVICES = [
  {
    title: 'Dental Cleaning',
    description: 'Gentle professional cleaning to keep your smile healthy and bright.',
  },
  {
    title: 'Checkups & Consults',
    description: 'Thorough exams and clear guidance tailored to your needs.',
  },
  {
    title: 'Restorative Care',
    description: 'Comfort-focused treatments to restore function and confidence.',
  },
]

const VALUES = [
  {
    title: 'Patient-centered care',
    description: 'We listen first and make every visit feel calm, clear, and comfortable.',
  },
  {
    title: 'Modern, trusted clinic',
    description: 'A clean, welcoming environment with professional dental care you can rely on.',
  },
  {
    title: 'Easy booking across branches',
    description: 'Find a convenient Aurelia Dental Clinic branch and book the care you need.',
  },
]

export default function HomePage() {
  return (
    <main>
      {/* Hero */}
      <section className="relative isolate flex min-h-[calc(100dvh-4rem)] overflow-hidden bg-ink" aria-label="Welcome to Aurelia Dental Clinic">
        <div className="absolute inset-0">
          <img
            src="/images/hero-dental-clinic.png"
            alt="Dentist cleaning a patient's teeth at Aurelia Dental Clinic"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/45 via-40% to-transparent to-75%" />
        </div>

        <div className="relative mx-auto flex w-full max-w-7xl flex-col justify-start px-4 pb-10 pt-12 sm:px-6 sm:pb-12 sm:pt-16 lg:px-8 lg:pt-20">
          <p className="mt-3 text-sm font-semibold uppercase tracking-[0.2em] text-primary-border">
            AURELIA DENTAL CLINIC
          </p>
          <p className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-surface/80">
            YOUR SMILE, OUR PRIORITY
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold leading-tight text-surface sm:text-5xl lg:text-6xl">
            A healthier smile starts with the right care.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-surface/90 sm:text-lg">
            Experience thoughtful dental care, modern treatments, and personalized service designed to
            keep every smile healthy and confident.
          </p>
          <div className="mt-4 space-y-1 text-sm font-medium text-surface/90 sm:text-base">
            <p>Visit us at our clinics in Metro Manila.</p>
            <p className="mb-4 text-base font-semibold text-surface sm:text-lg">
              Open daily, 9:00 AM – 6:00 PM
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Button asChild size="lg" className="px-7 shadow-sm">
              <Link to="/book-appointment">Book Appointment</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-surface/70 bg-surface/10 px-7 text-surface backdrop-blur-sm hover:bg-ink/40 hover:text-surface"
            >
              <Link to="/services">Explore Services</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Services preview */}
      <section aria-labelledby="services-heading" className="bg-surface px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <ScrollReveal className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Our services</p>
            <h2 id="services-heading" className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Care for every smile
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-secondary">
              From everyday checkups to restorative treatments, we provide dental care designed around
              your comfort.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {SERVICES.map((service) => (
              <div
                key={service.title}
                className="rounded-xl border border-border-decorative bg-page p-6"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c-2.5 0-4.5 2-4.5 4.5 0 2.1.8 3.4 1.3 5.2.4 1.4.7 3.8 1.9 3.8.9 0 1.1-1.8 1.4-3 .3-1 .8-1.5 1.9-1.5s1.6.5 1.9 1.5c.3 1.2.5 3 1.4 3 1.2 0 1.5-2.4 1.9-3.8.5-1.8 1.3-3.1 1.3-5.2C16.5 5 14.5 3 12 3Z" />
                  </svg>
                </div>
                <h3 className="mt-5 text-xl font-semibold text-ink">{service.title}</h3>
                <p className="mt-3 text-base leading-relaxed text-ink-secondary">{service.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <Link
              to="/services"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
              View all services
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </ScrollReveal>
      </section>

      {/* Why Aurelia */}
      <section aria-labelledby="why-heading" className="bg-page px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <ScrollReveal className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Why Aurelia</p>
            <h2 id="why-heading" className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Dental care you can feel good about
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-secondary">
              We built Aurelia Dental Clinic around the things patients value most: comfort, trust, and
              convenient care.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {VALUES.map((value) => (
              <div key={value.title} className="rounded-xl border border-border-decorative bg-surface p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-ink">{value.title}</h3>
                <p className="mt-3 text-base leading-relaxed text-ink-secondary">{value.description}</p>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* CTA band */}
      <section aria-labelledby="visit-heading" className="bg-primary-soft px-4 py-16 sm:px-6 lg:px-8">
        <ScrollReveal className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 rounded-xl border border-primary-border bg-surface p-8 sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Visit us</p>
            <h2 id="visit-heading" className="mt-3 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Ready for a brighter, healthier smile?
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-secondary">
              Book an appointment at your preferred Aurelia Dental Clinic branch. Our team will make sure
              your visit is comfortable from start to finish.
            </p>
          </div>
          <Button asChild size="lg" className="shrink-0 px-7">
            <Link to="/book-appointment">Book Appointment</Link>
          </Button>
        </ScrollReveal>
      </section>
    </main>
  )
}
