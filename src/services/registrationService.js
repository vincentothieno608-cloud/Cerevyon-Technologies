import { supabase } from './supabaseClient'

// School code entered at signup, kept until the Connect-to-your-school page
// consumes it (survives the email-confirmation round trip).
export const PENDING_SCHOOL_CODE_KEY = 'cerevyon-pending-school-code'

export function stashPendingSchoolCode(code) {
  const trimmed = String(code || '').trim()
  if (!trimmed) return
  try {
    window.localStorage.setItem(PENDING_SCHOOL_CODE_KEY, trimmed)
  } catch {
    // storage unavailable - the navigate state will carry it instead
  }
}

export function consumePendingSchoolCode() {
  try {
    const value = window.localStorage.getItem(PENDING_SCHOOL_CODE_KEY)
    if (value) window.localStorage.removeItem(PENDING_SCHOOL_CODE_KEY)
    return (value || '').trim()
  } catch {
    return ''
  }
}

async function callRpc(name, args) {
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw new Error(error.message || 'The registration request could not be completed.')
  return data
}

export async function findSchoolsByPhone(phone) {
  return (await callRpc('find_schools_by_phone', { p_phone: phone })) || []
}

export async function findSchoolByCode(code) {
  const schools = await callRpc('find_school_by_code', { p_code: code.trim() })
  return schools?.[0] || null
}

export function requestTeacherMembership(schoolId) {
  return callRpc('submit_school_join_request', { p_school_id: schoolId })
}

export async function findStudentForParent({ schoolCode, admissionNumber, fullName }) {
  const students = await callRpc('search_student_for_parent', {
    p_school_code: schoolCode.trim(),
    p_admission_number: admissionNumber.trim(),
    p_full_name: fullName.trim(),
  })
  return students?.[0] || null
}

export function requestParentLink({ schoolCode, admissionNumber, studentName }) {
  return callRpc('submit_parent_link_request', {
    p_school_code: schoolCode.trim(),
    p_admission_number: admissionNumber.trim(),
    p_student_name: studentName.trim(),
  })
}

export function getMySchoolRegistration() {
  return callRpc('get_my_school_registration')
}

export function getSchoolApprovalRequests() {
  return callRpc('get_school_approval_requests')
}

export function reviewSchoolRequest(requestId, requestType, approve) {
  return callRpc('review_school_request', {
    p_request_id: requestId,
    p_request_type: requestType,
    p_approve: approve,
  })
}
