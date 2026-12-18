import sys; sys.path.insert(0, '/home/claude/w411')
from marks import plate
G, C, K, P, Y = '#103F39', '#FFFAF2', '#1F201E', '#6F64AB', '#DCA527'
HEART = 'M24 40.5C8 29 5.5 14.5 14.5 11c5-1.5 8.5 2.5 9.5 7 2-5 6-9 11-7 8.5 4 4 18.5-11 29.5z'
def heart(cx, cy, w, fill, stroke=None, sw=0):
    s = w / 32
    st = f' stroke="{stroke}" stroke-width="{sw / s:.2f}" stroke-linejoin="round"' if stroke else ''
    return f'<path d="{HEART}" fill="{fill}"{st} transform="translate({cx - 23 * s:.2f} {cy - 25.5 * s:.2f}) scale({s:.4f})"/>'
def star(cx, cy, r, fill, inner=.45):
    import math
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * inner
        pts.append(f'{cx + rr * math.cos(a):.2f},{cy + rr * math.sin(a):.2f}')
    return f'<polygon points="{" ".join(pts)}" fill="{fill}" stroke="{fill}" stroke-width="2.5" stroke-linejoin="round"/>'

def strategy():
    return (f'<path d="M28 100 L45.5 50 H54.5 L72 100 Z" fill="{C}"/>'
            f'<rect x="48.9" y="56" width="2.2" height="5" rx="1" fill="{P}"/><rect x="48.4" y="66" width="3.2" height="7.5" rx="1.4" fill="{P}"/>'
            f'<rect x="47.7" y="79" width="4.6" height="10" rx="2" fill="{P}"/><rect x="47" y="95" width="6" height="8" rx="2" fill="{P}"/>'
            + star(50, 30, 15, Y) +
            f'<circle cx="25" cy="24" r="2.6" fill="{Y}"/><circle cx="76" cy="38" r="2" fill="{C}"/>')
def volunteer():
    return (f'<path d="M34 44c-5-6 5-9 0-16" fill="none" stroke="{G}" stroke-width="4" stroke-linecap="round"/>'
            f'<path d="M66 44c-5-6 5-9 0-16" fill="none" stroke="{G}" stroke-width="4" stroke-linecap="round"/>'
            + heart(50, 31, 24, P) +
            f'<rect x="15" y="50" width="70" height="8" rx="4" fill="{G}"/>'
            f'<path d="M19 56 H81 C80 72 67 83 50 83 C33 83 20 72 19 56 Z" fill="{G}"/>'
            f'<path d="M30 64 H70" stroke="{C}" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>')
def programs():
    return (f'<path d="M50 18 H76 C81 18 85 22 85 27 V41 C85 46 81 50 76 50 H74 L78 59 L66 50 H50 C45 50 41 46 41 41 V27 C41 22 45 18 50 18 Z" fill="{P}"/>'
            f'<circle cx="54" cy="34" r="2.8" fill="{C}"/><circle cx="63" cy="34" r="2.8" fill="{C}"/><circle cx="72" cy="34" r="2.8" fill="{C}"/>'
            f'<path d="M28 36 H58 C64 36 68 40 68 46 V66 C68 72 64 76 58 76 H36 L24 86 L27 76 H28 C22 76 18 72 18 66 V46 C18 40 22 36 28 36 Z" fill="{G}" stroke="{C}" stroke-width="3" stroke-linejoin="round"/>'
            + heart(43, 56, 22, Y))
def crm():
    return (f'<circle cx="34" cy="40" r="10" fill="{C}"/><circle cx="66" cy="40" r="10" fill="{C}"/>'
            f'<path d="M14 80 C14 63 23 54 34 54 C45 54 54 63 54 80 Z" fill="{C}"/>'
            f'<path d="M46 80 C46 63 55 54 66 54 C77 54 86 63 86 80 Z" fill="{C}"/>'
            + heart(50, 64, 22, Y, stroke=G, sw=3.5))
def fund():
    return (f'<rect x="23" y="38" width="54" height="48" rx="13" fill="{C}"/>'
            f'<path d="M23 64 Q36.5 58 50 64 T77 64 V73 C77 80 71 86 64 86 H36 C29 86 23 80 23 73 Z" fill="{Y}"/>'
            f'<rect x="28" y="29" width="44" height="11" rx="4" fill="{Y}"/><rect x="40" y="32.5" width="20" height="4" rx="2" fill="{P}"/>'
            f'<circle cx="50" cy="15" r="9" fill="{Y}"/>' + heart(50, 15.4, 9, P) +
            heart(50, 50, 13, P))
def studio():
    return (f'<path d="M20 43 H33 L64 27 V73 L33 57 H20 C17.5 57 16 55.5 16 53 V47 C16 44.5 17.5 43 20 43 Z" fill="{G}"/>'
            f'<path d="M30 57 L36 76 C36.6 78 38 79 40 79 H42 C44 79 45 77.5 44.5 75.5 L40 57 Z" fill="{G}"/>'
            f'<rect x="62" y="24" width="7" height="52" rx="3.5" fill="{G}"/>'
            f'<path d="M76 40 C80 45 80 55 76 60" fill="none" stroke="{P}" stroke-width="4.5" stroke-linecap="round"/>'
            f'<path d="M82 32 C90 41 90 59 82 68" fill="none" stroke="{P}" stroke-width="4.5" stroke-linecap="round"/>'
            + heart(40, 50, 12, Y if False else C))
def hr():
    # a volunteer badge on its lanyard: our people
    return (f'<path d="M33 8 L46 34 M67 8 L54 34" stroke="{Y}" stroke-width="5" stroke-linecap="round"/>'
            f'<rect x="43" y="30" width="14" height="10" rx="3" fill="{G}"/>'
            f'<rect x="24" y="36" width="52" height="54" rx="10" fill="{G}"/>'
            f'<rect x="41" y="41" width="18" height="4" rx="2" fill="{C}" opacity=".5"/>'
            f'<circle cx="50" cy="58" r="8.5" fill="{C}"/>'
            f'<path d="M34 84 C34 74 41 68 50 68 C59 68 66 74 66 84 Z" fill="{C}"/>'
            + heart(66, 46, 11, P))
def finance():
    out = ''
    for cy in (78, 68, 58):
        out += (f'<path d="M14 {cy - 7} V{cy} A20 7 0 0 0 54 {cy} V{cy - 7} Z" fill="{Y}" stroke="{K}" stroke-width="2"/>'
                f'<ellipse cx="34" cy="{cy - 7}" rx="20" ry="7" fill="{Y}" stroke="{K}" stroke-width="2"/>')
    out += (f'<circle cx="64" cy="44" r="22" fill="{Y}"/><circle cx="64" cy="44" r="16.5" fill="none" stroke="{K}" stroke-width="2.4"/>'
            + heart(64, 44.5, 17, C))
    return out
def admin():
    return (f'<g transform="rotate(-38 50 52)">'
            f'<rect x="45.5" y="40" width="9" height="50" rx="3.5" fill="{C}"/>'
            f'<rect x="53" y="70" width="12" height="7" rx="2.5" fill="{C}"/><rect x="53" y="81" width="9" height="7" rx="2.5" fill="{C}"/></g>'
            + heart(36, 33, 38, Y) + f'<circle cx="36" cy="30.5" r="4.2" fill="{K}"/>')
def hub():
    return plate()

APPS = [
    ('hub', 'Hub', G, hub, 'The street plate: where every avenue starts.'),
    ('strategy', 'Strategy', P, strategy, 'The avenue ahead, leading to a gold star: our goals and the road to them.'),
    ('volunteer', 'Volunteer Manager', Y, volunteer, 'A warm bowl with a heart rising from it: every serving our volunteers run.'),
    ('programs', 'Program Builder', C, programs, 'Their words and ours: listening to the people we serve, then building with them.'),
    ('crm', 'CRM', G, crm, 'Two people with a heart between them: the friends, donors and partners we keep close.'),
    ('fund', 'Fundraising', P, fund, 'A giving jar, filling up, with a heart coin on its way in.'),
    ('studio', 'Content Studio', Y, studio, 'A megaphone with a heart on it: telling our community\u2019s story out loud.'),
    ('hr', 'HR centre', C, hr, 'A volunteer badge on its lanyard: the people behind every meal, and the care we take of them.'),
    ('finance', 'Finance', K, finance, 'Coins with a heart stamped on them: every dollar put to work for the mission.'),
    ('admin', 'Admin centre', K, admin, 'A key with a heart for a handle: who gets in, kept with care.'),
]
SCALE = {'hub': 1.0, 'strategy': 1.0}
def body(k):
    f = dict((a[0], a[3]) for a in APPS)[k]
    sc = SCALE.get(k, .86)
    return f() if sc == 1 else f'<g transform="translate({50 - 50 * sc:.2f} {50 - 50 * sc:.2f}) scale({sc})">{f()}</g>'
def svg(k, px=None):
    a = f' width="{px}" height="{px}"' if px else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"{a}>{body(k)}</svg>'

def website():
    # our front door, open, warm light inside and a heart in the doorway
    return (f'<path d="M22 84 V44 A28 28 0 0 1 78 44 V84 Z" fill="{C}"/>'
            f'<path d="M30 84 V45 A20 20 0 0 1 70 45 V84 Z" fill="{Y}"/>'
            f'<path d="M30 46 L45 39.5 V90 L30 84 Z" fill="{G}"/>'
            f'<circle cx="41" cy="65" r="2.2" fill="{Y}"/>'
            + heart(58, 60, 17, P) +
            f'<rect x="16" y="83" width="68" height="7" rx="3.5" fill="{C}"/>')
APPS.append(('website', 'Website', P, website, 'Our front door, open, with the light on: welfareavenue.com, where the community finds us.'))
