alter table public.timetables enable row level security;
alter table public.time_slots enable row level security;
alter table public.timetable_subjects enable row level security;
alter table public.timetable_classes enable row level security;
alter table public.timetable_teachers enable row level security;
alter table public.timetable_allocations enable row level security;
alter table public.timetable_entries enable row level security;
alter table public.timetable_constraints enable row level security;
alter table public.timetable_combined_blocks enable row level security;
alter table public.staff_duties enable row level security;

-- Same pattern for all: school isolated, owner = auth.uid()
create policy "timetable_owner_all" on public.timetables for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "timeslot_owner_all" on public.time_slots for all using (school_id in (select id from public.schools where owner_id = auth.uid())) with check (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "subject_owner_all" on public.timetable_subjects for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "class_owner_all" on public.timetable_classes for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "teacher_owner_all" on public.timetable_teachers for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "allocation_owner_all" on public.timetable_allocations for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "entry_owner_all" on public.timetable_entries for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "constraint_owner_all" on public.timetable_constraints for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "combined_owner_all" on public.timetable_combined_blocks for all using (school_id in (select id from public.schools where owner_id = auth.uid()));
create policy "duty_owner_all" on public.staff_duties for all using (school_id in (select id from public.schools where owner_id = auth.uid()));