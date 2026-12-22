-- wave449 (21/12/26): info@ intake. An email sent to info@ gets an automatic reply and is forwarded to the right managers
-- (edge function info-intake). The Hub's own notification for an info@ email waits until info-intake has routed it.

alter table public.hub_mail add column if not exists intake jsonb;
comment on column public.hub_mail.intake is 'wave449: what info-intake did with an email sent to info@ (category, who it was forwarded to, whether the automatic reply went out). Null until it has run. Written by the info-intake edge function only; staff read it with the row.';

create or replace function public.wa449_intake_live(p_created timestamptz) returns boolean
language plpgsql stable security definer set search_path to '' as $$
declare v jsonb;
begin
  select value::jsonb into v from public.app_config where key = 'mail_info_intake';
  return coalesce((v ->> 'on')::boolean, false) and p_created >= (v ->> 'since')::timestamptz;
exception when others then
  return false;
end $$;
comment on function public.wa449_intake_live(timestamptz) is 'wave449: whether info@ intake (app_config mail_info_intake) is on for an email created at this time. Internal: the hub_mail triggers.';
revoke execute on function public.wa449_intake_live(timestamptz) from public, anon, authenticated;

create or replace function public.trg_wa123_mail_filed() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare v_live boolean := false;
begin
  if new.mailbox = 'info' then v_live := public.wa449_intake_live(new.created_at); end if;
  if new.status = 'filed' and new.department is not null and coalesce(new.kind, '') not in ('noise', 'meeting_summary')
     and coalesce(new.gmail_id, '') not like 'test-%'
     and not (v_live and new.intake is null)                                                         -- wave449: waits for info-intake
     and not (v_live and old.intake is null and coalesce(new.intake ->> 'quiet', '') = 'true')       -- wave449: pitches and system mail, filed quietly
     and ((old.status is distinct from 'filed') or (old.department is distinct from new.department)
          or (v_live and old.intake is null and new.intake is not null)) then
    begin
      perform public.call_edge('team-inbox', jsonb_build_object('event', 'mail_filed', 'mail_id', new.id));
    exception when others then null;
    end;
  end if;
  return new;
end $$;

create or replace function public.wa430_mail_after() returns trigger
language plpgsql security definer set search_path to '' as $$
declare v_live boolean := false;
begin
  begin
    if new.mailbox = 'info' then v_live := public.wa449_intake_live(new.created_at); end if;
    if new.lane = 'update' and new.status = 'filed' and new.department is not null
       and coalesce(new.kind, '') not in ('noise', 'meeting_summary') and coalesce(new.filed ->> 'type', '') <> 'inbox'
       and coalesce(new.team_state, 'open') = 'open' and coalesce(new.gmail_id, '') not like 'test-%'
       and not (v_live and new.intake is null)                                                       -- wave449: waits for info-intake
       and not (v_live and coalesce(new.intake ->> 'quiet', '') = 'true' and (tg_op = 'INSERT' or old.intake is null))
       and (tg_op = 'INSERT' or old.status is distinct from new.status or old.department is distinct from new.department or old.lane is distinct from new.lane
            or (v_live and old.intake is null and new.intake is not null)) then
      perform public.wa430_notice_fill('m', new.id, new.department, new.assignee, new.assignee_email);
    elsif tg_op = 'UPDATE' and new.lane = 'request' and old.lane = 'update' then
      delete from public.wa430_notices where kind = 'm' and item_id = new.id and viewed_at is null;
    end if;
  exception when others then null;   -- a notification never stops an email from being filed
  end;
  return new;
end $$;

-- preview results (temporary: the hourly sweep drops it once idle for a day)
create table if not exists public.wa_tmp_info_preview (mail_id bigint primary key, result jsonb, at timestamptz default now());
alter table public.wa_tmp_info_preview enable row level security;
grant all on public.wa_tmp_info_preview to service_role;
comment on table public.wa_tmp_info_preview is 'wave449 (temporary): what info-intake would do with past info@ emails; written by its preview action, read by the release check only.';
