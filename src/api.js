import { supabase } from './services/supabaseClient'

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  ''
).replace(/\/$/, '')

export async function getBackendHealth(signal) {
  const response = await fetch(`${API_BASE_URL}/api/health`, { signal })

  if (!response.ok) {
    throw new Error(`Backend health check failed with status ${response.status}`)
  }

  return response.json()
}

export async function authenticatedRequest(path, options = {}) {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession()
  if (sessionError) {
    throw sessionError
  }
  if (!session?.access_token) {
    throw new Error('Sign in before accessing school records.')
  }

  const headers = new Headers(options.headers)
  headers.set('Authorization', `Bearer ${session.access_token}`)

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers })
  const responseBody = await response.text()
  let result = null
  try {
    result = responseBody ? JSON.parse(responseBody) : null
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    if (response.ok) throw new Error('The server returned an invalid response.')
  }

  if (!response.ok) {
    throw new Error(
      result?.error || result?.message || `Request failed with status ${response.status}`,
    )
  }

  return result
}

export function getSchools(signal) {
  return authenticatedRequest('/api/schools', { signal })
}

export function createSchool(school) {
  return authenticatedRequest('/api/schools', {
    method: 'POST',
    body: JSON.stringify(school),
  })
}
