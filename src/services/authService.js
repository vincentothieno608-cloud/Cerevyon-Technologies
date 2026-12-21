import {
  isSupabaseConfigured,
  setRememberSession,
  clearRememberSession,
  supabase,
} from './supabaseClient'

function ensureConfigured() {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    )
  }
}

export function normalizeAuthError(error, fallback) {
  const message = error?.message || ''
  if (
    error?.code === 'passkey_disabled' ||
    error?.error_code === 'passkey_disabled' ||
    /passkey.*disabled/i.test(message)
  ) {
    return new Error(
      'Passkeys are not enabled for this Supabase project. Configure them under Authentication > Passkeys.',
    )
  }
  if (error?.name === 'NotAllowedError') {
    return new Error('The passkey prompt was cancelled or no passkey is available for this site.')
  }
  if (error?.name === 'SecurityError') {
    return new Error(
      'Passkey sign-in is blocked for this site. Check the Supabase relying-party ID and allowed origins.',
    )
  }
  if (/invalid login credentials/i.test(message))
    return new Error('Email or password is incorrect.')
  if (/email not confirmed/i.test(message)) {
    const confirmationError = new Error('Confirm your email address before signing in.')
    confirmationError.code = 'email_not_confirmed'
    return confirmationError
  }
  if (/user already registered|already been registered/i.test(message))
    return new Error(
      'An account with this email already exists. If you were invited to a school, sign in with your password instead of signing up (use Forgot Password if you do not remember it).',
    )
  if (/password.*weak|password.*characters/i.test(message))
    return new Error('Use a stronger password with at least 6 characters.')
  if (/rate limit|too many requests/i.test(message))
    return new Error('Too many attempts. Please wait a moment and try again.')
  if (/unsupported provider/i.test(message) || error?.error_code === 'validation_failed')
    return new Error('This sign-in provider is not enabled.')
  if (/invalid or expired|otp.*expired|access.*expired/i.test(message))
    return new Error('This link is invalid or has expired. Request a new one.')
  return new Error(message || fallback)
}

function ensurePasskeySupported() {
  if (
    typeof window === 'undefined' ||
    window.isSecureContext === false ||
    !window.PublicKeyCredential ||
    typeof navigator === 'undefined' ||
    !navigator.credentials?.create ||
    !navigator.credentials?.get
  ) {
    throw new Error('Passkeys are not supported by this browser or device.')
  }
}

function getRedirectUrl(path) {
  return new URL(path, window.location.origin).toString()
}

export function clearLegacyBackendSession() {
  for (const storage of [window.sessionStorage, window.localStorage]) {
    try {
      storage.removeItem('auth_token')
      storage.removeItem('auth_user')
    } catch (error) {
      if (!(error instanceof DOMException)) throw error
      console.warn('A legacy backend session could not be removed from browser storage.')
    }
  }
}

export async function signup({ fullName, email, phone, password, role = 'parent' }) {
  ensureConfigured()
  setRememberSession(true)
  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: { full_name: fullName.trim(), phone: phone?.trim() || null, role },
        emailRedirectTo: getRedirectUrl('/login'),
      },
    })
    if (error) throw normalizeAuthError(error, 'Account creation failed.')
    if (!data.user) throw new Error('Supabase Auth did not return a user.')
    return { user: data.user, session: data.session, needsEmailConfirmation: !data.session }
  } finally {
    clearRememberSession()
  }
}

export async function login({ email, password, remember = true }) {
  ensureConfigured()
  setRememberSession(remember)
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    if (error) throw normalizeAuthError(error, 'Login failed.')
    if (!data.user || !data.session)
      throw new Error('Supabase Auth did not return a valid session.')
    return data.user
  } finally {
    clearRememberSession()
  }
}

export async function reauthenticate(password) {
  ensureConfigured()
  if (typeof password !== 'string' || !password) {
    throw new Error('Enter your password to confirm this action.')
  }
  const { data: current, error: userError } = await supabase.auth.getUser()
  if (userError) throw normalizeAuthError(userError, 'Unable to verify your sign-in.')
  if (!current.user?.email) throw new Error('The signed-in account does not have an email address.')
  const { data, error } = await supabase.auth.signInWithPassword({
    email: current.user.email,
    password,
  })
  if (error) throw normalizeAuthError(error, 'Reauthentication failed.')
  if (!data.session || data.user?.id !== current.user.id) {
    throw new Error('Reauthentication did not verify the current account.')
  }
  return data.user
}

export async function resendSignupConfirmation(email) {
  ensureConfigured()
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
    options: { emailRedirectTo: getRedirectUrl('/login') },
  })
  if (error) throw normalizeAuthError(error, 'Unable to resend the confirmation email.')
  return 'If this account still needs confirmation, a new email has been sent.'
}

export async function loginWithPasskey(remember = true) {
  ensureConfigured()
  ensurePasskeySupported()
  setRememberSession(remember)
  try {
    const { data, error } = await supabase.auth.signInWithPasskey()
    if (error) throw normalizeAuthError(error, 'Passkey sign-in failed.')
    if (!data.user || !data.session)
      throw new Error('Passkey sign-in did not return a valid session.')
    return data.user
  } catch (error) {
    throw normalizeAuthError(error, 'Passkey sign-in failed.')
  } finally {
    clearRememberSession()
  }
}

export async function registerPasskey() {
  ensureConfigured()
  ensurePasskeySupported()
  try {
    const { data, error } = await supabase.auth.registerPasskey()
    if (error) throw error
    return data
  } catch (error) {
    throw normalizeAuthError(error, 'Could not add a passkey.')
  }
}

export async function logout() {
  ensureConfigured()
  const { error } = await supabase.auth.signOut()
  if (!error) return

  const { error: localError } = await supabase.auth.signOut({ scope: 'local' })
  if (localError) throw normalizeAuthError(localError, 'Sign-out failed.')
  console.warn(
    'Supabase could not revoke remote sessions; the current device was signed out.',
    error,
  )
}

export async function getProfile(userId) {
  ensureConfigured()
  const { data, error } = await supabase
    .from('user_profiles')
    .select('id, email, full_name, phone, role, created_at')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw normalizeAuthError(error, 'Unable to load your profile.')
  return data
}

/**
 * Phase 2 portals: match the signed-in email against pre-registered board
 * members / non-teaching staff and assign the portal role when matched.
 * Returns 'board_member' | 'non_teaching' | null. Fails soft — callers must
 * treat errors as "no portal".
 */
export async function resolvePortalAccess() {
  ensureConfigured()
  const { data, error } = await supabase.rpc('resolve_portal_access')
  if (error) return null
  return data || null
}

export async function getCurrentSession() {
  ensureConfigured()
  const { data, error } = await supabase.auth.getSession()
  if (error) throw normalizeAuthError(error, 'Unable to restore your session.')
  return data.session
}

export async function forgotPassword(email) {
  ensureConfigured()
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: getRedirectUrl('/reset-password'),
  })
  if (error) throw normalizeAuthError(error, 'Unable to request a password reset.')
  return {
    message: 'If an account exists, password reset instructions will be sent to that email.',
  }
}

export async function resetPassword(password) {
  ensureConfigured()
  const { data, error } = await supabase.auth.updateUser({ password })
  if (error) throw normalizeAuthError(error, 'Unable to update the password.')
  if (!data.user) throw new Error('Supabase Auth did not confirm the password update.')
  return { message: 'Password updated successfully.' }
}

export async function acceptSchoolAdminInvitation({ fullName, password }) {
  ensureConfigured()
  const { data: current, error: sessionError } = await supabase.auth.getUser()
  if (sessionError)
    throw normalizeAuthError(sessionError, 'This invitation link is invalid or expired.')
  if (!current.user)
    throw new Error('Open the invitation from the email on the account you are registering.')

  const profile = await getProfile(current.user.id)
  if (profile?.role !== 'school_admin') {
    const { data: hasInvitation, error: invitationError } = await supabase.rpc(
      'has_pending_school_admin_invitation',
    )
    if (invitationError)
      throw normalizeAuthError(invitationError, 'Unable to verify this School Admin invitation.')
    if (!hasInvitation)
      throw new Error('This invitation is not linked to an active School Admin appointment.')
  }

  const { error } = await supabase.auth.updateUser({
    password,
    data: { full_name: fullName.trim() },
  })
  if (error) throw normalizeAuthError(error, 'Unable to complete the School Admin account.')

  const updatedProfile = await getProfile(current.user.id)
  if (updatedProfile?.role !== 'school_admin') {
    throw new Error('This invitation is not linked to an active School Admin appointment.')
  }
  return updatedProfile
}

export async function loginWithGoogle(remember = true, redirectPath = '/dashboard') {
  ensureConfigured()
  setRememberSession(remember)
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: getRedirectUrl(redirectPath) },
    })
    if (error) throw normalizeAuthError(error, 'Google sign-in failed.')
  } catch (error) {
    clearRememberSession()
    throw normalizeAuthError(error, 'Google sign-in failed.')
  }
}

export async function loginWithApple(remember = true, redirectPath = '/dashboard') {
  ensureConfigured()
  setRememberSession(remember)
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'apple',
      options: { redirectTo: getRedirectUrl(redirectPath) },
    })
    if (error) throw normalizeAuthError(error, 'Apple sign-in failed.')
  } catch (error) {
    clearRememberSession()
    throw normalizeAuthError(error, 'Apple sign-in failed.')
  }
}
