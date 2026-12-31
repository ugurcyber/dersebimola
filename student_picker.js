/**
 * ==========================================================================
 * DERSE Bİ' MOLA - BAĞIMSIZ FOTOĞRAFTAN ÖĞRENCİ LİSTESİ, KURA & SINIF LİGİ
 * (student_picker.js - Galeri, Türkçe OCR, Düzenleme ve Cihazlar Arası Aktarım)
 * - Her oyunun üstünde çalışan Yüzen "🎲 Kura / Lig" Butonu ve
 *   Üst Yüzen Yarışmacı Çubuğu (z-index: 100000; açık oyunu kapatmaz!)
 * - "📷 Fotoğraf Çek" (capture="environment") ve "🖼️ Galeriden Seç" (capture yok)
 * - Türkçe Karakter OCR İyileştirmesi: Gizli Canvas'ta büyütme + gri tonlama +
 *   yüksek kontrast (binarization) + Tesseract 'tur' paketi + Türkçe harf koruyucu filtre
 * - Sınıf Listesi Yönetimi: Üstte hızlı "➕ Yeni Öğrenci Ekle", satır bazlı
 *   "✏️ Düzenle" ve "🗑️ Sil" butonları + toplu metin kutusu senkronizasyonu
 * - Telefondan Akıllı Tahtaya Aktarım: "📤 Tahtaya Aktar / İçe Aktar"
 *   ("📋 Listeyi Kopyala / Paylaş" & "📥 Listeyi İçe Aktar")
 * app.js ve mevcut oyun dosyalarından tamamen bağımsız çalışır.
 * ==========================================================================
 */
(function () {
  'use strict';

  const MODAL_ID = 'moli-picker-modal';
  const FLOATING_FAB_ID = 'moli-floating-kura-fab';
  const FLOATING_BAR_ID = 'moli-floating-kura-bar';
  const STYLE_ID = 'moli-student-picker-styles';
  const CONFETTI_CANVAS_ID = 'moli-picker-confetti-canvas';
  const SIDEBAR_BTN_ID = 'btnSidebarStudentPicker';

  const STORAGE_KEY_LIST = 'moli_student_picker_list_v1';
  const STORAGE_KEY_DRAWN = 'moli_student_picker_drawn_v1';
  const STORAGE_KEY_LAST_DRAW = 'moli_student_picker_last_draw_v1';
  const STORAGE_KEY_NO_REPEAT = 'moli_student_picker_norepeat_v1';
  const STORAGE_KEY_SCORES = 'moli_student_picker_scores_v1';
  const STORAGE_KEY_LEAGUE = 'moli_student_picker_league_v2';
  const LEGACY_LEAGUE_KEY = 'dersebimola_league';
  const BASE_GAME_LABELS = { previous: 'Önceki / öğretmen puanları', legacy: 'Eski düello galibiyetleri', manual: 'Öğretmen puanı', imported: 'Aktarılan puanlar' };
  const TESSERACT_CDN_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';

  const DEFAULT_SAMPLE_STUDENTS = [
    'Ahmet Yılmaz',
    'Zeynep Kaya',
    'Mustafa Demir',
    'Elif Çelik',
    'Mehmet Şahin',
    'Defne Yıldız',
    'Kerem Öztürk',
    'Ayşe Aydın',
    'Ömer Özdemir',
    'Azra Arslan',
    'Yusuf Doğan',
    'Nehir Kılıç'
  ];

  const TEAMS_META = [
    { id: 'blue', name: '🔵 Mavi Takım', badge: '🔵 Mavi', bg: '#E0F2FE', border: '#0284C7', text: '#075985' },
    { id: 'orange', name: '🟠 Turuncu Takım', badge: '🟠 Turuncu', bg: '#FFEDD5', border: '#EA580C', text: '#9A3412' },
    { id: 'green', name: '🟢 Yeşil Takım', badge: '🟢 Yeşil', bg: '#DCFCE7', border: '#16A34A', text: '#166534' }
  ];

  const state = {
    isOpen: false,
    activeModalTab: 'picker', // 'picker' | 'league'
    leagueViewMode: 'individual', // 'individual' | 'teams'
    floatingBarOpen: false,
    floatingMode: 'none', // 'none' | 'single' | 'duel'
    activeContestants: [], // [name1] veya [name1, name2]
    isBarRolling: false,
    barRollTimer: null,
    students: [],
    scores: Object.create(null),
    gameScores: Object.create(null),
    gameLabels: { ...BASE_GAME_LABELS },
    leagueFilter: 'all',
    scoringReady: false,
    drawnSet: new Set(),
    lastDraw: [],
    noRepeat: true,
    isDrawing: false,
    selectedStudent: null,
    pickerResultName: null,
    drawTimer: null,
    ocrLoading: false,
    tesseractPromise: null,
    audioCtx: null,
    editingIndex: -1,
    syncSectionOpen: false
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getAudioContext() {
    if (window.MoliAudioEngine && typeof window.MoliAudioEngine.isChannelAudible === 'function') {
      if (!window.MoliAudioEngine.isChannelAudible('sfx')) return null;
    } else if (window.isMuted === true) {
      return null;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!state.audioCtx || state.audioCtx.state === 'closed') {
        state.audioCtx = new AudioCtx();
      }
      if (state.audioCtx.state === 'suspended') {
        state.audioCtx.resume();
      }
      return state.audioCtx;
    } catch (e) {
      return null;
    }
  }

  // Kura dönerken isim geçişlerinde mekanik "tık-tık" sesi
  function playPickerTickSound(progressRatio) {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const freq = 760 - Math.min(340, progressRatio * 320);
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.028);

      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.032);
    } catch (e) {}
  }

  // Hızlı ödül verildiğinde neşeli çan & hafif alkış sesi
  function playQuickScoreSound(points) {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = points >= 10
        ? [523.25, 659.25, 783.99, 1046.5]
        : [587.33, 783.99, 987.77];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.001, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.055 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.26);
      });

      for (let i = 0; i < 4; i++) {
        const start = now + 0.03 + i * 0.065;
        const bufLen = Math.floor(ctx.sampleRate * 0.045);
        const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let k = 0; k < bufLen; k++) {
          data[k] = (Math.random() * 2 - 1) * Math.exp(-k / (bufLen * 0.25));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1250 + Math.random() * 500, start);
        const clapGain = ctx.createGain();
        clapGain.gain.setValueAtTime(0.12, start);
        clapGain.gain.exponentialRampToValueAtTime(0.001, start + 0.045);
        noise.connect(filter);
        filter.connect(clapGain);
        clapGain.connect(ctx.destination);
        noise.start(start);
        noise.stop(start + 0.05);
      }
    } catch (e) {}
  }

  // Şanslı öğrenci seçildiğinde zafer fanfarı ve alkış efekti
  function playWinnerApplauseAndFanfare() {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.075);
        gain.gain.setValueAtTime(0.001, now + idx * 0.075);
        gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.075 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.075 + 0.36);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.075);
        osc.stop(now + idx * 0.075 + 0.38);
      });

      const clapCount = 9;
      for (let i = 0; i < clapCount; i++) {
        const start = now + 0.06 + i * 0.075 + Math.random() * 0.02;
        const bufLen = Math.floor(ctx.sampleRate * 0.055);
        const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let k = 0; k < bufLen; k++) {
          data[k] = (Math.random() * 2 - 1) * Math.exp(-k / (bufLen * 0.25));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1150 + Math.random() * 650, start);
        filter.Q.setValueAtTime(1.4, start);

        const clapGain = ctx.createGain();
        clapGain.gain.setValueAtTime(0.15, start);
        clapGain.gain.exponentialRampToValueAtTime(0.001, start + 0.055);

        noise.connect(filter);
        filter.connect(clapGain);
        clapGain.connect(ctx.destination);
        noise.start(start);
        noise.stop(start + 0.06);
      }
    } catch (e) {}
  }

  function launchPickerConfetti() {
    let canvas = document.getElementById(CONFETTI_CANVAS_ID);
    if (canvas) canvas.remove();

    canvas = document.createElement('canvas');
    canvas.id = CONFETTI_CANVAS_ID;
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:100005;';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      canvas.remove();
      return;
    }

    const colors = ['#F59E0B', '#10B981', '#0EA5E9', '#EC4899', '#8B5CF6', '#FACC15'];
    const cx = canvas.width * 0.58;
    const cy = canvas.height * 0.42;
    const particles = Array.from({ length: 95 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 5 + Math.random() * 11;
      return {
        x: cx + (Math.random() - 0.5) * 140,
        y: cy + (Math.random() - 0.5) * 70,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        size: 6 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1
      };
    });

    let frame = 0;
    function tick() {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.vx *= 0.985;
        p.rot += p.vRot;
        p.life -= 0.013;
        if (p.life <= 0) continue;
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      }
      if (alive && frame < 110) {
        requestAnimationFrame(tick);
      } else {
        canvas.remove();
      }
    }
    requestAnimationFrame(tick);
  }

  // Kura için mevcut EMA Lightning modelinin cihaz içi ONNX sürümü.
  // Bu Worker'a verilen kişisel isimler tarayıcı dışına çıkmaz.
  // Apache-2.0 kaynak/lisans: kura-ema/NOTICE ve LICENSE.
  let kuraVoiceWorker = null;
  let kuraVoiceReady = null;
  let kuraVoiceContext = null;
  let kuraVoiceSequence = 0;
  let kuraVoiceActive = null;
  let kuraSpeakSequence = 0;

  function loadKuraTurkishVoice() {
    if (kuraVoiceReady) return kuraVoiceReady;
    kuraVoiceReady = new Promise((resolve, reject) => {
      let worker;
      let timer;
      const fail = () => {
        clearTimeout(timer);
        worker?.terminate();
        kuraVoiceWorker = null;
        reject(new Error('Kura Türkçe sesi yüklenemedi'));
      };
      try {
        worker = new Worker('kura-ema/ema-worker.js?v=2', { type: 'module' });
        kuraVoiceWorker = worker;
        timer = setTimeout(fail, 180000);
        worker.onerror = fail;
        worker.onmessage = ({ data }) => {
          if (data.rsp === 'error') { fail(); return; }
          if (data.rsp === 'ready') {
            clearTimeout(timer);
            worker.onmessage = null;
            worker.onerror = null;
            resolve(worker);
          }
        };
        worker.postMessage({ job: 'init', jobId: 'init' });
      } catch (e) { fail(); }
    }).catch(error => { kuraVoiceReady = null; throw error; });
    return kuraVoiceReady;
  }

  function preferKuraEma(engine) {
    // Pardus/Linux akıllı tahtada mevcut EMA sesini doğrudan kullan.
    // Telefonda uygun Türkçe cihaz sesi varsa büyük model indirmeye gerek yok.
    const ua = navigator.userAgent || '';
    const platform = navigator.platform || '';
    return (/Pardus|Linux/i.test(ua + ' ' + platform) && !/Android/i.test(ua))
      || !engine.selectDeviceVoice?.('tr-TR');
  }

  function prepareKuraSpeech() {
    const engine = window.MoliAudioEngine;
    if (!engine?.isChannelAudible?.('speech')) return;
    // Preload voice list and unlock only the fallback audio context on the actual tap.
    try { window.speechSynthesis?.getVoices(); } catch (e) {}
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx && !kuraVoiceContext) kuraVoiceContext = new AudioCtx();
      if (kuraVoiceContext?.state === 'suspended') kuraVoiceContext.resume().catch(() => {});
    } catch (e) {}
    if (preferKuraEma(engine)) loadKuraTurkishVoice().catch(() => {});
  }

  function stopKuraBackup() {
    if (kuraVoiceActive) kuraVoiceActive.stop();
  }

  async function playKuraTurkishBackup(text, requestId) {
    const engine = window.MoliAudioEngine;
    if (!engine?.isChannelAudible?.('speech')) return 'muted';
    const ctx = kuraVoiceContext;
    if (!ctx) return 'failed';
    stopKuraBackup();
    const id = 'kura-local-' + (++kuraVoiceSequence);
    let stopped = false;
    let source = null;
    let gain = null;
    let level = 1;
    let finishPlayback;
    const handle = {
      id,
      stop() {
        if (stopped) return;
        stopped = true;
        try { source?.stop(); } catch (e) {}
        try { source?.disconnect(); gain?.disconnect(); } catch (e) {}
        if (kuraVoiceActive === handle) kuraVoiceActive = null;
        engine.releaseExternalSpeech?.(id);
        finishPlayback?.('interrupted');
      },
      syncVolume() {
        if (!engine.isChannelAudible('speech')) { handle.stop(); return; }
        if (gain) gain.gain.value = Math.min(level, 2.5) * engine.getEffectiveVolume('speech', 1);
      }
    };
    engine.claimExternalSpeech?.(handle);
    kuraVoiceActive = handle;
    try {
      const worker = await loadKuraTurkishVoice();
      if (stopped || requestId !== kuraSpeakSequence) return 'interrupted';
      const audio = await new Promise((resolve, reject) => {
        const jobId = id;
        const cleanup = () => {
          clearTimeout(timer);
          worker.removeEventListener('message', onMessage);
          worker.removeEventListener('error', onError);
        };
        const onError = () => { cleanup(); reject(new Error('Türkçe yedek ses hatası')); };
        const onMessage = ({ data }) => {
          if (data.jobId !== jobId) return;
          if (data.rsp === 'error') { onError(); return; }
          if (data.rsp !== 'audio') return;
          cleanup(); resolve(data);
        };
        const timer = setTimeout(onError, 60000);
        worker.addEventListener('message', onMessage);
        worker.addEventListener('error', onError);
        const phrase = text.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 200);
        worker.postMessage({ job: 'speak', jobId, text: phrase.normalize('NFC') });
      });
      if (stopped || requestId !== kuraSpeakSequence) return 'interrupted';
      if (!engine.isChannelAudible('speech')) return 'muted';
      if (!(audio.pcm instanceof Float32Array) || audio.rate !== 48000 || !audio.pcm.length) return 'failed';
      const buffer = ctx.createBuffer(1, audio.pcm.length, audio.rate);
      buffer.copyToChannel(audio.pcm, 0);
      level = engine.computeNormalizedGain?.(buffer) || 1;
      if (stopped || requestId !== kuraSpeakSequence) return 'interrupted';
      if (ctx.state === 'suspended') await ctx.resume();
      if (ctx.state !== 'running' || stopped) return 'failed';
      if (!engine.isChannelAudible('speech')) return 'muted';
      source = ctx.createBufferSource();
      gain = ctx.createGain();
      source.buffer = buffer;
      source.connect(gain);
      gain.connect(ctx.destination);
      handle.syncVolume();
      if (stopped) return 'muted';
      return await new Promise(resolve => {
        finishPlayback = resolve;
        source.onended = () => resolve('played');
        source.start();
      });
    } catch (e) {
      return stopped ? 'interrupted' : 'failed';
    } finally {
      handle.stop();
    }
  }

  window.addEventListener('moli:channelchange', () => kuraVoiceActive?.syncVolume());
  // Existing legacy and teacher-tool kura buttons use the same name announcement.
  document.addEventListener('click', event => {
    if (event.target.closest?.('#btnSpinWheel, #moliFloatDraw1Btn, #moliFloatDraw2Btn, #moliPickerDrawBtn, #moliPickerReadNameBtn, #moliFloatReadNamesBtn, #btnSpeakStudentName, #btnTtDrawStudent')) {
      prepareKuraSpeech();
      stopKuraBackup();
    }
  }, true);

  // Kura sonuçları kişisel: anons arşivine bakma, tekrar hafızasına yazma.
  async function speakDrawResult(names, { feedback, replay = false } = {}) {
    const text = (Array.isArray(names) ? names : [names]).filter(Boolean).join(' ve ');
    if (!text) return;
    const engine = window.MoliAudioEngine;
    if (!engine || typeof engine.speakPersonal !== 'function') return;
    const requestId = ++kuraSpeakSequence;
    stopKuraBackup();
    feedback?.('');
    if (replay) prepareKuraSpeech();
    if (!engine.isChannelAudible?.('speech')) { feedback?.('Ses kapalı. Önce mevcut ses ayarını aç.'); return; }
    if (preferKuraEma(engine)) {
      feedback?.('Moli Türkçe ismi okuyor… İlk kullanımda doğal ses modeli yüklenebilir.');
      const backup = await playKuraTurkishBackup(text, requestId);
      if (requestId !== kuraSpeakSequence) return;
      if (backup === 'played') { feedback?.(''); return; }
      if (backup === 'muted') { feedback?.('Ses kapalı.'); return; }
      if (backup === 'interrupted') return;
      // Baska bir dil veya eski mekanik sesi kullanma.
      feedback?.('Doğal Moli sesi yüklenemedi. 🔊 İsmi Oku ile tekrar dene.');
      return;
    }
    let result;
    try { result = await engine.speakPersonal(text, { mode: 'tr' }); }
    catch (e) { result = { source: 'device-tts-error' }; }
    if (requestId !== kuraSpeakSequence) return;
    switch (result?.source) {
      case 'skipped-no-voice':
      case 'skipped-no-tts':
      case 'device-tts-error':
        feedback?.('Doğal Moli sesi hazırlanıyor…');
        const backup = await playKuraTurkishBackup(text, requestId);
        if (requestId !== kuraSpeakSequence) return;
        if (backup === 'played') feedback?.('');
        else if (backup === 'muted') feedback?.('Ses kapalı.');
        else if (backup !== 'interrupted') feedback?.('İsim okunamadı. 🔊 İsmi Oku ile tekrar dene.');
        break;
      case 'skipped-muted':
        feedback?.('Ses kapalı. Önce mevcut ses ayarını aç.');
        break;
      case 'interrupted':
        feedback?.('Okumak için 🔊 İsmi Oku düğmesini kullan.');
        break;
    }
  }

  function playPickerResult(replay = false) {
    const name = state.pickerResultName;
    const feedback = document.getElementById('moliPickerVoiceStatus');
    return speakDrawResult(name, { replay, feedback(message) {
      if (feedback && state.isOpen && !state.isDrawing && state.pickerResultName === name) {
        feedback.textContent = message;
      }
    } });
  }

  // OCR veya elle girilen satırları temizle (okul numaralarını, sıra rakamlarını, sembolleri ayıkla, Türkçe karakterleri koru)
  function cleanStudentLine(rawLine) {
    let line = String(rawLine || '')
      .normalize('NFC')
      .replace(/i\u0307/g, 'i')
      .replace(/I\u0307/g, 'İ')
      .trim();
    if (!line) return '';

    // Satır başındaki sıra no / okul numaralarını ve ayırıcı sembolleri temizle (örn: "12 - 1453 Ahmet Yılmaz")
    line = line.replace(/^[\d\s.\-–—_()[\]:/|#*•+]+/, '').trim();
    // Satır sonundaki puan veya numaraları temizle
    line = line.replace(/[\d\s.\-–—_()[\]:/|#*•+]+$/, '').trim();
    // Sadece Latin ve Türkçe harfleri (Ç, Ğ, İ, Ö, Ş, Ü, ç, ğ, ı, i, ö, ş, ü) ve boşlukları koru
    line = line.replace(/[^a-zA-ZÇĞİÖŞÜçğıöşü\s]/g, ' ').replace(/\s+/g, ' ').trim();

    if (line.length < 2) return '';

    const upper = line.toLocaleUpperCase('tr-TR');
    const ignoreKeywords = [
      'ÖĞRENCİ NO',
      'OGRENCI NO',
      'ADI SOYADI',
      'AD SOYAD',
      'SINIF LİSTESİ',
      'SINIF LISTESI',
      'SIRA NO',
      'OKUL NO',
      'CİNSİYETİ',
      'CINSIYETI',
      'TC KİMLİK',
      'DEVAMSIZLIK',
      'İMZA',
      'AÇIKLAMA',
      'TOPLAM',
      'KIZ',
      'ERKEK',
      'MİLLİ EĞİTİM',
      'E OKUL'
    ];
    for (let i = 0; i < ignoreKeywords.length; i++) {
      if (upper === ignoreKeywords[i] || (' ' + upper + ' ').includes(' ' + ignoreKeywords[i] + ' ')) {
        return '';
      }
    }

    // Tek harfli OCR gürültülerini filtrele (ancak "H. İbrahim" gibi iki kelimeli isimlerde gerçek kelimeleri koru)
    const words = line
      .split(' ')
      .map((w) => w.trim())
      .filter((w) => w.length >= 2);

    if (words.length === 0) return '';

    return words
      .map((word) => {
        const first = word.charAt(0).toLocaleUpperCase('tr-TR');
        const rest = word.slice(1).toLocaleLowerCase('tr-TR');
        return first + rest;
      })
      .join(' ');
  }

  function parseStudentTextarea(rawText) {
    const lines = String(rawText || '').split(/\r?\n/);
    const seen = new Set();
    const list = [];
    for (let i = 0; i < lines.length; i++) {
      const cleaned = cleanStudentLine(lines[i]);
      if (!cleaned) continue;
      const key = cleaned.toLocaleUpperCase('tr-TR');
      if (!seen.has(key)) {
        seen.add(key);
        list.push(cleaned);
      }
    }
    return list;
  }

  function loadStoredState() {
    let savedStudents = null;
    try {
      const savedRaw = localStorage.getItem(STORAGE_KEY_LIST);
      if (savedRaw !== null) {
        const parsed = JSON.parse(savedRaw);
        if (Array.isArray(parsed)) savedStudents = parsed;
      }
    } catch (e) {}

    state.students = savedStudents === null ? DEFAULT_SAMPLE_STUDENTS.slice() : savedStudents;

    loadLeagueScores(savedStudents !== null);

    state.drawnSet = new Set();
    try {
      const savedDrawn = localStorage.getItem(STORAGE_KEY_DRAWN);
      if (savedDrawn) {
        const arr = JSON.parse(savedDrawn);
        if (Array.isArray(arr)) {
          const validSet = new Set(state.students);
          state.drawnSet = new Set(arr.filter((name) => validSet.has(name)));
        }
      }
    } catch (e) {}

    state.noRepeat = true;
    try {
      const last = JSON.parse(localStorage.getItem(STORAGE_KEY_LAST_DRAW) || '[]');
      state.lastDraw = Array.isArray(last) ? last.filter(name => state.students.includes(name)) : [];
    } catch (e) { state.lastDraw = []; }
  }

  const safePoints = value => Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(Number(value) || 0)));
  const leagueNameKey = value => String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');
  function rosterName(name) {
    const key = leagueNameKey(name);
    return key ? state.students.find(n => leagueNameKey(n) === key) || null : null;
  }

  function addLeagueValue(name, game, points) {
    const amount = safePoints(points);
    if (!name || !amount) return false;
    const row = state.gameScores[name] || (state.gameScores[name] = Object.create(null));
    row[game] = safePoints((row[game] || 0) + amount);
    state.scores[name] = Object.values(row).reduce((sum, value) => safePoints(sum + value), 0);
    return true;
  }

  function loadLeagueScores(hasSavedRoster) {
    if (state.scoringReady) return;
    state.scoringReady = true;
    state.scores = Object.create(null);
    state.gameScores = Object.create(null);
    let versioned = null;
    try { versioned = JSON.parse(localStorage.getItem(STORAGE_KEY_LEAGUE) || 'null'); } catch (_) {}
    if (versioned && versioned.version === 2 && versioned.games && typeof versioned.games === 'object') {
      Object.entries(versioned.labels || {}).forEach(([id, label]) => {
        if (typeof label === 'string' && !['__proto__','constructor','prototype'].includes(id)) state.gameLabels[id] = label;
      });
      Object.entries(versioned.games).forEach(([name, row]) => {
        if (row && typeof row === 'object') Object.entries(row).forEach(([id, pts]) => addLeagueValue(name, id, pts));
      });
      return;
    }
    // Existing teacher totals stay intact. Import one point per old duel win once; original old records stay untouched.
    try {
      const old = JSON.parse(localStorage.getItem(STORAGE_KEY_SCORES) || '{}');
      Object.entries(old || {}).forEach(([name, pts]) => addLeagueValue(rosterName(name) || name, 'previous', pts));
      const legacy = JSON.parse(localStorage.getItem(LEGACY_LEAGUE_KEY) || '{}');
      if (hasSavedRoster) Object.entries(legacy || {}).forEach(([name, entry]) => {
        const matched = rosterName(name);
        if (matched && entry && typeof entry === 'object') addLeagueValue(matched, 'legacy', entry.wins);
      });
    } catch (_) {}
    saveScoresToStorage();
  }

  function saveScoresToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY_LEAGUE, JSON.stringify({ version: 2, games: state.gameScores, labels: state.gameLabels }));
      // Existing teacher panel and copy-to-board features read the total map.
      try { localStorage.setItem(STORAGE_KEY_SCORES, JSON.stringify(state.scores)); } catch (_) {}
      return true;
    } catch (e) {
      leagueFeedback('⚠️ Puan kalıcı kaydedilemedi. Tarayıcı depolamasını kontrol edin.');
      return false;
    }
  }

  function getStudentScore(name, game = 'all') {
    return game === 'all' ? safePoints(state.scores[name]) : safePoints(state.gameScores[name]?.[game]);
  }

  function leagueFeedback(message) {
    const hint = document.getElementById('moliLeagueAutoStatus');
    if (hint) hint.textContent = message;
    const live = document.getElementById('moliLeagueSaveStatus');
    if (live) live.textContent = message;
  }

  function refreshLeagueScores() {
    renderFloatingContestantsArea();
    renderInteractiveStudentRows();
    if (state.isOpen && state.activeModalTab === 'league') renderLeagueTab();
  }

  function awardGamePoints(gameId, label, slot = 1) {
    // No selected pupil, or an unassigned/AI slot: never invent a recipient.
    if (state.isDrawing || state.isBarRolling || window.moliLegacyDrawBusy) return false;
    const points = 1;
    const name = rosterName(state.activeContestants[slot - 1]);
    if (!name) {
      leagueFeedback('Puan kaydı için önce Kura / Lig ile yarışmacıyı seçin.');
      return false;
    }
    const id = String(gameId || '').trim().slice(0, 160);
    if (!id || id === 'all' || ['__proto__','constructor','prototype'].includes(id)) return false;
    state.gameLabels[id] = String(label || id).slice(0, 150);
    const previousValue = getStudentScore(name, id);
    const previousTotal = getStudentScore(name);
    if (!addLeagueValue(name, id, points)) return false;
    const saved = saveScoresToStorage();
    if (!saved) {
      if (previousValue) state.gameScores[name][id] = previousValue;
      else delete state.gameScores[name][id];
      state.scores[name] = previousTotal;
    }
    refreshLeagueScores();
    leagueFeedback(saved ? name + ' +' + safePoints(points) + ' • ' + state.gameLabels[id] : '⚠️ Puan kalıcı kaydedilemedi.');
    return saved;
  }

  let practiceGame = null, practiceCorrect = 0;
  function resetPractice() { practiceGame = null; practiceCorrect = 0; }
  function practiceStep(gameId, label) {
    if (!rosterName(state.activeContestants[0]) || state.isDrawing || state.isBarRolling || window.moliLegacyDrawBusy) return false;
    if (practiceGame !== gameId) { practiceGame = gameId; practiceCorrect = 0; }
    practiceCorrect++;
    if (practiceCorrect < 5) {
      leagueFeedback('Tur: ' + practiceCorrect + '/5 doğru • 5 doğru tamamlanınca +1');
      return false;
    }
    practiceCorrect = 0;
    return awardGamePoints(gameId, label, 1);
  }
  function awardWinner(gameId, label, first, second) {
    if (first >= second) awardGamePoints(gameId, label, 1);
    if (second >= first) awardGamePoints(gameId, label, 2);
  }

  function setLeagueContestants(names, updateGame = true) {
    resetPractice();
    const list = Array.isArray(names) ? names.map(rosterName) : [];
    // Preserve player slot order, never shift an unmatched player into another slot.
    state.activeContestants = list.length && list.every(Boolean) && new Set(list).size === list.length ? list : [];
    state.selectedStudent = state.activeContestants[0] || null;
    state.floatingMode = state.activeContestants.length >= 2 ? 'duel' : state.activeContestants.length ? 'single' : 'none';
    if (updateGame && typeof window.moliApplyLeagueContestants === 'function') window.moliApplyLeagueContestants(state.activeContestants.slice());
    renderFloatingContestantsArea();
  }

  function addStudentPoints(name, deltaPoints, btnEl, game = 'manual') {
    name = rosterName(name);
    if (!name || !addLeagueValue(name, game, deltaPoints)) return;
    saveScoresToStorage();
    playQuickScoreSound(deltaPoints);
    if (btnEl) {
      btnEl.classList.remove('is-pulsing');
      void btnEl.offsetWidth;
      btnEl.classList.add('is-pulsing');
    }
    refreshLeagueScores();
  }

  function resetAllLeagueScores() {
    const ok = window.confirm('Tüm oyun ve öğretmen puanlarını sıfırlayıp yeni bir lig başlatmak istediğinize emin misiniz?');
    if (!ok) return;
    state.scores = Object.create(null);
    state.gameScores = Object.create(null);
    state.gameLabels = { ...BASE_GAME_LABELS };
    state.leagueFilter = 'all';
    saveScoresToStorage();
    refreshLeagueScores();
  }

  function persistStudentsAndRefreshUI(feedbackMessage) {
    const textarea = document.getElementById('moliPickerTextarea');
    if (textarea) {
      textarea.value = state.students.join('\n');
    }

    const validSet = new Set(state.students);
    state.drawnSet.forEach((name) => {
      if (!validSet.has(name)) state.drawnSet.delete(name);
    });

    state.lastDraw = state.lastDraw.filter(name => validSet.has(name));
    if (state.activeContestants.some(name => !validSet.has(name))) setLeagueContestants([]);
    try {
      const savedRoster = JSON.stringify(state.students);
      const rosterChanged = localStorage.getItem(STORAGE_KEY_LIST) !== savedRoster;
      localStorage.setItem(STORAGE_KEY_LIST, savedRoster);
      if (rosterChanged) window.dispatchEvent(new Event('moli:class-roster-saved'));
      localStorage.setItem(STORAGE_KEY_DRAWN, JSON.stringify(Array.from(state.drawnSet)));
      localStorage.setItem(STORAGE_KEY_NO_REPEAT, '1');
      localStorage.setItem(STORAGE_KEY_LAST_DRAW, JSON.stringify(state.lastDraw));
    } catch (e) {}

    updatePickerStatusUI();
    renderInteractiveStudentRows();
    renderFloatingContestantsArea();
    if (state.isOpen && state.activeModalTab === 'league') {
      renderLeagueTab();
    }

    if (feedbackMessage) {
      showSaveFeedback(feedbackMessage);
    }
  }

  function showSaveFeedback(msg, isWarning) {
    const saveMsg = document.getElementById('moliPickerSaveFeedback');
    if (!saveMsg) return;
    saveMsg.textContent = msg;
    saveMsg.classList.toggle('is-warning', !!isWarning);
    saveMsg.classList.add('is-visible');
    clearTimeout(saveMsg._hideTimer);
    saveMsg._hideTimer = setTimeout(() => {
      saveMsg.classList.remove('is-visible');
    }, 3200);
  }

  function saveStudentsToStorage(showBadgeFeedback) {
    const textarea = document.getElementById('moliPickerTextarea');
    if (textarea) {
      const parsed = parseStudentTextarea(textarea.value);
      state.students = parsed;
    }
    state.editingIndex = -1;
    persistStudentsAndRefreshUI(
      showBadgeFeedback ? `✅ ${state.students.length} kişilik sınıf listesi kaydedildi!` : ''
    );
  }

  // =========================================================================
  // HIZLI ÖĞRENCİ EKLEME & SATIR BAZLI DÜZENLE / SİL YÖNETİMİ
  // =========================================================================
  function handleQuickAddStudent() {
    const input = document.getElementById('moliPickerQuickAddInput');
    if (!input) return;
    const cleaned = cleanStudentLine(input.value);
    if (!cleaned) {
      showSaveFeedback('⚠️ Lütfen geçerli bir öğrenci adı yazın.', true);
      input.focus();
      return;
    }

    const exists = state.students.some(
      (s) => s.toLocaleUpperCase('tr-TR') === cleaned.toLocaleUpperCase('tr-TR')
    );
    if (exists) {
      showSaveFeedback(`⚠️ "${cleaned}" zaten listede kayıtlı!`, true);
      input.select();
      return;
    }

    state.students.push(cleaned);
    input.value = '';
    state.editingIndex = -1;
    persistStudentsAndRefreshUI(`✅ "${cleaned}" sınıf listesine eklendi!`);
    input.focus();
  }

  function handleDeleteStudentAt(index) {
    if (index < 0 || index >= state.students.length) return;
    const removedName = state.students[index];
    state.students.splice(index, 1);
    state.drawnSet.delete(removedName);
    if (state.activeContestants.includes(removedName)) setLeagueContestants([]);
    if (state.selectedStudent === removedName) {
      state.selectedStudent = null;
    }
    state.editingIndex = -1;
    persistStudentsAndRefreshUI(`🗑️ "${removedName}" listeden silindi.`);
  }

  function handleSaveEditedStudentAt(index, rawNewValue) {
    if (index < 0 || index >= state.students.length) return;
    const oldName = state.students[index];
    const cleaned = cleanStudentLine(rawNewValue);
    if (!cleaned) {
      showSaveFeedback('⚠️ Öğrenci adı boş bırakılamaz.', true);
      return;
    }

    const duplicate = state.students.some(
      (s, idx) => idx !== index && s.toLocaleUpperCase('tr-TR') === cleaned.toLocaleUpperCase('tr-TR')
    );
    if (duplicate) {
      showSaveFeedback(`⚠️ "${cleaned}" ismi listede zaten var!`, true);
      return;
    }

    state.students[index] = cleaned;

    // Puan ve kura geçmişini yeni isme aktar
    if (oldName !== cleaned) {
      if (Object.prototype.hasOwnProperty.call(state.scores, oldName)) {
        Object.entries(state.gameScores[oldName] || {}).forEach(([id, pts]) => addLeagueValue(cleaned, id, pts));
        delete state.gameScores[oldName];
        delete state.scores[oldName];
        saveScoresToStorage();
      }
      if (state.drawnSet.has(oldName)) {
        state.drawnSet.delete(oldName);
        state.drawnSet.add(cleaned);
      }
      state.lastDraw = state.lastDraw.map(n => n === oldName ? cleaned : n);
      if (state.activeContestants.includes(oldName)) setLeagueContestants(state.activeContestants.map(n => n === oldName ? cleaned : n));
      if (state.selectedStudent === oldName) {
        state.selectedStudent = cleaned;
      }
    }

    state.editingIndex = -1;
    persistStudentsAndRefreshUI(`✏️ "${cleaned}" olarak güncellendi!`);
  }

  function renderInteractiveStudentRows() {
    const container = document.getElementById('moliPickerInteractiveList');
    if (!container) return;

    if (!state.students || state.students.length === 0) {
      container.innerHTML = `<div class="msp-rows-empty">Sınıf listesi boş. Yukarıdan yeni öğrenci ekleyebilir veya fotoğraf yükleyebilirsiniz.</div>`;
      return;
    }

    const rowsHtml = state.students.map((name, idx) => {
      const score = getStudentScore(name);
      const isEditing = state.editingIndex === idx;

      if (isEditing) {
        return `
          <div class="msp-student-row is-editing" data-row-index="${idx}">
            <span class="msp-student-idx">${idx + 1}.</span>
            <input type="text" class="msp-student-edit-input" id="moliStudentEditInput_${idx}" value="${escapeHtml(name)}" aria-label="Öğrenci adını düzenle">
            <div class="msp-student-row-actions">
              <button type="button" class="msp-row-btn is-save" data-action="save-edit" data-index="${idx}" title="Kaydet">✅ Kaydet</button>
              <button type="button" class="msp-row-btn is-cancel" data-action="cancel-edit" data-index="${idx}" title="İptal">✕</button>
            </div>
          </div>
        `;
      }

      return `
        <div class="msp-student-row" data-row-index="${idx}">
          <div class="msp-student-row-info">
            <span class="msp-student-idx">${idx + 1}.</span>
            <span class="msp-student-name">${escapeHtml(name)}</span>
            ${score > 0 ? `<span class="msp-student-pts">${score}p</span>` : ''}
          </div>
          <div class="msp-student-row-actions">
            <button type="button" class="msp-row-btn is-edit" data-action="start-edit" data-index="${idx}" title="${escapeHtml(name)} ismini düzenle">✏️ Düzenle</button>
            <button type="button" class="msp-row-btn is-delete" data-action="delete-student" data-index="${idx}" title="${escapeHtml(name)} listeden sil">🗑️ Sil</button>
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = rowsHtml;

    if (state.editingIndex >= 0) {
      const editInput = document.getElementById(`moliStudentEditInput_${state.editingIndex}`);
      if (editInput) {
        editInput.focus();
        editInput.select();
        editInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleSaveEditedStudentAt(state.editingIndex, editInput.value);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            state.editingIndex = -1;
            renderInteractiveStudentRows();
          }
        });
      }
    }
  }

  // =========================================================================
  // TELEFONDAN AKILLI TAHTAYA AKTARIM (SENKRONİZASYON)
  // =========================================================================
  function buildShareableClassText() {
    const lines = ['📋 DERSE Bİ\' MOLA - SINIF LİSTESİ & PUANLAR'];
    state.students.forEach((name) => {
      const sc = getStudentScore(name);
      lines.push(`${name} | ${sc}`);
    });
    return lines.join('\n');
  }

  async function handleCopyOrShareClassList() {
    // Önce textarea'da kaydedilmemiş değişiklik varsa senkronize et
    const textarea = document.getElementById('moliPickerTextarea');
    if (textarea) {
      const parsed = parseStudentTextarea(textarea.value);
      if (parsed.length > 0) {
        state.students = parsed;
      }
    }

    if (!state.students || state.students.length === 0) {
      showSyncFeedback('⚠️ Kopyalanacak öğrenci listesi boş!', true);
      return;
    }

    const shareText = buildShareableClassText();
    const syncTextarea = document.getElementById('moliPickerSyncTextarea');
    if (syncTextarea) {
      syncTextarea.value = shareText;
    }

    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareText);
        copied = true;
      }
    } catch (e) {}

    if (!copied && syncTextarea) {
      try {
        syncTextarea.focus();
        syncTextarea.select();
        copied = document.execCommand('copy');
      } catch (e) {}
    }

    showSyncFeedback(
      copied
        ? `✅ ${state.students.length} öğrenci ve puanları panoya kopyalandı! WhatsApp'tan kendinize gönderip Akıllı Tahta'da yapıştırabilirsiniz.`
        : `📋 Liste aşağıdaki kutuya hazırlandı. Kopyalayıp Akıllı Tahta'ya yapıştırabilirsiniz.`,
      false
    );
  }

  function handleImportClassListFromText() {
    const syncTextarea = document.getElementById('moliPickerSyncTextarea');
    if (!syncTextarea) return;
    const raw = String(syncTextarea.value || '').trim();
    if (!raw) {
      showSyncFeedback('⚠️ Lütfen önce telefondan kopyaladığınız listeyi veya kodu kutuya yapıştırın.', true);
      syncTextarea.focus();
      return;
    }

    const importedStudents = [];
    const importedScores = {};
    const seen = new Set();

    // JSON veya MOLI_SYNC formatı mı yoksa satır bazlı "Ad Soyad | Puan" formatı mı kontrol et
    let handledStructured = false;
    try {
      const cleanJsonCandidate = raw.replace(/^MOLI_SYNC:/i, '').trim();
      if (cleanJsonCandidate.startsWith('{') || cleanJsonCandidate.startsWith('[')) {
        const parsedObj = JSON.parse(cleanJsonCandidate);
        const listArr = Array.isArray(parsedObj) ? parsedObj : (parsedObj.students || parsedObj.s || []);
        const scoresMap = (!Array.isArray(parsedObj) && (parsedObj.scores || parsedObj.p)) || {};
        listArr.forEach((item) => {
          const cleaned = cleanStudentLine(item);
          if (!cleaned) return;
          const key = cleaned.toLocaleUpperCase('tr-TR');
          if (!seen.has(key)) {
            seen.add(key);
            importedStudents.push(cleaned);
            const pt = Number(scoresMap[item] ?? scoresMap[cleaned] ?? 0);
            if (!Number.isNaN(pt) && pt > 0) {
              importedScores[cleaned] = Math.round(pt);
            }
          }
        });
        if (importedStudents.length > 0) {
          handledStructured = true;
        }
      }
    } catch (e) {}

    if (!handledStructured) {
      const lines = raw.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        if (/DERSE\s+B[İI']?\s*MOLA/i.test(line) || /^📋/.test(line)) continue;

        let namePart = line;
        let scoreVal = null;

        if (line.includes('|')) {
          const parts = line.split('|');
          namePart = parts[0].trim();
          const pMatch = parts[1].match(/(\d+)/);
          if (pMatch) scoreVal = parseInt(pMatch[1], 10);
        } else {
          // Satır sonunda ": 25" veya "- 25p" varsa ayıkla
          const endScoreMatch = line.match(/^(.*?)\s*[:\-–]\s*(\d+)\s*(?:p|puan)?$/i);
          if (endScoreMatch && /[a-zA-ZÇĞİÖŞÜçğıöşü]/.test(endScoreMatch[1])) {
            namePart = endScoreMatch[1].trim();
            scoreVal = parseInt(endScoreMatch[2], 10);
          }
        }

        const cleaned = cleanStudentLine(namePart);
        if (!cleaned) continue;
        const key = cleaned.toLocaleUpperCase('tr-TR');
        if (!seen.has(key)) {
          seen.add(key);
          importedStudents.push(cleaned);
          if (typeof scoreVal === 'number' && !Number.isNaN(scoreVal) && scoreVal >= 0) {
            importedScores[cleaned] = scoreVal;
          }
        }
      }
    }

    if (importedStudents.length === 0) {
      showSyncFeedback('⚠️ Yapıştırılan metinde geçerli öğrenci ismi bulunamadı.', true);
      return;
    }

    state.students = importedStudents;
    Object.entries(importedScores).forEach(([name, value]) => {
      // A stale transfer cannot erase earned points or duplicate the same total.
      addLeagueValue(name, 'imported', Math.max(0, safePoints(value) - getStudentScore(name)));
    });
    state.editingIndex = -1;
    saveScoresToStorage();
    persistStudentsAndRefreshUI(`✅ ${importedStudents.length} öğrenci ve puanları Akıllı Tahta'ya yüklendi!`);
    showSyncFeedback(`🎉 ${importedStudents.length} öğrenci ve Sınıf Ligi puanları başarıyla içe aktarıldı!`, false);
  }

  function showSyncFeedback(msg, isError) {
    const el = document.getElementById('moliPickerSyncFeedback');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('is-error', !!isError);
    el.classList.add('is-visible');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.classList.remove('is-visible');
    }, 4500);
  }

  function persistDrawnState() {
    try {
      localStorage.setItem(STORAGE_KEY_DRAWN, JSON.stringify(Array.from(state.drawnSet)));
      localStorage.setItem(STORAGE_KEY_NO_REPEAT, '1');
      localStorage.setItem(STORAGE_KEY_LAST_DRAW, JSON.stringify(state.lastDraw));
    } catch (e) {}
  }

  function getRemainingStudents() {
    if (!state.noRepeat) {
      return state.students.slice();
    }
    return state.students.filter((name) => !state.drawnSet.has(name));
  }

  // Finish the current round before beginning another, even for an odd-sized duel roster.
  function planFairDraw(students, drawn, previous, count) {
    const names = [...new Set(students)];
    const history = new Set([...drawn].filter(name => names.includes(name)));
    const last = new Set(previous);
    const picked = [];
    const needed = Math.min(Math.max(0, count), names.length);
    while (picked.length < needed) {
      if (history.size === names.length) history.clear();
      let pool = names.filter(name => !history.has(name) && !picked.includes(name));
      if (!pool.length) break;
      const fresh = pool.filter(name => !last.has(name));
      if (fresh.length) pool = fresh;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      picked.push(chosen);
      history.add(chosen);
    }
    return { picked, drawn: [...history], lastDraw: picked.slice() };
  }

  function commitFairDraw(plan) {
    state.drawnSet = new Set(plan.drawn);
    state.lastDraw = plan.lastDraw;
    persistDrawnState();
    updatePickerStatusUI();
    return plan.picked;
  }

  function drawRandomContestants(count) {
    if (!state.students.length) return [];
    return commitFairDraw(planFairDraw(state.students, state.drawnSet, state.lastDraw, count));
  }

  function resetRound() {
    if (state.isDrawing || state.isBarRolling) return;
    state.drawnSet.clear();
    state.lastDraw = [];
    setLeagueContestants([]);
    state.pickerResultName = null;
    persistDrawnState();
    updatePickerStatusUI();

    const displayEl = document.getElementById('moliPickerStageName');
    const subEl = document.getElementById('moliPickerStageSub');
    const cardEl = document.getElementById('moliPickerStageCard');
    if (cardEl) cardEl.classList.remove('is-winner', 'is-rolling');
    if (displayEl) displayEl.textContent = '🎲 Kura Hazır!';
    const voiceStatus = document.getElementById('moliPickerVoiceStatus');
    if (voiceStatus) voiceStatus.textContent = '';
    const replayBtn = document.getElementById('moliPickerReadNameBtn');
    if (replayBtn) replayBtn.hidden = true;
    if (subEl) subEl.textContent = 'Tur sıfırlandı — tüm öğrenciler yeniden kuraya dahil edildi.';
  }

  function updatePickerStatusUI() {
    const total = state.students.length;
    const remaining = state.noRepeat
      ? Math.max(0, total - state.drawnSet.size)
      : total;

    const remainingFloat = document.getElementById('moliFloatingRemaining');
    if (remainingFloat) remainingFloat.textContent = `Kalan: ${remaining}/${total}`;
    const countEl = document.getElementById('moliPickerRemainingBadge');
    if (countEl) {
      countEl.innerHTML = `👥 Kalan: <strong>${remaining} / ${total}</strong>`;
    }

    const listBadge = document.getElementById('moliPickerListCountBadge');
    if (listBadge) {
      listBadge.textContent = `${total} Öğrenci`;
    }

    const chipsContainer = document.getElementById('moliPickerDrawnChips');
    if (chipsContainer) {
      if (state.drawnSet.size === 0) {
        chipsContainer.innerHTML = `<span class="msp-chips-empty">Henüz bu turda seçilen öğrenci yok.</span>`;
      } else {
        const items = Array.from(state.drawnSet).map((name) => `
          <span class="msp-drawn-chip">✓ ${escapeHtml(name)}</span>
        `);
        chipsContainer.innerHTML = items.join('');
      }
    }
  }

  // =========================================================================
  // 1) HER OYUNUN ÜSTÜNDE ÇALIŞAN YÜZEN KURA BUTONU & YARIŞMACI ÇUBUĞU
  // =========================================================================
  function toggleFloatingBar(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !state.floatingBarOpen;
    state.floatingBarOpen = next;

    const bar = document.getElementById(FLOATING_BAR_ID);
    const fab = document.getElementById(FLOATING_FAB_ID);
    if (bar) {
      bar.classList.toggle('is-open', next);
    }
    if (fab) {
      fab.classList.toggle('is-active', next);
      fab.setAttribute('aria-expanded', next ? 'true' : 'false');
    }
    if (next) {
      renderFloatingContestantsArea();
    }
  }

  function startFloatingQuickDraw(count) {
    if (state.isBarRolling || state.isDrawing || window.moliLegacyDrawBusy) return;
    if (!state.students || state.students.length === 0) {
      loadStoredState();
    }
    if (state.students.length === 0) return;
    if (count > 1 && state.students.length < count) {
      const hint = document.getElementById('moliFloatingVoiceStatus');
      if (hint) hint.textContent = 'Kura için en az ' + count + ' öğrenci gerekli.';
      return;
    }

    prepareKuraSpeech();
    stopKuraBackup();
    state.isBarRolling = true;
    const voiceStatus = document.getElementById('moliFloatingVoiceStatus');
    if (voiceStatus) voiceStatus.textContent = '';
    state.floatingMode = count === 2 ? 'duel' : 'single';
    const area = document.getElementById('moliFloatingContestantsArea');

    const totalSteps = 10;
    let step = 0;

    function rollTick() {
      if (step < totalSteps) {
        const r1 = state.students[Math.floor(Math.random() * state.students.length)];
        const r2 = state.students[Math.floor(Math.random() * state.students.length)];
        playPickerTickSound(step / totalSteps);

        if (area) {
          if (count === 1) {
            area.innerHTML = `
              <div class="mfp-contestant-pill is-rolling">
                <span class="mfp-badge-tag">🎰 Seçiliyor:</span>
                <strong class="mfp-name">${escapeHtml(r1)}</strong>
              </div>
            `;
          } else {
            area.innerHTML = `
              <div class="mfp-contestant-pill is-team1 is-rolling">
                <span class="mfp-badge-tag">🟡</span>
                <strong class="mfp-name">${escapeHtml(r1)}</strong>
              </div>
              <span class="mfp-vs-tag">VS</span>
              <div class="mfp-contestant-pill is-team2 is-rolling">
                <span class="mfp-badge-tag">🟠</span>
                <strong class="mfp-name">${escapeHtml(r2)}</strong>
              </div>
            `;
          }
        }
        step += 1;
        state.barRollTimer = setTimeout(rollTick, 65 + step * 14);
      } else {
        state.isBarRolling = false;
        const winners = drawRandomContestants(count);
        setLeagueContestants(winners);

        renderFloatingContestantsArea();
        playQuickScoreSound(10);

        speakDrawResult(winners, { feedback(message) {
          const hint = document.getElementById('moliFloatingVoiceStatus');
          if (hint && !state.isBarRolling && state.activeContestants.length === winners.length && state.activeContestants.every((n,i) => n === winners[i])) {
            hint.textContent = message;
          }
        } });
      }
    }

    rollTick();
  }

  function renderFloatingContestantsArea() {
    updatePickerStatusUI();
    const area = document.getElementById('moliFloatingContestantsArea');
    if (!area) return;
    const replay = document.getElementById('moliFloatReadNamesBtn');
    if (replay) replay.hidden = !state.activeContestants.length;

    if (!state.activeContestants || state.activeContestants.length === 0) {
      const rem = getRemainingStudents().length;
      area.innerHTML = `
        <span class="mfp-empty-hint">
          👆 Açık oyunda yarışacak öğrenciyi seçmek için <strong>🎲 1 Kişi Çek</strong> veya <strong>⚔️ 2–4 Kişi</strong> seçin (Kalan: ${rem}/${state.students.length})
        </span>
      `;
      return;
    }

    if (state.activeContestants.length === 1) {
      const name = state.activeContestants[0];
      const sc = getStudentScore(name);
      area.innerHTML = `
        <div class="mfp-contestant-pill is-single">
          <span class="mfp-badge-tag">⭐ 1. Oyuncu:</span>
          <strong class="mfp-name">${escapeHtml(name)}</strong>
          <span class="mfp-score-chip" title="Toplam Sınıf Ligi Puanı">${sc}p</span>
          <button class="mfp-pts-btn is-plus5" type="button" data-add-pts="1" data-student="${escapeHtml(name)}" title="+1 Puan Ver">+1</button>

        </div>
      `;
    } else {
      area.innerHTML = state.activeContestants.map((name, i) => `
        <div class="mfp-contestant-pill ${i % 2 ? 'is-team2' : 'is-team1'}">
          <span class="mfp-badge-tag">${i + 1}. Oyuncu</span>
          <strong class="mfp-name">${escapeHtml(name)}</strong>
          <span class="mfp-score-chip">${getStudentScore(name)}p</span>
          <button class="mfp-pts-btn is-plus5" type="button" data-add-pts="1" data-student="${escapeHtml(name)}">+1</button>

        </div>
      `).join('');
    }

    area.querySelectorAll('[data-add-pts]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const student = btn.getAttribute('data-student');
        const pts = parseInt(btn.getAttribute('data-add-pts'), 10) || 1;
        addStudentPoints(student, pts, btn);
      });
    });
  }

  function buildFloatingWidgets() {
    injectStyles();
    loadStoredState();

    if (!document.getElementById(FLOATING_FAB_ID)) {
      const fab = document.createElement('button');
      fab.id = FLOATING_FAB_ID;
      fab.type = 'button';
      fab.setAttribute('aria-label', 'Yüzen Öğrenci Kura ve Sınıf Ligi Çubuğunu Aç/Kapat');
      fab.setAttribute('aria-expanded', 'false');
      fab.title = 'Açık oyunu kapatmadan Öğrenci Kura ve Sınıf Ligi çubuğunu aç/kapat';
      fab.innerHTML = `
        <span class="mfp-fab-icon" aria-hidden="true">🎲</span>
        <span class="mfp-fab-text">Kura / Lig</span>
      `;
      fab.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFloatingBar();
      });
      document.body.appendChild(fab);
    }

    if (!document.getElementById(FLOATING_BAR_ID)) {
      const bar = document.createElement('div');
      bar.id = FLOATING_BAR_ID;
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Yüzen Yarışmacı ve Hızlı Puan Çubuğu');
      bar.innerHTML = `
        <div class="mfp-bar-inner">
          <div class="mfp-draw-actions">
            <button class="mfp-action-btn is-draw1" id="moliFloatDraw1Btn" type="button" title="Kayıtlı listeden 1 öğrenci seç">
              <span aria-hidden="true">🎲</span>
              <span>1 Kişi Çek</span>
            </button>
            <button class="mfp-action-btn is-draw2" id="moliFloatDraw2Btn" type="button" title="Düello için aynı anda 2 öğrenci seç">
              <span aria-hidden="true">⚔️</span>
              <span>2 Kişi (Düello)</span>
            </button>
            <select id="moliFloatGroupDraw" aria-label="3 veya 4 yarışmacı çek" style="max-width:100%;padding:7px;border-radius:10px;">
              <option value="">3–4 Kişi</option><option value="3">3 Kişi Çek</option><option value="4">4 Kişi Çek</option>
            </select>
          </div>

          <div class="mfp-contestants-area" id="moliFloatingContestantsArea" aria-live="polite"></div>
        <span class="mfp-empty-hint" id="moliFloatingRemaining"></span>
        <div class="mfp-empty-hint" id="moliFloatingVoiceStatus" role="status"></div>
        <div class="mfp-empty-hint" id="moliLeagueAutoStatus" role="status"></div>

          <div class="mfp-right-actions">
            <button class="mfp-action-btn is-league" id="moliFloatReadNamesBtn" type="button" hidden title="Seçilen isimleri sesli oku">🔊 İsmi Oku</button>
            <button class="mfp-action-btn is-league" id="moliFloatOpenLeagueBtn" type="button" title="Tam Ekran Sınıf Ligi ve Liste Yönetimi">
              <span aria-hidden="true">🏆</span>
              <span>Lig</span>
            </button>
            <button class="mfp-action-btn is-league" id="moliFloatClearPlayers" type="button" title="Puan kaydını durdur">Seçimi Bitir</button>
            <button class="mfp-close-bar-btn" id="moliFloatCloseBarBtn" type="button" aria-label="Yüzen Çubuğu Gizle" title="Çubuğu Gizle">✕</button>
          </div>
        </div>
      `;
      document.body.appendChild(bar);

      document.getElementById('moliFloatDraw1Btn').addEventListener('click', (e) => {
        e.stopPropagation();
        startFloatingQuickDraw(1);
      });
      document.getElementById('moliFloatDraw2Btn').addEventListener('click', (e) => {
        e.stopPropagation();
        startFloatingQuickDraw(2);
      });
      document.getElementById('moliFloatGroupDraw').addEventListener('change', (e) => {
        const count = Number(e.target.value);
        e.target.value = '';
        if (count >= 3 && count <= 4) startFloatingQuickDraw(count);
      });
      document.getElementById('moliFloatClearPlayers').addEventListener('click', () => {
        if (state.isDrawing || state.isBarRolling) return;
        setLeagueContestants([]);
        leagueFeedback('Yarışmacı seçimi bitti. Yeni kura çekene kadar puan kaydedilmez.');
      });
      document.getElementById('moliFloatReadNamesBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        prepareKuraSpeech();
        const names = state.activeContestants;
        speakDrawResult(names, { replay: true, feedback(message) {
          const hint = document.getElementById('moliFloatingVoiceStatus');
          if (hint && state.activeContestants === names) hint.textContent = message;
        } });
      });
      document.getElementById('moliFloatOpenLeagueBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        openStudentPicker('league');
      });
      document.getElementById('moliFloatCloseBarBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFloatingBar(false);
      });

      renderFloatingContestantsArea();
    }
  }

  // =========================================================================
  // 2) TAM EKRAN KURA ÇEKİMİ (2.5 Saniye Heyecanlı Dönüş)
  // =========================================================================
  function startStudentDraw() {
    if (state.isDrawing || state.isBarRolling || window.moliLegacyDrawBusy) return;

    const textarea = document.getElementById('moliPickerTextarea');
    if (textarea) {
      const currentList = parseStudentTextarea(textarea.value);
      if (currentList.length > 0) {
        state.students = currentList;
        persistStudentsAndRefreshUI();
      }
    }

    if (state.students.length === 0) {
      const displayEl = document.getElementById('moliPickerStageName');
      const subEl = document.getElementById('moliPickerStageSub');
      if (displayEl) displayEl.textContent = '📋 Liste Boş!';
      if (subEl) subEl.textContent = 'Lütfen sol taraftan sınıf listesi fotoğrafı yükleyin veya isimleri yazın.';
      return;
    }

    const plan = planFairDraw(state.students, state.drawnSet, state.lastDraw, 1);
    const pool = getRemainingStudents().length ? getRemainingStudents() : state.students.slice();

    prepareKuraSpeech();
    stopKuraBackup();
    state.isDrawing = true;
    state.pickerResultName = null;
    const drawBtn = document.getElementById('moliPickerDrawBtn');
    const displayEl = document.getElementById('moliPickerStageName');
    const subEl = document.getElementById('moliPickerStageSub');
    const cardEl = document.getElementById('moliPickerStageCard');
    const quickScoreRow = document.getElementById('moliPickerStageQuickScore');

    const replayBtn = document.getElementById('moliPickerReadNameBtn');
    const voiceStatus = document.getElementById('moliPickerVoiceStatus');
    if (replayBtn) replayBtn.hidden = true;
    if (voiceStatus) voiceStatus.textContent = '';
    if (quickScoreRow) quickScoreRow.style.display = 'none';
    if (drawBtn) {
      drawBtn.disabled = true;
      drawBtn.innerHTML = `<span aria-hidden="true">🎰</span> <span>KURA ÇEKİLİYOR...</span>`;
    }
    if (cardEl) {
      cardEl.classList.remove('is-winner');
      cardEl.classList.add('is-rolling');
    }
    if (subEl) {
      subEl.textContent = '✨ İsimler dönüyor... Şanslı öğrenci kim olacak?';
    }

    const winnerName = plan.picked[0];

    const delays = [
      55, 55, 60, 60, 65, 70, 75, 80, 90, 100,
      115, 130, 145, 165, 190, 220, 255, 295, 340
    ];
    let step = 0;
    let lastShown = '';

    function runRollStep() {
      if (!state.isOpen) {
        state.isDrawing = false;
        return;
      }

      if (step < delays.length) {
        const ratio = step / delays.length;
        let candidate = pool[Math.floor(Math.random() * pool.length)];
        if (pool.length > 1 && candidate === lastShown) {
          candidate = pool[(pool.indexOf(candidate) + 1) % pool.length];
        }
        lastShown = candidate;

        if (displayEl) {
          displayEl.textContent = candidate;
        }
        playPickerTickSound(ratio);

        const waitMs = delays[step];
        step += 1;
        state.drawTimer = setTimeout(runRollStep, waitMs);
      } else {
        state.isDrawing = false;
        state.selectedStudent = winnerName;
        state.pickerResultName = winnerName;
        setLeagueContestants([winnerName]);
        commitFairDraw(plan);

        if (cardEl) {
          cardEl.classList.remove('is-rolling');
          cardEl.classList.add('is-winner');
        }
        if (displayEl) {
          displayEl.textContent = `🎉 ${winnerName}`;
        }
        if (subEl) {
          subEl.textContent = `👏 Tebrikler! Söz hakkı şanslı öğrencimizde! (Mevcut Puanı: ${getStudentScore(winnerName)}p)`;
        }
        if (quickScoreRow) {
          quickScoreRow.style.display = 'flex';
        }
        if (drawBtn) {
          drawBtn.disabled = false;
          drawBtn.innerHTML = `<span aria-hidden="true">🎲</span> <span>KURA ÇEK</span>`;
        }

        updatePickerStatusUI();
        renderFloatingContestantsArea();
        playWinnerApplauseAndFanfare();
        launchPickerConfetti();
        if (replayBtn) replayBtn.hidden = false;
        playPickerResult();
      }
    }

    runRollStep();
  }

  // =========================================================================
  // 3) 🏆 SINIF LİGİ PUAN TABLOSU (BİREYSEL KÜRSÜ & 3 TAKIM LİGİ)
  // =========================================================================
  function renderLeagueTab() {
    const container = document.getElementById('moliPickerLeagueContainer');
    if (!container) return;

    const gameIds = [...new Set(state.students.flatMap(name => Object.keys(state.gameScores[name] || {})))];
    if (state.leagueFilter !== 'all' && !gameIds.includes(state.leagueFilter)) state.leagueFilter = 'all';
    const ranked = state.students.map((name, idx) => ({
      name,
      score: getStudentScore(name, state.leagueFilter),
      team: TEAMS_META[idx % TEAMS_META.length]
    })).sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.name.localeCompare(b.name, 'tr');
    });

    const isTeamView = state.leagueViewMode === 'teams';
    const filterOptions = ['all', ...gameIds.sort((a,b) => (state.gameLabels[a] || a).localeCompare(state.gameLabels[b] || b, 'tr'))]
      .map(id => '<option value="' + escapeHtml(id) + '"' + (id === state.leagueFilter ? ' selected' : '') + '>' + escapeHtml(id === 'all' ? 'Tüm oyunlar • Genel toplam' : state.gameLabels[id] || id) + '</option>').join('');


    let bodyHtml = '';
    if (!isTeamView) {
      const first = ranked[0] || null;
      const second = ranked[1] || null;
      const third = ranked[2] || null;
      const rest = ranked.slice(3);

      const podiumCard = (item, rankNum, medalEmoji, medalClass) => {
        if (!item) return `<div class="msp-podium-col ${medalClass} is-empty"></div>`;
        return `
          <div class="msp-podium-col ${medalClass}">
            <div class="msp-podium-medal">${medalEmoji}</div>
            <div class="msp-podium-rank">${rankNum}. Sıra</div>
            <div class="msp-podium-name">${escapeHtml(item.name)}</div>
            <div class="msp-podium-team" style="background:${item.team.bg};color:${item.team.text};border-color:${item.team.border};">
              ${item.team.badge}
            </div>
            <div class="msp-podium-score">${item.score} <span>Puan</span></div>
            <div class="msp-podium-quick-pts">
              <button class="msp-mini-pts-btn" type="button" data-league-pts="1" data-student="${escapeHtml(item.name)}">+1</button>

            </div>
          </div>
        `;
      };

      const restRowsHtml = rest.map((item, idx) => `
        <div class="msp-league-row">
          <div class="msp-row-left">
            <span class="msp-row-rank">#${idx + 4}</span>
            <span class="msp-row-name">${escapeHtml(item.name)}</span>
            <span class="msp-row-team-tag" style="background:${item.team.bg};color:${item.team.text};border-color:${item.team.border};">
              ${item.team.badge}
            </span>
          </div>
          <div class="msp-row-right">
            <strong class="msp-row-score">${item.score} Puan</strong>
            <button class="msp-mini-pts-btn" type="button" data-league-pts="1" data-student="${escapeHtml(item.name)}">+1</button>

          </div>
        </div>
      `).join('');

      bodyHtml = `
        <!-- 1. - 2. - 3. Madalya Kürsüsü -->
        <div class="msp-podium-grid">
          ${podiumCard(second, 2, '🥈', 'is-silver')}
          ${podiumCard(first, 1, '🥇', 'is-gold')}
          ${podiumCard(third, 3, '🥉', 'is-bronze')}
        </div>

        <!-- Diğer Öğrenciler Sıralaması -->
        <div class="msp-league-list">
          ${restRowsHtml || '<div class="msp-chips-empty">Tüm öğrenciler kürsüde yer alıyor.</div>'}
        </div>
      `;
    } else {
      // 🚩 Takım Ligi Görünümü (Pedagojik Mod: Mavi, Turuncu, Yeşil Takımlar)
      const teamsData = TEAMS_META.map((tm, tIdx) => {
        const members = state.students
          .filter((_, sIdx) => sIdx % TEAMS_META.length === tIdx)
          .map((name) => ({ name, score: getStudentScore(name, state.leagueFilter) }))
          .sort((a, b) => b.score - a.score);
        const totalScore = members.reduce((sum, m) => sum + m.score, 0);
        return {
          ...tm,
          members,
          totalScore
        };
      }).sort((a, b) => b.totalScore - a.totalScore);

      const teamCardsHtml = teamsData.map((tm, rankIdx) => {
        const medal = rankIdx === 0 ? '🥇' : (rankIdx === 1 ? '🥈' : '🥉');
        const membersHtml = tm.members.map((m) => `
          <div class="msp-team-member-row">
            <span class="msp-tm-name">${escapeHtml(m.name)}</span>
            <div class="msp-tm-actions">
              <strong class="msp-tm-score">${m.score}p</strong>
              <button class="msp-mini-pts-btn" type="button" data-league-pts="1" data-student="${escapeHtml(m.name)}">+1</button>

            </div>
          </div>
        `).join('');

        return `
          <div class="msp-team-card" style="border-color:${tm.border};">
            <div class="msp-team-card-head" style="background:${tm.bg};color:${tm.text};">
              <div class="msp-team-title-row">
                <span class="msp-team-medal">${medal}</span>
                <h4 class="msp-team-name">${escapeHtml(tm.name)}</h4>
              </div>
              <div class="msp-team-total">${tm.totalScore} <span>Toplam Puan</span></div>
            </div>
            <div class="msp-team-members-list">
              ${membersHtml || '<div class="msp-chips-empty">Üye yok</div>'}
            </div>
          </div>
        `;
      }).join('');

      bodyHtml = `
        <div class="msp-teams-grid">
          ${teamCardsHtml}
        </div>
      `;
    }

    container.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;padding:.6rem 0;">
        <label for="moliLeagueGameFilter" style="font-weight:800;color:white;">🏆 Oyun sıralaması</label>
        <select id="moliLeagueGameFilter" style="max-width:100%;padding:.6rem;border-radius:12px;font:inherit;color:#172554;background:white;">${filterOptions}</select>
      </div>
      <p style="font-size:.9rem;color:#cbd5e1;margin:0 0 .5rem;">Bir oyun tamamlanınca +1; düelloda kazanana +1, beraberlikte ikisine +1. Her soruya değil! Bitmeyen alıştırmada 5 doğru bir turdur. Önce kuradan yarışmacıyı seçin. Puanlar bu tarayıcıda saklanır.</p>
      <p id="moliLeagueSaveStatus" role="status" style="font-size:.9rem;color:#fde68a;margin:0;"></p>
      <div class="msp-league-toolbar">
        <div class="msp-league-mode-switch" role="tablist" aria-label="Sınıf Ligi Görünüm Modu">
          <button class="msp-mode-btn ${!isTeamView ? 'is-active' : ''}" type="button" id="moliLeagueModeIndBtn">
            👤 Bireysel Kürsü
          </button>
          <button class="msp-mode-btn ${isTeamView ? 'is-active' : ''}" type="button" id="moliLeagueModeTeamBtn">
            🚩 Takım Ligi (3 Takım)
          </button>
        </div>

        <button class="msp-reset-scores-btn" type="button" id="moliLeagueResetScoresBtn">
          🔄 Puanları Sıfırla
        </button>
      </div>

      ${bodyHtml}
    `;

    const filter = document.getElementById('moliLeagueGameFilter');
    if (filter) filter.addEventListener('change', () => { state.leagueFilter = filter.value; renderLeagueTab(); });
    const indBtn = document.getElementById('moliLeagueModeIndBtn');
    const teamBtn = document.getElementById('moliLeagueModeTeamBtn');
    const resetScoresBtn = document.getElementById('moliLeagueResetScoresBtn');

    if (indBtn) {
      indBtn.addEventListener('click', () => {
        state.leagueViewMode = 'individual';
        renderLeagueTab();
      });
    }
    if (teamBtn) {
      teamBtn.addEventListener('click', () => {
        state.leagueViewMode = 'teams';
        renderLeagueTab();
      });
    }
    if (resetScoresBtn) {
      resetScoresBtn.addEventListener('click', resetAllLeagueScores);
    }

    container.querySelectorAll('[data-league-pts]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const student = btn.getAttribute('data-student');
        const pts = parseInt(btn.getAttribute('data-league-pts'), 10) || 1;
        addStudentPoints(student, pts, btn, state.leagueFilter === 'all' ? 'manual' : state.leagueFilter);
      });
    });
  }

  function switchModalTab(tabId) {
    state.activeModalTab = tabId === 'league' ? 'league' : 'picker';
    const pickerView = document.getElementById('moliPickerTabViewPicker');
    const leagueView = document.getElementById('moliPickerTabViewLeague');

    if (pickerView) pickerView.style.display = state.activeModalTab === 'picker' ? 'grid' : 'none';
    if (leagueView) leagueView.style.display = state.activeModalTab === 'league' ? 'flex' : 'none';

    document.querySelectorAll(`#${MODAL_ID} .msp-nav-tab`).forEach((btn) => {
      const active = btn.getAttribute('data-modal-tab') === state.activeModalTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (state.activeModalTab === 'league') {
      renderLeagueTab();
    }
  }

  // =========================================================================
  // 4) TÜRKÇE KARAKTER OCR İYİLEŞTİRMESİ (GİZLİ CANVAS BÜYÜTME + BİNARİZATİON)
  // =========================================================================
  function ensureTesseractLoaded() {
    if (window.Tesseract && typeof window.Tesseract.recognize === 'function') {
      return Promise.resolve(window.Tesseract);
    }
    if (state.tesseractPromise) {
      return state.tesseractPromise;
    }

    state.tesseractPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = TESSERACT_CDN_URL;
      script.async = true;
      script.onload = () => {
        if (window.Tesseract) {
          resolve(window.Tesseract);
        } else {
          state.tesseractPromise = null;
          reject(new Error('Tesseract.js yüklenemedi.'));
        }
      };
      script.onerror = () => {
        state.tesseractPromise = null;
        reject(new Error('Tesseract CDN bağlantısı kurulamadı.'));
      };
      document.head.appendChild(script);
    });

    return state.tesseractPromise;
  }

  // Oranı koru ve sert eşikleme ile Türkçe harf noktalarını silme.
  function preprocessImageForTurkishOcr(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const longest = Math.max(img.naturalWidth, img.naturalHeight);
          const scale = Math.min(2.25, 3100 / longest);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas);
        } catch (err) {
          reject(err);
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Görsel açılamadı.'));
      };
      img.src = url;
    });
  }

  // OCR sözcük koordinatlarından tablo hücrelerini aynı öğrenci satırında birleştir.
  function extractRosterFromTsv(tsv) {
    const words = String(tsv || '').split(/\r?\n/).slice(1).map((row) => {
      const c = row.split('\t');
      if (c[0] !== '5' || c.length < 12 || !c[11].trim()) return null;
      return { x: Number(c[6]), y: Number(c[7]) + Number(c[9]) / 2,
        w: Number(c[8]), h: Number(c[9]), confidence: Number(c[10]), text: c[11].trim() };
    }).filter((word) => word && word.h > 0 && Number.isFinite(word.y) && word.confidence >= 0);
    words.sort((a, b) => a.y - b.y || a.x - b.x);
    const rows = [];
    for (const word of words) {
      const last = rows[rows.length - 1];
      if (last && Math.abs(word.y - last.y) <= Math.max(4, Math.min(word.h, last.h) * 0.55)) {
        last.words.push(word);
        last.y += (word.y - last.y) / last.words.length;
        last.h = Math.max(last.h, word.h);
      } else rows.push({ y: word.y, h: word.h, words: [word] });
    }

    const fold = (value) => value.toLocaleLowerCase('tr-TR').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').toUpperCase();
    let xStart = -Infinity;
    let xEnd = Infinity;
    let headerY = -Infinity;
    for (const row of rows) {
      const ordered = row.words.slice().sort((a, b) => a.x - b.x);
      const labels = ordered.map((w) => fold(w.text).replace(/[^A-Z]/g, ''));
      const first = labels.findIndex((label, i) =>
        (label === 'AD' || label === 'ADI') &&
        labels.slice(i + 1).some((next) => next === 'SOYAD' || next === 'SOYADI'));
      if (first < 0) continue;
      xStart = ordered[first].x - row.h * 1.5;
      const lastLabel = labels.findIndex((label, i) => i > first &&
        /^(?:CINSIYET|CINSIYETI|SUBE|SINIF|IMZA|VELI|ACIKLAMA)$/.test(label));
      if (lastLabel > 0) xEnd = ordered[lastLabel].x - row.h * 0.55;
      headerY = row.y;
      break;
    }
    const names = [];
    const seen = new Set();
    let rejected = 0;
    let confidenceTotal = 0;
    const letters = /^[a-zA-ZÇĞİÖŞÜçğıöşü]{2,}$/;
    const heading = /\b(?:OGRENCI|SOYADI|SOYAD|SINIF|LISTESI|ILKOKULU|ORTAOKULU|MUDURLUGU|TARIH|SAYFA|TOPLAM|CINSIYET|NUMARA|E-OKUL|ACIKLAMA|VELI|IMZA|DONEMI)\b/;
    for (const row of rows) {
      const ordered = row.words.sort((a, b) => a.x - b.x);
      const raw = ordered.map((word) => word.text).join(' ');
      if (row.y <= headerY || heading.test(fold(raw))) continue;
      const tokens = ordered.filter((word) => word.x + word.w / 2 >= xStart && word.x + word.w / 2 < xEnd);
      while (tokens.length && /^[\d\s#().,:–—\-|]+$/.test(tokens[0].text)) tokens.shift();
      while (tokens.length && /^(?:[\d\s#().,:–—\-|]+|[KE]|Kız|Erkek)$/.test(tokens[tokens.length - 1].text)) tokens.pop();
      if (!tokens.length) continue;
      const normalized = tokens.map((word) => word.text.normalize('NFC').replace(/^[|.,:]+|[|.,:]+$/g, ''));
      const avg = tokens.reduce((sum, word) => sum + word.confidence, 0) / tokens.length;
      if (tokens.length < 2 || tokens.length > 5 || avg < 59 ||
          tokens.some((word) => word.confidence < 35) ||
          normalized.some((word) => !letters.test(word) || /^(.)\1+$/i.test(word)) ||
          new Set(normalized.map((word) => word.toLocaleLowerCase('tr-TR'))).size < 2) {
        rejected++;
        continue;
      }
      const name = cleanStudentLine(normalized.join(' '));
      const key = name.toLocaleLowerCase('tr-TR');
      if (name && !seen.has(key)) {
        names.push(name);
        seen.add(key);
        confidenceTotal += avg;
      }
    }
    return { names, rejected, confidence: names.length ? confidenceTotal / names.length : 0 };
  }

  function setOcrProgressUI(visible, statusText, percent) {
    const wrap = document.getElementById('moliPickerOcrProgressWrap');
    const label = document.getElementById('moliPickerOcrStatusText');
    const bar = document.getElementById('moliPickerOcrProgressBar');
    if (!wrap) return;

    wrap.style.display = visible ? 'flex' : 'none';
    if (label && statusText) label.textContent = statusText;
    if (bar && typeof percent === 'number') {
      const clamped = Math.max(5, Math.min(100, Math.round(percent)));
      bar.style.width = `${clamped}%`;
    }
  }

  async function handlePhotoFileSelected(file) {
    if (!file || state.ocrLoading) return;
    state.ocrLoading = true;
    let worker;
    const preview = document.getElementById('moliOcrPreview');
    const draft = document.getElementById('moliOcrDraft');
    const summary = document.getElementById('moliOcrSummary');
    preview.hidden = true;
    draft.value = '';
    setOcrProgressUI(true, '🔍 Fotoğraf hazırlanıyor…', 10);

    try {
      const [Tesseract, image] = await Promise.all([
        ensureTesseractLoaded(), preprocessImageForTurkishOcr(file)
      ]);
      worker = await Tesseract.createWorker('tur', 1, {
        logger: (progress) => {
          if (progress.status === 'recognizing text') {
            setOcrProgressUI(true, '🔍 Türkçe isimler okunuyor…', 25 + progress.progress * 67);
          }
        }
      });
      const scan = async (mode) => {
        await worker.setParameters({ tessedit_pageseg_mode: mode, user_defined_dpi: '220' });
        const result = await worker.recognize(image, {}, { text: false, tsv: true });
        return extractRosterFromTsv(result.data.tsv);
      };
      let result = await scan('3');
      if (result.names.length < 5 || result.rejected >= 3 || result.confidence < 79) {
        const block = await scan('6');
        if (block.names.length > result.names.length ||
            (block.names.length === result.names.length && block.confidence > result.confidence)) {
          result = block;
        }
      }
      if (!result.names.length) {
        setOcrProgressUI(true, 'İsimler güvenle okunamadı. Yalnızca ad-soyad sütununu kırpıp tekrar dene. Mevcut liste değişmedi.', 100);
        return;
      }
      draft.value = result.names.join('\n');
      summary.textContent = result.names.length + ' isim okundu.' +
        (result.rejected ? ' ' + result.rejected + ' belirsiz satır atlandı.' : '') +
        ' Fotoğrafla karşılaştır, eksikleri düzelt ve sonra kaydet.';
      preview.hidden = false;
      setOcrProgressUI(false);
    } catch (err) {
      setOcrProgressUI(true, 'Fotoğraf okunamadı. Daha net bir JPG/PNG ile tekrar deneyin. Mevcut liste değişmedi.', 100);
    } finally {
      state.ocrLoading = false;
      if (worker) await worker.terminate().catch(() => {});
    }
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      /* =====================================================================
         1) HER OYUNUN ÜSTÜNDE ÇALIŞAN YÜZEN KURA BUTONU & YARIŞMACI ÇUBUĞU
         ===================================================================== */
      #${FLOATING_FAB_ID} {
        position: fixed;
        right: 16px;
        bottom: 148px;
        z-index: 100001;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 10px 16px;
        border-radius: 999px;
        border: 2.5px solid #FDE047;
        border-bottom: 5px solid #B45309;
        background: linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%);
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.94rem;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 10px 26px rgba(109, 40, 217, 0.45);
        user-select: none;
        touch-action: manipulation;
        transition: transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
      }
      @media (max-width: 768px) {
        #${FLOATING_FAB_ID} {
          right: 12px;
          bottom: 138px;
          padding: 8px 13px;
          font-size: 0.84rem;
        }
      }
      #${FLOATING_FAB_ID}:hover {
        transform: translateY(-2px) scale(1.03);
        box-shadow: 0 14px 30px rgba(109, 40, 217, 0.65);
      }
      #${FLOATING_FAB_ID}.is-active {
        background: linear-gradient(135deg, #F59E0B 0%, #EA580C 100%);
        border-color: #FFFFFF;
        border-bottom-color: #9A3412;
      }

      #${FLOATING_BAR_ID} {
        position: fixed;
        top: 8px;
        left: 50%;
        transform: translate(-50%, -140%);
        z-index: 100000;
        width: min(96vw, 1220px);
        background: rgba(15, 23, 42, 0.93);
        border: 2.5px solid rgba(253, 224, 71, 0.65);
        border-radius: 20px;
        padding: 8px 14px;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.55);
        backdrop-filter: blur(12px);
        font-family: 'Nunito', 'Fredoka', sans-serif;
        color: #F8FAFC;
        opacity: 0;
        pointer-events: none;
        transition: transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.18s ease;
      }
      #${FLOATING_BAR_ID}.is-open {
        transform: translate(-50%, 0);
        opacity: 1;
        pointer-events: auto;
      }
      #${FLOATING_BAR_ID} .mfp-bar-inner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
      #${FLOATING_BAR_ID} .mfp-draw-actions,
      #${FLOATING_BAR_ID} .mfp-right-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        flex-shrink: 0;
      }
      #${FLOATING_BAR_ID} .mfp-action-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 13px;
        border-radius: 12px;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.88rem;
        font-weight: 700;
        cursor: pointer;
        border: 2px solid transparent;
        touch-action: manipulation;
        transition: transform 0.12s ease;
      }
      #${FLOATING_BAR_ID} .mfp-action-btn:hover {
        transform: translateY(-1px);
      }
      #${FLOATING_BAR_ID} .mfp-action-btn.is-draw1 {
        background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%);
        border-color: #FDE047;
        color: #FFFFFF;
      }
      #${FLOATING_BAR_ID} .mfp-action-btn.is-draw2 {
        background: linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%);
        border-color: #BAE6FD;
        color: #FFFFFF;
      }
      #${FLOATING_BAR_ID} .mfp-action-btn.is-league {
        background: linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%);
        border-color: #DDD6FE;
        color: #FFFFFF;
      }
      #${FLOATING_BAR_ID} .mfp-close-bar-btn {
        width: 32px;
        height: 32px;
        border-radius: 10px;
        border: 1.5px solid rgba(255, 255, 255, 0.25);
        background: rgba(255, 255, 255, 0.12);
        color: #F8FAFC;
        font-weight: 800;
        cursor: pointer;
      }

      #${FLOATING_BAR_ID} .mfp-contestants-area {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        flex-wrap: wrap;
        min-width: 240px;
      }
      #${FLOATING_BAR_ID} .mfp-empty-hint {
        font-size: 0.84rem;
        font-weight: 700;
        color: #CBD5E1;
        text-align: center;
      }
      #${FLOATING_BAR_ID} .mfp-contestant-pill {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 5px 12px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.96);
        color: #0F172A;
        border: 2px solid #FACC15;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
      }
      #${FLOATING_BAR_ID} .mfp-contestant-pill.is-team1 {
        background: #FEF9C3;
        border-color: #FACC15;
      }
      #${FLOATING_BAR_ID} .mfp-contestant-pill.is-team2 {
        background: #FFEDD5;
        border-color: #FB923C;
      }
      #${FLOATING_BAR_ID} .mfp-badge-tag {
        font-size: 0.8rem;
        font-weight: 800;
        color: #475569;
      }
      #${FLOATING_BAR_ID} .mfp-name {
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.98rem;
        font-weight: 700;
        color: #0F172A;
      }
      #${FLOATING_BAR_ID} .mfp-score-chip {
        padding: 2px 8px;
        border-radius: 999px;
        background: #EDE9FE;
        color: #6D28D9;
        font-size: 0.78rem;
        font-weight: 800;
      }
      #${FLOATING_BAR_ID} .mfp-vs-tag {
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.88rem;
        font-weight: 800;
        color: #FDE047;
      }
      #${FLOATING_BAR_ID} .mfp-pts-btn,
      .msp-mini-pts-btn {
        padding: 4px 9px;
        border-radius: 8px;
        border: 1.5px solid #16A34A;
        border-bottom: 3px solid #15803D;
        background: linear-gradient(180deg, #22C55E 0%, #16A34A 100%);
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.8rem;
        font-weight: 700;
        cursor: pointer;
        touch-action: manipulation;
        transition: transform 0.12s ease;
      }
      #${FLOATING_BAR_ID} .mfp-pts-btn.is-plus10,
      .msp-mini-pts-btn.is-ten {
        background: linear-gradient(180deg, #F59E0B 0%, #D97706 100%);
        border-color: #FDE047;
        border-bottom-color: #B45309;
      }
      #${FLOATING_BAR_ID} .mfp-pts-btn.is-pulsing,
      .msp-mini-pts-btn.is-pulsing {
        animation: mfpPulseScore 0.35s ease;
      }
      @keyframes mfpPulseScore {
        0% { transform: scale(1); }
        45% { transform: scale(1.26); }
        100% { transform: scale(1); }
      }

      /* =====================================================================
         2) TAM EKRAN KURA & SINIF LİGİ PENCERESİ (#moli-picker-modal)
         ===================================================================== */
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 99999;
        display: none;
        flex-direction: column;
        background: linear-gradient(135deg, #0F172A 0%, #1E1B4B 50%, #064E3B 100%);
        color: #0F172A;
        font-family: 'Nunito', 'Fredoka', sans-serif;
        overflow-y: auto;
        overflow-x: hidden;
        box-sizing: border-box;
        user-select: none;
        -webkit-user-select: none;
      }
      #${MODAL_ID}.is-open {
        display: flex;
      }
      #${MODAL_ID} * {
        box-sizing: border-box;
      }

      /* Üst Başlık ve 2 Sekme Barı */
      #${MODAL_ID} .msp-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 14px;
        padding: 10px 24px;
        background: rgba(255, 255, 255, 0.97);
        border-bottom: 4px solid #CBD5E1;
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.28);
        flex-shrink: 0;
      }
      #${MODAL_ID} .msp-brand {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      #${MODAL_ID} .msp-brand-icon {
        width: 44px;
        height: 44px;
        border-radius: 14px;
        background: linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.5rem;
        box-shadow: 0 6px 16px rgba(109, 40, 217, 0.35);
      }
      #${MODAL_ID} .msp-brand-title {
        margin: 0;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: clamp(1.1rem, 1.9vw, 1.45rem);
        font-weight: 700;
        color: #1E1B4B;
      }
      #${MODAL_ID} .msp-brand-sub {
        margin: 0;
        font-size: 0.8rem;
        font-weight: 800;
        color: #64748B;
      }

      #${MODAL_ID} .msp-nav-tabs {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      #${MODAL_ID} .msp-nav-tab {
        padding: 9px 18px;
        border-radius: 14px;
        border: 2px solid #CBD5E1;
        border-bottom: 4px solid #94A3B8;
        background: #F8FAFC;
        color: #334155;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.98rem;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.14s ease;
      }
      #${MODAL_ID} .msp-nav-tab.is-active {
        background: linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%);
        border-color: #C4B5FD;
        border-bottom-color: #4C1D95;
        color: #FFFFFF;
        box-shadow: 0 6px 16px rgba(109, 40, 217, 0.35);
      }

      #${MODAL_ID} .msp-close-btn {
        background: #FEF2F2;
        border: 2px solid #FCA5A5;
        border-bottom: 4px solid #EF4444;
        color: #B91C1C;
        border-radius: 14px;
        padding: 9px 18px;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.98rem;
        font-weight: 700;
        cursor: pointer;
      }

      /* SEKME 1: 📋 Liste & Kura */
      #${MODAL_ID} .msp-main-grid {
        flex: 1;
        display: grid;
        grid-template-columns: minmax(340px, 460px) 1fr;
        gap: 22px;
        max-width: 1420px;
        width: 100%;
        margin: 0 auto;
        padding: 16px 22px 24px;
        align-items: stretch;
      }

      #${MODAL_ID} .msp-list-panel {
        background: rgba(255, 255, 255, 0.97);
        border: 4px solid #E2E8F0;
        border-bottom: 8px solid #CBD5E1;
        border-radius: 26px;
        padding: 16px;
        box-shadow: 0 22px 50px rgba(0, 0, 0, 0.38);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      #${MODAL_ID} .msp-panel-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      #${MODAL_ID} .msp-panel-title {
        margin: 0;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.18rem;
        color: #1E293B;
      }
      #${MODAL_ID} .msp-list-count-badge {
        padding: 4px 12px;
        border-radius: 999px;
        background: #EDE9FE;
        color: #6D28D9;
        font-size: 0.84rem;
        font-weight: 800;
      }

      /* 1) KAMERA VE GALERİ AYRI BUTONLAR */
      #${MODAL_ID} .msp-photo-buttons-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      #${MODAL_ID} .msp-upload-label {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        width: 100%;
        padding: 11px 10px;
        border-radius: 15px;
        border: 2.5px dashed #0284C7;
        background: linear-gradient(180deg, #F0F9FF 0%, #E0F2FE 100%);
        color: #0369A1;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.92rem;
        font-weight: 700;
        cursor: pointer;
        text-align: center;
        transition: transform 0.12s ease, background 0.15s ease;
      }
      #${MODAL_ID} .msp-upload-label:hover {
        transform: translateY(-1px);
      }
      #${MODAL_ID} .msp-upload-label.is-gallery {
        border-color: #7C3AED;
        background: linear-gradient(180deg, #F5F3FF 0%, #EDE9FE 100%);
        color: #6D28D9;
      }
      #${MODAL_ID} .msp-upload-input {
        display: none;
      }

      #${MODAL_ID} .msp-ocr-progress-wrap {
        display: none;
        flex-direction: column;
        gap: 6px;
        padding: 10px 12px;
        border-radius: 14px;
        background: #FFFBEB;
        border: 2px solid #FDE68A;
      }
      #${MODAL_ID} .msp-ocr-status-text {
        font-size: 0.82rem;
        font-weight: 800;
        color: #92400E;
      }
      #${MODAL_ID} .msp-ocr-track {
        width: 100%;
        height: 10px;
        border-radius: 999px;
        background: #FEF3C7;
        overflow: hidden;
      }
      #${MODAL_ID} .msp-ocr-bar {
        width: 15%;
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, #F59E0B 0%, #10B981 100%);
        transition: width 0.2s ease;
      }

      /* 3) HIZLI YENİ ÖĞRENCİ EKLE KUTUSU VE SATIR BAZLI DÜZENLEME LİSTESİ */
      #${MODAL_ID} .msp-quick-add-box {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      #${MODAL_ID} .msp-quick-add-input {
        flex: 1;
        padding: 9px 12px;
        border-radius: 13px;
        border: 2px solid #CBD5E1;
        background: #F8FAFC;
        color: #0F172A;
        font-family: 'Nunito', sans-serif;
        font-size: 0.92rem;
        font-weight: 800;
        user-select: text;
        -webkit-user-select: text;
      }
      #${MODAL_ID} .msp-quick-add-input:focus {
        outline: none;
        border-color: #8B5CF6;
        background: #FFFFFF;
      }
      #${MODAL_ID} .msp-quick-add-btn {
        padding: 9px 13px;
        border-radius: 13px;
        border: 2px solid #7C3AED;
        border-bottom: 4px solid #5B21B6;
        background: linear-gradient(180deg, #8B5CF6 0%, #6D28D9 100%);
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.88rem;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
      }

      #${MODAL_ID} .msp-interactive-list-wrap {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-height: 215px;
        overflow-y: auto;
        padding: 6px;
        border-radius: 16px;
        border: 2px solid #E2E8F0;
        background: #F8FAFC;
      }
      #${MODAL_ID} .msp-rows-empty {
        padding: 12px;
        text-align: center;
        font-size: 0.84rem;
        font-weight: 700;
        color: #64748B;
      }
      #${MODAL_ID} .msp-student-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px 10px;
        border-radius: 11px;
        background: #FFFFFF;
        border: 1.5px solid #E2E8F0;
      }
      #${MODAL_ID} .msp-student-row.is-editing {
        border-color: #8B5CF6;
        background: #F5F3FF;
      }
      #${MODAL_ID} .msp-student-row-info {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        flex: 1;
      }
      #${MODAL_ID} .msp-student-idx {
        font-size: 0.8rem;
        font-weight: 800;
        color: #64748B;
        min-width: 22px;
      }
      #${MODAL_ID} .msp-student-name {
        font-size: 0.92rem;
        font-weight: 800;
        color: #0F172A;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      #${MODAL_ID} .msp-student-pts {
        padding: 1px 7px;
        border-radius: 999px;
        background: #DCFCE7;
        color: #15803D;
        font-size: 0.74rem;
        font-weight: 800;
        flex-shrink: 0;
      }
      #${MODAL_ID} .msp-student-edit-input {
        flex: 1;
        min-width: 0;
        padding: 5px 8px;
        border-radius: 8px;
        border: 2px solid #8B5CF6;
        background: #FFFFFF;
        font-family: 'Nunito', sans-serif;
        font-size: 0.9rem;
        font-weight: 800;
        color: #0F172A;
        user-select: text;
        -webkit-user-select: text;
      }
      #${MODAL_ID} .msp-student-row-actions {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-shrink: 0;
      }
      #${MODAL_ID} .msp-row-btn {
        padding: 4px 8px;
        border-radius: 8px;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.75rem;
        font-weight: 700;
        cursor: pointer;
        border: 1.5px solid transparent;
        transition: transform 0.1s ease;
      }
      #${MODAL_ID} .msp-row-btn:hover {
        transform: translateY(-1px);
      }
      #${MODAL_ID} .msp-row-btn.is-edit {
        background: #EFF6FF;
        border-color: #93C5FD;
        color: #1D4ED8;
      }
      #${MODAL_ID} .msp-row-btn.is-delete {
        background: #FEF2F2;
        border-color: #FCA5A5;
        color: #B91C1C;
      }
      #${MODAL_ID} .msp-row-btn.is-save {
        background: #DCFCE7;
        border-color: #4ADE80;
        color: #15803D;
      }
      #${MODAL_ID} .msp-row-btn.is-cancel {
        background: #F1F5F9;
        border-color: #CBD5E1;
        color: #475569;
      }

      #${MODAL_ID} #moliOcrPreview[hidden] {
        display: none;
      }
      #${MODAL_ID} #moliOcrPreview { width: 100%; max-width: 86vw; min-width: 0; }
      #${MODAL_ID} #moliOcrDraft, #${MODAL_ID} #moliOcrConfirm {
        box-sizing: border-box;
        max-width: 100%;
        white-space: normal;
      }
      #${MODAL_ID} #moliOcrHeading { margin: 0; }
      /* Toplu Metin Kutusu (Açılır/Her Zaman Rahat Düzenlenir) */
      #${MODAL_ID} .msp-bulk-box {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      #${MODAL_ID} .msp-textarea-hint {
        margin: 0;
        font-size: 0.78rem;
        font-weight: 800;
        color: #64748B;
      }
      #${MODAL_ID} .msp-textarea {
        width: 100%;
        min-height: 110px;
        max-height: 170px;
        resize: vertical;
        padding: 9px 12px;
        border-radius: 14px;
        border: 2px solid #CBD5E1;
        background: #F8FAFC;
        color: #0F172A;
        font-family: 'Nunito', sans-serif;
        font-size: 0.9rem;
        font-weight: 800;
        line-height: 1.45;
        user-select: text;
        -webkit-user-select: text;
      }

      #${MODAL_ID} .msp-save-btn {
        width: 100%;
        padding: 11px 16px;
        border-radius: 16px;
        border: 2px solid #059669;
        border-bottom: 4px solid #047857;
        background: linear-gradient(180deg, #10B981 0%, #059669 100%);
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1rem;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
      }
      #${MODAL_ID} .msp-save-feedback {
        display: none;
        padding: 7px 10px;
        border-radius: 11px;
        background: #DCFCE7;
        color: #166534;
        font-size: 0.82rem;
        font-weight: 800;
        text-align: center;
      }
      #${MODAL_ID} .msp-save-feedback.is-warning {
        background: #FEF3C7;
        color: #92400E;
      }
      #${MODAL_ID} .msp-save-feedback.is-visible {
        display: block;
      }

      /* 4) TELEFONDAN AKILLI TAHTAYA AKTARIM (SENKRONİZASYON) */
      #${MODAL_ID} .msp-sync-box {
        margin-top: 2px;
        padding: 11px 12px;
        border-radius: 16px;
        background: linear-gradient(180deg, #FFFBEB 0%, #FEF3C7 100%);
        border: 2px solid #FCD34D;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      #${MODAL_ID} .msp-sync-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      #${MODAL_ID} .msp-sync-title {
        margin: 0;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.94rem;
        color: #92400E;
      }
      #${MODAL_ID} .msp-sync-sub {
        margin: 0;
        font-size: 0.75rem;
        font-weight: 700;
        color: #78350F;
        line-height: 1.35;
      }
      #${MODAL_ID} .msp-sync-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 7px;
      }
      #${MODAL_ID} .msp-sync-btn {
        padding: 8px 10px;
        border-radius: 11px;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.82rem;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        text-align: center;
      }
      #${MODAL_ID} .msp-sync-btn.is-copy {
        background: linear-gradient(180deg, #0EA5E9 0%, #0284C7 100%);
        border: 1.5px solid #38BDF8;
        border-bottom: 3.5px solid #0369A1;
        color: #FFFFFF;
      }
      #${MODAL_ID} .msp-sync-btn.is-import {
        background: linear-gradient(180deg, #F59E0B 0%, #D97706 100%);
        border: 1.5px solid #FDE047;
        border-bottom: 3.5px solid #B45309;
        color: #FFFFFF;
      }
      #${MODAL_ID} .msp-sync-textarea {
        width: 100%;
        min-height: 58px;
        max-height: 120px;
        resize: vertical;
        padding: 7px 10px;
        border-radius: 10px;
        border: 1.5px solid #F59E0B;
        background: #FFFFFF;
        color: #0F172A;
        font-family: 'Nunito', sans-serif;
        font-size: 0.8rem;
        font-weight: 700;
        user-select: text;
        -webkit-user-select: text;
      }
      #${MODAL_ID} .msp-sync-feedback {
        display: none;
        padding: 6px 9px;
        border-radius: 9px;
        background: #DCFCE7;
        color: #166534;
        font-size: 0.78rem;
        font-weight: 800;
        line-height: 1.35;
      }
      #${MODAL_ID} .msp-sync-feedback.is-error {
        background: #FEE2E2;
        color: #991B1B;
      }
      #${MODAL_ID} .msp-sync-feedback.is-visible {
        display: block;
      }

      #${MODAL_ID} .msp-stage-panel {
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.06) 100%);
        border: 3px solid rgba(255, 255, 255, 0.25);
        border-radius: 32px;
        padding: 26px;
        box-shadow: 0 26px 65px rgba(0, 0, 0, 0.45);
        backdrop-filter: blur(10px);
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: center;
        gap: 18px;
      }
      #${MODAL_ID} .msp-stage-top-bar {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
      }
      #${MODAL_ID} .msp-remaining-badge {
        padding: 10px 20px;
        border-radius: 16px;
        background: rgba(255, 255, 255, 0.95);
        color: #1E1B4B;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.12rem;
        font-weight: 700;
      }
      #${MODAL_ID} .msp-controls-right {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
      }
      #${MODAL_ID} .msp-norepeat-label {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 10px 16px;
        border-radius: 16px;
        background: rgba(255, 255, 255, 0.94);
        color: #1E293B;
        font-size: 0.96rem;
        font-weight: 800;
        cursor: pointer;
      }
      #${MODAL_ID} .msp-norepeat-label input[type="checkbox"] {
        width: 20px;
        height: 20px;
        accent-color: #8B5CF6;
      }
      #${MODAL_ID} .msp-reset-btn {
        padding: 10px 18px;
        border-radius: 16px;
        border: 2px solid #7DD3FC;
        border-bottom: 4px solid #0284C7;
        background: #E0F2FE;
        color: #0369A1;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.98rem;
        font-weight: 700;
        cursor: pointer;
      }

      #${MODAL_ID} .msp-stage-card {
        width: 100%;
        flex: 1;
        min-height: 230px;
        border-radius: 32px;
        background: linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%);
        border: 6px solid #C4B5FD;
        border-bottom: 12px solid #8B5CF6;
        padding: 28px 24px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        gap: 12px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.42);
      }
      #${MODAL_ID} .msp-stage-card.is-rolling {
        border-color: #FDE047;
        border-bottom-color: #F59E0B;
        background: linear-gradient(180deg, #FFFBEB 0%, #FEF3C7 100%);
      }
      #${MODAL_ID} .msp-stage-card.is-winner {
        border-color: #4ADE80;
        border-bottom-color: #16A34A;
        background: linear-gradient(135deg, #ECFDF5 0%, #FEFCE8 100%);
      }
      #${MODAL_ID} .msp-moli-host {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 6px 16px;
        border-radius: 999px;
        background: #EEF2FF;
        color: #4338CA;
        font-size: 0.92rem;
        font-weight: 800;
      }
      #${MODAL_ID} .msp-stage-name {
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: clamp(2.3rem, 5.2vw, 4.4rem);
        font-weight: 700;
        color: #0F172A;
        line-height: 1.15;
      }
      #${MODAL_ID} .msp-stage-sub {
        font-size: 1.05rem;
        font-weight: 800;
        color: #475569;
      }
      #moliFloatReadNamesBtn[hidden] { display: none !important; }
      #moliLeagueAutoStatus:empty,
      #moliFloatingVoiceStatus:empty,
      #${MODAL_ID} #moliPickerVoiceStatus:empty { display: none; }
      #${MODAL_ID} #moliPickerReadNameBtn { min-height: 44px; padding-inline: 14px; }
      #${MODAL_ID} .msp-stage-quick-score {
        display: none;
        align-items: center;
        gap: 10px;
        margin-top: 4px;
      }

      #${MODAL_ID} .msp-draw-btn {
        width: 100%;
        max-width: 520px;
        padding: 18px 36px;
        border-radius: 26px;
        border: 4px solid #FDE047;
        border-bottom: 8px solid #B45309;
        background: linear-gradient(180deg, #F59E0B 0%, #EA580C 100%);
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: clamp(1.45rem, 2.6vw, 2rem);
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 14px;
        box-shadow: 0 16px 38px rgba(234, 88, 12, 0.55);
      }

      #${MODAL_ID} .msp-drawn-box {
        width: 100%;
        background: rgba(15, 23, 42, 0.55);
        border: 2px solid rgba(255, 255, 255, 0.18);
        border-radius: 20px;
        padding: 12px 16px;
      }
      #${MODAL_ID} .msp-drawn-title {
        font-size: 0.82rem;
        font-weight: 800;
        color: #CBD5E1;
        margin-bottom: 8px;
      }
      #${MODAL_ID} .msp-drawn-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        max-height: 84px;
        overflow-y: auto;
      }
      #${MODAL_ID} .msp-drawn-chip {
        padding: 5px 12px;
        border-radius: 999px;
        background: rgba(34, 197, 94, 0.22);
        border: 1.5px solid #4ADE80;
        color: #F0FDF4;
        font-size: 0.86rem;
        font-weight: 800;
      }
      #${MODAL_ID} .msp-chips-empty {
        font-size: 0.86rem;
        font-weight: 700;
        color: #94A3B8;
      }

      /* =====================================================================
         3) SEKME 2: 🏆 SINIF LİGİ PUAN TABLOSU (KÜRSÜ & TAKIM LİGİ)
         ===================================================================== */
      #${MODAL_ID} .msp-league-view {
        flex: 1;
        display: none;
        flex-direction: column;
        max-width: 1280px;
        width: 100%;
        margin: 0 auto;
        padding: 20px 24px 30px;
        gap: 20px;
      }
      #${MODAL_ID} .msp-league-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        background: rgba(255, 255, 255, 0.96);
        padding: 12px 18px;
        border-radius: 20px;
        border: 3px solid #E2E8F0;
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28);
      }
      #${MODAL_ID} .msp-league-mode-switch {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      #${MODAL_ID} .msp-mode-btn {
        padding: 9px 18px;
        border-radius: 14px;
        border: 2px solid #CBD5E1;
        background: #F8FAFC;
        color: #334155;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.96rem;
        font-weight: 700;
        cursor: pointer;
      }
      #${MODAL_ID} .msp-mode-btn.is-active {
        background: linear-gradient(135deg, #F59E0B 0%, #EA580C 100%);
        border-color: #FDE047;
        color: #FFFFFF;
        box-shadow: 0 5px 14px rgba(234, 88, 12, 0.35);
      }
      #${MODAL_ID} .msp-reset-scores-btn {
        padding: 9px 16px;
        border-radius: 14px;
        border: 2px solid #FCA5A5;
        border-bottom: 4px solid #EF4444;
        background: #FEF2F2;
        color: #B91C1C;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.92rem;
        font-weight: 700;
        cursor: pointer;
      }

      /* 1. - 2. - 3. Kürsüsü */
      #${MODAL_ID} .msp-podium-grid {
        display: grid;
        grid-template-columns: 1fr 1.15fr 1fr;
        align-items: end;
        gap: 18px;
        margin-top: 6px;
      }
      #${MODAL_ID} .msp-podium-col {
        background: linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%);
        border: 4px solid #CBD5E1;
        border-bottom-width: 10px;
        border-radius: 26px;
        padding: 20px 16px;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        box-shadow: 0 20px 44px rgba(0, 0, 0, 0.35);
      }
      #${MODAL_ID} .msp-podium-col.is-gold {
        background: linear-gradient(180deg, #FFFBEB 0%, #FEF08A 100%);
        border-color: #FACC15;
        border-bottom-color: #CA8A04;
        min-height: 265px;
        transform: translateY(-8px);
      }
      #${MODAL_ID} .msp-podium-col.is-silver {
        background: linear-gradient(180deg, #FFFFFF 0%, #E2E8F0 100%);
        border-color: #94A3B8;
        border-bottom-color: #64748B;
        min-height: 230px;
      }
      #${MODAL_ID} .msp-podium-col.is-bronze {
        background: linear-gradient(180deg, #FFF7ED 0%, #FED7AA 100%);
        border-color: #FB923C;
        border-bottom-color: #C2410C;
        min-height: 215px;
      }
      #${MODAL_ID} .msp-podium-medal {
        font-size: 3rem;
        line-height: 1;
      }
      #${MODAL_ID} .msp-podium-rank {
        font-size: 0.82rem;
        font-weight: 800;
        color: #64748B;
        text-transform: uppercase;
      }
      #${MODAL_ID} .msp-podium-name {
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.4rem;
        font-weight: 700;
        color: #0F172A;
      }
      #${MODAL_ID} .msp-podium-team {
        padding: 3px 10px;
        border-radius: 999px;
        border: 1.5px solid;
        font-size: 0.76rem;
        font-weight: 800;
      }
      #${MODAL_ID} .msp-podium-score {
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.75rem;
        font-weight: 700;
        color: #15803D;
      }
      #${MODAL_ID} .msp-podium-score span {
        font-size: 0.92rem;
      }
      #${MODAL_ID} .msp-podium-quick-pts {
        display: flex;
        gap: 6px;
        margin-top: 4px;
      }

      /* Diğer Öğrenciler Liste Satırları */
      #${MODAL_ID} .msp-league-list {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
        gap: 12px;
        margin-top: 12px;
      }
      #${MODAL_ID} .msp-league-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        background: rgba(255, 255, 255, 0.96);
        border: 2.5px solid #E2E8F0;
        border-bottom: 5px solid #CBD5E1;
        border-radius: 18px;
        padding: 12px 16px;
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.22);
      }
      #${MODAL_ID} .msp-row-left,
      #${MODAL_ID} .msp-row-right {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      #${MODAL_ID} .msp-row-rank {
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1rem;
        font-weight: 700;
        color: #64748B;
        min-width: 30px;
      }
      #${MODAL_ID} .msp-row-name {
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.08rem;
        font-weight: 700;
        color: #0F172A;
      }
      #${MODAL_ID} .msp-row-team-tag {
        padding: 2px 8px;
        border-radius: 999px;
        border: 1.5px solid;
        font-size: 0.72rem;
        font-weight: 800;
      }
      #${MODAL_ID} .msp-row-score {
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.08rem;
        color: #047857;
        margin-right: 4px;
      }

      /* 🚩 3 Takım Ligi Görünümü */
      #${MODAL_ID} .msp-teams-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 20px;
        margin-top: 8px;
      }
      #${MODAL_ID} .msp-team-card {
        background: rgba(255, 255, 255, 0.97);
        border: 4px solid;
        border-bottom-width: 10px;
        border-radius: 26px;
        overflow: hidden;
        box-shadow: 0 20px 44px rgba(0, 0, 0, 0.35);
        display: flex;
        flex-direction: column;
      }
      #${MODAL_ID} .msp-team-card-head {
        padding: 18px 20px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 2px solid rgba(15, 23, 42, 0.08);
      }
      #${MODAL_ID} .msp-team-title-row {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      #${MODAL_ID} .msp-team-medal {
        font-size: 1.8rem;
      }
      #${MODAL_ID} .msp-team-name {
        margin: 0;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.25rem;
      }
      #${MODAL_ID} .msp-team-total {
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.55rem;
        font-weight: 700;
      }
      #${MODAL_ID} .msp-team-total span {
        display: block;
        font-size: 0.72rem;
        font-weight: 800;
        opacity: 0.85;
      }
      #${MODAL_ID} .msp-team-members-list {
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      #${MODAL_ID} .msp-team-member-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 12px;
        border-radius: 12px;
        background: #F8FAFC;
        border: 1.5px solid #E2E8F0;
      }
      #${MODAL_ID} .msp-tm-name {
        font-weight: 800;
        color: #1E293B;
      }
      #${MODAL_ID} .msp-tm-actions {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      #${MODAL_ID} .msp-tm-score {
        font-family: 'Fredoka', 'Nunito', sans-serif;
        color: #047857;
        margin-right: 4px;
      }

      /* Sandwich Menü (☰) İçindeki Buton Vurgusu */
      #${SIDEBAR_BTN_ID} {
        background: linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%) !important;
        border: 1.5px solid #F59E0B !important;
        border-bottom: 3.5px solid #D97706 !important;
        color: #92400E !important;
        font-weight: 800 !important;
      }

      #${MODAL_ID} .msp-list-jump { display: none; }

      @media (max-width: 960px) {
        #${MODAL_ID} .msp-main-grid,
        #${MODAL_ID} .msp-podium-grid,
        #${MODAL_ID} .msp-teams-grid {
          grid-template-columns: 1fr;
        }
        #${MODAL_ID} .msp-stage-panel {
          order: 1;
        }
        #${MODAL_ID} .msp-list-panel {
          order: 2;
        }
      }

      @media (max-width: 600px) {
        #${MODAL_ID} .msp-main-grid {
          grid-template-columns: minmax(0, 1fr);
          padding: 10px 10px 20px;
        }
        #${MODAL_ID} .msp-list-panel {
          order: 0;
          min-width: 0;
          padding: 12px;
        }
        #${MODAL_ID} .msp-list-jump {
          display: block;
          min-height: 44px;
          background: #EDE9FE;
          border: 1px solid #C4B5FD;
          border-radius: 12px;
          color: #4C1D95;
          font-family: inherit;
          font-size: 0.9rem;
          font-weight: 800;
          cursor: pointer;
        }
        #${MODAL_ID} .msp-quick-add-box,
        #${MODAL_ID} .msp-photo-buttons-grid,
        #${MODAL_ID} .msp-sync-box,
        #${MODAL_ID} .msp-student-row,
        #${MODAL_ID} .msp-student-row-actions { min-width: 0; }
        #${MODAL_ID} .msp-student-row { flex-wrap: wrap; padding: 7px; }
        #${MODAL_ID} .msp-student-row-info { flex-basis: 100%; }
        #${MODAL_ID} .msp-student-name {
          white-space: normal;
          overflow-wrap: anywhere;
        }
        #${MODAL_ID} .msp-student-row.is-editing .msp-student-edit-input,
        #${MODAL_ID} .msp-textarea,
        #${MODAL_ID} .msp-quick-add-input,
        #${MODAL_ID} .msp-sync-textarea { font-size: 16px; }
        #${MODAL_ID} .msp-student-row.is-editing .msp-student-edit-input { flex-basis: 75%; }
        #${MODAL_ID} .msp-row-btn { min-height: 44px; min-width: 44px; }
        #${MODAL_ID} .msp-student-row-actions { margin-inline-start: auto; }
        #${MODAL_ID} #moliPickerInteractiveList { scroll-margin-top: 58px; }
      }
    `;
    document.head.appendChild(style);
  }

  function buildModal() {
    if (document.getElementById(MODAL_ID)) return;
    injectStyles();
    loadStoredState();

    const modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Öğrenci Kura ve Sınıf Ligi Sistemi');

    modal.innerHTML = `
      <header class="msp-topbar">
        <div class="msp-brand">
          <div class="msp-brand-icon" aria-hidden="true">🎲</div>
          <div>
            <h2 class="msp-brand-title">🎲 Öğrenci Kura &amp; 🏆 Sınıf Ligi</h2>
            <p class="msp-brand-sub">Fotoğraftan Sınıf Listesi (Türkçe OCR) • Heyecanlı Kura • Tahtaya Aktar</p>
          </div>
        </div>

        <nav class="msp-nav-tabs" role="tablist" aria-label="Kura ve Sınıf Ligi Sekmeleri">
          <button class="msp-nav-tab is-active" type="button" role="tab" data-modal-tab="picker" aria-selected="true">
            📋 Liste &amp; Kura
          </button>
          <button class="msp-nav-tab" type="button" role="tab" data-modal-tab="league" aria-selected="false">
            🏆 Sınıf Ligi
          </button>
        </nav>

        <button class="msp-close-btn" id="moliPickerCloseBtn" type="button" aria-label="Pencereyi Kapat">✕ Kapat</button>
      </header>

      <!-- SEKME 1: 📋 LİSTE & KURA -->
      <main class="msp-main-grid" id="moliPickerTabViewPicker">
        <aside class="msp-list-panel" aria-label="Sınıf Listesi Yönetimi">
          <div class="msp-panel-head">
            <h3 class="msp-panel-title">📋 Sınıf Listesi</h3>
            <span class="msp-list-count-badge" id="moliPickerListCountBadge">${state.students.length} Öğrenci</span>
          </div>

          <button type="button" class="msp-list-jump" id="moliPickerJumpToList"
                  aria-controls="moliPickerInteractiveList">✏️ Sınıf Listesini Düzenle</button>
          <p class="msp-textarea-hint">Liste bu tarayıcıda saklanır. Başka cihazda kullanmak için aşağıdaki Tahtaya Aktar bölümünü kullan.</p>

          <!-- 1) KAMERA VE GALERİ AYRI BUTONLAR -->
          <div class="msp-photo-buttons-grid">
            <label class="msp-upload-label is-camera" for="moliPickerCameraInput" title="Kamerayı açıp sınıf listesi fotoğrafı çekin">
              <span aria-hidden="true">📷</span>
              <span>Fotoğraf Çek</span>
              <input class="msp-upload-input" id="moliPickerCameraInput" type="file" accept="image/*" capture="environment">
            </label>

            <label class="msp-upload-label is-gallery" for="moliPickerGalleryInput" title="Telefon veya bilgisayar galerisinden fotoğraf seçin">
              <span aria-hidden="true">🖼️</span>
              <span>Galeriden Seç</span>
              <input class="msp-upload-input" id="moliPickerGalleryInput" type="file" accept="image/*">
            </label>
          </div>

          <div class="msp-ocr-progress-wrap" id="moliPickerOcrProgressWrap" aria-live="polite">
            <div class="msp-ocr-status-text" id="moliPickerOcrStatusText">🔍 Liste okunuyor...</div>
            <div class="msp-ocr-track">
              <div class="msp-ocr-bar" id="moliPickerOcrProgressBar"></div>
            </div>
          </div>

          <section class="msp-bulk-box" id="moliOcrPreview" hidden aria-labelledby="moliOcrHeading">
            <h4 id="moliOcrHeading">Fotoğraftan Okunan İsimler</h4>
            <p class="msp-textarea-hint" id="moliOcrSummary" role="status"></p>
            <textarea id="moliOcrDraft" class="msp-textarea" rows="7" aria-label="Fotoğraftan okunan isimleri düzenle" spellcheck="false"></textarea>
            <button type="button" class="msp-save-btn" id="moliOcrConfirm">Kontrol ettim, listeyi kaydet</button>
          </section>

          <!-- 3) ÜSTTE HIZLI ➕ YENİ ÖĞRENCİ EKLE KUTUSU -->
          <div class="msp-quick-add-box">
            <input type="text" class="msp-quick-add-input" id="moliPickerQuickAddInput" placeholder="Yeni öğrenci adı yazın..." aria-label="Yeni Öğrenci Adı">
            <button type="button" class="msp-quick-add-btn" id="moliPickerQuickAddBtn">➕ Yeni Öğrenci Ekle</button>
          </div>

          <!-- 3) SATIR BAZLI ✏️ DÜZENLE VE 🗑️ SİL LİSTESİ -->
          <div class="msp-save-feedback" id="moliPickerSaveFeedback" aria-live="polite"></div>
          <div class="msp-interactive-list-wrap" id="moliPickerInteractiveList" tabindex="-1" aria-label="Öğrenci Satır Listesi"></div>

          <!-- TOPLU METİN KUTUSU -->
          <div class="msp-bulk-box">
            <p class="msp-textarea-hint">
              Toplu Liste Düzenleme (Her satıra bir öğrenci adı veya E-Okul listesi yapıştırın — numaralar otomatik temizlenir):
            </p>
            <textarea class="msp-textarea" id="moliPickerTextarea" spellcheck="false" placeholder="Her satıra bir öğrenci adı...">${escapeHtml(state.students.join('\n'))}</textarea>
          </div>

          <button class="msp-save-btn" id="moliPickerSaveBtn" type="button">
            <span aria-hidden="true">💾</span>
            <span>Listeyi Kaydet</span>
          </button>

          <!-- 4) TELEFONDAN AKILLI TAHTAYA AKTARIM (SENKRONİZASYON) -->
          <div class="msp-sync-box" aria-label="Telefondan Akıllı Tahtaya Aktarım">
            <div class="msp-sync-head">
              <h4 class="msp-sync-title">📤 Tahtaya Aktar / İçe Aktar</h4>
            </div>
            <p class="msp-sync-sub">
              Telefondan okuttuğunuz sınıf listesini ve puanları tek tıkla kopyalayıp WhatsApp ile kendinize atın; Akıllı Tahta'da buraya yapıştırıp <strong>📥 Listeyi İçe Aktar</strong>'a basın:
            </p>
            <div class="msp-sync-actions">
              <button type="button" class="msp-sync-btn is-copy" id="moliPickerCopySyncBtn">
                📋 Listeyi Kopyala / Paylaş
              </button>
              <button type="button" class="msp-sync-btn is-import" id="moliPickerImportSyncBtn">
                📥 Listeyi İçe Aktar (Yükle)
              </button>
            </div>
            <textarea class="msp-sync-textarea" id="moliPickerSyncTextarea" spellcheck="false" placeholder="Akıllı tahtada yüklemek için kopyaladığınız listeyi/kodu buraya yapıştırıp '📥 Listeyi İçe Aktar'a basın..."></textarea>
            <div class="msp-sync-feedback" id="moliPickerSyncFeedback" aria-live="polite"></div>
          </div>
        </aside>

        <section class="msp-stage-panel" aria-label="Akıllı Tahta Kura Ekranı">
          <div class="msp-stage-top-bar">
            <div class="msp-remaining-badge" id="moliPickerRemainingBadge">
              👥 Kalan: <strong>${state.students.length} / ${state.students.length}</strong>
            </div>

            <div class="msp-controls-right">
              <label class="msp-norepeat-label" for="moliPickerNoRepeatChk">
                <input type="checkbox" id="moliPickerNoRepeatChk" checked disabled>
                <span>☑️ Her öğrenci sırayla (tekrarsız)</span>
              </label>

              <button class="msp-reset-btn" id="moliPickerResetRoundBtn" type="button">
                🔄 Turu Sıfırla
              </button>
            </div>
          </div>

          <div class="msp-stage-card" id="moliPickerStageCard" aria-live="polite">
            <div class="msp-moli-host">
              <img src="assets/mascot/moli.webp" alt="Moli" width="32" height="32" style="object-fit:contain;">
              <span>Moli Şanslı Öğrenci Kurası</span>
            </div>
            <div class="msp-stage-name" id="moliPickerStageName">🎲 Kura Hazır!</div>
            <div class="msp-stage-sub" id="moliPickerStageSub">
              Aşağıdaki <strong>"🎲 KURA ÇEK"</strong> butonuna dokunarak şanslı öğrenciyi belirleyin!
            </div>
            <button class="msp-mini-pts-btn" id="moliPickerReadNameBtn" type="button" hidden>🔊 İsmi Oku</button>
            <div class="msp-stage-sub" id="moliPickerVoiceStatus" role="status"></div>
            <div class="msp-stage-quick-score" id="moliPickerStageQuickScore">
              <button class="msp-mini-pts-btn" type="button" id="moliStageAdd5Btn">+1 Puan Ver</button>

            </div>
          </div>

          <button class="msp-draw-btn" id="moliPickerDrawBtn" type="button">
            <span aria-hidden="true">🎲</span>
            <span>KURA ÇEK</span>
          </button>

          <div class="msp-drawn-box">
            <div class="msp-drawn-title">✅ Bu Turda Seçilen Öğrenciler</div>
            <div class="msp-drawn-chips" id="moliPickerDrawnChips"></div>
          </div>
        </section>
      </main>

      <!-- SEKME 2: 🏆 SINIF LİGİ PUAN TABLOSU -->
      <section class="msp-league-view" id="moliPickerTabViewLeague" aria-label="Sınıf Ligi Puan Tablosu">
        <div id="moliPickerLeagueContainer"></div>
      </section>
    `;

    document.body.appendChild(modal);

    document.getElementById('moliPickerCloseBtn').addEventListener('click', closeStudentPicker);
    document.getElementById('moliPickerJumpToList').addEventListener('click', () => {
      const list = document.getElementById('moliPickerInteractiveList');
      list.scrollIntoView({ block: 'start' });
      list.focus({ preventScroll: true });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) {
        closeStudentPicker();
      }
    });

    modal.querySelectorAll('.msp-nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-modal-tab');
        switchModalTab(tab);
      });
    });

    // 1) Kamera ve Galeri input olayları
    const cameraInput = document.getElementById('moliPickerCameraInput');
    if (cameraInput) {
      cameraInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
          handlePhotoFileSelected(file);
        }
        cameraInput.value = '';
      });
    }

    const galleryInput = document.getElementById('moliPickerGalleryInput');
    if (galleryInput) {
      galleryInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
          handlePhotoFileSelected(file);
        }
        galleryInput.value = '';
      });
    }

    // 3) Hızlı Yeni Öğrenci Ekle
    const quickAddBtn = document.getElementById('moliPickerQuickAddBtn');
    const quickAddInput = document.getElementById('moliPickerQuickAddInput');
    if (quickAddBtn) {
      quickAddBtn.addEventListener('click', handleQuickAddStudent);
    }
    if (quickAddInput) {
      quickAddInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleQuickAddStudent();
        }
      });
    }

    // 3) Satır bazlı Düzenle ve Sil delegasyonu
    const interactiveList = document.getElementById('moliPickerInteractiveList');
    if (interactiveList) {
      interactiveList.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-action');
        const idx = parseInt(btn.getAttribute('data-index'), 10);
        if (Number.isNaN(idx)) return;

        if (action === 'start-edit') {
          state.editingIndex = idx;
          renderInteractiveStudentRows();
        } else if (action === 'cancel-edit') {
          state.editingIndex = -1;
          renderInteractiveStudentRows();
        } else if (action === 'save-edit') {
          const editInput = document.getElementById(`moliStudentEditInput_${idx}`);
          handleSaveEditedStudentAt(idx, editInput ? editInput.value : '');
        } else if (action === 'delete-student') {
          handleDeleteStudentAt(idx);
        }
      });
    }

    const saveBtn = document.getElementById('moliPickerSaveBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => saveStudentsToStorage(true));
    }

    document.getElementById('moliOcrConfirm').addEventListener('click', () => {
      const draft = document.getElementById('moliOcrDraft');
      const parsed = parseStudentTextarea(draft.value);
      if (!parsed.length) {
        document.getElementById('moliOcrSummary').textContent = 'Kaydetmek için en az bir öğrenci adı yaz.';
        return;
      }
      state.students = parsed;
      state.editingIndex = -1;
      persistStudentsAndRefreshUI('✅ ' + parsed.length + ' isim kaydedildi.');
      document.getElementById('moliOcrPreview').hidden = true;
      setOcrProgressUI(true, parsed.length + ' isim kaydedildi.', 100);
    });

    // 4) Tahtaya Aktar / İçe Aktar butonları
    const copySyncBtn = document.getElementById('moliPickerCopySyncBtn');
    if (copySyncBtn) {
      copySyncBtn.addEventListener('click', handleCopyOrShareClassList);
    }
    const importSyncBtn = document.getElementById('moliPickerImportSyncBtn');
    if (importSyncBtn) {
      importSyncBtn.addEventListener('click', handleImportClassListFromText);
    }

    const resetBtn = document.getElementById('moliPickerResetRoundBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', resetRound);
    }

    const readNameBtn = document.getElementById('moliPickerReadNameBtn');
    readNameBtn?.addEventListener('click', () => playPickerResult(true));
    const drawBtn = document.getElementById('moliPickerDrawBtn');
    if (drawBtn) {
      drawBtn.addEventListener('click', startStudentDraw);
    }

    const stageAdd5 = document.getElementById('moliStageAdd5Btn');
    if (stageAdd5) {
      stageAdd5.addEventListener('click', () => {
        if (state.selectedStudent) {
          addStudentPoints(state.selectedStudent, 1, stageAdd5);
          const subEl = document.getElementById('moliPickerStageSub');
          if (subEl) subEl.textContent = `👏 ${state.selectedStudent} +1 puan kazandı! (Toplam: ${getStudentScore(state.selectedStudent)}p)`;
        }
      });
    }


    renderInteractiveStudentRows();
    updatePickerStatusUI();
  }

  function openStudentPicker(initialTab) {
    buildModal();
    state.isOpen = true;

    const sidebar = document.getElementById('appSidebar');
    const backdrop = document.getElementById('mobileDrawerBackdrop');
    if (sidebar) sidebar.classList.remove('open', 'active', 'is-open');
    if (backdrop) backdrop.classList.remove('open', 'active', 'is-open');

    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.classList.add('is-open');

    switchModalTab(initialTab === 'league' ? 'league' : 'picker');
    renderInteractiveStudentRows();
    updatePickerStatusUI();
  }

  function closeStudentPicker() {
    state.isOpen = false;
    state.isDrawing = false;
    if (state.drawTimer) {
      clearTimeout(state.drawTimer);
      state.drawTimer = null;
    }
    try {
      if (window.MoliVoiceEngine && typeof window.MoliVoiceEngine.stop === 'function') {
        window.MoliVoiceEngine.stop();
      }
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (e) {}

    const confetti = document.getElementById(CONFETTI_CANVAS_ID);
    if (confetti) confetti.remove();

    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.classList.remove('is-open');
  }

  function injectSandwichMenuButton() {
    buildFloatingWidgets();
    const toolsList = document.querySelector('#appSidebar .sidebar-tools-list');
    if (!toolsList || document.getElementById(SIDEBAR_BTN_ID)) return;

    const btn = document.createElement('button');
    btn.className = 'sidebar-tool-btn';
    btn.id = SIDEBAR_BTN_ID;
    btn.type = 'button';
    btn.title = 'Fotoğraftan Sınıf Listesi Yükle, Öğrenci Kurası Çek ve Sınıf Ligi Puan Tablosunu Gör';
    btn.innerHTML = `
      <span class="tool-icon" aria-hidden="true">🎲</span>
      <span class="tool-label">🎲 Öğrenci Kura &amp; Lig</span>
    `;
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openStudentPicker('picker');
    });

    toolsList.insertBefore(btn, toolsList.firstChild);
  }

  window.moliPlanFairDraw = planFairDraw;
  window.moliFairDrawBusy = () => state.isDrawing || state.isBarRolling;
  window.moliSharedFairDraw = (roster, count) => {
    if (state.isDrawing || state.isBarRolling) return null;
    const names = [...new Set(roster)];
    if (names.length !== state.students.length || !names.every(n => state.students.includes(n))) return null;
    const result = drawRandomContestants(count);
    renderFloatingContestantsArea();
    return { picked: result, drawn: [...state.drawnSet], lastDraw: state.lastDraw.slice() };
  };
  window.addEventListener('storage', event => {
    if (event.key !== STORAGE_KEY_LEAGUE || !event.newValue) return;
    state.scoringReady = false;
    loadLeagueScores(true);
    refreshLeagueScores();
  });
  window.MoliLeague = {
    award: awardGamePoints,
    winner: awardWinner,
    practiceStep,
    resetPractice,
    select: setLeagueContestants,
    contestants: () => state.activeContestants.slice(),
    score: getStudentScore
  };
  window.moliSpeakDrawResult = speakDrawResult;
  window.openMoliStudentPicker = openStudentPicker;
  window.closeMoliStudentPicker = closeStudentPicker;
  window.toggleMoliFloatingKuraBar = toggleFloatingBar;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectSandwichMenuButton);
  } else {
    injectSandwichMenuButton();
  }
})();
