import { supabase } from "./services/supabaseClient";

export async function getBackendHealth(signal) {
  const response = await fetch('/api/health', { signal })

  if (!response.ok) {
    throw new Error(`Backend health check failed with status ${response.status}`)
  }

  return response.json()
}

async function authenticatedRequest(path, options = {}) {
  const { data: { session }, error: sessionError } = await supabase.auth.getSession()
  if (sessionError) {
    throw sessionError
  }
  if (!session?.access_token) {
    throw new Error('Sign in before accessing school records.')
  }

  const headers = new Headers(options.headers)
  headers.set('Authorization', `Bearer ${session.access_token}`)

  if (options.body) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(path, { ...options, headers })
  let result
  try {
    result = await response.json()
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    if (response.ok) throw new Error('The server returned an invalid response.')
    result = {}
  }

  if (!response.ok) {
    throw new Error(result.error || `Request failed with status ${response.status}`)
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

