import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

interface PublicPlaceholderPageProps {
  title: string
  description?: string
}

export default function PublicPlaceholderPage({ title, description }: PublicPlaceholderPageProps) {
  return (
    <main className="bg-page px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl rounded-xl border border-border-decorative bg-surface p-8 shadow-sm sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Aurelia Dental Clinic</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
        <p className="mt-4 text-base leading-relaxed text-ink-secondary">
          {description ??
            'This page is coming soon. In the meantime, you can book an appointment or contact an Aurelia Dental Clinic branch for assistance.'}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild className="px-6">
            <Link to="/book-appointment">Book Appointment</Link>
          </Button>
          <Button asChild variant="outline" className="px-6">
            <Link to="/">Back to Home</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
