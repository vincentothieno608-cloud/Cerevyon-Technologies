const express = require('express'); const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const requireUser = require('../middleware/require-user');
const requireRole = require('../middleware/requireRole');
const { validateAnnouncement } = require('../middleware/validateAdministration');
const c = require('../controllers/communication.controller');
router.use(authMiddleware); router.use(requireUser);
router.post('/announcements', requireRole(['Major Admin', 'Principal', 'Deputy']), validateAnnouncement, c.create);
router.get('/announcements', requireRole(['Major Admin', 'Principal', 'Deputy']), c.list);
router.post('/announcements/:id/opened', requireRole(['Major Admin', 'Principal', 'Deputy']), c.markOpened);
module.exports = router;s