const m = require('../models/company/request.model');
const team = require('../models/company/team.model');
const schools = require('./companySchools.service');

exports.list = () => m.list();

exports.demo = (p) => m.create({
  school_name: p.school,
  county: p.county,
  contact_name: p.contact,
  contact_email: p.email,
  message: p.msg,
});

exports.approve = async ({ staffName, id }) => {
  const requests = await m.list();
  const request = requests.find((item) => String(item.id) === String(id));
  if (!request) throw new Error('School request not found.');
  if (request.status !== 'Pending') throw new Error('Only pending school requests can be approved.');

  const updated = await m.update(id, { status: 'Approved' });
  const [contactName, contactEmail] = String(request.contact || '').split(' — ');
  const createdSchool = await schools.create({
    staffName,
    name: request.school,
    county: request.county,
    admin: contactName || 'School Admin',
    adminEmail: contactEmail || '',
    plan: 'Standard',
  });
  await team.auditAdd({
    staff_name: staffName,
    action: `Approved school request ${request.school} and created ${createdSchool.code}`,
  });
  return { ...updated, createdSchool };
};

exports.decline = async ({ staffName, id }) => {
  const requests = await m.list();
  const request = requests.find((item) => String(item.id) === String(id));
  if (!request) throw new Error('School request not found.');
  if (request.status !== 'Pending') throw new Error('Only pending school requests can be declined.');
  const updated = await m.update(id, { status: 'Declined' });
  await team.auditAdd({
    staff_name: staffName,
    action: `Declined school request ${request.school}`,
  });
  return updated;
};