alter table public.schools
  drop constraint if exists schools_owner_id_fkey;

alter table public.schools
  add constraint schools_owner_id_fkey
  foreign key (owner_id) references public.users (id)
  on delete cascade
  not valid;
