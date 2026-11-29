alter table public.classes
  add constraint classes_id_school_id_unique unique (id, school_id);

alter table public.lesson_plans
  drop constraint if exists lesson_plans_class_id_school_id_teacher_id_fkey;

alter table public.lesson_plans
  add constraint lesson_plans_class_school_fkey
  foreign key (class_id, school_id)
  references public.classes (id, school_id)
  on delete cascade;

create or replace function public.assign_class_teacher(
  p_school_id uuid,
  p_class_id uuid,
  p_teacher_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected_rows integer;
begin
  if (select public.current_role_name()) is distinct from 'admin'
    or (select public.current_school_id()) is distinct from p_school_id then
    raise exception using message = 'Only an administrator can change teacher assignments for their school.';
  end if;

  if p_teacher_id is not null and not exists (
    select 1
    from public.teachers as t
    where t.id = p_teacher_id
      and t.school_id = p_school_id
  ) then
    raise exception using message = 'That teacher does not belong to your school.';
  end if;

  if p_class_id is null then
    if p_teacher_id is null then
      raise exception using message = 'A teacher is required to clear an assignment.';
    end if;

    update public.classes
    set teacher_id = null
    where school_id = p_school_id
      and teacher_id = p_teacher_id;
    return;
  end if;

  if not exists (
    select 1
    from public.classes as c
    where c.id = p_class_id
      and c.school_id = p_school_id
  ) then
    raise exception using message = 'That class does not belong to your school.';
  end if;

  if p_teacher_id is not null then
    update public.classes
    set teacher_id = null
    where school_id = p_school_id
      and teacher_id = p_teacher_id
      and id <> p_class_id;
  end if;

  update public.classes
  set teacher_id = p_teacher_id
  where id = p_class_id
    and school_id = p_school_id
    and (p_teacher_id is null or teacher_id is null or teacher_id = p_teacher_id);
  get diagnostics affected_rows = row_count;

  if affected_rows <> 1 then
    raise exception using message = 'That class is already assigned to another teacher. Refresh the list and choose a different class.';
  end if;
end;
$$;

revoke all on function public.assign_class_teacher(uuid, uuid, uuid) from public, anon;
grant execute on function public.assign_class_teacher(uuid, uuid, uuid) to authenticated;
