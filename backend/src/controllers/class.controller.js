const M = require('../models/class.model')
const { isValidGrade } = require('../utils/cbeRules')
exports.list = async (req, res) => {
  const { data, error } = await M.list(req.school_id, req.supabase)
  if (error) return res.status(400).json({ error: error.message })
  res.json(data)
}
exports.create = async (req, res) => {
  if (!isValidGrade(req.body.grade)) return res.status(400).json({ error: 'CBE ONLY Grade 10-12' })
  const { data, error } = await M.create({ ...req.body, school_id: req.school_id }, req.supabase)
  if (error) return res.status(400).json({ error: error.message })
  res.status(201).json(data)
}
exports.update = async (req, res) => {
  const { data, error } = await M.update(
    req.params.id,
    req.school_id,
    { ...req.body, school_id: req.school_id },
    req.supabase,
  )
  if (error) return res.status(400).json({ error: error.message })
  res.json(data)
}
exports.remove = async (req, res) => {
  const { error } = await M.remove(req.params.id, req.school_id, req.supabase)
  if (error) return res.status(400).json({ error: error.message })
  res.json({ ok: true })
}
