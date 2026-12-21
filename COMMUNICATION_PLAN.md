# In-App Communication System — Final Plan

**Goal:** Admin announces to parents/teachers/staff/board inside the app, with push
notifications, removing dependence on WhatsApp. Communication is **one-way**
(admin → audience). No chat, no replies.

**Status:** ALL FOUR PHASES BUILT (code complete). Migrations 027 + 028 + 029
APPLIED to Supabase project tzquuikihvcdspmqkewt on 2026-04-14 (verified:
tables, functions, buckets, RLS, RPCs). Still pending on the owner:
`npm install` (firebase / firebase-admin), Firebase project setup, and
end-to-end testing.

> Phase 3 files: `backend/src/config/firebase.js`,
> `backend/src/services/announcementPush.service.js`,
> `backend/src/jobs/scheduledAnnouncements.js`,
> `backend/src/controllers/communication.controller.js` (push),
> `backend/src/routes/communication.routes.js` (push route),
> `backend/src/server.js` (job start), `src/services/pushNotificationService.js`,
> `src/components/NotificationPrompt.jsx`, `public/firebase-messaging-sw.js`,
> `src/components/AnnouncementsFeed.jsx` (notification-tap handling),
> `src/pages/Dashboard.jsx`, `src/pages/ParentDashboard.jsx`,
> `src/pages/BoardPortal.jsx`, `src/pages/NonTeachingPortal.jsx` (prompt mounts).
>
> Phase 4 files: `backend/src/database/migrations/029_board_performance_and_statistics.sql`,
> `src/services/boardService.js` (performance + statistics RPCs),
> `src/pages/BoardPortal.jsx` (performance + student overview sections),
> `src/styles/announcements.css` (board report styles).
> Privacy: both RPCs return AGGREGATES ONLY (counts, averages, pass rates);
> individual student records are never exposed to board accounts.

> Phase 1 files: `backend/src/database/migrations/027_communication_phase1.sql`,
> `src/services/communicationService.js`, `src/services/announcementsFeedService.js`,
> `src/components/AnnouncementsFeed.jsx`, `src/styles/announcements.css`,
> `src/pages/administration/communication/*`, `src/pages/ParentDashboard.jsx`,
> `src/pages/Dashboard.jsx`.
>
> Phase 2 files: `backend/src/database/migrations/028_board_and_non_teaching_portals.sql`,
> `src/services/boardService.js`, `src/services/nonTeachingService.js`,
> `src/pages/BoardPortal.jsx`, `src/pages/NonTeachingPortal.jsx`,
> `src/pages/administration/board/BoardManagement.jsx`,
> `src/pages/administration/staff/StaffManagement.jsx` (category + job title),
> `src/pages/administration/AdminDashboard.jsx` (Board tab),
> `src/context/AuthContext.jsx` + `src/pages/Login.jsx` (portal-role resolution
> on login), `src/components/ProtectedRoute.jsx` + `src/App.jsx` (routes/roles).

---

## 1. Confirmed Decisions

| # | Decision |
|---|----------|
| 1 | One-way communication only (no parent replies, no chat) |
| 2 | Push notifications via **FCM** (free). Live in-app updates via **Supabase Realtime** |
| 3 | **WhatsApp kept** as an existing optional channel (wa.me buttons stay) |
| 4 | Audiences (multi-select per announcement): **Parents, Teachers, Non-teaching staff, Board members** |
| 5 | Admin can **narrow by class/grade** within an audience |
| 6 | **No students audience** — students have no logins. One **family account per parent**; parent sees all their children's items |
| 7 | Attachments: **generic** (same file for all) AND **personalized** (per-student report cards) |
| 8 | Personalized file matching: **Hybrid (Option C)** — bulk upload, auto-match by admission number, manual assignment queue for leftovers |
| 9 | Personalized files visible to **all parent account(s) linked to that student** (multiple children → all shown; multiple parents → all see it) |
| 10 | Timing: **Publish now** or **Schedule** (e.g., tomorrow 8am). Scheduled items are **editable/cancellable** before publish |
| 11 | Publish permission: **Principal + Major Admin only** |
| 12 | Coverage indicator for admin: "Sending to 240 parents — 185 have the app, 55 WhatsApp only" |
| 13 | Read receipts: sent / delivered / seen per recipient; stats shown to admin |
| 14 | Teachers keep the **existing dashboard** + get an announcements section (no new teacher portal) |

---

## 2. Portals by User Type

| User | Portal | Contents |
|------|--------|----------|
| Principal / Major Admin | Existing Admin Dashboard | Announcement creation, publish/schedule, recipient stats |
| Teachers | Existing Dashboard + new Announcements section | Announcements for their school/audience |
| Non-teaching staff | **NEW portal** | Their **duties** (from `staff_duties`, category `Non-Teaching`) + announcements **only** |
| Board members | **NEW Board Portal** | See sequencing below |
| Parents | Existing Parent Dashboard + new Announcements feed | Announcements + personalized report cards for their child(ren) |
| Students | *(none — no login)* | Covered via parent's family account |

### Board Portal sequencing (confirmed)
- **v1:** Announcements + **meeting minutes/documents** (admin uploads, board views)
- **Phase 2:** School performance reports — read-only, **aggregate-only** (pass rates,
  trends per stream). Reuses existing analytics module. No individual student records.
- **Phase 3:** Student overview — **whole-school stats only** (enrollment, gender split,
  class sizes). No individual student profiles.

---

## 3. Registration Flow (Board Members & Non-Teaching Staff)

Reuses the existing invitation pattern (`SchoolAdminInvitation.jsx` +
`acceptSchoolAdminInvitation`):

```
Admin pre-registers person (name + email) in Administration
        ↓
Person signs up / accepts invitation with that email
        ↓
System checks email against pre-registered list
   ├─ MATCH → account created with role (board_member / non_teaching)
   │          → redirect to their portal
   └─ NO MATCH → blocked: "Your school hasn't registered this email"
```

- New roles: `board_member`, `non_teaching` (migration adds them to the users role check).
- Both groups also receive FCM push once they register a device.

---

## 4. Announcement Send Flow (Admin)

```
1. Pick audience(s) — multi-select: Parents / Teachers / Non-teaching / Board
2. Narrow by class (parents: specific classes; teachers: all or specific)
3. Write title + message
4. Attach files:
   • Generic → everyone sees them
   • Personalized → Hybrid matching:
       - select class, bulk-upload PDFs/images
       - auto-match by admission number in filename
       - review screen: ✅ matched / ⚠️ unmatched → "Needs assignment" queue
       - nothing sends until every file is explicitly assigned
5. Choose timing: Publish now | Schedule (editable/cancellable until then)
6. Publish →
       a. save to `announcements` + `announcement_recipients`
       b. Supabase Realtime → live badge/feed on every open dashboard
       c. FCM push → each recipient's registered device (even if app closed)
       d. WhatsApp button remains as optional extra
7. Admin sees delivery stats: Sent / Delivered / Seen + coverage indicator
```

### Attachment rules
- Private Supabase Storage bucket; **signed URLs** — only actual recipients can open.
- Suggested limit: **10MB per file**, PDF + images (adjustable).
- Personalized files: parent sees only their child(ren)'s files; enforced by RLS,
  not just UI hiding.
- Push payload carries title + snippet only (e.g., "📎 2 attachments") — files
  are opened inside the app.

---

## 5. Database Changes (concepts — all in existing Supabase)

| Table | Change |
|-------|--------|
| `announcements` | Reuse. Status flow: `Draft → Scheduled → Published → Archived`. Add `scheduled_for`, audience/targeting fields |
| `announcement_recipients` | Reuse. Add `seen_at`, `delivered_at` |
| `announcement_attachments` | **NEW**: `announcement_id`, `student_id` (NULL = generic), file path/name/size/mime, uploaded_by |
| `device_tokens` | **NEW**: user_id, FCM token, platform, created_at |
| `board_members` | **NEW**: school_id, full_name, email, status, user_id (linked after account creation) |
| `board_documents` | **NEW**: school_id, title, file ref, uploaded_by, created_at (meeting minutes etc.) |
| `staff` / staff registration | Add **category** (`teaching` / `non-teaching`) so non-teaching staff are identifiable for audience + portal |
| RLS policies | Parents/students-family see only their school's published announcements; personalized attachments only to linked parent(s)/student's family; board docs only to board members of that school; non-teaching duties only to that staff member |

> Implementation detail to settle during build: whether non-teaching staff live in the
> existing `staff` table (with a category column) or a separate table. Leaning: extend
> `staff` with `category` — less duplication.

---

## 6. FCM Integration

1. Create one **Firebase project** (free Spark plan) for the whole platform.
2. Enable **Cloud Messaging API**.
3. Firebase console generates the **web push certificate (VAPID key)** — no manual key
   generation.
4. **Service-account key** lives on the backend only (never in the browser).
5. Frontend: FCM SDK → ask notification permission at a sensible moment (not first
   login) → get token → save to `device_tokens`.
6. **Service worker** receives notifications and handles tap → open app/announcement.
7. Backend send endpoint: on publish (and on each scheduled trigger), resolve recipient
   tokens and send.
8. Scheduled publishing trigger: backend cron (node-cron) or Supabase pg_cron/Edge
   Function — decide at build time based on deployment (pg_cron more reliable if backend
   isn't always running).

**Platform notes:** Android works out of the box. iPhone requires the app installed to
the home screen (PWA, iOS 16.4+) to receive notifications.

---

## 7. Build Phases

### Phase 1 — Communication core (removes WhatsApp dependence)
- DB migrations: announcements tweaks, recipients, attachments, device_tokens, roles
- Admin: audience multi-select + class targeting, publish/schedule, generic + Hybrid
  personalized attachments, coverage indicator, delivery stats, WhatsApp kept
- Parent Dashboard: announcements feed + read view + personalized files
- Teacher dashboard: announcements section
- Supabase Realtime live updates + read receipts

### Phase 2 — New portals + registration
- Non-teaching staff portal (duties from `staff_duties` + announcements only)
- Board Portal v1 (announcements + meeting minutes/documents)
- Pre-registration + invitation flow for board members & non-teaching staff,
  email-match check, role assignment, redirect to portal
- Staff registration gains `category` (teaching / non-teaching)

### Phase 3 — FCM push
- Firebase project + Cloud Messaging + web push certificate
- Service worker, permission prompt, token registration
- Backend send endpoint + scheduled-publish trigger

### Phase 4 — Board Portal expansions (later)
- Performance reports (aggregate-only, reuses analytics)
- Student overview (whole-school stats only)

---

## 8. Explicitly NOT in scope (v1)

- ❌ Two-way chat / parent replies
- ❌ Student logins or student portal
- ❌ SMS (costs money per message; possible future optional feature)
- ❌ Individual student records in board portal (privacy)
- ❌ Removing WhatsApp (stays as optional channel)

---

## 9. Open items to settle during build (non-blocking)

1. Non-teaching staff: extend `staff` with `category` vs separate table
2. Scheduled trigger: node-cron vs pg_cron/Edge Function
3. Final file size limit (10MB proposed)
4. Announcement archiving/retention policy