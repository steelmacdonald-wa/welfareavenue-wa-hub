G, C, K, P, Y = '#103F39', '#FFFAF2', '#1F201E', '#6F64AB', '#DCA527'
HUB_D = open('/home/claude/w411/hub_d.txt').read()
def plate(plate_c=C, ink=G, post=Y, inner='HUB', mask=False):
    s = (f'<g transform="translate(3.5 -1)"><rect x="76" y="10" width="7" height="82" rx="3.5" fill="{post}"/><g transform="rotate(-7 44 48)">'
         f'<rect x="70" y="33" width="8" height="5" fill="{post}"/><rect x="70" y="58" width="8" height="5" fill="{post}"/>'
         f'<rect x="10" y="28" width="62" height="40" rx="8" fill="{plate_c}"/>'
         f'<rect x="15" y="33" width="52" height="30" rx="5" fill="none" stroke="{ink}" stroke-width="2.2"/>')
    if inner == 'HUB':
        s += f'<path d="{HUB_D}" fill="{ink}"/>'
    else:
        mid = ink if mask else Y
        s += (f'<rect x="26" y="38.5" width="5" height="19" fill="{ink}"/>'
              f'<rect x="31" y="38.5" width="17" height="4.4" fill="{ink}"/>'
              f'<rect x="31" y="45.8" width="25" height="4.4" fill="{mid}"/>'
              f'<rect x="31" y="53.1" width="17" height="4.4" fill="{ink}"/>')
    return s + '</g></g>'
def svg(inner_svg, px=None):
    a = f' width="{px}" height="{px}"' if px else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"{a}>{inner_svg}</svg>'
def badge():
    # white silhouette on transparent: plate and post white, the border and HUB cut out
    m = plate(plate_c='white', ink='black', post='white', inner='HUB')
    return f'<defs><mask id="m">{m}</mask></defs><rect width="100" height="100" fill="white" mask="url(#m)"/>'
def fav(tilt=-7):
    # browser-tab version: no inner border, a bigger E, so it holds at 16 and 32 px
    return (f'<g transform="translate(3.5 -1)"><rect x="75" y="10" width="9" height="82" rx="4.5" fill="{Y}"/><g transform="rotate({tilt} 44 48)">'
            f'<rect x="70" y="32" width="8" height="7" fill="{Y}"/><rect x="70" y="57" width="8" height="7" fill="{Y}"/>'
            f'<rect x="8" y="26" width="64" height="44" rx="8" fill="{C}"/>'
            f'<rect x="22" y="35" width="8" height="26" fill="{G}"/>'
            f'<rect x="30" y="35" width="22" height="6.5" fill="{G}"/>'
            f'<rect x="30" y="44.75" width="30" height="6.5" fill="{Y}"/>'
            f'<rect x="30" y="54.5" width="22" height="6.5" fill="{G}"/></g></g>')
