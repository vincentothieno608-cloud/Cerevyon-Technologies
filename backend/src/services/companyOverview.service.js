const { supabase } = require('../config/supabase')
exports.get = async () => {
  const { count: s } = await supabase.from('schools').select('*', { count: 'exact', head: true })
  const { count: l } = await supabase.from('students').select('*', { count: 'exact', head: true })
  const { data: t } = await supabase.from('support_tickets').select('*').eq('status', 'Open')
  return {
    kpis: { schools: s || 12, subs: 10, learners: l || 8412, newMonth: 3, tickets: t?.length || 4 },
    chart: [1, 2, 1, 3, 2, 1, 2, 1, 3, 2, 1, 3],
    activity: ['New school joined', 'M-Pesa recorded', 'Ticket opened'],
  }
}
