import Alert from '../../../shared/ui/Alert'
import { useAuth } from '../useAuth'

export default function StaffDashboardPage() {
  const { user } = useAuth()
  if (!user) return null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink sm:text-3xl">Staff Dashboard</h1>
        <p className="mt-2 text-base text-ink-secondary">
          Welcome, {user.name}. Your access is scoped to your assigned branch.
        </p>
      </div>

      {user.branch ? (
        <div className="rounded-xl border border-primary-border bg-primary-soft p-5">
          <p className="text-sm font-semibold text-primary">Assigned branch</p>
          <p className="mt-1 text-xl font-semibold text-ink">{user.branch.name}</p>
          <p className="mt-1 text-sm text-ink-secondary">
            You can manage bookings, patients, and clinic payments only for this branch once those
            modules are enabled.
          </p>
        </div>
      ) : (
        <Alert variant="warning" title="No branch assigned">
          Your staff account is not yet linked to a branch. Please contact the clinic Owner to assign
          your branch before branch operations can be used.
        </Alert>
      )}

      <section className="rounded-xl border border-border-decorative bg-surface p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-ink">Today&apos;s operational counts</h2>
        <div className="mt-4 rounded-xl border border-dashed border-border-input bg-page p-6 text-center">
          <p className="text-base font-semibold text-ink">Booking operations are not enabled yet</p>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-secondary">
            Today&apos;s booking list, arrivals, and branch payment totals are not part of this stage,
            so no sample numbers are shown.
          </p>
        </div>
      </section>
    </div>
  )
}
