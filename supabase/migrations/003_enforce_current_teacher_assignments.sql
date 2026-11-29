alter table public.classes enable row level security;
alter table public.lesson_plans enable row level security;
alter table public.lesson_records enable row level security;

drop policy if exists "classes_select_assigned_or_school_admin" on public.classes;
drop policy if exists "classes_insert_school_admin" on public.classes;
drop policy if exists "classes_update_school_admin" on public.classes;
drop policy if exists "classes_delete_school_admin" on public.classes;

create policy "classes_select_assigned_or_school_admin"
on public.classes for select to authenticated
using (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'teacher'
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

drop policy if exists "lesson_plans_select_own_or_school_admin" on public.lesson_plans;
drop policy if exists "lesson_plans_insert_own_or_school_admin" on public.lesson_plans;
drop policy if exists "lesson_plans_update_own_or_school_admin" on public.lesson_plans;
drop policy if exists "lesson_plans_delete_own_or_school_admin" on public.lesson_plans;

create policy "lesson_plans_select_own_or_school_admin"
on public.lesson_plans for select to authenticated
using (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'teacher'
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

create policy "lesson_plans_insert_own_or_school_admin"
on public.lesson_plans for insert to authenticated
with check (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'teacher'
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
    and (select public.current_role_name()) = 'teacher'
    and teacher_id = (select public.current_teacher_id())
    and exists (
      select 1
      from public.classes as c
      where c.id = lesson_plans.class_id
        and c.school_id = lesson_plans.school_id
        and c.teacher_id = (select public.current_teacher_id())
    )
  )
)
with check (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'teacher'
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

create policy "lesson_plans_delete_own_or_school_admin"
on public.lesson_plans for delete to authenticated
using (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'teacher'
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

drop policy if exists "lesson_records_select_own_or_school_admin" on public.lesson_records;
drop policy if exists "lesson_records_insert_own_or_school_admin" on public.lesson_records;
drop policy if exists "lesson_records_update_own_or_school_admin" on public.lesson_records;
drop policy if exists "lesson_records_delete_own_or_school_admin" on public.lesson_records;

create policy "lesson_records_select_own_or_school_admin"
on public.lesson_records for select to authenticated
using (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'teacher'
    and teacher_id = (select public.current_teacher_id())
    and exists (
      select 1
      from public.classes as c
      where c.id = lesson_records.class_id
        and c.school_id = lesson_records.school_id
        and c.teacher_id = (select public.current_teacher_id())
    )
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
    and (select public.current_role_name()) = 'teacher'
    and teacher_id = (select public.current_teacher_id())
    and exists (
      select 1
      from public.classes as c
      where c.id = lesson_records.class_id
        and c.school_id = lesson_records.school_id
        and c.teacher_id = (select public.current_teacher_id())
    )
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
    and (select public.current_role_name()) = 'teacher'
    and teacher_id = (select public.current_teacher_id())
    and exists (
      select 1
      from public.classes as c
      where c.id = lesson_records.class_id
        and c.school_id = lesson_records.school_id
        and c.teacher_id = (select public.current_teacher_id())
    )
  )
)
with check (
  (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'admin'
  )
  or (
    school_id = (select public.current_school_id())
    and (select public.current_role_name()) = 'teacher'
    and teacher_id = (select public.current_teacher_id())
    and exists (
      select 1
      from public.classes as c
      where c.id = lesson_records.class_id
        and c.school_id = lesson_records.school_id
        and c.teacher_id = (select public.current_teacher_id())
    )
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
    and (select public.current_role_name()) = 'teacher'
    and teacher_id = (select public.current_teacher_id())
    and exists (
      select 1
      from public.classes as c
      where c.id = lesson_records.class_id
        and c.school_id = lesson_records.school_id
        and c.teacher_id = (select public.current_teacher_id())
    )
  )
);
