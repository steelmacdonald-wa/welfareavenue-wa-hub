#!/usr/bin/env python3
"""Build guard (06/12/26): the layering counts may go down, never up.

The 26/09/26 audit counted 338 wrapper layers over the shared functions; by
wave361 startApp alone carried 134. Each new layer makes the next change
harder to check. This guard counts the layers in the assembled page and fails
the build when a count is above its ceiling in ratchet.json.

  python3 check_ratchet.py <built.html>            check (build.sh runs this)
  python3 check_ratchet.py <built.html> --lower    after a clean-up: bring the ceilings down to today's counts
  python3 check_ratchet.py <built.html> --raise "why"   last resort: raise the ceilings, with the reason kept in ratchet.json

New work does not need a new layer: register a page with WA_NAV.register
(onShow), publish an API on window, or edit the wave that owns the code.
See docs/ARCHITECTURE.md, section 5.
"""
import json, os, re, sys, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
CEIL = os.path.join(HERE, 'ratchet.json')

# Shared functions that waves wrap by reassigning them (the audit's most wrapped list).
WRAPPED = ['startApp', 'showPanel', 'applyHash', 'renderSection', 'renderAllSections',
           'renderMyPage', 'renderGoalsPage', 'wa40Render', 'waVolRender']


def measure(text):
    m = {}
    for name in WRAPPED:
        m['wraps:' + name] = len(re.findall(
            r'(?<![\w.$])' + re.escape(name) + r'\s*=\s*(?:async\s+)?function', text))
    m['observers'] = len(re.findall(r'new\s+MutationObserver', text))
    m['hashchange_listeners'] = len(re.findall(r'addEventListener\(\s*[\'"]hashchange', text))
    m['empty_catches'] = len(re.findall(r'catch\s*(?:\(\s*\w*\s*\))?\s*\{\s*(?:/\*[^*]*\*/\s*)?\}', text))
    return m


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    text = open(sys.argv[1], encoding='utf-8').read()
    now = measure(text)
    mode = sys.argv[2] if len(sys.argv) > 2 else ''
    data = json.load(open(CEIL, encoding='utf-8')) if os.path.exists(CEIL) else {'ceilings': {}, 'raised': []}
    ceil = data.get('ceilings', {})
    today = datetime.date.today().strftime('%d/%m/%y')

    if mode == '--lower' or not ceil:
        data['ceilings'] = {k: min(v, ceil.get(k, v)) for k, v in now.items()}
        data['set'] = today
        json.dump(data, open(CEIL, 'w', encoding='utf-8'), indent=2, sort_keys=True)
        open(CEIL, 'a').write('\n')
        print('check_ratchet: ceilings set to today\'s counts (%s)' % CEIL)
        return
    if mode == '--raise':
        why = sys.argv[3] if len(sys.argv) > 3 else ''
        if len(why.strip()) < 10:
            print('check_ratchet: --raise needs the reason in a sentence.')
            sys.exit(2)
        up = {k: v for k, v in now.items() if v > ceil.get(k, 0)}
        data['ceilings'].update(up)
        data.setdefault('raised', []).append({'date': today, 'why': why, 'to': up})
        json.dump(data, open(CEIL, 'w', encoding='utf-8'), indent=2, sort_keys=True)
        open(CEIL, 'a').write('\n')
        print('check_ratchet: raised %s (reason recorded)' % ', '.join(sorted(up)) if up else 'check_ratchet: nothing to raise')
        return

    over = [(k, ceil.get(k, 0), v) for k, v in sorted(now.items()) if v > ceil.get(k, 0)]
    under = [(k, ceil[k], v) for k, v in sorted(now.items()) if k in ceil and v < ceil[k]]
    if over:
        print('check_ratchet: FAILED. These counts went up:')
        for k, c, v in over:
            print('  %-24s ceiling %d, now %d' % (k, c, v))
        print('Do the work without a new layer (WA_NAV.register onShow, a published API, or an edit '
              'to the wave that owns the code). If a layer is truly needed: '
              'python3 check_ratchet.py <built.html> --raise "the reason".')
        sys.exit(1)
    msg = 'check_ratchet: clean (no new wrapper layers, observers, hashchange listeners or empty catches)'
    if under:
        msg += '; %d counts are below their ceiling, run --lower to lock that in' % len(under)
    print(msg)


main()
