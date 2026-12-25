import sys,glob,os,numpy as np,rasterio
from PIL import Image
out=sys.argv[1]; ims=[]
for p in sorted(glob.glob('data/work/4*.tif')):
    with rasterio.open(p) as s:
        k=32; a=s.read(out_shape=(3,s.height//k,s.width//k)); im=Image.fromarray(a.transpose(1,2,0)); v=a.any(0); print(os.path.basename(p),s.width,s.height,'phủ',round(v.mean(),2),'mean',[round(float(a[i][v].mean())) for i in range(3)],'origin',s.transform.c,s.transform.f); im.save(f'{out}/{os.path.basename(p)[:-4]}.jpg')
