import { authenticatedRequest } from "../api.js";

const BASE_PATH = "/api/admin/administrator-transfers";

function schoolHeaders(schoolId) {
  return { "x-school-id": schoolId };
}

export async function getMyAdministratorInvitations() {
  const response = await authenticatedRequest(`${BASE_PATH}/my-invitations`);
  return response?.data || [];
}

export async function getAdministratorTransferData(schoolId) {
  const headers = schoolHeaders(schoolId);
  const [teachers, invitations, history] = await Promise.all([
    authenticatedRequest(`${BASE_PATH}/teachers`, { headers }),
    authenticatedRequest(`${BASE_PATH}/invitations`, { headers }),
    authenticatedRequest(`${BASE_PATH}/history`, { headers }),
  ]);
  return {
    teachers: teachers?.data || [],
    invitations: invitations?.data || [],
    history: history?.data || [],
  };
}

export async function inviteSchoolTeacher(schoolId, teacherUserId) {
  return authenticatedRequest(`${BASE_PATH}/invitations`, {
    method: "POST",
    headers: schoolHeaders(schoolId),
    body: JSON.stringify({ teacherUserId }),
  });
}

export async function respondToAdministratorInvitation(schoolId, invitationId, response) {
  return authenticatedRequest(`${BASE_PATH}/invitations/${invitationId}/${response}`, {
    method: "POST",
    headers: schoolHeaders(schoolId),
  });
}

export async function cancelAdministratorInvitation(schoolId, invitationId) {
  return authenticatedRequest(`${BASE_PATH}/invitations/${invitationId}/cancel`, {
    method: "POST",
    headers: schoolHeaders(schoolId),
  });
}
