/* global Buffer, fetch, setTimeout, URLSearchParams */
// Dev helper: collect public-domain (CC0) recordings from Freesound search for a set of sounds.
// Usage: node scripts/harvest-sfx.mjs <config.json> <outDir>
// config: { "<sound>": { "queries": ["..."], "maxDur": 10, "minDur": 0, "n": 20, "exclude": ["8bit"], "keep": [...] } }
//   exclude: skip results with one of these words in the title (whole word) or as a tag (case-insensitive).
//   skipIds: Freesound ids never to take. Recordings of earlier sets (dev/sfx-raw/_old*/<sound>/) are skipped too,
//     unless kept, so a re-harvest brings new ones.
//   keep: recordings carried over from an earlier set, put first (01, 02, ...) and marked for the preview page:
//     { "id": 792520, "was": 10 } (shown "KEPT (was #10)") or { "id": 607209, "note": "...", "q": "fweeng" }. The entry
//     is looked up in the previous meta.json (this set's, or dev/sfx-raw/_old*/<sound>/), else found by searching `q`.
// Every sound harvested here is added to <outDir>/../sfx-candidates/pending.json ("new set, pick needed"); scripts/use-sound.mjs
// removes an id from it when a pick is installed.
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

async function download(sound, r, file) {
  try {
    const res = await fetch(r.mp3, { headers: UA });
    if (res.ok) fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    else console.log(`  ${sound}/${r.id}: download HTTP ${res.status}`);
  } catch (e) {
    console.log(`  ${sound}/${r.id}: download failed (${e.message})`);
  }
  await sleep(150);
}

const readMeta = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []);
const PENDING = path.join(path.dirname(path.resolve(outDir)), 'sfx-candidates', 'pending.json');

// Env ONLY=a,b harvests just those sounds (e.g. after adjusting their queries). XDEDUP=1: a recording goes to one
// sound only in this run (for related sets such as several metal clanks).
const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
const taken = new Set();
for (const [sound, cfg] of Object.entries(config)) {
  if (only && !only.has(sound)) continue;
  const dir = path.join(outDir, sound);
  fs.mkdirSync(dir, { recursive: true });
  const want = cfg.n ?? 20;
  const picked = [];
  const seen = new Set();
  const perUser = new Map();
  const exclude = (cfg.exclude ?? []).map((w) => w.toLowerCase());
  const words = (t) => t.toLowerCase().split(/[^a-z0-9]+/);
  const excluded = (r) => exclude.some((w) => words(r.title).includes(w) || r.tags.includes(w));
  // Earlier sets: dev/sfx-raw/_old/<sound>/, _old2/<sound>/, ... (one backup folder per round).
  const oldDirs = fs.readdirSync(outDir).filter((d) => /^_old\d*$/.test(d)).map((d) => path.join(outDir, d, sound));
  const oldSet = oldDirs.flatMap((d) => readMeta(path.join(d, 'meta.json')));
  const previous = [...readMeta(path.join(dir, 'meta.json')), ...oldSet];
  for (const x of [...oldSet.map((o) => o.id), ...(cfg.skipIds ?? [])]) seen.add(String(x));
  for (const k of cfg.keep ?? []) {
    let r = previous.find((x) => String(x.id) === String(k.id));
    if (!r && k.q) {
      r = (await search(k.q, 1, 600, 0)).find((x) => String(x.id) === String(k.id));
      await sleep(300);
    }
    if (!r) { console.log(`  ${sound}: kept ${k.id} not found`); continue; }
    const file = path.join(dir, `${r.id}.mp3`);
    const old = oldDirs.map((d) => path.join(d, `${r.id}.mp3`)).find((f) => fs.existsSync(f));
    if (!fs.existsSync(file) && old) fs.copyFileSync(old, file);
    if (!fs.existsSync(file)) await download(sound, r, file);
    if (!fs.existsSync(file)) continue;
    seen.add(String(r.id));
    taken.add(String(r.id));
    perUser.set(r.user, (perUser.get(r.user) ?? 0) + 1);
    const kept = k.note ?? `KEPT (was #${k.was})`;
    picked.push({ ...r, license: 'CC0', kept, page: `https://freesound.org/people/${r.user}/sounds/${r.id}/` });
  }
  for (let page = 1; page <= (cfg.pages ?? 3) && picked.length < want; page++) {
    for (const q of cfg.queries) {
      if (picked.length >= want) break;
      let results;
      try { results = await search(q, page, cfg.maxDur ?? 10, cfg.minDur ?? 0); } catch { results = []; }
      await sleep(300);
      for (const r of results) {
        if (picked.length >= want) break;
        if (seen.has(r.id) || (perUser.get(r.user) ?? 0) >= 2 || (process.env.XDEDUP && taken.has(r.id))) continue;
        seen.add(r.id);
        if (excluded(r)) continue;
        // Download right away; a recording that fails to download does not count towards n.
        const file = path.join(dir, `${r.id}.mp3`);
        if (!fs.existsSync(file)) await download(sound, r, file);
        if (!fs.existsSync(file)) continue;
        perUser.set(r.user, (perUser.get(r.user) ?? 0) + 1);
        taken.add(r.id);
        picked.push({ ...r, query: q, license: 'CC0', page: `https://freesound.org/people/${r.user}/sounds/${r.id}/` });
      }
    }
  }
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(picked, null, 1));
  const pending = readMeta(PENDING);
  fs.mkdirSync(path.dirname(PENDING), { recursive: true });
  fs.writeFileSync(PENDING, JSON.stringify({ ...(Array.isArray(pending) ? {} : pending), [sound]: new Date().toISOString() }, null, 1));
  console.log(`${sound}: ${picked.length} (${[...new Set(picked.map((p) => p.query))].join(', ')})`);
}
