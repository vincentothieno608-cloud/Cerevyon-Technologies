const Model = require('../models/timetable.model')
const { generate } = require('../services/timetable.generator.service')
const { validate } = require('../services/timetable.validator.service')

exports.list = async (req, res) => {
  const { data, error } = await Model.list(req.school_id, req.supabase)
  if (error) return res.status(400).json({ error: error.message })
  res.json(data)
}
exports.create = async (req, res) => {
  const { data, error } = await Model.create(
    { ...req.body, school_id: req.school_id, owner_id: req.user.id },
    req.supabase,
  )
  if (error) return res.status(400).json({ error: error.message })
  res.status(201).json(data)
}
exports.duplicate = async (req, res) => {
  const { data: orig } = await Model.get(req.params.id, req.school_id, req.supabase)
  if (!orig) return res.status(404).json({ error: 'Not found' })
  const { data, error } = await Model.create(
    {
      ...orig,
      id: undefined,
      title: orig.title + ' (Copy)',
      status: 'Draft',
      created_at: undefined,
      updated_at: undefined,
    },
    req.supabase,
  )
  if (error) return res.status(400).json({ error: error.message })
  res.json(data)
}
exports.remove = async (req, res) => {
  const { error } = await Model.remove(req.params.id, req.school_id, req.supabase)
  if (error) return res.status(400).json({ error: error.message })
  res.json({ ok: true })
}
async function getTimetable(req, res) {
  const { data, error } = await Model.get(req.params.id, req.school_id, req.supabase)
  if (error && error.code !== 'PGRST116') {
    res.status(500).json({ error: `Could not load timetable: ${error.message}` })
    return null
  }
  if (!data) {
    res.status(404).json({ error: 'Timetable not found.' })
    return null
  }
  return data
}

exports.generate = async (req, res) => {
  const sid = req.school_id
  const timetable = await getTimetable(req, res)
  if (!timetable) return

  const [cls, subj, teach, alloc, locked, combined] = await Promise.all([
    req.supabase.from('timetable_classes').select('*').eq('school_id', sid),
    req.supabase.from('timetable_subjects').select('*').eq('school_id', sid),
    req.supabase.from('timetable_teachers').select('*').eq('school_id', sid),
    req.supabase.from('timetable_allocations').select('*').eq('school_id', sid),
    req.supabase
      .from('timetable_entries')
      .select('*')
      .eq('school_id', sid)
      .eq('timetable_id', req.params.id)
      .eq('is_locked', true),
    req.supabase.from('timetable_combined_blocks').select('*').eq('school_id', sid),
  ])
  const queryError = [cls, subj, teach, alloc, locked, combined].find((query) => query.error)
  if (queryError)
    return res
      .status(500)
      .json({ error: `Could not load timetable configuration: ${queryError.error.message}` })

  const classRows = cls.data || []
  const subjectRows = subj.data || []
  const teacherRows = teach.data || []
  const teacherIds = new Set(teacherRows.map((teacher) => teacher.id))
  const classIds = new Set(classRows.map((classRow) => classRow.id))
  const subjectCodes = new Set(subjectRows.map((subject) => subject.code))
  const allocations = (alloc.data || []).filter(
    (allocation) =>
      classIds.has(allocation.class_id) &&
      subjectCodes.has(allocation.subject_code) &&
      teacherIds.has(allocation.teacher_id),
  )
  if (!classRows.length || !subjectRows.length || !teacherRows.length || !allocations.length) {
    return res
      .status(400)
      .json({
        error:
          'Add classes, subjects, teachers, and valid teacher allocations before generating a timetable.',
      })
  }

  const result = generate({
    classes: classRows,
    subjects: subjectRows,
    teachers: teacherRows,
    allocations,
    locked: locked.data || [],
    combinedBlocks: combined.data || [],
  })
  // clear un-locked, keep locked
  const { error: clearError } = await req.supabase
    .from('timetable_entries')
    .delete()
    .eq('school_id', sid)
    .eq('timetable_id', req.params.id)
    .eq('is_locked', false)
  if (clearError)
    return res
      .status(500)
      .json({ error: `Could not replace the existing timetable: ${clearError.message}` })

  if (result.entries.length) {
    const toInsert = result.entries
      .filter((e) => !e.is_locked)
      .map((e) => ({ ...e, school_id: sid, timetable_id: req.params.id }))
    if (toInsert.length) {
      const { error: insertError } = await req.supabase.from('timetable_entries').insert(toInsert)
      if (insertError)
        return res
          .status(500)
          .json({ error: `Could not save generated lessons: ${insertError.message}` })
    }
  }
  const { error: updateError } = await Model.update(
    req.params.id,
    sid,
    { status: result.entries.length ? 'Generated' : 'Draft' },
    req.supabase,
  )
  if (updateError)
    return res
      .status(500)
      .json({ error: `Could not update timetable status: ${updateError.message}` })
  res.json(result)
}
exports.clear = async (req, res) => {
  const timetable = await getTimetable(req, res)
  if (!timetable) return

  const { error } = await req.supabase
    .from('timetable_entries')
    .delete()
    .eq('school_id', req.school_id)
    .eq('timetable_id', req.params.id)
    .eq('is_locked', false)
  if (error) return res.status(500).json({ error: `Could not clear timetable: ${error.message}` })

  const { error: updateError } = await Model.update(
    req.params.id,
    req.school_id,
    { status: 'Draft' },
    req.supabase,
  )
  if (updateError)
    return res
      .status(500)
      .json({
        error: `Lessons were cleared, but timetable status could not be updated: ${updateError.message}`,
      })
  res.json({ ok: true })
}
exports.validate = async (req, res) => {
  const { data, error } = await req.supabase
    .from('timetable_entries')
    .select('*')
    .eq('timetable_id', req.params.id)
    .eq('school_id', req.school_id)
  if (error)
    return res.status(500).json({ error: `Could not validate timetable: ${error.message}` })
  res.json(validate(data || []))
}
exports.getEntries = async (req, res) => {
  const { data, error } = await req.supabase
    .from('timetable_entries')
    .select('*')
    .eq('timetable_id', req.params.id)
    .eq('school_id', req.school_id)
  if (error) return res.status(400).json({ error: error.message })
  res.json(data)
}
