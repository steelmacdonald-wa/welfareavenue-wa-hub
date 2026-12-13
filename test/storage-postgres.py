#!/usr/bin/env python3
"""Exercise the real migration in a disposable, localhost-only PostgreSQL database.

WA_STORAGE_TEST_DSN must name a localhost database ending in _test.
Uses psql; never reads Hub credentials or production configuration.
"""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from urllib.parse import urlsplit
import uuid

DSN = os.environ.get('WA_STORAGE_TEST_DSN', 'postgresql://postgres@127.0.0.1:55474/wa_storage_test')
url = urlsplit(DSN)
if url.hostname not in ('127.0.0.1', 'localhost') or not url.path.endswith('_test'):
    raise SystemExit('Use a disposable localhost database whose name ends in _test.')
PSQL = shutil.which('psql') or '/opt/homebrew/opt/libpq/bin/psql'
BASE = [PSQL, '-X', DSN, '-v', 'ON_ERROR_STOP=1', '-Atq']
MIGRATION = Path(__file__).resolve().parents[1] / 'build/data/storage_inventory.sql'
USER = '11111111-1111-4111-8111-111111111111'
passed = 0


def quote(value):
    return "'" + str(value).replace("'", "''") + "'"


def sql(statement, ok=True):
    r = subprocess.run(BASE + ['-c', statement], capture_output=True, text=True)
    if ok and r.returncode:
        raise AssertionError(r.stderr)
    if not ok and not r.returncode:
        raise AssertionError('The forbidden operation succeeded: ' + statement[:100])
    return r.stdout.strip()


def session(statement, *, staff=True, page=True, role='authenticated'):
    claims = dict(sub=USER, email='inventory-test@example.invalid', role=role, staff=staff, page=page)
    if page is None:
        del claims['page']   # a profile that has not decided the page: wa_page_ok() is null
    return 'begin;set local role ' + role + ';set local request.jwt.claims=' + quote(json.dumps(claims)) + ';' + statement + ';commit;'


def snapshot(**claims):
    return json.loads(sql(session('select public.storage_snapshot()', **claims)))


def source(item):
    return json.dumps(dict(id=item['id'], name=item['item'], unit=item['unit'], quantity=item['qty_remaining'], code=item['storage_code'], threshold=item['storage_threshold'], location=item['storage_location'], revision=item['storage_revision']))


def request(kind, item=None, **values):
    return dict(kind=kind, request=str(uuid.uuid4()), **(dict(id=item['id'], source=source(item)) if item else {}), **values)


def command(value, **claims):
    return session('select public.storage_commit(' + quote(json.dumps(value)) + '::jsonb)', **claims)


def commit(value):
    return json.loads(sql(command(value)))


def item(item_id):
    return next(row for row in snapshot()['volunteer_inventory'] if row['id'] == item_id)


def create(name='Spoon packs', initial='12', threshold='10'):
    r = commit(request('create', fields=dict(name=name, unit='pack of 50', initial=initial, threshold=threshold, category='Serving', location='Shelf A')))
    return item(r['event']['item_id'])


def check(name, body):
    global passed
    body()
    passed += 1
    print('PASS ' + name, flush=True)


sql('''
drop schema if exists public cascade; create schema public;
create schema if not exists auth;
do $$begin if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
if not exists(select 1 from pg_roles where rolname='anon') then create role anon; end if;end$$;
grant usage on schema public,auth to authenticated,anon;
create or replace function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
create or replace function auth.uid() returns uuid language sql stable as $$select nullif(auth.jwt()->>'sub','')::uuid$$;
create or replace function auth.role() returns text language sql stable as $$select auth.jwt()->>'role'$$;
create or replace function public.is_wa_staff() returns boolean language sql stable as $$select coalesce((auth.jwt()->>'staff')::boolean,false)$$;
create or replace function public.wa_page_ok(text) returns boolean language sql stable as $$select (auth.jwt()->>'page')::boolean$$;
create table public.volunteer_inventory(id bigserial primary key,item text not null,unit text,category text,qty_in text,qty_remaining text,reorder_needed text,sort integer,updated_at timestamptz default now());
create table public.volunteer_events(id bigint primary key);
insert into public.volunteer_events values(42);
insert into public.volunteer_inventory(item,unit,qty_in,qty_remaining) values('Legacy unknown','packs','500',null),('Legacy fractional','kg',null,'2.5');
grant select,insert,update,delete on public.volunteer_inventory to authenticated;
grant usage on sequence public.volunteer_inventory_id_seq to authenticated;
alter table public.volunteer_inventory enable row level security;
create policy inventory_staff on public.volunteer_inventory for all to authenticated using(public.is_wa_staff()) with check(public.is_wa_staff());
grant select on public.volunteer_inventory to anon;
create policy inventory_old_public on public.volunteer_inventory for select to anon using(true);
''')
r = subprocess.run(BASE, input=MIGRATION.read_text(), text=True, capture_output=True)
assert not r.returncode, r.stderr
if '--seed' in sys.argv:
    create('Spoon packs', '12', '10'); create('Fork packs', '4', '8'); create('Glove boxes', '0', '3')
    print('Fictional inventory seeded in the localhost test database')
    raise SystemExit(0)

check('migration applies to existing inventory', lambda: snapshot())


def access():
    for identity in [dict(staff=False), dict(page=False), dict(role='anon')]:
        sql(session('select public.storage_snapshot()', **identity), ok=False)
        sql(command(request('create', fields={}), **identity), ok=False)
    assert sql(session('select count(*) from public.volunteer_inventory',page=False)) == '0'
    assert sql(session('select count(*) from public.volunteer_inventory',role='anon')) == '0'
check('anonymous, board and unrelated-page users cannot read or mutate stock', access)


def undecided():
    # The Hub's own rule: a staff member whose profile has not decided the page follows the built-in gate.
    assert snapshot(page=None)['can_write'] is True
    assert int(sql(session('select count(*) from public.volunteer_inventory', page=None))) > 0
    sql(session('select public.storage_snapshot()', page=None, staff=False), ok=False)
check('staff whose profile leaves the page undecided keep the inventory, as on other Hub pages', undecided)

spoons = create()
check('new items receive a ten-digit code and opening-stock receipt', lambda: (
    (_ for _ in ()).throw(AssertionError()) if not (len(spoons['storage_code']) == 10 and spoons['storage_code'].isdigit() and spoons['qty_remaining'] == 12) else None))

take = request('take', spoons, quantity='3', note='Sunday kit', event_id=42)
first = commit(take)
assert first['event']['before'] == 12 and first['event']['after'] == 9
assert any(a['item_id']==spoons['id'] for a in first['snapshot']['alerts']), 'The transaction response must include its new alert'
assert first['event']['by'] == 'inventory-test@example.invalid' and first['event']['event_id'] == '42'
check('take three packs records 12 to 9 and the server-derived actor', lambda: None)
assert any(a['item_id'] == spoons['id'] and a['reason'] == 'low' for a in snapshot()['alerts'])
check('below-threshold changes open a persistent alert', lambda: None)
again = commit(take)
assert again['changed'] is False and item(spoons['id'])['qty_remaining'] == 9
assert len([e for e in snapshot()['storage_movements'] if e['request'] == take['request']]) == 1
check('retry returns the original receipt without repeating a withdrawal', lambda: None)
sql(command(dict(take, quantity='2')), ok=False)
check('reusing a request ID with different contents is rejected', lambda: None)

for qty in ['0', '-1', '1.5', '1000001', 'x', '']:
    sql(command(request('take', item(spoons['id']), quantity=qty)), ok=False)
sql(command(request('take', item(spoons['id']), quantity='10')), ok=False)
assert item(spoons['id'])['qty_remaining'] == 9
check('invalid quantities and insufficient stock leave stock unchanged', lambda: None)
sql(command(request('add', spoons, quantity='1')), ok=False)
check('a stale source cannot overwrite another coordinator’s change', lambda: None)
commit(request('add', item(spoons['id']), quantity='1'))
assert item(spoons['id'])['qty_remaining'] == 10 and not any(a['item_id'] == spoons['id'] for a in snapshot()['alerts'])
check('restock clears the alert at the exact threshold', lambda: None)

commit(request('settings', item(spoons['id']), fields=dict(name='Spoon packs', location='Shelf B', threshold='11')))
assert any(a['item_id'] == spoons['id'] for a in snapshot()['alerts'])
commit(request('settings', item(spoons['id']), fields=dict(name='Spoon packs', location='Shelf B', threshold='')))
assert not any(a['item_id'] == spoons['id'] for a in snapshot()['alerts'])
check('threshold changes raise or disable the item’s low-stock alert', lambda: None)
sql(command(request('count', item(spoons['id']), quantity='0', note='')), ok=False)
zero = commit(request('count', item(spoons['id']), quantity='0', note='Counted all packs on Shelf B'))
assert any(a['item_id'] == spoons['id'] and a['reason'] == 'out' for a in snapshot()['alerts'])
check('physical counts require a source; zero raises out-of-stock even with cutoff off', lambda: None)
commit(request('undo', item(spoons['id']), event=zero['event']['id']))
assert item(spoons['id'])['qty_remaining'] == 10
sql(command(request('undo', item(spoons['id']), event=zero['event']['id'])), ok=False)
check('Undo appends a reversal and refuses an already superseded movement', lambda: None)
unknown = next(r for r in snapshot()['volunteer_inventory'] if r['item'] == 'Legacy unknown')
assert unknown['qty_remaining'] is None and unknown['qty_in'] == '500'
sql(command(request('take', unknown, quantity='1')), ok=False)
commit(request('count', unknown, quantity='5', note='Physical count of the storage shelf'))
check('legacy In values are not inferred as current stock; unknown needs a physical count', lambda: None)
sql(command(request('create', fields=dict(name=' SPOON PACKS ',unit='PACK OF 50',initial='1',threshold='',category='',location=''))), ok=False)
check('duplicate item types are rejected without assigning another label', lambda: None)
sql(session("update public.volunteer_inventory set storage_code='9999999999' where id=" + str(spoons['id'])), ok=False)
sql(session("update public.volunteer_inventory set unit='individual spoons' where id=" + str(spoons['id'])), ok=False)
check('printed identity and an established recorded unit cannot be reassigned', lambda: None)
for table in ['storage_activity', 'storage_alerts']:
    sql(session('delete from public.' + table), ok=False)
    sql(session('update public.' + table + ' set item_id=item_id'), ok=False)
check('clients cannot edit or delete the movement ledger and alert records', lambda: None)
old = item(spoons['id'])
sql(session("update public.volunteer_inventory set qty_remaining='9' where id=" + str(spoons['id'])),ok=False)
assert item(spoons['id'])['qty_remaining'] == old['qty_remaining']
check('direct legacy quantity writes cannot bypass the movement transaction',lambda:None)
sql(session("update public.volunteer_inventory set storage_location='Shelf C' where id=" + str(spoons['id'])))
assert item(spoons['id'])['storage_revision'] == old['storage_revision'] + 1
assert snapshot()['storage_movements'][-1]['kind'] == 'legacy'
sql(command(request('take', old, quantity='1')), ok=False)
check('legacy metadata edits advance the version and invalidate stale stock entries', lambda: None)

def concurrent(requests):
    workers = [subprocess.Popen(BASE + ['-c', command(value)], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True) for value in requests]
    return [(p.communicate(), p.returncode) for p in workers]

shared = create('Concurrent packs', initial='10', threshold='4')
results = concurrent([request('take', shared, quantity='7'), request('take', shared, quantity='7')])
assert sorted(code for _, code in results) == [0, 1] and item(shared['id'])['qty_remaining'] == 3, results
check('simultaneous withdrawals serialize: one saves, one conflicts, no oversell', lambda: None)
same_create = request('create', fields=dict(name='Concurrent duplicate',unit='packs',initial='8',threshold='2',category='',location=''))
results = concurrent([same_create, same_create])
assert all(code == 0 for _, code in results), results
assert sorted(json.loads(out[0])['changed'] for out, _ in results) == [False, True]
assert len([r for r in snapshot()['volunteer_inventory'] if r['item'] == 'Concurrent duplicate']) == 1
check('simultaneous creation retries produce one item and one opening receipt', lambda: None)
codes = {i['id']: i['storage_code'] for i in snapshot()['volunteer_inventory']}
r = subprocess.run(BASE, input=MIGRATION.read_text(), text=True, capture_output=True)
assert not r.returncode, r.stderr
assert codes == {i['id']: i['storage_code'] for i in snapshot()['volunteer_inventory']}
check('reapplying the migration preserves printed codes and stock', lambda: None)
old=item(spoons['id'])
sql("alter table public.storage_activity add constraint test_ledger_failure check(receipt->>'kind'<>'take') not valid")
sql(command(request('take',old,quantity='1')),ok=False)
assert item(spoons['id'])==old
sql('alter table public.storage_activity drop constraint test_ledger_failure')
check('a ledger-write failure rolls back the stock quantity and revision together',lambda:None)
assert int(sql(session('select public.storage_alert_count()')))==len(snapshot()['alerts'])
check('the Hub alert badge counts the same persistent active alerts',lambda:None)

print(f'{passed} PostgreSQL checks passed')
