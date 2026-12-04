// Backend/src/utils/ai.js
// CEREVYON - AI Provider Helper
// Key ONLY in backend .env. Frontend never sees it.
// If no key -> DEMO mode.
// NO Analytics student data is ever sent to AI.

const env = require('../config/environment');

const DEMO_MARKING_SCHEME = {
  question: 'Calculate the number of moles in 8g of NaOH. (Na=23, O=16, H=1)',
  subject: 'Chemistry',
  topic: 'Mole Concept',
  totalMarks: 5,
  markingScheme: [
    { step: 'Write formula: n = m / M', marks: 1 },
    { step: 'Find M: 23 + 16 + 1 = 40 g/mol', marks: 1 },
    { step: 'Substitute: n = 8 / 40', marks: 1 },
    { step: 'Correct answer: 0.2 mol', marks: 1 },
    { step: 'Include units (mol)', marks: 1 },
  ],
  commonMistakes: [
    'Forgetting units - lose 1 mark',
    'Wrong formula - lose 2 marks',
    'No working shown - lose 2 marks',
    'Wrong molar mass',
  ],
  formulas: [
    { formula: 'n = m / M', meaning: 'n = moles, m = mass (g), M = molar mass (g/mol)' },
    { formula: 'n = V / 24', meaning: 'V = volume of gas in dm3 at r.t.p' },
    { formula: 'Concentration = n / V', meaning: 'n = moles, V = volume in dm3' },
  ],
  methods: [
    'Step 1 - Read the question. What are you asked to find?',
    'Step 2 - Write down what you are given: mass = 8g, NaOH',
    'Step 3 - Choose formula: n = m / M',
    'Step 4 - Find M: 23 + 16 + 1 = 40',
    'Step 5 - Substitute: n = 8 / 40 = 0.2',
    'Step 6 - Answer + units: 0.2 mol',
  ],
  practiceQuestion: 'Calculate moles in 10g of CaCO3. (Ca=40, C=12, O=16)',
  isDemo: true,
  is_ai_suggestion: true,
  teacher_to_approve: true,
};

const buildMarkingSchemePrompt = ({ subject, paperType, grade, pathway, questionText }) => {
  return `You are a Kenyan Senior School CBE teacher (Grade ${grade}, ${pathway} pathway).
Subject: ${subject}
Paper Type: ${paperType}

Question / Paper text:
${questionText || 'See uploaded paper.'}

Return JSON ONLY with this exact shape:
{
  "question": "string",
  "subject": "${subject}",
  "topic": "string",
  "totalMarks": 5,
  "markingScheme": [{"step": "string", "marks": 1}],
  "commonMistakes": ["string"],
  "formulas": [{"formula": "string", "meaning": "string"}],
  "methods": ["string"],
  "practiceQuestion": "string"
}
Rules: CBE style, show working, include units, do not invent learner data.`;
};

const buildTutorPrompt = (message) => {
  return `You are CEREVYON AI Tutor for Kenyan Senior School CBE, Grade 10-12.
Answer simply, step by step, with formula + example. No learner data.
Student asks: ${message}`;
};

const buildTimetablePrompt = ({ grade, pathway, focus }) => {
  return `Create a weekly timetable for Kenyan Senior School Grade ${grade}, ${pathway} pathway, Focus: ${focus}.
Days: Mon-Sat. Slots: 08:00-09:00, 09:00-10:00, 10:30-11:30, 11:30-12:30, 14:00-15:00, 15:00-16:00.
Return JSON ONLY: {"days": [{"day":"Mon","slots":[{"time":"08:00 - 09:00","subject":"Chemistry","topic":"Mole Concept","type":"Practice"}]}]}
Use subjects + topics only. No learner names or marks.`;
};

const parseAIJson = (text) => {
  try {
    const cleaned = text.replace(/```json|```/g, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end === -1) return null;
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch (e) {
    return null;
  }
};

const callGemini = async (prompt) => {
  const key = env.ai.geminiKey;
  if (!key) return null;
  const model = env.ai.model.includes('gemini') ? env.ai.model : 'gemini-1.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
};

const callOpenAI = async (prompt) => {
  const key = env.ai.openaiKey;
  if (!key) return null;
  const model = env.ai.model.includes('gpt') ? env.ai.model : 'gpt-4o-mini';
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: env.ai.maxTokens,
      temperature: 0.3,
    }),
  });
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || null;
};

const callAI = async (prompt) => {
  if (env.ai.geminiKey) return callGemini(prompt);
  if (env.ai.openaiKey) return callOpenAI(prompt);
  return null;
};

module.exports = {
  DEMO_MARKING_SCHEME,
  buildMarkingSchemePrompt,
  buildTutorPrompt,
  buildTimetablePrompt,
  parseAIJson,
  callAI,
  getProvider: () => (env.ai.geminiKey ? 'gemini' : env.ai.openaiKey ? 'openai' : 'demo'),
};