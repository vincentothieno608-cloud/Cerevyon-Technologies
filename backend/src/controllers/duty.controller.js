const M = require('../models/duty.model')
const { checkDutyClash } = require('../services/duty.clash.service')
exports.list = async (req, res) => {
  const { data, error } = await M.list(req.school_id, req.query.category, req.supabase)
  if (error) return res.status(400).json({ error: error.message })
  res.json(data)
}
exports.create = async (req, res) => {
  const { data: entries, error: entriesError } = await req.supabase
    .from('timetable_entries')
    .select('*')
    .eq('school_id', req.school_id)
  if (entriesError) return res.status(400).json({ error: entriesError.message })
  const clash = checkDutyClash(req.body, entries || [], [])
  const { data, error } = await M.create({ ...req.body, school_id: req.school_id }, req.supabase)
  if (error) return res.status(400).json({ error: error.message })
  res.status(201).json({ ...data, clash })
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
