// Sternensiegel • Vektorwerkstatt für Canvas 2D. Alle Maße in logischen Pixeln.
export const body='"Alegreya Sans", "Segoe UI", sans-serif', serif='"Cinzel", Georgia, "Times New Roman", serif';
const gold='#f5d399', ice='#7ef4ea', tau=Math.PI*2;
export const icons={
  Weltenglobus:'M32 6a26 26 0 1 1 0 52a26 26 0 1 1 0-52M6 32h52M32 6C15 16 15 48 32 58C49 48 49 16 32 6M12 16Q32 26 52 16M12 48Q32 38 52 48',
  Zauberladen:'M32 55Q21 45 5 49V13Q19 10 32 20Q45 10 59 13V49Q43 45 32 55V20M12 22l12 4M12 30l12 4M12 38l8 2M45 20Q44 29 38 31Q44 33 45 41Q47 33 53 31Q47 29 45 20Z',
  Spiegel:'M32 5C8 5 8 45 32 45S56 5 32 5ZM8 26C8 57 56 57 56 26M32 50V59M19 59H45M24 28L36 16M30 33L40 23',
  'Skin-Laden':'M24 7L13 13L4 33L14 38L20 26L12 53Q32 62 52 53L44 26L50 38L60 33L51 13L40 7L32 20ZM25 9L22 19L32 24L42 19L39 9M32 24V56M18 45L27 36M46 45L37 36',
  Stabständer:'M6 58L38 19L45 26ZM39 19L38 10L47 14L56 5L54 17L60 22L45 26M30 30L34 34M14 9L16 17L23 19L16 21L14 29L12 21L5 19L12 17ZM49 40V55M42 47H56',
  Lesepult:'M16 8H52C61 8 61 19 52 19H47M13 46H43C35 49 37 57 44 57H11C4 57 4 46 13 46L17 16C17 8 10 8 8 15H16M53 8Q48 9 47 20L44 57M24 23H39M23 31H37M22 39H31',
  Trophäenwand:'M16 8H48Q48 37 32 41Q16 37 16 8ZM16 14H5Q5 32 23 32M48 14H59Q59 32 41 32M32 41V49L20 56H44L32 49M32 15L34 20L39 21L34 23L32 29L30 23L25 21L30 20Z',
  Einstellungen:'M26 5H38L40 13L47 16L54 13L60 24L54 29V36L60 41L54 51L46 48L40 52L38 59H26L24 52L18 48L10 51L4 41L10 36V29L4 24L10 13L17 16L24 13ZM32 21A11 11 0 1 1 32 43A11 11 0 1 1 32 21Z',
  Feuer:'M34 4C36 19 15 20 17 36L9 30C4 52 22 59 32 59C51 59 62 41 50 21L44 33Q46 15 34 4ZM31 58Q18 53 33 34Q47 52 31 58Z',
  Eis:'M32 4V60M8 18L56 46M8 46L56 18M24 10L32 18L40 10M24 54L32 46L40 54M9 29L20 25L19 14M45 50L44 39L55 35M9 35L20 39L19 50M45 14L44 25L55 29',
  Sturm:'M36 4L11 36H28L23 60L53 26H34L44 4Z',
  Natur:'M12 51C3 9 43 23 55 6C57 47 37 57 12 51L5 59M12 51L44 23M21 43L20 32M30 35L41 36',
  Schatten:'M42 6C17 16 29 48 56 40A26 26 0 1 1 42 6ZM47 10L50 20L59 23L50 26L47 34L44 26L36 23L44 20Z',
  Arkan:'M32 4L52 22L32 60L12 22ZM12 22H52M32 4L24 22L32 60L40 22ZM5 36V48M1 42H10M56 6V16M51 11H61',
  Ton:'M8 24H19L32 12V52L19 40H8ZM41 22Q51 32 41 42M48 13Q67 32 48 51',
  Stimmen:'M23 15A9 9 0 0 1 41 15V30A9 9 0 0 1 23 30ZM14 27V30A18 18 0 0 0 50 30V27M32 48V58M22 58H42',
  Grafik:'M4 32Q32 -8 60 32Q32 72 4 32ZM32 21A11 11 0 1 1 32 43A11 11 0 1 1 32 21Z',
  Steuerung:'M18 16H46Q55 16 58 38Q62 60 45 45L40 40H24L19 45Q2 60 6 38Q9 16 18 16ZM15 28H27M21 22V34M42 29H43M49 24H50',
  Anhänger:'M6 7L29 32M58 7L35 32M32 30L45 43L32 58L19 43ZM32 39V47',
  Leuchtspur:'M5 52Q14 21 41 20M9 56Q24 35 45 34M23 57Q42 47 53 48M48 5L51 16L61 19L51 22L48 33L45 22L35 19L45 16Z',
  Schloss:'M17 27V19A15 15 0 0 1 47 19V27M11 27H53V57H11ZM32 38V46',
  Herz:'M32 56C-23 23 21 -9 32 19C43 -9 87 23 32 56Z',
  Mana:'M32 4C25 19 12 27 12 39A20 20 0 0 0 52 39C52 27 39 19 32 4ZM21 39Q21 47 30 49',
  Pause:'M17 10H26V54H17ZM38 10H47V54H38Z',
  Quest:'M5 20Q5 14 12 14H52Q59 14 59 20V43Q59 50 51 50H42L34 41H30L22 50H13Q5 50 5 43ZM17 26V35M47 26V35',
  Browser:'M5 10H59V44H5ZM32 44V54M19 55H45M6 36H58',
  Gruppe:'M23 10A10 10 0 1 1 23 30A10 10 0 1 1 23 10M4 53Q4 36 23 36Q42 36 42 53ZM40 13A9 9 0 0 1 40 31M45 36Q60 37 60 53H51',
  Stern:'M32 2L38 23L54 10L42 26L62 32L42 38L54 54L38 41L32 62L26 41L10 54L22 38L2 32L22 26L10 10L26 23Z',
  Berg:'M4 51L23 17L30 29L41 10L60 51ZM17 28L22 32L27 26M32 27L39 32L44 26L52 33M30 29L22 44',
  Schliessen:'M13 13L51 51M51 13L13 51',
  Haken:'M7 32L25 50L57 13',
  Trank:'M23 5H41V14H23ZM26 14V22A19 19 0 1 0 38 22V14M15 36Q21 32 32 36T49 36M26 45H38M32 39V51',
  Schluessel:'M42 6A15 15 0 1 1 35 34L25 44L30 49L24 55L19 50L11 58L5 52L29 28A15 15 0 0 1 42 6ZM44 15L49 20L44 25L39 20Z'
};
const paths={};
export function icon(g,id,x,y,s,c=gold){
  id=({Zauberstab:'Stabständer',Zauber:'Zauberladen',Zauberbuch:'Zauberladen'})[id]||id;
  if(!icons[id])id='Stern';
  g.save();g.translate(x-s/2,y-s/2);g.scale(s/64,s/64);
  g.lineJoin=g.lineCap='round';g.lineWidth=s<32?4.7:3.3;g.strokeStyle=c;
  g.stroke(paths[id]??=new Path2D(icons[id]));g.restore();
}
export function line(g,p,c,w=1,fill=false){
  g.beginPath();for(let i=0;i<p.length;i+=2)i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);
  if(fill){g.fillStyle=c;g.fill()}else{g.strokeStyle=c;g.lineWidth=w;g.stroke()}
}
function grad(g,x,y,w,h,...cols){
  const f=g.createLinearGradient(x,y,x+w,y+h);cols.forEach((v,i)=>f.addColorStop(i/(cols.length-1),v));return f;
}
export function plate(g,x,y,w,h,r,c,edge='',n=1){
  r=Math.min(w/2,h/2,r);g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.lineTo(x+w,y+r);g.lineTo(x+w,y+h-r);g.lineTo(x+w-r,y+h);g.lineTo(x+r,y+h);g.lineTo(x,y+h-r);g.lineTo(x,y+r);g.closePath();
  if(c){g.fillStyle=c;g.fill()}if(edge){g.strokeStyle=edge;g.lineWidth=n;g.stroke()}
}
function ring(g,x,y,r,c,n=1,fill=''){
  g.beginPath();g.arc(x,y,r,0,tau);if(fill){g.fillStyle=fill;g.fill()}g.lineWidth=n;g.strokeStyle=c;g.stroke();
}
export function jewel(g,x,y,r,c=ice){
  line(g,[x,y-r,x+r,y,x,y+r,x-r,y],c,0,true);
  line(g,[x,y-r,x,y+r,x-r,y],'#ffffff52',0,true);line(g,[x-r,y,x,y+r,x+r,y],'#060b214a',0,true);
}
export function coin(g,x,y,r){
  ring(g,x,y,r,'#754421',r*.12,grad(g,x,y-r,0,r*2,'#fff6bb','#e79d38','#ffdf81'));
  ring(g,x,y,r*.76,'#985620',r*.1,'#c78126');icon(g,'Stern',x,y,r*1.35,'#fff2a1');
}
export function ink(c){
  return ({'#a8905a':'#e5bf84','#8a809a':'#a7bacb','#6e647c':'#91a6b8','#9a90a8':'#b7c7d4','#9a8eaa':'#adc3d5','#b8acc8':'#bad0de','#a89cb8':'#aec8d4','#d8cce8':'#d6e5f1','#cbbfd8':'#cadae7','#a060e0':'#c791ff','#b060ff':'#d2a0ff','#4a9aff':'#81bdff','#ff4a5a':'#ff8681','#ff7a20':'#ff9957'})[c]||c;
}
export function label(g,t,x,y,size,c='#fff6df',align='center',max=900,bold=true,title=false){
  g.fillStyle=ink(c);g.textAlign=align;g.textBaseline='middle';g.font=(bold?'700 ':'500 ')+(title?size*.94:size*1.10)+'px '+(title?serif:body);   // Alegreya Sans läuft klein, Cinzel breit
 
  g.fillText(String(t),x,y,Math.max(1,max));
}
// g.werk: Mitschrift für die plastischen Tafeln (v2/js/sternenwerk.js). Ist sie da, malt die Zeichnung nur noch Flächen, Zeichen und Schrift, die Körper kommen als Modelle.
export function seal(g,x,y,r,id,c=gold){
  if(g.werk&&r>9){
    g.werk.siegel(x,y,r,c);g.beginPath();g.arc(x,y,r*.99,0,tau);const f=g.createRadialGradient(x-r*.3,y-r*.4,r*.1,x,y,r);f.addColorStop(0,'#2a5f78');f.addColorStop(.6,'#143049');f.addColorStop(1,'#071325');g.fillStyle=f;g.fill();
    if(id)icon(g,id,x,y,r*1.22,c);return;
  }
  ring(g,x,y,r,'#b99156',1.6,'#081729');ring(g,x,y,r*.87,'#517586',1,grad(g,x,y-r,0,r*2,'#21495b','#0e1930'));
  for(let i=0;i<4;i++) jewel(g,x+Math.cos(i*tau/4)*r,y+Math.sin(i*tau/4)*r,r*.115,c);
  if(id)icon(g,id,x,y,r*1.32,c);
}
export function rule(g,x,y,w){
  line(g,[x,y,x+w,y],grad(g,x,y,w,0,'#84653944','#efc781','#84653944'),1.5);
  for(const d of [-1,1]){jewel(g,x+w/2+d*16,y,3,gold);line(g,[x+w/2+d*25,y+3,x+w/2+d*90,y],gold)}
  jewel(g,x+w/2,y,6,ice);
}
export function frame(g,W,H,t='',right='',c=gold){
  g.save();
  if(!g.werk){
  const metal=grad(g,0,0,W,H,'#946d42','#ffdf96','#92643f','#ffe8a6','#a17344');
  plate(g,4,4,W-8,H-8,37,'#050e1d',metal,4);
  plate(g,11,11,W-22,H-22,33,grad(g,0,0,0,H,'#17354b','#0b1c31','#091728','#101d32'),metal,1.3);
  g.save();g.clip();
  const glow=g.createRadialGradient(W*.67,-65,0,W*.67,-65,365);glow.addColorStop(0,'#2996a35c');glow.addColorStop(1,'#10284700');g.fillStyle=glow;g.fillRect(0,0,W,H);
  for(let k=0;k<6;k++)ring(g,W*.63,-94,124+k*25,'#8bd2d51e',1);
  for(let i=1;i<110;i++){
    const x=(i*419.37)%W,y=(i*i*31.7)%H;
    jewel(g,x,y,i%6===0?2.6:1.3,y<100?'#ffde9a9c':'#98ebeb3b');
  }
  g.restore();
  for(let i=0;i<4;i++){
    g.save();g.translate(i%2?W:0,i>1?H:0);g.scale(i%2?-1:1,i>1?-1:1);
    line(g,[8,115,8,48,48,8,148,8],metal,3);line(g,[18,81,18,44,44,18,105,18],gold,1.4);
    line(g,[9,55,26,38,26,26,38,26,55,9],'#cb9e60',2);jewel(g,26,26,6,ice);jewel(g,18,81,3,gold);jewel(g,105,18,3,gold);g.restore();
  }
  }
  if(t){
    seal(g,74,57,31,t);label(g,t,119,57,42,'#ffe5ae','left',right?415:W-160,true,true);
    if(right){
      const cash=String(right).includes('Münzen');
      if(cash){plate(g,W-264,31,221,51,13,'#091725cc','#b59259');coin(g,W-235,56,16)}
      label(g,right,W-(cash?57:43),57,cash?25:22,cash?'#ffdc8c':'#d0e7e8','right',cash?152:433);
    }rule(g,30,95,W-60);
  }
  g.restore()
}
