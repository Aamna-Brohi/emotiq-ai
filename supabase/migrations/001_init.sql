create extension if not exists pgcrypto with schema extensions;

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  school_name text not null,
  email text not null,
  school_type text not null,
  location text not null,
  timings text,
  created_by uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('admin', 'teacher')),
  school_id uuid not null references public.schools (id) on delete cascade,
  full_name text not null,
  created_at timestamptz not null default now()
);

create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles (id) on delete cascade,
  school_id uuid not null references public.schools (id) on delete cascade,
  name text not null,
  email text not null,
  speciality text,
  created_at timestamptz not null default now(),
  unique (id, school_id)
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  grade text not null,
  section text,
  student_count integer not null default 0 check (student_count >= 0),
  teacher_id uuid references public.teachers (id) on delete set null,
  lesson_duration integer not null default 30 check (lesson_duration > 0),
  created_at timestamptz not null default now(),
  unique (id, school_id, teacher_id)
);

create table public.curriculum_topics (
  id uuid primary key default gen_random_uuid(),
  grade_band text not null check (grade_band in ('KG-2', '3-5', '6-8', '9-10')),
  competency text not null,
  topic text not null,
  learning_objectives text[] not null,
  sequence_number integer not null check (sequence_number > 0),
  unique (grade_band, sequence_number)
);

create table public.lesson_plans (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  teacher_id uuid not null,
  class_id uuid not null,
  topic_id uuid not null references public.curriculum_topics (id) on delete restrict,
  lesson_title text not null,
  lesson_content jsonb not null default '{}'::jsonb,
  duration integer not null check (duration > 0),
  status text not null default 'draft' check (status in ('draft', 'approved', 'completed')),
  created_at timestamptz not null default now(),
  unique (id, school_id, teacher_id, class_id),
  foreign key (teacher_id, school_id)
    references public.teachers (id, school_id) on delete restrict,
  foreign key (class_id, school_id, teacher_id)
    references public.classes (id, school_id, teacher_id) on delete cascade
);

create table public.lesson_records (
  id uuid primary key default gen_random_uuid(),
  lesson_plan_id uuid not null,
  school_id uuid not null references public.schools (id) on delete cascade,
  teacher_id uuid not null,
  class_id uuid not null,
  completion_status text not null default 'completed',
  completed_at timestamptz not null default now(),
  foreign key (lesson_plan_id, school_id, teacher_id, class_id)
    references public.lesson_plans (id, school_id, teacher_id, class_id)
    on delete cascade
);

create index profiles_school_id_idx on public.profiles (school_id);
create index teachers_school_id_idx on public.teachers (school_id);
create index classes_school_id_idx on public.classes (school_id);
create index classes_teacher_id_idx on public.classes (teacher_id);
create index lesson_plans_school_id_idx on public.lesson_plans (school_id);
create index lesson_plans_teacher_id_idx on public.lesson_plans (teacher_id);
create index lesson_plans_class_id_idx on public.lesson_plans (class_id);
create index lesson_plans_topic_id_idx on public.lesson_plans (topic_id);
create index lesson_records_school_id_idx on public.lesson_records (school_id);
create index lesson_records_teacher_id_idx on public.lesson_records (teacher_id);
create index lesson_records_class_id_idx on public.lesson_records (class_id);
create index lesson_records_plan_id_idx on public.lesson_records (lesson_plan_id);

create or replace function public.current_school_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.school_id
  from public.profiles as p
  where p.id = (select auth.uid())
  limit 1
$$;

create or replace function public.current_role_name()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles as p
  where p.id = (select auth.uid())
  limit 1
$$;

create or replace function public.current_teacher_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select t.id
  from public.teachers as t
  where t.profile_id = (select auth.uid())
  limit 1
$$;

revoke all on function public.current_school_id() from public, anon;
revoke all on function public.current_role_name() from public, anon;
revoke all on function public.current_teacher_id() from public, anon;
grant execute on function public.current_school_id() to authenticated;
grant execute on function public.current_role_name() to authenticated;
grant execute on function public.current_teacher_id() to authenticated;

grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.schools,
  public.profiles,
  public.teachers,
  public.classes,
  public.lesson_plans,
  public.lesson_records
to authenticated;
grant select on public.curriculum_topics to authenticated;

alter table public.schools enable row level security;
alter table public.profiles enable row level security;
alter table public.teachers enable row level security;
alter table public.classes enable row level security;
alter table public.curriculum_topics enable row level security;
alter table public.lesson_plans enable row level security;
alter table public.lesson_records enable row level security;

create policy "schools_select_own_school"
on public.schools for select to authenticated
using (
  id = (select public.current_school_id())
  or created_by = (select auth.uid())
);

create policy "schools_insert_signup"
on public.schools for insert to authenticated
with check (
  created_by = (select auth.uid())
  and (select public.current_school_id()) is null
);

create policy "schools_update_admin"
on public.schools for update to authenticated
using (
  id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
)
with check (
  id = (select public.current_school_id())
  and created_by = (select auth.uid())
  and (select public.current_role_name()) = 'admin'
);

create policy "schools_delete_admin"
on public.schools for delete to authenticated
using (
  created_by = (select auth.uid())
  and (
    id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
    or (select public.current_school_id()) is null
  )
);

create policy "profiles_select_self_or_school_admin"
on public.profiles for select to authenticated
using (
  id = (select auth.uid())
  or (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
);

create policy "profiles_insert_signup_or_school_admin"
on public.profiles for insert to authenticated
with check (
  (
    id = (select auth.uid())
    and role = 'admin'
    and exists (
      select 1
      from public.schools as s
      where s.id = school_id
        and s.created_by = (select auth.uid())
    )
  )
  or (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
);

create policy "profiles_update_self_or_school_admin"
on public.profiles for update to authenticated
using (
  id = (select auth.uid())
  or (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
)
with check (
  (
    id = (select auth.uid())
    and school_id = (select public.current_school_id())
    and role = (select public.current_role_name())
  )
  or (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
);

create policy "profiles_delete_school_admin"
on public.profiles for delete to authenticated
using (
  id <> (select auth.uid())
  and school_id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
);

create policy "teachers_select_self_or_school_admin"
on public.teachers for select to authenticated
using (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or profile_id = (select auth.uid())
);

create policy "teachers_insert_school_admin"
on public.teachers for insert to authenticated
with check (
  school_id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
  and exists (
    select 1
    from public.profiles as p
    where p.id = teachers.profile_id
      and p.school_id = teachers.school_id
      and p.role = 'teacher'
  )
);

create policy "teachers_update_school_admin"
on public.teachers for update to authenticated
using (
  school_id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
)
with check (
  school_id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
  and exists (
    select 1
    from public.profiles as p
    where p.id = teachers.profile_id
      and p.school_id = teachers.school_id
      and p.role = 'teacher'
  )
);

create policy "teachers_delete_school_admin"
on public.teachers for delete to authenticated
using (
  school_id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
);

create policy "classes_select_assigned_or_school_admin"
on public.classes for select to authenticated
using (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and teacher_id = (select public.current_teacher_id())
  )
);

create policy "classes_insert_school_admin"
on public.classes for insert to authenticated
with check (
  school_id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
  and (
    teacher_id is null
    or exists (
      select 1
      from public.teachers as t
      where t.id = classes.teacher_id
        and t.school_id = classes.school_id
    )
  )
);

create policy "classes_update_school_admin"
on public.classes for update to authenticated
using (
  school_id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
)
with check (
  school_id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
  and (
    teacher_id is null
    or exists (
      select 1
      from public.teachers as t
      where t.id = classes.teacher_id
        and t.school_id = classes.school_id
    )
  )
);

create policy "classes_delete_school_admin"
on public.classes for delete to authenticated
using (
  school_id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
);

create policy "curriculum_topics_read_authenticated"
on public.curriculum_topics for select to authenticated
using (true);

create policy "lesson_plans_select_own_or_school_admin"
on public.lesson_plans for select to authenticated
using (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and teacher_id = (select public.current_teacher_id())
  )
);

create policy "lesson_plans_insert_own_or_school_admin"
on public.lesson_plans for insert to authenticated
with check (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and teacher_id = (select public.current_teacher_id())
    and exists (
      select 1
      from public.classes as c
      where c.id = lesson_plans.class_id
        and c.school_id = lesson_plans.school_id
        and c.teacher_id = (select public.current_teacher_id())
    )
  )
);

create policy "lesson_plans_update_own_or_school_admin"
on public.lesson_plans for update to authenticated
using (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and teacher_id = (select public.current_teacher_id())
  )
)
with check (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and teacher_id = (select public.current_teacher_id())
  )
);

create policy "lesson_plans_delete_own_or_school_admin"
on public.lesson_plans for delete to authenticated
using (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and teacher_id = (select public.current_teacher_id())
  )
);

create policy "lesson_records_select_own_or_school_admin"
on public.lesson_records for select to authenticated
using (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and teacher_id = (select public.current_teacher_id())
  )
);

create policy "lesson_records_insert_own_or_school_admin"
on public.lesson_records for insert to authenticated
with check (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and teacher_id = (select public.current_teacher_id())
  )
);

create policy "lesson_records_update_own_or_school_admin"
on public.lesson_records for update to authenticated
using (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and teacher_id = (select public.current_teacher_id())
  )
)
with check (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and teacher_id = (select public.current_teacher_id())
  )
);

create policy "lesson_records_delete_own_or_school_admin"
on public.lesson_records for delete to authenticated
using (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and teacher_id = (select public.current_teacher_id())
  )
);
