const { validate } = require('./timetable.validator.service')
const { DOUBLE_ALLOWED, LESSONS_PER_DAY } = require('../utils/cbeRules')
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']

/**
 * Priority: 1 Locked -> 2 Combined -> 3 Doubles -> 4 Singles
 * Kenya 40 Rule: 8/day, double = 2 consecutive, never across break, PE before break, Heavy morning
 */
function generate({
  classes,
  subjects,
  teachers,
  allocations,
  locked = [],
  combinedBlocks = [],
  constraints = {},
}) {
  const entries = []
  const usedTeacher = new Set(),
    usedClass = new Set(),
    usedRoom = new Set()
  const key = (day, lesson, id) => `${day}-${lesson}-${id}`
  const canPlace = (day, lesson, classId, teacherId, room) => {
    if (usedClass.has(key(day, lesson, classId))) return false
    if (teacherId && usedTeacher.has(key(day, lesson, teacherId))) return false
    if (room && usedRoom.has(key(day, lesson, room))) return false
    return true
  }
  const place = (day, lesson, item) => {
    entries.push(item)
    usedClass.add(key(day, lesson, item.class_id))
    if (item.teacher_id) usedTeacher.add(key(day, lesson, item.teacher_id))
    if (item.room) usedRoom.add(key(day, lesson, item.room))
  }

  // 1 Locked
  for (const l of locked) {
    if (canPlace(l.day, l.lesson_number, l.class_id, l.teacher_id, l.room)) {
      place(l.day, l.lesson_number, { ...l, is_locked: true })
    }
  }
  // 2 Combined Blocks - same time across streams in same Grade
  for (const block of combinedBlocks) {
    for (const day of DAYS) {
      for (let lesson = 1; lesson <= LESSONS_PER_DAY; lesson++) {
        const ok = block.classes?.every((c) => canPlace(day, lesson, c.id, c.teacher_id, c.room))
        if (ok) {
          block.classes.forEach((c) =>
            place(day, lesson, {
              day,
              lesson_number: lesson,
              class_id: c.id,
              teacher_id: c.teacher_id,
              subject_code: c.subject_code,
              room: c.room,
              is_combined: true,
              combined_group: block.name,
            }),
          )
          break
        }
      }
    }
  }
  // 3 Doubles + 4 Singles - simplified balanced placement
  const unplaced = []
  for (const cls of classes) {
    const assignedCodes = allocations
      .filter((allocation) => allocation.class_id === cls.id)
      .map((allocation) => allocation.subject_code)
    const classSubjects = subjects.filter(
      (subject) => cls.subject_ids?.includes(subject.id) || assignedCodes.includes(subject.code),
    )
    if (!classSubjects.length) {
      unplaced.push({ class: cls.stream_name, reason: 'No subjects are assigned to this class.' })
      continue
    }

    for (const subj of classSubjects) {
      const alloc = allocations.find((a) => a.class_id === cls.id && a.subject_code === subj.code)
      if (!alloc) {
        unplaced.push({
          subject: subj.code,
          class: cls.stream_name,
          reason: 'No teacher is allocated to this subject.',
        })
        continue
      }

      let remaining = subj.lessons_per_week || 3
      const isDouble = (subj.double_lessons || 0) > 0 && DOUBLE_ALLOWED(subj.code, cls.pathway)
      if (isDouble && remaining >= 2) {
        let placedDouble = false
        for (const day of DAYS) {
          for (let l = 1; l < LESSONS_PER_DAY; l++) {
            // never across break: breaks after lesson 2,4,6 - skip pairs 2-3,4-5,6-7
            if ([2, 4, 6].includes(l)) continue
            if (
              canPlace(day, l, cls.id, alloc?.teacher_id, subj.room_requirement) &&
              canPlace(day, l + 1, cls.id, alloc?.teacher_id, subj.room_requirement)
            ) {
              place(day, l, {
                day,
                lesson_number: l,
                class_id: cls.id,
                teacher_id: alloc?.teacher_id,
                subject_code: subj.code,
                room: subj.room_requirement,
              })
              place(day, l + 1, {
                day,
                lesson_number: l + 1,
                class_id: cls.id,
                teacher_id: alloc?.teacher_id,
                subject_code: subj.code,
                room: subj.room_requirement,
              })
              placedDouble = true
              remaining -= 2
              break
            }
          }
          if (placedDouble) break
        }
        if (!placedDouble)
          unplaced.push({
            subject: subj.code,
            class: cls.stream_name,
            reason: `${subj.room_requirement || 'Room'} fully booked or teacher free slots exhausted`,
          })
      }
      // Singles - one per day max, morning priority for MAT/Sciences
      const daysOrder = ['MAT', 'BIO', 'CHE', 'PHY'].includes(subj.code)
        ? DAYS
        : [...DAYS].reverse()
      for (const day of daysOrder) {
        if (remaining <= 0) break
        const dayLessons = entries.filter(
          (e) => e.class_id === cls.id && e.day === day && e.subject_code === subj.code,
        )
        if (dayLessons.length > 0 && subj.lessons_per_week <= 5) continue // no same-day duplicate
        for (let l = 1; l <= LESSONS_PER_DAY; l++) {
          if (canPlace(day, l, cls.id, alloc?.teacher_id, subj.room_requirement)) {
            place(day, l, {
              day,
              lesson_number: l,
              class_id: cls.id,
              teacher_id: alloc?.teacher_id,
              subject_code: subj.code,
              room: subj.room_requirement,
            })
            remaining--
            break
          }
        }
      }
      if (remaining > 0)
        unplaced.push({
          subject: subj.code,
          class: cls.stream_name,
          reason: `Could not place ${remaining} lesson(s) - teacher or room fully booked`,
          remaining,
        })
    }
  }
  const check = validate(entries)
  return { entries, unplaced, clashes: check.clashes, valid: check.valid }
}
module.exports = { generate }
