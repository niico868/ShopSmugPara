import sys; sys.path.insert(0,'/tmp/claude-0/sc/tools')
from ess import *
SRC='/mnt/user-data/uploads/hearth/7e4d0260-9d86-400a-898e-53f500071257/7e4d0260-9d86-400a-898e-53f500071257.jpg'
def sp_dtf_alpha():
    a=np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
    a=a[60:1030, 100:1080]
    r,g,b=a[:,:,0],a[:,:,1],a[:,:,2]
    L=a.mean(2); sat=a.max(2)-a.min(2)
    al=np.clip((L-60)/(150-60),0,1)*(sat<40)
    # keep big components only (the mark), drop the rose/leaf bits
    lab,n=ndi.label(al>0.5); sizes=ndi.sum(np.ones_like(al),lab,range(1,n+1))
    keep=np.isin(lab,np.where(sizes>800)[0]+1)
    # drop anything touching the crop edge (neighbouring art on the sheet)
    edge=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
    keep&=~np.isin(lab,list(edge))
    al*=ndi.binary_dilation(keep,iterations=3)
    # 3x upscale with a smooth re-threshold for crisp edges
    im=Image.fromarray((al*255).astype(np.uint8)).resize((al.shape[1]*3,al.shape[0]*3),Image.BICUBIC)
    x=np.asarray(im).astype(np.float32)/255
    x=ndi.gaussian_filter(x,1.2); x=np.clip((x-0.35)/0.3,0,1)
    ys,xs=np.where(x>0.1)
    return x[ys.min():ys.max()+1, xs.min():xs.max()+1]
if __name__=='__main__':
    m=sp_dtf_alpha(); Image.fromarray((255-m*255).astype(np.uint8)).save('/tmp/claude-0/sc/in3/sp_dtf_mask.png'); print(m.shape)
