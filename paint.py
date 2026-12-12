"""Original, periodic material paintings. Red/green encode slopes, blue stores roughness."""
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from pathlib import Path
out=Path('web/assets')
out.mkdir(exist_ok=True,parents=True)
rng=np.random.default_rng(855)
N=4096
x=np.arange(N,dtype='f')[None,:]
y=x.T
def noise(n,m=None):
    m=m or n
    a=rng.standard_normal((m,n),dtype='f')
    px,py=max(1,N//n*2),max(1,N//m*2)
    if n==m==N:return a
    return np.asarray(Image.fromarray(np.pad(a,2,mode='wrap')).resize((N+2*px,N+2*py),Image.Resampling.BICUBIC))[py:-py,px:-px]
def sat(a):return np.clip(a,0,1)
def blend(a,b,t):return a+(b-a)*t
def save(name,c,h,r,height):
    tile=Image.fromarray((sat(height)*255).astype('B'))
    if name=='brick':tile=tile.filter(ImageFilter.GaussianBlur(3))
    tile.save(out/(name+'-h.jpg'),quality=92)
    tile.resize((1024,1024),Image.Resampling.LANCZOS).save(out/(name+'-h-sm.jpg'),quality=90)
    dx=np.roll(h,1,1)-np.roll(h,-1,1)
    dy=np.roll(h,1,0)-np.roll(h,-1,0)
    for suffix,data in [('',c),('-n',(128+dx*54,128+dy*54,r))]:
        img=Image.fromarray(np.stack([np.clip(a,0,255).astype('B') for a in data],axis=2))
        img.save(out/(name+suffix+'.jpg'),quality=89,subsampling=0 if suffix else 2)
        img.resize((1024,1024),Image.Resampling.LANCZOS).save(out/(name+suffix+'-sm.jpg'),quality=88)
    print(name,flush=True)
fine=noise(2048)*.55+noise(N)*.45
grain=noise(256)*.45+noise(512)*.32+noise(1024)*.26+fine*.55
cloud=noise(4)*.55+noise(8)*.45+noise(16)*.36+noise(32)*.3+noise(64)*.25+noise(128)*.2
def concrete():
    im=Image.new('L',(N,N));pen=ImageDraw.Draw(im)
    def split(a,b,w,d):
        if d<1:
            for i in [-N,0,N]:
                for j in [-N,0,N]:pen.line((a[0]+i,a[1]+j,b[0]+i,b[1]+j),255,w)
            return
        delta=b-a
        mid=a+delta*.5+np.array([-delta[1],delta[0]])*rng.uniform(-.22,.22)
        split(a,mid,w,d-1);split(mid,b,w,d-1)
        if d>=4 and rng.random()<.19:split(mid,mid+delta[::-1]*.45,max(1,w-1),d-2)
    for i in range(34):
        a=rng.uniform(0,N,2);split(a,a+rng.uniform(-900,900,2),int(rng.integers(2,8)),7)
    cracks=np.asarray(im).astype('f')/255
    pits=sat((-grain-1.12)*3)
    stain=sat((cloud+.28*grain-.62)*3)
    joint=sat(3-np.minimum(abs(x-2048),abs(y-2048))*.5+grain)
    from PIL import ImageFilter
    damage=np.asarray(im.filter(ImageFilter.GaussianBlur(5))).astype('f')/255
    chips=sat((noise(512)*.8+grain*.56+noise(64)*.32-1.09)*3)
    agg=sat((noise(1024)+grain*.5-.91)*3)
    dust=noise(64)*.46+noise(256)*.39+grain*.42
    gouge=sat((dust+damage*3-1.12)*2)
    s=143+cloud*13+grain*22-stain*30-cracks*89-pits*42-joint*39-damage*48-chips*42+agg*34-gouge*31
    height=.69+cloud*.063+grain*.037-damage*.54-cracks*.51-chips*.15-joint*.38+agg*.06-gouge*.22
    save('slab',(s*1.04,s,s*.94),height*7+grain*.11,164+grain*28-stain*86+gouge*35,height)
def brick():
    # A running bond with broken headers, rounded shoulders and recessed joints.
    u=x+noise(16)*7+noise(128)*2.1+grain*1.6
    v=y+noise(8)*5+noise(64)*1.8+grain*1.3
    row=np.floor(v/128).astype(int)
    u+=row*256
    brickid=(u//512).astype(int)%8
    block=lambda:rng.random((32,8),dtype='f')[row%32,brickid]
    half=block()<.32
    center=195+block()*116
    cut=sat((u%512-center)*20)
    width=np.where(half,blend(center,512-center,cut),512)
    local=np.where(half,u%512-cut*center,u%512)
    radius=8+block()*27
    q=abs(local-width*.5)-width*.5+radius+7+block()*3
    j=abs(v%128-64)-64+radius+5+block()*5
    dist=radius-np.hypot(np.maximum(q,0),np.maximum(j,0))-np.minimum(np.maximum(q,j),0)
    flake=noise(64)*.42+noise(192)*.38+noise(512)*.27+fine*.38
    pock=sat((flake+.24*grain-.65)*4)
    d=dist+flake*3-18*sat((flake+cloud*.3-.46)*2)
    edge=sat((d+1)/4)
    face=sat((d-1)/8)
    lime=sat((noise(8)*.55+noise(32)*.37+noise(128)*.19+fine*.18-.73)*4)
    salt=sat((noise(16)*.64+flake*.41+cloud*.27-.51)*2.3)
    powder=grain*16+fine*14+cloud*10
    c=block()*53-25+half*cut*(block()-.5)*68
    height=.27+.026*grain+.043*cloud+face*(.39+block()*.19)-pock*.135
    height=blend(height,.78+.034*grain,lime)
    # Small cavities and attached lime render have their own edge occlusion.
    shadow=1-.31*np.exp(-abs(d)*.24)-.21*pock
    shade=powder+noise(64,256)*7
    colors=[]
    for base,mortar,oxide in [(164,139,182),(80,133,164),(54,121,147)]:
        clay=blend(base+c,oxide,salt*.73)
        col=blend(blend(mortar,clay,edge),mortar+13,lime)+shade
        colors.append(col*shadow)
    save('brick',colors,height*10+grain*.14,191+grain*28,height)
def metal():
    runs=noise(512,8)*.33+noise(2048,16)*.2
    wear=cloud+grain*.52+runs
    oxide=sat((wear-.26)*7)
    peel=sat((wear+noise(128)*.2-.17)*8)
    pits=sat((noise(1024)+grain*.63-1.21)*3)
    height=.71-peel*.32+grain*.06-pits*.14+oxide*grain*.074
    s=grain*28+cloud*17+runs*13-pits*49+27*(peel-oxide)
    save('iron',tuple(blend(161+s,b+s*1.3-38*wear,oxide) for b in (149,86,44)),height*5,92+oxide*116+grain*24,height)
def wood():
    # Saw marks, elongated knots, split grain and silvering from moisture.
    bend=noise(16,4)*10+noise(64,8)*2
    knots=np.zeros_like(bend)
    for k in range(13):
        i,j=rng.integers(210,N-210,2)
        u,v=np.mgrid[-200:200,-200:200].astype('f')
        radius=np.sqrt((u*.67)**2+v*v)
        mask=sat(1-radius/132)**2
        bend[i-200:i+200,j-200:j+200]+=mask*v*1.23
        knots[i-200:i+200,j-200:j+200]+=mask*(.46+.43*np.sin(radius*.64))+sat((25-radius)*.22)
    t=x+bend
    def warped(n,m):
        return noise(n,m)[y.astype(int),np.int32(t)%N]
    pores=warped(1024,16)
    lines=pores*15+warped(2048,128)*12+np.sin(t*.59)*6+np.sin(t*.091)*9
    rings=sat((np.cos(t*.17+np.sin(t*.071)*3)+warped(512,32)*.26-.47)*2)
    split=sat((warped(1024,8)+warped(512,8)*.55-1.74)*4)
    moss=sat((cloud+.44*noise(64)+grain*.23-.4)*2)
    ash=sat((noise(32)+pores*.42)*1.3)
    s=cloud*18+lines+grain*21-21*rings-65*split-48*knots-30*moss
    height=.67+.0026*s-.09*rings-.26*split-.12*knots
    save('wood',(138+s-9*ash,115+s+4*moss,87+s+9*ash),height*5,195+lines,height)
if __name__=='__main__':
    concrete();rng=np.random.default_rng(1308);brick();rng=np.random.default_rng(241);metal();wood()
