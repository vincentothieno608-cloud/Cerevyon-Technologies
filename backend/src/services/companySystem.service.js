const m = require('../models/company/system.model')
const team = require('../models/company/team.model')
exports.flags = () => m.flags()
exports.toggle = async ({ staffName, key, on }) => {
  const d = await m.setFlag(key, on)
  await team.auditAdd({
    staff_name: staffName,
    action: `Flag "${key}" turned ${on ? 'ON' : 'OFF'}`,
  })
  return d
}
