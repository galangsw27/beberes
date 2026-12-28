"""Menggambar logo Beberes (sapu dan kilau) ke public/logo.svg dan public/logo-aman.svg. Setelah itu jalankan: node tools/ikon.mjs"""
import math, os
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public")
def broom(outline):
    b='''<path d="M0 -300V-20" stroke="#8A5A22" stroke-width="58" stroke-linecap="round"/><path d="M0 -300V-20" stroke="#F2B632" stroke-width="38" stroke-linecap="round"/>
<path d="M-78 -40H78Q92 -40 95 -26L104 28H-104L-95 -26Q-92 -40 -78 -40Z" fill="#C8322B"/><path d="M-99 0H99" stroke="#8F1F1A" stroke-width="10"/>
<path d="M-104 28H104L150 190Q0 236 -150 190Z" fill="#1B2F5E"/><path d="M-60 60L-88 178M0 60V194M60 60L88 178" stroke="#F4F6F3" stroke-width="13" stroke-linecap="round"/>'''
    o='<g stroke="#F4F6F3" stroke-width="%d" stroke-linejoin="round" stroke-linecap="round" fill="#F4F6F3"><path d="M0 -300V-20" stroke-width="%d"/><path d="M-78 -40H78L104 28L150 190Q0 236 -150 190L-104 28Z"/></g>'%(outline*2,58+outline*2) if outline else ''
    return o+b
def spark(x,y,r,c='#F2B632'):
    k=r*.2
    return f'<path d="M{x} {y-r}Q{x+k} {y-k} {x+r} {y}Q{x+k} {y+k} {x} {y+r}Q{x-k} {y+k} {x-r} {y}Q{x-k} {y-k} {x} {y-r}Z" fill="{c}"/>'
def ikon(k):
    cx,cy=(268,257) ; r=math.radians(38); tx=cx-55*k*math.sin(r); ty=cy+55*k*math.cos(r)
    z=k/.78; q=lambda x,y,s:spark(round(256+(x-256)*z),round(256+(y-256)*z),round(s*z))
    return f'''<rect width="512" height="512" fill="#17463A"/><path d="M-30 476Q260 500 560 300V560H-30Z" fill="#1F5C4C"/><g transform="translate({tx:.1f} {ty:.1f}) rotate(38) scale({k})">{broom(20)}</g>{q(136,142,60)}{q(228,74,29)}'''
for n,k in(('logo',.75),('logo-aman',.66)):
    open(f'{OUT}/{n}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{ikon(k)}</svg>')
