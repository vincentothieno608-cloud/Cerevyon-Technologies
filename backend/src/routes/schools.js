const { Router } = require('express')
const { requireUser } = require('../middleware/require-user')

const router = Router()
const schoolColumns = 'id, name, email, phone, address, created_at'

router.use(requireUser)

router.get('/', async (request, response) => {
  const { data, error } = await request.supabase
    .from('schools')
    .select(schoolColumns)
    .eq('owner_id', request.user.id)
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) {
    throw error
  }

  response.json({ schools: data })
})

router.post('/', async (request, response) => {
  const school = request.body

  if (!school || typeof school !== 'object' || Array.isArray(school)) {
    return response.status(400).json({ error: 'A school object is required.' })
  }

  const name = typeof school.name === 'string' ? school.name.trim() : ''

  if (!name) {
    return response.status(400).json({ error: 'School name is required.' })
  }

  const optionalFields = ['email', 'phone', 'address']
  for (const field of optionalFields) {
    if (school[field] != null && typeof school[field] !== 'string') {
      return response.status(400).json({ error: `${field} must be a string.` })
    }
  }

  const { data, error } = await request.supabase
    .from('schools')
    .insert({
      owner_id: request.user.id,
      name,
      email: school.email?.trim() || null,
      phone: school.phone?.trim() || null,
      address: school.address?.trim() || null,
    })
    .select(schoolColumns)
    .single()

  if (error) {
    throw error
  }

  response.status(201).json({ school: data })
})

module.exports = router
