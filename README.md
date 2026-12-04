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

Run the backend authentication checks with `npm --prefix backend test`.

Passkey sign-in uses Supabase's experimental passkey API and is available after
a user has registered a passkey from the signed-in dashboard. Passkey
registration requires a confirmed account and HTTPS (except on localhost). The
relying-party ID must be chosen carefully and kept stable; changing it
invalidates existing passkeys.

### Database migrations

Apply the migrations in `backend/src/database/migrations/` in order. Migration
007 moves profiles to `public.user_profiles`, links confirmed Supabase users
to legacy profile data and school ownership by verified email, and removes
legacy password hashes. Existing users must create a Supabase Auth password;
their old custom-auth passwords cannot be imported. Admin roles must be
assigned through a trusted administrative process.

Run the backend authentication checks with `npm --prefix backend test`.
