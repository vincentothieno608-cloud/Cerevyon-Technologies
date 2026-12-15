const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/authMiddleware');
const requireUser = require('../middleware/require-user');
const requireCompanyRole = require('../middleware/requireCompanyRole');
const controller = require('../controllers/companyBranding.controller');

router.use(authenticate);
router.use(requireUser);
router.get('/logo', requireCompanyRole(['Super Admin', 'Support', 'Technical', 'Finance']), controller.getLogo);
router.put('/logo', requireCompanyRole(['Super Admin']), controller.uploadLogo);

module.exports = router;
