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

test('Popüler Oyunlar Türkçe soru ve anonsları EMA arşivinden oynatır', async (t) => {
  const { audio, spoken } = browserAudio();
  const samples = [
    ['Akıllı Çark', 'ANA. a, na. Cevap: a - na (2 Hece)'],
    ['Mendil Kapmaca', 'Tebrikler! Beş mendili de kaptın ve şampiyon oldun!'],
    ['Turbo Otoban', 'AN! Tek heceli kelime: AN.'],
    ['Neşeli Patika', 'ANAN! a, nan. Eksik hece hangisi?'],
    ['Kart Eşleştirme', 'Lale!'],
    ['Çarpma Savaşı', 'Tebrikler! Birinci oyuncu halatı çekti ve kazandı!'],
    ['BİLSEM Sınavı', 'Araba Yolda giderse, Tren nerede gider?']
  ];
  for (const [game, phrase] of samples) {
    await t.test(game, async () => {
      const mode = audio.detectModeFromContext({ text: phrase });
      const played = await audio.speak(phrase, { mode });
      assert.equal(played.source, 'mp3', phrase);
      assert.match(played.url, /^sesler\/[a-f0-9]{14}\.mp3$/);
    });
  }
  assert.deepEqual(spoken, []);
});

test('Popüler Oyunlar soru havuzlarında her Türkçe metnin EMA karşılığı vardır', () => {
  const { anahtarlar } = JSON.parse(read('sesler/index.json'));
  const { takmaAdlar } = JSON.parse(read('sesler/kesme-takma-adlari.json'));
  engine.setIndexKeys(anahtarlar);
  engine.setAliasMap(takmaAdlar);
  const modules = [
    ['wheel_game', 'WHEEL_TOPICS'], ['mendil_game', 'MENDIL_TOPICS'],
    ['turbo_racer', 'TURBO_TOPICS'], ['path_game', 'PATH_TOPICS']
  ];
  const missing = [];
  for (const [game, topicName] of modules) {
    const source = read(`${game}.js`);
    const stateStart = source.search(/^  const (?:state|wheelState) =/m);
    assert.ok(stateStart >= 0, game);
    const data = vm.runInNewContext(source.slice(0, stateStart) +
      `\n return { topics: ${topicName}, reading: READING1_MASTER_WORDS };\n})();`);
    const questions = data.reading.concat(Object.entries(data.topics)
      .filter(([id]) => id !== 'reading1')
      .flatMap(([, topic]) => topic.questions || topic.items || []));
    for (const question of questions) {
      let text = question.spoken || question.spokenText;
      if (game === 'path_game' && !text) {
        const { word, syllables } = question;
        text = syllables.length === 1
          ? `${word}! Tek heceli kelime: ${word}. Doğru taş hangisi?`
          : `${word}! ${syllables.join(', ')}. Eksik hece hangisi?`;
      }
      const alternatives = game === 'wheel_game' ? [text, `${text} Cevap: ${question.answer}`] : [text];
      for (const phrase of alternatives) {
        const mode = engine.detectModeFromContext({ gameType: game, text: phrase });
        const result = normalizer.normalize(phrase, { mode });
        if (!engine.resolveRecordedMp3({ text: phrase, mode, policy: 'static' }, result)) {
          missing.push(`${game}: ${phrase}`);
        }
      }
    }
  }
  assert.equal(missing.length, 0, missing.slice(0, 12).join('\n'));
});

test('Türkçe EMA arşivi İngilizce atölyeye verilmez, Kart Eşleştirme iki dili korur', async () => {
  const { audio, spoken } = browserAudio();
  const source = read('memory_game.js');
  const start = source.indexOf('  function buildDeckForActiveTopic()');
  const end = source.indexOf('  function startNewMemoryGame(', start);
  assert.ok(start >= 0 && end > start);
  const poolSource = source.match(/^  const ENGLISH_PAIRS = [\s\S]*?^  \];/m);
  assert.ok(poolSource, 'İngilizce kart havuzu');
  const pairs = vm.runInNewContext(poolSource[0] + '\nENGLISH_PAIRS');
  const cards = vm.runInNewContext(source.slice(start, end) + '\nbuildDeckForActiveTopic()', {
    state: { cardCount: 2 * pairs.length, activeTopicId: 'english' },
    ENGLISH_PAIRS: pairs,
    build3DIllustrationHtml: () => '',
    shuffleArray: (items) => items
  });
  assert.equal(cards.length, 2 * pairs.length);
  const { source: english } = await audio.speak("It's red!", { mode: 'en' });
  assert.equal(english, 'device-tts');
  for (const [index, pair] of pairs.entries()) {
    for (const card of cards.slice(2 * index, 2 * index + 2)) {
      assert.equal(card.word, pair.word);
      assert.equal(card.tr, pair.tr);
    }
    const gloss = await audio.enqueue(pair.tr + '!', { mode: 'tr' });
    assert.equal(gloss.source, 'mp3', pair.tr);
  }
  assert.deepEqual(spoken, ['en-US']);
});

test('Akıllı XOX ve Akvaryum konuşma yerine efekt kanalı kullanır', () => {
  const app = read('app.js');
  const xox = app.slice(app.indexOf('  function initArcadeXoxGame('), app.indexOf('  const C4_READING_POOL'));
  const aquarium = read('aquarium_game.js');
  assert.match(xox, /audio\.play(?:Pop|Fanfare)\(/);
  assert.match(aquarium, /MoliAudioEngine\.isChannelAudible\('sfx'\)/);
  for (const source of [xox, aquarium]) {
    assert.doesNotMatch(source, /\b(?:speak\w*|playTTS)\s*\(/);
  }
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
