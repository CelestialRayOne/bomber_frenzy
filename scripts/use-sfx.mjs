/* global Buffer */
// Dev helper: put chosen candidate clips into the game. Copies dev/sfx-candidates/<set>/<NN>.wav to
// src/assets/sfx/<sound>-<n>.wav, rescaled to a target peak (so a recording sits at the level of the sound it
// replaces). Removes that sound's old files first.
// Usage: node scripts/use-sfx.mjs <sound> <peak> <set>:<n> [<set>:<n> ...]
//   e.g. node scripts/use-sfx.mjs coin 0.6 coin:4 coin:12 coin:3
import fs from 'node:fs';
import path from 'node:path';

const [sound, peakArg, ...picks] = process.argv.slice(2);
if (!sound || !picks.length) {
  console.error('usage: node scripts/use-sfx.mjs <sound> <peak> <set>:<n> ...');
  process.exit(1);
}
const target = Number(peakArg);
const OUT = 'src/assets/sfx';
for (const f of fs.readdirSync(OUT)) if (new RegExp(`^${sound}-\\d+\\.wav$`).test(f)) fs.rmSync(path.join(OUT, f));
picks.forEach((p, i) => {
  const [set, n] = p.split(':');
  const src = path.join('dev/sfx-candidates', set, `${String(n).padStart(2, '0')}.wav`);
  const b = Buffer.from(fs.readFileSync(src));
  let o = 12;
  while (o + 8 <= b.length) {
    const id = b.toString('ascii', o, o + 4);
    const len = b.readUInt32LE(o + 4);
    if (id === 'data') {
      const n16 = Math.floor(len / 2);
      let peak = 1;
      for (let k = 0; k < n16; k++) peak = Math.max(peak, Math.abs(b.readInt16LE(o + 8 + k * 2)));
      const g = (target * 32767) / peak;
      for (let k = 0; k < n16; k++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(b.readInt16LE(o + 8 + k * 2) * g))), o + 8 + k * 2);
      break;
    }
    o += 8 + len + (len % 2);
  }
  const dest = path.join(OUT, `${sound}-${i + 1}.wav`);
  fs.writeFileSync(dest, b);
  console.log(`${src} -> ${dest} (peak ${target})`);
});
