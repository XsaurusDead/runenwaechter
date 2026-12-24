"""Quest-Texturen flicken: Texturpunkte, an denen ein vereinfachtes Dreieck über seine Insel hinausragt, bekommen die Farbe der richtigen Körperstelle.
python3 uvflick.py <ordner> …   (Ordner aus uvflick.mjs aus)"""
import sys,os,json,io,numpy as np
from PIL import Image; from scipy.spatial import cKDTree; from scipy.ndimage import distance_transform_edt as edt, binary_erosion
GR=float(os.environ.get('GR','.030'))
for o in sys.argv[1:]:
    if not os.path.exists(o+'/pc.f32') or not os.path.exists(o+'/info.json'): print(os.path.basename(o),'keine Daten'); continue
    muster=any(q_ in o for q_ in ('Scarab','Mummy','TombG','TombW','Jackal','SandGolem','magier'))   # gemusterte Haut: am Inselrand vorsichtiger
    W=np.fromfile(o+'/pc.f32',np.float32).reshape(1024,1024,3); Q=np.fromfile(o+'/quest.f32',np.float32).reshape(-1,5); m=np.isfinite(W[...,0]); X=W[m]; g=np.linalg.norm(X.max(0)-X.min(0)); d,(i,j)=edt(~m,return_indices=True); D=W[i,j]   # Ränder fortgesetzt
    er=binary_erosion(m,iterations=3); de,(ti,tj)=edt(~er,return_indices=True); tief=de<=6; YY,XX=np.mgrid[:1024,:1024]; ti=np.where(tief,ti,YY); tj=np.where(tief,tj,XX)   # Farbe aus dem Inneren der Insel, am Rand ist sie schon vermischt
    k=Q[:,0].astype(np.int64); y,x=k//512,k%512; P=Q[:,1:4]; FL=Q[:,4]; a=np.full(len(k),9.0)
    ab_=np.stack([np.linalg.norm(D[y*2+dy,x*2+dx]-P,axis=1)/g for dy in (0,1) for dx in (0,1)],1); bs=ab_.argmin(1); a=ab_.min(1); by,bx=y*2+bs//2,x*2+bs%2
    rand=~(m[y*2,x*2]&m[y*2+1,x*2]&m[y*2,x*2+1]&m[y*2+1,x*2+1]); gut=np.zeros(512*512,bool); gut[k[(a<=GR)&~rand]]=True; s=(a>GR)|rand; konflikt=s&gut[k]; gm=np.zeros(512*512); np.maximum.at(gm,k[(a<=GR)&~rand],FL[(a<=GR)&~rand]); f=s&(~gut[k]|((a>GR)&(FL>4*gm[k]))); bm=np.zeros(512*512); np.maximum.at(bm,k,FL); T=cKDTree(X); wo=np.argwhere(m); out={}
    if f.any():
        _,n=T.query(P[f],k=4); ok_=k[f]; nah=a[f]<=GR; I2=i[by[f],bx[f]]; J2=j[by[f],bx[f]]   # am Inselrand: Farbe derselben Insel, sonst der nächsten Körperstelle
        for was in ('farbe','glut'):
            if not (os.path.exists(f'{o}/q_{was}.bild') and os.path.exists(f'{o}/p_{was}.bild')): continue
            q=Image.open(f'{o}/q_{was}.bild').convert('RGB'); p=np.asarray(Image.open(f'{o}/p_{was}.bild').convert('RGB').resize((1024,1024),Image.LANCZOS),np.float32); p0=p; p=p[ti,tj]; A=np.asarray(q.resize((512,512),Image.LANCZOS) if q.width!=512 else q,np.float32).copy(); alt=A.copy(); c=np.where(nah[:,None],p[I2,J2],p[wo[n][...,0],wo[n][...,1]].mean(1)); eig=np.zeros(512*512,bool); eig[ok_[nah&(np.abs(p0[I2,J2]-A.reshape(-1,3)[ok_]).max(1)<=(55 if muster else 30))]]=True; S_=np.zeros((512*512,3)); Z=np.zeros(512*512); np.add.at(S_,ok_,c); np.add.at(Z,ok_,1); neu=Z>0; B=A.reshape(-1,3); C_=np.zeros_like(S_); C_[neu]=S_[neu]/Z[neu,None]; fa_=np.zeros(512*512,bool); fa_[k[f&(a>GR)]]=True; neu&=fa_|(~eig&(np.abs(C_-B).max(1)>(45 if muster else 30))); B[neu]=C_[neu]; neu=neu.reshape(512,512)
            bel=np.zeros(512*512,bool); bel[k]=True; bel=bel.reshape(512,512); dd,(i2,j2)=edt(~neu,return_indices=True); fm=np.zeros(512*512); np.maximum.at(fm,ok_,FL[f]); r=(dd>0)&(dd<=2.3)&(~bel|((dd<=1.5)&(fm.reshape(512,512)[i2,j2]>4*bm.reshape(512,512)))); A[r]=A[i2[r],j2[r]]   # zwei Punkte Rand für die weiche Abtastung
            e=np.abs(A-alt).max(2); r|=neu; sicht=int(((e>40)&neu).sum()); n_big=q.width>512 or 'prunk' in o; L=os.path.getsize(f'{o}/q_{was}.bild')
            if sicht<(60 if n_big else 12)*(q.width/512)**0: continue
            voll=np.asarray(q,np.float32); n_=q.width   # nur die falschen Punkte ersetzen, in der Auflösung des Bildes
            if n_!=512: up=lambda X_,art: np.asarray(Image.fromarray(X_).resize((n_,n_),art),np.float32); M_=up((r*255).astype(np.uint8),Image.BILINEAR)[...,None]/255; voll=voll*(1-M_)+np.stack([up(A[...,c_].astype(np.float32),Image.BILINEAR) for c_ in range(3)],2)*M_
            else: voll=np.where(r[...,None],A,voll)
            b=Image.fromarray(np.clip(voll+.5,0,255).astype(np.uint8))
            for qu in (92,90,88,86,84,82):
                bb=io.BytesIO(); b.save(bb,'WEBP',quality=qu,method=6)
                if len(bb.getvalue())<1.15*L: break
            open(f'{o}/neu_{was}.webp','wb').write(bb.getvalue()); out[was]=(sicht,n_,qu,L,len(bb.getvalue()))
    print(os.path.basename(o),'falsch',int(f.sum()),'Konflikt',int(konflikt.sum()),out,flush=True)
