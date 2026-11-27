/* global atob, Buffer, OfflineAudioContext */
// Dev helper: cut single impacts out of downloaded recordings (any format the browser decodes, e.g. Freesound MP3
// previews) into short normalised mono 16-bit WAVs, plus manifest.json with a few measurements.
// Usage: node scripts/cut-sfx.mjs <rawDir> <outDir>
// Env: MAXLEN (seconds, default 0.3), FLOOR (tail cut level vs the clip peak, default 0.016 = -36 dB),
//      PER (max impacts per file, default 8), FIRST=1 (take the first strong onset, not the loudest: for jingles).
// Decoding goes through Playwright's Chromium (no ffmpeg needed). Keep downloaded files in their own folder.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const [rawDir, outDir] = process.argv.slice(2);
if (!rawDir || !outDir) {
  console.error('usage: node scripts/cut-sfx.mjs <rawDir> <outDir>');
  process.exit(1);
}
const MAXLEN = Number(process.env.MAXLEN ?? 0.3);
const FLOOR = Number(process.env.FLOOR ?? 0.016);
const PER = Number(process.env.PER ?? 8);
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('about:blank');

function wav(samples, rate) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  return buf;
}

/** Largest absolute value (a loop: spreading long arrays into Math.max overflows the stack). */
function peakOf(arr) {
  let m = 0;
  for (const v of arr) m = Math.max(m, Math.abs(v));
  return m;
}

const manifest = [];
for (const f of fs.readdirSync(rawDir).filter((x) => /\.(mp3|wav|ogg|flac)$/i.test(x))) {
  const b64 = fs.readFileSync(path.join(rawDir, f)).toString('base64');
  const { rate, data } = await page.evaluate(async (b) => {
    const bytes = Uint8Array.from(atob(b), (ch) => ch.charCodeAt(0));
    const ctx = new OfflineAudioContext(1, 1, 48000);
    const ab = await ctx.decodeAudioData(bytes.buffer);
    const mono = new Float32Array(ab.length);
    for (let c = 0; c < ab.numberOfChannels; c++) { const d = ab.getChannelData(c); for (let i = 0; i < ab.length; i++) mono[i] += d[i] / ab.numberOfChannels; }
    return { rate: ab.sampleRate, data: Array.from(mono) };
  }, b64);
  // 2 ms peak envelope.
  const win = Math.round(rate * 0.002);
  const env = [];
  for (let i = 0; i < data.length; i += win) { let m = 0; for (let k = i; k < Math.min(data.length, i + win); k++) m = Math.max(m, Math.abs(data[k])); env.push(m); }
  const gmax = peakOf(env);
  // Impacts: local maxima above 25% of the loudest, rising from quiet, at least 150 ms apart.
  const minGap = Math.round(0.15 / 0.002);
  const peaks = [];
  for (let i = 1; i < env.length - 1; i++) {
    if (env[i] < gmax * 0.25 || env[i] < env[i - 1] || env[i] < env[i + 1]) continue;
    const before = i >= 3 ? Math.min(env[i - 3], env[i - 2]) : 0;
    if (before > env[i] * 0.45) continue;
    if (peaks.length && i - peaks[peaks.length - 1] < minGap) { if (env[i] > env[peaks[peaks.length - 1]]) peaks[peaks.length - 1] = i; continue; }
    peaks.push(i);
  }
  // Loudest impacts first (FIRST=1: in time order, so a jingle is cut from its start).
  if (!process.env.FIRST) peaks.sort((a, b) => env[b] - env[a]);
  peaks.slice(0, PER).forEach((pk, k) => {
    let on = pk;
    while (on > 0 && pk - on < 8 && env[on - 1] > env[pk] * 0.08) on--;
    const start = Math.max(0, on * win - Math.round(rate * 0.001));
    let seg = data.slice(start, start + Math.round(rate * MAXLEN));
    const pkv = peakOf(seg);
    let end = seg.length;
    const w = Math.round(rate * 0.005);
    for (let i = Math.round(rate * 0.04); i + w < seg.length; i += w) {
      let m = 0; for (let j = i; j < i + w; j++) m = Math.max(m, Math.abs(seg[j]));
      if (m < pkv * FLOOR) { end = i + w; break; }
    }
    seg = seg.slice(0, end);
    const fade = Math.min(seg.length, Math.round(rate * 0.03));
    for (let i = 0; i < fade; i++) seg[seg.length - 1 - i] *= i / fade;
    for (let i = 0; i < Math.min(16, seg.length); i++) seg[i] *= i / 16;
    const g = 0.9 / Math.max(1e-6, peakOf(seg));
    seg = seg.map((v) => v * g);
    const e = (a, b) => { let s = 0; for (let i = a; i < Math.min(b, seg.length); i++) s += seg[i] * seg[i]; return s; };
    const total = e(0, seg.length) || 1;
    // Weight: share of energy below ~400 Hz (one-pole low-pass). Tail: share after 50 ms.
    let lp = 0;
    let lo = 0;
    const a = 1 - Math.exp((-2 * Math.PI * 400) / rate);
    for (let i = 0; i < seg.length; i++) { lp += a * (seg[i] - lp); lo += lp * lp; }
    const name = `${f.replace(/\.[a-z0-9]+$/i, '')}_${k}`;
    fs.writeFileSync(path.join(outDir, `${name}.wav`), wav(seg, rate));
    manifest.push({
      name, src: f, at: +(start / rate).toFixed(3), ms: Math.round((seg.length / rate) * 1000),
      weight: +(lo / total).toFixed(2), tail: +(e(Math.round(rate * 0.05), seg.length) / total).toFixed(2), rel: +(env[pk] / gmax).toFixed(2),
    });
  });
}
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 1));
console.log(manifest.map((m) => `${m.name}\t${m.ms}ms\tweight ${m.weight}\ttail ${m.tail}\tat ${m.at}s\trel ${m.rel}`).join('\n'));
await browser.close();
