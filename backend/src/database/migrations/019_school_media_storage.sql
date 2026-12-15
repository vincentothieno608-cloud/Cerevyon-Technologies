insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'school-logos',
  'school-logos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'teacher-photos',
  'teacher-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "school_logos_public_read" on storage.objects;
create policy "school_logos_public_read"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'school-logos');

drop policy if exists "school_logos_owner_insert" on storage.objects;
create policy "school_logos_owner_insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'school-logos'
  and exists (
    select 1
    from public.schools as school
    where school.id::text = (storage.foldername(name))[1]
      and school.owner_id = auth.uid()
  )
);

drop policy if exists "school_logos_owner_update" on storage.objects;
create policy "school_logos_owner_update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'school-logos'
  and exists (
    select 1
    from public.schools as school
    where school.id::text = (storage.foldername(name))[1]
      and school.owner_id = auth.uid()
  )
)
with check (
  bucket_id = 'school-logos'
  and exists (
    select 1
    from public.schools as school
    where school.id::text = (storage.foldername(name))[1]
      and school.owner_id = auth.uid()
  )
);

drop policy if exists "school_logos_owner_delete" on storage.objects;
create policy "school_logos_owner_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'school-logos'
  and exists (
    select 1
    from public.schools as school
    where school.id::text = (storage.foldername(name))[1]
      and school.owner_id = auth.uid()
  )
);

drop policy if exists "teacher_photos_owner_read" on storage.objects;
create policy "teacher_photos_owner_read"
on storage.objects for select
to authenticated
using (
  bucket_id = 'teacher-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1
    from public.profiles as profile
    where profile.id = auth.uid()
      and profile.role = 'Teacher'
  )
);

drop policy if exists "teacher_photos_owner_insert" on storage.objects;
create policy "teacher_photos_owner_insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'teacher-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1
    from public.profiles as profile
    where profile.id = auth.uid()
      and profile.role = 'Teacher'
  )
);

drop policy if exists "teacher_photos_owner_update" on storage.objects;
create policy "teacher_photos_owner_update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'teacher-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1
    from public.profiles as profile
    where profile.id = auth.uid()
      and profile.role = 'Teacher'
  )
)
with check (
  bucket_id = 'teacher-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1
    from public.profiles as profile
    where profile.id = auth.uid()
      and profile.role = 'Teacher'
  )
);

drop policy if exists "teacher_photos_owner_delete" on storage.objects;
create policy "teacher_photos_owner_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'teacher-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1
    from public.profiles as profile
    where profile.id = auth.uid()
      and profile.role = 'Teacher'
  )
);
