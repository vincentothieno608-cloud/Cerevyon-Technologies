// boardService.js — Board Portal (Phase 2).
// Admin side: manage pre-registered board members + meeting minutes/documents.
// Portal side: board members read their school's documents (RLS-guarded).
import { supabase } from './supabaseClient'

const BUCKET = 'board-documents'
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB, must match the storage bucket

// ---------------------------------------------------------------------------
// Admin: board members
// ---------------------------------------------------------------------------
export async function getBoardMembers() {
  const { data, error } = await supabase
    .from('board_members')
    .select('id, full_name, email, phone, status, user_id, created_at')
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data || []
}

export async function addBoardMember({ full_name, email, phone }) {
  if (!full_name?.trim()) throw new Error('Full name is required.')
  if (!email?.trim()) throw new Error('Email is required.')
  // Resolve the school the same way the communication service does.
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('You must be signed in.')
  const { data: school, error: schoolError } = await supabase
    .from('schools')
    .select('id')
    .eq('owner_id', user.id)
    .maybeSingle()
  if (schoolError) throw new Error(schoolError.message)
  if (!school) throw new Error('No school is associated with this account.')

  const { data, error } = await supabase
    .from('board_members')
    .insert([
      {
        school_id: school.id,
        full_name: full_name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone?.trim() || null,
      },
    ])
    .select()
    .single()
  if (error) {
    if (error.code === '23505') throw new Error('That email is already a board member.')
    throw new Error(error.message)
  }
  return data
}

export async function removeBoardMember(id) {
  const { error } = await supabase.from('board_members').delete().eq('id', id)
  if (error) throw new Error(error.message)
  return true
}

// ---------------------------------------------------------------------------
// Admin: board documents (meeting minutes & files)
// ---------------------------------------------------------------------------
export async function getBoardDocuments() {
  const { data, error } = await supabase
    .from('board_documents')
    .select('id, title, description, file_name, file_path, file_size, mime_type, created_at')
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data || []
}

const sanitizeFileName = (name) =>
  String(name || 'file')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .slice(-80)

export async function uploadBoardDocument({ title, description, file, schoolId }) {
  if (!title?.trim()) throw new Error('Document title is required.')
  if (!file) throw new Error('Choose a file to upload.')
  if (file.size > MAX_FILE_SIZE) throw new Error('File is larger than 10 MB.')
  const ok = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif']
  if (file.type && !ok.includes(file.type)) throw new Error('Only PDF and image files are allowed.')
  if (!schoolId) throw new Error('No school is associated with this account.')

  const {
    data: { user },
  } = await supabase.auth.getUser()
  const path = `${schoolId}/${crypto.randomUUID()}_${sanitizeFileName(file.name)}`
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type || undefined, upsert: false })
  if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`)

  const { data, error } = await supabase
    .from('board_documents')
    .insert([
      {
        school_id: schoolId,
        title: title.trim(),
        description: description?.trim() || null,
        file_path: path,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type || null,
        uploaded_by: user?.id || null,
      },
    ])
    .select()
    .single()
  if (error) {
    await supabase.storage.from(BUCKET).remove([path])
    throw new Error(error.message)
  }
  return data
}

export async function deleteBoardDocument(doc) {
  // doc must include file_path for storage cleanup.
  if (doc.file_path) {
    await supabase.storage.from(BUCKET).remove([doc.file_path])
  }
  const { error } = await supabase.from('board_documents').delete().eq('id', doc.id)
  if (error) throw new Error(error.message)
  return true
}

// ---------------------------------------------------------------------------
// Portal side (board members)
// ---------------------------------------------------------------------------

// Phase 4: aggregate-only reports. The RPCs raise 'Not authorized' unless the
// caller is a school admin or an active board member of that school.
export async function getBoardPerformance(schoolId) {
  const { data, error } = await supabase.rpc('board_performance_summary', {
    p_school_id: schoolId,
  })
  if (error) throw new Error(error.message)
  return data
}

export async function getBoardStatistics(schoolId) {
  const { data, error } = await supabase.rpc('board_school_statistics', {
    p_school_id: schoolId,
  })
  if (error) throw new Error(error.message)
  return data
}
export async function getMyBoardProfile() {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const { data, error } = await supabase
    .from('board_members')
    .select('id, school_id, full_name, email, status')
    .eq('user_id', user.id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data
}

export async function getMyBoardDocuments() {
  const { data, error } = await supabase
    .from('board_documents')
    .select('id, title, description, file_name, file_size, mime_type, file_path, created_at')
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  if (!data?.length) return []

  const paths = data.map((doc) => doc.file_path)
  const { data: signed, error: signError } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(paths, 600)
  if (signError) throw new Error(signError.message)
  return data.map((doc, index) => ({ ...doc, url: signed?.[index]?.signedUrl || null }))
}
