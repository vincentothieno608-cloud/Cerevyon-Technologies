const m = require('../models/company/support.model')
exports.list = () => m.list()
exports.update = (id, p) => m.update(id, p)
