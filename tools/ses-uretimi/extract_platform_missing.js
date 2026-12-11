/**
 * Platform genelindeki eksik sabit Turkce/Matematik ses cumlelerini cikarir.
 *
 * GIZLILIK KURALI:
 *  - student_picker.js, teacher-panel.js ve kisisel/kullanici verileri KESINLIKLE taranmaz.
 *  - Ingilizce havuzlar (EnglishFunLab, english*Pool, lang:'en') haric tutulur.
 *  - Mevcut sesler/index.json icinde karsiligi olan cumleler atlanir.
 */
const fs = require('fs');
const path = require('path');

const WT = path.resolve(__dirname, '../..');
const normalizer = require(path.join(WT, 'moli-text-normalizer.js'));
const engine = require(path.join(WT, 'moli-audio-engine.js'));

const indexData = JSON.parse(fs.readFileSync(path.join(WT, 'sesler/index.json'), 'utf8'));
const existingKeys = new Set(indexData.anahtarlar || []);
const checkOnly = process.argv.includes('--check');
const aliases = checkOnly
  ? JSON.parse(fs.readFileSync(path.join(WT, 'sesler/kesme-takma-adlari.json'), 'utf8')).takmaAdlar
  : {};

function stripEmojiHtml(s) {
  let out = String(s == null ? '' : s).normalize('NFC');
  out = out.replace(/<[^>]*>/g, ' ');
  try { out = out.replace(/\p{Extended_Pictographic}/gu, ''); } catch (e) {}
  out = out
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}]/gu, '')
    .replace(/[\uFE00-\uFE0F\u200B-\u200F]/g, '');
  return out.replace(/\s+/g, ' ').trim();
}

function hasExistingMp3(rawStr, normalizedStr) {
  const clean = stripEmojiHtml(rawStr);
  const candidates = [
    rawStr,
    clean,
    clean.replace(/\.{2,}|…/g, '.').replace(/\s+/g, ' ').trim(),
    clean.replace(/["“”„]/g, ''),
    clean && !/[.!?]$/.test(clean) ? clean + '?' : '',
    clean && !/[.!?]$/.test(clean) ? clean + '.' : '',
    normalizedStr
  ].filter(Boolean);
  return candidates.some((candidate) => {
    const key = engine.speechKey(candidate);
    return existingKeys.has(key) || existingKeys.has(aliases[key]);
  });
}

function decodeJsEscape(s) {
  return s.replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\n/g, ' ').replace(/\\t/g, ' ');
}

function isEnglishLineOrSentence(s) {
  if (!s) return true;
  if (/^[A-Za-z0-9\s.,!?'"&\-:;()/]+$/.test(s)) {
    // Sadece ASCII harfler varsa ve Turkce kelime icermiyorsa Ingilizce olabilir
    const hasTrWord = /\b(ve|ile|bir|bu|ne|neden|nasil|kac|nedir|hangisi|olarak|var|yok|elma|muz|top|kedi|alan|cevre|kare|ucgen)\b/i.test(s);
    if (!hasTrWord) return true;
  }
  if (/^(Apple|Banana|Bird|Book|Cat|Dog|Elephant|Lion|Moon|Rocket|Star|Sun|Tree|Turtle|Ball)!\s+/i.test(s)) {
    return true;
  }
  if (/\b(What|Which|Choose|Select|Find|Where|How many|Complete the|Listen|Doctor|Pilot|Chef|Teacher|Firefighter)\b/.test(s)) {
    return true;
  }
  return false;
}

const rawCollected = new Set();

function collectFromFile(filename) {
  let txt = fs.readFileSync(path.join(WT, filename), 'utf8');

  if (filename === 'app.js') {
    // Ingilizce bloklarini maskele
    const ranges = [
      ['const ENGLISH_CURRICULUM =', 'window.openEnglishFunLab ='],
      ['englishSchoolObjectsPool:', 'grade3'],
      ['englishColorsNumbersAnimalsPool:', 'grade2'],
      ['generateGrade1English(', 'generateGrade']
    ];
    for (const [sMark, eMark] of ranges) {
      const s = txt.indexOf(sMark);
      if (s !== -1) {
        const e = txt.indexOf(eMark, s);
        if (e !== -1) {
          txt = txt.slice(0, s) + txt.slice(s, e).replace(/[^\n]/g, ' ') + txt.slice(e);
        }
      }
    }
  }

  if (filename === 'memory_game.js') {
    // Ingilizce hafiza kartlarini haric tut
    const s = txt.indexOf('const ENGLISH_DATA');
    const e = txt.indexOf('const MEMORY_TOPICS', s);
    if (s !== -1 && e !== -1) {
      txt = txt.slice(0, s) + txt.slice(s, e).replace(/[^\n]/g, ' ') + txt.slice(e);
    }
  }

  // 1) Acik spokenText / spoken alanlari
  const spokenRe = /(?:spokenText|spoken)\s*:\s*(['"])((?:\\.|(?!\1)[^\\\r\n])*)\1/g;
  let m;
  while ((m = spokenRe.exec(txt)) !== null) {
    const lineStart = txt.lastIndexOf('\n', m.index) + 1;
    const lineEnd = txt.indexOf('\n', m.index);
    const line = txt.slice(lineStart, lineEnd === -1 ? txt.length : lineEnd);
    if (/englishWord|lang:\s*['"]en['"]|studentName|winnerName|teacher/i.test(line)) continue;
    const val = decodeJsEscape(m[2]);
    if (val && !val.includes('${')) rawCollected.add(val);
  }

  // 2) Dogrudan speak cagrilari (template literal haric)
  const callRe = /(?:speakTurkishText|speakWithMoli|speakText|MoliVoiceEngine\.speak|MoliAudioEngine\.speak|derseBiMolaSpeakText)\(\s*(['"])((?:\\.|(?!\1)[^\\\r\n])*)\1/g;
  while ((m = callRe.exec(txt)) !== null) {
    const val = decodeJsEscape(m[2]);
    if (val && !val.includes('${')) rawCollected.add(val);
  }

  // 3) Nesne icindeki q / question / prompt (spokenText, audioKey, englishWord yoksa)
  const objRe = /\{[^{}]{10,750}?\}/g;
  while ((m = objRe.exec(txt)) !== null) {
    const obj = m[0];
    if (/spokenText|spoken\s*:|"spoken"|audioKey|englishWord|enWord|customQuestions|student/i.test(obj)) continue;
    const qm = /(?:"q"|\bq|\bprompt|"prompt"|\bquestion|"question")\s*:\s*(['"])((?:\\.|(?!\1)[^\\\r\n])*)\1/.exec(obj);
    if (qm) {
      const val = decodeJsEscape(qm[2]);
      if (val && !val.includes('${')) rawCollected.add(val);
    }
  }
}

for (const f of ['app.js', 'wheel_game.js', 'mendil_game.js', 'turbo_racer.js', 'path_game.js', 'memory_game.js']) {
  collectFromFile(f);
}

// 4) Sabit Moli konusmalari & ortak kura anons sablonlari
const fixedMoliPhrases = [
  'Harika gidiyorsun! Doğru cevabı seç!',
  'Hadi eğlenceye başlayalım!',
  'Pratik başladı! Başarılar!',
  'Düello başladı! Başarılar!',
  'Harikasın, süpersin!',
  'Dikkat et, biraz yavaş ol!',
  'Tebrikler, görevi tamamladın!',
  'Tebrikler, harika bir maç oldu!',
  'Şanslı öğrencimiz!',
  'Alkışlarla tahtaya bekliyoruz!',
  'Süre bitti! Harika çalıştınız çocuklar!',
  'Tebrikler! Halatı çektin ve kazandın!',
  'Rakip kazandı! Tekrar dene!',
  'Harikasın! Sudoku bulmacasını hatasız tamamladın!',
  'Birinci oyuncu Mavi Takım kazandı!',
  'İkinci oyuncu Turuncu Takım kazandı!',
  'Harika okudun! Cümlede ne anlatılıyor? Resmine dokun!',
  'Eşleşen sevimli görselleri bul! Dokun ve eşleştir.'
];
fixedMoliPhrases.forEach((p) => rawCollected.add(p));

// Normalize et ve mevcut MP3 olmayanlari cikar
const outputLines = [];
const seenOutput = new Set();
let skippedExisting = 0;
let skippedEnglish = 0;

for (const raw of Array.from(rawCollected).sort()) {
  const clean = stripEmojiHtml(raw);
  if (!clean || clean.length < 3) continue;
  if (isEnglishLineOrSentence(clean)) {
    skippedEnglish += 1;
    continue;
  }
  const normObj = normalizer.normalize(raw, { mode: 'tr' });
  const normalized = normObj.normalized;
  if (!normalized || normalized.length < 3) continue;
  if (hasExistingMp3(raw, normalized)) {
    skippedExisting += 1;
    continue;
  }
  if (!seenOutput.has(normalized)) {
    seenOutput.add(normalized);
    outputLines.push(normalized);
  }
}

const outPath = path.join(WT, 'tools/ses-uretimi/metinler/platform-tamamlama.txt');
const header = [
  '# DerseBiMola Tum Platform Eksik Sabit Cumleler (EMA Lightning Uretimi)',
  '# Kisisel veriler, ogrenci isimleri ve Ingilizce metinler haric tutulmustur.',
  `# Toplam yeni benzersiz cumle: ${outputLines.length}`,
  ''
];
if (!checkOnly) {
  fs.writeFileSync(outPath, header.concat(outputLines).join('\n') + '\n', 'utf8');
}

console.log(JSON.stringify({
  rawCollected: rawCollected.size,
  skippedExisting,
  skippedEnglish,
  toGenerate: outputLines.length,
  ...(checkOnly ? { missing: outputLines } : { outPath })
}, null, 2));

if (checkOnly && outputLines.length) process.exitCode = 1;
