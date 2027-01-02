# Learning Checklist
Personal study notes only. These are not project requirements.
Do not implement anything just because it is listed here.

# Learning Checklist
Personal study notes only. These are not project requirements.
Do not implement anything just because it is listed here.

## Frontend: Core React
- [ ] Components: build booking steps, cards and tables
- [ ] Props: pass service and dentist data into cards
- [ ] State Management: track the selected branch, service and slot
- [ ] React Hooks: manage form state and side effects
- [ ] Conditional Rendering: show content by role and status
- [ ] Event Handling: respond to slot clicks and form submits
- [ ] React Router: navigate public pages and dashboards
- [ ] Context API: share the logged-in user and selected branch
- [ ] Custom Hooks: reuse logic such as `useAuth` and `useAvailability`

## Frontend: Techniques
- [ ] Responsive Design: make booking work on phones first
- [ ] Form Validation: check registration and booking inputs
- [ ] Debouncing: delay patient search while staff type
- [ ] Pagination: split long appointment and patient lists
- [ ] Search and Filtering: find bookings by name, date or status
- [ ] Sorting: order appointments and reports
- [ ] Modal Dialogs: confirm cancellations and refunds
- [ ] Toast Notifications: show booking success or failure
- [ ] Loading States: show progress while fetching slots
- [ ] Error Boundaries: contain crashes in dashboard sections
- [ ] Lazy Loading: load gallery images and dashboards when needed
- [ ] Accessibility (WCAG): support keyboards and screen readers

## Frontend: Advanced
- [ ] Role-Based UI: show only each role's menu
- [ ] Protected Routes: redirect users from restricted pages
- [ ] Reusable Components: share buttons, inputs and tables
- [ ] Server State Management: cache and refresh appointment data
- [ ] Optimistic Updates: update review visibility instantly
- [ ] Real-Time Updates: refresh the staff calendar for new bookings
- [ ] API Integration: connect React to Laravel
- [ ] TypeScript Interfaces and Types: define appointment and user data
- [ ] Code Splitting: separate public and dashboard bundles

## Backend: Core Laravel
- [ ] MVC Architecture: organize models, controllers and JSON responses
- [ ] RESTful API Development: expose appointment and service endpoints
- [ ] Routing: map API URLs to controllers
- [ ] Middleware: check login and account status
- [ ] Form Requests: validate booking requests
- [ ] Eloquent ORM: query branches, dentists and appointments
- [ ] API Resources: return only permitted fields
- [ ] Service Classes: hold booking and payment logic
- [ ] Dependency Injection: supply PayMongo and Gemini services
- [ ] Exception Handling: return consistent error messages

## Authentication and Authorization
- [ ] Authentication: verify who is logging in
- [ ] Authorization: control what each user can do
- [ ] Laravel Sanctum: secure the React app's sessions
- [ ] Social Login (OAuth 2.0): sign patients in with Google
- [ ] Email Verification: confirm a patient's email
- [ ] OTP Verification: confirm a patient's phone by SMS
- [ ] Role-Based Access Control: separate owner, staff, dentist and patient
- [ ] Gates and Policies: block access to other branches' records
- [ ] Password Hashing: never store readable passwords
- [ ] Session and Token Management: expire and revoke logins

## Business Logic and Processing
- [ ] CRUD Operations: manage services, dentists and branches
- [ ] Database Transactions: save a booking completely or not at all
- [ ] Database Locking: prevent two bookings for one slot
- [ ] Queues and Jobs: send emails in the background
- [ ] Scheduled Tasks: send reminders and expire slot holds
- [ ] Events and Listeners: trigger emails after confirmation
- [ ] Caching: speed up service and branch lists
- [ ] Rate Limiting: slow login, OTP and chat abuse
- [ ] File Uploads: add gallery and dentist photos
- [ ] Audit Logging: record who viewed or changed records
- [ ] Soft Deletes: hide retired services without losing history
- [ ] Background Processing: handle slow work outside requests
- [ ] Webhooks: receive PayMongo payment results
- [ ] Retry Mechanisms: resend failed emails safely

## Database (MySQL)
- [ ] ERD: plan how branches, users and appointments connect
- [ ] Primary and Foreign Keys: link appointments to patients and dentists
- [ ] One-to-One: link a user to a dentist profile
- [ ] One-to-Many: one branch has many appointments
- [ ] Many-to-Many: dentists work at multiple branches
- [ ] Normalization (1NF-3NF): avoid duplicated data
- [ ] Database Constraints: reject invalid records
- [ ] Unique Indexes: block duplicate webhook events
- [ ] Migrations: version database changes
- [ ] Seeders: create fake data for testing
- [ ] Indexing: speed up availability searches
- [ ] SQL Joins: combine appointment, patient and service data
- [ ] Aggregation: total revenue and no-shows
- [ ] Query Optimization: keep dashboards fast
- [ ] Eager Loading: avoid repeated queries in lists
- [ ] Database Pagination: fetch records one page at a time

## Security
- [ ] Input Validation: reject bad data on the backend
- [ ] SQL Injection Prevention: use bound query parameters
- [ ] XSS Prevention: safely display reviews and messages
- [ ] CSRF Protection: block forged requests
- [ ] CORS Configuration: allow only your frontend's origin
- [ ] Password Security: hash passwords and secure resets
- [ ] Data Encryption: protect traffic and clinical notes
- [ ] API Security: authenticate and authorize protected endpoints
- [ ] File Upload Security: check file type and size
- [ ] Rate Limiting: protect public forms from spam
- [ ] Access Control: enforce role and branch limits
- [ ] Audit Trails: trace payment and status changes
- [ ] Secure Database Backups: encrypt and restrict backup copies
- [ ] Data Privacy and Protection: follow RA 10173

## Architecture and Design
- [ ] Separation of Concerns: keep UI, logic and data apart
- [ ] Repository Pattern: study only, since Eloquent is enough
- [ ] Service Layer Pattern: centralize booking rules
- [ ] DTOs: pass structured booking data between layers
- [ ] SOLID Principles: keep classes focused and changeable
- [ ] DRY Principle: reuse availability logic
- [ ] KISS Principle: choose the simplest working solution
- [ ] Event-Driven Architecture: use Laravel events only where helpful
- [ ] Dependency Injection: swap real services for test fakes

## Testing
- [ ] Unit Testing: check slot calculations
- [ ] Feature Testing: check the booking flow
- [ ] Integration Testing: check mocked PayMongo handling
- [ ] API Testing: check responses and status codes
- [ ] Authorization Testing: confirm branch isolation
- [ ] Validation Testing: reject incomplete or invalid input
- [ ] End-to-End Testing: book and pay in a real browser

## DevOps and Deployment
- [ ] Docker: run the app consistently
- [ ] Docker Compose: start frontend, backend and MySQL together
- [ ] Environment Configuration: separate development and production keys
- [ ] Git and GitHub: track and review changes
- [ ] CI/CD: check and deploy changes automatically
- [ ] GitHub Actions: run tests on each push
- [ ] Nginx: serve the frontend and route API requests
- [ ] HTTPS / SSL: encrypt connections
- [ ] Logging and Monitoring: detect failed payments and errors
- [ ] Database Backup and Recovery: restore data after failure