// services/pillarsService.js — THE BRAIN: 3 pillars + all mini-apps in ONE place
// To add / remove / rename a mini-app later, change ONLY this file.
// Dashboard and Academics read from here.
export const PILLARS = [
  {
    id: 'academics',
    number: '01',
    title: 'ACADEMICS',
    purpose: 'Teaching and learning management',
    desc: 'Everything concerning teaching, learning, examinations, student progress and results.',
    path: '/academics',
    status: 'Live',
    color: '#16a34a',
    icon: 'book',
    miniApps: [
      {
        id: 'learning',
        title: 'Student Learning',
        desc: 'Lessons, assignments, homework',
        path: '/academics/learning',
        icon: 'book',
      },
      {
        id: 'analytics',
        title: 'Analytics',
        desc: 'Results, report cards, progress tracking + insights',
        path: '/academics/analytics',
        icon: 'chart',
      },
      {
        id: 'timetable',
        title: 'Timetable',
        desc: 'Class schedules',
        path: '/academics/timetable',
        icon: 'calendar',
      },
      {
        id: 'attendance',
        title: 'Attendance',
        desc: 'Mark and view attendance',
        path: '/academics/attendance',
        icon: 'check',
      },
    ],
  },
  {
    id: 'finance',
    number: '02',
    title: 'FINANCE',
    purpose: 'Financial management',
    desc: 'School fees, payments, M-Pesa integration, expenses, budgets, payroll and financial reporting.',
    path: '/finance',
    status: 'Coming Soon',
    color: '#d97706',
    icon: 'wallet',
    miniApps: [
      {
        id: 'fees',
        title: 'School Fees',
        desc: 'Fee structures, balances',
        path: '/finance',
        icon: 'wallet',
      },
      {
        id: 'mpesa',
        title: 'M-Pesa Payments',
        desc: 'Parent payments via M-Pesa',
        path: '/finance',
        icon: 'wallet',
      },
      {
        id: 'expenses',
        title: 'Expenses',
        desc: 'School spending',
        path: '/finance',
        icon: 'wallet',
      },
      { id: 'budgets', title: 'Budgets', desc: 'Term budgets', path: '/finance', icon: 'wallet' },
      {
        id: 'payroll',
        title: 'Payroll',
        desc: 'Teacher salaries',
        path: '/finance',
        icon: 'wallet',
      },
      {
        id: 'reports',
        title: 'Financial Reporting',
        desc: 'Collected, outstanding, reports',
        path: '/finance',
        icon: 'chart',
      },
    ],
  },
]
export function getPillar(id) {
  return PILLARS.find((p) => p.id === id)
}
export function getPillars() {
  return PILLARS
}
