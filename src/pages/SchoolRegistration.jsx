import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSchool } from '../context/academics/analytics/SchoolContext'
import {
  consumePendingSchoolCode,
  findSchoolByCode,
  findSchoolsByPhone,
  findStudentForParent,
  getMySchoolRegistration,
  requestParentLink,
  requestTeacherMembership,
} from '../services/registrationService'
import './Auth.css'

export default function SchoolRegistration() {
  const { user } = useAuth()
  const { refreshSchools } = useSchool()
  const location = useLocation()
  // School code captured at signup (if any). Consumed exactly once so a page
  // reload or re-render doesn't re-trigger the lookup.
  const pendingCodeRef = useRef(null)
  if (pendingCodeRef.current === null) {
    pendingCodeRef.current =
      (location.state && location.state.schoolCode) || consumePendingSchoolCode() || ''
  }
  const [schools, setSchools] = useState([])
  const [requests, setRequests] = useState([])
  const [selectedSchoolId, setSelectedSchoolId] = useState('')
  const [schoolCode, setSchoolCode] = useState('')
  const [admissionNumber, setAdmissionNumber] = useState('')
  const [studentName, setStudentName] = useState('')
  const [matchedStudent, setMatchedStudent] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    const pendingCode = pendingCodeRef.current
    async function load() {
      try {
        const [registered, discovered, codeSchool] = await Promise.all([
          getMySchoolRegistration(),
          user.phone ? findSchoolsByPhone(user.phone) : Promise.resolve([]),
          pendingCode ? findSchoolByCode(pendingCode).catch(() => null) : Promise.resolve(null),
        ])
        if (!active) return
        setRequests(registered)
        const mergedSchools = codeSchool
          ? [...discovered.filter((item) => item.id !== codeSchool.id), codeSchool]
          : discovered
        setSchools(mergedSchools)
        if (codeSchool) {
          setSelectedSchoolId(codeSchool.id)
          setSchoolCode(codeSchool.code || pendingCode)
          setNotice(`School found from your sign-up code: ${codeSchool.name}`)
        } else if (discovered.length === 1) {
          setSelectedSchoolId(discovered[0].id)
          setSchoolCode(discovered[0].code || '')
        }
        if (pendingCode && !codeSchool) {
          setNotice(
            'The school code from sign-up did not match an active school. Please re-enter it above.',
          )
        }
      } catch (loadError) {
        if (active) setError(loadError.message || 'Unable to load your school registration.')
      }
    }
    load()
    return () => {
      active = false
    }
  }, [user.phone])

  async function lookupCode(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)
    try {
      const school = await findSchoolByCode(schoolCode)
      if (!school) {
        setError('No active school matched that School Code.')
        return
      }
      setSchools((current) => [...current.filter((item) => item.id !== school.id), school])
      setSelectedSchoolId(school.id)
      setSchoolCode(school.code)
      setMatchedStudent(null)
      setNotice(`School found: ${school.name}`)
    } catch (lookupError) {
      setError(lookupError.message || 'School lookup failed.')
    } finally {
      setLoading(false)
    }
  }

  async function submitTeacherRequest(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const status = await requestTeacherMembership(selectedSchoolId)
      setRequests((current) => [
        ...current.filter((request) => request.school_id !== selectedSchoolId),
        {
          kind: 'teacher',
          school_id: selectedSchoolId,
          school_name: schools.find((school) => school.id === selectedSchoolId)?.name,
          status,
        },
      ])
      setNotice(
        status === 'approved'
          ? 'You are already connected to this school.'
          : 'Your request was sent to the School Admin for approval.',
      )
      refreshSchools()
    } catch (requestError) {
      setError(requestError.message || 'Unable to submit your school request.')
    } finally {
      setLoading(false)
    }
  }

  async function searchStudent(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setMatchedStudent(null)
    setLoading(true)
    try {
      const student = await findStudentForParent({
        schoolCode,
        admissionNumber,
        fullName: studentName,
      })
      if (!student) {
        setError(
          'No student matched those details. Check the School Code, full name and admission number.',
        )
        return
      }
      setMatchedStudent(student)
    } catch (searchError) {
      setError(searchError.message || 'Student lookup failed.')
    } finally {
      setLoading(false)
    }
  }

  async function submitParentRequest() {
    setError('')
    setLoading(true)
    try {
      const status = await requestParentLink({ schoolCode, admissionNumber, studentName })
      setRequests((current) => [
        ...current.filter(
          (request) =>
            !(
              request.kind === 'parent' &&
              request.school_name === matchedStudent.school_name &&
              request.student_name === matchedStudent.full_name
            ),
        ),
        {
          kind: 'parent',
          school_name: matchedStudent.school_name,
          student_name: matchedStudent.full_name,
          status,
        },
      ])
      setMatchedStudent(null)
      setNotice(
        status === 'approved'
          ? 'Linked automatically - your Family Learning Portal now shows this student. Sign in any time to view their published results.'
          : 'Your link request was sent to the school for relationship verification.',
      )
      refreshSchools()
    } catch (requestError) {
      setError(requestError.message || 'Unable to submit your student link request.')
    } finally {
      setLoading(false)
    }
  }

  const activeRequests = requests.filter((request) => request.status !== 'rejected')
  const selectedSchool = schools.find((school) => school.id === selectedSchoolId)

  return (
    <div className="auth-page">
      <main className="auth-card" style={{ maxWidth: 560 }}>
        <h1>Connect to your school</h1>
        <p className="sub">
          We use your registered phone number to find a school. You can also enter its CEREVYON
          School Code.
        </p>
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}
        {notice && (
          <div className="auth-success" role="status">
            {notice}
          </div>
        )}

        {user.role === 'teacher' && activeRequests.length > 0 ? (
          <section aria-label="School request status">
            {activeRequests.map((request) => (
              <div
                className="auth-success"
                key={`${request.kind}-${request.school_id || request.school_name}`}
              >
                {request.kind === 'teacher' ? 'Teacher membership' : 'Parent link'} for{' '}
                <strong>{request.student_name || request.school_name}</strong> at{' '}
                {request.school_name}: <strong>{request.status}</strong>
                {request.status === 'approved' && (
                  <>
                    {' '}
                    —{' '}
                    <Link className="auth-link" to="/dashboard">
                      Continue to dashboard
                    </Link>
                  </>
                )}
              </div>
            ))}
            <p className="auth-footer">
              <Link className="auth-link" to="/dashboard">
                Go to dashboard
              </Link>
            </p>
          </section>
        ) : user.role === 'teacher' ? (
          <div>
            {schools.length > 0 && (
              <div className="auth-field">
                <label htmlFor="school-select">School found using your phone number</label>
                <select
                  id="school-select"
                  value={selectedSchoolId}
                  onChange={(event) => {
                    const school = schools.find((item) => item.id === event.target.value)
                    setSelectedSchoolId(event.target.value)
                    setSchoolCode(school?.code || '')
                  }}
                  required
                >
                  <option value="">Select a school</option>
                  {schools.map((school) => (
                    <option key={school.id} value={school.id}>
                      {school.name}
                      {school.county ? ` — ${school.county}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <form onSubmit={lookupCode}>
              <div className="auth-field">
                <label htmlFor="school-code">Enter School Code</label>
                <input
                  id="school-code"
                  value={schoolCode}
                  onChange={(event) => setSchoolCode(event.target.value)}
                  autoComplete="off"
                />
              </div>
              <button className="auth-btn" type="submit" disabled={loading || !schoolCode.trim()}>
                {loading ? 'Searching...' : 'Find school by code'}
              </button>
            </form>
            {selectedSchool && <p className="auth-success">Selected: {selectedSchool.name}</p>}
            <form onSubmit={submitTeacherRequest}>
              <button
                className="auth-btn"
                type="submit"
                disabled={loading || !selectedSchoolId}
                style={{ marginTop: 12 }}
              >
                {loading ? 'Sending request...' : 'Request to join school'}
              </button>
            </form>
          </div>
        ) : user.role === 'parent' ? (
          <>
            {activeRequests.map((request) => (
              <div
                className="auth-success"
                key={`${request.kind}-${request.student_name}-${request.school_name}`}
              >
                Link for <strong>{request.student_name || request.school_name}</strong> at{' '}
                {request.school_name}: <strong>{request.status}</strong>
              </div>
            ))}
            <form onSubmit={lookupCode}>
              {schools.length > 0 && (
                <div className="auth-field">
                  <label htmlFor="parent-school-select">School found using your phone number</label>
                  <select
                    id="parent-school-select"
                    value={selectedSchoolId}
                    onChange={(event) => {
                      const school = schools.find((item) => item.id === event.target.value)
                      setSelectedSchoolId(event.target.value)
                      setSchoolCode(school?.code || '')
                      setMatchedStudent(null)
                    }}
                  >
                    <option value="">Select a school</option>
                    {schools.map((school) => (
                      <option key={school.id} value={school.id}>
                        {school.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="auth-field">
                <label htmlFor="parent-school-code">School Code</label>
                <input
                  id="parent-school-code"
                  value={schoolCode}
                  onChange={(event) => {
                    setSchoolCode(event.target.value)
                    setMatchedStudent(null)
                  }}
                  required
                />
              </div>
              <button className="auth-btn" type="submit" disabled={loading || !schoolCode.trim()}>
                {loading ? 'Searching...' : 'Find school'}
              </button>
            </form>
            {selectedSchool && <p className="auth-success">School found: {selectedSchool.name}</p>}
            <form onSubmit={searchStudent} style={{ marginTop: 16 }}>
              <div className="auth-field">
                <label htmlFor="student-name">Student&apos;s full name</label>
                <input
                  id="student-name"
                  value={studentName}
                  onChange={(event) => {
                    setStudentName(event.target.value)
                    setMatchedStudent(null)
                  }}
                  required
                />
              </div>
              <div className="auth-field">
                <label htmlFor="admission-number">Admission number</label>
                <input
                  id="admission-number"
                  value={admissionNumber}
                  onChange={(event) => {
                    setAdmissionNumber(event.target.value)
                    setMatchedStudent(null)
                  }}
                  required
                />
              </div>
              <button className="auth-btn" type="submit" disabled={loading || !schoolCode.trim()}>
                {loading ? 'Searching...' : 'Verify student details'}
              </button>
            </form>
            {matchedStudent && (
              <div className="auth-success" role="status">
                <p>
                  Possible match: <strong>{matchedStudent.full_name}</strong> at{' '}
                  <strong>{matchedStudent.school_name}</strong>.
                </p>
                <p>This confirmation does not grant access to academic or private records.</p>
                <button
                  className="auth-btn"
                  type="button"
                  onClick={submitParentRequest}
                  disabled={loading}
                  style={{ marginTop: 12 }}
                >
                  {loading ? 'Sending request...' : 'Request parent link'}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="auth-error">
            This school connection flow is for teacher and parent accounts.
          </div>
        )}
      </main>
    </div>
  )
}
