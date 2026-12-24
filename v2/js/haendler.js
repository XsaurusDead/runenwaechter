// Mirko, der fahrende Händler (assets/magier/Haendler*.glb): eine bewegte Figur statt fester Teile, gleiche Schnittstelle wie macheHaendler().
// Kommt jemand in den Laden, winkt er. In der Nähe redet er, zeigt auf seine Regale, lacht oder nickt; allein wirft er seine Münze. Kopf und Augen folgen dem Gast.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { ladeMagier, inDerFerne } from './mages.js';
import { Blick } from './blick.js';

let quelle = null;
export const ladeHaendler = () => ladeMagier('Haendler', 'Grund').then(q => { quelle = q; }).catch(e => console.warn('Neuer Händler fehlt, der bisherige bleibt:', e));
export const haendlerDa = () => !!quelle;
export function macheMirko() {
  const root = new THREE.Group(), modell = SkeletonUtils.clone(quelle.scene), mixer = new THREE.AnimationMixer(modell), A = Object.fromEntries(Object.entries(quelle.clips).map(([n, c]) => [n, mixer.clipAction(c)])), blick = new Blick(modell, { kopf: 1 });
  let jetzt = null, rest = 0, pause = 3, letzte = '', nahe = false, ruhe = 0; const tmp = new THREE.Vector3();
  modell.scale.setScalar(0.98); inDerFerne(modell); root.add(modell);
  const spiele = (n, einmal) => { const a = A[n]; if (!a) return; a.reset(); a.setLoop(einmal ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!einmal; if (jetzt && jetzt !== a) a.crossFadeFrom(jetzt, einmal ? 0.18 : 0.3, false); a.play(); jetzt = a; rest = einmal ? a.getClip().duration - 0.05 : 0; };
  const zeige = (n) => { letzte = n; spiele(n, true); };
  spiele('Idle');
  return {
    root, winke() { zeige('Winken'); }, zeige,
    // Nach einem Einkauf: er freut sich
    freue() { zeige(Math.random() < 0.6 ? 'Lachen' : 'Nicken'); pause = 5; },
    update(dt, t, ziel) {
      let weit = 99; if (ziel) { root.worldToLocal(tmp.copy(ziel)); weit = Math.hypot(tmp.x, tmp.z); }
      if (weit < 6.5) { if (!nahe && t > ruhe) { zeige('Winken'); ruhe = t + 25; pause = 3 + Math.random() * 3; } nahe = true; } else if (weit > 7.5) nahe = false;
      if (rest > 0) { rest -= dt; if (rest <= 0) spiele('Idle'); }
      else if ((pause -= dt) <= 0) {
        const wahl = (weit < 3.6 ? ['Reden', 'Zeigen', 'Nicken', 'Reden', 'Lachen'] : ['Muenzwurf', 'Muenzwurf', 'Zeigen']).filter((n, i, l) => n !== letzte || l.every(m => m === n));
        zeige(wahl[Math.floor(Math.random() * wahl.length)]); pause = weit < 3.6 ? 5 + Math.random() * 6 : 9 + Math.random() * 9;
      }
      blick.vor(); mixer.update(dt); blick.merke(); blick.nach(dt, ziel);
    },
    dispose() { root.removeFromParent(); modell.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); },
  };
}
