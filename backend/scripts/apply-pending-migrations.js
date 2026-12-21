#!/usr/bin/env node
// ============================================================================
// apply-pending-migrations.js
// CEREVYON Technologies - Supabase migration runner via Management API.
//
// Applies the pending migration set (003 -> 029) to the linked project.
// Safety:
//   * Refuses to run the Step 0a cleanup unless every table it drops is
//     verified EMPTY (0 rows) immediately before the drop.
//   * Each migration is sent as ONE query string; the Postgres simple query
//     protocol executes multi-statement strings as a single implicit
//     transaction, so a failing migration rolls back completely.
//   * Halts on the first error and prints the database message.
//
// Usage:
//   node backend/scripts/apply-pending-migrations.js [--dry-run]
//
// Env: SUPABASE_ACCESS_TOKEN (read from backend/.env or process env)
//      SUPABASE_PROJECT_REF (defaults to tzquuikihvcdspmqkewt)
// ============================================================================
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..', '..')

// --- token ---
let token = process.env.SUPABASE_ACCESS_TOKEN
if (!token) {
  for (const f of [join(ROOT, 'backend', '.env'), join(ROOT, '.env')]) {
    if (!existsSync(f)) continue
    const m = readFileSync(f, 'utf8').match(/^SUPABASE_ACCESS_TOKEN=(.+)$/m)
    if (m) {
      token = m[1].trim()
      break
    }
  }
}
if (!token) {
  console.error('FATAL: SUPABASE_ACCESS_TOKEN not found (backend/.env or environment).')
  process.exit(1)
}
const REF = process.env.SUPABASE_PROJECT_REF || 'tzquuikihvcdspmqkewt'
const API = `https://api.supabase.com/v1/projects/${REF}/database/query`
const DRY = process.argv.includes('--dry-run')

async function sql(query) {
  const res = await fetch(API, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query }),
  })
  const text = await res.text()
  let body
  try {
    body = JSON.parse(text)
  } catch {
    body = text
  }
  if (!res.ok) {
    const msg =
      (body && (body.message || body.error || body.hint)) ||
      `HTTP ${res.status}: ${String(text).slice(0, 400)}`
    throw new Error(msg)
  }
  return body
}

const MIGRATIONS = [
  '003_create_results.sql',
  '004_create_custom_rubrics.sql',
  '008_create_ai_learning.sql',
  '010_create_school_administration_tables.sql',
  '011_link_school_settings_to_schools.sql',
  '017_timetable_schema.sql',
  '018_timetable_rls.sql',
  '021_school_registration_workflows.sql',
  '025_role_based_school_access.sql',
  '026_school_admin_succession.sql',
  '027_communication_phase1.sql',
  '028_board_and_non_teaching_portals.sql',
  '029_board_performance_and_statistics.sql',
  '030_auto_link_parents_and_admission_queue.sql',
  '031_staff_phone_portal_resolution.sql',
  '032_multi_school_reinforcement.sql',
  '033_subscription_visibility.sql',
  '034_phone_subscription_payments.sql',
  '035_payment_channels.sql',
  '036_brain_assistant.sql',
]

const CLEANUP_TABLES = ['announcements', 'students', 'staff', 'profiles', 'school_settings']

async function main() {
  console.log(`Target project: ${REF}`)
  console.log(`Mode: ${DRY ? 'DRY RUN (no changes)' : 'APPLY'}\n`)

  // --- Pre-flight ---
  console.log('--- Pre-flight ---')
  // Resume-mode detection: migration 010's announcements table has
  // message/category/audience columns; the old prototype had to/body only.
  // If the real schema is present, prototype cleanup must NOT run (it would
  // drop legitimate tables and break FKs).
  const realSchemaProbe = await sql(
    `select count(*)::int as n from information_schema.columns
      where table_schema='public' and table_name='announcements'
        and column_name in ('message','category','audience')`,
  )
  const needsCleanup = (realSchemaProbe?.[0]?.n ?? 0) < 2
  if (!needsCleanup) {
    console.log('  Real (010) schema detected on announcements - prototype cleanup SKIPPED (resume mode)')
  } else {
    console.log('  Prototype schema detected - cleanup required')
    for (const t of CLEANUP_TABLES) {
      const exists = await sql(
        `select count(*)::int as n from pg_class c join pg_namespace n on n.oid=c.relnamespace
          where n.nspname='public' and c.relkind='r' and c.relname='${t}'`,
      )
      if (!exists || !exists[0] || exists[0].n === 0) {
        console.log(`  ${t}: absent (nothing to drop)`)
        continue
      }
      const cnt = await sql(`select count(*)::int as n from public.${t}`)
      const n = cnt?.[0]?.n ?? -1
      if (n !== 0) {
        console.error(`  ABORT: public.${t} has ${n} row(s). Refusing destructive cleanup.`)
        process.exit(1)
      }
      console.log(`  ${t}: present, 0 rows (safe to drop)`)
    }
  }

  if (DRY) {
    console.log('\n--- Would apply (in order) ---')
    for (const m of MIGRATIONS) console.log('  ' + m)
    return
  }

  // --- Resumability: track applied migrations in public.schema_migrations ---
  await sql(
    `create table if not exists public.schema_migrations (
       filename text primary key,
       applied_at timestamptz not null default now()
     )`,
  )
  const appliedRows = await sql(`select filename from public.schema_migrations`)
  const appliedSet = new Set((appliedRows || []).map((r) => r.filename))

  // --- Step 0a: drop colliding prototype tables (first run only) ---
  if (needsCleanup) {
    console.log('\n--- Step 0a: drop empty prototype tables ---')
    // Unblock: the prototype `attendance` table holds an FK into `students`.
    // Drop ONLY the constraint (the attendance table is NOT in the approved
    // drop list, so it is kept; it is empty and has no migration counterpart).
    await sql(
      `alter table public.attendance drop constraint if exists attendance_student_id_fkey`,
    )
    console.log('  dropped constraint attendance.attendance_student_id_fkey (table kept)')
    // Unblock: migration 019's teacher-photos storage policies reference
    // public.profiles. Drop them here; 019 is re-applied after the migration
    // set (it is fully idempotent) to recreate them against the new schema.
    for (const p of [
      'teacher_photos_owner_read',
      'teacher_photos_owner_insert',
      'teacher_photos_owner_update',
      'teacher_photos_owner_delete',
    ]) {
      await sql(`drop policy if exists "${p}" on storage.objects`)
    }
    console.log('  dropped 4 teacher_photos storage policies (019 will be re-applied)')
    for (const t of CLEANUP_TABLES) {
      await sql(`drop table if exists public.${t}`)
      console.log(`  dropped public.${t}`)
    }
  } else {
    console.log('\n--- Step 0a: SKIPPED (real schema already in place) ---')
  }

  // --- Step 1: apply migrations in order (skip already-recorded ones) ---
  console.log('\n--- Step 1: apply migrations ---')
  for (const file of MIGRATIONS) {
    if (appliedSet.has(file)) {
      console.log(`  SKIP ${file} (already recorded in schema_migrations)`)
      continue
    }
    const path = join(ROOT, 'backend', 'src', 'database', 'migrations', file)
    const text = readFileSync(path, 'utf8')
    const started = Date.now()
    try {
      await sql(text)
      await sql(
        `insert into public.schema_migrations (filename) values ('${file}') on conflict (filename) do nothing`,
      )
      console.log(`  OK   ${file} (${Date.now() - started} ms)`)
    } catch (err) {
      console.error(`  FAIL ${file}: ${err.message}`)
      console.error('\nHalting. This migration rolled back completely (implicit transaction).')
      process.exit(1)
    }
  }

  // --- Step 1b: re-apply 019 (idempotent) so the teacher-photos storage
  // policies exist again against the profiles table recreated by 010 ---
  console.log('\n--- Step 1b: re-apply 019 (idempotent) ---')
  const text19 = readFileSync(
    join(ROOT, 'backend', 'src', 'database', 'migrations', '019_school_media_storage.sql'),
    'utf8',
  )
  await sql(text19)
  console.log('  OK   019_school_media_storage.sql (re-applied)')

  // --- Step 2: reload PostgREST schema cache ---
  console.log("\n--- Step 2: PostgREST schema reload ---")
  await sql("notify pgrst, 'reload schema'")
  console.log('  notified')

  // --- Step 3: verification ---
  console.log('\n--- Step 3: verification ---')
  const missingTables = await sql(
    `select count(*)::int as n from (values
      ('results'),('custom_rubrics'),('ai_chats'),('ai_timetables'),('ai_uploads'),
      ('announcements'),('announcement_recipients'),('announcement_attachments'),
      ('device_tokens'),('board_members'),('board_documents'),('staff_duties'),
      ('counters'),('activity_log'),('parents'),('classes'),('streams'),
      ('student_parents'),('parent_user_accounts'),('school_memberships'),
      ('school_audit_log'),('communication_logs')
    ) as t(name)
    where not exists (
      select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='public' and c.relname=t.name
    )`,
  )
  const missingFns = await sql(
    `select count(*)::int as n from (values
      ('is_school_admin'),('my_school_id'),('my_parent_ids'),('my_staff_ids'),
      ('my_student_ids'),('my_board_member_ids'),('my_email'),('can_view_announcement'),
      ('resolve_portal_access'),('register_non_teaching_staff'),('register_student'),
      ('board_performance_summary'),('board_school_statistics'),('parent_coverage')
    ) as f(name)
    where not exists (
      select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public' and p.proname=f.name
    )`,
  )
  const buckets = await sql(
    `select count(*)::int as n from storage.buckets where id in ('announcement-files','board-documents')`,
  )
  const newCols = await sql(
    `select count(*)::int as n from information_schema.columns
      where table_schema='public' and table_name='announcements'
        and column_name in ('audiences','class_ids','scheduled_for','published_at')`,
  )
  const staffCategory = await sql(
    `select count(*)::int as n from information_schema.columns
      where table_schema='public' and table_name='staff' and column_name='category'`,
  )
  const teacherPhotoPolicies = await sql(
    `select count(*)::int as n from pg_policies
      where schemaname='storage' and tablename='objects' and policyname like 'teacher_photos%'`,
  )

  const checks = [
    ['missing tables', missingTables[0].n, 0],
    ['missing functions', missingFns[0].n, 0],
    ['storage buckets (announcement-files, board-documents)', buckets[0].n, 2],
    ['announcements Phase-1 columns', newCols[0].n, 4],
    ['staff.category column', staffCategory[0].n, 1],
    ['teacher_photos storage policies (019 restored)', teacherPhotoPolicies[0].n, 4],
  ]
  let allOk = true
  for (const [label, got, want] of checks) {
    const ok = got === want
    if (!ok) allOk = false
    console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}: got ${got}, expected ${want}`)
  }
  console.log(allOk ? '\nALL CHECKS PASSED' : '\nSOME CHECKS FAILED - review above')
  process.exit(allOk ? 0 : 1)
}

main().catch((err) => {
  console.error('FATAL:', err.message)
  process.exit(1)
})