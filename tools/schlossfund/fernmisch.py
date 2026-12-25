# fernmisch.py <basis_fern.bin> <ziel> <stufen> <andere_fern.bin>:<regex> … : nimmt für passende Bausteine die Listen aus der anderen Datei, höchstens <stufen> Stufen je Teil
import json,struct,sys,re
def lies(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[:4])[0]; D=b[4+n:]; E={}
    for e in json.loads(b[4:4+n]):
        P=[]
        for k in range(4,len(e),2): P.append((e[k],e[k+1],D[e[k]*2:(e[k]+e[k+1])*2] if e[k]>=0 else None))
        E[(e[0],e[1])]=(e[2],e[3],P)
    return E
E=lies(sys.argv[1]); m=int(sys.argv[3])
for a in sys.argv[4:]:
    p,r=a.split(':',1); R=re.compile(r); N=lies(p)
    for k in [k for k in E if R.search(k[0])]: del E[k]
    for k,v in N.items():
        if R.search(k[0]): E[k]=v
kopf=[];daten=b'';ab=0
for (n,i),(ec,z,P) in E.items():
    q=[n,i,ec,z]; da={}
    for a,c,d in P[:m]:
        if d is None: q+=[a,c]; continue
        if a not in da: da[a]=ab; daten+=d; ab+=len(d)//2
        q+=[da[a],c]
    kopf.append(q)
j=json.dumps(kopf,separators=(',',':'),ensure_ascii=False).encode(); j+=b' '*((4-len(j)%4)%4); open(sys.argv[2],'wb').write(struct.pack('<I',len(j))+j+daten); print(sys.argv[2],len(kopf),'Einträge',ab,'Indizes')
