import os, sys
ROOT = '/Users/manuelabrunner/IdeaProjects/health-dino'
INK='#2B2836'; G='#74C76F'; SHELL='#FFF7E6'; SPOT='#B6DE8F'; ORANGE='#F08A4B'; FOOT='#9CCB7E'
def circ(cx,cy,r): return f'M{cx-r},{cy}a{r},{r} 0 1,0 {2*r},0a{r},{r} 0 1,0 {-2*r},0z'
def ell(cx,cy,rx,ry): return f'M{cx-rx},{cy}a{rx},{ry} 0 1,0 {2*rx},0a{rx},{ry} 0 1,0 {-2*rx},0z'
# element: dict(d, fill=None, stroke=None, sw=None, evenodd=False)
def P(d, fill=None, stroke=None, sw=None, evenodd=False): return dict(d=d, fill=fill, stroke=stroke, sw=sw, evenodd=evenodd)
BODY='M54,45C68,45 74,55 74,67C74,79 66,84 54,84C42,84 34,79 34,67C34,55 40,45 54,45Z'
SPIKES=['M46,48L48,40L52,46Z','M51,46L54,38L57,46Z','M56,46L60,40L62,48Z']
ARMS=['M38,64Q31,58 33,50','M70,64Q77,58 75,50']
CAP='M40,44L44,39L48,43L52,37L56,43L60,38L64,43L68,40C66,33 60,30 54,30C48,30 42,33 40,44Z'
EGG='M33,68L38,63L43,69L48,62L54,69L60,62L65,69L70,63L75,68C75,81 66,88 54,88C42,88 33,81 33,68Z'
EYES=[circ(47,57,5.6), circ(61,57,5.6)]
SPARK=['M80,40l1.2,2.6 2.6,1.2 -2.6,1.2 -1.2,2.6 -1.2,-2.6 -2.6,-1.2 2.6,-1.2z','M26,48l0.9,1.9 1.9,0.9 -1.9,0.9 -0.9,1.9 -0.9,-1.9 -1.9,-0.9 1.9,-0.9z']
FEET=[(24,89,-50,0.9),(29,85.5,-30,0.9),(35,83,-60,0.9)]
def foot_paths(): return [ell(0,1.2,1.9,2.4), circ(-1.9,-2.2,0.85), circ(0,-2.9,0.85), circ(1.9,-2.2,0.85)]

def color_layers():
    """list of (group transform dict or None, [elements])"""
    feet=[(dict(tx=x,ty=y,rot=r,s=s),[P(d,fill=FOOT) for d in foot_paths()]) for x,y,r,s in FEET]
    main=[]
    main += [P(d,fill=ORANGE,stroke=INK,sw=1.6) for d in SPIKES]
    main.append(P(BODY,fill=G,stroke=INK,sw=2.2))
    for a in ARMS: main += [P(a,stroke=INK,sw=7.6), P(a,stroke=G,sw=3.8)]
    main += [P(d,fill='#FFFFFF',stroke=INK,sw=1.8) for d in EYES]
    main += [P(circ(48.2,57.6,3.2),fill=INK), P(circ(60.2,57.6,3.2),fill=INK), P(circ(49,56.2,1.2),fill='#FFFFFF'), P(circ(61.4,56.2,1.2),fill='#FFFFFF')]
    main += [P(ell(41.5,64,2.8,1.8),fill='#F7A486'), P(ell(66.5,64,2.8,1.8),fill='#F7A486')]
    main.append(P('M50,63.5Q54,68.5 58,63.5Z',fill='#E86A6A',stroke=INK,sw=1.6))
    main.append(P(CAP,fill=SHELL,stroke=INK,sw=1.8))
    main += [P(circ(50,35,1.6),fill=SPOT), P(circ(58,34,1.2),fill=SPOT)]
    main.append(P(EGG,fill=SHELL,stroke=INK,sw=2.2))
    main += [P(circ(44,77,2.4),fill=SPOT), P(circ(59,80,3),fill=SPOT), P(circ(66,73,1.8),fill=SPOT), P(circ(51,84,1.5),fill=SPOT)]
    return feet + [(dict(ty=-1),main), (None,[P(d,fill='#FFC93D') for d in SPARK])]

def mono_layers():
    W='#FFFFFF'
    feet=[(dict(tx=x,ty=y,rot=r,s=s),[P(d,fill=W) for d in foot_paths()]) for x,y,r,s in FEET]
    main=[P(d,fill=W) for d in SPIKES]
    main.append(P(CAP,fill=W))
    main.append(P(EGG,fill=W))
    # head + arms only above the egg rim (with a small gap), eyes as holes
    upper=[P(BODY+''.join(EYES),fill=W,evenodd=True)] + [P(a,stroke=W,sw=7.6) for a in ARMS]
    return feet + [(dict(ty=-1),main), (dict(ty=-1, clip=RIM_CLIP),upper), (None,[P(d,fill=W) for d in SPARK])]
RIM_CLIP='M0,0H108V66.2L75,66.2L70,61.2L65,67.2L60,60.2L54,67.2L48,60.2L43,67.2L38,61.2L33,66.2L0,66.2Z'

def svg_el(e):
    a=[f'd="{e["d"]}"', f'fill="{e["fill"] or "none"}"']
    if e['stroke']: a.append(f'stroke="{e["stroke"]}" stroke-width="{e["sw"]}" stroke-linejoin="round" stroke-linecap="round"')
    if e['evenodd']: a.append('fill-rule="evenodd"')
    return '<path '+' '.join(a)+'/>'
_cid=[0]
def svg_group(t, els):
    inner='\n'.join(svg_el(e) for e in els)
    if t and t.get('clip'):
        _cid[0]+=1; cid=f'k{_cid[0]}'
        inner=f'<clipPath id="{cid}"><path d="{t["clip"]}"/></clipPath><g clip-path="url(#{cid})">\n{inner}\n</g>'
    if not t: return inner
    tr=f'translate({t.get("tx",0)} {t.get("ty",0)})'
    if 'rot' in t: tr+=f' rotate({t["rot"]})'
    if 's' in t: tr+=f' scale({t["s"]})'
    return f'<g transform="{tr}">\n{inner}\n</g>'
SCALE=0.88; PIV=(54,56)
def fg_svg(layers, scale=SCALE):
    body='\n'.join(svg_group(t,e) for t,e in layers)
    return f'<g transform="translate({PIV[0]} {PIV[1]}) scale({scale}) translate({-PIV[0]} {-PIV[1]})">\n{body}\n</g>'
BG='''<path d="M0,0H108V108H0Z" fill="#FFF3D6"/>
<path d="M0,84Q54,70 108,84V108H0Z" fill="#DCEFC2"/>
<path d="M0,84Q54,70 108,84" fill="none" stroke="#C6E3A6" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/>'''

def vd_el(e, ind):
    a=[f'android:pathData="{e["d"]}"']
    if e['fill']: a.append(f'android:fillColor="{e["fill"]}"')
    if e['stroke']: a+= [f'android:strokeColor="{e["stroke"]}"', f'android:strokeWidth="{e["sw"]}"', 'android:strokeLineJoin="round"', 'android:strokeLineCap="round"']
    if e['evenodd']: a.append('android:fillType="evenOdd"')
    return f'{ind}<path\n'+''.join(f'{ind}    {x}\n' for x in a[:-1])+f'{ind}    {a[-1]} />'
def vd(layers):
    out=['<?xml version="1.0" encoding="utf-8"?>','<vector xmlns:android="http://schemas.android.com/apk/res/android"','    android:width="108dp"','    android:height="108dp"','    android:viewportWidth="108"','    android:viewportHeight="108">',
         f'    <group android:pivotX="{PIV[0]}" android:pivotY="{PIV[1]}" android:scaleX="{SCALE}" android:scaleY="{SCALE}">']
    for t,els in layers:
        ind='        '
        if t:
            attrs=[]
            if t.get('tx'): attrs.append(f'android:translateX="{t["tx"]}"')
            if t.get('ty'): attrs.append(f'android:translateY="{t["ty"]}"')
            if 'rot' in t: attrs.append(f'android:rotation="{t["rot"]}"')
            if 's' in t: attrs += [f'android:scaleX="{t["s"]}"', f'android:scaleY="{t["s"]}"']
            out.append(ind+'<group '+' '.join(attrs)+'>'); ind2=ind+'    '
            if t.get('clip'): out.append(f'{ind2}<clip-path android:pathData="{t["clip"]}" />')
            out += [vd_el(e,ind2) for e in els]; out.append(ind+'</group>')
        else:
            out += [vd_el(e,ind) for e in els]
    out += ['    </group>','</vector>','']
    return '\n'.join(out)

res=f'{ROOT}/android/app/src/main/res'
open(f'{res}/drawable-v24/ic_launcher_foreground.xml','w').write(vd(color_layers()))
open(f'{res}/drawable/ic_launcher_monochrome.xml','w').write(vd(mono_layers()))
fg=fg_svg(color_layers())
open(f'{ROOT}/assets/icon/health-dino-foreground.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 108 108">\n{fg}\n</svg>\n')
open(f'{ROOT}/assets/icon/health-dino-icon.svg','w').write(f'''<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="18 18 72 72">
<defs><clipPath id="c"><rect x="18" y="18" width="72" height="72" rx="15.84"/></clipPath></defs>
<g clip-path="url(#c)">
{BG}
{fg}
</g>
</svg>
''')
# render helpers (square full-bleed store icon, round + legacy launcher, foreground png)
tmp=os.environ.get('ICON_TMP', '/tmp')
open(f'{tmp}/store.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="18 18 72 72">\n{BG}\n{fg}\n</svg>\n')
open(f'{tmp}/round.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="18 18 72 72"><defs><clipPath id="c"><circle cx="54" cy="54" r="36"/></clipPath></defs><g clip-path="url(#c)">\n{BG}\n{fg}\n</g></svg>\n')
open(f'{tmp}/legacy.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="18 18 72 72"><defs><clipPath id="c"><rect x="18" y="18" width="72" height="72" rx="15.84"/></clipPath></defs><g clip-path="url(#c)">\n{BG}\n{fg}\n</g></svg>\n')
open(f'{tmp}/fgonly.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 108 108">\n{fg}\n</svg>\n')
open(f'{tmp}/mono.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 108 108"><rect width="108" height="108" fill="#3a5a40"/>\n{fg_svg(mono_layers())}\n</svg>\n')
print('ok')
