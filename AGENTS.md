# AURELIA Dental Clinic — Agent Instructions

## 1. Project Overview

A custom appointment booking and management system for one dental clinic business with multiple branches. It is not a multi-tenant platform or marketplace.

## 2. Instruction Files

- This file: shared rules for the whole project.
- `backend/AGENT.md`: read before backend or API work.
- `frontend/AGENTS.md`: read before frontend work.
- `frontend/DESIGN.md`: read before any UI work.
- `docs/`: project documentation (such as `api.md` and `database.md`).
- `LOGIN.md`: login and authentication plan, setup guide and completed-work record.

For full-stack tasks, read both the backend and frontend instruction files.

## 3. Stack and Environment

- Frontend: React, TypeScript, Vite, Tailwind CSS.
- Backend: PHP, Laravel REST API.
- Database: MySQL.
- Infrastructure: Docker Compose, Git, GitHub.

Use a modular monolith. Do not add microservices.

The project is already containerized.

- Read the Compose file, Dockerfiles, `package.json` and `composer.json` before running commands.
- Run PHP, Composer and Artisan commands inside the backend container (`docker compose exec backend php ...` or `docker exec aurelia-backend ...`).
- Run Node and npm commands on the host in `frontend/` (the backend container has no Node runtime; frontend `package.json` scripts run on the host).
- Do not restructure the Docker setup unless asked.
- Never delete volumes or run destructive database commands without approval.

## 4. Roles

- **Guest:** Browses public pages and available slots, and uses the AI assistant.
- **Patient:** Manages only their own account, appointments, payments and reviews across all branches.
- **Dentist:** Sees their own schedule, assigned appointments and related treatment records at assigned branches.
- **Staff:** Manages bookings, patients and clinic payments for one assigned branch.
- **Owner:** Manages all branches, users, settings and reports.

## 5. Page Access

| Page or data | Patient | Dentist | Staff | Owner |
|---|---|---|---|---|
| Public pages and AI assistant | Yes | Yes | Yes | Yes |
| My appointments, payments, profile | Own | No | No | No |
| My schedule | No | Own | No | No |
| Appointment details | Own | Assigned | Branch | All |
| Booking list and calendar | No | No | Branch | All |
| Walk-in and phone booking | No | No | Branch | All |
| Patient records | No | Assigned | Branch | All |
| Treatment history | View own | Create and edit assigned | No | View all |
| Reviews | Submit own | No | No | Moderate |
| Payment management | No | No | Branch | All |
| Dentist schedules and leave | No | View own | Branch | All |
| Today's operational counts | No | No | Branch | All |
| Reports and analytics | No | No | No | All |
| Branches, users, services, prices, settings | No | No | No | All |

Dentists and staff can manage their own login profiles.

## 6. Features

**Public:** Home, About Us, Branches, Services, Dentists, Gallery, Reviews, Contact Us, Book Appointment, AI Dental Assistant.

**Patient:** Registration, login, booking, rescheduling, cancellation, appointment history, treatment history, payments, reviews and profile.

**Sign-in and registration policy:** `/login` is the single shared login page for all roles (Patient, Dentist, Staff, Owner). There is no public registration page, registration tab or `/api/auth/register` endpoint. New patients register only by signing in with Google, Facebook or Apple and completing onboarding (name, email and privacy notice acceptance) followed by email verification. Dentists, staff and the owner are provisioned by the clinic (`php artisan aurelia:create-owner` creates an owner with a hidden password prompt).

## 7. Booking Flow

1. Patient selects a branch, then a service offered there.
2. Patient selects a dentist or "Any available dentist".
3. System shows valid slots for that branch.
4. Patient logs in or registers, and must have a verified email or phone.
5. Patient enters the reason for the visit and accepts the privacy notice and booking policy.
6. Backend rechecks availability and creates the appointment.
7. Without a deposit, it is `confirmed`. With a deposit, it is `pending`, the slot is held and the patient pays through PayMongo.
8. A verified webhook records the payment and confirms the appointment.
9. System sends the confirmation and a reminder 24 hours before.
10. Staff records arrival. The dentist or staff marks it `completed` or `no_show`.
11. The dentist records the treatment, and staff records any balance paid.
12. Patient may leave a review after completion.

In step 4, patients sign in at the shared `/login` page; a new patient who needs to register is directed through social sign-in and `/onboarding` (see Section 6).

## 8. Privacy and Security

- Follow the Data Privacy Act of 2012 (RA 10173).
- Collect only necessary information.
- Require guardian details and consent for patients under 18.
- Keep health details out of emails, URLs and logs.
- Use only fake patient data in tests and seeders.
- Get consent before publishing reviews or photos.
- Provide a public privacy policy and a data deletion process.
- Keep secrets in backend environment variables, never in frontend code.

## 9. Agent Rules

1. Read the relevant instruction files, documentation and existing code before making changes.
2. Preserve working functionality.
3. Do not invent business requirements. Ask when a significant rule is unclear.
4. Do not add unrelated features or unnecessary dependencies.
5. Plan and get approval for any backfill of existing data, including branch assignments.
6. Build in stages. Do not implement everything in one task.
7. Explain significant architectural decisions.
8. Update documentation when the database, APIs, workflows or architecture change.
9. Do not silently skip requirements, tests or implementation steps.
10. After every task, provide a completion report following Section 13.

## 10. Task Tracking

- Work only on the task or phase I ask for.
- If I don't specify one, suggest the next task and wait for approval.
- When a task uses a progress file (such as `LOGIN.md` for login work), record completed items there only after they are implemented and their relevant tests pass.
- Do not add, remove or reorder agreed tasks without approval.
- If a task is partly done or blocked, leave it marked unfinished and add a short note.

## 11. Definition of Done

- The applicable backend and frontend checklists are met.
- Relevant tests, lint, type checks and builds pass.
- Existing functionality is not unintentionally broken.
- Required documentation is updated.
- The report states how each applicable requirement was met and why any was skipped.
- No task is reported as fully complete if implementation or required verification remains unfinished.

If a check cannot be performed, explicitly state why. Never claim that an unexecuted test or build passed.

## 12. Out of Scope

Unless requested:

- Multi-tenancy.
- Insurance claims.
- Interactive dental charting.
- Full medical records beyond treatment history.
- Inventory.
- Payroll.
- Native mobile applications.

## 13. Task Completion Report

After completing every instruction or task, always provide a concise completion report as the final part of your response.

Use the following exact format:

### Task Completed

Briefly describe what was implemented or accomplished.

If partially completed, explicitly state which parts were completed and which remain unfinished.

### Files Created

List every newly created file using its full relative path from the project root.

Format:

- `frontend/src/path/to/file.tsx` — Briefly explain what the file contains and its purpose.
- `backend/app/path/to/file.php` — Briefly explain what was implemented.

If no files were created, state: `None.`

### Files Modified

List every existing file that was modified using its full relative path from the project root.

Format:

- `frontend/src/path/to/component.tsx` — Describe what changed in 1–2 sentences.
- `backend/app/path/to/controller.php` — Describe the modifications and their effect in 1–2 sentences.

If no files were modified, state: `None.`

### Tests and Verification

Report the actual results of relevant checks.

- Backend tests: Passed / Failed / Not Run.
- Frontend tests: Passed / Failed / Not Run.
- Lint: Passed / Failed / Not Run.
- TypeScript checks: Passed / Failed / Not Run.
- Production build: Passed / Failed / Not Run.

Include relevant error details for failed checks and explain why any checks were not performed.

Only include checks applicable to the task.

### Remaining Work

- List unfinished requirements, known issues, blockers or follow-up tasks.
- Identify any implementation or verification that still needs attention.
- If everything is complete and verified, state: `None.`

### Reporting Rules

1. Always provide the completion report after every task, regardless of its size.
2. Use actual file paths relative to the project root.
3. Include every file created or modified, including components, stylesheets, configuration files, migrations, tests, environment examples and documentation.
4. Separate newly created files from modified files.
5. Include a 1–2 sentence summary for each created or modified file.
6. Do not list files that were only inspected, read or executed without modification.
7. Do not invent file paths, implementation details or test results.
8. Distinguish between implemented, tested and verified functionality.
9. Never claim that a test, lint check, type check or build passed unless it was actually executed successfully.
10. If no files were created or modified, explicitly state `None.` in both file sections where applicable.
11. If a task is partially completed or blocked, clearly identify what remains unfinished.
12. Keep the report concise, factual and easy to review.
13. Do not omit any section of the report. If a section is not applicable, state `None.` or `Not Run` as appropriate.