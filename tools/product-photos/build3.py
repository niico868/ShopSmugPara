import sys; sys.path.insert(0,'/tmp/claude-0/sc/tools')
from ess import *
from cut import load, bg_mask, largest, soft_alpha
EL='/tmp/claude-0/sc/in3/el'; OUT='/tmp/claude-0/sc/final3'
H='/mnt/user-data/uploads/hearth/'
def clean(im, min_px=400):
    a=np.asarray(im).copy(); m=a[:,:,3]>20
    lab,n=ndi.label(ndi.binary_dilation(m,iterations=6))
    if n>1:
        sizes=ndi.sum(m,lab,range(1,n+1)); keep=np.isin(lab,np.where(sizes>=min_px)[0]+1)
        a[:,:,3]=a[:,:,3]*keep
    return trim(Image.fromarray(a))
def el(name, rot=0):
    im=Image.open(f'{EL}/{name}.png')
    if rot: im=im.rotate(rot,expand=True,resample=Image.BICUBIC)
    return clean(im)
def dipdye(fit, side, top=(158,177,198), bot=(38,37,44), t0=0.47, t1=0.86):
    w=np.asarray(blank(fit,'white',side)).astype(np.float32)
    al=w[:,:,3]; lum=w[:,:,:3].mean(2,keepdims=True)
    med=np.median(lum[al>250]); ys=np.where(al.max(1)>8)[0]; y0,y1=ys.min(),ys.max()
    f=(np.arange(w.shape[0])-y0)/(y1-y0); t=np.clip((f-t0)/(t1-t0),0,1); t=t*t*(3-2*t)
    col=(np.array(top)[None,:]*(1-t[:,None])+np.array(bot)[None,:]*t[:,None])[:,None,:]
    rgb=np.clip(col*(lum/med)**1.1,0,255)
    return Image.fromarray(np.dstack([rgb,al[:,:,None]]).astype(np.uint8))
def cutout(key):
    p=H+key+'/'+key+'.jpg'; rgb=load(p)
    m=largest(~bg_mask(rgb,8)); a=soft_alpha(rgb,m,8)
    return Image.fromarray(np.dstack([rgb,a*255]).clip(0,255).astype(np.uint8))
def sheet(names, out):
    c=Image.new('RGB',(1200*len(names),1200),'white')
    for i,n in enumerate(names): c.paste(Image.open(f'{OUT}/{n}.jpg'),(i*1200,0))
    c.thumbnail((800*len(names),800)); c.save(out)

def bonnie():
    nr=el('bc_nrnr',90); cr=el('bc_crest'); sc=el('bc_scene')
    for col in ['black','charcoal']:
        f=place_rel(blank(  'regular',col,'front'), nr, 0.56, 0.20)
        f=place_rel(f, cr, 0.23, 0.80, -0.25)
        on_white(f, f'{OUT}/bonnie-and-clyde-{col}-front.jpg')
        b=place_rel(blank('regular',col,'back'), sc, 0.62, 0.13)
        on_white(b, f'{OUT}/bonnie-and-clyde-{col}-back.jpg')
def rough():
    sc=el('rs_scene'); nr=el('rs_nrnr',90); da=el('rs_data',min_px=30) if False else clean(Image.open(f'{EL}/rs_data.png'),30)
    cr=el('rs_crest'); sp=el('rs_sp')
    f=place_rel(dipdye('regular','front'), sc, 0.66, 0.15)
    on_white(f, f'{OUT}/rough-seas-front.jpg')
    b=dipdye('regular','back')
    b=place_rel(b, sp, 0.10, 0.07)
    b=place_rel(b, nr, 0.53, 0.175)
    b=place_rel(b, da, 0.22, 0.75, -0.20)
    b=place_rel(b, cr, 0.19, 0.77, 0.22)
    on_white(b, f'{OUT}/rough-seas-back.jpg')
def deadrun():
    keys={('black','front'):'da54fae9-bfa0-48a0-82f0-e217a335fdad',('white','front'):'84031f89-f038-423c-91c9-75b71725c683',
          ('black','back'):'dadc85f2-89dd-483b-89b8-484e6c0d679b',('white','back'):'dce6c531-c5a5-43b5-a4cd-3f59e0aa8618'}
    tee={'black':(25,25,25),'white':(237,237,237)}
    for (col,side),k in keys.items():
        src=cutout(k)
        out=put_full(blank('regular',col,side), src, tee[col], lo=14, hi=45, speck=30, seed=70)
        on_white(out, f'{OUT}/dead-run-{col}-{side}.jpg')

def soften(b, k=0.75, thr=10):
    """Lift dark fold/seam shadows on a light blank toward the local fabric tone (keeps the collar)."""
    a=np.asarray(b).astype(np.float32); al=a[:,:,3]; rgb=a[:,:,:3]; L=rgb.mean(2)
    inner=ndi.binary_erosion(al>250,iterations=6)
    med=ndi.median_filter(L,size=31)
    m=(L<med-thr)&inner
    h,w=L.shape; lm=landmarks(al/255)
    m[:int(h*0.16), int(lm['cx']-w*0.17):int(lm['cx']+w*0.17)]=False
    f=ndi.gaussian_filter(ndi.binary_dilation(m,iterations=2).astype(np.float32),1.5)*k
    gain=np.where(L>1,(L+(med-L)*f)/np.maximum(L,1),1)[:,:,None]
    return Image.fromarray(np.dstack([np.clip(rgb*gain,0,255),al]).astype(np.uint8))
def blank_s(fit,col,side):
    b=blank(fit,col,side)
    return soften(b) if col in ('white','cream') else b
def dipdye(fit, side, top=(158,177,198), bot=(38,37,44), t0=0.47, t1=0.86):
    w=np.asarray(blank(fit,'charcoal',side)).astype(np.float32)
    al=w[:,:,3]; lum=w[:,:,:3].mean(2,keepdims=True)
    med=np.median(lum[al>250]); ys=np.where(al.max(1)>8)[0]; y0,y1=ys.min(),ys.max()
    f=(np.arange(w.shape[0])-y0)/(y1-y0); t=np.clip((f-t0)/(t1-t0),0,1); t=t*t*(3-2*t)
    col=(np.array(top)[None,:]*(1-t[:,None])+np.array(bot)[None,:]*t[:,None])[:,None,:]
    rgb=np.clip(col*(lum/med)**1.2,0,255)
    return Image.fromarray(np.dstack([rgb,al[:,:,None]]).astype(np.uint8))
def deadrun():
    keys={('black','front'):'da54fae9-bfa0-48a0-82f0-e217a335fdad',('white','front'):'84031f89-f038-423c-91c9-75b71725c683',
          ('black','back'):'dadc85f2-89dd-483b-89b8-484e6c0d679b',('white','back'):'dce6c531-c5a5-43b5-a4cd-3f59e0aa8618'}
    tee={'black':(25,25,25),'white':(237,237,237)}
    for (col,side),k in keys.items():
        out=put_full(blank_s('regular',col,side), cutout(k), tee[col], lo=14, hi=45, speck=30, seed=70)
        on_white(out, f'{OUT}/dead-run-{col}-{side}.jpg')

def dipdye(fit, side, top=(158,177,198), bot=(38,37,44), t0=0.47, t1=0.86, sigma=4):
    w=np.asarray(blank(fit,'charcoal',side)).astype(np.float32)
    al=w[:,:,3]; lum=w[:,:,:3].mean(2); wt=(al>250).astype(np.float32)
    ls=ndi.gaussian_filter(lum*wt,sigma)/np.maximum(ndi.gaussian_filter(wt,sigma),1e-3)
    med=np.median(ls[al>250]); ys=np.where(al.max(1)>8)[0]; y0,y1=ys.min(),ys.max()
    f=(np.arange(w.shape[0])-y0)/(y1-y0); t=np.clip((f-t0)/(t1-t0),0,1); t=t*t*(3-2*t)
    col=(np.array(top)[None,:]*(1-t[:,None])+np.array(bot)[None,:]*t[:,None])[:,None,:]
    rgb=np.clip(col*np.clip(ls/med,0.6,1.3)[:,:,None]**1.2,0,255)
    return Image.fromarray(np.dstack([rgb,al[:,:,None]]).astype(np.uint8))

def dipdye(fit, side, top=(158,177,198), bot=(38,37,44), t0=0.47, t1=0.86):
    w=np.asarray(soften(blank(fit,'white',side))).astype(np.float32)
    al=w[:,:,3]/255; lum=w[:,:,:3].mean(2,keepdims=True)
    med=np.median(lum[al>0.98])
    a2=ndi.gaussian_filter(al,2.5); a2=np.clip((a2-0.5)/0.2+0.5,0,1)  # round off staircase edges
    ys=np.where(al.max(1)>0.03)[0]; y0,y1=ys.min(),ys.max()
    f=(np.arange(w.shape[0])-y0)/(y1-y0); t=np.clip((f-t0)/(t1-t0),0,1); t=t*t*(3-2*t)
    col=(np.array(top)[None,:]*(1-t[:,None])+np.array(bot)[None,:]*t[:,None])[:,None,:]
    rgb=np.clip(col*np.clip(lum/med,0.6,1.1)**1.1,0,255)
    # fill colour into pixels the rounded alpha added
    return Image.fromarray(np.dstack([rgb,(a2*255)[:,:,None]]).astype(np.uint8))
if __name__=='__main__':
    for f in sys.argv[1:]: globals()[f]()
