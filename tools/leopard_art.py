#!/usr/bin/env python3
# Draws the Full Leopard sprite sheet (art/leopard/full.png) from a small 3D model: python3 tools/leopard_art.py
# The beast is built from balls on bones, seen from 8 sides, then toon shaded and inked. Edit a pose here and draw again.
import math, random, sys, os
from PIL import Image
W, H = 112, 100          # one frame; the ground under him is at (W/2, H-16)
FOOT = 16
PITCH = math.radians(16); K = .72
# where he looks on the screen, degrees, 90 = towards you. The sheet's rows: the five drawn sides; the game mirrors the first, second and last for the left
DIRS = [32, 58, 90, 270, 305]
INK = (24, 16, 14, 255)
FUR = [(128,66,30,255),(186,104,34,255),(230,148,38,255),(250,184,66,255)]
PALE = [(178,118,68,255),(222,168,104,255),(246,210,150,255),(255,236,190,255)]
SPOT = [(34,16,24,255),(46,22,30,255),(62,30,34,255),(92,50,36,255)]
F_CORE, F_MID, F_EDGE = (17,9,28,255), (58,27,94,255), (128,70,190,255)
L = (-.35,.72,.6); L = tuple(v/math.hypot(*L) for v in L)

class Scene:
    def __init__(s, yaw): s.yaw = math.radians(yaw); s.buf = {}
    def view(s, p):
        x,y,z = (v*K for v in p); c,sn = math.cos(s.yaw), math.sin(s.yaw)
        xr = x*c+z*sn; zr = -x*sn+z*c
        yv = y*math.cos(PITCH)-zr*math.sin(PITCH); d = zr*math.cos(PITCH)+y*math.sin(PITCH)
        k = 1+d*.004
        return (W*.50+xr*k, H-FOOT-yv*k, d, k)
    def unview(s, n):
        nx,ny,nz = n; c,sn = math.cos(s.yaw), math.sin(s.yaw)
        y = ny*math.cos(PITCH)+nz*math.sin(PITCH); zr = -ny*math.sin(PITCH)+nz*math.cos(PITCH)
        return (nx*c-zr*sn, y, nx*sn+zr*c)
    def ball(s, c, r, part, mat, rp):
        sx,sy,d,k = s.view(c); r = r*.78 if mat=='flame' else r; rr = max(.6 if mat=='flame' else .75, r*k*K)
        for py in range(int(sy-rr)-1, int(sy+rr)+2):
            for px in range(int(sx-rr)-1, int(sx+rr)+2):
                if not (0<=px<W and 0<=py<H): continue
                dx,dy = (px+.5-sx)/rr, (py+.5-sy)/rr; q = dx*dx+dy*dy
                if q > 1: continue
                nz = math.sqrt(1-q); dep = d+nz*r*K
                if (px,py) not in s.buf or dep > s.buf[(px,py)][0]:
                    n = s.unview((dx,-dy,nz))
                    # rp: the same place on the resting body, so that the spots stay on the skin when he moves
                    s.buf[(px,py)] = (dep, part, mat, (dx,-dy,nz), (rp[0]+n[0]*r, rp[1]+n[1]*r, rp[2]+n[2]*r))
    def tube(s, pts, rs, part, mat='fur', rest=None):
        rest = rest or pts
        for k in range(len(pts)-1):
            a,b,ra,rb = pts[k],pts[k+1],rest[k],rest[k+1]; n = int(math.dist(a,b)*4)+2
            for i in range(n+1):
                t = i/n
                s.ball(tuple(a[j]+(b[j]-a[j])*t for j in range(3)), rs[k]+(rs[k+1]-rs[k])*t, part, mat, tuple(ra[j]+(rb[j]-ra[j])*t for j in range(3)))

def spline(P, n=16):
    out = []
    for k in range(len(P)-1):
        p0,p1,p2,p3 = P[max(k-1,0)],P[k],P[k+1],P[min(k+2,len(P)-1)]
        for i in range(n):
            t = i/n
            out.append(tuple(.5*((2*p1[c])+(-p0[c]+p2[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t*t+(-p0[c]+3*p1[c]-3*p2[c]+p3[c])*t*t*t) for c in range(3)))
    return out+[P[-1]]

# ---- a pose: how far the body moves and where each paw is ----
REST = dict(bob=0, stretch=1, chest=0, rump=0, head=(0,0), jaw=0,
            FR=(9.2,2,0), FL=(9.2,2,0), BR=(-13.6,2.6,0), BL=(-16.1,2.6,0),   # paws: x, height, sideways
            tail=0, flame=1, phase=0)

def body(S, P):
    q = dict(REST, **P); bob, st, ch, ru = q['bob'], q['stretch'], q['chest'], q['rump']
    hx, hy = q['head']
    # a point of the trunk: stretched along x, the chest and the rump rise and fall on their own
    def B(x, y, z=0):
        t = max(0.0, min(1.0, (x+12)/21))
        return (x*st, y+bob+ru*(1-t)+ch*t, z)
    def Hd(x, y, z=0): return (x*st+hx, y+bob+ch+hy, z)
    def tube(pts, rs, part, mat='fur', f=B):
        S.tube([f(*p) for p in pts], rs, part, mat, [tuple(p) if len(p)==3 else (p[0],p[1],0) for p in pts])
    tube([(-12,19.5,0),(-4,18.2,0),(2,19,0),(7,20,0)], [6.2,5.0,6.2,7.4], 'trunk')
    tube([(-10,21.5,0),(0,21,0),(8,23.5,0)], [4.2,3.8,5.0], 'trunk')
    neck = [B(9,22.5), ((B(13,27)[0]+Hd(13,27)[0])/2, (B(13,27)[1]+Hd(13,27)[1])/2, 0), Hd(16,30.5)]
    S.tube(neck, [5.2,4.0,3.5], 'neck', 'fur', [(9,22.5,0),(13,27,0),(16,30.5,0)])
    tube([(16.5,31.5,0),(18,31.3,0)], [5.4,5.0], 'head', f=Hd)
    tube([(17,29.5,3),(18.5,29,2)], [2.6,2.2], 'head', f=Hd); tube([(17,29.5,-3),(18.5,29,-2)], [2.6,2.2], 'head', f=Hd)
    tube([(19,29.6,0),(23,29,0)], [3.1,2.2], 'head', 'muzzle', f=Hd)
    j = q['jaw']
    S.tube([Hd(18,28), Hd(21.5,27.2-j)], [2.4,1.5], 'head', 'pale')
    if j > 1: S.tube([Hd(18.5,27.8), Hd(22,28.2-j*.45)], [1.4,.9], 'mouth', 'mouth')
    for s in (1,-1):
        tube([(15.5,34.5,s*3),(15,37.4,s*3.6),(14.8,38.6,s*3.7)], [1.9,1.2,.5], 'ear%d'%s, f=Hd)
    for s,side in ((1,'R'),(-1,'L')):
        z = s*5.2
        # front leg: shoulder on the body, elbow behind the line, paw where the pose says
        px,py,pz = q['F'+side]; sh = B(7,20,s*4.2); paw = (px*st if py<6 else px, py, z+s*pz)
        up = max(0, py-2)
        el = ((sh[0]+paw[0])/2-2.6-up*.12, (sh[1]+paw[1])/2+.8, z+s*pz*.6)
        wr = (paw[0]-1.6+ (up*.06), paw[1]+2.4-up*.05, paw[2])
        S.tube([sh, el, wr, (paw[0]-.6, paw[1]+.9, paw[2])], [4.6,2.6,1.9,1.6], 'front%d'%s, 'fur', [(7,20,s*4.2),(5.5,13,z),(7.6,4.4,z),(8.6,2.9,z)])
        S.tube([(paw[0]-.2, paw[1]-.6, paw[2]), (paw[0]+2.8, paw[1]-.7, paw[2])], [2.1,1.8], 'front%d'%s, 'paw')
        # hind leg: haunch, knee forward, hock back
        px,py,pz = q['B'+side]; hip = B(-12,19,s*3.8); paw = (px*st, py, z+s*pz); dx = paw[0]-hip[0]
        kn = (hip[0]+4+dx*.45, hip[1]-6.5+(py-2.6)*.35, z); hk = (paw[0]-1.6-max(0,dx)*.15, paw[1]+4.4-max(0,-dx-6)*.12, z+s*pz*.8)
        S.tube([hip, kn, (kn[0]-1.5,kn[1]-1.5,z)], [5.6,3.6,3.0], 'hind%d'%s, 'fur', [(-12,19,s*3.8),(-8,12.5,z),(-9.5,11,z)])
        S.tube([(kn[0]-1.5,kn[1]-1.5,z), hk, (paw[0],paw[1],paw[2])], [2.9,1.7,1.5], 'hind%d'%s, 'fur', [(-9.5,11,z),(-15,7,z),(-13.6,2.6,z)])
        S.tube([(paw[0]+.2, paw[1]-1.2, paw[2]), (paw[0]+3.2, paw[1]-1.3, paw[2])], [2.1,1.8], 'hind%d'%s, 'paw')
    # the tail: q['tail'] 0 = hangs and curls up, 1 = straight out behind
    a = [(-17,21,0),(-24,18,1),(-28,11,2),(-31,7,3),(-35,8,3),(-36,12,3)]
    b = [(-17,21,0),(-23,22,.5),(-29,22.5,1),(-34,22,1.5),(-39,22.5,2),(-42,25,2)]
    t = q['tail']; sw = q['phase']
    pts = [tuple(a[i][c]+(b[i][c]-a[i][c])*t for c in range(3)) for i in range(6)]
    pts = [(B(p[0],p[1])[0], p[1]+bob+ru+math.sin(sw*6.283-i*.9)*i*.35, p[2]) for i,p in enumerate(pts)]
    tail = spline(pts)
    S.tube(tail, [2.0-1.0*i/(len(tail)-1) for i in range(len(tail))], 'tail')
    # ---- the flames: an open arch over the shoulders, each end going round a front leg ----
    ph = q['phase']; fk = q['flame']
    if fk <= 0: return q, Hd, B
    def arch(a):
        a = math.radians(a); p = (8-4*math.cos(a)-7.5*math.sin(a), 26+17*math.cos(a)*(.75+.25*fk), 14.5*math.sin(a)*fk)
        return (p[0]*st, p[1]+bob+ch, p[2])
    def flame(P, r0, r1, licks, o0):
        C = spline(P,14); n = len(C)
        S.tube(C, [max(.45,(r0+(r1-r0)*i/(n-1))*(1+.16*math.sin(i*.45-ph*6.283)))*min(1,.5+.5*fk) for i in range(n)], 'flame', 'flame')
        for li,(t,Hh) in enumerate(licks):
            # the tongues travel down the flame and swell as they go: one wave, always the same way round
            t = t + .09*ph; Hh = Hh*fk*(1+.34*math.sin(ph*6.283-li*1.9))
            i = int(t*(n-1)); p = C[min(i,n-1)]; qq = C[min(i+9,n-1)]
            o = [p[j]-o0[j] for j in range(3)]; ln = math.hypot(*o) or 1; o = [v/ln for v in o]
            curl = 1.3*math.sin(ph*6.283-li*1.9+1.6)
            def at(k,up,back=0,base=p): return (base[0]+o[0]*k-back, base[1]+o[1]*k+up, base[2]+o[2]*k)
            lick = spline([p, at(2.8,.6,.6), at(2.0+curl*.5,Hh*.6,1.6), at(3.4-curl,Hh,3.2)], 10)
            S.tube(lick, [max(.35,2.1*(1-j/(len(lick)-1))**.85) for j in range(len(lick))], 'flame', 'flame')
            small = spline([qq, at(3.2,0,0,qq), at(3.6,Hh*.35,1.5,qq), at(4.8-curl,Hh*.45,2.4,qq)], 8)
            S.tube(small, [max(.3,1.1*(1-j/(len(small)-1))) for j in range(len(small))], 'flame', 'flame')
    for s in (1,-1):
        z = s*5.2; px,py,pz = q['F'+('R' if s>0 else 'L')]; lift = max(0,py-2); e = arch(s*116)
        def leg(x,y,zz): return (x*st+(px-9.2)*(1-y/20), y+bob*min(1,y/14)+lift*(1-y/20), zz+s*pz*(1-y/20))
        path = [arch(0),arch(s*40),arch(s*80),e,leg(11,15,z+s*4),leg(9.5,11.5,z+s*3.4),leg(6,11,z+s*3),leg(3,9,z+s*2.5)]
        flame(path, 2.7, .5, [(.03,8.5),(.12,6),(.21,8),(.31,5.5),(.41,6.5)], (9,24+bob,0))
    tip = tail[-1]
    for li,(dx,h) in enumerate(((0,8),(-1.8,5),(1.6,4.5))):
        h = h*fk*(1+.3*math.sin(ph*6.283-li*2.1)); c = 1.2*math.sin(ph*6.283-li*2.1+1.6)
        l = spline([tip,(tip[0]+dx-1.5-c*.4,tip[1]+2.5,tip[2]),(tip[0]+dx+.8+c,tip[1]+h*.65,tip[2]),(tip[0]+dx-1.4-c,tip[1]+h,tip[2])],10)
        S.tube(l, [max(.35,2.4*(1-j/(len(l)-1))**.8) for j in range(len(l))], 'flame', 'flame')
    return q, Hd, B

# spots are chosen once, on the resting body, so they never crawl
def make_spots():
    pts = []
    for yaw in (0,90,180,270):
        S = Scene(yaw); body(S, dict(flame=0))
        pts += [v[4] for v in S.buf.values() if v[2]=='fur']
    r = random.Random(11); r.shuffle(pts); spots = []
    for p in pts:
        small = p[1]<12 or p[0]>12; gap = (3.0 if small else 4.0)/K*.92
        if all(math.dist(p,q)>(gap+g)/2 for q,g,_,_ in spots): spots.append((p,gap,small,r.random()*6.28))
    return spots
SPOTS = make_spots()
def spotted(p):
    for q,g,small,a in SPOTS:
        d = math.dist(p,q)
        if d > 4: continue
        if small:
            if d < .95/K*.9: return 1
        else:
            if d < .6/K: return 2
            if d < (1.5/K)*.92+.3*math.sin(math.atan2(p[1]-q[1],p[0]-q[0])*3+a): return 1
    return 0

def draw(yaw, P):
    S = Scene(-yaw); q, Hd, B = body(S, P); buf = S.buf
    img = Image.new('RGBA',(W,H),(0,0,0,0)); px = img.load(); n4 = ((1,0),(-1,0),(0,1),(0,-1))
    for (x,y),(dep,part,mat,nv,p) in buf.items():
        if mat=='flame': continue
        if mat=='mouth': px[x,y] = (90,24,36,255); continue
        lam = max(0,sum(a*b for a,b in zip(nv,L))); tone = 0 if lam<.16 else 1 if lam<.42 else 2 if lam<.84 else 3
        pale = mat in ('muzzle','pale','paw'); nm = S.unview(nv)
        if part in ('trunk','neck') and (nm[1]<-.45 or (part=='neck' and nm[0]>.35 and nm[1]<.25)): pale = True
        col = (PALE if pale else FUR)[tone]
        if mat=='fur' and not pale:
            s = spotted(p)
            if s==1: col = SPOT[tone]
            elif s==2: col = FUR[max(0,tone-1)]
        px[x,y] = col
    for (x,y),(dep,part,mat,nv,p) in buf.items():
        if mat!='flame': continue
        edge = any((x+i,y+j) not in buf or buf[(x+i,y+j)][2]!='flame' or buf[(x+i,y+j)][0]<dep-4 for i,j in n4)
        near = any((x+2*i,y+2*j) not in buf or buf[(x+2*i,y+2*j)][2]!='flame' for i,j in n4)
        px[x,y] = F_EDGE if edge else F_MID if near else F_CORE
        if any((x+i,y+j) in buf and buf[(x+i,y+j)][2]!='flame' and buf[(x+i,y+j)][0]>dep+1.6 for i,j in n4): px[x,y] = INK
    ink = []
    for y in range(H):
        for x in range(W):
            me = buf.get((x,y))
            for i,j in n4:
                o = buf.get((x+i,y+j))
                if not o: continue
                if me is None: ink.append((x,y)); break
                if o[1]!=me[1] and o[0]>me[0]+1.2 and me[2]!='flame': ink.append((x,y)); break
    for c in ink: px[c] = INK
    def dot(p,c,dx=0,dy=0):
        sx,sy,d,_ = S.view(p); x,y = int(sx)+dx, int(sy)+dy
        if (x,y) in buf and buf[(x,y)][0] < d+1.4 and buf[(x,y)][2]!='flame': px[x,y] = c
    for s in (1,-1):
        e = Hd(20.2,32.4,s*2.9)
        for dx,dy,c in ((-1,-1,INK),(0,-1,INK),(1,-1,INK),(-1,0,INK),(0,0,(150,240,110,255)),(1,0,INK)): dot(e,c,dx,dy)
        for i in range(3): dot(Hd(20.8+i*.3,30.8-i*.7,s*2.6),(60,24,30,255))
        dot(Hd(23.4,27.8,s*1.2),INK)
    for dx,dy in ((0,0),(1,0),(0,1)): dot(Hd(25,29.8),(70,30,34,255),dx,dy)
    if q['jaw'] <= 1:
        for i in range(6): dot(Hd(24.6-i*.8,27.6-i*.1,1.8+i*.12),INK)
    else:
        for s in (1,-1):
            for c,dy in (((255,250,235,255),0),((255,250,235,255),1)): dot(Hd(22.5,28,s*1.3),c,0,dy)
    for s,side in ((1,'R'),(-1,'L')):
        fx,fy,fz = q['F'+side]; bx,by,bz = q['B'+side]; st = q['stretch']
        for x0,y0,z0 in ((fx*(st if fy<6 else 1)+2.8, fy-1.4, s*(5.2+fz)), (bx*st+3.2, by-2.0, s*(5.2+bz))):
            for k in (-1.1,.2,1.5): dot((x0+1.2,y0+.6,z0+k), INK)
    return img

# ---- the movements (the order is the order of the frames in the sheet; game.js knows these numbers) ----
def idle(u):
    b = math.sin(u*6.283)
    return dict(bob=b*.6, head=(0,b*.5), tail=0, phase=u)
def run(u):      # a gallop: the back legs drive, the body stretches out, the front legs catch, everything folds under
    a = u*6.283
    def paw(base, off, reach, high):
        v = a+off; return (base+reach*math.sin(v), 2+high*max(0,math.cos(v)), 0)
    return dict(bob=2.6*math.sin(a+1.2), stretch=1+.13*math.sin(a), chest=2.2*math.sin(a+2.2), rump=2.2*math.sin(a-.6), head=(1.8*math.sin(a), 1.2*math.sin(a+.6)-2),
                FR=paw(9, 0, 11, 8), FL=paw(9, -.7, 11, 8), BR=paw(-13, 3.3, 10, 7), BL=paw(-15, 2.6, 10, 7), tail=.85, phase=u*1)
def claw(side, k):   # 0 = the paw drawn back high, 1 = the blow, 2 = follow through, 3 = back
    o = 'L' if side=='R' else 'R'
    paws = [(3,24,3), (21,13,0), (17,3,-4), (11,3,0)][k]
    d = dict(stretch=[.95,1.1,1.06,1][k], chest=[4,-1,-3,0][k], rump=[-2,1,1,0][k], head=[(-2,1),(3,-3),(2,-4),(0,-1)][k], jaw=[2,4,3,0][k],
             tail=[.3,.8,.6,.2][k], phase=k/4, BR=(-14,2.6,0), BL=(-16,2.6,0))
    d['F'+side] = paws; d['F'+o] = (8,2,0); return d
def crouch(u): return dict(bob=-6, stretch=1.02, head=(1,-1), FR=(14,2,1), FL=(12,2,1), BR=(-10,2.6,1), BL=(-12,2.6,1), tail=.5, phase=u)
def leap(u):   return dict(bob=4, stretch=1.14, chest=1, rump=-1, head=(2,-2), jaw=3, FR=(21,15,0), FL=(19,13,0), BR=(-22,9,0), BL=(-23,7,0), tail=1, phase=u)
def bite(k):   return dict(bob=-1-k*.6, chest=-4, rump=3, head=(2+k*1.4,-12+k), jaw=4-k*2, FR=(15,2,3), FL=(17,4,-3), BR=(-15,2.6,2), BL=(-18,2.6,2), tail=.8, phase=.2+k*.4)
def roar(u):   return dict(bob=0, chest=4, rump=-4, head=(-3,4+math.sin(u*6.283)), jaw=5, FR=(12,2,1), FL=(12,2,1), BR=(-12,2.6,0), BL=(-15,2.6,0), tail=.2, phase=u)

FRAMES = ([idle(i/6) for i in range(6)]                       # 0-5 idle
        + [run(i/8) for i in range(8)]                        # 6-13 run
        + [claw('R',k) for k in range(4)]                     # 14-17 right paw
        + [claw('L',k) for k in range(4)]                     # 18-21 left paw
        + [leap(0), leap(.5)]                                 # 22-23 in the air
        + [dict(crouch(0),flame=0), dict(crouch(.25),flame=.55), dict(roar(.5),flame=1.45), dict(roar(.75),flame=1.2)]   # 24-27 the change
        + [bite(0), bite(1)])                                 # 28-29 the jaws on something lying under him

if __name__ == '__main__':
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
    sheet = Image.new('RGBA', (W*len(FRAMES), H*len(DIRS)), (0,0,0,0))
    for r,yaw in enumerate(DIRS):
        for i,f in enumerate(FRAMES): sheet.paste(draw(yaw,f), (i*W, r*H))
        print('side', yaw, flush=True)
    sheet.save(os.path.join(root,'art','leopard','full.png'), optimize=True)
