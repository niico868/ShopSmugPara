import sys; sys.path.insert(0,'/tmp/claude-0/sc/tools')
from gs import *
def split(path, rules, k=4, close=1):
    im=Image.open(path).convert('RGBA'); al=np.asarray(im.split()[3])
    a=np.asarray(Image.fromarray(al).resize((im.width//k,im.height//k),Image.BOX))>12
    a=ndi.binary_closing(a,iterations=close)
    lab,n=ndi.label(a)
    cents=ndi.center_of_mass(a,lab,range(1,n+1))
    groups={name:[] for name,_ in rules}
    for i,(cy,cx) in enumerate(cents):
        X,Y=cx*k,cy*k
        for name,f in rules:
            if f(X,Y): groups[name].append(i+1); break
    out={}
    full=np.asarray(im)
    for name,ids in groups.items():
        m=ndi.binary_dilation(np.isin(lab,ids),iterations=2)
        M=np.asarray(Image.fromarray((m*255).astype(np.uint8)).resize(im.size,Image.NEAREST))>0
        a2=full.copy(); a2[:,:,3]=a2[:,:,3]*M
        ys,xs=np.where(a2[:,:,3]>8)
        out[name]=Image.fromarray(a2[ys.min():ys.max()+1, xs.min():xs.max()+1])
    return out
BC=[('scene',lambda x,y:x<4700),
    ('sp',lambda x,y:5256<=x<=6300 and 3584<=y<=4616),
    ('crest',lambda x,y:5512<=x<=6572 and 4636<=y<=5530 and x>=5400),
    ('nrnr',lambda x,y:y<3580)]
RS=[('scene',lambda x,y:x<4600),
    ('sp',lambda x,y:x>5750 and y<740),
    ('nrnr',lambda x,y:y<3990),
    ('data',lambda x,y:4100<=y<=5480),
    ('crest',lambda x,y:5500<=y<=6750)]
if __name__=='__main__':
    import os; os.makedirs('/tmp/claude-0/sc/in3/el',exist_ok=True)
    for tag,p,r in [('bc','/mnt/project-files/Bonnie and CLyde gangsheet.png',BC),('rs','/mnt/project-files/roughseasgs.png',RS)]:
        for name,im in split(p,r).items():
            im.save(f'/tmp/claude-0/sc/in3/el/{tag}_{name}.png'); print(tag,name,im.size)
