const { supabase } = require('../config/supabase')

// Real KPIs for the company Overview - every number is queried from the
// database; there are no demo fallbacks anywhere.
exports.get = async () => {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const yearStart = new Date(now.getFullYear(), 0, 1).toISOString()

  const [
    { count: schools },
    { count: subs },
    { count: learners },
    { count: newSchools },
    { count: newLearners },
    { count: tickets },
    { data: openTickets },
    { data: schoolDates },
    { data: activityRows },
    { data: payments },
  ] = await Promise.all([
    supabase.from('schools').select('*', { count: 'exact', head: true }),
    supabase.from('subscriptions').select('*', { count: 'exact', head: true }).eq('status', 'Paid'),
    supabase.from('students').select('*', { count: 'exact', head: true }).eq('status', 'active'),
    supabase
      .from('schools')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', monthStart),
    supabase
      .from('students')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', monthStart),
    supabase.from('support_tickets').select('*', { count: 'exact', head: true }).eq('status', 'Open'),
    supabase
      .from('support_tickets')
      .select('id, issue, school_name, created_at')
      .eq('status', 'Open')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase.from('schools').select('created_at').gte('created_at', yearStart),
    supabase
      .from('activity_log')
      .select('action, detail, created_at, schools(name)')
      .order('created_at', { ascending: false })
      .limit(6),
    supabase
      .from('mpesa_transactions')
      .select('code, amount, status, school_name, created_at')
      .order('created_at', { ascending: false })
      .limit(3),
  ])

  // Chart: schools registered per calendar month (Jan..Dec), matching the
  // BarChart labels.
  const chart = new Array(12).fill(0)
  for (const row of schoolDates || []) {
    const monthIndex = new Date(row.created_at).getMonth()
    if (monthIndex >= 0 && monthIndex < 12) chart[monthIndex] += 1
  }

  // Activity feed: latest real events (school registrations/changes, M-Pesa
  // payments, open tickets).
  const activity = []
  for (const row of activityRows || []) {
    const when = row.created_at ? new Date(row.created_at).toLocaleDateString() : ''
    const schoolName = row.schools?.name
    const line = `${row.detail || row.action}${schoolName ? ' — ' + schoolName : ''}`
    activity.push(when ? `${when} ${line}` : line)
  }
  for (const p of payments || []) {
    if (p.status === 'Confirmed') {
      activity.push(
        `M-Pesa ${p.code} recorded — KES ${p.amount}${p.school_name ? ' · ' + p.school_name : ''}`,
      )
    }
  }
  for (const t of (openTickets || []).slice(0, 2)) {
    activity.push(`Ticket opened${t.school_name ? ' — ' + t.school_name : ''}: ${t.issue}`)
  }

  return {
    kpis: {
      schools: schools || 0,
      subs: subs || 0,
      learners: learners || 0,
      newMonth: (newSchools || 0) + (newLearners || 0),
      tickets: tickets || 0,
    },
    chart,
    activity: activity.slice(0, 8),
  }
}

// Live platform-wide student counts for the super-admin Price Calculator.
// The count is DERIVED from the students table, so it is always accurate:
//   * +1 automatically when a school registers a student (status 'active')
//   * -1 automatically when a student finishes school (status changed from
//     'active' - e.g. a Grade 12 learner marked 'graduated')
exports.studentCounts = async () => {
  const [{ count: active }, { count: graduated }, { count: total }] = await Promise.all([
    supabase.from('students').select('*', { count: 'exact', head: true }).eq('status', 'active'),
    supabase
      .from('students')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'graduated'),
    supabase.from('students').select('*', { count: 'exact', head: true }),
  ])
  return { active: active || 0, graduated: graduated || 0, total: total || 0 }
}