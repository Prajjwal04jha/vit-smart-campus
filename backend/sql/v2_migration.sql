-- VIT Smart Campus V2 migration
-- Run once in Supabase Dashboard -> SQL Editor.

alter table public.complaints
  add column if not exists priority text default 'Low',
  add column if not exists department text default 'Campus Administration',
  add column if not exists duplicate_of bigint null,
  add column if not exists duplicate_similarity double precision null,
  add column if not exists ai_confidence double precision null;

-- Optional self-reference. If your complaint id is not bigint, skip this block.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'complaints_duplicate_of_fkey'
  ) then
    alter table public.complaints
      add constraint complaints_duplicate_of_fkey
      foreign key (duplicate_of) references public.complaints(id)
      on delete set null;
  end if;
exception when others then
  raise notice 'Foreign key was not added; duplicate detection still works without it.';
end $$;
