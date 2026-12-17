import React, { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getCompanyLogo, getSchools, uploadCompanyLogo } from '../../services/companyService'

const MAX_LOGO_SIZE = 3 * 1024 * 1024
const PAGE_TITLES = [
  ['/company', 'Overview'],
  ['/company/schools', 'Schools'],
  ['/company/requests', 'School requests'],
  ['/company/billing', 'Plans & Billing'],
  ['/company/support', 'Support'],
  ['/company/system', 'System & Flags'],
  ['/company/team', 'Team & Audit'],
]

function readLogoFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : ''
      const separator = dataUrl.indexOf(',')
      if (separator < 0) {
        reject(new Error('Could not read the selected logo.'))
        return
      }
      resolve(dataUrl.slice(separator + 1))
    }
    reader.onerror = () => reject(new Error('Could not read the selected logo.'))
    reader.readAsDataURL(file)
  })
}

export default function CompanyHeader() {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const fileInput = useRef(null)
  const schoolsCache = useRef(null)
  const [logoUrl, setLogoUrl] = useState('')
  const [logoError, setLogoError] = useState('')
  const [logoBusy, setLogoBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchResults, setSearchResults] = useState([])
  const [searchError, setSearchError] = useState('')
  const [searchBusy, setSearchBusy] = useState(false)

  const pageTitle = location.pathname.startsWith('/company/schools/')
    ? 'School details'
    : PAGE_TITLES.find(([path]) =>
        path === '/company' ? location.pathname === path : location.pathname.startsWith(path),
      )?.[1] || 'Company Admin'

  useEffect(() => {
    let active = true
    getCompanyLogo()
      .then(({ logoUrl: currentLogo }) => {
        if (active) setLogoUrl(currentLogo || '')
      })
      .catch((error) => {
        if (active) setLogoError(error.message || 'Unable to load the company logo.')
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const term = query.trim().toLowerCase()
    if (!searchOpen || term.length < 2) {
      setSearchResults([])
      setSearchBusy(false)
      setSearchError('')
      return undefined
    }

    let active = true
    setSearchBusy(true)
    setSearchError('')
    const timer = window.setTimeout(async () => {
      try {
        if (!schoolsCache.current) schoolsCache.current = await getSchools()
        if (!active) return
        setSearchResults(
          schoolsCache.current
            .filter((school) =>
              [school.name, school.county, school.code]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(term),
            )
            .slice(0, 6),
        )
      } catch (error) {
        if (active) setSearchError(error.message || 'Unable to search schools.')
      } finally {
        if (active) setSearchBusy(false)
      }
    }, 250)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [query, searchOpen])

  const handleLogoChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setLogoError('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setLogoError('Choose a JPG, PNG, or WebP image.')
      return
    }
    if (file.size > MAX_LOGO_SIZE) {
      setLogoError('The company logo must be 3 MB or smaller.')
      return
    }

    setLogoBusy(true)
    try {
      const data = await readLogoFile(file)
      const result = await uploadCompanyLogo({ data, mimeType: file.type })
      setLogoUrl(result.logoUrl)
    } catch (error) {
      setLogoError(error.message || 'Unable to upload the company logo.')
    } finally {
      setLogoBusy(false)
    }
  }

  const openSchool = (school) => {
    setSearchOpen(false)
    setQuery('')
    navigate(`/company/schools/${school.id}`)
  }

  return (
    <header className="company-header">
      <div className="company-header-brand">
        {logoUrl ? (
          <img className="company-header-logo" src={logoUrl} alt="Company logo" />
        ) : (
          <span className="company-header-logo company-header-logo-fallback" aria-hidden="true">
            CT
          </span>
        )}
        <div className="company-header-title">
          <span>Cerevyon Technologies Admin</span>
          <h1>{pageTitle}</h1>
        </div>
      </div>

      <div className="company-search">
        <label htmlFor="company-school-search" className="sr-only">
          Search schools, county, or code
        </label>
        <input
          id="company-school-search"
          type="search"
          autoComplete="off"
          placeholder="Search schools, county, code"
          value={query}
          aria-expanded={searchOpen}
          aria-controls="company-school-search-results"
          onFocus={() => setSearchOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value)
            setSearchOpen(true)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setSearchOpen(false)
            if (event.key === 'Enter' && searchResults[0]) openSchool(searchResults[0])
          }}
        />
        {searchOpen && query.trim().length >= 2 && (
          <div id="company-school-search-results" className="company-search-results" role="listbox">
            {searchBusy && <p role="status">Searching schools…</p>}
            {searchError && (
              <p className="err" role="alert">
                {searchError}
              </p>
            )}
            {!searchBusy && !searchError && searchResults.length === 0 && (
              <p>No matching schools.</p>
            )}
            {searchResults.map((school) => (
              <button
                key={school.id}
                type="button"
                role="option"
                aria-selected="false"
                onClick={() => openSchool(school)}
              >
                <b>{school.name}</b>
                <span>{[school.county, school.code].filter(Boolean).join(' · ')}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="company-header-actions">
        {user?.companyRole === 'Super Admin' && (
          <>
            <input
              ref={fileInput}
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleLogoChange}
              aria-label="Choose company logo"
            />
            <button
              type="button"
              className="btn ghost"
              disabled={logoBusy}
              onClick={() => fileInput.current?.click()}
            >
              {logoBusy ? 'Uploading…' : 'Upload Logo'}
            </button>
          </>
        )}
        <button
          type="button"
          className="btn"
          onClick={() => navigate('/company/schools', { state: { openOnboard: true } })}
        >
          Onboard school
        </button>
        <span className="company-header-identity">
          <b>
            {user?.companyName || user?.fullName || user?.name || user?.email || 'Company Staff'}
          </b>
          <small>{user?.companyRole || 'Company Staff'}</small>
        </span>
      </div>
      {logoError && (
        <p className="company-header-message err" role="alert">
          {logoError}
        </p>
      )}
    </header>
  )
}
