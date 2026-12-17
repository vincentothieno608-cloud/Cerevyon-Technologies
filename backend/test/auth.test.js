import assert from 'node:assert/strict'
import test from 'node:test'

process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://example.supabase.co'
process.env.SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'test-anon-key'
process.env.SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'test-service-role-key'

const { createRequireUser } = await import('../src/middleware/require-user.js')
const { createSchoolAuth } = (await import('../src/middleware/auth.js')).default
const { createRequireCompanyRole } = (await import('../src/middleware/requireCompanyRole.js'))
  .default
const { createRequireRole, normalizeRole } = (await import('../src/middleware/requireRole.js'))
  .default
const { createRequireRecentAuth } = (await import('../src/middleware/requireRecentAuth.js')).default

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
}

function createSchoolDatabase({ ownedSchools = [], memberships = [] } = {}) {
  return {
    from(table) {
      const filters = {}
      const query = {
        select() {
          return this
        },
        eq(column, value) {
          filters[column] = value
          return this
        },
        then(resolve, reject) {
          const rows = table === 'schools' ? ownedSchools : memberships
          const data = rows.filter((row) =>
            Object.entries(filters).every(([key, value]) => row[key] === value),
          )
          return Promise.resolve({ data, error: null }).then(resolve, reject)
        },
      }
      return query
    },
  }
}

test('Supabase authentication rejects requests without a bearer token', async () => {
  let authCalled = false
  const requireUser = createRequireUser({
    authClient: {
      auth: {
        getUser: async () => {
          authCalled = true
        },
      },
    },
    createUserClient: () => ({}),
  })
  const response = createResponse()
  await requireUser({ get: () => undefined }, response, () => {})

  assert.equal(response.statusCode, 401)
  assert.equal(authCalled, false)
})

test('Supabase authentication rejects invalid access tokens', async () => {
  const requireUser = createRequireUser({
    authClient: {
      auth: { getUser: async () => ({ data: { user: null }, error: new Error('invalid') }) },
    },
    createUserClient: () => ({}),
  })
  const response = createResponse()
  await requireUser({ get: () => 'Bearer invalid-token' }, response, () => {})

  assert.equal(response.statusCode, 401)
  assert.match(response.body.error, /Supabase sign-in session/)
})

test('valid Supabase sessions attach the user and user-scoped client', async () => {
  const user = { id: 'supabase-user-id', email: 'user@example.com' }
  const userClient = { from: () => ({}) }
  let nextCalled = false
  const requireUser = createRequireUser({
    authClient: {
      auth: {
        getUser: async (token) => {
          assert.equal(token, 'access-token')
          return { data: { user }, error: null }
        },
      },
    },
    createUserClient: (token) => {
      assert.equal(token, 'access-token')
      return userClient
    },
  })
  const request = { get: () => 'Bearer access-token' }
  const response = createResponse()

  await requireUser(request, response, () => {
    nextCalled = true
  })

  assert.equal(nextCalled, true)
  assert.equal(request.user, user)
  assert.equal(request.supabase, userClient)
})

test("school authentication derives admin scope from the owner's school record", async () => {
  const user = { id: 'school-user-id' }
  let nextCalled = false
  const authenticate = createSchoolAuth({
    authClient: { auth: { getUser: async () => ({ data: { user }, error: null }) } },
    databaseClient: createSchoolDatabase({
      ownedSchools: [{ id: 'linked-school', owner_id: user.id }],
    }),
  })
  const request = {
    get: (name) => (name === 'authorization' ? 'Bearer access-token' : undefined),
    query: {},
    body: {},
  }

  await authenticate(request, createResponse(), () => {
    nextCalled = true
  })

  assert.equal(nextCalled, true)
  assert.equal(request.user.id, user.id)
  assert.equal(request.user.role, 'school_admin')
  assert.equal(request.school_id, 'linked-school')
})

test('school authentication attaches auth_time from the verified bearer token', async () => {
  const user = { id: 'school-user-id' }
  const claims = Buffer.from(JSON.stringify({ auth_time: 1_700_000_000 }))
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
  const authenticate = createSchoolAuth({
    authClient: { auth: { getUser: async () => ({ data: { user }, error: null }) } },
    databaseClient: createSchoolDatabase({
      ownedSchools: [{ id: 'school-id', owner_id: user.id }],
    }),
  })
  const request = {
    get: (name) => (name === 'authorization' ? `Bearer header.${claims}.signature` : undefined),
    query: {},
    body: {},
  }
  let nextCalled = false

  await authenticate(request, createResponse(), () => {
    nextCalled = true
  })

  assert.equal(nextCalled, true)
  assert.equal(request.authTime, 1_700_000_000)
})

test('recent authentication requires a valid auth_time no older than five minutes', () => {
  const requireRecentAuth = createRequireRecentAuth({ now: () => 1_000 })
  let nextCalled = false
  const response = createResponse()

  requireRecentAuth({ authTime: 800 }, response, () => {
    nextCalled = true
  })
  assert.equal(nextCalled, true)

  const staleResponse = createResponse()
  requireRecentAuth({ authTime: 699 }, staleResponse, () => {})
  assert.equal(staleResponse.statusCode, 401)

  const missingResponse = createResponse()
  requireRecentAuth({}, missingResponse, () => {})
  assert.equal(missingResponse.statusCode, 401)
})

test('school authentication rejects a client-selected different school', async () => {
  const authenticate = createSchoolAuth({
    authClient: {
      auth: { getUser: async () => ({ data: { user: { id: 'user-id' } }, error: null }) },
    },
    databaseClient: createSchoolDatabase({
      ownedSchools: [{ id: 'linked-school', owner_id: 'user-id' }],
    }),
  })
  const request = {
    get: (name) =>
      name === 'authorization'
        ? 'Bearer access-token'
        : name === 'x-school-id'
          ? 'other-school'
          : undefined,
    query: {},
    body: {},
  }
  const response = createResponse()
  await authenticate(request, response, () => {})

  assert.equal(response.statusCode, 403)
})

test('school authentication rejects accounts without a school using a clear forbidden response', async () => {
  const authenticate = createSchoolAuth({
    authClient: {
      auth: { getUser: async () => ({ data: { user: { id: 'user-id' } }, error: null }) },
    },
    databaseClient: createSchoolDatabase(),
  })
  const request = {
    get: (name) => (name === 'authorization' ? 'Bearer access-token' : undefined),
    query: {},
    body: {},
  }
  const response = createResponse()
  let nextCalled = false

  await authenticate(request, response, () => {
    nextCalled = true
  })

  assert.equal(response.statusCode, 403)
  assert.equal(response.body.error, 'Your account is not linked to an approved school.')
  assert.equal(nextCalled, false)
})

test('school authentication accepts approved memberships and rejects pending memberships', async () => {
  const user = { id: 'teacher-user-id' }
  const authenticate = createSchoolAuth({
    authClient: { auth: { getUser: async () => ({ data: { user }, error: null }) } },
    databaseClient: createSchoolDatabase({
      memberships: [
        { user_id: user.id, school_id: 'school-a', role: 'teacher', status: 'approved' },
        { user_id: user.id, school_id: 'school-b', role: 'parent', status: 'pending' },
      ],
    }),
  })
  const request = {
    get: (name) =>
      name === 'authorization'
        ? 'Bearer access-token'
        : name === 'x-school-id'
          ? 'school-a'
          : undefined,
    query: {},
    body: {},
  }
  let nextCalled = false

  await authenticate(request, createResponse(), () => {
    nextCalled = true
  })

  assert.equal(nextCalled, true)
  assert.equal(request.school_id, 'school-a')
  assert.equal(request.user.role, 'teacher')
})

test('role checks normalize legacy admin names and reject unknown roles', async () => {
  assert.equal(normalizeRole('Major Admin'), 'school_admin')
  assert.equal(normalizeRole('School Administrator'), 'school_admin')
  assert.equal(normalizeRole('student'), 'student')
  assert.equal(normalizeRole('unknown'), null)

  const authorize = createRequireRole({
    databaseClient: {
      from: () => ({
        select: () => ({
          eq: () => ({ maybeSingle: async () => ({ data: { role: 'student' }, error: null }) }),
        }),
      }),
    },
  })
  const response = createResponse()
  await authorize(['school_admin'])(
    { user: { id: 'user-id', user_metadata: { role: 'admin' } } },
    response,
    () => {},
  )

  assert.equal(response.statusCode, 403)
})

test('company access uses an active company-staff record and its stored role', async () => {
  const authorize = createRequireCompanyRole({
    databaseClient: {
      from: (table) => ({
        select: (columns) => {
          assert.equal(table, 'company_staff')
          assert.equal(columns, 'role, status')
          return {
            eq: (column, value) => {
              assert.equal(column, 'email')
              assert.equal(value, 'operator@example.com')
              return {
                maybeSingle: async () => ({
                  data: { role: 'Finance', status: 'Active' },
                  error: null,
                }),
              }
            },
          }
        },
      }),
    },
  })
  const request = { user: { email: 'Operator@Example.com' } }
  let nextCalled = false

  await authorize(['Finance'])(request, createResponse(), () => {
    nextCalled = true
  })

  assert.equal(nextCalled, true)
  assert.equal(request.user.company_role, 'Finance')
})

test('company access rejects non-active staff records', async () => {
  const authorize = createRequireCompanyRole({
    databaseClient: {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: { role: 'Finance', status: 'Invited' },
              error: null,
            }),
          }),
        }),
      }),
    },
  })
  const response = createResponse()
  await authorize(['Finance'])({ user: { email: 'operator@example.com' } }, response, () => {})

  assert.equal(response.statusCode, 403)
})
