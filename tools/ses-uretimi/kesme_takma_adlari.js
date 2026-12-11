/**
 * Kesme isaretli metinler icin anahtar takma ad tablosu uretir.
 *
 * Sorun: Kayitlar "Atatürk'ün ..." (veya normalizer ciktisi) uzerinden uretildi; bazi oyun yollari
 * ise kesme isaretini silip "Atatürkün ..." ya da bosluga cevirip "Atatürk ün ..." metniyle arar.
 * Cozum: Yeni ses URETMEDEN, bu varyantlarin anahtarlarini mevcut kaydin anahtarina yonlendiren
 * sesler/kesme-takma-adlari.json dosyasi yazilir. Dosya yalnizca 14 haneli hex anahtar icerir.
 *
 * GIZLILIK: student_picker.js / teacher-panel.js ve kisisel veriler taranmaz.
 *
 * Kullanim: node tools/ses-uretimi/kesme_takma_adlari.js
 */
const fs = require('fs');
const path = require('path');

const WT = path.resolve(__dirname, '../..');
const normalizer = require(path.join(WT, 'moli-text-normalizer.js'));
const engine = require(path.join(WT, 'moli-audio-engine.js'));

const indexData = JSON.parse(fs.readFileSync(path.join(WT, 'sesler/index.json'), 'utf8'));
const indexKeys = new Set(indexData.anahtarlar || []);
engine.setIndexKeys(Array.from(indexKeys));
engine.setAliasMap({});

const FILES = [
  'app.js', 'adventure-pilot.js', 'game_fx.js', 'wheel_game.js', 'mendil_game.js', 'turbo_racer.js',
  'path_game.js', 'memory_game.js', 'story_workshop.js', 'aquarium_game.js'
];
const MODES = ['tr', 'math', 'phonics'];
const APOS_RE = /[\p{L}\d][’'‘][\p{L}]/u;

function decodeJs(s) {
  return s.replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\`/g, '`').replace(/\\n/g, ' ').replace(/\\t/g, ' ');
}

function stripEmojiHtml(s) {
  let out = String(s == null ? '' : s).normalize('NFC');
  out = out.replace(/<[^>]*>/g, ' ');
  try { out = out.replace(/\p{Extended_Pictographic}/gu, ''); } catch (e) {}
  out = out
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}]/gu, '')
    .replace(/[\uFE00-\uFE0F\u200B-\u200F]/g, '');
  return out.replace(/\s+/g, ' ').trim();
}

// app.js getSpokenTextForQuestion ile ayni temizlik (tirnak + kesme isareti silinir)
function appSpokenLike(t) {
  let s = String(t).replace(/<[^>]*>/g, ' ');
  s = s.replace(/[\u{1F300}-\u{1FAFF}]/gu, '').replace(/[\u{2600}-\u{27BF}]/gu, '').trim();
  s = s.replace(/["'“”„]/g, '');
  return s.replace(/\s+/g, ' ').trim();
}

// 1) Kesme isaretli tum sabit metin literallerini topla
const raws = new Set();
const literalRe = /(['"`])((?:\\.|(?!\1)[^\\\r\n])*)\1/g;
for (const f of FILES) {
  const p = path.join(WT, f);
  if (!fs.existsSync(p)) continue;
  const txt = fs.readFileSync(p, 'utf8');
  let m;
  while ((m = literalRe.exec(txt)) !== null) {
    const v = decodeJs(m[2]);
    if (v.length < 4 || v.includes('${')) continue;
    if (!APOS_RE.test(v)) continue;
    raws.add(v);
  }
}

// 2) Her metnin mevcut kaydini bul (motorun kendi aday cozumleyicisiyle)
function findRecordedKey(raw) {
  for (const mode of MODES) {
    const nr = normalizer.normalize(raw, { mode });
    const hit = engine.resolveRecordedMp3({ text: raw, spokenText: '', rawQuestion: raw, mode, policy: 'static' }, nr);
    if (hit && hit.key) return hit.key;
  }
  return null;
}

function variantsOf(raw) {
  const base = [
    raw.replace(/[’'‘]/g, ''),
    raw.replace(/[’'‘]/g, ' '),
    raw.replace(/[’‘]/g, "'"),
    raw.replace(/'/g, '’'),
    appSpokenLike(raw)
  ];
  const out = new Set();
  for (const b of base) {
    const clean = stripEmojiHtml(b);
    [b, clean, clean.replace(/\.{2,}|…/g, '.'), clean.replace(/["“”„]/g, '')].forEach((v) => {
      if (!v) return;
      out.add(v);
      if (!/[.!?]$/.test(v)) { out.add(v + '?'); out.add(v + '.'); }
      for (const mode of MODES) {
        const n = normalizer.normalize(v, { mode }).normalized;
        if (n) out.add(n);
      }
    });
  }
  return out;
}

const aliases = {};
let recordedCount = 0;
let conflicts = 0;
for (const raw of Array.from(raws).sort()) {
  const target = findRecordedKey(raw);
  if (!target) continue;
  recordedCount += 1;
  for (const v of variantsOf(raw)) {
    const k = engine.speechKey(v);
    if (k === target || indexKeys.has(k)) continue; // gercek bir kaydi asla ezme
    if (aliases[k] && aliases[k] !== target) { conflicts += 1; continue; }
    aliases[k] = target;
  }
}

const sorted = {};
Object.keys(aliases).sort().forEach((k) => { sorted[k] = aliases[k]; });
const outPath = path.join(WT, 'sesler/kesme-takma-adlari.json');
fs.writeFileSync(outPath, JSON.stringify({ surum: 1, takmaAdlar: sorted }) + '\n', 'utf8');

console.log(JSON.stringify({
  apostropheLiterals: raws.size,
  withRecording: recordedCount,
  aliasCount: Object.keys(sorted).length,
  conflicts,
  outPath
}, null, 2));
