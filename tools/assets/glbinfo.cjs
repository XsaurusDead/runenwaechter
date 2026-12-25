const { lesen: lesePackung } = require('./packen.mjs');
const fs = require('fs'), path = require('path');
for (const f of process.argv.slice(2)) {
  try {
    let json;
    if (f.endsWith('.glb')) { const b = lesePackung(f); const len = b.readUInt32LE(12); json = JSON.parse(b.slice(20, 20 + len).toString('utf8')); }
    else json = JSON.parse(fs.readFileSync(f, 'utf8'));
    const anims = (json.animations || []).map(a => a.name);
    const imgs = (json.images || []).length, skins = (json.skins || []).length;
    const joints = json.skins?.[0]?.joints?.length || 0;
    console.log(path.basename(f).padEnd(26), (fs.statSync(f).size / 1024 | 0) + 'KB', 'meshes', (json.meshes || []).length, 'img', imgs, 'bones', joints, 'anims', anims.length, anims.slice(0, 40).join(','));
  } catch (e) { console.log(f, 'ERR', e.message); }
}
