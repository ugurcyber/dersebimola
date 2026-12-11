const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const ENGINE = 'moli-audio-engine.js';
const NORMALIZER = 'moli-text-normalizer.js';
const ARCHIVE_BASELINE = '2fb65fa527fce3f1239dd0d985888f8dab7bcf11';
const EMA_MP3 = /^sesler\/([a-f0-9]{14})\.mp3$/;
const LEGACY_VOICE_MP3 = /^sounds\/(?:q\/[^/]+|announcer[^/]*)\.mp3$/;
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
const engine = require(path.join(ROOT, ENGINE));
const normalizer = require(path.join(ROOT, NORMALIZER));

test('yayındaki 3.551 kayıt bayt düzeyinde korunur', () => {
  const baseline = git('ls-tree', '-rz', ARCHIVE_BASELINE, '--', 'sesler', 'sounds')
    .split('\0').filter(Boolean).map((row) => row.split('\t'))
    .filter(([, file]) => EMA_MP3.test(file) || LEGACY_VOICE_MP3.test(file));
  assert.equal(baseline.length, 3551);
  for (const [metadata, file] of baseline) {
    const bytes = fs.readFileSync(path.join(ROOT, file));
    const hash = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    assert.equal(hash, metadata.split(' ')[2], file);
  }
});

test('MP3 dizini ve kesme işareti takma adları gerçek kayıtlara işaret eder', () => {
  const { anahtarlar: keys } = JSON.parse(read('sesler/index.json'));
  const { takmaAdlar: aliases } = JSON.parse(read('sesler/kesme-takma-adlari.json'));
  const known = new Set(keys);
  const files = fs.readdirSync(path.join(ROOT, 'sesler'))
    .filter((file) => file.endsWith('.mp3')).map((file) => EMA_MP3.exec(`sesler/${file}`)?.[1]);
  assert.equal(known.size, keys.length, 'Dizinde yinelenen anahtar var');
  assert.deepEqual([...known].sort(), files.sort());
  for (const [alias, target] of Object.entries(aliases)) {
    assert.match(alias, /^[a-f0-9]{14}$/);
    assert.ok(known.has(target) && !known.has(alias), `${alias} → ${target}`);
  }
});

test('EMA üretim parametreleri ve UTF-16/NFC kayıt anahtarı korunur', () => {
  const generator = read('tools/ses-uretimi/uret.py');
  const settings = [
    ['HIZ', 'speed', 0.9], ['CUMLE_BEKLEME', 'sentencePauseSec', 0.4],
    ['VIRGUL_BEKLEME', 'commaPauseSec', 0.2], ['ORNEK_HIZI', 'sampleRate', 24000],
    ['SEED', 'seed', 7], ['MP3_KALITE', 'mp3Bitrate', '48k']
  ];
  for (const [python, js, expected] of settings) {
    const literal = generator.match(new RegExp(`^${python}\\s*=\\s*([^\\r\\n]+)`, 'm'))?.[1];
    assert.equal(JSON.parse(literal), expected, python);
    assert.equal(engine.EMA_CONFIG[js], expected, js);
  }
  for (const [input, expected] of [
    ['abc', '11f9f91ac18c8d'], ['ğ', '088c3e8e9d9928'], ['g\u0306', '088c3e8e9d9928'],
    ['İngilizce', '1f321fdb3627a1'], ['3 + 4 = 7', '027b30a08c8420'],
    ['What time is it?', '16ea648f8af86c']
  ]) {
    assert.equal(engine.speechKey(input), expected, input);
  }
});

test('Türkçe, İngilizce, matematik ve ilk okuma ayrı normalleştirilir', () => {
  for (const [mode, input, expected, lang] of [
    ['tr', 'İSTANBUL, ÇAĞRI!', 'istanbul, çağrı!', 'tr-TR'],
    ['math', '3 * 4 = ?', 'üç çarpı dört eşittir kaç?', 'tr-TR'],
    ['phonics', 'ğ', 'yumuşak ge!', 'tr-TR'],
    ['phonics', 'I', 'ııı!', 'tr-TR'],
    ['en', 'What time is it?', 'What time is it?', 'en-US']
  ]) {
    const result = normalizer.normalize(input, { mode });
    assert.equal(result.normalized, expected);
    assert.equal(result.lang, lang);
  }
});

function browserAudio() {
  const requests = [];
  const spoken = [];
  const voices = [{ name: 'English', lang: 'en-US', localService: true }];
  const synth = {
    getVoices: () => voices,
    cancel() {},
    speak(utterance) {
      spoken.push(utterance.lang);
      setImmediate(() => { utterance.onstart?.(); utterance.onend?.(); });
    }
  };
  const context = vm.createContext({
    setTimeout, clearTimeout, speechSynthesis: synth,
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    Audio: class {
      play() { setImmediate(() => this.onended?.()); }
      pause() {}
    },
    async fetch(url) {
      requests.push(url);
      return {
        ok: fs.existsSync(path.join(ROOT, url)),
        json: async () => JSON.parse(read(url)),
        arrayBuffer: async () => Uint8Array.from(fs.readFileSync(path.join(ROOT, url))).buffer
      };
    }
  });
  for (const file of [NORMALIZER, ENGINE]) vm.runInContext(read(file), context, { filename: file });
  return { audio: context.MoliAudioEngine, requests, spoken, synth, voices };
}

test('MP3 önce gelir, takma ad aynı kaydı açar ve tekrar önbelleği kullanır', async () => {
  const { audio, requests, spoken } = browserAudio();
  const first = await audio.speak("Atatürk'ün annesinin adı nedir?", { mode: 'tr' });
  const repeat = await audio.repeat();
  const alias = await audio.speak('Atatürkün annesinin adı nedir?', { mode: 'tr' });
  assert.equal(first.source, 'mp3');
  assert.equal(repeat.fromCache, true);
  assert.equal(alias.key, first.key);
  assert.equal(requests.filter((url) => url.endsWith('.mp3')).length, 1);
  assert.deepEqual(spoken, []);
});

test('cihaz sesi dil seçimi, kuyruk ve sessize alma merkezi motorda çalışır', async () => {
  const { audio, spoken, voices } = browserAudio();
  const noTurkish = await audio.speakDynamic('Kayıtsız Türkçe deneme.', { mode: 'tr' });
  assert.equal(noTurkish.source, 'skipped-no-voice');
  assert.deepEqual(spoken, []);
  voices.push({ name: 'Türkçe', lang: 'tr-TR', localService: true });
  const results = await Promise.all([
    audio.enqueue('Kuyruktaki Türkçe cümle.', { mode: 'tr', policy: 'dynamic' }),
    audio.enqueue('A queued English sentence.', { mode: 'en', policy: 'dynamic' })
  ]);
  assert.deepEqual(results.map((result) => result.source), ['device-tts', 'device-tts']);
  audio.setChannelMuted('speech', true);
  assert.equal((await audio.speak('Sessiz deneme.', { mode: 'tr' })).source, 'skipped-muted');
  assert.deepEqual(spoken, ['tr-TR', 'en-US']);
});

test('ses hatası ve kesme sonuçlanır, kişisel metin arşive gönderilmez', { timeout: 5000 }, async () => {
  const { audio, requests, synth, voices } = browserAudio();
  voices.push({ name: 'Türkçe', lang: 'tr-TR', localService: true });
  const privateText = 'Kişisel test örneği';
  assert.equal((await audio.speakPersonal(privateText, { mode: 'tr' })).source, 'personal-device-tts');
  assert.deepEqual(requests, []);
  assert.ok(!JSON.stringify(audio.getDiagnostics()).includes(privateText));
  synth.speak = (utterance) => utterance.onerror?.({ error: 'synthesis-failed' });
  assert.equal((await audio.speakDynamic('Hata denemesi.', { mode: 'tr' })).source, 'device-tts-error');

  let markStarted;
  const started = new Promise((resolve) => { markStarted = resolve; });
  synth.speak = markStarted;
  const pending = audio.speakDynamic('Kesilecek cümle.', { mode: 'tr' });
  await started;
  audio.interrupt('test');
  assert.equal((await pending).source, 'interrupted');
});

test('ses seviyesi ölçümü sessizliği korur, zayıf sesi artırır ve yüksek sesi azaltır', () => {
  const gain = (...samples) => engine.computeNormalizedGain({ getChannelData: () => samples });
  assert.equal(gain(0, 0), 1);
  assert.ok(gain(0.08, -0.08) > 1);
  assert.ok(gain(0.95, -0.95) < 1);
});

test('uygulama kodunda doğrudan Web Speech erişimi merkezi motorla sınırlıdır', () => {
  const sources = git('ls-files', '-z').split('\0').filter((file) =>
    /\.(?:[cm]?js|html?|php)$/i.test(file) && file !== ENGINE && !/^(?:tests|tools)\//.test(file));
  const directSpeech = /\bnew\s+(?:(?:window|globalThis)\s*\.\s*)?SpeechSynthesisUtterance\b|\bspeechSynthesis\s*\.\s*speak\s*\(/;
  const offenders = sources.filter((file) => directSpeech.test(read(file)));
  assert.deepEqual(offenders, []);
});
