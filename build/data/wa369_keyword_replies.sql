-- wave369 (06/12/26): keyword replies in the Content Studio (comment a keyword on Instagram, get the link by direct message).
-- Steel, 06/12/26, after reading a guide that named FewChat (a self-hosted ManyChat): "Okay set up FewChat in content studio".
-- Built on the Hub's own Meta app instead of a second install with its own contact list: meta-events already hears every
-- Instagram comment, and social-flows (new) answers the ones that carry a flow's keyword with Instagram's private reply
-- (one direct message per comment, within 7 days of it).
-- Steel's standing rule (17/11/26): nothing goes out from the Hub unless a person chooses it. So: Sending starts Off, every
-- flow starts off, and only a marketing lead or an admin turns either on (wa225_publisher, checked inside).

create table if not exists public.social_flows (
  id bigserial primary key,
  name text not null check (length(btrim(name)) between 2 and 80),
  platform text not null default 'instagram' check (platform in ('instagram')),
  keywords text[] not null check (cardinality(keywords) between 1 and 10),
  match text not null default 'word' check (match in ('word', 'exact')),
  media_external_id text,
  media_label text,
  dm_text text not null check (length(btrim(dm_text)) between 5 and 900),
  public_reply text check (public_reply is null or length(btrim(public_reply)) between 2 and 280),
  active boolean not null default false,
  active_since timestamptz,
  archived_at timestamptz,
  created_by text,
  created_at timestamptz not null default now(),
  updated_by text,
  updated_at timestamptz not null default now()
);
comment on table public.social_flows is 'wave369: the Content Studio''s keyword replies (Inbox > Keyword replies). One row is one flow: when someone comments one of its keywords on our Instagram, social-flows sends them dm_text as a private reply (and public_reply under their comment, when set). Written only through wa369_flow_save (the marketing team and admins), wa369_flow_set and wa369_flow_archive (marketing leads and admins); read by the marketing team and admins (wa225_marketing). A flow starts off.';
comment on column public.social_flows.keywords is 'Lower case, no accents, no #. A comment matches when it holds one of them (match = word: as a whole word or phrase anywhere in the comment; exact: the comment is the keyword and nothing else).';
comment on column public.social_flows.media_external_id is 'Instagram''s media id (social_posts.external_id) when the flow answers one post only; null answers every post.';
comment on column public.social_flows.media_label is 'What the page shows for that post (the start of its caption), kept so the list reads without a join.';
comment on column public.social_flows.dm_text is 'The direct message. {handle} becomes the commenter''s @name.';
comment on column public.social_flows.active_since is 'When the flow was last turned on: comments older than this are never answered.';
comment on column public.social_flows.archived_at is 'Set when a lead removes the flow from the list (rows are kept for the history).';

create table if not exists public.social_flow_runs (
  id bigserial primary key,
  flow_id bigint not null references public.social_flows(id) on delete cascade,
  comment_id text not null unique,
  media_external_id text,
  author_handle text,
  keyword text,
  status text not null check (status in ('claimed', 'sent', 'held', 'repeat', 'capped', 'failed')),
  public_replied boolean not null default false,
  error text,
  source text check (source in ('webhook', 'scan')),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index if not exists social_flow_runs_flow_idx on public.social_flow_runs (flow_id, created_at desc);
create index if not exists social_flow_runs_status_idx on public.social_flow_runs (status, created_at desc);
comment on table public.social_flow_runs is 'wave369: one row per Instagram comment that matched a keyword reply (comment_id is unique, so a comment is answered once whatever calls social-flows). status: claimed (being handled), sent (the direct message went), held (Sending is on Test and the commenter is not a test account), repeat (the same person already got this flow''s message in the last 24 hours), capped (over the hourly limit), failed (Meta refused: error says why). Never the comment''s or the message''s text. Written by social-flows (service key) only; read by the marketing team and admins.';
comment on column public.social_flow_runs.author_handle is 'The commenter''s public Instagram name, as on their comment.';
comment on column public.social_flow_runs.source is 'webhook: Meta told the Hub at once (meta-events); scan: found by the 10-minute check of the comments inbox.';

alter table public.social_flows enable row level security;
alter table public.social_flow_runs enable row level security;
drop policy if exists social_flows_read on public.social_flows;
create policy social_flows_read on public.social_flows for select to authenticated using (public.wa225_marketing());
drop policy if exists social_flow_runs_read on public.social_flow_runs;
create policy social_flow_runs_read on public.social_flow_runs for select to authenticated using (public.wa225_marketing());
revoke all on public.social_flows, public.social_flow_runs from anon;
revoke insert, update, delete, truncate on public.social_flows, public.social_flow_runs from authenticated;
grant select on public.social_flows, public.social_flow_runs to authenticated;
revoke all on sequence public.social_flows_id_seq, public.social_flow_runs_id_seq from anon, authenticated;

-- keywords as the function compares them: lower case, accents off, anything but letters and digits is a space
create or replace function public.wa369_norm(p text)
 returns text language sql immutable set search_path to ''
as $f$
  select btrim(regexp_replace(regexp_replace(
    translate(lower(coalesce(p, '')),
      'àáâãäåçèéêëìíîïñòóôõöùúûüýÿœæ',
      'aaaaaaceeeeiiiinooooouuuuyyoa'),
    '[^a-z0-9]+', ' ', 'g'), '\s+', ' ', 'g'));
$f$;
comment on function public.wa369_norm(text) is 'wave369: a keyword or a comment as keyword replies compare them (lower case, French accents off, punctuation and emoji as spaces). social-flows normalises the same way.';

create or replace function public.wa369_flow_save(p jsonb)
 returns jsonb language plpgsql security definer set search_path to ''
as $f$
declare
  me text := public.wa_email();
  v_id bigint := nullif(p->>'id', '')::bigint;
  v_old public.social_flows%rowtype;
  v_keys text[];
  v_name text := btrim(coalesce(p->>'name', ''));
  v_dm text := btrim(coalesce(p->>'dm_text', ''));
  v_pub text := nullif(btrim(coalesce(p->>'public_reply', '')), '');
  v_match text := coalesce(nullif(p->>'match', ''), 'word');
  v_media text := nullif(btrim(coalesce(p->>'media_external_id', '')), '');
  v_label text := nullif(left(btrim(coalesce(p->>'media_label', '')), 120), '');
  v_n int;
begin
  if not public.wa225_marketing() then raise exception 'the marketing team and admins only' using errcode = '42501'; end if;
  select array_agg(k order by ord) into v_keys from (
    select k, min(ord) ord from (
      select public.wa369_norm(x) k, ord from jsonb_array_elements_text(coalesce(p->'keywords', '[]'::jsonb)) with ordinality as t(x, ord)
    ) a where length(k) between 2 and 40 group by k
  ) b;
  if v_keys is null or cardinality(v_keys) < 1 then raise exception 'Add a keyword of at least two letters'; end if;
  if cardinality(v_keys) > 10 then raise exception 'Ten keywords at most'; end if;
  if length(v_name) < 2 or length(v_name) > 80 then raise exception 'Give the flow a name (2 to 80 characters)'; end if;
  if length(v_dm) < 5 then raise exception 'Write the message people receive'; end if;
  if length(v_dm) > 900 then raise exception 'The message stops at 900 characters'; end if;
  if v_pub is not null and length(v_pub) > 280 then raise exception 'The public reply stops at 280 characters'; end if;
  if v_match not in ('word', 'exact') then raise exception 'unknown match'; end if;
  if v_id is null then
    select count(*) into v_n from public.social_flows where archived_at is null;
    if v_n >= 40 then raise exception 'Forty flows at most: archive one first'; end if;
    insert into public.social_flows (name, keywords, match, media_external_id, media_label, dm_text, public_reply, created_by, updated_by)
    values (v_name, v_keys, v_match, v_media, v_label, v_dm, v_pub, me, me) returning id into v_id;
    insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
    values ('social_flow', v_id::text, 'created', null, v_name || ' (' || array_to_string(v_keys, ', ') || ')', me);
  else
    select * into v_old from public.social_flows where id = v_id;
    if v_old.id is null or v_old.archived_at is not null then raise exception 'flow not found'; end if;
    if v_old.active and not public.wa225_publisher() then
      raise exception 'This flow is on: a marketing lead or an admin changes it, or pauses it first' using errcode = '42501';
    end if;
    update public.social_flows set name = v_name, keywords = v_keys, match = v_match, media_external_id = v_media, media_label = v_label,
           dm_text = v_dm, public_reply = v_pub, updated_by = me, updated_at = now() where id = v_id;
    insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
    values ('social_flow', v_id::text, 'edited', array_to_string(v_old.keywords, ', '), v_name || ' (' || array_to_string(v_keys, ', ') || ')', me);
  end if;
  return (select to_jsonb(f) from public.social_flows f where f.id = v_id);
end $f$;
comment on function public.wa369_flow_save(jsonb) is 'wave369: create or edit a keyword reply {id?, name, keywords[], match, media_external_id?, media_label?, dm_text, public_reply?}. The marketing team and admins (wa225_marketing, checked inside); a flow that is on is changed by marketing leads and admins only. Never turns a flow on. A change_log line each. Access: authenticated.';

create or replace function public.wa369_flow_set(p_id bigint, p_active boolean)
 returns jsonb language plpgsql security definer set search_path to ''
as $f$
declare me text := public.wa_email(); v_old public.social_flows%rowtype;
begin
  if not public.wa225_publisher() then raise exception 'A marketing lead or an admin turns a flow on or off' using errcode = '42501'; end if;
  select * into v_old from public.social_flows where id = p_id;
  if v_old.id is null or v_old.archived_at is not null then raise exception 'flow not found'; end if;
  update public.social_flows set active = coalesce(p_active, false),
         active_since = case when coalesce(p_active, false) and not v_old.active then now() else active_since end,
         updated_by = me, updated_at = now() where id = p_id;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('social_flow', p_id::text, 'active', v_old.active::text, coalesce(p_active, false)::text, me);
  return (select to_jsonb(f) from public.social_flows f where f.id = p_id);
end $f$;
comment on function public.wa369_flow_set(bigint, boolean) is 'wave369: turn a keyword reply on or off. Marketing leads and admins only (wa225_publisher, checked inside). Turning it on stamps active_since, so earlier comments are never answered. A change_log line. Access: authenticated.';

create or replace function public.wa369_flow_archive(p_id bigint)
 returns jsonb language plpgsql security definer set search_path to ''
as $f$
declare me text := public.wa_email(); v_name text;
begin
  if not public.wa225_publisher() then raise exception 'A marketing lead or an admin removes a flow' using errcode = '42501'; end if;
  update public.social_flows set active = false, archived_at = now(), updated_by = me, updated_at = now()
   where id = p_id and archived_at is null returning name into v_name;
  if v_name is null then raise exception 'flow not found'; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('social_flow', p_id::text, 'archived', null, v_name, me);
  return jsonb_build_object('id', p_id, 'archived', true);
end $f$;
comment on function public.wa369_flow_archive(bigint) is 'wave369: take a keyword reply off the list (turned off and archived; its history stays). Marketing leads and admins only. Access: authenticated.';

create or replace function public.wa369_flows_mode(p_mode text, p_handles text[] default null, p_cap integer default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $f$
declare
  me text := public.wa_email();
  v_old jsonb;
  v_handles text[];
  v_cap int;
  v_new jsonb;
begin
  if not public.wa225_publisher() then raise exception 'A marketing lead or an admin changes Sending' using errcode = '42501'; end if;
  if p_mode not in ('off', 'test', 'live') then raise exception 'Sending is off, test or live'; end if;
  select value into v_old from public.hub_settings where key = 'studio_flows';
  if p_handles is null then
    select coalesce(array_agg(x), array[]::text[]) into v_handles from jsonb_array_elements_text(coalesce(v_old->'test_handles', '[]'::jsonb)) x;
  else
    select coalesce(array_agg(distinct h), array[]::text[]) into v_handles from (
      select lower(regexp_replace(x, '[^A-Za-z0-9._]', '', 'g')) h from unnest(p_handles) x
    ) a where length(h) between 1 and 30;
  end if;
  if cardinality(v_handles) > 20 then raise exception 'Twenty test accounts at most'; end if;
  v_cap := least(600, greatest(1, coalesce(p_cap, (v_old->>'hourly_cap')::int, 100)));
  v_new := jsonb_build_object('mode', p_mode, 'test_handles', to_jsonb(v_handles), 'hourly_cap', v_cap);
  insert into public.hub_settings (key, value, updated_at, updated_by) values ('studio_flows', v_new, now(), me)
  on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = me;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('studio_settings', 'studio_flows', 'mode', coalesce(v_old->>'mode', 'off'), p_mode || ' (' || cardinality(v_handles) || ' test accounts, ' || v_cap || ' an hour at most)', me);
  return v_new;
end $f$;
comment on function public.wa369_flows_mode(text, text[], integer) is 'wave369: the keyword replies'' Sending switch, kept in hub_settings studio_flows {mode: off | test | live, test_handles[], hourly_cap}. off: nothing is sent or recorded; test: only comments from the test Instagram accounts are answered (the rest are recorded as held); live: every matching comment. Marketing leads and admins only (wa225_publisher, checked inside). A change_log line. Access: authenticated.';

revoke execute on function public.wa369_norm(text) from public, anon;
grant execute on function public.wa369_norm(text) to authenticated, service_role;
revoke execute on function public.wa369_flow_save(jsonb) from public, anon, authenticated;
grant execute on function public.wa369_flow_save(jsonb) to authenticated;
revoke execute on function public.wa369_flow_set(bigint, boolean) from public, anon, authenticated;
grant execute on function public.wa369_flow_set(bigint, boolean) to authenticated;
revoke execute on function public.wa369_flow_archive(bigint) from public, anon, authenticated;
grant execute on function public.wa369_flow_archive(bigint) to authenticated;
revoke execute on function public.wa369_flows_mode(text, text[], integer) from public, anon, authenticated;
grant execute on function public.wa369_flows_mode(text, text[], integer) to authenticated;

-- Sending starts Off
insert into public.hub_settings (key, value, updated_at, updated_by)
values ('studio_flows', '{"mode":"off","test_handles":[],"hourly_cap":100}'::jsonb, now(), 'wave369')
on conflict (key) do nothing;

-- the safety net behind Meta's live alert: every 10 minutes social-flows reads the comments inbox for a keyword it has not
-- answered. With Sending off or no flow on, it reads one setting and stops.
select cron.schedule('wa-social-flows', '4-59/10 * * * *', $c$select public.call_edge('social-flows', '{"action":"scan"}'::jsonb)$c$);
