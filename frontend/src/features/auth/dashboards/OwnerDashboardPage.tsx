import { useAuth } from '../useAuth'

export default function OwnerDashboardPage() {
  const { user } = useAuth()
  if (!user) return null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink sm:text-3xl">Owner Dashboard</h1>
        <p className="mt-2 text-base text-ink-secondary">
          Welcome, {user.name}. As Owner, your access spans all branches, users, settings, and reports.
        </p>
      </div>

      <section className="rounded-xl border border-border-decorative bg-surface p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-ink">Clinic management and reports</h2>
        <div className="mt-4 rounded-xl border border-dashed border-border-input bg-page p-6 text-center">
          <p className="text-base font-semibold text-ink">Management modules are coming in later stages</p>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-secondary">
            Branch administration, staff and dentist invitations, settings, payments, and analytics
            are not implemented in this login release. Your Owner sign-in and role access are verified
            by the backend.
          </p>
        </div>
      </section>
    </div>
  )
}
