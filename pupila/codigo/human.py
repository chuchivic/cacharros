"""Niño base (MakeHuman): morfología + ropa ajustada + pose por skinning lineal."""
import os; RAIZ=os.environ.get('CORTO',os.getcwd())   # carpeta de trabajo: assets/, tex/, seq/, out/, film/
import numpy as np, json, os
from math import radians
S=RAIZ
MH=S+'/dl/mh/makehuman/data'; DB=S+'/dl/deb/x/usr/share/makehuman/data'
def load_base():
    v=[];vt=[];f=[];g=None
    for l in open(MH+'/3dobjs/base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': v.append([float(x) for x in p[1:4]])
        elif p[0]=='vt': vt.append([float(x) for x in p[1:3]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f' and g=='body':
            f.append([tuple(int(a) for a in q.split('/')[:2]) for q in p[1:]])
    fv=np.array([[a[0]-1 for a in q] for q in f]); ft=np.array([[a[1]-1 for a in q] for q in f])
    return np.array(v),np.array(vt),fv,ft
def target(V,path,w):
    for l in open(MH+'/targets/'+path):
        if l[0]=='#' or not l.strip(): continue
        p=l.split(); V[int(p[0])]+=w*np.array([float(x) for x in p[1:4]])
def load_proxy(path):
    z=np.load(DB+'/'+path+'.npz'); refs=[];w=[];off=[];sc=np.ones(3);on=False;ds=None;dele=[];mode=None
    sdef={}
    for l in open(DB+'/'+path+'.mhclo'):
        if l[0]=='#' or not l.strip(): continue
        p=l.split()
        if p[0] in('x_scale','y_scale','z_scale'): sdef['xyz'.index(p[0][0])]=(int(p[1]),int(p[2]),float(p[3])); continue
        if p[0]=='verts': mode='v'; continue
        if p[0]=='delete_verts': mode='d'; continue
        if mode=='v':
            try: float(p[0])
            except: mode=None; continue
            if len(p)==1: refs.append([int(p[0])]*3); w.append([1,0,0]); off.append([0,0,0])
            else: refs.append([int(x) for x in p[:3]]); w.append([float(x) for x in p[3:6]]); off.append([float(x) for x in p[6:9]])
        elif mode=='d':
            i=0
            while i<len(p):
                if i+2<len(p) and p[i+1]=='-': dele+=range(int(p[i]),int(p[i+2])+1); i+=3
                else:
                    if p[i]!='-': dele.append(int(p[i]))
                    i+=1
    return dict(refs=np.array(refs),w=np.array(w),off=np.array(off),sdef=sdef,dele=dele,fv=z['fvert'],ft=z['fuvs'],vt=z['texco'],n=len(z['coord']))
def fit(P,V):
    sc=np.ones(3)
    for a,(i,j,d) in P['sdef'].items(): sc[a]=abs(V[i,a]-V[j,a])/d
    return (V[P['refs']]*P['w'][:,:,None]).sum(1)+P['off']*sc
def rot(axis,deg):
    a=np.array(axis,float); a/=np.linalg.norm(a); t=radians(deg); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]])
    return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def between(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); c=np.cross(a,b); s=np.linalg.norm(c)
    return np.eye(3) if s<1e-8 else rot(c,np.degrees(np.arctan2(s,a@b)))
class Rig:
    def __init__(s,V):
        k=json.load(open(MH+'/rigs/default.mhskel')); W=json.load(open(MH+'/rigs/default_weights.mhw'))['weights']
        J={n:V[i].mean(0) for n,i in k['joints'].items()}
        s.b={n:(J[x['head']],J[x['tail']],x['parent']) for n,x in k['bones'].items()}
        s.order=[]; todo=dict(s.b)
        while todo:
            for n in list(todo):
                if todo[n][2] is None or todo[n][2] in s.order: s.order.append(n); del todo[n]
        s.idx={n:i for i,n in enumerate(s.order)}; s.W=np.zeros((len(V),len(s.order)))
        for n,l in W.items():
            if n in s.idx:
                for i,w in l: s.W[i,s.idx[n]]+=w
        z=s.W.sum(1)==0; s.W[z,s.idx['root']]=1; s.W/=s.W.sum(1,keepdims=True)
        s.R={n:np.eye(3) for n in s.order}
    def solve(s):
        s.M={}
        for n in s.order:
            h,t,p=s.b[n]
            if p is None: s.M[n]=(s.R[n],h-s.R[n]@h)
            else:
                RP,TP=s.M[p]; R=RP@s.R[n]; s.M[n]=(R,RP@h+TP-R@h)
    def pt(s,n,x): R,T=s.M[n]; return R@x+T
    def head(s,n): return s.pt(n,s.b[n][0])
    def tail(s,n): return s.pt(n,s.b[n][1])
    def aim(s,n,frm,to):
        """gira hueso n (y descendientes) para llevar dirección frm->to en mundo"""
        Rp=s.M[s.b[n][2]][0]; Q=between(frm,to); s.R[n]=Rp.T@Q@Rp@s.R[n]; s.solve()
    def ik(s,side,tgt,pole):
        u='upperarm01.'+side; l='lowerarm01.'+side; w='wrist.'+side
        A=s.head(u); L1=np.linalg.norm(s.head(l)-A); L2=np.linalg.norm(s.head(w)-s.head(l))
        d=tgt-A; D=min(np.linalg.norm(d),(L1+L2)*.995); d/=np.linalg.norm(d)
        a=np.arccos((L1**2+D**2-L2**2)/(2*L1*D)); p=pole-d*(pole@d); p/=np.linalg.norm(p)
        E=A+L1*(np.cos(a)*d+np.sin(a)*p)
        s.aim(u,s.head(l)-A,E-A); s.aim(l,s.head(w)-s.head(l),A+d*D-s.head(l))
    def skin(s,V,W):
        Rs=np.array([s.M[n][0] for n in s.order]); Ts=np.array([s.M[n][1] for n in s.order])
        out=np.zeros_like(V)
        for i in range(len(s.order)):
            m=W[:,i]>0
            if m.any(): out[m]+=W[m,i:i+1]*(V[m]@Rs[i].T+Ts[i])
        return out
def make_child(targets):
    V,vt,fv,ft=load_base()
    for p,w in targets: target(V,p,w)
    return V,vt,fv,ft
