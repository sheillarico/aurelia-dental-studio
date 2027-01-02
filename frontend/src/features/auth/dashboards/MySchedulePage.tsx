import { useAuth } from '../useAuth'

export default function MySchedulePage() {
  const { user } = useAuth()
  if (!user) return null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink sm:text-3xl">My Schedule</h1>
        <p className="mt-2 text-base text-ink-secondary">
          View your assigned branches and, once scheduling is enabled, your appointments across them.
        </p>
      </div>

      <section className="rounded-xl border border-border-decorative bg-surface p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-ink">Assigned branches</h2>
        {user.branches.length > 0 ? (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {user.branches.map((branch) => (
              <li
                key={branch.id}
                className="rounded-xl border border-border-decorative bg-page px-4 py-3 text-base font-medium text-ink"
              >
                {branch.name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-ink-secondary">
            No branches are assigned to your account yet. Only the clinic Owner can assign branches
            to dentists.
          </p>
        )}
      </section>

      <section className="rounded-xl border border-border-decorative bg-surface p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-ink">Schedule and assigned appointments</h2>
        <div className="mt-4 rounded-xl border border-dashed border-border-input bg-page p-6 text-center">
          <p className="text-base font-semibold text-ink">Schedule calendar is not enabled yet</p>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-secondary">
            Dentist schedules and appointment calendars are part of a later stage, so no appointment
            counts or time slots are shown here.
          </p>
        </div>
      </section>
    </div>
  )
}
