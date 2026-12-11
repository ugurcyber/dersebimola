/**
 * ==========================================================================
 * MERKEZI MOLI SES MOTORU (moli-audio-engine.js) — TUM PLATFORM SURUMU
 *
 * Ozellikler:
 *  - EMA Lightning (tools/ses-uretimi/uret.py) ayarlarini ve cyrb53 UTF-16
 *    14 haneli hex anahtar hesaplama yontemini birebir korur.
 *  - 3 Bagimsiz Ses Kanali:
 *      * speech (Konusma, soru okuma, Moli konusmalari, spiker anonslari)
 *      * sfx    (Ses efektleri: tiklama, dogru/yanlis, balon, alkis, cark)
 *      * bgm    (Arka plan muzigi + konusma sirasinda otomatik ducking)
 *  - Icerik Politikasi Ayrimi (static | dynamic | personal):
 *      * static:   Once hazir MP3 (sounds/q/ veya sesler/), yoksa cihaz sesi
 *      * dynamic:  Bellekte tam eslesen MP3 varsa kullan, yoksa normalize cihaz sesi
 *      * personal: Ogrenci isimleri ve kisisel metinler; sesler/ arsivi ASLA
 *                  sorgulanmaz ve tanilama kayitlarinda [PERSONAL_REDACTED] maskelenir
 *  - Turkce cihaz sesi bulunamazsa farkli dilde/robotik ses ASLA calinmaz.
 *  - Ses kuyrugu (enqueue), ses kesme (interrupt), tekrar oynatma (repeat),
 *    LRU ses onbellegi, Web Audio RMS/Peak normalizasyonu ve watchdog korumasi.
 * ==========================================================================
 */
(function (root, factory) {
  'use strict';
  const normalizer = root && root.MoliTextNormalizer
    ? root.MoliTextNormalizer
    : (typeof require === 'function' ? require('./moli-text-normalizer.js') : null);
  const engine = factory(root, normalizer);
  if (typeof module === 'object' && module.exports) {
    module.exports = engine;
  }
  if (root) {
    root.MoliAudioEngine = engine;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (root, normalizer) {
  'use strict';

  const EMA_CONFIG = Object.freeze({
    speed: 0.9,
    sentencePauseSec: 0.4,
    commaPauseSec: 0.2,
    sampleRate: 24000,
    seed: 7,
    mp3Bitrate: '48k',
    baseDir: 'sesler',
    indexUrl: 'sesler/index.json',
    // Kesme isaretli metinlerin (Atatürk'ün / Atatürkün / Atatürk ün) ayni kayda yonlenmesi icin
    // yalnizca anahtar->anahtar eslemesi iceren takma ad tablosu (metin/kisisel veri icermez).
    aliasUrl: 'sesler/kesme-takma-adlari.json'
  });

  const NORMALIZATION_CONFIG = Object.freeze({
    targetRms: 0.16,
    silenceThreshold: 0.008,
    minGain: 0.55,
    maxGain: 2.2,
    maxPeak: 0.92,
    fallbackHtmlAudioVolume: 0.95,
    deviceTtsVolume: 0.92,
    bgmDuckMultiplier: 0.35
  });

  const QUEUE_CONFIG = Object.freeze({
    maxQueueSize: 12,
    gapMs: 160,
    maxCacheEntries: 40,
    maxDiagnosticsEvents: 50
  });

  const CHANNEL_STORAGE_KEYS = Object.freeze({
    speech: 'moli_channel_speech_v1',
    sfx: 'moli_channel_sfx_v1',
    bgm: 'moli_channel_bgm_v1'
  });

  const PILOT_CONFIG = {
    pilotMode: false,
    pilotGames: new Set(['math_operations_patterns_1'])
  };

  // =========================================================================
  // EMA LIGHTNING ANAHTAR HESAPLAMA (tools/ses-uretimi/uret.py ile birebir)
  // =========================================================================
  function normalizeKeyText(text) {
    const raw = text == null ? '' : String(text);
    let nfc = raw;
    try {
      nfc = raw.normalize('NFC');
    } catch (e) {}
    return nfc.trim().replace(/\s+/g, ' ');
  }

  function cyrb53(str) {
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
    h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
    h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }

  function speechKey(text) {
    return cyrb53(normalizeKeyText(text)).toString(16).padStart(14, '0');
  }

  // =========================================================================
  // IC DURUM, 3 KANAL & TANILAMA
  // =========================================================================
  function loadChannelPreference(channel) {
    const defaults = { muted: false, volume: 1.0 };
    try {
      if (!root || !root.localStorage) return defaults;
      const raw = root.localStorage.getItem(CHANNEL_STORAGE_KEYS[channel]);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            muted: Boolean(parsed.muted),
            volume: typeof parsed.volume === 'number' ? clamp(parsed.volume, 0, 1) : 1.0
          };
        }
      }
      // Geriye donuk tercih esleme
      if (channel === 'sfx' && root.localStorage.getItem('moli_fx_muted_v1') === '1') {
        return { muted: true, volume: 1.0 };
      }
      if (channel === 'bgm') {
        const homeMuted = root.localStorage.getItem('dersebimola_home_music_muted') === 'true';
        const gameMuted = root.localStorage.getItem('isGameMusicMuted') === 'true';
        if (homeMuted && gameMuted) {
          return { muted: true, volume: 1.0 };
        }
      }
    } catch (e) {}
    return defaults;
  }

  function saveChannelPreference(channel, chState) {
    try {
      if (!root || !root.localStorage) return;
      root.localStorage.setItem(CHANNEL_STORAGE_KEYS[channel], JSON.stringify({
        muted: Boolean(chState.muted),
        volume: clamp(chState.volume, 0, 1)
      }));
    } catch (e) {}
  }

  const state = {
    muted: false,
    masterVolume: 1.0,
    channels: {
      speech: loadChannelPreference('speech'),
      sfx: loadChannelPreference('sfx'),
      bgm: loadChannelPreference('bgm')
    },
    isSpeechActive: false,
    indexLoaded: false,
    indexPromise: null,
    indexKeys: new Set(),
    aliasMap: new Map(), // kesme isaretsiz varyant anahtari -> kayitli EMA anahtari
    externalSpeech: null, // { id, stop } - motor disi konusma sesi (orn. sunucu anonsu)
    cache: new Map(), // url -> { url, buffer, gain, duration, blobUrl }
    failedMp3Urls: new Set(),
    audioCtx: null,
    compressorNode: null,
    masterGainNode: null,
    activeBufferSource: null,
    activeHtmlAudio: null,
    activeUtterance: null,
    activeWatchdogTimer: null,
    cancelActivePlayback: null,
    queueGapTimer: null,
    finishQueueGap: null,
    playbackToken: 0,
    isProcessingQueue: false,
    queue: [],
    lastReplayableRequest: null,
    lastQuestionSignature: null,
    listeners: new Set(),
    stats: {
      mp3Hits: 0,
      cacheHits: 0,
      deviceTtsHits: 0,
      noTurkishVoiceSkips: 0,
      noEnglishVoiceSkips: 0,
      mutedSkips: 0,
      personalSpeechCount: 0,
      aliasHits: 0,
      phonicsCorrections: 0,
      externalSpeechStops: 0,
      interruptions: 0,
      errors: 0,
      lastSource: null,
      lastUrl: null,
      lastKey: null,
      lastGain: null,
      lastNormalizedText: '',
      lastLanguage: null,
      lastPolicy: null
    },
    events: []
  };

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function logEvent(type, detail) {
    const entry = Object.assign({
      ts: new Date().toISOString(),
      type
    }, detail || {});
    state.events.push(entry);
    if (state.events.length > QUEUE_CONFIG.maxDiagnosticsEvents) {
      state.events.shift();
    }
  }

  function dispatchDomEvent(name, detail) {
    if (!root || typeof root.dispatchEvent !== 'function' || typeof root.CustomEvent !== 'function') return;
    try {
      root.dispatchEvent(new root.CustomEvent(name, { detail }));
    } catch (e) {}
  }

  function emitStateChange(payload) {
    state.listeners.forEach((fn) => {
      try { fn(payload); } catch (e) {}
    });
  }

  function setSpeechDucking(active) {
    const next = Boolean(active);
    if (state.isSpeechActive === next) return;
    state.isSpeechActive = next;
    dispatchDomEvent('moli:duckchange', {
      active: next,
      multiplier: getBgmMultiplier()
    });
  }

  // =========================================================================
  // 3 KANAL & MASTER SES KAPATMA YONETIMI (Asla kendi kendine sesi acmaz!)
  // =========================================================================
  function readInitialMuteState() {
    try {
      if (root && root.__DERSE_BI_MOLA_STATE__ && typeof root.__DERSE_BI_MOLA_STATE__.isMuted === 'boolean') {
        return root.__DERSE_BI_MOLA_STATE__.isMuted;
      }
      if (root && typeof root.isMuted === 'boolean') {
        return root.isMuted;
      }
      if (root && root.localStorage) {
        const saved = root.localStorage.getItem('isMuted');
        if (saved === 'true' || saved === '1') return true;
        if (saved === 'false' || saved === '0') return false;
      }
    } catch (e) {}
    return false;
  }

  state.muted = readInitialMuteState();

  function isMuted() {
    try {
      if (root && root.__DERSE_BI_MOLA_STATE__ && typeof root.__DERSE_BI_MOLA_STATE__.isMuted === 'boolean') {
        state.muted = root.__DERSE_BI_MOLA_STATE__.isMuted;
      } else if (root && typeof root.isMuted === 'boolean') {
        state.muted = root.isMuted;
      }
    } catch (e) {}
    return Boolean(state.muted);
  }

  function getChannelState(channel) {
    const ch = state.channels[channel];
    if (!ch) return { muted: false, volume: 1.0 };
    return { muted: Boolean(ch.muted), volume: ch.volume };
  }

  function getAllChannels() {
    return {
      speech: getChannelState('speech'),
      sfx: getChannelState('sfx'),
      bgm: getChannelState('bgm')
    };
  }

  function isChannelAudible(channel) {
    if (isMuted()) return false;
    const ch = state.channels[channel];
    if (!ch) return true;
    return !ch.muted && ch.volume > 0 && state.masterVolume > 0;
  }

  function getEffectiveVolume(channel, baseGain) {
    const base = typeof baseGain === 'number' ? baseGain : 1.0;
    if (!isChannelAudible(channel)) return 0;
    const ch = state.channels[channel] || { volume: 1.0 };
    return clamp(base * state.masterVolume * ch.volume, 0, 1);
  }

  function getBgmMultiplier() {
    if (!isChannelAudible('bgm')) return 0;
    const duck = state.isSpeechActive ? NORMALIZATION_CONFIG.bgmDuckMultiplier : 1.0;
    return clamp(state.masterVolume * state.channels.bgm.volume * duck, 0, 1);
  }

  function setChannelMuted(channel, muted) {
    if (!state.channels[channel]) return false;
    const next = Boolean(muted);
    const prev = state.channels[channel].muted;
    state.channels[channel].muted = next;
    saveChannelPreference(channel, state.channels[channel]);

    if (channel === 'speech' && next) {
      interrupt('speech_channel_muted');
    }
    if (channel === 'sfx') {
      try {
        if (root && root.localStorage) {
          root.localStorage.setItem('moli_fx_muted_v1', next ? '1' : '0');
        }
        if (root && root.MoliFX && typeof root.MoliFX.syncFromEngine === 'function') {
          root.MoliFX.syncFromEngine();
        }
      } catch (e) {}
    }
    if (channel === 'bgm') {
      try {
        if (root && root.localStorage) {
          root.localStorage.setItem('dersebimola_home_music_muted', next ? 'true' : 'false');
          root.localStorage.setItem('isGameMusicMuted', next ? 'true' : 'false');
        }
      } catch (e) {}
    }

    if (prev !== next) {
      logEvent('channel_mute', { channel, muted: next });
      emitStateChange({ type: 'channel', channel, state: getChannelState(channel) });
    }
    dispatchDomEvent('moli:channelchange', {
      channel,
      state: getChannelState(channel),
      channels: getAllChannels(),
      masterMuted: isMuted()
    });
    return next;
  }

  function toggleChannel(channel) {
    if (!state.channels[channel]) return false;
    return setChannelMuted(channel, !state.channels[channel].muted);
  }

  function setChannelVolume(channel, volume) {
    if (!state.channels[channel]) return 1.0;
    const v = clamp(Number(volume), 0, 1);
    if (!Number.isFinite(v)) return state.channels[channel].volume;
    state.channels[channel].volume = v;
    saveChannelPreference(channel, state.channels[channel]);
    dispatchDomEvent('moli:channelchange', {
      channel,
      state: getChannelState(channel),
      channels: getAllChannels(),
      masterMuted: isMuted()
    });
    return v;
  }

  function syncMuteFromHost(muted) {
    const next = Boolean(muted);
    const changed = state.muted !== next;
    state.muted = next;
    if (next) {
      interrupt('muted');
    }
    if (changed) {
      logEvent('mute_sync', { muted: next });
      emitStateChange({ type: 'mute', muted: next });
    }
    dispatchDomEvent('moli:channelchange', {
      channel: 'master',
      masterMuted: next,
      channels: getAllChannels()
    });
    return next;
  }

  function setMuted(muted) {
    const next = Boolean(muted);
    state.muted = next;
    try {
      if (root && root.__DERSE_BI_MOLA_STATE__) {
        root.__DERSE_BI_MOLA_STATE__.isMuted = next;
        root.__DERSE_BI_MOLA_STATE__.soundEnabled = !next;
      }
      if (root) {
        root.isMuted = next;
      }
      if (root && root.localStorage) {
        root.localStorage.setItem('isMuted', JSON.stringify(next));
      }
      if (root && root.MoliFX && typeof root.MoliFX.setMuted === 'function') {
        if (root.MoliFX.isMuted && root.MoliFX.isMuted() !== next) {
          root.MoliFX.setMuted(next);
        }
      }
    } catch (e) {}
    if (next) {
      interrupt('muted');
    }
    logEvent('mute_set', { muted: next });
    emitStateChange({ type: 'mute', muted: next });
    dispatchDomEvent('moli:channelchange', {
      channel: 'master',
      masterMuted: next,
      channels: getAllChannels()
    });
    return next;
  }

  function toggleMute() {
    return setMuted(!isMuted());
  }

  // =========================================================================
  // INDEX & LRU ONBELLEK YONETIMI
  // =========================================================================
  async function loadIndex(forceReload) {
    if (state.indexLoaded && !forceReload) {
      return state.indexKeys;
    }
    if (state.indexPromise && !forceReload) {
      return state.indexPromise;
    }
    if (typeof fetch !== 'function') {
      state.indexLoaded = true;
      return state.indexKeys;
    }

    state.indexPromise = (async () => {
      try {
        const res = await fetch(EMA_CONFIG.indexUrl, { cache: 'no-cache' });
        if (res && res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.anahtarlar)) {
            state.indexKeys = new Set(data.anahtarlar);
            state.indexLoaded = true;
            logEvent('index_loaded', { count: state.indexKeys.size });
          }
        }
      } catch (err) {
        state.stats.errors += 1;
        logEvent('index_error', { message: err && err.message ? err.message : String(err) });
      }
      // Kesme isareti takma ad tablosu (istege bagli; yoksa sessizce atlanir)
      try {
        const aliasRes = await fetch(EMA_CONFIG.aliasUrl, { cache: 'no-cache' });
        if (aliasRes && aliasRes.ok) {
          const aliasData = await aliasRes.json();
          setAliasMap(aliasData && aliasData.takmaAdlar);
          logEvent('alias_loaded', { count: state.aliasMap.size });
        }
      } catch (err) {
        logEvent('alias_skip', { message: err && err.message ? err.message : String(err) });
      } finally {
        state.indexPromise = null;
      }
      return state.indexKeys;
    })();

    return state.indexPromise;
  }

  function setIndexKeys(keys) {
    state.indexKeys = new Set(Array.isArray(keys) ? keys : []);
    state.indexLoaded = true;
  }

  function setAliasMap(aliases) {
    const next = new Map();
    if (aliases && typeof aliases === 'object') {
      Object.keys(aliases).forEach((k) => {
        const target = aliases[k];
        if (typeof target === 'string' && /^[0-9a-f]{14}$/.test(target) && /^[0-9a-f]{14}$/.test(k)) {
          next.set(k, target);
        }
      });
    }
    state.aliasMap = next;
  }

  function cacheGet(url) {
    if (!state.cache.has(url)) return null;
    const entry = state.cache.get(url);
    state.cache.delete(url);
    state.cache.set(url, entry);
    return entry;
  }

  function cacheSet(url, entry) {
    if (state.cache.has(url)) {
      state.cache.delete(url);
    } else if (state.cache.size >= QUEUE_CONFIG.maxCacheEntries) {
      const oldestKey = state.cache.keys().next().value;
      const oldest = state.cache.get(oldestKey);
      if (oldest && oldest.blobUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        try { URL.revokeObjectURL(oldest.blobUrl); } catch (e) {}
      }
      state.cache.delete(oldestKey);
    }
    state.cache.set(url, entry);
  }

  function clearCache() {
    state.cache.forEach((entry) => {
      if (entry && entry.blobUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        try { URL.revokeObjectURL(entry.blobUrl); } catch (e) {}
      }
    });
    state.cache.clear();
    state.failedMp3Urls.clear();
  }

  // =========================================================================
  // ALAN (DOMAIN) COZUMLEYICI & ADAY ANAHTAR COZUMLEYICI
  // =========================================================================
  function detectModeFromContext(ctx) {
    const c = ctx || {};
    const explicitLang = String(c.lang || '').toLowerCase().trim();
    const explicitMode = String(c.mode || '').toLowerCase().trim();
    const subject = String(c.subject || '').toLowerCase().trim();
    const gameType = String(c.gameType || '').toLowerCase().trim();
    const text = String(c.text || '');

    if (explicitMode === 'en' || explicitLang === 'en' || explicitLang.startsWith('en-') || subject === 'english' || gameType === 'english' || gameType.startsWith('english_')) {
      return 'en';
    }
    if (explicitMode === 'phonics' || subject === 'firstreading' || /maarif|hece|reading_letter/.test(gameType)) {
      return 'phonics';
    }
    if (explicitMode === 'math' || subject === 'math' || /math/.test(gameType) || /[+\-−×÷=]|\/\d|\d\s*[xX×]\s*\d/.test(text)) {
      return 'math';
    }
    return 'tr';
  }

  function stripHtmlAndEmojisForKey(text) {
    let s = String(text == null ? '' : text);
    try { s = s.normalize('NFC'); } catch (e) {}
    s = s.replace(/<[^>]*>/g, ' ');
    try { s = s.replace(/\p{Extended_Pictographic}/gu, ''); } catch (e) {}
    s = s
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}]/gu, '')
      .replace(/[\uFE00-\uFE0F\u200B-\u200F]/g, '');
    return s.trim().replace(/\s+/g, ' ');
  }

  function buildCandidateStrings(req, normResult) {
    const candidates = [];
    const seen = new Set();
    const push = (val) => {
      if (typeof val !== 'string') return;
      const n = normalizeKeyText(val);
      if (!n || seen.has(n)) return;
      seen.add(n);
      candidates.push(n);
    };

    // Ilk okuma yazmada harf adi harf sesi yerine kullanilmissa (orn. "te! sesi"), eski kaydin
    // pedagojik olarak yanlis okunusunu calmamak icin yalnizca duzeltilmis metin aranir.
    if (normResult && normResult.phonicsCorrected) {
      push(normResult.normalized);
      return candidates;
    }

    const rawSources = [req.spokenText, req.text, req.rawQuestion];
    const expanded = [];
    for (const src of rawSources) {
      if (!src) continue;
      expanded.push(src);
      // Kesme isareti varyantlari: tipografik ’ ‘ -> ' (uret.py metinleri duz kesme ile uretildi)
      if (/[’‘`´]/.test(src)) {
        expanded.push(String(src).replace(/[’‘`´]/g, "'"));
      }
    }
    for (const src of expanded) {
      push(src);
      const cleaned = stripHtmlAndEmojisForKey(src);
      push(cleaned);
      const ellipsisFixed = cleaned.replace(/\.{2,}|…/g, '.').replace(/\s+/g, ' ').trim();
      push(ellipsisFixed);
      const noQuotes = cleaned.replace(/["“”„]/g, '');
      push(noQuotes);
      if (cleaned && !/[.!?]$/.test(cleaned)) {
        push(cleaned + '?');
        push(cleaned + '.');
      }
      if (noQuotes && !/[.!?]$/.test(noQuotes)) {
        push(noQuotes + '?');
        push(noQuotes + '.');
      }
    }
    // Sembol/islem normalizasyonu ile uretilen yeni EMA kayitlari icin
    if (normResult && normResult.normalized) {
      push(normResult.normalized);
    }
    return candidates;
  }

  function resolveRecordedMp3(req, normResult) {
    if (req.policy === 'personal') {
      return null;
    }
    if (req.audioUrl && !state.failedMp3Urls.has(req.audioUrl)) {
      return { url: req.audioUrl, key: null, candidate: null };
    }
    if (req.audioKey) {
      const qUrl = 'sounds/q/' + req.audioKey + '.mp3';
      if (!state.failedMp3Urls.has(qUrl)) {
        return { url: qUrl, key: req.audioKey, candidate: null };
      }
    }
    if (req.mode === 'en' || !state.indexKeys || state.indexKeys.size === 0) {
      return null;
    }

    const candidates = buildCandidateStrings(req, normResult);
    for (const cand of candidates) {
      const key = speechKey(cand);
      if (state.indexKeys.has(key)) {
        const url = EMA_CONFIG.baseDir + '/' + key + '.mp3';
        if (!state.failedMp3Urls.has(url)) {
          return { url, key, candidate: cand };
        }
      }
    }
    // Dogrudan eslesme yoksa kesme isareti takma adlarina bak (Atatürkün -> Atatürk'ün kaydi)
    if (state.aliasMap && state.aliasMap.size > 0) {
      for (const cand of candidates) {
        const target = state.aliasMap.get(speechKey(cand));
        if (target && state.indexKeys.has(target)) {
          const url = EMA_CONFIG.baseDir + '/' + target + '.mp3';
          if (!state.failedMp3Urls.has(url)) {
            state.stats.aliasHits += 1;
            return { url, key: target, candidate: cand, viaAlias: true };
          }
        }
      }
    }
    return null;
  }

  // =========================================================================
  // WEB AUDIO ZINCIRI & RMS/PEAK SES SEVIYESI NORMALIZASYONU
  // =========================================================================
  function ensureAudioGraph() {
    if (!root) return null;
    const AudioCtx = root.AudioContext || root.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!state.audioCtx || state.audioCtx.state === 'closed') {
        state.audioCtx = new AudioCtx();
        state.compressorNode = state.audioCtx.createDynamicsCompressor();
        state.compressorNode.threshold.setValueAtTime(-18, state.audioCtx.currentTime);
        state.compressorNode.knee.setValueAtTime(12, state.audioCtx.currentTime);
        state.compressorNode.ratio.setValueAtTime(3, state.audioCtx.currentTime);
        state.compressorNode.attack.setValueAtTime(0.003, state.audioCtx.currentTime);
        state.compressorNode.release.setValueAtTime(0.2, state.audioCtx.currentTime);

        state.masterGainNode = state.audioCtx.createGain();
        state.masterGainNode.gain.setValueAtTime(getEffectiveVolume('speech', 1.0), state.audioCtx.currentTime);

        state.compressorNode.connect(state.masterGainNode);
        state.masterGainNode.connect(state.audioCtx.destination);
      }
      if (state.masterGainNode && state.audioCtx) {
        state.masterGainNode.gain.setValueAtTime(getEffectiveVolume('speech', 1.0), state.audioCtx.currentTime);
      }
      if (state.audioCtx.state === 'suspended' && typeof state.audioCtx.resume === 'function') {
        state.audioCtx.resume().catch(() => {});
      }
      return state.audioCtx;
    } catch (e) {
      return null;
    }
  }

  function computeNormalizedGain(audioBuffer) {
    if (!audioBuffer || typeof audioBuffer.getChannelData !== 'function') {
      return 1.0;
    }
    const numChannels = audioBuffer.numberOfChannels || 1;
    let sumSq = 0;
    let activeCount = 0;
    let peak = 0;

    for (let ch = 0; ch < numChannels; ch++) {
      const data = audioBuffer.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        const sample = Math.abs(data[i]);
        if (sample > peak) peak = sample;
        if (sample > NORMALIZATION_CONFIG.silenceThreshold) {
          sumSq += sample * sample;
          activeCount += 1;
        }
      }
    }

    if (activeCount === 0 || peak < 0.005) {
      return 1.0;
    }

    const rms = Math.sqrt(sumSq / activeCount);
    const rawGain = NORMALIZATION_CONFIG.targetRms / Math.max(rms, 0.02);
    const maxNoClipGain = NORMALIZATION_CONFIG.maxPeak / Math.max(peak, 0.05);
    return clamp(Math.min(rawGain, maxNoClipGain), NORMALIZATION_CONFIG.minGain, NORMALIZATION_CONFIG.maxGain);
  }

  async function loadAndNormalizeMp3(url) {
    const cached = cacheGet(url);
    if (cached) {
      return { entry: cached, fromCache: true };
    }
    if (typeof fetch !== 'function') {
      return { entry: null, fromCache: false };
    }

    const res = await fetch(url);
    if (!res || !res.ok) {
      throw new Error('MP3 HTTP ' + (res ? res.status : 'error'));
    }
    const arrayBuffer = await res.arrayBuffer();
    const ctx = ensureAudioGraph();

    if (ctx && typeof ctx.decodeAudioData === 'function') {
      const copyBuf = arrayBuffer.slice(0);
      const audioBuffer = await ctx.decodeAudioData(copyBuf);
      const gain = computeNormalizedGain(audioBuffer);
      const entry = {
        url,
        buffer: audioBuffer,
        gain,
        duration: audioBuffer.duration || 0,
        blobUrl: null
      };
      cacheSet(url, entry);
      return { entry, fromCache: false };
    }

    let blobUrl = null;
    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const blob = new Blob([arrayBuffer], { type: 'audio/mpeg' });
      blobUrl = URL.createObjectURL(blob);
    }
    const entry = {
      url,
      buffer: null,
      gain: NORMALIZATION_CONFIG.fallbackHtmlAudioVolume,
      duration: 0,
      blobUrl
    };
    cacheSet(url, entry);
    return { entry, fromCache: false };
  }

  async function preload(input, options) {
    await loadIndex();
    const req = buildRequest(input, options);
    if (req.policy === 'personal') return false;
    const resolved = resolveRecordedMp3(req);
    if (!resolved || !resolved.url) return false;
    try {
      await loadAndNormalizeMp3(resolved.url);
      return true;
    } catch (e) {
      state.failedMp3Urls.add(resolved.url);
      return false;
    }
  }

  // =========================================================================
  // CIHAZ SESI SECIMI (Yabanci / Robotik Ses Engeli Tum Platformlarda Gecerli)
  // =========================================================================
  const TURKISH_VOICE_NAME_HINTS = ['turkish', 'türkçe', 'turkce', 'yelda', 'emel', 'ahmet', 'filiz', 'tolga'];

  function isGenuineTurkishVoice(voice) {
    if (!voice) return false;
    const lang = String(voice.lang || '').toLowerCase().trim();
    const name = String(voice.name || '').toLowerCase();
    if (/^tr([-_]|$)/.test(lang)) return true;
    return TURKISH_VOICE_NAME_HINTS.some((kw) => name.includes(kw));
  }

  function isGenuineEnglishVoice(voice) {
    if (!voice) return false;
    const lang = String(voice.lang || '').toLowerCase().trim();
    const name = String(voice.name || '').toLowerCase();
    if (/^en([-_]|$)/.test(lang)) return true;
    return name.includes('english');
  }

  function scoreTurkishVoice(voice) {
    const name = String(voice.name || '').toLowerCase();
    const lang = String(voice.lang || '').toLowerCase();
    let score = 0;
    if (lang === 'tr-tr' || lang === 'tr_tr') score += 20;
    if (name.includes('natural')) score += 50;
    if (name.includes('online')) score += 40;
    if (name.includes('emel') || name.includes('yelda') || name.includes('filiz') || name.includes('ahmet')) score += 35;
    if (name.includes('google')) score += 25;
    if (name.includes('microsoft')) score += 15;
    if (voice.localService) score += 5;
    return score;
  }

  function selectDeviceVoice(lang) {
    if (!root || !('speechSynthesis' in root) || !root.speechSynthesis) return null;
    try {
      const voices = root.speechSynthesis.getVoices() || [];
      if (!voices.length) return null;
      const isEn = String(lang || '').toLowerCase().startsWith('en');
      if (isEn) {
        const enVoices = voices.filter(isGenuineEnglishVoice);
        if (!enVoices.length) return null;
        return enVoices.find((v) => /natural|online|google|samantha|aria|jenny|zira|david/i.test(v.name || '')) || enVoices[0];
      }
      const trVoices = voices.filter(isGenuineTurkishVoice);
      if (!trVoices.length) return null;
      trVoices.sort((a, b) => scoreTurkishVoice(b) - scoreTurkishVoice(a));
      return trVoices[0];
    } catch (e) {
      return null;
    }
  }

  function waitForVoices(timeoutMs) {
    const ms = typeof timeoutMs === 'number' ? timeoutMs : 280;
    if (!root || !('speechSynthesis' in root) || !root.speechSynthesis) {
      return Promise.resolve([]);
    }
    try {
      const initial = root.speechSynthesis.getVoices() || [];
      if (initial.length > 0) return Promise.resolve(initial);
    } catch (e) {
      return Promise.resolve([]);
    }

    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        try {
          if (typeof root.speechSynthesis.removeEventListener === 'function') {
            root.speechSynthesis.removeEventListener('voiceschanged', onChanged);
          }
        } catch (e) {}
        try {
          resolve(root.speechSynthesis.getVoices() || []);
        } catch (e) {
          resolve([]);
        }
      };
      const onChanged = () => finish();
      try {
        if (typeof root.speechSynthesis.addEventListener === 'function') {
          root.speechSynthesis.addEventListener('voiceschanged', onChanged, { once: true });
        }
      } catch (e) {}
      setTimeout(finish, ms);
    });
  }

  // =========================================================================
  // METIN BOLME (Uzun cihaz TTS metinleri icin)
  // =========================================================================
  function splitTextForDeviceTTS(text, maxLen) {
    const limit = maxLen || 180;
    const str = String(text || '').trim();
    if (!str) return [];
    if (str.length <= limit) return [str];

    const sentences = str.split(/(?<=[.!?…;:,])\s+/);
    const chunks = [];
    let current = '';

    for (const part of sentences) {
      const p = part.trim();
      if (!p) continue;
      if (!current) {
        if (p.length <= limit) {
          current = p;
        } else {
          const words = p.split(/\s+/);
          for (const w of words) {
            if ((current + ' ' + w).trim().length <= limit) {
              current = (current + ' ' + w).trim();
            } else {
              if (current) chunks.push(current);
              current = w;
            }
          }
        }
      } else if ((current + ' ' + p).length <= limit) {
        current = current + ' ' + p;
      } else {
        chunks.push(current);
        current = p.length <= limit ? p : '';
        if (!current) {
          const words = p.split(/\s+/);
          for (const w of words) {
            if ((current + ' ' + w).trim().length <= limit) {
              current = (current + ' ' + w).trim();
            } else {
              if (current) chunks.push(current);
              current = w;
            }
          }
        }
      }
    }
    if (current) chunks.push(current);
    return chunks.length ? chunks : [str.slice(0, limit)];
  }

  // =========================================================================
  // AKTIF SESI TEMIZLEME & KESME (INTERRUPT / STOP)
  // =========================================================================
  function clearActivePlayback() {
    if (state.activeWatchdogTimer) {
      clearTimeout(state.activeWatchdogTimer);
      state.activeWatchdogTimer = null;
    }
    const finishGap = state.finishQueueGap;
    if (finishGap) finishGap();
    const cancelPlayback = state.cancelActivePlayback;
    state.cancelActivePlayback = null;
    if (state.activeBufferSource) {
      try {
        state.activeBufferSource.onended = null;
        state.activeBufferSource.stop(0);
        state.activeBufferSource.disconnect();
      } catch (e) {}
      state.activeBufferSource = null;
    }
    if (state.activeHtmlAudio) {
      try {
        state.activeHtmlAudio.onended = null;
        state.activeHtmlAudio.onerror = null;
        state.activeHtmlAudio.pause();
        state.activeHtmlAudio.currentTime = 0;
      } catch (e) {}
      state.activeHtmlAudio = null;
    }
    if (state.activeUtterance) {
      try {
        state.activeUtterance.onend = null;
        state.activeUtterance.onerror = null;
      } catch (e) {}
      state.activeUtterance = null;
    }
    if (cancelPlayback) cancelPlayback();
    if (root && 'speechSynthesis' in root && root.speechSynthesis) {
      try {
        root.speechSynthesis.cancel();
      } catch (e) {}
    }
  }

  // =========================================================================
  // MOTOR DISI KONUSMA SESLERI (Sunucu anonslari) - TEK KONUSMA KANALI KURALI
  // Konusma kanalinda ayni anda tek ses calar: en son baslayan konusur.
  // =========================================================================
  function stopExternalSpeech(reason) {
    const ext = state.externalSpeech;
    if (!ext) return false;
    state.externalSpeech = null;
    try { if (typeof ext.stop === 'function') ext.stop(); } catch (e) {}
    state.stats.externalSpeechStops += 1;
    logEvent('external_speech_stop', { id: ext.id || null, reason: reason || 'stop' });
    return true;
  }

  function claimExternalSpeech(handle) {
    const h = handle || {};
    // Once Moli'nin devam eden konusmasini ve onceki anonsu kes
    interrupt('external_speech');
    state.externalSpeech = { id: h.id || 'external', stop: typeof h.stop === 'function' ? h.stop : null };
    logEvent('external_speech_claim', { id: state.externalSpeech.id });
    return state.externalSpeech.id;
  }

  function releaseExternalSpeech(id) {
    if (state.externalSpeech && (!id || state.externalSpeech.id === id)) {
      state.externalSpeech = null;
      logEvent('external_speech_release', { id: id || null });
    }
  }

  function interrupt(reason) {
    state.playbackToken += 1;
    state.stats.interruptions += 1;
    if (reason !== 'external_speech') {
      stopExternalSpeech(reason);
    } else if (state.externalSpeech) {
      stopExternalSpeech('replaced_by_external');
    }
    const pending = state.queue.splice(0, state.queue.length);
    clearActivePlayback();
    state.isProcessingQueue = false;
    setSpeechDucking(false);
    pending.forEach((item) => {
      const res = { ok: false, source: 'interrupted', reason: reason || 'interrupt' };
      if (typeof item.onEnd === 'function') {
        try { item.onEnd(res); } catch (e) {}
      }
      if (typeof item.resolve === 'function') {
        item.resolve(res);
      }
    });
    logEvent('interrupt', { reason: reason || 'interrupt', droppedQueue: pending.length });
    emitStateChange({ type: 'interrupt', reason: reason || 'interrupt' });
  }

  function stop() {
    interrupt('stop');
  }

  // =========================================================================
  // OYNATMA ADIMLARI (MP3 -> Cihaz Sesi)
  // =========================================================================
  async function playCachedEntryViaWebAudio(entry, token) {
    if (token !== state.playbackToken) {
      return { ok: false, source: 'interrupted' };
    }
    const ctx = ensureAudioGraph();
    if (!ctx || !entry || !entry.buffer || !state.compressorNode) {
      throw new Error('WebAudio unavailable');
    }
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      try {
        await Promise.race([
          ctx.resume(),
          new Promise((r) => setTimeout(r, 160))
        ]);
      } catch (e) {}
    }
    if (token !== state.playbackToken) {
      return { ok: false, source: 'interrupted' };
    }
    if (ctx.state !== 'running') {
      throw new Error('AudioContext suspended');
    }

    return new Promise((resolve, reject) => {
      try {
        if (state.masterGainNode) {
          state.masterGainNode.gain.setValueAtTime(getEffectiveVolume('speech', 1.0), ctx.currentTime);
        }
        const source = ctx.createBufferSource();
        source.buffer = entry.buffer;
        const clipGain = ctx.createGain();
        clipGain.gain.setValueAtTime(entry.gain || 1.0, ctx.currentTime);
        source.connect(clipGain);
        clipGain.connect(state.compressorNode);

        state.activeBufferSource = source;
        let settled = false;
        const finish = (result) => {
          if (settled) return;
          settled = true;
          state.cancelActivePlayback = null;
          if (state.activeWatchdogTimer) {
            clearTimeout(state.activeWatchdogTimer);
            state.activeWatchdogTimer = null;
          }
          if (state.activeBufferSource === source) {
            state.activeBufferSource = null;
          }
          try { source.disconnect(); clipGain.disconnect(); } catch (e) {}
          resolve(result);
        };

        state.cancelActivePlayback = () => finish({ ok: false, source: 'interrupted' });
        source.onended = () => {
          if (token !== state.playbackToken) {
            finish({ ok: false, source: 'interrupted' });
          } else {
            finish({ ok: true, source: 'mp3', url: entry.url, gain: entry.gain });
          }
        };

        const watchdogMs = Math.max(4000, Math.ceil((entry.duration || 5) * 1000) + 2500);
        state.activeWatchdogTimer = setTimeout(() => {
          if (token === state.playbackToken && !settled) {
            logEvent('mp3_watchdog_timeout', { url: entry.url });
            try { source.stop(0); } catch (e) {}
            finish({ ok: false, source: 'mp3-timeout', url: entry.url });
          }
        }, watchdogMs);

        source.start(0);
      } catch (err) {
        reject(err);
      }
    });
  }

  function playViaHtmlAudio(srcUrl, volume, token) {
    return new Promise((resolve, reject) => {
      if (token !== state.playbackToken) {
        resolve({ ok: false, source: 'interrupted' });
        return;
      }
      if (!root || typeof root.Audio !== 'function') {
        reject(new Error('Audio element unavailable'));
        return;
      }
      try {
        const el = new root.Audio(srcUrl);
        el.preload = 'auto';
        el.volume = getEffectiveVolume('speech', volume);
        state.activeHtmlAudio = el;
        let settled = false;
        const finish = (ok, err) => {
          if (settled) return;
          settled = true;
          state.cancelActivePlayback = null;
          if (state.activeWatchdogTimer) {
            clearTimeout(state.activeWatchdogTimer);
            state.activeWatchdogTimer = null;
          }
          if (state.activeHtmlAudio === el) {
            state.activeHtmlAudio = null;
          }
          if (token !== state.playbackToken) resolve({ ok: false, source: 'interrupted' });
          else if (ok) resolve({ ok: true, source: 'mp3', url: srcUrl, gain: el.volume });
          else reject(err || new Error('HTMLAudio playback failed'));
        };

        state.cancelActivePlayback = () => finish(false);
        el.onended = () => finish(true);
        el.onerror = () => finish(false, new Error('HTMLAudio error: ' + srcUrl));

        state.activeWatchdogTimer = setTimeout(() => {
          if (token === state.playbackToken && !settled) {
            try { el.pause(); } catch (e) {}
            finish(false, new Error('HTMLAudio timeout'));
          }
        }, 12000);

        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch((err) => finish(false, err));
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  async function playDeviceSpeech(normalizedText, lang, token, policy) {
    const isPersonal = policy === 'personal';
    const loggedText = isPersonal ? '[PERSONAL_REDACTED]' : normalizedText;

    if (token !== state.playbackToken) {
      return { ok: false, source: 'interrupted' };
    }
    if (!normalizedText) {
      return { ok: false, source: 'empty' };
    }
    if (!root || !('speechSynthesis' in root) || !root.speechSynthesis || typeof root.SpeechSynthesisUtterance !== 'function') {
      return { ok: false, source: 'skipped-no-tts', reason: 'speechSynthesis_unavailable' };
    }

    await waitForVoices(280);
    if (token !== state.playbackToken) {
      return { ok: false, source: 'interrupted' };
    }

    const isEn = String(lang || '').toLowerCase().startsWith('en');
    const matchedVoice = selectDeviceVoice(isEn ? 'en-US' : 'tr-TR');

    // KESIN KURAL: Turkce ses yoksa yabanci/robotik sese ASLA dusme (tum OS'lerde!)
    if (!isEn && !matchedVoice) {
      state.stats.noTurkishVoiceSkips += 1;
      state.stats.lastSource = 'skipped-no-voice';
      state.stats.lastLanguage = 'tr-TR';
      logEvent('no_turkish_voice_skip', { text: loggedText, policy });
      return { ok: false, source: 'skipped-no-voice', reason: 'no_turkish_device_voice' };
    }

    if (isEn && !matchedVoice) {
      state.stats.noEnglishVoiceSkips += 1;
      state.stats.lastSource = 'skipped-no-voice';
      state.stats.lastLanguage = 'en-US';
      logEvent('no_english_voice_skip', { text: loggedText, policy });
      return { ok: false, source: 'skipped-no-voice', reason: 'no_english_device_voice' };
    }

    const effectiveVol = getEffectiveVolume('speech', NORMALIZATION_CONFIG.deviceTtsVolume);
    const chunks = splitTextForDeviceTTS(normalizedText, 180);
    for (let i = 0; i < chunks.length; i++) {
      if (token !== state.playbackToken) {
        return { ok: false, source: 'interrupted' };
      }
      const chunk = chunks[i];
      const played = await new Promise((resolve) => {
        let utterance;
        let settled = false;
        const finish = (ok) => {
          if (settled) return;
          settled = true;
          state.cancelActivePlayback = null;
          if (state.activeWatchdogTimer) {
            clearTimeout(state.activeWatchdogTimer);
            state.activeWatchdogTimer = null;
          }
          if (state.activeUtterance === utterance) state.activeUtterance = null;
          resolve(ok);
        };

        try {
          if (i === 0) {
            root.speechSynthesis.cancel();
            if (root.speechSynthesis.paused && typeof root.speechSynthesis.resume === 'function') {
              root.speechSynthesis.resume();
            }
          }
          utterance = new root.SpeechSynthesisUtterance(chunk);
          utterance.voice = matchedVoice;
          utterance.lang = matchedVoice.lang || (isEn ? 'en-US' : 'tr-TR');
          utterance.rate = isEn ? 0.88 : 0.94;
          utterance.pitch = 1.03;
          utterance.volume = effectiveVol;
          state.activeUtterance = utterance;
          state.cancelActivePlayback = () => finish(false);

          utterance.onend = () => finish(true);
          utterance.onerror = () => finish(false);

          const watchdogMs = Math.max(4000, chunk.length * 110 + 2500);
          state.activeWatchdogTimer = setTimeout(() => {
            if (token === state.playbackToken && !settled) {
              logEvent('tts_watchdog_timeout', { chunk: isPersonal ? '[PERSONAL_REDACTED]' : chunk });
              finish(false);
              try { root.speechSynthesis.cancel(); } catch (e) {}
            }
          }, watchdogMs);

          root.speechSynthesis.speak(utterance);
        } catch (err) {
          finish(false);
        }
      });

      if (token !== state.playbackToken) return { ok: false, source: 'interrupted' };
      if (!played) {
        state.stats.errors += 1;
        state.stats.lastSource = 'device-tts-error';
        logEvent('device_tts_error', { lang, voice: matchedVoice.name, policy });
        return { ok: false, source: 'device-tts-error' };
      }
    }

    if (token !== state.playbackToken) {
      return { ok: false, source: 'interrupted' };
    }

    state.stats.deviceTtsHits += 1;
    if (isPersonal) state.stats.personalSpeechCount += 1;
    state.stats.lastSource = isPersonal ? 'personal-device-tts' : 'device-tts';
    state.stats.lastLanguage = isEn ? 'en-US' : 'tr-TR';
    state.stats.lastGain = effectiveVol;
    logEvent('device_tts_played', {
      lang: state.stats.lastLanguage,
      voice: matchedVoice.name,
      policy,
      text: loggedText
    });
    return {
      ok: true,
      source: isPersonal ? 'personal-device-tts' : 'device-tts',
      voice: matchedVoice.name,
      normalizedText: isPersonal ? '[PERSONAL_REDACTED]' : normalizedText,
      policy
    };
  }

  async function executeSingleItem(item, token) {
    const req = item.request;
    const isPersonal = req.policy === 'personal';
    const normResult = normalizer
      ? normalizer.normalize(req.spokenText || req.text || req.rawQuestion || '', {
          mode: req.mode,
          stripTurkishGloss: Boolean(req.stripTurkishGloss)
        })
      : {
          raw: req.spokenText || req.text || '',
          normalized: String(req.spokenText || req.text || '').trim(),
          lang: req.mode === 'en' ? 'en-US' : 'tr-TR',
          mode: req.mode || 'tr'
        };

    state.stats.lastPolicy = req.policy;
    state.stats.lastNormalizedText = isPersonal ? '[PERSONAL_REDACTED]' : normResult.normalized;
    state.stats.lastLanguage = normResult.lang;

    if (!isChannelAudible('speech')) {
      state.stats.mutedSkips += 1;
      state.stats.lastSource = 'skipped-muted';
      logEvent('muted_skip', {
        text: isPersonal ? '[PERSONAL_REDACTED]' : normResult.normalized,
        masterMuted: isMuted(),
        speechChannelMuted: state.channels.speech.muted
      });
      return {
        ok: false,
        source: 'skipped-muted',
        normalizedText: isPersonal ? '[PERSONAL_REDACTED]' : normResult.normalized
      };
    }

    // Kisisel metinlerde arsiv kesinlikle sorgulanmaz
    if (state.externalSpeech) {
      // Sirada bekleyen Moli konusmasi baslarken calan anons varsa ust uste binmesin
      stopExternalSpeech('speech_start');
    }
    if (!isPersonal) {
      await loadIndex();
      if (token !== state.playbackToken) {
        return { ok: false, source: 'interrupted' };
      }

      // 1) ONCELIK: HAZIR MP3 KAYITLARI
      const mp3Match = resolveRecordedMp3(req, normResult);
      if (mp3Match && mp3Match.url) {
        try {
          const { entry, fromCache } = await loadAndNormalizeMp3(mp3Match.url);
          if (token !== state.playbackToken) {
            return { ok: false, source: 'interrupted' };
          }
          if (fromCache) {
            state.stats.cacheHits += 1;
          }
          if (entry && entry.buffer) {
            try {
              const playRes = await playCachedEntryViaWebAudio(entry, token);
              if (playRes.ok) {
                state.stats.mp3Hits += 1;
                state.stats.lastSource = fromCache ? 'mp3-cache' : 'mp3';
                state.stats.lastUrl = mp3Match.url;
                state.stats.lastKey = mp3Match.key;
                state.stats.lastGain = entry.gain;
                logEvent('mp3_played', { url: mp3Match.url, key: mp3Match.key, fromCache, gain: entry.gain });
                return Object.assign({}, playRes, { fromCache, key: mp3Match.key });
              }
              if (playRes.source === 'interrupted') return playRes;
            } catch (webAudioErr) {
              // AudioContext suspended/blocked ise HTMLAudio yedeğine gec
              const fallbackSrc = entry.blobUrl || mp3Match.url;
              const htmlRes = await playViaHtmlAudio(fallbackSrc, NORMALIZATION_CONFIG.fallbackHtmlAudioVolume, token);
              if (htmlRes.ok) {
                state.stats.mp3Hits += 1;
                state.stats.lastSource = fromCache ? 'mp3-cache' : 'mp3';
                state.stats.lastUrl = mp3Match.url;
                state.stats.lastKey = mp3Match.key;
                state.stats.lastGain = htmlRes.gain;
                logEvent('mp3_html_fallback_played', { url: mp3Match.url, key: mp3Match.key, fromCache });
                return Object.assign({}, htmlRes, { fromCache, key: mp3Match.key });
              }
            }
          } else {
            const fallbackSrc = (entry && entry.blobUrl) ? entry.blobUrl : mp3Match.url;
            const vol = (entry && entry.gain) ? entry.gain : NORMALIZATION_CONFIG.fallbackHtmlAudioVolume;
            const htmlRes = await playViaHtmlAudio(fallbackSrc, vol, token);
            if (htmlRes.ok) {
              state.stats.mp3Hits += 1;
              state.stats.lastSource = fromCache ? 'mp3-cache' : 'mp3';
              state.stats.lastUrl = mp3Match.url;
              state.stats.lastKey = mp3Match.key;
              state.stats.lastGain = vol;
              logEvent('mp3_html_played', { url: mp3Match.url, key: mp3Match.key, fromCache });
              return Object.assign({}, htmlRes, { fromCache, key: mp3Match.key });
            }
          }
        } catch (err) {
          state.stats.errors += 1;
          // Autoplay engeli (NotAllowedError) nedeniyle dosya bozuk degildir; kalici kara listeye alma
          const msg = err && err.message ? err.message : String(err);
          if (!/NotAllowedError|play\(\) failed because the user didn't interact/i.test(msg)) {
            state.failedMp3Urls.add(mp3Match.url);
          }
          logEvent('mp3_failed', { url: mp3Match.url, message: msg });
        }
      }
    }

    if (token !== state.playbackToken) {
      return { ok: false, source: 'interrupted' };
    }

    // 2) ONCELIK: UYGUN DILDE CIHAZ SESI (Turkce yoksa asla robotik yabanci ses yok)
    return playDeviceSpeech(normResult.normalized, normResult.lang, token, req.policy);
  }

  // =========================================================================
  // KUYRUK YONETIMI
  // =========================================================================
  async function processQueue(token) {
    if (state.isProcessingQueue) return;
    state.isProcessingQueue = true;

    try {
      while (state.queue.length > 0 && token === state.playbackToken) {
        const item = state.queue.shift();
        if (isChannelAudible('speech')) {
          setSpeechDucking(true);
        }
        emitStateChange({ type: 'start', request: item.request });
        let result;
        try {
          result = await executeSingleItem(item, token);
        } catch (err) {
          state.stats.errors += 1;
          state.stats.lastSource = 'speech-error';
          logEvent('speech_error', { policy: item.request.policy });
          result = { ok: false, source: 'speech-error' };
        }
        if (typeof item.onEnd === 'function') {
          try { item.onEnd(result); } catch (e) {}
        }
        if (typeof item.resolve === 'function') {
          item.resolve(result);
        }
        emitStateChange({ type: 'end', result });

        if (state.queue.length > 0 && token === state.playbackToken && isChannelAudible('speech')) {
          await new Promise((resolve) => {
            const finishGap = () => {
              clearTimeout(state.queueGapTimer);
              state.queueGapTimer = null;
              state.finishQueueGap = null;
              resolve();
            };
            state.finishQueueGap = finishGap;
            state.queueGapTimer = setTimeout(finishGap, QUEUE_CONFIG.gapMs);
          });
        }
      }
    } finally {
      if (token === state.playbackToken) {
        state.isProcessingQueue = false;
        setSpeechDucking(false);
      }
    }
  }

  function buildRequest(input, options) {
    const opts = options || {};
    const rawObj = (input && typeof input === 'object') ? input : null;
    const rawText = rawObj
      ? (rawObj.text != null ? String(rawObj.text) : (rawObj.question != null ? String(rawObj.question) : ''))
      : (input == null ? '' : String(input));
    const spokenText = rawObj && rawObj.spokenText != null ? String(rawObj.spokenText) : '';
    const rawQuestion = rawObj
      ? (rawObj.rawQuestion != null ? String(rawObj.rawQuestion) : (rawObj.question != null ? String(rawObj.question) : ''))
      : '';

    const resolvedMode = (rawObj && rawObj.mode) || opts.mode || detectModeFromContext({
      gameType: (rawObj && rawObj.gameType) || opts.gameType,
      subject: (rawObj && rawObj.subject) || opts.subject,
      grade: (rawObj && rawObj.grade) || opts.grade,
      lang: (rawObj && rawObj.lang) || opts.lang,
      text: spokenText || rawText
    });

    const policyRaw = (rawObj && rawObj.policy) || opts.policy || 'static';
    const policy = (policyRaw === 'personal' || policyRaw === 'dynamic') ? policyRaw : 'static';

    return {
      text: rawText,
      spokenText,
      rawQuestion,
      audioKey: (rawObj && rawObj.audioKey) || opts.audioKey || null,
      audioUrl: (rawObj && rawObj.audioUrl) || opts.audioUrl || null,
      mode: resolvedMode,
      policy,
      grade: rawObj && rawObj.grade != null ? rawObj.grade : opts.grade,
      stripTurkishGloss: Boolean((rawObj && rawObj.stripTurkishGloss) || opts.stripTurkishGloss),
      questionId: (rawObj && rawObj.questionId) || opts.questionId || null
    };
  }

  function speak(input, options) {
    const opts = options || {};
    const req = buildRequest(input, opts);
    const shouldEnqueue = Boolean(opts.enqueue) || opts.interrupt === false;

    if (opts.recordForRepeat !== false && req.policy !== 'personal') {
      state.lastReplayableRequest = Object.assign({}, req);
    }

    if (!shouldEnqueue) {
      interrupt('new_speech');
    } else if (state.queue.length >= QUEUE_CONFIG.maxQueueSize) {
      const dropped = state.queue.shift();
      if (dropped && typeof dropped.resolve === 'function') {
        dropped.resolve({ ok: false, source: 'dropped-queue-full' });
      }
    }

    const token = state.playbackToken;
    return new Promise((resolve) => {
      state.queue.push({
        request: req,
        onEnd: typeof opts.onEnd === 'function' ? opts.onEnd : null,
        resolve
      });
      processQueue(token);
    });
  }

  function speakDynamic(input, options) {
    return speak(input, Object.assign({}, options, { policy: 'dynamic' }));
  }

  function speakPersonal(input, options) {
    return speak(input, Object.assign({}, options, { policy: 'personal', recordForRepeat: false }));
  }

  function enqueue(input, options) {
    return speak(input, Object.assign({}, options, { interrupt: false, enqueue: true }));
  }

  function repeat(overrideOptions) {
    if (!state.lastReplayableRequest) {
      const res = { ok: false, source: 'no-replay-target' };
      if (overrideOptions && typeof overrideOptions.onEnd === 'function') {
        try { overrideOptions.onEnd(res); } catch (e) {}
      }
      return Promise.resolve(res);
    }
    const opts = Object.assign({}, overrideOptions, { interrupt: true, enqueue: false });
    return speak(state.lastReplayableRequest, opts);
  }

  function speakQuestion(questionData, options) {
    const opts = options || {};
    const q = questionData || {};
    const mode = opts.mode || q.mode || detectModeFromContext({
      gameType: opts.gameType || q.gameType,
      subject: opts.subject || q.subject,
      grade: opts.grade != null ? opts.grade : q.grade,
      lang: opts.lang || q.lang,
      text: q.spokenText || q.question || q.text || ''
    });

    const policy = opts.policy || q.policy || (q.isCustom ? 'personal' : 'static');
    const req = {
      text: q.spokenText || q.question || q.text || '',
      spokenText: q.spokenText || '',
      rawQuestion: q.question || q.text || '',
      audioKey: q.audioKey || opts.audioKey || null,
      audioUrl: q.audioUrl || opts.audioUrl || null,
      mode,
      policy,
      grade: q.grade != null ? q.grade : opts.grade,
      questionId: q.questionId || opts.questionId || null
    };

    const sig = req.questionId || (req.rawQuestion + '||' + req.spokenText + '||' + req.audioKey);
    if (opts.isManual && state.lastQuestionSignature === sig && state.lastReplayableRequest && policy !== 'personal') {
      return repeat(opts);
    }
    state.lastQuestionSignature = sig;
    return speak(req, Object.assign({}, opts, {
      interrupt: true,
      enqueue: false,
      recordForRepeat: policy !== 'personal'
    }));
  }

  // =========================================================================
  // PILOT KAPSAM YONETIMI (Tum Platform Aktif) & TANILAMA
  // =========================================================================
  function isPilotGame(gameType) {
    if (!PILOT_CONFIG.pilotMode) return true;
    return PILOT_CONFIG.pilotGames.has(String(gameType || ''));
  }

  function setPilotGames(gameIds) {
    PILOT_CONFIG.pilotGames = new Set(Array.isArray(gameIds) ? gameIds : []);
  }

  function setMasterVolume(vol) {
    const v = clamp(Number(vol), 0, 1);
    if (!Number.isFinite(v)) return state.masterVolume;
    state.masterVolume = v;
    if (state.masterGainNode && state.audioCtx) {
      try {
        state.masterGainNode.gain.setValueAtTime(getEffectiveVolume('speech', 1.0), state.audioCtx.currentTime);
      } catch (e) {}
    }
    if (state.activeHtmlAudio) {
      try {
        state.activeHtmlAudio.volume = getEffectiveVolume('speech', NORMALIZATION_CONFIG.fallbackHtmlAudioVolume);
      } catch (e) {}
    }
    dispatchDomEvent('moli:channelchange', {
      channel: 'master',
      masterVolume: v,
      channels: getAllChannels(),
      masterMuted: isMuted()
    });
    return state.masterVolume;
  }

  function subscribe(fn) {
    if (typeof fn === 'function') state.listeners.add(fn);
    return () => state.listeners.delete(fn);
  }

  function getDiagnostics() {
    return {
      emaConfig: EMA_CONFIG,
      pilotMode: PILOT_CONFIG.pilotMode,
      muted: isMuted(),
      masterVolume: state.masterVolume,
      channels: getAllChannels(),
      isSpeechActive: state.isSpeechActive,
      bgmMultiplier: getBgmMultiplier(),
      indexLoaded: state.indexLoaded,
      indexCount: state.indexKeys.size,
      cacheSize: state.cache.size,
      failedUrlCount: state.failedMp3Urls.size,
      queueLength: state.queue.length,
      hasReplayTarget: Boolean(state.lastReplayableRequest),
      stats: Object.assign({}, state.stats),
      events: state.events.slice()
    };
  }

  if (root && typeof root.document !== 'undefined') {
    try {
      root.document.addEventListener('visibilitychange', () => {
        if (root.document.hidden) {
          interrupt('document_hidden');
        }
      });
    } catch (e) {}
  }

  return {
    EMA_CONFIG,
    NORMALIZATION_CONFIG,
    QUEUE_CONFIG,
    normalizeKeyText,
    cyrb53,
    speechKey,
    detectModeFromContext,
    loadIndex,
    setIndexKeys,
    setAliasMap,
    claimExternalSpeech,
    releaseExternalSpeech,
    resolveRecordedMp3,
    computeNormalizedGain,
    preload,
    clearCache,
    selectDeviceVoice,
    speak,
    speakDynamic,
    speakPersonal,
    enqueue,
    repeat,
    speakQuestion,
    interrupt,
    stop,
    isMuted,
    setMuted,
    toggleMute,
    syncMuteFromHost,
    setMasterVolume,
    getChannelState,
    getAllChannels,
    setChannelMuted,
    toggleChannel,
    setChannelVolume,
    isChannelAudible,
    getEffectiveVolume,
    getBgmMultiplier,
    isPilotGame,
    setPilotGames,
    subscribe,
    getDiagnostics
  };
});
