const express = require('express'); const router = express.Router();
const schoolAuth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const c = require('../controllers/staffAuth.controller');
router.use(schoolAuth);
router.post('/', requireRole(['school_admin']), c.createStaffLogin);
module.exports = router;