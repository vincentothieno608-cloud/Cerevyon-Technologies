// src/data/mockData.js
// CEREVYON TECHNOLOGIES - Mock Data (Analytics Only)
// FILE 30 in Analytics-Only list
// PURPOSE: Demo + fallback + testing. No real learner data.
// When Supabase is connected, services (File 23-28) replace this.
// Shape MUST match what services return, so components never break.
// Icons: none - data only

// --- SCHOOLS ---
// School is set ONCE at registration by Major Admin (Administration).
// It belongs to the ACCOUNT, not to the teacher. Teachers do NOT select school.
// These are the schools already registered in CEREVYON - for demo / SchoolContext fallback.
export const MOCK_SCHOOLS = [
  {
    id: 'greenwood-high',
    name: 'Greenwood High School',
    code: 'GHS',
    county: 'Embu',
    subCounty: 'Embu West',
    motto: 'Excellence Through Discipline',
    principal: 'Mr. Okello',
    contact: 'info@greenwood.ac.ke',
    badge: '',
  },
  {
    id: 'embu-county-senior',
    name: 'Embu County Senior School',
    code: 'ECS',
    county: 'Embu',
    subCounty: 'Embu West',
    motto: 'Knowledge is Power',
    principal: 'Mrs. Wanjiru',
    contact: 'info@embucounty.ac.ke',
    badge: '',
  },
  {
    id: 'kangaru-girls',
    name: 'Kangaru Girls Senior School',
    code: 'KGS',
    county: 'Embu',
    subCounty: 'Embu East',
    motto: 'Discipline and Excellence',
    principal: 'Mrs. Njeri',
    contact: 'info@kangarugirls.ac.ke',
    badge: '',
  },
  {
    id: 'nguviu-boys',
    name: 'Nguviu Boys Senior School',
    code: 'NBS',
    county: 'Embu',
    subCounty: 'Embu North',
    motto: 'Hard Work Pays',
    principal: 'Mr. Mwangi',
    contact: 'info@nguviu.ac.ke',
    badge: '',
  },
];

// Default school for demo - Greenwood. In real app, this comes from the logged-in account.
export const DEFAULT_MOCK_SCHOOL = MOCK_SCHOOLS[0];

// --- LEARNERS ---
// CBE: Rows 1-4 Core, Rows 5-7 Electives (per pathway), Rows 8-10 Non-Examined (rubric only)
// Marks = %, Grade = CBE code, Points = 8-1, AL = 1-8
// Adm No: school-based format - ECS/2026/001, NOT CERV/...
export const MOCK_LEARNERS = [
  {
    admNo: 'ECS/2026/001', // ALSO: ADM001 in Result Entry demo - same learner, two Adm formats
    admShort: 'ADM001',
    name: 'Achieng Mary',
    pathway: 'STEM',
    stream: '10A',
    grade: '10',
    schoolId: 'embu-county-senior',
    academicYear: '2025 - 2026',
    term: 'Term 2 2026',
    // Rows 1-7 examinable - in FIXED CBE order
    results: [
      { subject: 'English', marks: 78, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Kiswahili / KSL', marks: 82, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Mathematics - Core Mathematics', marks: 85, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Community Service Learning (CSL)', marks: 80, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Biology', marks: 79, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Chemistry', marks: 76, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Physics', marks: 77, grade: 'EE2', points: 7, al: 2 },
    ],
    // Rows 8-10 non-examined - rubric only, no points
    nonExamined: [
      { subject: 'Physical Education (PE)', rubric: 'Exceeding Expectations', code: 'EE' },
      { subject: 'ICT Skills', rubric: 'Meeting Expectations', code: 'ME' },
      { subject: 'Pastoral / Religious Instruction', rubric: 'Exceeding Expectations', code: 'EE' },
    ],
    total: 557, mean: 79.6, meanAL: 2.0, totalAL: 14, points: 49,
    overallPosition: 1, streamPosition: 1, pathwayPosition: 1,
  },
  {
    admNo: 'ECS/2026/002', admShort: 'ADM002', name: 'Brian Otieno',
    pathway: 'STEM', stream: '10A', grade: '10', schoolId: 'embu-county-senior',
    academicYear: '2025 - 2026', term: 'Term 2 2026',
    results: [
      { subject: 'English', marks: 68, grade: 'ME1', points: 6, al: 3 },
      { subject: 'Kiswahili / KSL', marks: 71, grade: 'ME1', points: 6, al: 3 },
      { subject: 'Mathematics - Core Mathematics', marks: 69, grade: 'ME1', points: 6, al: 3 },
      { subject: 'Community Service Learning (CSL)', marks: 72, grade: 'ME1', points: 6, al: 3 },
      { subject: 'Biology', marks: 68, grade: 'ME1', points: 6, al: 3 },
      { subject: 'Chemistry', marks: 71, grade: 'ME1', points: 6, al: 3 },
      { subject: 'Physics', marks: 69, grade: 'ME1', points: 6, al: 3 },
    ],
    nonExamined: [
      { subject: 'Physical Education (PE)', rubric: 'Meeting Expectations', code: 'ME' },
      { subject: 'ICT Skills', rubric: 'Meeting Expectations', code: 'ME' },
      { subject: 'Pastoral / Religious Instruction', rubric: 'Approaching Expectations', code: 'AE' },
    ],
    total: 478, mean: 68.3, meanAL: 3.0, totalAL: 21, points: 42,
    overallPosition: 8, streamPosition: 8, pathwayPosition: 4,
  },
  {
    admNo: 'ECS/2026/003', admShort: 'ADM003', name: 'Faith Njeri',
    pathway: 'Social Sciences', stream: '10A', grade: '10', schoolId: 'embu-county-senior',
    academicYear: '2025 - 2026', term: 'Term 2 2026',
    results: [
      { subject: 'English', marks: 74, grade: 'ME1', points: 6, al: 3 },
      { subject: 'Kiswahili / KSL', marks: 78, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Mathematics - Essential Mathematics', marks: 71, grade: 'ME1', points: 6, al: 3 },
      { subject: 'Community Service Learning (CSL)', marks: 76, grade: 'EE2', points: 7, al: 2 },
      { subject: 'History', marks: 74, grade: 'ME1', points: 6, al: 3 },
      { subject: 'Business Studies', marks: 78, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Literature', marks: 81, grade: 'EE2', points: 7, al: 2 },
    ],
    nonExamined: [
      { subject: 'Physical Education (PE)', rubric: 'Meeting Expectations', code: 'ME' },
      { subject: 'ICT Skills', rubric: 'Exceeding Expectations', code: 'EE' },
      { subject: 'Pastoral / Religious Instruction', rubric: 'Meeting Expectations', code: 'ME' },
    ],
    total: 511, mean: 73.0, meanAL: 2.57, totalAL: 18, points: 46,
    overallPosition: 5, streamPosition: 5, pathwayPosition: 2,
  },
  {
    admNo: 'ECS/2026/004', admShort: 'ADM004', name: 'Grace Muthoni',
    pathway: 'Arts & Sports Science', stream: '10A', grade: '10', schoolId: 'embu-county-senior',
    academicYear: '2025 - 2026', term: 'Term 2 2026',
    results: [
      { subject: 'English', marks: 84, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Kiswahili / KSL', marks: 86, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Mathematics - Essential Mathematics', marks: 82, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Community Service Learning (CSL)', marks: 88, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Music & Dance', marks: 88, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Fine Art', marks: 84, grade: 'EE2', points: 7, al: 2 },
      { subject: 'Sports & Recreation', marks: 90, grade: 'EE1', points: 8, al: 1 },
    ],
    nonExamined: [
      { subject: 'Physical Education (PE)', rubric: 'Exceeding Expectations', code: 'EE' },
      { subject: 'ICT Skills', rubric: 'Meeting Expectations', code: 'ME' },
      { subject: 'Pastoral / Religious Instruction', rubric: 'Exceeding Expectations', code: 'EE' },
    ],
    total: 540, mean: 77.1, meanAL: 1.86, totalAL: 13, points: 50,
    overallPosition: 3, streamPosition: 3, pathwayPosition: 1,
  },
];

// Quick helpers - used by pages when Supabase is offline
export const getMockLearner = (admNo) =>
  MOCK_LEARNERS.find((l) => l.admNo === admNo || l.admShort === admNo) || MOCK_LEARNERS[0];

export const getMockSchool = (schoolId) =>
  MOCK_SCHOOLS.find((s) => s.id === schoolId) || DEFAULT_MOCK_SCHOOL;

// Stream averages for ECS/2026/001 demo - Polygon grey dashed + Gap
export const MOCK_STREAM_AVG = {
  english: 72, kiswahili: 75, mathematics: 70, csl: 74, e1: 71, e2: 69, e3: 70,
};

export const MOCK_TERMS = ['Term 1 2026', 'Term 2 2026', 'Term 3 2026'];
export const MOCK_PATHWAYS = ['STEM', 'Social Sciences', 'Arts & Sports Science'];

export default { MOCK_SCHOOLS, MOCK_LEARNERS, getMockLearner, getMockSchool };c m