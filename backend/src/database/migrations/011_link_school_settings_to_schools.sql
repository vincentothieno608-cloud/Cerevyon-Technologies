-- Link legacy school settings rows to their owning school.
alter table public.school_settings
  add column if not exists school_id uuid;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'school_settings_school_id_fkey'
      and conrelid = 'public.school_settings'::regclass
  ) then
    alter table public.school_settings
      add constraint school_settings_school_id_fkey
      foreign key (school_id) references public.schools(id) on delete cascade;
  end if;
end;
$$;

create unique index if not exists school_settings_school_id_key
  on public.school_settings (school_id);

notify pgrst, 'reload schema';
