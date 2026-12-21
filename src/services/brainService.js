// CEREVYON AI - platform assistant API client.
import { authenticatedRequest } from '../api.js'

/**
 * Ask CEREVYON AI.
 * @param {string} message - the user's question
 * @param {Array} history - recent conversation [{ role: 'user'|'assistant', message }]
 * @returns {Promise<{ reply: string, provider: string }>}
 */
export const askBrain = async (message, history = []) => {
  const result = await authenticatedRequest('/api/brain/chat', {
    method: 'POST',
    body: JSON.stringify({ message, history }),
  })
  return result?.data ?? result
}