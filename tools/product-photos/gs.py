from PIL import Image; import numpy as np
from scipy import ndimage as ndi
Image.MAX_IMAGE_PIXELS=None
def elements(path, k=4, close=3):
    im=Image.open(path).convert('RGBA'); al=np.asarray(im.split()[3])
    a=np.asarray(Image.fromarray(al).resize((im.width//k,im.height//k)))>30
    a=ndi.binary_closing(a,iterations=close)
    lab,n=ndi.label(a); return im,lab,n
def crop_by(im,lab,ids,k=4,pad=4):
    m=np.isin(lab,ids); m=ndi.binary_dilation(m,iterations=pad)
    M=np.asarray(Image.fromarray((m*255).astype(np.uint8)).resize(im.size,Image.NEAREST))>0
    a=np.asarray(im).copy(); a[:,:,3]=a[:,:,3]*M
    ys,xs=np.where(a[:,:,3]>8)
    return Image.fromarray(a[ys.min():ys.max()+1, xs.min():xs.max()+1])
