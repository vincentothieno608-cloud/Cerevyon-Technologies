function validateStudent(req, res, next) {
  const { full_name, grade, stream, pathway, parent_name, parent_phone } = req.body
  if (!full_name || !grade || !stream || !pathway)
    return res
      .status(400)
      .json({ success: false, message: 'Full name, grade, stream, pathway required' })
  if (!parent_name || String(parent_phone || '').replace(/[^0-9]/g, '').length < 9)
    return res
      .status(400)
      .json({ success: false, message: 'Parent phone must be at least 9 digits' })
  next()
}
function validateStaff(req, res, next) {
  const { full_name, role, phone, subject_ids } = req.body
  if (!full_name || !role || !phone)
    return res.status(400).json({ success: false, message: 'Full name, role, phone required' })
  if (role === 'Teacher' && (!subject_ids || !subject_ids.length))
    return res
      .status(400)
      .json({ success: false, message: 'A teacher must have at least one subject' })
  next()
}
function validateAnnouncement(req, res, next) {
  const { title, message, category, audience } = req.body
  if (!title || !message || !category || !audience)
    return res
      .status(400)
      .json({ success: false, message: 'Title, message, category, audience required' })
  next()
}

module.exports = { validateStudent, validateStaff, validateAnnouncement }
