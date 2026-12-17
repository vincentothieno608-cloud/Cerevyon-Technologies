// RULE: School is set ONCE at registration by Major Admin (Administration).
// It belongs to the ACCOUNT, not to the teacher.
// Every user in that school sees the SAME default school. Teachers do NOT select school.
// Only Major Admin can change it - via setSchoolForAdmin() in Administration.
// Icons: none needed - context only
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../AuthContext'
import { supabase } from '../../../services/supabaseClient'

const SchoolContext = createContext(null)

// Storage: school is tied to the logged-in account, not to a dropdown choice
const SCHOOL_KEY = 'cerevyon-current-school-v1'

// Fallback if no school has been registered yet (dev / first run)
const FALLBACK_SCHOOL = {
  id: null,
  name: '',
  code: '',
  county: '',
  subCounty: '',
  motto: '',
  principal: '',
  contact: '',
  badge: '', // URL to school badge / logo
  isRegistered: false,
}

const loadStoredSchool = () => {
  try {
    const raw = localStorage.getItem(SCHOOL_KEY)
    if (!raw) return FALLBACK_SCHOOL
    // Parse the stored school so the persisted account school survives reloads.
    return { ...FALLBACK_SCHOOL, ...JSON.parse(raw), isRegistered: true }
  } catch {
    // Corrupt or unreadable entry - drop it and fall back.
    try {
      localStorage.removeItem(SCHOOL_KEY)
    } catch {}
    return FALLBACK_SCHOOL
  }
}

export function SchoolProvider({ children, initialSchool }) {
  const { user, loading: authLoading } = useAuth()
  // initialSchool: passed from App.jsx after login / registration.
  // If provided, it WINS over localStorage - because login knows the account's school.
  const [currentSchool, setCurrentSchoolState] = useState(() => {
    if (initialSchool) return { ...FALLBACK_SCHOOL, ...initialSchool, isRegistered: true }
    return loadStoredSchool()
  })
  const [schoolError, setSchoolError] = useState('')

  useEffect(() => {
    let active = true
    if (authLoading)
      return () => {
        active = false
      }
    if (!user?.id) {
      setCurrentSchoolState(FALLBACK_SCHOOL)
      setSchoolError('')
      return () => {
        active = false
      }
    }

    async function loadSchool() {
      const schoolFields = 'id, name, code, county, motto, badge_url'
      const { data: ownedSchool, error: ownerError } = await supabase
        .from('schools')
        .select(schoolFields)
        .eq('owner_id', user.id)
        .maybeSingle()
      if (ownerError) throw ownerError

      let school = ownedSchool
      if (!school) {
        const { data: memberships, error: membershipError } = await supabase
          .from('school_memberships')
          .select(`school_id, schools(${schoolFields})`)
          .eq('user_id', user.id)
          .eq('status', 'approved')
          .order('created_at', { ascending: true })
          .limit(2)
        if (membershipError) throw membershipError
        const linkedSchools = (memberships || [])
          .map((membership) => membership.schools)
          .filter(Boolean)
        school = linkedSchools.length === 1 ? linkedSchools[0] : null
      }

      if (!active) return
      setSchoolError('')
      setCurrentSchoolState(
        school ? { ...FALLBACK_SCHOOL, ...school, isRegistered: true } : FALLBACK_SCHOOL,
      )
    }

    loadSchool().catch((loadError) => {
      if (!active) return
      console.error('Unable to load the account school.', loadError)
      setSchoolError(
        'Unable to load your approved school. Please retry after your school link is approved.',
      )
      setCurrentSchoolState(FALLBACK_SCHOOL)
    })

    return () => {
      active = false
    }
  }, [authLoading, user?.id])

  // Persist - so teacher leaves, new teacher logs into SAME account, SAME school shows
  useEffect(() => {
    try {
      localStorage.setItem(SCHOOL_KEY, JSON.stringify(currentSchool))
    } catch {}
  }, [currentSchool])

  /**
   * FOR MAJOR ADMIN ONLY - called from Administration, NOT from Analytics.
   * Analytics pages NEVER call this.
   * @param {object} school - full school object from registration
   * @param {string} callerRole - must be 'major_admin' / 'super_admin', otherwise rejected
   */
  const setSchoolForAdmin = (school, callerRole) => {
    const allowed = ['major_admin', 'super_admin', 'cerevyon_admin']
    if (!allowed.includes(callerRole)) {
      console.warn('[CEREVYON] Only Major Admin can change school. Teachers cannot select school.')
      return false
    }
    setCurrentSchoolState({ ...FALLBACK_SCHOOL, ...school, isRegistered: true })
    return true
  }

  /**
   * FOR LOGIN / REGISTRATION - called once when user logs in.
   * School comes from the account (Supabase: schools table / auth metadata),
   * not from a dropdown the teacher picks.
   */
  const setSchoolFromAccount = (school) => {
    if (!school) return
    setCurrentSchoolState({ ...FALLBACK_SCHOOL, ...school, isRegistered: true })
  }

  // Teachers use this - READ ONLY. No dropdown, no selection.
  const value = useMemo(
    () => ({
      currentSchool,
      schoolError,
      // Aliases used by pages:
      school: currentSchool,
      schoolId: currentSchool.id,
      schoolName: currentSchool.name,
      schoolCode: currentSchool.code,
      // Admin-only + login-only setters - Analytics must NOT call setSchoolForAdmin
      setSchoolForAdmin,
      setSchoolFromAccount,
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }),
    [currentSchool],
  )

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>
}

export function useSchool() {
  const ctx = useContext(SchoolContext)
  if (!ctx) {
    throw new Error(
      'useSchool must be used inside <SchoolProvider>. Wrap Analytics pages in App.jsx.',
    )
  }
  return ctx
}

export default SchoolContext
