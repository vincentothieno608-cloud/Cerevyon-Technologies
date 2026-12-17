const MINIMUM = 10000 // HARD-CODED. Never editable, never from frontend, never from DB.
function calculateTotal(students, rate) {
  const s = parseInt(students || 0, 10)
  return Math.max(MINIMUM, s * rate)
}
module.exports = { MINIMUM, calculateTotal }
