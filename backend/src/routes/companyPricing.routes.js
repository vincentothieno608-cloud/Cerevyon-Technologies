const e=require('express');const r=e.Router();const auth=require('../middleware/authMiddleware');const user=require('../middleware/require-user');const role=require('../middleware/requireCompanyRole');const validate=require('../middleware/validatePricing');const c=require('../controllers/companyPricing.controller');
r.use(auth);r.use(user);
r.get('/',role(['Support','Technical','Finance','Super Admin']),c.get);
r.get('/history',role(['Support','Technical','Finance','Super Admin']),c.history);
r.post('/calculate',role(['Support','Technical','Finance','Super Admin']),c.calculate);
r.put('/',role(['Super Admin']),validate,c.update);
module.exports=r;