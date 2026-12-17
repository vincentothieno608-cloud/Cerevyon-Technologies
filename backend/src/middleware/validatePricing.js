module.exports = (req, res, next) => {
  const { rate } = req.body
  if (rate === undefined || rate === null || Number(rate) <= 0)
    return res.status(400).json({ success: false, message: 'Rate must be above 0.' })
  if (req.body.minimum !== undefined)
    return res
      .status(400)
      .json({ success: false, message: 'Minimum is fixed at KES 10,000 and cannot be changed.' })
  next()
}
