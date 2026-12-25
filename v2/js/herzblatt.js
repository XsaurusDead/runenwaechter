// Herzblatt · Runenwächter II · Three.js r180
// Statusbuch am linken Griff (Paket „Herzblatt“ vom Projektinhaber): links die sechs Zauberplätze, rechts Leben, Ausdauer und
// Mana. Es ist zu, bis der linke Abzug (Browser: Taste F) es aufklappt; noch einmal drücken schließt es. Mitspieler sehen das Buch an der linken Hand
// des Besitzers auf- und zuklappen (remoteBook: eigene Kopie mit eigenen Balken, Werten und Zauberliste).
import * as THREE from 'three';
import { lader } from './lader.js';
import { Kodex, kodexDa } from './kodex.js';

export function initHerzblatt(gltf) {
  const root = gltf.scene;
  const mixer = new THREE.AnimationMixer(root);
  const clip = THREE.AnimationClip.findByName(gltf.animations, 'Open');
  const close = THREE.AnimationClip.findByName(gltf.animations, 'Close');
  const action = mixer.clipAction(clip);
  action.setLoop(THREE.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();
  action.paused = true;
  // Beide Richtungen benutzen dieselbe Zeitachse. Ein schneller Wechsel bleibt stetig.
  let progress = 0, clock = 0;
  mixer.update(0);
  root.traverse(o => {
    if (!o.isMesh) return;
    o.material.fog = false;
    o.material.toneMapped = false;
    if (o.material.map) o.material.map.anisotropy = 4;
    if (o.material.isMeshStandardMaterial) {
      o.material.emissive.setRGB(.026,.023,.023);
    }
  });
  const displays = ['Leben','Ausdauer','Mana'].map(name => {
    const gauge = root.getObjectByName('Fuellung_' + name);
    const number = root.getObjectByName('Wert_' + name);
    const canvas = document.createElement('canvas');
    canvas.width = 288;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.flipY = false;
    map.anisotropy = 4;
    number.material = new THREE.MeshBasicMaterial({map, transparent:true, depthWrite:false, fog:false, toneMapped:false});
    const count = gauge.geometry.attributes.position.count;
    let last = -1;
    return (value,max) => {
      const current = Math.max(0, Math.min(Number(value)||0, max));
      const amount = Math.round(current / max * 100);
      gauge.geometry.setDrawRange(0, amount * (count / 100));
      const n = Math.round(current);
      if (n === last) return;
      last = n;
      ctx.clearRect(0,0,288,96);
      ctx.font = 'bold 82px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = name === 'Leben' && current/max < .3 ? '#ad0923' : '#301a25';
      ctx.fillText(String(n),144,46,268);
      map.needsUpdate = true;
    };
  });
  const hp = root.getObjectByName('Fuellung_Leben');
  hp.material = hp.material.clone();
  const slots = root.getObjectByName('Zauberplaetze');
  const pages = [slots,root.getObjectByName('Zauberseite'),root.getObjectByName('Nachsatz'),root.getObjectByName('Pergament0'),root.getObjectByName('Pergament1'),root.getObjectByName('Wert_Leben'),hp];
  const showPages = show => { for (const page of pages) page.visible = show; };
  showPages(false);
  let signature, drawContext;
  function setSpells(entries,spells,runes) {
    const next = entries.map(e => e?.id || '-').join('|');
    if (signature === next) return;
    if (!drawContext) {
      const canvas = document.createElement('canvas');
      canvas.width = 960; canvas.height = 1340;
      drawContext = canvas.getContext('2d');
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.flipY = false; map.anisotropy = 4;
      slots.material.map.dispose();
      slots.material.map = map;
      slots.material.alphaTest = 0;
      slots.material.transparent = true;
      slots.material.depthWrite = false;
      slots.material.needsUpdate = true;
    }
    drawSlots(drawContext,entries,spells,runes);
    slots.material.map.needsUpdate = true;
    signature = next;
  }
  function update(dt,held,s) {
    clock += dt;
    const old = progress;
    progress = THREE.MathUtils.clamp(progress + (held ? dt / clip.duration : -dt / close.duration), 0, 1);
    if (progress !== old) {
      action.time = progress * clip.duration;
      mixer.update(0);
      showPages(progress > .145);
    }
    if (progress <= .145) return;
    const life = Math.max(1,s.maxHp || 100);
    displays[0](s.hp,life);
    displays[1](s.stamina, Math.max(1,s.maxStamina || 100));
    displays[2](s.mana, Math.max(1,s.maxMana || 100));
    hp.material.color.setScalar(s.hp/life < .3 && s.hp > 0 ? .79 + .21 * Math.sin(clock*9) : 1);
  }
  return {root, update, setSpells, get progress() { return progress; }};
}

// Neues Buch (kodex.js): Lederband, blätternde Seiten, schwebende Runen, Kapitel über Lesezeichen. Fehlt sein Kit, bleibt das Buch unten.
function mountKodex(rig, equipped, spells, runes, { leicht = false, info = null, cd = null, werte = null, stats = null, klang = () => {} } = {}) {
  const book = new Kodex({ leicht }); book.root.visible = false; book.root.rotation.x = -1.03; let zeit = 0, war = false; const S = {};
  return { ready: Promise.resolve(book), loaded: true, buch: book, mehr: { cd, werte }, vergiss() { book.vergiss(); }, tick(dt, held, s, visible, blocked) {
    // Brille: am linken Griff · Browser: in der linken Hand unten links im Bild, aufgeschlagen hebt sie es ins Blickfeld
    const vr = rig.mode === 'vr', ort = vr ? rig.left.grip : rig.camera, active = visible && !!ort && (!vr || rig.left.active); if (active && book.root.parent !== ort) ort.add(book.root); book.root.visible = active;
    if (!active) { if (book.progress) { book.p = 0; book.zeit = 0; } war = false; return vr; }
    const offen = held && !blocked; if (offen !== war) { war = offen; klang(offen ? 'buchauf' : 'buchzu'); rig.handL?.heb?.(1); }
    Object.assign(S, s, stats?.()); if (offen || book.progress) { if ((zeit -= dt) <= 0) { zeit = 0.1; book.setSpells(equipped(), spells, runes, { cd, werte }); if (info && (book.ziel === 1 || book.kap === 1)) { book.setInfo(info()); book.texte(); } } } else zeit = 0;
    book.update(dt, offen, S); const k = THREE.MathUtils.smoothstep(book.progress, 0.05, 0.75); if (vr) { book.root.scale.setScalar(0.62 + 0.32 * k); book.root.position.set(0.004, 0.072 + 0.030 * k, -0.030 - 0.034 * k); book.root.rotation.set(-1.03, 0, 0); }
    else { const B = Math.min(1, rig.camera.aspect / 1.5), m = (a, b) => a + (b - a) * k; book.root.scale.setScalar(m(0.80, 0.92)); book.root.position.set(m(-0.27, -0.225) * B, m(-0.17, -0.055), m(-0.47, -0.43)); book.root.rotation.set(m(-0.62, -0.20), m(0.42, 0.20), m(0.10, 0.02)); }
    const r = offen && vr ? book.beruehre(rig.tip) : null; if (r) { if (r === 'blatt') rig.handL?.heb?.(0.7); klang(r === 'blatt' ? 'blatt' : 'hover'); rig.pulse?.('right', r === 'blatt' ? 0.5 : 0.18, r === 'blatt' ? 40 : 18); if (r === 'blatt') { zeit = 0; if (info && book.ziel === 1) { book.setInfo(info()); book.texte(); } } } return true;
  },
  zu() { book.p = 0; book.zeit = 0; war = false; },   // Ebenenwechsel hinter der Schwarzblende: sofort zu
  // Browser: Mausrad blättert zum vorigen oder nächsten Kapitel
  blaettern(v) { if (book.p < 0.8 || !book.waehle(Math.max(0, Math.min(2, book.ziel + v)))) return; rig.handL?.heb?.(0.7); klang('blatt'); zeit = 0; if (info && book.ziel === 1) { book.setInfo(info()); book.texte(); } } };
}
// Das Buch sitzt über dem linken Griff. Einheiten in Metern bzw. Radiant.
export function mountHerzblatt(rig,equipped,spells,runes,mehr) {
  if (kodexDa()) return mountKodex(rig, equipped, spells, runes, mehr);
  let slotTimer = 0;
  let book = null;
  const ready = lader.loadAsync(new URL('../assets/Herzblatt.glb', import.meta.url).href)
    .then(g => {
      SRC = { scene: g.scene.clone(true), animations: g.animations };
      SRC.scene.traverse(o => { if (o.isMesh && /^Fuellung_|^Zauberplaetze$|^Wert_/.test(o.name)) { o.material = o.material.clone(); if (o.material.map) o.material.map = o.material.map.clone(); } });
      book = initHerzblatt(g);
      book.root.visible = false;
      book.root.rotation.x = -1.03;
      return book;
    })
    .catch(e => { console.warn('Herzblatt konnte nicht geladen werden. Die Armschiene bleibt aktiv.', e); return null; });
  return {ready, get loaded() { return !!book; }, tick(dt,held,stats,visible,blocked) {
    if (!book) return false;
    const vr = rig.mode === 'vr';
    const grip = rig.left.grip;
    const active = vr && visible && rig.left.active && !!grip;
    if (active && book.root.parent !== grip) grip.add(book.root);
    book.root.visible = active;
    if (!active) {
      if (book.progress) book.update(1,false,stats);
      return vr;
    }
    book.update(dt,held && !blocked,stats);
    if (!book.progress) slotTimer = 0;
    else if (equipped && (slotTimer -= dt) <= 0) {
      book.setSpells(equipped(),spells,runes);
      slotTimer = .15;
    }
    const k = THREE.MathUtils.smoothstep(book.progress,.12,.91);
    book.root.scale.setScalar(.81 + .31*k);
    book.root.position.set(.007, .071 + .025*k, -.03 - .032*k);
    return true;
  }};
}




// Vorlage für die Bücher der Mitspieler (unberührte Kopie, bevor das eigene Buch seine Stoffe ändert)
let SRC = null;
// Buch eines Mitspielers: eigene Geometrie für die Balken (Zeichenbereich) und eigene Stoffe für Zauberliste und Werte
export function remoteBook(leicht) {
  if (kodexDa()) return new Kodex({ fremd: true, leicht });
  if (!SRC) return null;
  const scene = SRC.scene.clone(true);
  scene.traverse(o => {
    if (!o.isMesh) return;
    if (/^Fuellung_/.test(o.name)) o.geometry = o.geometry.clone();
    if (/^Fuellung_|^Zauberplaetze$|^Wert_/.test(o.name)) { o.material = o.material.clone(); if (o.name === 'Zauberplaetze' && o.material.map) o.material.map = o.material.map.clone(); }
  });
  const book = initHerzblatt({ scene, animations: SRC.animations });
  return book;
}

// Ein gemeinsamer Schriftzug für sechs Plätze, nur bei Wechsel neu gezeichnet.
export function drawSlots(g, entries, spells, runes) {
  g.clearRect(0,0,960,1340);
  g.lineJoin = g.lineCap = 'round';
  g.textBaseline = 'middle';
  for(let i=0;i<6;i++) {
    const sp = spells[entries[i]?.id];
    const y = 309+164*i;
    g.save();
    g.translate(0,y);
    g.textAlign='left';
    g.font='bold 62px Georgia, serif';
    if (!sp) {
      g.fillStyle='#bdb4a2';
      g.font='italic 52px Georgia, serif';
      g.fillText('Frei',294,-2);
      g.restore();
      continue;
    }
    const color='#'+sp.color.toString(16).padStart(6,'0');
    g.fillStyle='#fff0c8';
    g.fillText(sp.name,283,-2,445);
    g.textAlign='right';
    g.fillStyle='#bde6ff';
    g.font='bold 49px Georgia, serif';
    g.fillText(String(sp.mana),850,-2,70);
    g.beginPath();
    g.moveTo(764,-26);
    g.bezierCurveTo(761,-14,733,9,753,20);
    g.bezierCurveTo(772,33,788,11,777,-3);
    g.closePath();
    g.fillStyle='#51bcff';g.fill();
    g.beginPath();g.arc(758,7,3.8,0,Math.PI*2);g.fillStyle='white';g.fill();
    const r=runes[sp.rune];
    if (r?.pts?.length) {
      const px=196, size=70;
      g.beginPath();g.arc(px,0,51,0,Math.PI*2);
      g.fillStyle=color+'27';g.fill();g.strokeStyle=color;g.lineWidth=4;g.stroke();
      g.beginPath();
      for(const [x,v] of r.pts) g.lineTo(px+(x-.5)*size,(.5-v)*size);
      if(r.closed)g.closePath();
      g.strokeStyle=color;g.lineWidth=13;g.stroke();
      g.strokeStyle='#ffffe5';g.lineWidth=4;g.stroke();
      if(!r.closed && r.line==null){
        const [x,v]=r.pts[0];
        g.beginPath();g.arc(px+(x-.5)*size,(.5-v)*size,8,0,Math.PI*2);
        g.fillStyle='white';g.fill();
      }
    }
    g.restore();
  }
}
