const { supabase, supabaseAnon } = require('../config/supabase');
const { createUserClient } = require('../database/supabase');
const { normalizeRole } = require('./requireRole');

function getAuthTime(token) {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(Buffer.from(base64, 'base64').toString('utf8'));
    const authTime = Number(claims.auth_time);
    return Number.isFinite(authTime) ? authTime : null;
  } catch {
    return null;
  }
}

function createSchoolAuth({ authClient, databaseClient }) {
  return async (req, res, next) => {
    const token = req.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return res.status(401).json({ error: 'Sign in is required.' });

    const { data, error } = await authClient.auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: 'A valid sign-in session is required.' });

    const requestedSchoolId = req.get('x-school-id') || req.query.school_id || req.body?.school_id;
    const { data: ownedSchools, error: ownerError } = await databaseClient
      .from('schools')
      .select('id')
      .eq('owner_id', data.user.id);

    if (ownerError) return next(ownerError);

    const ownedSchoolIds = new Set((ownedSchools || []).map((school) => school.id));
    let selectedMembership = null;
    const shouldCheckMembership = requestedSchoolId
      ? !ownedSchoolIds.has(requestedSchoolId)
      : ownedSchoolIds.size !== 1;

    if (shouldCheckMembership) {
      let membershipQuery = databaseClient
        .from('school_memberships')
        .select('school_id, role')
        .eq('user_id', data.user.id)
        .eq('status', 'approved');

      if (requestedSchoolId) membershipQuery = membershipQuery.eq('school_id', requestedSchoolId);
      const { data: memberships, error: membershipError } = await membershipQuery;

      if (membershipError) return next(membershipError);

      const eligibleMemberships = (memberships || [])
        .map((membership) => ({
          schoolId: membership.school_id,
          role: normalizeRole(membership.role),
        }))
        .filter((membership) => membership.schoolId && membership.role);

      if (requestedSchoolId) {
        selectedMembership = eligibleMemberships.find((membership) => membership.schoolId === requestedSchoolId) || null;
      } else if (ownedSchoolIds.size === 0 && eligibleMemberships.length === 1) {
        selectedMembership = eligibleMemberships[0];
      } else if (ownedSchoolIds.size === 0 && eligibleMemberships.length > 1) {
        return res.status(400).json({ error: 'Select a school you are approved to access.' });
      } else if (eligibleMemberships.length === 1 && ownedSchoolIds.size === 0) {
        selectedMembership = eligibleMemberships[0];
      }
    }

    let schoolId;
    let role;
    if (requestedSchoolId) {
      if (ownedSchoolIds.has(requestedSchoolId)) {
        schoolId = requestedSchoolId;
        role = 'school_admin';
      } else if (selectedMembership) {
        schoolId = selectedMembership.schoolId;
        role = selectedMembership.role;
      } else {
        return res.status(403).json({ error: 'You do not have access to that school.' });
      }
    } else if (ownedSchoolIds.size === 1) {
      schoolId = ownedSchools[0].id;
      role = 'school_admin';
    } else if (selectedMembership) {
      schoolId = selectedMembership.schoolId;
      role = selectedMembership.role;
    } else if (ownedSchoolIds.size > 1) {
      return res.status(400).json({ error: 'Select a school you are authorized to access.' });
    } else {
      return res.status(403).json({ error: 'Your account is not linked to an approved school.' });
    }

    req.user = { ...data.user, role, school_id: schoolId };
    req.authTime = getAuthTime(token);
    req.school_id = schoolId;
    req.supabase = createUserClient(token);
    return next();
  };
}

module.exports = createSchoolAuth({ authClient: supabaseAnon, databaseClient: supabase });
module.exports.createSchoolAuth = createSchoolAuth;
module.exports.getAuthTime = getAuthTime;
