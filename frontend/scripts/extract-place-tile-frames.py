import gzip,struct,math,json,time,sys
from pathlib import Path

def var(b,i):
 v=0;s=0
 while True:
  n=b[i];i+=1;v|=(n&127)<<s
  if n<128:return v,i
  s+=7

def vs(b):
 i=0
 while i<len(b):
  v,i=var(b,i);yield v

def fields(b):
 i=0
 while i<len(b):
  k,i=var(b,i);n,w=k>>3,k&7
  if w==0:v,i=var(b,i)
  elif w==2:l,i=var(b,i);v=b[i:i+l];i+=l
  elif w==1:v=b[i:i+8];i+=8
  elif w==5:v=b[i:i+4];i+=4
  else:raise ValueError(w)
  yield n,v

def directory(data):
 a=list(vs(gzip.decompress(data)));n=a[0]; ids=a[1:1+n];runs=a[1+n:1+2*n];lens=a[1+2*n:1+3*n];offs=a[1+3*n:];ti=0;off=0;le=0
 for i in range(n):
  ti+=ids[i];off=offs[i]-1 if offs[i] else off+le;le=lens[i];yield ti,runs[i],le,off

def zxy(t):
 z=0
 while t >= (4**(z+1)-1)//3:z+=1
 d=t-(4**z-1)//3;n=1<<z;x=y=0;s=1
 while s<n:
  rx=1&(d//2);ry=1&(d^rx)
  if ry==0:
   if rx==1:x=s-1-x;y=s-1-y
   x,y=y,x
  x+=s*rx;y+=s*ry;d//=4;s*=2
 return z,x,y

def collect(path):
 f=open(path,'rb');h=f.read(127);ro,rl,_,_,lo,ll,to,tl=struct.unpack_from('<8Q',h,8)
 def read(o,l):f.seek(o);return f.read(l)
 def entries(d):
  for ti,run,l,o in directory(d):
   if run:yield ti,run,l,o
   else:yield from entries(read(lo+o,l))
 result={}; count=0
 # only max zoom gives accurate polygon coordinates; lower zoom fallback for tiny geometries absent at max zoom
 for ti,run,l,o in entries(read(ro,rl)):
  z,_,_=zxy(ti)
  if z<9:continue
  tile=gzip.decompress(read(to+o,l))
  layers=[v for n,v in fields(tile) if n==3]
  for layer in layers:
   keys=[]; vals=[];features=[];extent=4096
   for n,v in fields(layer):
    if n==2:features.append(v)
    elif n==3:keys.append(v.decode())
    elif n==4:vals.append(next(iter(fields(v)),(0,None))[1])
    elif n==5:extent=v
   if 'geoid' not in keys:continue
   idx=keys.index('geoid')
   for feat in features:
    tags=[];geom=None; typ=0
    for n,v in fields(feat):
     if n==2:tags=list(vs(v))
     elif n==3:typ=v
     elif n==4:geom=v
    if typ!=3 or geom is None:continue
    geoid=None
    for j in range(0,len(tags),2):
     if tags[j]==idx:geoid=vals[tags[j+1]];break
    if not isinstance(geoid,bytes):continue
    geoid=geoid.decode()
    old=result.get(geoid)
    if old and old[0]>z:continue
    g=list(vs(geom));i=0;xx=yy=0;mnx=mny=1e20;mxx=mxy=-1e20
    while i<len(g):
     cmd=g[i]&7;num=g[i]>>3;i+=1
     if cmd==7:continue
     if cmd not in (1,2):break
     for _ in range(num):
      a,b=g[i:i+2];i+=2;xx+=(a>>1)^-(a&1);yy+=(b>>1)^-(b&1);mnx=min(mnx,xx);mny=min(mny,yy);mxx=max(mxx,xx);mxy=max(mxy,yy)
    if mnx==1e20:continue
    for t in range(ti,ti+run):
     zz,x,y=zxy(t);scale=extent*(1<<zz)
     bx=[(x*extent+mnx)/scale,(y*extent+mny)/scale,(x*extent+mxx)/scale,(y*extent+mxy)/scale]
     # use separate hemisphere for dateline islands; normalize at output
     if old and old[0]==z:
      a=old[1]; bx=[min(a[0],bx[0]),min(a[1],bx[1]),max(a[2],bx[2]),max(a[3],bx[3])]
     old=result[geoid]=(z,bx)
  count+=1
 print('tiles',count,'geoids',len(result),file=sys.stderr)
 def lat(v):return math.degrees(math.atan(math.sinh(math.pi*(1-2*v))))
 out={}
 for k,(z,b) in result.items():
  west=b[0]*360-180;east=b[2]*360-180;south=lat(b[3]);north=lat(b[1]);
  if east-west>180 or north<=south or east<=west:continue
  out[k]={'bounds':[round(west,6),round(south,6),round(east,6),round(north,6)],'center':[round((west+east)/2,6),round((south+north)/2,6)],'tileZoom':z}
 return out
if __name__=='__main__':
 out=collect(sys.argv[1]);json.dump(out,open(sys.argv[2],'w'),separators=(',',':'));print('output',len(out))
