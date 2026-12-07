-- wave366 (06/12/26): the fundraising event page. One read for everything an event holds outside its own row
-- (money by campaign, forms, volunteers, link pages) and one checked way to link or unlink a piece.
-- Nothing is copied: gifts stay in crm_donations, forms in crm_forms, shifts in volunteer_events, link pages in link_pages.
-- Undo: drop function public.wa366_event(bigint); drop function public.wa366_link(bigint, text, bigint, boolean);
--       drop function public.wa366_form_peek(bigint);

create or replace function public.wa366_event(p_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_staff boolean := public.is_wa_staff();
  v_board boolean := public.is_board_viewer();
  v_money jsonb; v_camps jsonb; v_kind jsonb; v_forms jsonb; v_vol jsonb; v_links jsonb; v_slug text[];
begin
  if not (v_staff or v_board) then raise exception 'The team and the board only'; end if;
  if not exists (select 1 from public.fund_events where id = p_id) then raise exception 'No such event'; end if;

  -- money: the gifts on the campaigns ticked for this event (wa_campaigns.fund_event_id), however each gift arrived.
  -- Gifts in kind are counted as items below, never as dollars.
  with g as (
    select d.*, case when d.method is not null then d.method when d.platform in ('stripe', 'keela') then 'online' else 'other' end as how
      from public.crm_donations d join public.wa_campaigns w on w.id = d.campaign_id
     where w.fund_event_id = p_id and d.kind <> 'in_kind' and d.amount > coalesce(d.refunded_amount, 0)
  )
  select jsonb_build_object(
    'raised', coalesce((select round(sum(amount - coalesce(refunded_amount, 0)), 2) from g), 0),
    'gifts', (select count(*) from g),
    'donors', (select count(distinct contact_id) + count(*) filter (where contact_id is null) from g),
    'last_at', (select max(donated_at) from g),
    'by_method', coalesce((select jsonb_agg(jsonb_build_object('how', how, 'n', n, 'total', total) order by total desc)
                  from (select how, count(*) n, round(sum(amount - coalesce(refunded_amount, 0)), 2) total from g group by how) x), '[]'),
    'latest', coalesce((select jsonb_agg(jsonb_build_object('at', donated_at, 'how', how, 'kind', kind, 'amount', round(amount - coalesce(refunded_amount, 0), 2)) order by donated_at desc)
                  from (select * from g order by donated_at desc limit 5) y), '[]')
  ) into v_money;

  select array_agg(lower(w.donate_key)) into v_slug from public.wa_campaigns w where w.fund_event_id = p_id and w.donate_key is not null;
  select jsonb_build_object(
    'items_in', coalesce((select sum(c.quantity) from public.campaign_gifts c where c.slug = any (coalesce(v_slug, '{}')) and (c.status = 'received' or c.confirmed_at is not null)), 0),
    'items_all', coalesce((select sum(c.quantity) from public.campaign_gifts c where c.slug = any (coalesce(v_slug, '{}'))), 0)
  ) into v_kind;

  if not v_staff then   -- the board reads the totals only
    return jsonb_build_object('staff', false, 'money', v_money, 'in_kind', v_kind);
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name, 'type', w.type, 'year', w.year, 'status', w.status, 'donate_key', w.donate_key,
           'on', w.fund_event_id = p_id,
           'other_event', (select e.title from public.fund_events e where e.id = w.fund_event_id and w.fund_event_id <> p_id),
           'raised', (select coalesce(round(sum(d.amount - coalesce(d.refunded_amount, 0)), 2), 0) from public.crm_donations d where d.campaign_id = w.id and d.kind <> 'in_kind'),
           'gifts', (select count(*) from public.crm_donations d where d.campaign_id = w.id and d.kind <> 'in_kind'))
         order by (w.fund_event_id = p_id) desc nulls last, (w.status = 'done'), w.year desc nulls last, w.name), '[]')
    into v_camps from public.wa_campaigns w where w.status <> 'archived';

  select jsonb_build_object(
    'linked', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'slug', f.slug, 'title', f.title, 'lang', f.lang, 'status', f.status, 'purpose', f.purpose,
                 'n', (select count(*) from public.crm_form_submissions s where s.form_id = f.id and not coalesce(s.is_test, false)),
                 'week', (select count(*) from public.crm_form_submissions s where s.form_id = f.id and not coalesce(s.is_test, false) and s.created_at > now() - interval '7 days'))
                 order by f.purpose, f.title, f.lang) from public.crm_forms f where f.settings ->> 'fund_event_id' = p_id::text), '[]'),
    'other', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'title', f.title, 'lang', f.lang, 'status', f.status) order by f.title)
                 from public.crm_forms f where coalesce(f.settings ->> 'fund_event_id', '') = '' and f.status in ('draft', 'published')), '[]')
  ) into v_forms;

  select jsonb_build_object(
    'roles', coalesce((select jsonb_agg(jsonb_build_object('name', o.name, 'spots', o.spots) order by o.sort, o.id) from public.fund_event_roles o where o.fund_event_id = p_id and o.retired_at is null), '[]'),
    'shifts', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'title', s.title, 'event_date', s.event_date, 'start_time', s.start_time, 'location', s.location, 'kind', s.kind,
                 'people', (select count(*) from public.event_roster t where t.event_id = s.id))
                 order by s.event_date, s.start_time) from public.volunteer_events s where s.fund_event_id = p_id and s.status <> 'cancelled'), '[]'),
    'other_shifts', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'title', coalesce(s.title, s.code), 'event_date', s.event_date, 'kind', s.kind) order by s.event_date)
                 from public.volunteer_events s where s.fund_event_id is null and s.status <> 'cancelled' and s.kind <> 'service' and s.event_date >= current_date - 30), '[]'),
    'applied', (select count(*) from public.volunteer_applications a where a.fund_event_id = p_id),
    'by_status', coalesce((select jsonb_object_agg(status, n) from (select a.status, count(*) n from public.volunteer_applications a where a.fund_event_id = p_id group by a.status) z), '{}')
  ) into v_vol;

  select jsonb_build_object(
    'linked', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'slug', p.slug, 'title', p.title, 'status', p.status,
                 'views', (select count(*) from public.link_page_events e where e.page_id = p.id and e.kind = 'view' and not coalesce(e.is_test, false) and e.at > now() - interval '30 days'),
                 'visitors', (select count(distinct e.visitor) from public.link_page_events e where e.page_id = p.id and e.kind = 'view' and not coalesce(e.is_test, false) and e.at > now() - interval '30 days'),
                 'clicks', (select count(*) from public.link_page_events e where e.page_id = p.id and e.kind = 'click' and not coalesce(e.is_test, false) and e.at > now() - interval '30 days'),
                 'sources', coalesce((select jsonb_agg(jsonb_build_object('src', src, 'n', n) order by n desc) from (select coalesce(nullif(e.src, ''), 'direct') src, count(*) n from public.link_page_events e
                               where e.page_id = p.id and e.kind = 'view' and not coalesce(e.is_test, false) and e.at > now() - interval '30 days' group by 1 order by 2 desc limit 4) q), '[]'))
                 order by p.title) from public.link_pages p where p.settings ->> 'fund_event_id' = p_id::text), '[]'),
    'other', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'slug', p.slug, 'title', p.title, 'status', p.status) order by p.title)
                 from public.link_pages p where coalesce(p.settings ->> 'fund_event_id', '') = ''), '[]')
  ) into v_links;

  return jsonb_build_object('staff', true, 'crm', coalesce(public.wa_page_ok('crm'), true), 'money', v_money, 'in_kind', v_kind,
                            'campaigns', v_camps, 'forms', v_forms, 'volunteers', v_vol, 'links', v_links);
end $$;
comment on function public.wa366_event(bigint) is
  'wave366: everything a fundraising event holds outside fund_events, for its page in the Fundraising app. Staff read all of it; board viewers the money totals only. No donor names: gifts are opened in the CRM.';

create or replace function public.wa366_link(p_event bigint, p_kind text, p_ref bigint, p_on boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_by text := public.wa309_by(); v_n int := 0;
begin
  if not public.is_wa_staff() then raise exception 'Staff only'; end if;
  if not exists (select 1 from public.fund_events where id = p_event) then raise exception 'No such event'; end if;
  if p_kind = 'campaign' then
    if p_on then update public.wa_campaigns set fund_event_id = p_event, updated_at = now(), updated_by = v_by where id = p_ref;
    else update public.wa_campaigns set fund_event_id = null, updated_at = now(), updated_by = v_by where id = p_ref and fund_event_id = p_event; end if;
    get diagnostics v_n = row_count;
  elsif p_kind = 'form' then
    perform public.wa309_form_link(p_ref, case when p_on then p_event end); v_n := 1;
  elsif p_kind = 'shift' then
    if p_on then update public.volunteer_events set fund_event_id = p_event where id = p_ref;
    else update public.volunteer_events set fund_event_id = null where id = p_ref and fund_event_id = p_event; end if;
    get diagnostics v_n = row_count;
  elsif p_kind = 'linkpage' then
    if p_on then update public.link_pages set settings = coalesce(settings, '{}') || jsonb_build_object('fund_event_id', p_event) where id = p_ref;
    else update public.link_pages set settings = coalesce(settings, '{}') - 'fund_event_id' where id = p_ref and settings ->> 'fund_event_id' = p_event::text; end if;
    get diagnostics v_n = row_count;
  else
    raise exception 'Unknown kind';
  end if;
  if v_n = 0 then raise exception 'Nothing to change'; end if;
  if p_kind <> 'form' then   -- wa309_form_link writes its own line
    insert into public.change_log (entity_type, entity_id, field, new_value, changed_by)
    values ('fund_event', p_event::text, p_kind, case when p_on then 'linked ' else 'unlinked ' end || p_ref, v_by);
  end if;
  return jsonb_build_object('ok', true);
end $$;
comment on function public.wa366_link(bigint, text, bigint, boolean) is
  'wave366: link or unlink a campaign, a form, a volunteer shift or a link page to a fundraising event (staff; one change_log line each). Links are the existing columns: wa_campaigns.fund_event_id, crm_forms.settings.fund_event_id, volunteer_events.fund_event_id, link_pages.settings.fund_event_id.';

create or replace function public.wa366_form_peek(p_form bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_wa_staff() or not coalesce(public.wa_page_ok('crm'), true) then raise exception 'For people with the CRM'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('at', x.created_at, 'name', x.name, 'picked', x.picked) order by x.created_at desc) from (
    select s.created_at,
           coalesce((select nullif(btrim(c.full_name), '') from public.crm_contacts c where c.id = s.contact_id), 'Someone') as name,
           (select left(d ->> 'value', 90) from jsonb_array_elements(case when jsonb_typeof(s.display) = 'array' then s.display else '[]'::jsonb end) with ordinality t(d, o)
             where lower(d ->> 'label') !~ '(name|nom|email|courriel|phone|t.l.phone)' and coalesce(d ->> 'value', '') <> '' order by o limit 1) as picked
      from public.crm_form_submissions s where s.form_id = p_form and not coalesce(s.is_test, false) order by s.created_at desc limit 5) x), '[]');
end $$;
comment on function public.wa366_form_peek(bigint) is
  'wave366: the five latest answers to a form at a glance (the person, the date, their first answer after the contact questions), for the event page. People with the CRM page only; every answer stays in the CRM.';

revoke all on function public.wa366_event(bigint), public.wa366_link(bigint, text, bigint, boolean), public.wa366_form_peek(bigint) from public, anon;
grant execute on function public.wa366_event(bigint), public.wa366_link(bigint, text, bigint, boolean), public.wa366_form_peek(bigint) to authenticated;

-- the cards on #fundevents: one row per event
create or replace function public.wa366_list()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_staff boolean := public.is_wa_staff();
begin
  if not (v_staff or public.is_board_viewer()) then raise exception 'The team and the board only'; end if;
  return coalesce((select jsonb_object_agg(e.id::text, jsonb_build_object(
      'raised', (select coalesce(round(sum(d.amount - coalesce(d.refunded_amount, 0)), 2), 0) from public.crm_donations d join public.wa_campaigns w on w.id = d.campaign_id
                  where w.fund_event_id = e.id and d.kind <> 'in_kind' and d.amount > coalesce(d.refunded_amount, 0)),
      'gifts', (select count(*) from public.crm_donations d join public.wa_campaigns w on w.id = d.campaign_id where w.fund_event_id = e.id and d.kind <> 'in_kind' and d.amount > coalesce(d.refunded_amount, 0)),
      'forms', case when v_staff then (select count(*) from public.crm_forms f where f.settings ->> 'fund_event_id' = e.id::text) end,
      'applied', case when v_staff then (select count(*) from public.volunteer_applications a where a.fund_event_id = e.id) end,
      'shifts', case when v_staff then (select count(*) from public.volunteer_events s where s.fund_event_id = e.id and s.status <> 'cancelled') end))
    from public.fund_events e), '{}');
end $$;
comment on function public.wa366_list() is
  'wave366: per fundraising event, what its card shows on the events page: dollars raised on its ticked campaigns and the number of gifts (staff and board viewers), and for staff its forms, volunteer sign-ups and shifts.';
revoke all on function public.wa366_list() from public, anon;
grant execute on function public.wa366_list() to authenticated;
