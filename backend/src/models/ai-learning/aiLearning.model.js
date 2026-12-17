// Backend/src/models/ai-learning/aiLearning.model.js
// CEREVYON - AI Learning Model
// Supabase ONLY. NO join to Analytics results.

const supabase = require('../../database/supabase')

const createUpload = async ({
  school_id,
  user_id,
  subject,
  paper_type,
  grade,
  pathway,
  question_text,
  marking_scheme,
}) => {
  const { data, error } = await supabase
    .from('ai_uploads')
    .insert([
      {
        school_id,
        user_id,
        subject,
        paper_type,
        grade,
        pathway,
        question_text,
        marking_scheme,
        is_ai_suggestion: true,
        teacher_to_approve: true,
      },
    ])
    .select()
    .single()
  if (error) throw error
  return data
}

const createChat = async ({ school_id, user_id, message, reply }) => {
  const { data, error } = await supabase
    .from('ai_chats')
    .insert([{ school_id, user_id, message, reply }])
    .select()
    .single()
  if (error) throw error
  return data
}

const createTimetable = async ({ school_id, user_id, grade, pathway, focus, timetable }) => {
  const { data, error } = await supabase
    .from('ai_timetables')
    .insert([
      {
        school_id,
        user_id,
        grade,
        pathway,
        focus,
        timetable,
        is_ai_suggestion: true,
        teacher_to_approve: true,
      },
    ])
    .select()
    .single()
  if (error) throw error
  return data
}

const listUploads = async ({ school_id, user_id }) => {
  const { data, error } = await supabase
    .from('ai_uploads')
    .select('id, subject, paper_type, grade, pathway, marking_scheme, created_at')
    .eq('school_id', school_id)
    .eq('user_id', user_id)
    .order('created_at', { ascending: false })
    .limit(20)
  if (error) throw error
  return data
}

const listTimetables = async ({ school_id, user_id }) => {
  const { data, error } = await supabase
    .from('ai_timetables')
    .select('*')
    .eq('school_id', school_id)
    .eq('user_id', user_id)
    .order('created_at', { ascending: false })
    .limit(10)
  if (error) throw error
  return data
}

module.exports = { createUpload, createChat, createTimetable, listUploads, listTimetables }
