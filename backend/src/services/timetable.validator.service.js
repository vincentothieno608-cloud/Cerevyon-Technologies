function validate(entries) {
  const clashes = []
  const seenTeacher = new Map(),
    seenRoom = new Map(),
    seenClass = new Map()
  for (const e of entries) {
    const key = `${e.day}-${e.lesson_number}`
    const tKey = `${key}-${e.teacher_id}`
    if (e.teacher_id && seenTeacher.has(tKey))
      clashes.push({
        type: 'Teacher',
        message: `Teacher ${e.teacher_id} double-booked ${e.day} Lesson ${e.lesson_number}`,
      })
    seenTeacher.set(tKey, e)
    if (e.room) {
      const rKey = `${key}-${e.room}`
      if (seenRoom.has(rKey))
        clashes.push({
          type: 'Room',
          message: `Room ${e.room} double-booked ${e.day} Lesson ${e.lesson_number}`,
        })
      seenRoom.set(rKey, e)
    }
    const cKey = `${key}-${e.class_id}`
    if (seenClass.has(cKey))
      clashes.push({
        type: 'Class',
        message: `Class double-booked ${e.day} Lesson ${e.lesson_number}`,
      })
    seenClass.set(cKey, e)
  }
  return { valid: clashes.length === 0, clashes }
}
module.exports = { validate }
