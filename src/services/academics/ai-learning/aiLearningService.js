// src/services/academics/ai-learning/aiLearningService.js
// CEREVYON - AI Learning Service
// NO API key here. Backend holds key in .env.
// Frontend only sends file + question to backend.
// NO Analytics student data is sent - only Grade, Pathway, Subject, File.

const API = 'http://localhost:5000/api/ai';

// Upload question / paper -> Marking Scheme + Formulas + Methods
export const uploadQuestion = async (file, { subject, paperType, grade, pathway }) => {
  const formData = new FormData();
  formData.append('paper', file);
  formData.append('subject', subject);
  formData.append('paperType', paperType);
  formData.append('grade', grade);
  formData.append('pathway', pathway);

  const token = localStorage.getItem('token');

  const res = await fetch(`${API}/marking-scheme`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  if (!res.ok) throw new Error('Failed to generate marking scheme');
  return res.json();
};

// Ask AI Tutor - text only, no learner data
export const askTutor = async (message) => {
  const token = localStorage.getItem('token');

  const res = await fetch(`${API}/tutor`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ message }),
  });

  if (!res.ok) throw new Error('Tutor failed');
  return res.json();
};

// Generate Weekly Timetable - Grade + Pathway + Focus only
export const generateTimetable = async ({ grade, pathway, focus }) => {
  const token = localStorage.getItem('token');

  const res = await fetch(`${API}/timetable`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ grade, pathway, focus }),
  });

  if (!res.ok) throw new Error('Failed to generate timetable');
  return res.json();
};

export default { uploadQuestion, askTutor, generateTimetable };
