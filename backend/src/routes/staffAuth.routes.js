const express = require('express'); const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const requireUser = require('../middleware/require-user');
const requireRole = require('../middleware/requireRole');
const c = require('../controllers/staffAuth.controller');
router.use(authMiddleware); router.use(requireUser);
router.post('/', requireRole(['Major Admin', 'Principal']), c.createStaffLogin);
module.exports = router;