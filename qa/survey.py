"""Optional numerical check of the manual photo correspondences. No image files required."""
import numpy as np
from scipy.optimize import least_squares
from math import atan2,cos,sin,tan,pi,atan,hypot
np.set_printoptions(precision=2, suppress=True)
# Coordinates in the local metre frame. All photo coordinates refer to the
# original unscaled image extents in the order supplied by the user.
L=dict(spire=(0,24.7,0), tablet=(0,16.66,4.04), eave=(0,9.1,7.45), back=(0,16.66,-3.97),
       bottom=(0,4.7,5.77), flank=(7.12,0,10), prow=(0,0,13.55), port=(-7.47,0,10),
       cut1=(-56,.42,3.8),cut2=(-48.3,.42,5.44),cut3=(-39.7,.42,3.84),cut4=(-30.63,.42,1.02),
       cut5=(-20.46,.42,-1.4),cut6=(-9.11,.42,-4),landing=(25,4.85,-7.21),
       gate=(-64,11.44,0), base=(-64,4.23,0), pavilion=(-49.26,11.48,-.77), pavilionbase=(-49.26,4.23,-.77),
       arch=(16.63,6.47,-8.51), walk=(28,3.89,-3.76), east=(0,2.63,-23.76), st=(0,4.23,-12.61), rear=(0,4.7,-5.77),
       foot=(-6.63,2.63,-20.14),head=(6.63,2.63,-20.14), weir=(-17,.73,103),bridge=(-18.9,8.4,289))
data={
'b':([1024,702],[-22,62,138,0,28,0,41],
  dict(spire=(507,376),eave=(506,475),bottom=(510,501),prow=(523,575),port=(475,564),flank=(565,550),pavilion=(231,476),pavilionbase=(231,520),gate=(138,487),base=(145,533),cut1=(177,573),cut2=(230,568),cut3=(283,565),cut4=(346,558),cut5=(410,540),arch=(590,455),walk=(670,490),landing=(646,462))),
'c':([1200,983],[18,6,207,-3.5,22,0,15],
  dict(spire=(671,436),tablet=(668,577),eave=(659,702),bottom=(649,766),port=(507,876),flank=(766,881),cut3=(8,858),cut4=(182,859),cut5=(361,860),arch=(964,744),landing=(1105,779))),
'd':([1200,826],[-2.2,31,-63,-12,6.723,-4,42],
  dict(spire=(323,55),back=(333,211),st=(352,468),foot=(477,554),head=(238,583),east=(358,618),pavilion=(925,247),pavilionbase=(929,336),arch=(53,410),weir=(309,215),bridge=(243,104))),
'e':([1024,711],[-66,37,55,-17,12,-8,41.3],
  dict(spire=(724,191),tablet=(746,281),eave=(752,363),bottom=(772,394),port=(820,516),prow=(932,513),pavilion=(305,452),pavilionbase=(309,548),gate=(89,478),base=(102,632),cut3=(399,679),cut4=(502,627),cut5=(608,577),cut6=(674,504),arch=(941,309),landing=(986,304))),
'f':([1000,753],[30,35,-47,-9,4.1,-5,49.7],
 dict(spire=(339,102),back=(365,244),st=(352,457),east=(493,568),pavilion=(710,215),pavilionbase=(703,295),gate=(772,200),base=(781,258),arch=(56,474),bridge=(44,43))),
'g':([739,415],[-38,2.817,44,-2,7.028,1,34.97],
 dict(spire=(393,34),tablet=(411,101),bottom=(416,182),prow=(545,244),port=(459,251)))
}
def vector(c):
  x,y,z,tx,ty,tz,vfov=c
  return np.array([x,y,z,atan2(tx-x,z-tz),atan2(ty-y,hypot(x-tx,z-tz)),vfov])
def view(c):
  x,y,z,u,v,f=c
  t=hypot(x,z)
  return np.round([x,y,z,x+sin(u)*t,y+tan(v)*t,z-cos(u)*t,f],3)
def project(cam,wh,pt):
  w,h=wh
  u,v,F=cam[3:]
  f=h*.5/tan(F*pi/360)
  pos=np.array(pt)-cam[:3]
  a=pos[...,0]*sin(u)-pos[...,2]*cos(u)
  b=pos[...,1]
  r=f/np.maximum(.15,a*cos(v)+b*sin(v))
  return np.stack([w/2+(pos[...,0]*cos(u)+pos[...,2]*sin(u))*r,h/2-(b*cos(v)-a*sin(v))*r],axis=-1)
cams={}
for id,(wh,v,uv) in data.items():
  base=vector(v)
  pts=np.array([L[k] for k in uv.keys()])
  target=np.array(list(uv.values()))
  def err(cam):
    return np.r_[(project(cam,wh,pts)-target).flatten()/7,(cam-base)/[22,13,30,.28,.25,12]]
  c=least_squares(err,base,loss='soft_l1').x
  cams[id]=c
  print(id,view(c),np.linalg.norm(err(c)).round(2))

def estimate(id,x,y,z):
  cam=cams[id]
  w,h=data[id][0]
  x0,y0,z0,u,v,F=cam
  f=h*.5/tan(F*pi/360)
  a,b=(x-w/2)/f,(h/2-y)/f
  l=(z-z0)/(sin(u)*a-cos(u)*(cos(v)-sin(v)*b))
  return np.array([x0+l*(sin(u)*(cos(v)-sin(v)*b)+cos(u)*a),y0+l*(sin(v)+cos(v)*b),z])

# Paired skyline observations, with weak urban-scale priors to stabilise
# nearly parallel rays. The last two fitted points approximate the crest.
nodes={
  'blue':((-79,45,-124),(167,216),(60,251),None),
  'white':((-43,62,-180),(308,150),(550,221),None),
  'beige':((-67,94,-305),(273,91),(570,151),None),
  'red':((-42,88,-339),(316,107),(724,214),None),
  'brown':((3,94,-258),(415,87),(1090,49),None),
  'pagoda':((-262,144,-628),(68,27),(0,143),None),
  'hill':((193,72,-264),(899,134),None,(502,58)),
  'strip':((125,31,-133),(845,248),None,(606,133)),
  'white roof':((54,76,-214),(614,121),None,(251,9)),
  'blue tower':((37,98,-305),(527,86),None,(96,-12)),
  'thin tan':((15,91,-326),(484,96),None,(33,23))
}
keys='bce'
def joint(v):
  poses=v[:18].reshape(-1,6)
  pts=v[18:].reshape(-1,3)
  val=[(poses[1,0]-21.7)/1.071]
  for i,id in enumerate(keys):
    camera=poses[i]
    wh,c,uv=data[id]
    val.extend((camera-vector(c))/[11,8,26,.098,.107,6])
    for k,q in uv.items():
      weight=11 if k in ('spire','tablet','bottom','pavilion','pavilionbase','arch') else 23
      val.extend((project(camera,wh,L[k])-q)/weight)
    for j,(_,xyz) in enumerate(nodes.items()):
      target=xyz[i+1]
      if target:
        val.extend((project(camera,wh,pts[j])-target)/[18,21])
  for j,(_,xyz) in enumerate(nodes.items()):
    val.extend((pts[j]-xyz[0])/[24,13,-xyz[0][2]*.149])
  return np.array(val)
v=[vector(data[k][1]) for k in keys]
fit=least_squares(joint,np.r_[np.ravel(v),np.ravel([v[0] for v in nodes.values()])],loss='soft_l1')
for id,cam in zip(keys,fit.x[:18].reshape(-1,6)):
  cams[id]=cam
  print('cam',id,view(cam))
for name,pt in zip(nodes,fit.x[18:].reshape(-1,3)):
  print(name,pt.round(1),[project(cams[k],data[k][0],pt).round().astype(int).tolist() for k in keys])

