import {body,serif,frame,ink,icon,seal,plate,coin,label,jewel,line} from './atelier.js';
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const clamp=v=>Math.max(0,Math.min(1,v));
export function focus(b,i){
  if(i===b.hover)return;
  b.previous=b.hover;b.hover=i;if(b.werk)return;   // plastische Tafel: das Leuchten rechnet der Shader, nichts neu zeichnen
  b.focusTime=performance.now();b.dirty=true;
}
export function press(b,i){
  b.pressed=i;b.pressTime=performance.now();if(!b.werk)b.dirty=true;
}
// Nur während eines Übergangs neu zeichnen, auch im WebXR-Renderloop.
export function animate(b){
  if(b.werk){if(b.pressTime!=null&&performance.now()-b.pressTime>=150){b.pressed=-1;b.pressTime=null}return}
  const t=performance.now(),done=reduced?.matches||t-b.focusTime>=145||b.focusTime==null;
  if(done&&b.focusTime!=null){b.previous=-1;b.focusTime=null;b.dirty=true}
  if(b.pressTime!=null&&t-b.pressTime>=150){b.pressed=-1;b.pressTime=null;b.dirty=true}
  if(!done||b.pressTime!=null)b.dirty=true;
}
export function motion(b,i){
  if(b.werk)return {hot:0,down:0,id:i};
  const a=b.focusTime==null||reduced?.matches?1:1-(1-clamp((performance.now()-b.focusTime)/145))**3;
  const p=b.pressed===i&&b.pressTime!=null?clamp((performance.now()-b.pressTime)/150):1;
  return {hot:b.hover===i?a:b.previous===i?1-a:0,down:reduced?.matches?0:p<.24?.55+1.875*p:(1-p)/.76};
}
export function button(g,x,y,w,h,t,{sel=false,off=false,lock=false,sub='',color='#fff',size=26,align='center',fill=null,hot=0,down=0,tab=false,reserve=0,key='',price=false,id=-1}={}){
  g.save();
  if(off){hot=0;down=0}
  const seg=!t&&w<50,lit=seg&&fill?.startsWith('#'),main=!seg&&!lock&&!off&&(!!fill||w>=490&&h>=78&&align==='center'),cy=y+h/2,cx=x+w/2;
  const k=1+hot*.012-down*.035;
  g.translate(cx,cy+2.6*down-1.6*hot);g.scale(k,k);g.translate(-cx,-cy);
  const a=g.createLinearGradient(x,y,x,y+h);
  a.addColorStop(0,lit?fill:off?'#182838':sel?'#59452d':main?'#186065':lock?'#192b3d':price?'#374355':'#254158');
  a.addColorStop(1,lit?'#213045':sel?'#322839':main?'#0c323f':off?'#101e2c':'#102035');
  const r=seg?6:Math.min(14,h*.2),edge=lit?fill:sel?'#ffd18a':off?'#324254':main?'#68d7c6':price?'#b99b6b':lock?'#3c5064':'#56728a';
  if(g.werk){
    g.werk.knopf(x,y,w,h,seg?2:0,seg?(lit?-2:0):off?-1:sel?2:lock?0:1,lit?fill:sel?'#ffc860':off?'#27364a':main?'#4dffc0':lock?'#4a6078':price?'#ffd070':'#6fb4ff',id);
    plate(g,x-4,y+1,w+9,h+9,r+3,'#01050c8a');plate(g,x-2,y-2,w+4,h+4,r*.5,a);
    if(!seg){const f=g.createLinearGradient(x,y,x,y+h);f.addColorStop(0,'#ffffff24');f.addColorStop(.42,'#ffffff08');f.addColorStop(.5,'#00000000');plate(g,x+5,y+4,w-10,h-8,r*.7,f,sel?'#ffe2a04a':main?'#8ffbe03c':'#9cc8e826',1)}
  }else{
  plate(g,x,y+2,w,h,r,'#040d1a');plate(g,x,y,w,h,r,a,edge,sel?2.3:1.35);
  line(g,[x+r,y+2,x+w-r,y+2],sel?'#fff5b67a':'#d0f9ff26',1.5);
  if(hot||down){
    g.globalAlpha=clamp(hot+down);plate(g,x+1,y+1,w-2,h-2,r,'#2bf9e531','#90fff3',2.7);
    g.globalAlpha=down;plate(g,x+3,y+3,w-6,h-6,r,'#06142496','#fff1af',2);
    g.globalAlpha=1;
  }
  }
  if(seg){if(g.werk){g.restore();return}if(lit)line(g,[x+7,y+6,x+w-7,y+6],'#ffffff80',2);g.restore();return}
  if(!g.werk&&(sel||main||hot)){
    for(const j of [x+6,x+w-6])jewel(g,j,cy,4.2,hot?'#bafff5':'#ffd68a');
  }
  const left=align==='left',d=lock?31:tab?35:price?32:key?46:0;
  let tx=left?x+17+d:cx+d/2,tw=w-30-d-reserve;
  if(lock)icon(g,'Schloss',x+27,cy,24,'#c2cfdb');
  if(key){plate(g,x+16,cy-16,32,32,6,'#081729','#9dbfc4');label(g,key,x+32,cy,21,'#ffd484');}
  if(tab||price){
    g.font='700 '+size+'px '+body;
    const iw=Math.min(tw,g.measureText(t).width),ix=tx-iw/2-20;
    if(price)coin(g,ix,cy-h*.145,10);else icon(g,t,ix,cy,25,ink(color));
  }
  label(g,t,tx,sub?y+h*.336:cy,Math.min(size,h*(sub?.44:.68)),off?'#99afbf':sel&&(color==='#ffffff'||color==='#fff')?'#ffe5a8':color,align,tw);
  if(sub)label(g,sub,price&&!left?cx:tx,y+h*.727,Math.min(Math.round(size*.73),h*.32),off?'#8597ac':sel?'#fce4b8':'#bfd2e3',align,tw,false);
  g.restore();
}
export function bar(g,x,y,w,h,v,c){
  if(g.werk){g.werk.roehre(x,y,w,h,clamp(v),c);return}
  const r=Math.min(8,h*.43);plate(g,x,y,w,h,r,'#050f1e','#817460',1.5);
  const len=clamp(v)*(w-4);
  if(len>0){
    const a=g.createLinearGradient(x,y,x,y+h);a.addColorStop(0,'#ffffdd');a.addColorStop(.24,c);a.addColorStop(1,'#122434');
    plate(g,x+2,y+2,len,h-4,r*.65,a);
  }
  if(w>150)for(let i=1;i<4;i++)line(g,[x+w*i/4,y+2,x+w*i/4,y+h-2],'#09112268',1.5);
}
export function row(g,x,y,w,h,c='#5b8399'){
  if(g.werk){const f=g.createLinearGradient(x,y,x,y+h);f.addColorStop(0,'#1d3650');f.addColorStop(1,'#0f2036');g.werk.knopf(x,y,w,h,1,.6,c,-1);plate(g,x-1,y-1,w+2,h+2,4,f);const s=g.createLinearGradient(x,0,x+46,0);s.addColorStop(0,c);s.addColorStop(.12,c);s.addColorStop(1,'#00000000');g.globalAlpha=.55;g.fillStyle=s;g.fillRect(x+3,y+7,46,h-14);g.globalAlpha=1;return}
  plate(g,x,y,w,h,10,'#182d42cc','#385265');
  line(g,[x+2,y+12,x+2,y+h-12],c,3);
}
// Facettierter Stoff mit der echten Grund- und Akzentfarbe des Skins
export function robe(g,k,x,y){
  g.save();g.translate(x+24,y+21);
  const c=k.color,a=k.accent;
  line(g,[-9,-21,9,-21,23,-12,16,2,20,19,0,24,-20,19,-16,2,-23,-12],c,0,true);
  line(g,[-9,-21,0,-12,9,-21,0,12],'#050b1bc0',0,true);
  line(g,[-9,-21,-16,-11,0,19,-20,19,-16,2,-23,-12],'#ffffff28',0,true);
  line(g,[-9,-21,0,-2,9,-21],a,3);line(g,[-19,15,0,20,19,15],a,2.4);
  line(g,[0,-2,0,20],a,2);jewel(g,0,0,5,a);g.restore()
}
export function rune(g,r,x,y,s,c,lw=.07){
  if(!r)return;
  g.save();const cx=x+s/2,cy=y+s/2;
  seal(g,cx,cy,s*.45,null,c);
  const pts=(r.closed?[...r.pts,r.pts[0]]:r.pts).flatMap(([a,b])=>[x+s*(.22+.56*a),y+s*(.78-.56*b)]);
  g.lineJoin=g.lineCap='round';
  line(g,pts,'#040a18',s*lw*1.65);line(g,pts,ink(c),s*lw);line(g,pts,'#ffffff8a',s*lw*.32);
  if(!r.closed&&r.line==null){g.beginPath();g.arc(pts[0],pts[1],s*.06,0,7);g.fillStyle='white';g.fill()}
  g.restore()
}
export function bracer(g,W,H,s){
  [s.hp/s.maxHp,s.stamina/100,s.mana/s.maxMana].forEach((v,i)=>{
    const x=(i+.5)*W/3,w=W*.223,c=['#ff5266','#ffcc57','#4cbaff'][i],h=H-78;
    plate(g,x-w/2,39,w,H-54,14,'#09162a',i===0&&s.low?'#ff3d38':'#ddb775',s.low&&i===0?6:2);
    const f=clamp(v)*h,a=g.createLinearGradient(x-w/2,0,x+w/2,0);
    a.addColorStop(0,'#05091a');a.addColorStop(.4,c);a.addColorStop(1,'#16203a');
    if(f>0)plate(g,x-w/2+4,H-24-f,w-8,f,7,a);
    for(let j=1;j<=9;j++)line(g,[x-w/2+2,H-24-h*j/10,x-w/2+(j===5?17:9),H-24-h*j/10],'#ffefcc',2);
    seal(g,x,34,w*.61,['Herz','Sturm','Mana'][i],c);
  })
}
// Lange Sätze umbrechen statt stauchen: gleich lange Zeilen, eine zu lange Überschrift wird dabei kleiner
function umbruch(g,t,size,titel,max){
  const mass=(q,k)=>{g.font=`700 ${k*(titel?.94:1.10)}px ${titel?serif:body}`;return g.measureText(q).width};
  if(mass(t,size)<=max*1.12)return[{t,size}];
  const k=Math.min(size,titel?40:32),n=Math.ceil(mass(t,k)/max),ziel=mass(t,k)/n,aus=[''];
  for(const w of t.split(' ')){const alt=aus[aus.length-1],neu=alt?alt+' '+w:w;if(alt&&(mass(neu,k)>max||aus.length<n&&mass(neu,k)>ziel*1.08))aus.push(w);else aus[aus.length-1]=neu}
  return aus.map(q=>({t:q,size:k}));
}
// Schrift zwischen den Schwingen (v2/js/anzeigen.js): kein Kasten, nur ein weicher dunkler Hof und Gold im Titel
export function bannerFrei(g,W,H,lines){
  if(!lines.length)return;
  const viele=lines.length>3;
  lines=lines.flatMap((v,i)=>umbruch(g,String(v.t??v),i&&!v.big?36:viele?50:66,!i,W-150).map(q=>({...q,titel:!i,c:v.c||(i?'#e4f6ff':'#ffe3ac')})));
  g.save();g.translate(W/2,H*.56);g.scale(1,.30);const a=g.createRadialGradient(0,0,W*.05,0,0,W*.48);a.addColorStop(0,'#050d1cdd');a.addColorStop(.55,'#050d1c9c');a.addColorStop(1,'#050d1c00');g.fillStyle=a;g.fillRect(-W/2,-H*2,W,H*4);g.restore();
  const ab=lines.map(v=>v.size*1.22),sum=ab.reduce((x,y)=>x+y,0),k=Math.min(1,(H-96)/sum);let y=H*.565-sum*k/2;
  lines.forEach((v,i)=>{const h=v.size*k,m=y+ab[i]*k/2;y+=ab[i]*k;g.shadowColor='#01060fee';g.shadowBlur=14;g.shadowOffsetY=3;
    label(g,v.t,W/2,m,h,v.c,'center',W-150,true,v.titel);g.shadowBlur=0;g.shadowOffsetY=0;
    if(v.titel){const f=g.createLinearGradient(0,m-h*.45,0,m+h*.42),c=ink(v.c);f.addColorStop(0,'#fffdf4');f.addColorStop(.46,c);f.addColorStop(.54,c);f.addColorStop(1,'#fff3cf');g.fillStyle=f;g.fillText(v.t,W/2,m,W-150);}});
}
export function banner(g,W,H,lines){
  if(!lines.length)return;
  lines=lines.flatMap((v,i)=>umbruch(g,String(v.t??v),i&&!v.big?32:52,!i,W-150).map(q=>({...q,titel:!i,c:v.c||(i?'#e4f6ff':'#ffe3ac')})));
  const step=Math.min(57,(H-55)/lines.length),y=H/2-(lines.length-1)*step/2;
  const a=g.createLinearGradient(0,0,W,0);
  ['#08142100','#081421e8','#081421fa','#081421e8','#08142100'].forEach((v,i)=>a.addColorStop(i/4,v));
  g.fillStyle=a;g.fillRect(0,0,W,H);
  for(const yy of [Math.max(12,y-49),Math.min(H-12,H-y+49)]){
    line(g,[70,yy,W-70,yy],'#edc88e92',1.8);jewel(g,W/2,yy,7,'#96ede7');
  }
  lines.forEach((v,i)=>label(g,v.t,W/2,y+step*i,Math.min(step*.92,v.size),v.c,'center',W-78,true,v.titel))
}
export function plaque(g,W,H,t,sub){
  g.fillStyle='#061524';g.fillRect(0,0,W,H);frame(g,W,H);
  label(g,t,W/2,sub?H*.39:H*.51,sub?65:76,'#ffe5aa','center',W-100,true,true);
  if(sub)label(g,sub,W/2,H*.74,33,'#abe9ed','center',W-100);
}
