import sys; sys.path.insert(0,'/tmp/claude-0/sc/tools')
from edits5 import *
OUT='/tmp/claude-0/sc/final6'; os.makedirs(OUT,exist_ok=True)
nr=el('rs_nrnr',90); da=clean(Image.open(f'{EL}/rs_data.png'),30); cr=el('rs_crest')
f=dipdye('regular','front')
f=place_rel(f, nr, 0.53, 0.175); f=place_rel(f, da, 0.22, 0.75, -0.20); f=place_rel(f, cr, float(sys.argv[1]), float(sys.argv[2]), float(sys.argv[3]))
on_white(f, f'{OUT}/rough-seas-front.jpg')
