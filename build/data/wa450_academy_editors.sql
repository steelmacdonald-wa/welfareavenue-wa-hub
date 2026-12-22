-- wave450 (22/12/26): the HR team keeps the Avenue Academy up to date, and the locked Kommodo video is retired.
-- Run after build/data/wa450_gate.sql (the page). Nothing here changes the schema.

-- 1. Training 172 "Setting up a volunteering event on the website": its only content was a Kommodo recording that its
--    owner (an old account, "Michael") locked; nobody at WA can unlock it. Retired, as the page's Retire it does.
update public.trainings set active = false, updated_at = now() where id = 172 and active;
insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
values ('training', '172', 'active', 'true', 'false: retired, its Kommodo recording is locked by an account WA no longer has (Rania, 22/12/26)', 'Claude (Steel, 22/12/26)');

-- 2. Its two running assignments (Role training, 60 days: Adelina 27, Suro 32) end the way academy_assign_end ends one:
--    rows nobody started go, started ones keep their progress without a due date. Both keep their other role training (58).
update public.academy_assignments set active = false, ended_at = now(), ended_by = 'Claude (Steel, 22/12/26)' where id in (27, 32) and active;
delete from public.training_progress where assignment_id in (27, 32) and status = 'assigned' and started_at is null and coalesce(pct, 0) = 0;
update public.training_progress set assignment_id = null, due_date = null where assignment_id in (27, 32);
insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
select 'academy_assignment', x::text, 'stopped', null, 'training 172 retired (locked video)', 'Claude (Steel, 22/12/26)' from unnest(array[27, 32]) x;

-- 3. The HR access profile says what its people can now do.
update public.hub_access_profiles
set can = can || to_jsonb('Keep the Avenue Academy up to date: Add a training at the top, or open any training and press Edit to fix its link, wording or Learning Avenue, or Retire it'::text),
    updated_by = 'Claude (Steel, 22/12/26)', updated_at = now()
where key = 'hr' and not (can::text ilike '%Keep the Avenue Academy up to date%');

-- 4. Hub module 7 (training 45) says it too. updated_at is kept, so nobody is asked to read it again.
update public.trainings
set description = replace(description,
  E'HR and leaders assign trainings to everyone, a team or a few people.\n',
  E'HR and leaders assign trainings to everyone, a team or a few people.\n- **HR and leaders keep the Academy up to date:** Add a training at the top, or open any training and press Edit to fix its link, wording or Learning Avenue. A training that is out of date: Edit, then Retire it.\n')
where id = 45 and description not like '%keep the Academy up to date%';
