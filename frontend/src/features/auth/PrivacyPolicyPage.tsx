import { Link } from 'react-router-dom'
import AuthCardLayout from '../../shared/layouts/AuthCardLayout'

export default function PrivacyPolicyPage() {
  return (
    <AuthCardLayout
      title="Privacy Policy"
      description="AURELIA Dental Clinic respects your privacy and handles personal data in accordance with Republic Act No. 10173 (Data Privacy Act of 2012) and its Implementing Rules and Regulations."
      maxWidth="3xl"
      showBackToLogin
    >
      <article className="space-y-8 text-base leading-relaxed text-ink-secondary">
        <section>
          <h2 className="text-xl font-semibold text-ink">1. Who we are and our scope</h2>
          <p className="mt-3">
            AURELIA Dental Clinic is a single dental clinic business operating multiple branches. This
            notice explains what personal information we collect when you visit our website, create or
            sign in to an account, book appointments, or receive dental care, how we use and protect
            it, and your rights under Philippine data privacy law.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-ink">2. Personal information we collect</h2>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>
              <strong className="font-semibold text-ink">Account and contact details:</strong> full
              name, email address, phone number (when provided), and a timestamp recording when you
              accepted the privacy notice.
            </li>
            <li>
              <strong className="font-semibold text-ink">Login credentials:</strong> passwords are
              stored only as one-way cryptographic hashes, never in plain text. If you register or sign
              in with Google, Facebook, or Apple, we store only the social provider name, the unique
              user identifier returned by that provider, and the email address shared by that provider
              (or supplied by you during sign-up). We do not store your social media password.
            </li>
            <li>
              <strong className="font-semibold text-ink">Booking and care information:</strong> selected
              branch, dentist, service, appointment schedule, visit reason, appointment status,
              treatment history recorded by your dentist, and payment records needed to manage your
              visits and clinic obligations.
            </li>
            <li>
              <strong className="font-semibold text-ink">Security records:</strong> session records and
              audit log entries for security-sensitive events (such as successful or failed sign-ins),
              kept without logging passwords or health details.
            </li>
            <li>
              <strong className="font-semibold text-ink">Patients under 18:</strong> where required for a
              minor patient, parent or guardian details and consent are collected in accordance with
              clinic policy and applicable law.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-ink">3. How we use your information</h2>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>To authenticate your account, secure your session, and prevent unauthorized access.</li>
            <li>To create and manage your appointments, rescheduling, cancellations, and reminders.</li>
            <li>To verify your email address and deliver password reset links when requested.</li>
            <li>To coordinate dental care, treatment records, and clinic payments with your care team.</li>
            <li>To comply with legal, accounting, and healthcare record-keeping obligations.</li>
          </ul>
          <p className="mt-3">
            We do not sell personal information. Reviews and photographs are published only with your
            separate consent. Social identities are never linked to an existing account solely because
            email addresses match.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-ink">4. How information is shared and accessed</h2>
          <p className="mt-3">
            Access is limited by role and branch: you can view only your own account records; staff see
            branch-scoped information for their assigned branch; dentists see their assigned schedule,
            patients, and treatment records at their assigned branches; and only the Owner manages
            branches, staff, dentists, settings, and reports.
          </p>
          <p className="mt-3">
            We share information with service providers only as needed to run the clinic (for example,
            email delivery or payment gateway processing), under appropriate safeguards, or where
            required by law. We never share OAuth secrets in the browser, and we keep health details
            out of URLs and non-essential email content.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-ink">5. Security and retention</h2>
          <p className="mt-3">
            We use server-side password hashing, HttpOnly session cookies with SameSite protection and
            CSRF tokens, rate limiting on authentication endpoints, session regeneration on login and
            logout invalidation, and append-only audit records for sensitive security actions.
          </p>
          <p className="mt-3">
            Personal information is retained only for as long as needed for your care, to resolve
            disputes, and to meet statutory retention periods. When you request account deletion,
            records that must be retained by law are isolated from active use and kept securely until
            the retention period ends.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-ink">6. Your rights and data deletion process</h2>
          <p className="mt-3">
            Under RA 10173, you have the right to be informed, to access your personal data, to have
            inaccurate data rectified, to object to processing, to erasure or blocking of personal data
            that is inaccurate, incomplete, outdated, or no longer necessary, to data portability, and
            to file a complaint with the National Privacy Commission (NPC).
          </p>
          <p className="mt-3">
            <strong className="font-semibold text-ink">To request data access, correction, or account deletion:</strong>{' '}
            contact any AURELIA Dental Clinic branch in person or through the clinic&apos;s official
            contact channels, or speak with clinic staff/Owner and provide the email address on your
            account. We verify your identity before acting on a request and respond within the
            timeframes required by the Data Privacy Act and NPC guidelines. Deactivating an account
            immediately ends all active login sessions.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-ink">7. Changes to this policy</h2>
          <p className="mt-3">
            Material changes to this Privacy Policy will be posted on this page. Continued use of your
            account after an update means you acknowledge the revised notice; where consent is legally
            required, we will ask for it separately.
          </p>
        </section>
      </article>

      <div className="mt-8 border-t border-border-decorative pt-6 text-sm text-ink-secondary">
        See also our{' '}
        <Link to="/terms-of-service" className="font-semibold text-primary hover:underline">
          Terms of Service
        </Link>
        .
      </div>
    </AuthCardLayout>
  )
}
