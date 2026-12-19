"""Make the Jiaxiu / Chengnan Shengji relief master and two projecting ornaments.
Run from the repository root in Blender. Panel coordinates are atlas units.
The pattern meshes are editable and keep their original scale in the .blend.
"""
import base64
import json
from math import cos, sin, pi, tau, hypot, atan2
from pathlib import Path

import bpy
import bmesh
import numpy as np

out = Path("bake")
out.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 3
scene.cycles.use_denoising = False
scene.cycles.use_preview_denoising = False
N = 2048
layout = {
    'phoenix': [0, 0, 16, 2], 'peony': [0, 2, 16, 2],
    'emblems': [0, 4, 8, 1.5], 'knots': [8, 4, 8, 1.5],
    'clouds': [0, 5.5, 12, 1.25], 'fret': [12, 5.5, 4, 1.25],
    'longevity': [0, 6.75, 5, 5], 'vine': [5, 6.75, 8, 3.5],
    'transom': [5, 10.25, 8, 1.5], 'sash': [13, 6.75, 1.5, 5],
    'glass': [14.5, 6.75, 1.5, 5], 'drip': [0, 11.75, 2.125, 2.125],
    'octagon': [2.125, 11.75, 2.125, 2.125], 'coins': [0, 13.875, 4.25, 2.125],
    'lion': [4.25, 11.75, 4.25, 4.25], 'tendril': [8.5, 11.75, 7.5, 2.125],
    'key': [8.5, 13.875, 7.5, 2.125], 'scroll': [16.5, 0, 4, 4]
}
verts, faces, objects = [], [], {}
def surface(fn, n, m, closed=False):
    start = len(verts)
    stride = n if closed else n+1
    for j in range(m+1):
        for i in range(stride):
            verts.append(fn(i/n, j/m))
            if j and (i or closed):
                k = start+j*stride
                a, b = k+(i-1)%stride, k+i
                faces.append((a-stride, b-stride, b, a))

def ball(x, y, z, a, b, c, angle=0, n=18):
    def point(u,v):
        x1, y1 = a*cos(u*tau)*sin(v*pi), b*sin(u*tau)*sin(v*pi)
        return (x+x1*cos(angle)-y1*sin(angle),y+y1*cos(angle)+x1*sin(angle),z-c*cos(v*pi))
    surface(point,n,max(5,n//2),True)

def path(points):
    def at(t):
        n=len(points)-1
        j=min(n-1,int(t*n))
        w=t*n-j
        a,b,c,d=points[max(j-1,0)],points[j],points[j+1],points[min(j+2,n)]
        return [v+.5*w*(r-p+w*(2*p-5*v+4*r-s+w*(3*(v-r)+s-p))) for p,v,r,s in zip(a,b,c,d)]
    return at

def tube(points, radius=.06, z=.02, thick=1, n=10, m=0, profile=1):
    """Closed elliptical or chamfered section around a plane curve."""
    fn = points if callable(points) else path(points)
    def cell(u,t):
        i = round(t*steps)
        x,y,h,dx,dy,r = frames[i]
        def signed(v):
            return abs(v)**profile*(1 if v>0 else -1)
        # Across = (dy,-dx). Cosine followed by -sin gives outward winding.
        return (x+dy*r*signed(cos(u*tau)),y-dx*r*signed(cos(u*tau)),h-thick*r*signed(sin(u*tau)))
    frames = []
    steps = m or (32 if callable(points) else max(8,len(points)*5))
    for i in range(steps+1):
        t=i/steps
        p,q,l=fn(t),fn(max(0,t-.0003)),fn(min(1,t+.0003))
        dx,dy=l[0]-q[0],l[1]-q[1]
        norm=max(.000001,hypot(dx,dy))
        r = radius(t) if callable(radius) else radius
        frames.append((p[0],p[1],z if len(p)<3 else p[2],dx/norm,dy/norm,r))
    surface(cell,n,steps,True)
    end=len(verts)
    start=end-(steps+1)*n
    faces.append(tuple(range(start+n-1,start-1,-1)))
    faces.append(tuple(range(end-n,end)))

def stick(a,b,r=.05,z=.02,t=1):
    tube([a,b],r,z,t,8,1,.27)

def frame(x,y,w,h,r=.052,z=.025):
    p=[(x,y),(x+w,y),(x+w,y+h),(x,y+h)]
    for i in range(4):
        stick(p[i],p[(i+1)%4],r,z)
        ball(*p[i],z,r*1.08,r*1.08,r,n=10)

def loop(x,y,a,b,r=.04,z=.01,begin=0,end=tau,n=46):
    tube(lambda t:(x+a*cos(begin+(end-begin)*t),y+b*sin(begin+(end-begin)*t)),r,z,1,10,n)

def petal(x,y,angle,length,width,z=.02,curve=0):
    def pt(t):
        v=curve*sin(t*pi)
        return (x+cos(angle)*length*t+v*sin(angle),y+sin(angle)*length*t-v*cos(angle),z+.035*sin(pi*t))
    tube(pt,lambda t:.002+width*sin(t*pi)**.64,.01,.61,12,14)
    tube(lambda t:(*pt(t*.89)[:2],pt(t*.89)[2]+width*.53*sin(pi*t*.89)),lambda t:.004+width*.124*(1-t),m=11,n=7)

def rosette(x,y,r,z=.025,leaves=9,angle=0):
    for j in range(leaves):
        a=j*tau/leaves+angle
        petal(x+r*.146*cos(a),y+r*.146*sin(a),a,r*.85,r*.183,z,r*.075)
    loop(x,y,r*.225,r*.225,r*.054,z+.085,n=28)
    ball(x,y,z+.095,r*.179,r*.179,.097,n=20)

def spiral(x,y,r,a,s,depth=.04,breadth=.085,turn=1.29):
    def p(t):
        theta=a+turn*tau*s*t
        rad=r*(1-.929*t)
        return (x+rad*cos(theta),y+rad*sin(theta),depth+.024*t)
    tube(p,lambda t:breadth*(.6+.53*sin(t*pi)),m=39)
    ball(*p(1),breadth*.89,breadth*.89,breadth*.85,n=12)

def finish(name):
    x,y,w,h=layout[name]
    xyz=np.array(verts)
    for i,extent in enumerate((w,h)):
        low,high=xyz[:,i].min(),xyz[:,i].max()
        pad=.028
        if low<pad or high>extent-pad:
            xyz[:,i]=pad+(xyz[:,i]-low)*(extent-pad*2)/(high-low)
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(xyz.tolist(),[],faces)
    geo.update()
    for poly in geo.polygons:
        poly.use_smooth = len(poly.vertices)==4
    obj=bpy.data.objects.new(name,geo)
    scene.collection.objects.link(obj)
    obj.location=(x,16-y-h,0)
    objects[name]=obj
    verts.clear()
    faces.clear()

def floral_border(x,y,s,r,h):
    for j in range(3):
        length=(j+1)*r*.596
        tube([(x,y),(x+s*.18,y+h*.22),(x+s*length*.74,y+h*.58),(x+s*length,y+h*(.975-.18*j))],
             lambda t:.017+.063*sin(pi*t),.062,.81)
    for j in range(2):
        spiral(x+s*r*(.69+.64*j),y+h*(.22+j*.38),r*.303,pi/2,-s,.08,.036)
    petal(x+s*.04,y+.042,s*.91+pi*(s<0),r*.79,r*.123,.11,r*.101)

def dragon():
    # Right of the pearl the animal has a long curling tail. Model the
    # ridged body, fin, swept crest, two open claws and the whiskers
    # separately so that their shadows cross one another.
    spline=path([(9.141,1.187,.176),(9.612,.991,.134),(10.292,.586,.145),
                 (11.012,.636,.151),(12.117,1.385,.175),(12.819,1.434,.168),
                 (13.522,.656,.113),(14.261,.336,.119),(14.895,.466,.161),
                 (15.146,.941,.144),(14.887,1.289,.197),(14.477,1.157,.219)])
    def radius(t):return .046+.219*(1-t**2)
    tube(spline,radius,thick=.77,n=22,m=154)
    def ridge(t,u,z=0.):
        x,y,h=spline(t)
        a,b,_=spline(max(0.,t-.002))
        c,d,_=spline(min(1.,t+.002))
        r=radius(t)
        scale=r*u/max(.00001,hypot(c-a,d-b))
        return x-(d-b)*scale,y+(c-a)*scale,h+z+r*.77*max(0,1-u*u)**.5
    for i in range(27):
        t=.045+.028*i
        for j in range(3):
            u=-.88+.559*j
            a=t+.013*(j%2)
            tube([ridge(a,u),ridge(a+.008,u+.158),ridge(a+.009,u+.391),
                  ridge(a,u+.574)],.019,thick=.72,n=7,m=6)
        if i<24:
            x,y,z=ridge(t,.927)
            tube([(x,y,z),(x+.09,y+.119,z+.021),(x+.23,y+.187,z+.014)],
                 lambda v:.007+.047*(1-v),n=8,m=9)
    for x,y in [(10.058,.848),(12.327,1.346)]:
        tube([(x,y,.096),(x+.289,y-.123,.222),(x+.404,.404,.246),(x+.689,.327,.254)],
             lambda v:.064+.039*sin(pi*v))
        for j in range(3):
            tube([(x+.628,.361,.263),(x+.787+.12*j,.163+.16*j,.26),
                  (x+.957+.107*j,.194+.156*j,.281)],lambda v:.067-.063*v)
    for j in range(5):
        tube([(9.323,1.26,.21),(9.669,1.536-j*.125,.236),(10.11,1.386-j*.133,.218),
              (10.431+j*.095,1.671-j*.16,.199)],lambda v:.011+.068*sin(pi*v)**.78)
    ball(9.208,1.241,.208,.497,.339,.212,-.172,44)
    ball(8.896,1.105,.319,.364,.104,.132,-.073,28)
    ball(8.612,1.206,.303,.112,.146,.087,n=22)
    ball(9.061,1.314,.407,.114,.107,.051,n=22)
    ball(9.036,1.31,.446,.053,.048,.028,n=16)
    tube([(8.858,1.366),(9.081,1.484),(9.361,1.451),(9.637,1.751)],
         lambda v:.021+.059*sin(pi*v),.438)
    tube([(8.671,.894),(9.083,.883),(9.32,1.091)],.053,.258)
    for i in range(5):
        x=8.752+i*.078
        tube([(x,1.037),(x-.029,.938+i*.01)],lambda v:.028-.023*v,.312,m=5)
    for k in range(2):
        tube([(8.662,1.206),(8.512,1.043),(8.634,.691-.12*k),(9.13,.563-.12*k),
              (9.433,.246-.093*k)],.026,.353)
    spiral(9.829,.394,.243,pi*.6,-1,.074,.044)
    spiral(13.962,1.402,.314,-pi*.41,1,.09,.043)
    floral_border(15.85,.086,-1,.634,1.744)

def lintel():
    # The left-hand bird has a comb, two tiers of primary feathers and a
    # returning tail. Leave raised ribbons of cloud between the animals.
    dragon()
    for d in [-1]:
        def p(x,y):return 8+d*x,y
        def line(pts,r,z):tube([p(x,y) for x,y in pts],r,z,.69)
        def feather(x,y,a,l,w,z,t):petal(*p(x,y),a if d>0 else pi-a,l,w,z,t*d)
        ball(*p(3.46,.69),.086,.998,.333,.173,.12*d,n=42)
        line([(3.64,.71),(2.53,.521),(2.067,.824),(1.811,1.37),(1.189,1.49)],lambda t:.089+.093*sin(pi*t),.135)
        ball(*p(1.242,1.438),.151,.325,.187,.108,n=24)
        ball(*p(1.154,1.479),.246,.069,.068,.048,n=16)
        feather(1.08,1.416,pi+.22,.482,.059,.173,-.056)
        for j in range(3):
            feather(1.27,1.559,.057+j*.114,1.195-j*.197,.054,.142+j*.024,.036)
            line([(1.721,1.22-j*.109),(1.45,1.188-j*.12),(1.19,.97-j*.169)],.029,.133)
        for j in range(9):
            feather(2.789+j*.129,.837-.032*j,1.29-j*.127,.92+.224*sin(pi*j/9),.107,.184+.011*j,-.145)
        for j in range(7):
            feather(3.379+.122*j,.735-.024*j,1.05-j*.094,.532,.097,.297,-.102)
        for j in range(6):
            line([(3.974,.73),(4.573,.801-j*.079),(5.36,1.586-j*.187),(6.534,1.676-j*.199),(7.24-j*.184,1.36-j*.184)],
                 lambda t:.025+.067*sin(pi*t),.089+.014*j)
            spiral(*p(6.332-j*.179,1.344-j*.157),.304,pi*.18 if d>0 else pi*.82,-d,.081,.038,1)
        for j in range(4):
            feather(1.951+.276*j,.78-.051*j,-1.15,.517,.076,.119,.092)
        floral_border(8+d*7.839,.111,-d,.753,1.776)
        spiral(*p(.56,.598),.451,pi*.48,-d,.094,.072)
        for j in range(3):
            feather(.088,.82,1.28-.44*j,.617-.062*j,.09,.09,.082)
        for j in range(4):
            for i in range(4):
                x=2.944+j*.284
                y=.542+.106*i+.027*(j%2)
                line([(x,y),(x+.086,y-.04),(x+.174,y+.021)],.021,.258)
        for i in range(4):
            x=4.377+.681*i
            spiral(*p(x,.277),.176,.214,1,.104,.041)
    spiral(8.491,.528,.453,pi*.52,-1,.142,.061)
    tube([(8.,.184),(7.916,.696),(8.095,.947),(8.,1.271)],.065,.081)
    rosette(8,1.397,.397,.089,8)
    finish('phoenix')
    for d in [-1,1]:
        def p(t):return (8+d*(.14+t*7.322),1+.446*sin(t*5*pi),.06)
        tube(p,.079,n=12,m=104)
        for j in range(5):
            x=8+d*(.858+1.469*j)
            s=1-2*(j%2)
            spiral(x,1-s*.043,.459,pi/2*s,d*-s,.071,.073)
            for i in range(3):
                a=pi/2+.41*(i-1)
                petal(x+d*.13*(i-1),1-s*.41,-s*a,.403,.124,.046,.038)
        for j in [1,3]:
            rosette(8+d*(.834+1.469*j),1.15,.727,.138,12)
        floral_border(8+d*7.884,.122,-d,.65,1.78)
    rosette(8,1,.924,.127,13)
    rosette(8,1,.585,.248,9,.185)
    finish('peony')
    for k in range(2):
        for d in [-1,1]:
            floral_border(4+d*3.917,.126,-d,.641,1.22)
            cx=4+d*1.307
            for j in range(4):
                a=j*pi/2
                def p(u,v):return cx+cos(a)*u-sin(a)*v,.75+sin(a)*u+cos(a)*v
                tube([p(.051,-.123),p(.167,-.418),p(.477,-.465),p(.6,-.249),p(.323,-.075),p(.032,.165)],
                     lambda t:.049+.048*sin(t*pi),.104+.011*j,.8)
                if k:
                    petal(*p(.097,.099),a,.484,.101,.168,-.049)
                else:
                    spiral(*p(.306,.313),.237,a+pi,1,.096,.047)
            rosette(cx,.75,.278,.166,6)
            for j in range(10):
                a=tau*j/10
                ball(cx+.411*cos(a),.75+.384*sin(a),.159,.052,.052,.051,n=10)
            for j in [-1,1]:
                petal(cx+j*.54,.73,pi*(j<0),.657,.102,.071,.176*j)
        finish(['emblems','knots'][k])
lintel()

def openwork():
    for d in [-1,1]:
        def p(x,y):return 6+d*x,y
        def ribbon(pts,r):tube([p(x,y) for x,y in pts],r,.047,1.07,12,55,.43)
        ribbon([(0,.565),(.82,.257),(1.648,.939),(2.496,1.125),(3.345,.287),(4.395,.196),(5.389,.914),(5.961,1.108)],
               lambda t:.085+.083*sin(t*pi*4)**2)
        ribbon([(.312,.724),(.613,1.11),(1.078,1.097),(1.31,.837),(.86,.414),(.312,.62)],.098)
        ribbon([(3.489,.127),(3.153,.301),(2.805,.7),(2.393,.61),(2.139,.304),(1.646,.199),(1.442,.48),(1.696,.74)],.092)
        ribbon([(5.94,.163),(5.163,.21),(4.75,.759),(4.289,1.048),(3.619,.881),(3.756,.426),(4.144,.57)],.109)
        stick(p(5.899,.11),p(5.899,1.14),.074)
    rosette(6,.624,.622,.058,5,pi*.5)
    finish('clouds')
    for i in range(3):
        x=.126+i*1.257
        line=[(x,.114),(x,1.13),(x+1.252,1.13),(x+1.252,.112),(x+.377,.112),(x+.377,.795),(x+.875,.795),(x+.875,.48)]
        for a,b in zip(line,line[1:]):stick(a,b,.094)
    finish('fret')
    # A stylised round shou ligature from the side of the top storey.
    frame(.098,.098,4.804,4.804,.063)
    for rad in (2.356,2.158):
        loop(2.5,2.5,rad,rad,.061,n=118)
    for j in range(4):
        a=j*pi/2
        def p(u,v):return 2.5+cos(a)*u-sin(a)*v,2.5+sin(a)*u+cos(a)*v
        spiral(*p(1.994,1.987),.309,a+pi/2,1,.012,.047)
        for k in range(2):
            b=1.232+k*.262
            stick(p(b,2.367),p(2.367,b),.052)
    for s in [-1,1]:
        stick((.318,2.5+s*.111),(4.682,2.5+s*.111),.059)
        for d in [-1,1]:
            def p(u,v):return 2.5+d*u,2.5+s*v
            def line(seq):
                for a,b in zip(seq,seq[1:]):stick(p(*a),p(*b),.071,.033)
            line([(.068,2.22),(.068,.63),(1.697,.63),(1.697,.411)])
            line([(.372,2.113),(.372,.911),(1.368,.911),(1.368,1.183),(.737,1.183),(.737,1.739)])
            line([(.735,1.544),(1.052,1.544),(1.052,1.857)])
            line([(1.09,.622),(1.09,.354),(.713,.354),(.713,.122)])
            line([(1.678,.549),(1.912,.549),(1.912,.948)])
            line([(.328,.566),(.328,.311),(.079,.311)])
    finish('longevity')
    frame(.096,.092,7.808,3.316,.069)
    for d in [-1,1]:
        def p(x,y):return 4+d*x,y
        def line(seq,r,z=.084):tube([p(*pt) for pt in seq],r,z,.87,12,64,.83)
        line([(0,1.71),(.841,.742),(1.669,.419),(2.425,.811),(2.778,1.927),(2.392,2.716),
              (1.605,2.908),(.773,2.339),(.976,1.584),(1.727,1.196),(2.561,1.829),(3.071,2.382),(3.897,2.694)],.123)
        line([(.461,.135),(.93,.736),(1.126,1.587),(1.773,2.23),(2.638,2.031),(3.396,1.33),(3.765,.125)],.124,.166)
        for i in range(6):
            x=[.445,1.715,2.841,3.277,3.492,1.74][i]
            y=[2.83,1.842,2.934,.74,2.035,2.838][i]
            r=[.483,.519,.428,.573,.406,.474][i]
            spiral(*p(x,y),r,pi*.47,d*(-1)**i,.176,.081)
            for j in range(3):
                a=pi*.57+j*.462
                petal(*p(x+.16,y-.12),a if d<0 else pi-a,r*.999,.087,.149,d*.207)
        line([(.117,3.351),(.779,3.01),(1.611,3.184),(2.62,2.961),(3.743,3.352)],.061)
        line([(.134,.162),(.826,.472),(1.698,.261),(2.62,.469),(3.743,.196)],.066)
    rosette(4,1.868,.597,.19,7)
    finish('vine')
    for j in range(8):
        x=j+.5
        line=[(-.433,.424),(-.194,.108),(.183,.108),(.433,.424),(.433,1.066),(.183,1.39),(-.194,1.39),(-.433,1.066),(-.433,.424)]
        for a,b in zip(line,line[1:]):
            stick((x+a[0],a[1]),(x+b[0],b[1]),.056)
        if j%2:
            rosette(x,.752,.412,.05,7,.021*j)
    for y in [.11,1.39]:stick((.05,y),(7.947,y),.056)
    finish('transom')
    # Two tall diamond sashes. Stop each muntin at the edge of the central
    # rectangular cartouche instead of drawing it through the field.
    for k in range(2):
        for d in [-1,1]:
            for n in range(-5,20):
                t=.423-k*.031
                b=(n+.5)*t
                def at(x):return (x,b+(x-.75)*d*.93)
                x0=max(.04,.75+(.026-b)/.93 if d>0 else .75+(b-4.97)/.93)
                x1=min(1.46,.75+(4.976-b)/.93 if d>0 else .75+(b-.026)/.93)
                edges=[x0,x1]+[x for x in [.546,.954,.75+(1.679-b)/(.93*d),.75+(3.328-b)/(.93*d)] if x0<x<x1]
                edges.sort()
                if x0>=x1:continue
                for l,r in zip(edges,edges[1:]):
                    x,y=at((l+r)/2)
                    if r-l<.01 or (.546<x<.954 and 1.679<y<3.328):continue
                    if k:
                        stick(at(l),at(r),.022,.021+d*.006,1.16)
                    else:
                        # The front transom is made of staggered, broken
                        # lines. Add a shallow elbow where each pair meets.
                        u=l
                        while u<r-.0001:
                            w=min(r,u+t/.93)
                            x1,y1=at(u)
                            x2,y2=at(w)
                            xm=(x1+x2)*.5
                            ym=(y1+y2)*.5+(-1)**n*d*.071*(w-u)/.455
                            stick((x1,y1),(xm,ym),.021,.024+d*.006,1.21)
                            stick((xm,ym),(x2,y2),.021,.024+d*.006,1.21)
                            u=w
        frame(.535,1.65,.43,1.7,.042)
        frame(.594,1.735,.312,1.522,.014,.067)
        frame(.042,.042,1.416,4.916,.025)
        for s in [-1,1]:
            y=2.5+s*.88
            for d in [-1,1]:
                tube([(.75+d*.214,y),(.75+d*.198,y+.139*s),(.75+d*.064,y+.21*s),(.75,y+.355*s)],.029,.032)
                if not k:
                    stick((.75+d*.231,y),(.75+d*.418,y+s*.226),.022,.053)
                    stick((.75+d*.418,y+s*.226),(.75+d*.674,y+s*.221),.022,.053)
        finish('glass' if k else 'sash')
openwork()

def rounds():
    c=1.0625
    ball(c,c,.01,1.001,1.001,.123,n=52)
    for r in (.947,.821,.643):
        loop(c,c,r,r,.034,.133,n=64)
    for i in range(24):
        a=i*tau/24
        ball(c+.725*cos(a),c+.725*sin(a),.133,.057,.057,.057,n=10)
    rosette(c,c,.621,.16,10)
    finish('drip')
    frame(.094,.086,1.937,1.948,.05)
    for i in range(8):
        def p(rad,j=0):
            a=(i+j+.5)*pi/4
            return c+cos(a)*rad,c+sin(a)*rad
        stick(p(.49),p(.49,1),.054)
        stick(p(.614),p(.614,1),.032)
        stick(p(.594),p(1.033,1),.044)
        stick(p(.594),p(1.033,-1),.044)
    finish("octagon")
    for x in (.829,2.125,3.421):
        loop(x,c,.715,.944,.067,n=56)
        for d in [-1,1]:
            tube([(x+d*.63,c-.389),(x+d*.471,c),(x+d*.63,c+.389)],.063)
            tube([(x-.406,c+d*.746),(x,c+d*.568),(x+.406,c+d*.746)],.063)
    finish("coins")
    for d in [-1,1]:
        def p(t):return 3.75+d*(.072+3.632*t),1.061+.531*sin(t*3*pi)
        tube(p,.067,m=72)
        for j in range(3):
            x=3.75+d*(.726+1.196*j)
            y=1.04-.055*(-1)**j
            spiral(x,y,.514,pi/2*(-1)**j,d*(-1)**(j+1),.065,.061)
            for i in [-1,0,1]:
                a=pi/2*(-1)**(j+1)+.68*i
                petal(x,y-.31*(-1)**j,a,.609,.109,.066,.081*i)
    rosette(3.75,1.06,.68,.057)
    finish('tendril')
    for i in range(3):
        x=.12+i*2.43
        frame(x+.678,.43,1.074,1.265,.071)
        for d in [-1,1]:
            for s in [-1,1]:
                def p(u,v):return x+1.211+d*u,1.061+s*v
                for seq in [[(.537,.187),(.902,.187),(.902,.494),(.535,.494)],
                            [(1.215,.049),(1.215,.741),(.86,.741),(.86,.974)],
                            [(.543,.614),(.543,.942),(.041,.942),(.041,.633)]]:
                    for a,b in zip(seq,seq[1:]):
                        stick(p(*a),p(*b),.07)
    finish("key")
rounds()

def sculptures():
    c=2.125
    # Guardian mask. Carved cheeks, teeth, brows and lobed mane project
    # out from the post. These two ornaments are also exported in 3D.
    ball(c,2.15,.094,1.439,1.38,.728,n=44)
    ball(c,1.018,.432,1.046,.329,.394,n=28)
    ball(c,.904,.614,.748,.191,.332,n=32)
    for d in [-1,1]:
        ball(c+d*1.217,3.232,.134,.535,.745,.29,-d*.49,28)
        loop(c+d*1.263,3.357,.323,.389,.112,.327,n=32)
        ball(c+d*.445,1.736,.653,.622,.418,.516,-d*.084,32)
        for j in range(3):
            ball(c+d*(.169+.223*j),1.336,.896,.132,.193,.126,d*.056*j,14)
        ball(c+d*.675,2.59,.731,.36,.338,.231,n=24)
        ball(c+d*.626,2.565,.895,.195,.199,.167,n=22)
        ball(c+d*.626,2.565,1.042,.105,.105,.063,n=12)
        loop(c+d*.677,2.549,.39,.36,.072,.862,n=38)
        tube([(c+.098*d,2.442,.736),(c+.386*d,2.182,.898),(c+.974*d,2.226,.773),
             (c+1.118*d,2.467,.628)],lambda t:.046+.029*sin(t*pi))
        for j in range(3):
            tube([(c+d*.191,3.159+j*.082,.579),(c+d*.397,3.293+j*.079,.511),
                  (c+d*.874,3.306+j*.057,.469)],lambda t:.015+.031*sin(t*pi))
        for j in range(5):
            a=pi*(.187+.149*j)
            ball(c+d*(.474+.233*cos(a)),1.705+.124*sin(a),1.139,.028,.03,.037,n=12)
        spiral(c+d*1.101,1.012,.267,.422,d,.711,.042)
        tube([(c+d*.51,1.393,1.014),(c+d*.562,1.182,1.029),(c+d*.515,1.022,1.054)],
             lambda t:.018+.108*(1-t)**.72,n=12)
        tube([(c+d*.143,.861,.499),(c+d*.374,.572,.47),(c+d*.192,.372,.397),(c+d*.123,.223,.365)],
             lambda t:.011+.094*(1-t)**.7,n=12)
        tube([(c+d*.124,2.79,.792),(c+d*.601,3.017,.847),(c+d*1.08,2.965,.717),(c+d*1.512,3.103,.356)],
              lambda t:.061+.103*sin(pi*t),n=14)
        for j in range(3):
            y=3.188-j*.562
            ball(c+d*1.49,y-.414,.244,.505,.52,.381,n=24)
            spiral(c+d*1.466,y-.431,.439,pi*.472,-d,.523,.081)
        spiral(c+d*.291,2.004,.226,.37,d,1.124,.064)
        for j in range(3):
            tube([(c+d*.561,1.781,.949),(c+d*1.061,1.53-.173*j,.819),(c+d*1.143,1.188-.116*j,.594),
                  (c+d*.943,.868-.091*j,.698)],lambda t:.017+.047*sin(pi*t))
    for j in range(5):
        x=c+(j-2)*.647
        y=3.74-.086*(j-2)**2
        ball(x,y,.229,.391,.398,.362,n=22)
        spiral(x,y,.315,1,-1,.546,.067)
    ball(c,2.149,.953,.414,.271,.323,n=32)
    for d in [-1,1]:
        ball(c+d*.203,2.109,1.183,.091,.082,.107,n=16)
    finish('lion')
    # S-shaped earthenware scroll on the small gables of the gateway.
    def coil(t):
        a=-pi*.562+1.561*tau*t
        r=(1.541-1.44*t)
        return 2.018+1.097*r*cos(a),2.273+r*sin(a)
    def width(t):return .174+.224*(1-t)**.762
    tube(coil,width,.0,.74,16,90,.475)
    for d in [-1,1]:
        for k in [-.68,.016,.66]:
            def p(t):
                x,y=coil(t)
                a=-pi*.562+1.561*tau*t
                return (x+width(t)*k*cos(a),y+width(t)*k*sin(a),d*width(t)*.733)
            tube(p,lambda t:width(t)*(.146 if k else .239),m=76)
    tube([(.067,.364),(.916,.443),(1.891,.731),(2.797,1.315),(3.465,1.954)],lambda t:.292-.143*t,.0,.91,14)
    for i in range(3):
        tube([(2.106+i*.424,.832+i*.471),(2.924+i*.339,.837+i*.566),(3.484+i*.222,1.312+i*.661)],
            lambda t:.028+.181*(1-t**2),.0,1.02,12)
    finish('scroll')
sculptures()

def project(name, goal):
    """Quantize the local coordinates of a decimated replica, keeping the master."""
    obj=objects[name]
    # Weld the pole vertices of the ellipsoids on the working copy only.
    clone=obj.copy()
    clone.data=obj.data.copy()
    scene.collection.objects.link(clone)
    bm=bmesh.new()
    bm.from_mesh(clone.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.0001)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.to_mesh(clone.data)
    bm.free()
    modifier=clone.modifiers.new('Display mesh','DECIMATE')
    obj.data.calc_loop_triangles()
    modifier.ratio=min(1,goal/len(obj.data.loop_triangles))
    modifier.use_collapse_triangulate=True
    bpy.context.view_layer.update()
    ev=clone.evaluated_get(bpy.context.evaluated_depsgraph_get())
    data=ev.to_mesh()
    data.calc_loop_triangles()
    indices=np.array([tuple(p.vertices) for p in data.loop_triangles],'<u2')
    points=np.array([tuple(v.co) for v in data.vertices],np.float64)
    low,high=points.min(0),points.max(0)
    span=high-low
    print(name,'project',len(points),len(indices),span,flush=True)
    assert .35*goal<len(indices)<goal*3 and len(points)<65535 and np.all(span>.01),name
    values=np.uint8(255*(points-low)/span+.5)
    ev.to_mesh_clear()
    lowdata=clone.data
    bpy.data.objects.remove(clone,do_unlink=True)
    bpy.data.meshes.remove(lowdata)
    def blob(arr):return base64.b64encode(arr.tobytes()).decode('ascii')
    return dict(min=low.tolist(),size=span.tolist(),vertices=blob(values),triangles=blob(indices))

metadata = dict(blender=bpy.app.version_string,engine='Cycles',layout=layout,
                parts={'lion':project('lion',9850),'scroll':project('scroll',2040)})
print('Mesh export complete', flush=True)
mat=bpy.data.materials.new('Data - world XY and occlusion')
mat.use_nodes=True
nodes=mat.node_tree.nodes
nodes.clear()
link=mat.node_tree.links.new
def node(kind,x,y):
    a=nodes.new('ShaderNode'+kind)
    a.location=(x,y)
    return a
geom=node('NewGeometry',-1020,0)
encode=node('VectorMath',-828,0)
encode.operation='MULTIPLY_ADD'
encode.inputs[1].default_value=(.49,.49,.49)
encode.inputs[2].default_value=(.5,.5,.5)
link(geom.outputs['Normal'],encode.inputs[0])
sep=node('SeparateXYZ',-620,0)
link(encode.outputs[0],sep.inputs[0])
ao=node('AmbientOcclusion',-848,-244)
ao.inputs['Distance'].default_value=.253
ao.samples=24
range_ao=node('Math',-610,-233)
range_ao.operation='MULTIPLY_ADD'
range_ao.inputs[1].default_value=.812
range_ao.inputs[2].default_value=.188
link(ao.outputs['AO'],range_ao.inputs[0])
pack=node('CombineXYZ',-411,0)
for j in (0,1):link(sep.outputs[j],pack.inputs[j])
link(range_ao.outputs[0],pack.inputs[2])
emit=node('Emission',-206,0)
link(pack.outputs[0],emit.inputs[0])
target=node('OutputMaterial',0,0)
link(emit.outputs[0],target.inputs['Surface'])

for o in objects.values():
    o.data.materials.append(mat)
    o.select_set(True)
bpy.ops.mesh.primitive_plane_add(size=16,location=(8,8,-.67))
receiver=bpy.context.object
receiver.name='UV bake receiver - project down from 1.73'
receiver.data.materials.append(mat)
im=bpy.data.images.new('Ornament XY AO',width=N,height=N,float_buffer=True,alpha=False)
im.colorspace_settings.name='Non-Color'
tex=node('TexImage',-240,-323)
tex.image=im
nodes.active=tex
for name,o in objects.items():o.select_set(name!='scroll')
bpy.context.view_layer.objects.active=receiver
opts=scene.render.bake
opts.margin=0
opts.use_clear=True
opts.use_selected_to_active=True
opts.cage_extrusion=2.4
opts.max_ray_distance=3.3
opts.use_cage=False
print('Selected master objects',len(bpy.context.selected_objects),flush=True)
assert len(bpy.context.selected_objects)==len(objects)
bpy.ops.object.bake(type='EMIT',use_selected_to_active=True,margin=0,cage_extrusion=2.4,max_ray_distance=3.3)
rgba=np.empty(N*N*4,np.float32)
im.pixels.foreach_get(rgba)
rgb=rgba.reshape(N,N,4)[::-1,:,:3].copy()
np.save(out/'ornaments.npy',rgb)
nodes.remove(tex)
bpy.data.images.remove(im)
bpy.data.objects.remove(receiver,do_unlink=True)
for name in layout:
    if name=='scroll':continue
    x,y,w,h=[round(i*N/16) for i in layout[name]]
    tile=rgb[y:y+h,x:x+w]
    cover=np.mean(tile[:,:,2]>.06)
    print(name,round(cover,3),np.std(tile,axis=(0,1)),flush=True)
    assert .02<cover<.98 and np.all(np.isfinite(tile)),name
(out/'carvings.json').write_text(json.dumps(metadata,ensure_ascii=False))
# Keep the editable high resolution models in studio lighting.
library={}
for name,col in {'Limestone':(.62,.579,.512),'Rosewood':(.14,.05,.024),
                 'Clay':(.484,.168,.044),'Tile':(.129,.29,.239)}.items():
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.diffuse_color=(*col,1)
    bsdf=m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(*col,1)
    bsdf.inputs['Roughness'].default_value=.31 if name=='Tile' else .659
    library[name]=m
for name,o in objects.items():
    key='Rosewood'
    if name in ('lion','phoenix','clouds','knots','peony','emblems','coins','fret'):key='Limestone'
    if name=='scroll':key='Clay'
    if name=='drip':key='Tile'
    o.data.materials[0]=library[key]
    o.select_set(False)
bpy.ops.object.light_add(type='AREA',location=(4,16,10))
bpy.context.object.data.energy=3522
bpy.context.object.data.size=6
bpy.ops.object.light_add(type='AREA',location=(16,5,11))
bpy.context.object.data.energy=1366
bpy.context.object.data.size=11
bpy.ops.object.camera_add(location=(10.4,8,28))
scene.camera=bpy.context.object
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=22
scene.render.resolution_x=2100
scene.render.resolution_y=1720
scene.cycles.samples=24
scene.render.bake.use_selected_to_active=False
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Carvings.blend'), compress=True)
