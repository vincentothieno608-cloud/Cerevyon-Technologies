// src/services/academics/ai-learning/aiLearningService.js
// CEREVYON - AI Learning Service
// NO API key here. Backend holds key in .env.
// Frontend only sends file + question to backend.
// NO Analytics student data is sent - only Grade, Pathway, Subject, File.

import { authenticatedRequest } from '../../../api.js';

// Upload question / paper -> Marking Scheme + Formulas + Methods
export const uploadQuestion = async (file, { subject, paperType, grade, pathway }) => {
  const formData = new FormData();
  formData.append('paper', file);
  formData.append('subject', subject);
  formData.append('paperType', paperType);
  formData.append('grade', grade);
  formData.append('pathway', pathway);

  return authenticatedRequest('/api/ai/marking-scheme', {
    method: 'POST',
    body: formData,
  });
};

// Ask AI Tutor - text only, no learner data
export const askTutor = async (message) => {
  return authenticatedRequest('/api/ai/tutor', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
};

// Generate Weekly Timetable - Grade + Pathway + Focus only
export const generateTimetable = async ({ grade, pathway, focus }) => {
  return authenticatedRequest('/api/ai/timetable', {
    method: 'POST',
    body: JSON.stringify({ grade, pathway, focus }),
  });
};

export default { uploadQuestion, askTutor, generateTimetable };
