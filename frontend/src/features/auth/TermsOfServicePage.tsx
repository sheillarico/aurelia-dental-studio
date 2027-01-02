import { Link } from 'react-router-dom'
import AuthCardLayout from '../../shared/layouts/AuthCardLayout'

export default function TermsOfServicePage() {
  return (
    <AuthCardLayout
      title="Terms of Service"
      description="Please read these terms before using the AURELIA Dental Clinic online booking and account services."
      maxWidth="3xl"
      showBackToLogin
    >
      <article className="space-y-8 text-base leading-relaxed text-ink-secondary">
        <section>
          <h2 className="text-xl font-semibold text-ink">1. About these services</h2>
          <p className="mt-3">
            These Terms of Service govern your use of the AURELIA Dental Clinic website, account, and
            appointment booking features for our dental clinic branches. By creating an account or
            signing in, you agree to these terms and acknowledge our{' '}
            <Link to="/privacy-policy" className="font-semibold text-primary hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-ink">2. Accounts and eligibility</h2>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>
              One shared sign-in page is used for patients, dentists, staff, and the clinic Owner.
              Access to features and records depends on your assigned role.
            </li>
            <li>
              New patient accounts are created through social sign-in (Google, Facebook, or Apple)
              followed by privacy notice acceptance and email verification. Clinic staff, dentists,
              and the Owner use provisioned clinic email and password accounts only; social sign-in
              cannot create non-patient roles.
            </li>
            <li>
              You are responsible for keeping your login credentials confidential and for activity
              performed under your account. Notify the clinic promptly if you suspect unauthorized
              access.
            </li>
            <li>
              Patients under 18 require parent or guardian details and consent as required by clinic
              policy and applicable law.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-ink">3. Appointments, deposits, and cancellations</h2>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>
              Available times shown online are rechecked by the clinic server at the moment you
              confirm a booking.
            </li>
            <li>
              Bookings that do not require a deposit are confirmed when created. Where a deposit
              applies, your selected slot is held as pending while you pay through PayMongo, and is
              confirmed only after the payment gateway notifies the clinic through a verified
              webhook. A payment success screen alone does not confirm an appointment.
            </li>
            <li>
              Deposits are refundable if the clinic cancels your appointment or if you cancel before
              the clinic&apos;s cancellation cutoff, unless the Owner approves an exception. Deposits
              are forfeited for late cancellations or no-shows unless waived by the Owner.
            </li>
            <li>
              If you need to change an appointment after the cancellation cutoff, please contact the
              branch directly.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-ink">4. Acceptable use and clinical disclaimer</h2>
          <p className="mt-3">
            Do not attempt to access another person&apos;s account or records, disrupt the service, or
            submit unlawful or misleading information. Information provided by general website or AI
            assistant features is for general guidance only, is not a dental diagnosis or treatment
            plan, and is not a substitute for an in-person consultation. For severe swelling,
            uncontrolled bleeding, facial trauma, or difficulty breathing or swallowing, seek
            emergency medical care immediately.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-ink">5. Suspension and account deactivation</h2>
          <p className="mt-3">
            We may suspend or deactivate accounts involved in misuse or fraud. When an account is
            deactivated, active sessions and remembered logins are terminated immediately. Please
            contact the clinic if you believe your account was deactivated in error.
          </p>
        </section>
      </article>
    </AuthCardLayout>
  )
}
