create or replace function public.complete_teacher_lesson(
  p_lesson_plan_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_school_id uuid;
  caller_teacher_id uuid;
  target_lesson public.lesson_plans%rowtype;
begin
  caller_school_id := (select public.current_school_id());
  caller_teacher_id := (select public.current_teacher_id());

  if (select public.current_role_name()) is distinct from 'teacher'
    or caller_school_id is null
    or caller_teacher_id is null then
    raise exception using message = 'Only a signed-in teacher can complete a lesson.';
  end if;

  select lp.*
  into target_lesson
  from public.lesson_plans as lp
  where lp.id = p_lesson_plan_id
    and lp.school_id = caller_school_id
    and lp.teacher_id = caller_teacher_id
  for update;

  if not found then
    raise exception using message = 'This lesson is not available to your teacher account.';
  end if;

  perform 1
  from public.classes as c
  where c.id = target_lesson.class_id
    and c.school_id = caller_school_id
    and c.teacher_id = caller_teacher_id
  for update;

  if not found then
    raise exception using message = 'This class is no longer assigned to your teacher account.';
  end if;

  if target_lesson.status = 'completed' then
    if not exists (
      select 1
      from public.lesson_records as lr
      where lr.lesson_plan_id = target_lesson.id
        and lr.school_id = caller_school_id
        and lr.teacher_id = caller_teacher_id
    ) then
      insert into public.lesson_records (
        lesson_plan_id,
        school_id,
        teacher_id,
        class_id,
        completion_status
      ) values (
        target_lesson.id,
        caller_school_id,
        caller_teacher_id,
        target_lesson.class_id,
        'completed'
      );
    end if;
    return;
  end if;

  if target_lesson.status <> 'approved' then
    raise exception using message = 'Only approved lessons can be marked as completed.';
  end if;

  if not exists (
    select 1
    from public.lesson_records as lr
    where lr.lesson_plan_id = target_lesson.id
      and lr.school_id = caller_school_id
      and lr.teacher_id = caller_teacher_id
  ) then
    insert into public.lesson_records (
      lesson_plan_id,
      school_id,
      teacher_id,
      class_id,
      completion_status
    ) values (
      target_lesson.id,
      caller_school_id,
      caller_teacher_id,
      target_lesson.class_id,
      'completed'
    );
  end if;

  update public.lesson_plans
  set status = 'completed'
  where id = target_lesson.id
    and school_id = caller_school_id
    and teacher_id = caller_teacher_id
    and status = 'approved';

  if not found then
    raise exception using message = 'The lesson status changed before it could be completed. Refresh and try again.';
  end if;
end;
$$;

revoke all on function public.complete_teacher_lesson(uuid) from public, anon;
grant execute on function public.complete_teacher_lesson(uuid) to authenticated;

drop policy if exists "lesson_plans_insert_own_or_school_admin" on public.lesson_plans;
drop policy if exists "lesson_plans_update_own_or_school_admin" on public.lesson_plans;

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
    and status in ('draft', 'approved')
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
    and status <> 'completed'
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
    and status in ('draft', 'approved')
    and exists (
      select 1
      from public.classes as c
      where c.id = lesson_plans.class_id
        and c.school_id = lesson_plans.school_id
        and c.teacher_id = (select public.current_teacher_id())
    )
  )
);

drop policy if exists "lesson_records_insert_own_or_school_admin" on public.lesson_records;
drop policy if exists "lesson_records_update_own_or_school_admin" on public.lesson_records;
drop policy if exists "lesson_records_delete_own_or_school_admin" on public.lesson_records;

create policy "lesson_records_insert_own_or_school_admin"
on public.lesson_records for insert to authenticated
with check (
  school_id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
);

create policy "lesson_records_update_own_or_school_admin"
on public.lesson_records for update to authenticated
using (
  school_id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
)
with check (
  school_id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
);

create policy "lesson_records_delete_own_or_school_admin"
on public.lesson_records for delete to authenticated
using (
  school_id = (select public.current_school_id())
  and (select public.current_role_name()) = 'admin'
);
