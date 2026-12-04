// src/data/aiLearningMockData.js
// CEREVYON - AI Learning Mock Data
// NO Analytics student data here.
// NO names, NO Adm Nos, NO marks, NO totals, NO Gap, NO rankings.
// Timetable + Learning Path use Grade + Pathway + Subjects + Topics ONLY.

export const MOCK_SCHOOL = {
  name: 'Embu County Senior School',
  code: 'ECS',
  county: 'Embu',
  motto: 'Knowledge is Power',
  term: 'Term 2 2026',
};

export const MOCK_PROFILE = {
  grade: '10',
  pathway: 'STEM',
  term: 'Term 2 2026',
  streak: 12,
  xp: 1240,
  level: 5,
  nextGoal: 'Master Chemistry - Mole Concept',
};

export const MOCK_PATH = [
  {
    id: 1,
    subject: 'Chemistry',
    topic: 'Mole Concept',
    level: 'Weak',
    score: 76,
    progress: 30,
    action: 'Start',
  },
  {
    id: 2,
    subject: 'Physics',
    topic: 'Forces',
    level: 'Improving',
    score: 77,
    progress: 60,
    action: 'Continue',
  },
  {
    id: 3,
    subject: 'English',
    topic: 'Essay Writing',
    level: 'Strong',
    score: 78,
    progress: 85,
    action: 'Review',
  },
];

export const MOCK_MARKING_SCHEME = {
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
};

export const MOCK_QUIZ = [
  {
    id: 1,
    subject: 'Chemistry',
    question: 'What is the molar mass of NaOH?',
    options: ['40 g/mol', '23 g/mol', '16 g/mol', '39 g/mol'],
    answer: 0,
  },
  {
    id: 2,
    subject: 'Physics',
    question: 'Force = ?',
    options: ['mass x speed', 'mass x acceleration', 'mass / time', 'energy x time'],
    answer: 1,
  },
];

// Weekly Timetable - Subjects + Topics ONLY, no learner data
export const TIMETABLE_TOPICS = {
  STEM: [
    { subject: 'Chemistry', topic: 'Mole Concept', type: 'Practice' },
    { subject: 'Physics', topic: 'Forces', type: 'Study' },
    { subject: 'Biology', topic: 'Cells', type: 'Study' },
    { subject: 'Mathematics', topic: 'Algebra', type: 'Practice' },
    { subject: 'English', topic: 'Essay Writing', type: 'Revision' },
    { subject: 'Kiswahili', topic: 'Insha', type: 'Study' },
    { subject: 'CSL', topic: 'Community Project', type: 'Study' },
  ],
  'Social Sciences': [
    { subject: 'History', topic: 'Colonial Rule', type: 'Study' },
    { subject: 'Business Studies', topic: 'Demand', type: 'Practice' },
    { subject: 'Literature', topic: 'Poetry', type: 'Revision' },
    { subject: 'Mathematics', topic: 'Algebra', type: 'Practice' },
    { subject: 'English', topic: 'Essay Writing', type: 'Study' },
    { subject: 'Kiswahili', topic: 'Insha', type: 'Study' },
    { subject: 'CSL', topic: 'Community Project', type: 'Study' },
  ],
  'Arts & Sports Science': [
    { subject: 'Music & Dance', topic: 'Rhythm', type: 'Practice' },
    { subject: 'Fine Art', topic: 'Colour Theory', type: 'Study' },
    { subject: 'Sports & Recreation', topic: 'Fitness', type: 'Practice' },
    { subject: 'Mathematics', topic: 'Algebra', type: 'Practice' },
    { subject: 'English', topic: 'Essay Writing', type: 'Study' },
    { subject: 'Kiswahili', topic: 'Insha', type: 'Study' },
    { subject: 'CSL', topic: 'Community Project', type: 'Study' },
  ],
};

export const TIMETABLE_SLOTS = [
  '08:00 - 09:00',
  '09:00 - 10:00',
  '10:30 - 11:30',
  '11:30 - 12:30',
  '14:00 - 15:00',
  '15:00 - 16:00',
];

export const TIMETABLE_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const MOCK_PLAN = [
  { day: 'Mon', topic: 'Chemistry - Mole Concept', mins: 30, done: true },
  { day: 'Tue', topic: 'Physics - Forces', mins: 30, done: true },
  { day: 'Wed', topic: 'English - Essay', mins: 30, done: false },
  { day: 'Thu', topic: 'Chemistry - Practice Qs', mins: 30, done: false },
  { day: 'Fri', topic: 'Maths - Algebra', mins: 30, done: false },
  { day: 'Sat', topic: 'Review + Quiz', mins: 30, done: false },
  { day: 'Sun', topic: 'Rest / Light Review', mins: 15, done: false },
];
