import sys; sys.path.insert(0,'/tmp/claude-0/sc/tools')
from edits4 import *
OUT='/tmp/claude-0/sc/final5'; import os; os.makedirs(OUT,exist_ok=True)
def stack(logo, scene, lw=0.17, gap=0.045):
    W=scene.width; lw=int(W*lw); lh=int(logo.height*lw/logo.width); g=int(W*gap)
    lg=logo.resize((lw,lh),Image.LANCZOS)
    c=Image.new('RGBA',(W,lh+g+scene.height),(0,0,0,0))
    c.alpha_composite(lg,((W-lw)//2,0)); c.alpha_composite(scene,(0,lh+g)); return c
def run():
    bc=stack(el('bc_sp'), el('bc_scene'))
    for col in ['black','charcoal']:
        on_white(place_h(blank('regular',col,'back'), bc, 0.80, 0.07), f'{OUT}/bonnie-and-clyde-{col}-back.jpg')
    rs=stack(el('rs_sp'), el('rs_scene'))
    on_white(place_h(dipdye('regular','back'), rs, 0.80, 0.07), f'{OUT}/rough-seas-back.jpg')
    nr=el('rs_nrnr',90); da=clean(Image.open(f'{EL}/rs_data.png'),30); cr=el('rs_crest')
    f=dipdye('regular','front')
    f=place_rel(f, nr, 0.53, 0.175); f=place_rel(f, da, 0.22, 0.75, -0.20); f=place_rel(f, cr, 0.19, 0.77, 0.22)
    on_white(f, f'{OUT}/rough-seas-front.jpg')
if __name__=="__main__": run()
