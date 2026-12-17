const M = require('../models/constraint.model')
exports.list = async (req, res) => {
  const { data, error } = await M.list(req.school_id, req.supabase)
  if (error) return res.status(400).json({ error: error.message })
  res.json(data)
}
exports.upsert = async (req, res) => {
  const { data, error } = await M.upsert({ ...req.body, school_id: req.school_id }, req.supabase)
  if (error) return res.status(400).json({ error: error.message })
  res.json(data)
}
