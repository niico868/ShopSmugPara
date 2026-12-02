import sys; sys.path.insert(0,'/tmp/claude-0/sc/tools')
from build3 import *
OUT='/tmp/claude-0/sc/final4'
def place_h(b, layer, h_frac, top_frac, cx_frac=0.0):
    """Place a print so its height is h_frac of the shirt height, centred."""
    lm=landmarks(np.asarray(b)[:,:,3]/255)
    h=lm['h']*h_frac; w=layer.width*h/layer.height
    return place_rel(b, layer, w/lm['torso'], top_frac, cx_frac)
def torso_print(key, tee, lo=14, hi=45, seed=70):
    src=cutout(key); sa=np.asarray(src)[:,:,3]/255; rg=regions(sa)
    lay=np.asarray(shirt_layer(src, tee, lo, hi, speck=30, seed=seed)).copy()
    lay[:,:rg['l']+4,3]=0; lay[:,rg['r']-4:,3]=0
    return clean(Image.fromarray(lay),200)
def backs():
    sc=el('bc_scene')
    for col in ['black','charcoal']:
        on_white(place_h(blank('regular',col,'back'), sc, 0.80, 0.10), f'{OUT}/bonnie-and-clyde-{col}-back.jpg')
    for col,key,tee in [('black','dadc85f2-89dd-483b-89b8-484e6c0d679b',(24,24,24)),('white','dce6c531-c5a5-43b5-a4cd-3f59e0aa8618',(236,236,236))]:
        lay=torso_print(key,tee)
        on_white(place_h(soften(blank('regular',col,'back'),k=0.97,thr=6) if col=='white' else blank('regular',col,'back'), lay, 0.80, 0.07), f'{OUT}/dead-run-{col}-back.jpg')
    on_white(place_h(dipdye('regular','front'), el('rs_scene'), 0.80, 0.11), f'{OUT}/rough-seas-front.jpg')
def airdrip():
    def mb(side):
        b=soften(blank('regular','white',side)); return b.transpose(Image.FLIP_LEFT_RIGHT)
    nr=clean(Image.open(f'{EL}/ad_nrnr.png'),3000)
    sc=Image.open(f'{EL}/ad_scene.png').rotate(90,expand=True,resample=Image.BICUBIC)
    one=clean(Image.open(f'{EL}/ad_oneof1.png').crop((0,0,369,170)),50); real=clean(Image.open(f'{EL}/ad_onlyreal.png'),20)
    f=place_rel(mb('front'), nr, 0.40, 0.17)
    on_white(f, f'{OUT}/air-drip-v2-front.jpg')
    b=place_rel(mb('back'), sc, 0.63, 0.17)
    b=place_rel(b, real, 0.11, 0.915, -0.29)
    b=place_rel(b, one, 0.06, 0.905, 0.30)
    on_white(b, f'{OUT}/air-drip-v2-back.jpg')
def crewneck():
    for side in ['front','back']:
        im=Image.open(f'/home/user/shopsmugpara/public/products/smugglers-crewneck-{side}.jpg').convert('RGB')
        a=np.asarray(im).astype(int); ys,xs=np.where((255-a.min(2))>12); cy=(ys.min()+ys.max())/2; gh=ys.max()-ys.min()
        m=(255-a.min(2))>12; row=ys.min()+int(gh*0.85); cols=np.where(m[row])[0]; cx=(cols.min()+cols.max())/2
        z=900/gh; box=1200/z
        crop=im.crop((int(cx-box/2),int(cy-box/2),int(cx+box/2),int(cy+box/2))).resize((1200,1200),Image.LANCZOS)
        crop=crop.filter(ImageFilter.UnsharpMask(radius=1.6,percent=60,threshold=2))
        crop.save(f'{OUT}/smugglers-crewneck-{side}.jpg',quality=92)
if __name__=='__main__':
    for f in sys.argv[1:]: globals()[f]()
