/* global Buffer, fetch, setTimeout, URLSearchParams */
// Dev helper: collect public-domain (CC0) recordings from Freesound search for a set of sounds.
// Usage: node scripts/harvest-sfx.mjs <config.json> <outDir>
// config: { "<sound>": { "queries": ["..."], "maxDur": 10, "minDur": 0, "n": 20 } }
// Writes <outDir>/<sound>/<id>.mp3 (the HQ preview) and <outDir>/<sound>/meta.json (id, title, author, page, tags).
// Only search results filtered to "Creative Commons 0" are taken; at most 2 recordings per uploader per sound.
import fs from 'node:fs';
import path from 'node:path';

const [configPath, outDir] = process.argv.slice(2);
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const UA = { 'User-Agent': 'Mozilla/5.0' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function attr(tag, name) {
  const m = new RegExp(`${name}="([^"]*)"`).exec(tag);
  return m ? m[1].replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/&#x([0-9a-f]+);/gi, (_, x) => String.fromCodePoint(parseInt(x, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))) : '';
}

async function search(q, page, maxDur, minDur = 0) {
  const f = `license:"Creative Commons 0" duration:[${minDur} TO ${maxDur}]`;
  // URLSearchParams encodes spaces as "+", which the filter parser needs (%20 returns nothing).
  const qs = new URLSearchParams({ q, f, s: 'Automatic by relevance', page: String(page) });
  const url = `https://freesound.org/search/?${qs}`;
  const res = await fetch(url, { headers: UA });
  if (!res.ok) return [];
  const html = await res.text();
  // The tag spans lines ("<div\n    class=..."), so allow any whitespace after "div".
  // Each result's tag links follow its player div, up to the next player div.
  const found = [...html.matchAll(/<div\s+class="bw-player"[^>]*>/g)];
  return found.map((m, i) => {
    const t = m[0];
    const chunk = html.slice(m.index, found[i + 1]?.index ?? html.length);
    const tags = [...new Set([...chunk.matchAll(/href="\/browse\/tags\/([^/"]+)\/"/g)].map((x) => decodeURIComponent(x[1]).toLowerCase()))];
    return {
      id: attr(t, 'data-sound-id'),
      user: attr(t, 'data-username'),
      title: attr(t, 'data-title'),
      duration: Number(attr(t, 'data-duration')),
      mp3: attr(t, 'data-mp3').replace('-lq.mp3', '-hq.mp3'),
      tags,
    };
  }).filter((r) => r.id && r.mp3 && r.duration > 0 && r.duration >= minDur && r.duration <= maxDur);
}

// Env ONLY=a,b harvests just those sounds (e.g. after adjusting their queries).
const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
for (const [sound, cfg] of Object.entries(config)) {
  if (only && !only.has(sound)) continue;
  const dir = path.join(outDir, sound);
  fs.mkdirSync(dir, { recursive: true });
  const want = cfg.n ?? 20;
  const picked = [];
  const seen = new Set();
  const perUser = new Map();
  for (let page = 1; page <= 3 && picked.length < want; page++) {
    for (const q of cfg.queries) {
      if (picked.length >= want) break;
      let results;
      try { results = await search(q, page, cfg.maxDur ?? 10, cfg.minDur ?? 0); } catch { results = []; }
      await sleep(300);
      for (const r of results) {
        if (picked.length >= want) break;
        if (seen.has(r.id) || (perUser.get(r.user) ?? 0) >= 2) continue;
        seen.add(r.id);
        // Download right away; a recording that fails to download does not count towards n.
        const file = path.join(dir, `${r.id}.mp3`);
        if (!fs.existsSync(file)) {
          try {
            const res = await fetch(r.mp3, { headers: UA });
            if (res.ok) fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
            else console.log(`  ${sound}/${r.id}: download HTTP ${res.status}`);
          } catch (e) {
            console.log(`  ${sound}/${r.id}: download failed (${e.message})`);
          }
          await sleep(150);
        }
        if (!fs.existsSync(file)) continue;
        perUser.set(r.user, (perUser.get(r.user) ?? 0) + 1);
        picked.push({ ...r, query: q, license: 'CC0', page: `https://freesound.org/people/${r.user}/sounds/${r.id}/` });
      }
    }
  }
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(picked, null, 1));
  console.log(`${sound}: ${picked.length} (${[...new Set(picked.map((p) => p.query))].join(', ')})`);
}
