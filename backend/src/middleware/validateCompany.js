const { isValidMpesaCode } = require('../utils/mpesa')
exports.validateSchool = (req, res, next) => {
  const {
    name,
    registrationNumber,
    schoolType,
    county,
    location,
    email,
    phone,
    admin,
    adminEmail,
  } = req.body
  if (
    !name ||
    !registrationNumber ||
    !schoolType ||
    !county ||
    !location ||
    !email ||
    !phone ||
    !admin ||
    !adminEmail
  )
    return res
      .status(400)
      .json({
        success: false,
        message:
          'School name, registration number, school type, county, location, school phone and email, School Admin name and email are required.',
      })
  if (!['Primary', 'Secondary', 'Junior School', 'Senior School', 'Other'].includes(schoolType))
    return res.status(400).json({ success: false, message: 'Choose a valid school type.' })
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(adminEmail))
    return res
      .status(400)
      .json({ success: false, message: 'Enter valid school and School Admin email addresses.' })
  if (String(phone).replace(/[^0-9]/g, '').length < 9)
    return res.status(400).json({ success: false, message: 'Enter a valid school phone number.' })
  if (!['Standard', 'Premium'].includes(req.body.plan))
    return res.status(400).json({ success: false, message: 'Plan must be Standard or Premium.' })
  next()
}
exports.validateMpesa = (req, res, next) => {
  const { amount, code } = req.body
  if (!amount || amount <= 0)
    return res.status(400).json({ success: false, message: 'Enter an amount.' })
  if (!isValidMpesaCode(code))
    return res
      .status(400)
      .json({ success: false, message: 'Code must be exactly 10 uppercase letters or digits.' })
  next()
}
exports.validateStk = (req, res, next) => {
  const { amount, phone } = req.body
  const normalized = String(phone || '')
    .replace(/[^0-9]/g, '')
    .replace(/^0/, '254')
  if (!Number.isInteger(Number(amount)) || Number(amount) <= 0)
    return res
      .status(400)
      .json({ success: false, message: 'Enter a positive whole-number amount.' })
  if (!/^2547\d{8}$/.test(normalized))
    return res.status(400).json({ success: false, message: 'Enter a valid Kenyan mobile number.' })
  req.body.phone = normalized
  next()
}
exports.validateInvite = (req, res, next) => {
  const { name, email, role } = req.body
  if (!name || !email)
    return res.status(400).json({ success: false, message: 'Name and work email are required.' })
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    return res.status(400).json({ success: false, message: 'Enter a valid email.' })
  if (!['Support', 'Technical', 'Finance', 'Super Admin'].includes(role))
    return res.status(400).json({ success: false, message: 'Invalid role.' })
  next()
}
