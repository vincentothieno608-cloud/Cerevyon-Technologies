const { overlaps } = require('../utils/time')
function checkDutyClash(duty, entries, timeSlots) {
  // duty: { person_name, day, start_time, end_time }
  // entries: timetable_entries with teacher name mapping
  const clash = entries.find(
    (e) =>
      e.day === duty.day &&
      e.teacher_name === duty.person_name &&
      overlaps(duty.start_time, duty.end_time, e.slot_start || '08:20', e.slot_end || '09:00'),
  )
  if (clash)
    return {
      hasClash: true,
      message: `DUTY CLASH: ${duty.person_name} has ${clash.subject_code} at same time`,
    }
  return { hasClash: false, message: 'No clash' }
}
module.exports = { checkDutyClash }
