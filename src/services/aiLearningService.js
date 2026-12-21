// CEREVYON - AI Learning API client.
// Thin wrapper over authenticatedRequest for the /api/ai endpoints.
import { authenticatedRequest } from '../api.js'

/**
 * Generate a marking scheme for a question/paper.
 * @param {{ subject: string, paperType: string, grade?: string, pathway?: string, questionText?: string }} params
 * @returns {Promise<object>} marking scheme result
 */
export const requestMarkingScheme = async ({ subject, paperType, grade, pathway, questionText }) => {
  const result = await authenticatedRequest('/api/ai/marking-scheme', {
    method: 'POST',
    body: JSON.stringify({ subject, paperType, grade, pathway, questionText }),
  })
  return result?.data ?? result
}

/**
 * Ask the AI Tutor a study question.
 * @param {string} message
 * @returns {Promise<{ reply: string }>}
 */
export const askTutor = async (message) => {
  const result = await authenticatedRequest('/api/ai/tutor', {
    method: 'POST',
    body: JSON.stringify({ message }),
  })
  return result?.data ?? result
}

/**
 * Generate a weekly study timetable (Grade + Pathway + Focus only).
 * @param {{ grade: string, pathway: string, focus?: string }} params
 * @returns {Promise<object>} timetable with days/slots
 */
export const generateTimetable = async ({ grade, pathway, focus }) => {
  const result = await authenticatedRequest('/api/ai/timetable', {
    method: 'POST',
    body: JSON.stringify({ grade, pathway, focus }),
  })
  return result?.data ?? result
}

/**
 * List this user's recent AI uploads.
 * @returns {Promise<Array>}
 */
export const getUploads = async () => {
  const result = await authenticatedRequest('/api/ai/uploads')
  return result?.data ?? result
}
