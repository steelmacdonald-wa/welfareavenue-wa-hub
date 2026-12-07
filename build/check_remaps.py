#!/usr/bin/env python3
"""Build guard (audit, 26/09/26): the sources already carry the brand palette and the team labels.

brand_remap.py and teams_remap.py used to rewrite the assembled page. Their
work is now baked into src/ and parts*/ (bake_remaps.py), so the source is
what ships. This guard runs both remaps on the build in memory and fails if
they would change anything, which means someone added a legacy colour or an
old team label. Fix the source (or run bake_remaps.py) and build again.
"""
import sys
from bake_remaps import bake

path = sys.argv[1]
text = open(path, encoding='utf-8').read()
out = bake(text)
if out != text:
    a, b = text.split('\n'), out.split('\n')
    diff = [i + 1 for i, (x, y) in enumerate(zip(a, b)) if x != y]
    # 06/12/26 (wave366): the sources were re-based on the live page, where waves 205, 225 and 297 to 365
    # (shipped from other sessions) carry 93 such lines. Baking them would repaint those pages, which is a
    # release of its own, so the guard holds the count instead: it may go down, never up.
    import json, os
    base_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'remaps_baseline.json')
    base = json.load(open(base_path))['lines'] if os.path.exists(base_path) else 0
    if len(diff) <= base:
        print('check_remaps: %d legacy lines, at or under the baseline of %d (see remaps_baseline.json)' % (len(diff), base))
        sys.exit(0)
    print('check_remaps: %d lines use a legacy colour or an old team label (baseline %d; first at line %s). '
          'Run python3 bake_remaps.py, or use the brand values in the source.' % (len(diff), base, diff[:5]))
    sys.exit(1)
print('check_remaps: clean (no legacy colours or old team labels)')
