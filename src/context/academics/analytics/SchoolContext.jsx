// RULE: An account may belong to MORE THAN ONE school — a parent can have
// children at several schools, and staff can be registered at more than one.
// Every school's data stays isolated (database RLS enforces this per row).
// When an account can reach multiple schools, the user picks the school they
// want to work in — by name or by SCHOOL CODE — and that choice scopes all
// school-dependent features. Single-school accounts are selected automatically.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../AuthContext'
import { supabase } from '../../../services/supabaseClient'
import SchoolPicker from '../../../components/SchoolPicker'

const SchoolContext = createContext(null)

// Storage: the working school is tied to the logged-in account.
const SCHOOL_KEY = 'cerevyon-current-school-v1'

// Fallback if no school has been selected yet (dev / first run / not linked)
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

const SCHOOL_FIELDS = 'id, name, code, county, motto, badge_url'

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
  const [schools, setSchools] = useState([])
  const [schoolsLoaded, setSchoolsLoaded] = useState(false)
  const [currentSchool, setCurrentSchoolState] = useState(() => {
    if (initialSchool) return { ...FALLBACK_SCHOOL, ...initialSchool, isRegistered: true }
    return loadStoredSchool()
  })
  const [schoolError, setSchoolError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // Load every school this account may access. Row Level Security scopes each
  // query to the signed-in user automatically: owned schools, approved
  // memberships (teacher/parent/admin) and parent-to-school links.
  useEffect(() => {
    let active = true
    if (authLoading)
      return () => {
        active = false
      }
    if (!user?.id) {
      setSchools([])
      setSchoolsLoaded(false)
      return () => {
        active = false
      }
    }
    async function loadSchools() {
      try {
        const [ownedRes, memberRes, parentRes] = await Promise.all([
          supabase.from('schools').select(SCHOOL_FIELDS).eq('owner_id', user.id),
          supabase
            .from('school_memberships')
            .select(`school_id, schools(${SCHOOL_FIELDS})`)
            .eq('user_id', user.id)
            .eq('status', 'approved'),
          supabase
            .from('parent_user_accounts')
            .select(`school_id, schools(${SCHOOL_FIELDS})`)
            .eq('user_id', user.id),
        ])
        if (!active) return
        const firstError = ownedRes.error || memberRes.error || parentRes.error
        if (firstError) throw firstError

        const merged = new Map()
        ;(ownedRes.data || []).forEach((s) => merged.set(s.id, s))
        ;(memberRes.data || []).forEach((m) => {
          if (m.schools) merged.set(m.schools.id, m.schools)
        })
        ;(parentRes.data || []).forEach((p) => {
          if (p.schools) merged.set(p.schools.id, p.schools)
        })
        const list = Array.from(merged.values())
        setSchools(list)
        setSchoolsLoaded(true)

        // Selection rules:
        //  1. keep the current/persisted school if it is still accessible;
        //  2. otherwise honour initialSchool (login knows the account school);
        //  3. otherwise auto-select when there is exactly ONE school;
        //  4. otherwise require an explicit choice (picker, by name or code).
        setCurrentSchoolState((prev) => {
          if (prev?.id && list.some((s) => s.id === prev.id)) return prev
          if (initialSchool && list.some((s) => s.id === initialSchool.id)) {
            return { ...FALLBACK_SCHOOL, ...initialSchool, isRegistered: true }
          }
          if (list.length === 1) {
            return { ...FALLBACK_SCHOOL, ...list[0], isRegistered: true }
          }
          return FALLBACK_SCHOOL
        })
      } catch (loadError) {
        if (!active) return
        console.error('Unable to load the account schools.', loadError)
        setSchoolError(
          'Unable to load your approved school(s). Please retry after your school link is approved.',
        )
      }
    }
    loadSchools()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id, reloadKey])

  // True when the account reaches >1 school and no working school is chosen.
  const needsSchoolSelection = !!(
    user?.id &&
    schoolsLoaded &&
    schools.length > 1 &&
    !currentSchool.id
  )

  // Persist the working school (only a real selection) so it survives reloads.
  useEffect(() => {
    try {
      if (currentSchool?.id) {
        localStorage.setItem(SCHOOL_KEY, JSON.stringify(currentSchool))
      }
    } catch {}
  }, [currentSchool])

  /**
   * Select the working school by school id OR school code (case-insensitive).
   * Used by the multi-school picker. Returns true when a school matched.
   */
  const selectSchool = (value) => {
    const needle = String(value || '').trim().toLowerCase()
    if (!needle) return false
    const school = schools.find(
      (s) => s.id === value || String(s.code || '').toLowerCase() === needle,
    )
    if (!school) return false
    setCurrentSchoolState({ ...FALLBACK_SCHOOL, ...school, isRegistered: true })
    return true
  }

  /** Re-run the school discovery (e.g. after a new link was approved). */
  const refreshSchools = () => setReloadKey((key) => key + 1)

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

  const value = useMemo(
    () => ({
      currentSchool,
      schools,
      needsSchoolSelection,
      selectSchool,
      refreshSchools,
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
    [currentSchool, schools, needsSchoolSelection],
  )

  return (
    <SchoolContext.Provider value={value}>
      {children}
      {needsSchoolSelection ? (
        <SchoolPicker schools={schools} onSelect={selectSchool} />
      ) : null}
    </SchoolContext.Provider>
  )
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