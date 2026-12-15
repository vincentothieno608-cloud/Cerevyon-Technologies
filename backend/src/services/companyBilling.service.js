const m = require('../models/company/billing.model');
const team = require('../models/company/team.model');
const pricing = require('../models/company/pricing.model');
const { calculateTotal } = require('../utils/pricing');

exports.subs = async () => {
  const [subscriptions, currentPricing] = await Promise.all([m.subs(), pricing.get()]);
  return subscriptions.map((subscription) => {
    const learners = subscription.schools?.learners || 0;
    return {
      ...subscription,
      learners,
      total: calculateTotal(learners, currentPricing.rate),
    };
  });
};
exports.mpesaList = () => m.mpesaList();

exports.record = async ({ staffName, code, schoolId, school, phone, amount, method = 'Manual', status = 'Confirmed' }) => {
  const transactionCode = code || `QK${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  const created = await m.createMpesa({
    code: transactionCode,
    school_id: schoolId,
    school_name: school,
    phone,
    amount: parseInt(amount, 10),
    method,
    status,
  });
  await team.auditAdd({
    staff_name: staffName,
    action: `Recorded M-Pesa ${transactionCode} for KES ${amount}`,
  });
  return created;
};

exports.stk = async ({ staffName, phone, amount, accountReference }) => {
  const code = `QK${Math.random().toString(36).slice(2, 10).toUpperCase().padEnd(8, '0')}`;
  const created = await m.createMpesa({
    code,
    phone,
    amount: parseInt(amount, 10),
    method: 'STK Push',
    status: 'Pending',
    reference: accountReference || null,
  });
  await team.auditAdd({
    staff_name: staffName,
    action: `Started STK Push ${code} for ${accountReference || 'invoice'} - KES ${amount}`,
  });
  return {
    ...created,
    phone,
    amount: parseInt(amount, 10),
    accountReference,
  };
};

exports.refund = async ({ staffName, code }) => {
  const existing = await m.findByCode(code);
  if (!existing) throw new Error('M-Pesa transaction not found.');
  if (existing.status !== 'Confirmed') throw new Error('Only confirmed M-Pesa transactions can be marked refunded.');
  const updated = await m.updateMpesa(code, { status: 'Refunded' });
  await team.auditAdd({
    staff_name: staffName,
    action: `Refunded M-Pesa ${code}`,
  });
  return updated;
};

exports.reconcile = async ({ staffName }) => {
  await team.auditAdd({
    staff_name: staffName,
    action: 'Ran M-Pesa reconciliation',
  });
  return { reconciled: true };
};