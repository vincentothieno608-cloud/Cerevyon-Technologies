# Cerevyon-Technologies

Educational platform.

## Supabase Auth and backend

Supabase Auth handles browser sign-in, email confirmation, OAuth, and password
recovery. The backend verifies Supabase access tokens and uses a user-scoped
Supabase client for protected queries. Keep the service-role key in the backend
environment only; never expose it in frontend variables or browser code.

1. Install the backend dependencies:

   ```sh
   npm install --prefix backend
   ```

2. Copy `backend/.env.example` to `backend/.env` and set `SUPABASE_URL`,
   `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` from your Supabase
   project settings.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY`. The frontend must use the public anon key only.
4. Configure Supabase Auth's site URL and redirect allowlist for the local
   frontend and your deployed frontend, including `/login`, `/dashboard`, and
   `/reset-password`.
   Email/password and passkey authentication are supported. Social provider
   methods can only be used after they are enabled and configured under
   **Supabase Dashboard > Authentication > Providers** and their callback URLs
   are added to the provider application. To enable passkeys, open
   **Authentication > Passkeys** in the Supabase Dashboard, enable passkey
   authentication, and configure the relying-party display name, domain ID,
   and allowed origins. Use `localhost` and `http://localhost:5173` for local
   development, then set the production domain and HTTPS origin for deployment.
5. Start the API:

   ```sh
   npm run backend:dev
   ```

The API listens on port `3001` by default. `GET /api/health` reports whether
the API is running and its Supabase client is configured. Start the frontend
with `npm run dev`; Vite proxies `/api` requests to the backend. Email
confirmation and password-reset emails are sent by the configured Supabase
Auth email provider.

If sign-in reports that the email is not confirmed, use **Resend confirmation
email** on the login page, then open the newest message and follow its link.
If Supabase says the email is already confirmed but login still rejects it,
check **Authentication > Users** in the Supabase project configured in the
frontend `.env` and verify that the user's confirmation status is set there.

On the login page, **Remember me** keeps the Supabase session in browser local
storage so it can be restored after closing and reopening the browser. When
unchecked, the session is kept only for the current browser tab. Signing out
removes the saved session.

### Company administration access

From the regular login form, enter `Cerevyon Technologies` as the email and the
18-digit authorization code as the password. The code only opens the company
gate; it does not sign in an administrator. The initial owner enrolls once at
`/company/enroll` with an individual Supabase email/password account. Once
initialized, the gate directs returning users to `/company/login`; access
requires their individual account. Additional staff must be invited from Team
& Audit and confirm their invitation email.

Store only a scrypt hash of the 18-digit code in
`COMPANY_BOOTSTRAP_CODE_HASH` in `backend/.env`. Generate it interactively with
`node backend/scripts/create-company-bootstrap-hash.js`; the code is not echoed
or written to the project. Apply `020_company_bootstrap.sql` before using the
gate. The backend verifies the code and the database atomically permits only
one initial owner enrollment.

Run the backend authentication checks with `npm --prefix backend test`.

### School registration

Apply `021_school_registration_workflows.sql` after the existing migrations.
Company Admins create school records with a registration number, school type,
location, and nominated School Admin email. CEREVYON assigns the unique School
Code and sends the nominee a Supabase Auth invitation. Configure Supabase Auth
email delivery and allow the frontend URL plus `/school-admin/invitation` in
the Auth redirect URL allowlist before sending invitations.

Teachers and parents sign up with a phone number and then discover a matching
school or enter its School Code. Teacher membership requests and parent-student
link requests remain pending until the School Admin approves them. Parent
matching only confirms the student's name and school; it does not expose
academic records before school verification.

For the current rollout, a learner uses the shared Parent account and verified
parent-student link; there is no separate Student account or portal. That login
can access only the linked learners' published results. Teachers must have an
approved school membership and receive result access through their class,
stream, and subject assignments. Teacher result submissions remain drafts;
only a School Admin can approve/finalize them. School Admins link each timetable
teacher to an approved staff account and assign that teacher to classes and
subjects. Teachers can then read only their own generated timetable entries
and the classes/subjects assigned to them.

Passkey sign-in uses Supabase's experimental passkey API and is available after
a user has registered a passkey from the signed-in dashboard. Passkey
registration requires a confirmed account and HTTPS (except on localhost). The
relying-party ID must be chosen carefully and kept stable; changing it
invalidates existing passkeys.

### Database migrations

Apply the migrations in `backend/src/database/migrations/` in order. In
particular, apply the school administration schema (including migration 010)
before school registration workflows (021); those workflows depend on the
students, parents, classes, and staff tables. Apply
`025_role_based_school_access.sql` only after migrations 001-021 have succeeded.
It replaces broad school reads with role-scoped RLS, enforces assigned-teacher
result access and draft-only teacher edits, scopes timetable reads to verified
teacher-to-staff links and class/subject allocations, and creates the school
audit log. Apply `026_school_admin_succession.sql` after 025 to enable
same-school administrator invitations, fresh-auth acceptance, atomic role
transfer, and transfer history. Before applying 026, resolve any schools that
already have multiple approved `school_admin` memberships; its unique index
enforces one active administrator per school.
The backend likewise derives school scope from verified ownership or approved
membership; a client-supplied school ID is accepted only when that relationship
exists. The migration intentionally fails if its required base tables are
missing.

Migration
007 moves profiles to `public.user_profiles`, links confirmed Supabase users
to legacy profile data and school ownership by verified email, and removes
legacy password hashes. Existing users must create a Supabase Auth password;
their old custom-auth passwords cannot be imported. Admin roles must be
assigned through a trusted administrative process.

Run the backend authentication checks with `npm --prefix backend test`.
