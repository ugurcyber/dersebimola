/**
 * ==========================================================================
 * DERSE Bİ' MOLA - BAĞIMSIZ HAREKETLİ SINIF AKVARYUMU & BALIK EVRİMİ
 * (aquarium_game.js)
 * - app.js ve mevcut oyun dosyalarına KESİNLİKLE dokunmaz.
 * - Popüler Oyunlar vitrinine ve Öğretmen Araçları/Menüye "🐠 Sınıf Akvaryumu"
 *   giriş kartı/butonu ekler.
 * - Tam ekran (#moli-aquarium-modal, position: fixed; inset: 0; z-index: 99999;)
 *   canlı su altı sahnesi, requestAnimationFrame yüzme fiziği, öğrenci fotoğraflı
 *   ve isimli balıklar, 5 seviyeli balık evrimi, sağ yoklama/yönetim paneli,
 *   Web Audio su kabarcığı sesi ve sağ alt yuvarlak sayaç (03:00) içerir.
 * ==========================================================================
 */
(function () {
  'use strict';

  const MODAL_ID = 'moli-aquarium-modal';
  const STYLE_ID = 'moli-aquarium-styles';
  const STORAGE_KEY_AQUARIUM = 'moli_aquarium_data_v1';
  const STORAGE_KEY_PICKER_LIST = 'moli_student_picker_list_v1';

  const DEFAULT_STUDENTS = [
    'Ahmet Yılmaz',
    'Zeynep Kaya',
    'Mustafa Demir',
    'Elif Çelik',
    'Mehmet Şahin',
    'Defne Yıldız',
    'Kerem Öztürk',
    'Ayşe Aydın',
    'Ömer Özdemir',
    'Azra Arslan'
  ];

  const AVATAR_COLORS = [
    ['#38BDF8', '#0284C7'],
    ['#FB923C', '#EA580C'],
    ['#34D399', '#059669'],
    ['#A78BFA', '#7C3AED'],
    ['#F472B6', '#DB2777'],
    ['#FBBF24', '#D97706'],
    ['#2DD4BF', '#0D9488'],
    ['#60A5FA', '#2563EB']
  ];

  const EVOLUTION_LEVELS = [
    { level: 1, minFeeds: 0, maxFeeds: 2, name: 'Yumurta ve Larva', icon: '🫧', width: 88, height: 64, stars: '⭐' },
    { level: 2, minFeeds: 3, maxFeeds: 5, name: 'Yavru Palyaço Balığı', icon: '🐠', width: 118, height: 80, stars: '⭐⭐' },
    { level: 3, minFeeds: 6, maxFeeds: 9, name: 'Parlak Melek Balığı', icon: '🐡', width: 138, height: 98, stars: '⭐⭐⭐' },
    { level: 4, minFeeds: 10, maxFeeds: 14, name: 'Altın Taçlı Kral Balık', icon: '👑', width: 162, height: 112, stars: '⭐⭐⭐⭐' },
    { level: 5, minFeeds: 15, maxFeeds: 99999, name: 'Efsanevi Yunus Yıldızı', icon: '🐬', width: 192, height: 126, stars: '🌟🌟🌟🌟🌟' }
  ];

  // Aynı konumlar çizim ve derin rota tarafından kullanılır.
  const REEF_ROCKS = [[166,241,1.87],[520,249,.82],[1090,244,2.06],[1354,250,.76]];

  const state = {
    isOpen: false,
    panelOpen: false,
    students: [],
    archivedStudents: [],
    linkedRoster: false,
    trackerOrder: "roster",
    trackerQuery: "",
    waitingFish: new Set(), // Yalnızca açık Akvaryum oturumunda; kaydedilmez.
    fishDrag: null,
    fishBodies: new Map(), // id -> physics state
    foods: [], // { id, targetId, x, y, targetY, speed, color, el }
    particles: [],
    rafId: null,
    lastFrameAt: 0,
    settings: {
      waterSound: false,
      rewardSound: true,
      showNames: true,
      motionMode: 'fun' // 'calm' | 'fun'
    },
    timer: {
      totalSeconds: 180, // 03:00
      remainingSeconds: 180,
      running: false,
      intervalId: null
    },
    waterAudio: {
      ctx: null,
      masterGain: null,
      noiseNode: null,
      bubbleTimer: null,
      active: false
    },
    photoTargetId: null,
    toastTimer: null,
    foodSeq: 1
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getInitials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'Ö';
    if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase('tr-TR');
    return (parts[0][0] + parts[parts.length - 1][0]).toLocaleUpperCase('tr-TR');
  }

  function getShortName(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 1) return String(name || '').trim();
    return `${parts[0]} ${parts[1][0]}.`;
  }

  function getLevelInfo(feeds) {
    const count = Math.max(0, Number(feeds) || 0);
    for (let i = EVOLUTION_LEVELS.length - 1; i >= 0; i--) {
      if (count >= EVOLUTION_LEVELS[i].minFeeds) {
        return EVOLUTION_LEVELS[i];
      }
    }
    return EVOLUTION_LEVELS[0];
  }

  function growthDisplay(feeds) {
    if (feeds < 3) {
      return feeds < 1
        ? { name: 'Yumurta', badge: '🫧 Yumurta' }
        : { name: 'Larva', badge: '🫧 Larva' };
    }
    const level = getLevelInfo(feeds);
    return { name: level.name, badge: level.level === 2 ? '🐠 Yavru' : `${level.icon} S${level.level}` };
  }

  function fishSize(feeds) {
    const stage = getLevelInfo(feeds);
    const next = EVOLUTION_LEVELS[stage.level];
    const scale = next ? (feeds - stage.minFeeds) / (next.minFeeds - stage.minFeeds) * 0.60 : 0;
    return {
      width: Math.round(stage.width + (next ? (next.width - stage.width) * scale : 0)),
      height: Math.round(stage.height + (next ? (next.height - stage.height) * scale : 0))
    };
  }

  function pendingRewards(student) {
    return Math.max(0, getLevelInfo(student.feeds).level - 1 - (student.claimedRewards || 0));
  }

  function makeId(name, idx) {
    const slug = String(name || 'ogr')
      .toLocaleLowerCase('tr-TR')
      .replace(/[^a-z0-9çğıöşü]+/gi, '_')
      .slice(0, 24);
    return `fish_${idx}_${slug}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function loadStudentsData() {
    let savedStudents = null;
    let savedArchive = [];
    let savedSettings = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY_AQUARIUM);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.students)) {
          savedStudents = parsed.students;
        }
        if (parsed && Array.isArray(parsed.archivedStudents)) savedArchive = parsed.archivedStudents;
        if (parsed && parsed.settings) {
          savedSettings = parsed.settings;
        }
      }
    } catch (e) {}

    if (savedSettings) {
      state.settings.rewardSound = savedSettings.rewardSound !== false;
      state.settings.showNames = savedSettings.showNames !== false;
      state.settings.motionMode = savedSettings.motionMode === 'calm' ? 'calm' : 'fun';
    }

    // null: henüz sınıf listesi kaydedilmemiş; []: bilinçli kaydedilmiş boş liste.
    let pickerNames = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PICKER_LIST);
      if (raw !== null) {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) pickerNames = list.filter((name) => typeof name === 'string')
          .map((name) => name.trim().replace(/\s+/g, ' ')).filter(Boolean);
      }
    } catch (e) {}

    const keyFor = (name) => name.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');
    const newStudent = (name, idx, feeds = 0) => ({
      id: makeId(name, idx), name, feeds, present: true, photo: '', colorIdx: idx % AVATAR_COLORS.length
    });
    const normalizeStudent = (st, idx) => ({
      id: st.id || makeId(st.name, idx),
      name: st.name.trim(),
      feeds: Math.max(0, parseInt(st.feeds, 10) || 0),
      claimedRewards: Math.min(Math.max(0, parseInt(st.claimedRewards, 10) || 0), EVOLUTION_LEVELS.length - 1),
      present: st.present !== false,
      photo: typeof st.photo === 'string' ? st.photo : '',
      colorIdx: typeof st.colorIdx === 'number' ? st.colorIdx : (idx % AVATAR_COLORS.length)
    });
    const valid = (st) => st && typeof st.name === 'string' && st.name.trim();
    const active = (savedStudents || []).filter(valid).map(normalizeStudent);
    const archive = savedArchive.filter(valid).map(normalizeStudent);
    state.linkedRoster = pickerNames !== null;

    if (state.linkedRoster) {
      const byName = new Map();
      [...archive, ...active].forEach((st) => { byName.set(keyFor(st.name), st); });
      const next = new Map();
      pickerNames.forEach((name) => {
        const key = keyFor(name);
        if (next.has(key)) return;
        const existing = byName.get(key);
        next.set(key, existing ? { ...existing, name } : newStudent(name, next.size));
      });
      state.students = Array.from(next.values());
      // Yeni listeyle ekranda gösterilmez; tekrar listeye alınırsa yerel fotoğraf/yem geri gelir.
      state.archivedStudents = Array.from(byName).filter(([key, st]) =>
        !next.has(key) && (st.photo || st.feeds || !st.present)).map(([, st]) => st);
    } else {
      state.students = savedStudents === null
        ? DEFAULT_STUDENTS.map((name, idx) => newStudent(name, idx, idx % 4 === 0 ? 3 : 0))
        : active;
      state.archivedStudents = archive;
    }
    saveStudentsData();
  }

  function saveStudentsData() {
    try {
      const payload = {
        students: state.students,
        archivedStudents: state.archivedStudents,
        settings: {
          rewardSound: state.settings.rewardSound,
          showNames: state.settings.showNames,
          motionMode: state.settings.motionMode
        }
      };
      localStorage.setItem(STORAGE_KEY_AQUARIUM, JSON.stringify(payload));
      return true;
    } catch (err) {
      // Depolama doluysa son başarılı kaydı ve mevcut fotoğrafları koru.
      return false;
    }
  }

  // ------------------------------------------------------------------------
  // 5 SEVİYELİ BALIK SVG TASARIMLARI (KUYRUK AYRI SALLANIR, YÜZÜ NEŞELİ)
  // ------------------------------------------------------------------------
  function buildFishPaint() {
    const palettes = [...AVATAR_COLORS, ['#ffae5c', '#bd481a'], ['#6eeafa', '#1969a1'], ['#ffdf60', '#a65b16'], ['#95ecff', '#186cc0']];
    return `<svg class="mmq-paint-bank" width="0" height="0" aria-hidden="true"><defs>
      ${palettes.map(([light, dark], i) => `
        <radialGradient id="mmqBodyPaint${i}" cx="38%" cy="23%" r="78%">
          <stop stop-color="#fff9f4"/><stop offset=".34" stop-color="${light}"/><stop offset=".76" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/>
        </radialGradient>
        <linearGradient id="mmqFinPaint${i}" x2="35%" y2="100%">
          <stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/>
        </linearGradient>`).join('')}
    </defs></svg>`;
  }

  function buildFishSvg(levelInfo, colorIdx, feeds) {
    const lv = levelInfo.level;
    const paint = lv === 1 ? colorIdx % AVATAR_COLORS.length : AVATAR_COLORS.length + lv - 2;
    const bodyPaint = `url(#mmqBodyPaint${paint})`;
    const finPaint = `url(#mmqFinPaint${paint})`;

    if (lv === 1) {
      // Yumurta → küçük kuyruk → daha uzun larva. Portre ayrı katmanda kalır.
      const phase = feeds < 1 ? 'egg' : feeds < 2 ? 'larva' : 'long-larva';
      const tail = phase === 'egg' ? '' : `
        <g class="mmq-fish-tail">
          <path d="${phase === 'larva' ? 'M46 29 C35 22 27 26 17 35 Q25 36 32 42 Q42 36 48 37 Z' : 'M45 25 C34 18 25 24 15 34 Q9 38 4 36 Q12 46 22 44 Q34 34 46 40 Z'}"
            fill="${finPaint}" fill-opacity=".86" stroke="#bef5ff" stroke-opacity=".78" stroke-width="1.6" stroke-linejoin="round"/>
          ${phase === 'long-larva' ? '<path d="M12 39 Q24 32 38 30" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.4" stroke-linecap="round"/>' : ''}
        </g>`;
      return `<svg class="mmq-fish-svg" viewBox="0 0 100 72" data-growth-form="${phase}" aria-hidden="true">
        ${tail}
        <circle cx="50" cy="36" r="28" fill="#c3fbff" fill-opacity=".19" stroke="#d5fbff" stroke-opacity=".86" stroke-width="2"/>
        <path d="M31 23 Q39 10 52 11 M29 49 Q38 61 47 61" fill="none" stroke="#eaffff" stroke-opacity=".8" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="73" cy="23" r="2.4" fill="#eeffff" fill-opacity=".88"/>
        <circle cx="75" cy="28" r="1.2" fill="#eeffff" fill-opacity=".56"/>
      </svg>`;
    }

    if (lv === 2) {
      // Seviye 2: Renkli Palyaço Balığı (Çizgili)
      return `
        <svg class="mmq-fish-svg" viewBox="0 0 140 96" aria-hidden="true">
          <g class="mmq-fish-tail">
            <path d="M32 48 L6 23 Q15 48 6 73 Z" fill="${finPaint}" stroke="#0F172A" stroke-width="2.6" stroke-linejoin="round"/>
            <path d="M12 31 L12 65" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
          </g>
          <path d="M54 20 Q72 4 92 22 Z" fill="#FB923C" stroke="#0F172A" stroke-width="2.4"/>
          <path d="M58 74 Q72 88 86 74 Z" fill="#EA580C" stroke="#0F172A" stroke-width="2.2"/>
          <ellipse cx="76" cy="48" rx="48" ry="30" fill="${bodyPaint}" stroke="#0F172A" stroke-width="2.8"/>
          <path d="M52 21 Q46 48 52 75" fill="none" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round"/>
          <path d="M88 20 Q83 48 88 76" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>
          <circle cx="108" cy="40" r="7" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.2"/>
          <circle cx="110" cy="40" r="3.3" fill="#0F172A"/>
          <circle cx="111.5" cy="38.5" r="1.2" fill="#FFFFFF"/>
          <path d="M107 57 Q115 61 120 55" fill="none" stroke="#0F172A" stroke-width="2.3" stroke-linecap="round"/>
        </svg>
      `;
    }

    if (lv === 3) {
      // Seviye 3: Parlak Melek / Kelebek Balığı (Uzun Yüzgeçli)
      return `
        <svg class="mmq-fish-svg" viewBox="0 0 154 114" aria-hidden="true">
          <g class="mmq-fish-tail">
            <path d="M34 57 L6 28 Q18 57 6 86 Z" fill="${finPaint}" stroke="#0F172A" stroke-width="2.5" stroke-linejoin="round"/>
          </g>
          <path d="M58 28 Q76 -2 108 16 Q96 34 86 30 Z" fill="#F472B6" stroke="#0F172A" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M58 86 Q76 116 108 98 Q96 80 86 84 Z" fill="#A855F7" stroke="#0F172A" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M32 57 Q74 14 128 57 Q74 100 32 57 Z" fill="${bodyPaint}" stroke="#0F172A" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M62 28 Q56 57 62 86" fill="none" stroke="#FEF08A" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M88 26 Q83 57 88 88" fill="none" stroke="#EC4899" stroke-width="5.5" stroke-linecap="round"/>
          <circle cx="110" cy="50" r="7" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
          <circle cx="112" cy="50" r="3.4" fill="#0F172A"/>
          <circle cx="113.5" cy="48.5" r="1.2" fill="#FFFFFF"/>
          <path d="M112 65 Q118 69 124 63" fill="none" stroke="#0F172A" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
      `;
    }

    if (lv === 4) {
      // Seviye 4: Altın Taçlı Kral Balık
      return `
        <svg class="mmq-fish-svg" viewBox="0 0 166 118" aria-hidden="true">
          <g class="mmq-fish-tail">
            <path d="M36 62 L6 30 Q18 62 6 94 Z" fill="${finPaint}" stroke="#0F172A" stroke-width="2.8" stroke-linejoin="round"/>
            <path d="M24 44 L10 62 L24 80" fill="none" stroke="#FEF08A" stroke-width="3.5" stroke-linecap="round"/>
          </g>
          <path d="M60 32 Q80 12 104 32 Z" fill="#F59E0B" stroke="#0F172A" stroke-width="2.4"/>
          <ellipse cx="86" cy="64" rx="55" ry="33" fill="${bodyPaint}" stroke="#0F172A" stroke-width="3"/>
          <ellipse cx="88" cy="54" rx="44" ry="18" fill="#FEF08A" opacity="0.55"/>
          <!-- Altın Taç -->
          <path d="M68 32 L72 13 L84 24 L94 10 L104 24 L115 13 L118 32 Z" fill="#FACC15" stroke="#92400E" stroke-width="2.4" stroke-linejoin="round"/>
          <circle cx="94" cy="23" r="3" fill="#EF4444"/>
          <circle cx="122" cy="54" r="7.5" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.2"/>
          <circle cx="124.5" cy="54" r="3.6" fill="#0F172A"/>
          <circle cx="126" cy="52.2" r="1.2" fill="#FFFFFF"/>
          <path d="M120 73 Q129 77 135 70" fill="none" stroke="#0F172A" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
      `;
    }

    // Seviye 5: Efsanevi Yunus / Parlayan Dev Balina
    return `
      <svg class="mmq-fish-svg" viewBox="0 0 186 126" aria-hidden="true">
        <g class="mmq-fish-tail">
          <path d="M36 66 L6 38 Q22 64 18 66 Q22 68 6 94 Z" fill="${finPaint}" stroke="#0F172A" stroke-width="2.8" stroke-linejoin="round"/>
        </g>
        <path d="M74 34 Q88 8 106 28 Q98 38 92 36 Z" fill="#0EA5E9" stroke="#0F172A" stroke-width="2.5"/>
        <path d="M32 66 Q50 28 112 30 Q154 32 174 62 Q178 72 162 76 Q142 78 134 86 Q88 102 32 66 Z" fill="${bodyPaint}" stroke="#0F172A" stroke-width="3" stroke-linejoin="round"/>
        <path d="M52 72 Q96 92 146 74 Q122 88 80 86 Z" fill="#E0F2FE"/>
        <!-- Parıltı Yıldızları -->
        <polygon points="104,14 107,21 114,22 109,27 110,34 104,30 98,34 99,27 94,22 101,21" fill="#FDE047" stroke="#D97706" stroke-width="1.2"/>
        <circle cx="144" cy="54" r="7.5" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.2"/>
        <circle cx="146.5" cy="54" r="3.6" fill="#0F172A"/>
        <circle cx="148" cy="52" r="1.3" fill="#FFFFFF"/>
        <path d="M148 70 Q158 72 164 65" fill="none" stroke="#0F172A" stroke-width="2.4" stroke-linecap="round"/>
      </svg>
    `;
  }

  // ------------------------------------------------------------------------
  // WEB AUDIO API: DİNLENDİRİCİ SU KABARCIĞI & ALT AKIM SESİ
  // ------------------------------------------------------------------------
  function startWaterSound() {
    if (state.waterAudio.active) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = state.waterAudio.ctx && state.waterAudio.ctx.state !== 'closed'
        ? state.waterAudio.ctx
        : new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      state.waterAudio.ctx = ctx;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.06, ctx.currentTime);
      master.connect(ctx.destination);
      state.waterAudio.masterGain = master;

      // Yumuşak su altı uğultusu (düşük geçişli gürültü)
      const bufSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const out = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        out[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = out[i];
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, ctx.currentTime);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.28, ctx.currentTime);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(master);
      noise.start();
      state.waterAudio.noiseNode = noise;

      // Aralıklı yumuşak kabarcık ("bloop") sesleri
      const triggerBubble = () => {
        if (!state.waterAudio.active || !state.waterAudio.ctx) return;
        try {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const baseFreq = 280 + Math.random() * 340;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq, now);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.9, now + 0.14);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.18, now + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

          osc.connect(gain);
          gain.connect(master);
          osc.start(now);
          osc.stop(now + 0.17);
        } catch (e) {}
      };

      state.waterAudio.active = true;
      triggerBubble();
      state.waterAudio.bubbleTimer = setInterval(() => {
        if (Math.random() < 0.72) triggerBubble();
      }, 650);
    } catch (e) {
      state.waterAudio.active = false;
    }
  }

  function stopWaterSound() {
    state.waterAudio.active = false;
    if (state.waterAudio.bubbleTimer) {
      clearInterval(state.waterAudio.bubbleTimer);
      state.waterAudio.bubbleTimer = null;
    }
    if (state.waterAudio.noiseNode) {
      try { state.waterAudio.noiseNode.stop(); } catch (e) {}
      state.waterAudio.noiseNode = null;
    }
  }

  function playTimerBell() {
    if (!state.settings.rewardSound) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = state.waterAudio.ctx && state.waterAudio.ctx.state !== 'closed'
        ? state.waterAudio.ctx
        : new AudioCtx();
      if (ctx.state === 'suspended') ctx.resume();
      state.waterAudio.ctx = ctx;

      const notes = [659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        const now = ctx.currentTime + idx * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.46);
      });
    } catch (e) {}
  }

  function playFeedEffect(isLevelUp) {
    if (!state.settings.rewardSound) return;
    if (isLevelUp) {
      if (window.MoliFX && typeof window.MoliFX.playWin === 'function') {
        window.MoliFX.playWin();
        return;
      }
    }
    if (window.MoliFX && typeof window.MoliFX.playCorrect === 'function') {
      window.MoliFX.playCorrect();
      return;
    }
    // Yedek kısa su sıçrama/ödül tonu
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
      g.gain.setValueAtTime(0.12, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.21);
    } catch (e) {}
  }

  // ------------------------------------------------------------------------
  // BİLDİRİM & KUTLAMA
  // ------------------------------------------------------------------------
  function showToast(msg, isCelebration) {
    const toast = document.getElementById('mmqAquariumToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.className = `mmq-toast is-visible ${isCelebration ? 'is-celebration' : ''}`;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, isCelebration ? 3200 : 2100);
  }

  // ------------------------------------------------------------------------
  // FİZİK VE DOM SENKRONİZASYONU
  // ------------------------------------------------------------------------
  function getTankMetrics() {
    const tank = document.getElementById('mmqTankStage');
    if (!tank) return { width: window.innerWidth, height: window.innerHeight };
    const rect = tank.getBoundingClientRect();
    return {
      width: rect.width || window.innerWidth,
      height: rect.height || window.innerHeight
    };
  }

  function swimBounds(width, height, size) {
    const padding = 12;
    return {
      minX: padding,
      maxX: Math.max(padding, width - size.width - padding),
      minY: 10,
      maxY: Math.max(10, height - size.height - 25)
    };
  }

  function chooseSwimTarget(fish, bounds, width, size) {
    const { minX, maxX, minY, maxY } = bounds;
    const phase = fish.routeStep++ % 3;
    const across = (maxX - minX) * (.48 + Math.random() * .44);
    const left = fish.x - minX < (maxX - minX) / 2;
    const clampX = (x) => Math.max(minX, Math.min(maxX, x));
    let x = clampX(left ? minX + across : maxX - across);
    let y;
    if (phase === 2) {
      // En aşağıdaki rota kaya silüetinin arkasından geçer.
      const preferred = left ? 2 : 0;
      const [near, other] = [preferred, preferred === 2 ? 0 : 2].map((index) => {
        const [rockX, , scale] = REEF_ROCKS[index];
        const center = width * (rockX + 8 * scale) / 1440;
        const wanted = center - size.width * .5;
        return { x: clampX(wanted), offset: Math.abs(clampX(wanted) - wanted) / (width * scale / 1440) };
      });
      x = near.offset < 37 || near.offset <= other.offset ? near.x : other.x;
      y = minY + (maxY - minY) * (.96 + Math.random() * .04);
    } else {
      y = minY + (maxY - minY) * (phase === 0
        ? .03 + Math.random() * .24
        : .40 + Math.random() * .36);
    }
    fish.waypoint = { x, y };
  }

  function ensureFishPhysicsEntries() {
    const { width, height } = getTankMetrics();
    const presentIds = new Set();
    const swimming = state.students.filter((st) => st.present);
    const columns = Math.max(2, Math.min(swimming.length, Math.floor(width / 177)));
    const rows = Math.max(1, Math.ceil(swimming.length / columns));

    swimming.forEach((st, idx) => {
      presentIds.add(st.id);
      if (!state.fishBodies.has(st.id)) {
        const dir = idx % 2 === 0 ? 1 : -1;
        const speed = 48 + Math.random() * 44;
        const size = fishSize(st.feeds);
        const row = Math.floor(idx / columns);
        const column = idx % columns;
        const bounds = swimBounds(width, height, size);
        const depth = rows === 1 ? (idx * .61803398875 + .16) % 1 : (row + .25 + Math.random() * .5) / rows;
        const startX = bounds.minX + (bounds.maxX - bounds.minX) * (column + .30 + Math.random() * .40) / columns;
        const startY = bounds.minY + (bounds.maxY - bounds.minY) * depth;
        state.fishBodies.set(st.id, {
          id: st.id,
          x: startX,
          y: startY,
          vx: dir * speed,
          vy: (Math.random() - 0.5) * 18,
          baseSpeed: speed,
          phase: Math.random() * Math.PI * 2,
          routeStep: idx % 3,
          waypoint: null,
          facingRight: dir > 0,
          targetFoodId: null,
          eatAnimUntil: 0,
          levelUpUntil: 0
        });
      }
    });

    for (const id of state.fishBodies.keys()) {
      if (!presentIds.has(id)) {
        state.fishBodies.delete(id);
      }
    }
  }

  function renderWaitingArea() {
    const list = document.getElementById('mmqWaitingFish');
    if (!list) return;
    const waiting = state.students.filter((st) => st.present && state.waitingFish.has(st.id));
    const counter = document.getElementById('mmqWaitingCount');
    counter.textContent = String(waiting.length);
    counter.setAttribute('aria-label', `İçeride ${waiting.length} balık`);
    if (!waiting.length) {
      list.innerHTML = '<span class="mmq-waiting-hint">Balığı buraya sürükle</span>';
      return;
    }
    const wideCols = Math.min(3, waiting.length);
    const smallCols = Math.min(2, waiting.length);
    list.innerHTML = `<div class="mmq-mini-water" style="--wc:${wideCols};--sc:${smallCols};--wr:${Math.ceil(waiting.length / wideCols)};--sr:${Math.ceil(waiting.length / smallCols)};--wbob:${waiting.length <= 3 ? 25 : 3}px;--sbob:${waiting.length <= 2 ? 19 : 3}px">
      ${waiting.map((st, index) => {
        const avatar = st.photo ? `<img src="${escapeHtml(st.photo)}" alt="" draggable="false">`
          : `<span>${escapeHtml(getInitials(st.name))}</span>`;
        const duration = (5 + (index % 5) * .56).toFixed(2);
        const delay = (-index * 1.07 - .63).toFixed(2);
        return `
          <button type="button" class="mmq-waiting-fish" data-release-fish="${escapeHtml(st.id)}"
            style="--wi:${index % wideCols};--wj:${Math.floor(index / wideCols)};--si:${index % smallCols};--sj:${Math.floor(index / smallCols)};--swim:${duration}s;--delay:${delay}s"
            aria-label="${escapeHtml(st.name)}: akvaryuma bırak" title="${escapeHtml(st.name)}: akvaryuma sürükle veya dokun">
            <span class="mmq-mini-sprite">${buildFishSvg(getLevelInfo(st.feeds), st.colorIdx, st.feeds)}</span>
            <span class="mmq-mini-avatar">${avatar}</span>
            ${state.settings.showNames ? `<span class="mmq-mini-name">${escapeHtml(getShortName(st.name))}</span>` : ''}
          </button>`;
      }).join('')}</div>`;
  }

  function setFishWaiting(id, waiting, focusTarget = false, dropPoint = null) {
    const st = state.students.find((item) => item.id === id && item.present);
    if (!st || waiting === state.waitingFish.has(id)) return;
    if (waiting) state.waitingFish.add(id);
    else state.waitingFish.delete(id);

    const fish = state.fishBodies.get(id);
    if (fish && !waiting) {
      const { width, height } = getTankMetrics();
      const size = fishSize(st.feeds);
      const bounds = swimBounds(width, height, size);
      fish.x = dropPoint ? Math.min(bounds.maxX, Math.max(bounds.minX, dropPoint.x - size.width / 2))
        : bounds.minX + .48 * (bounds.maxX - bounds.minX);
      fish.y = dropPoint ? Math.min(bounds.maxY, Math.max(bounds.minY, dropPoint.y - size.height / 2))
        : bounds.minY + .48 * (bounds.maxY - bounds.minY);
      fish.waypoint = null;
    }
    renderAquariumFishLayer();
    renderSidePanelList();
    if (focusTarget) {
      const selector = state.panelOpen ? `[data-action="toggle-waiting"][data-id="${CSS.escape(id)}"]`
        : waiting ? `[data-release-fish="${CSS.escape(id)}"]` : `[data-fish-id="${CSS.escape(id)}"]`;
      document.querySelector(`#${MODAL_ID} ${selector}`)?.focus();
    }
  }

  function clearFishDrag() {
    const drag = state.fishDrag;
    if (!drag) return;
    state.fishDrag = null;
    drag.button.classList.remove('is-dragging');
    drag.ghost?.remove();
    const area = document.getElementById('mmqWaitingArea');
    area?.classList.remove('is-drop-target', 'is-drop-over');
    if (drag.button.hasPointerCapture?.(drag.pointerId)) drag.button.releasePointerCapture(drag.pointerId);
  }

  function bindFishDrag(stage) {
    const area = document.getElementById('mmqWaitingArea');
    const containsPoint = (rect, e) => e.clientX >= rect.left && e.clientX <= rect.right &&
      e.clientY >= rect.top && e.clientY <= rect.bottom;
    stage.addEventListener('pointerdown', (e) => {
      const button = e.target.closest('.mmq-fish-entity, .mmq-waiting-fish');
      if (!button || e.button !== 0 || !e.isPrimary || state.fishDrag) return;
      const rect = button.getBoundingClientRect();
      state.fishDrag = { button, id: button.dataset.fishId || button.dataset.releaseFish,
        fromWaiting: Boolean(button.dataset.releaseFish), pointerId: e.pointerId,
        startX: e.clientX, startY: e.clientY, offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top,
        width: rect.width, height: rect.height, moved: false, ghost: null };
      button.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', (e) => {
      const drag = state.fishDrag;
      if (!drag || drag.pointerId !== e.pointerId) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 9) return;
      if (!drag.moved) {
        drag.moved = true;
        drag.ghost = drag.button.cloneNode(true);
        drag.ghost.removeAttribute('data-fish-id');
        drag.ghost.removeAttribute('data-release-fish');
        drag.ghost.setAttribute('aria-hidden', 'true');
        drag.ghost.inert = true;
        drag.ghost.classList.add('mmq-drag-ghost');
        drag.ghost.style.width = `${drag.width}px`;
        drag.ghost.style.height = `${drag.height}px`;
        stage.append(drag.ghost);
        drag.button.classList.add('is-dragging');
      }
      area.classList.toggle('is-drop-target', !drag.fromWaiting);
      area.classList.toggle('is-drop-over', !drag.fromWaiting && containsPoint(area.getBoundingClientRect(), e));
      const rect = stage.getBoundingClientRect();
      drag.ghost.style.transform = `translate3d(${e.clientX - rect.left - drag.offsetX}px,${e.clientY - rect.top - drag.offsetY}px,0)`;
    });
    const finish = (e) => {
      const drag = state.fishDrag;
      if (!drag || drag.pointerId !== e.pointerId) return;
      const released = e.type === 'pointerup';
      const stageRect = stage.getBoundingClientRect();
      const inArea = containsPoint(area.getBoundingClientRect(), e);
      if (drag.moved || released) drag.button.dataset.skipClickUntil = String(performance.now() + 450);
      clearFishDrag();
      if (!released) return;
      if (drag.fromWaiting) {
        if (!drag.moved) setFishWaiting(drag.id, false);
        else if (!inArea && containsPoint(stageRect, e)) {
          setFishWaiting(drag.id, false, false, { x: e.clientX - stageRect.left, y: e.clientY - stageRect.top });
        }
      } else if (drag.moved && inArea) setFishWaiting(drag.id, true);
      else if (!drag.moved) feedStudent(drag.id, 1);
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(type, finish);
  }

  function renderAquariumFishLayer() {
    const layer = document.getElementById('mmqFishLayer');
    if (!layer) return;

    clearFishDrag();
    ensureFishPhysicsEntries();
    for (const id of state.waitingFish) if (!state.fishBodies.has(id)) state.waitingFish.delete(id);
    const presentStudents = state.students.filter((st) => st.present && !state.waitingFish.has(st.id));

    layer.innerHTML = presentStudents.map((st) => {
      const lv = getLevelInfo(st.feeds);
      const size = fishSize(st.feeds);
      const colors = AVATAR_COLORS[st.colorIdx % AVATAR_COLORS.length];
      const phys = state.fishBodies.get(st.id);
      const facingClass = phys && !phys.facingRight ? 'is-facing-left' : 'is-facing-right';

      const avatarInner = st.photo
        ? `<img src="${escapeHtml(st.photo)}" alt="${escapeHtml(st.name)}">`
        : `<span class="mmq-avatar-initials" style="background:linear-gradient(135deg,${colors[0]},${colors[1]});">${escapeHtml(getInitials(st.name))}</span>`;

      return `
        <button type="button"
                class="mmq-fish-entity lv-${lv.level} ${facingClass} ${state.settings.showNames ? '' : 'hide-names'}"
                data-fish-id="${escapeHtml(st.id)}"
                style="width:${size.width}px;height:${size.height}px;transform:translate3d(${phys ? phys.x.toFixed(1) : 100}px,${phys ? phys.y.toFixed(1) : 150}px,0);"
                title="${escapeHtml(st.name)} — ${escapeHtml(growthDisplay(st.feeds).name)} (${st.feeds} yem). Tıklayıp besle!">
          <div class="mmq-fish-sprite-flip">
            ${buildFishSvg(lv, st.colorIdx, st.feeds)}
          </div>
          <div class="mmq-fish-avatar" style="border-color:${colors[0]};">
            ${avatarInner}
          </div>
          <div class="mmq-fish-label">
            <span class="mmq-fish-name">${escapeHtml(getShortName(st.name))}</span>
            <span class="mmq-fish-lvl-star">${growthDisplay(st.feeds).badge}</span><span class="mmq-fish-feed">${st.feeds} yem</span>
          </div>
        </button>
      `;
    }).join('');

    layer.querySelectorAll('.mmq-fish-entity').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.detail > 0 && Number(btn.dataset.skipClickUntil) > performance.now()) return;
        const id = btn.getAttribute('data-fish-id');
        if (id) feedStudent(id, 1);
      });
    });

    renderWaitingArea();
    updateHeaderCounters();
  }

  function updateSingleFishDOM(student) {
    const el = document.querySelector(`#mmqFishLayer .mmq-fish-entity[data-fish-id="${CSS.escape(student.id)}"]`);
    if (state.waitingFish.has(student.id)) {
      renderWaitingArea();
      return;
    }
    if (!el) {
      renderAquariumFishLayer();
      return;
    }
    const lv = getLevelInfo(student.feeds);
    el.className = `mmq-fish-entity lv-${lv.level} ${el.classList.contains('is-facing-left') ? 'is-facing-left' : 'is-facing-right'} ${state.settings.showNames ? '' : 'hide-names'}`;
    const size = fishSize(student.feeds);
    el.style.width = `${size.width}px`;
    el.style.height = `${size.height}px`;
    el.title = `${student.name} — ${growthDisplay(student.feeds).name} (${student.feeds} yem). Tıklayıp besle!`;

    const flipWrap = el.querySelector('.mmq-fish-sprite-flip');
    if (flipWrap) flipWrap.innerHTML = buildFishSvg(lv, student.colorIdx, student.feeds);

    const badge = el.querySelector('.mmq-fish-lvl-star');
    if (badge) badge.textContent = growthDisplay(student.feeds).badge;
    const counter = el.querySelector('.mmq-fish-feed');
    if (counter) counter.textContent = `${student.feeds} yem`;
  }

  function spawnSparklesAt(x, y, isLevelUp) {
    const fxLayer = document.getElementById('mmqFxLayer');
    if (!fxLayer) return;
    const symbols = isLevelUp ? ['✨', '👑', '🌟', '🫧', '🎉'] : ['✨', '🫧', '+1 🍤'];
    const count = isLevelUp ? 9 : 4;

    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.className = 'mmq-sparkle-pop';
      span.textContent = symbols[i % symbols.length];
      const ox = (Math.random() - 0.5) * 60;
      const oy = (Math.random() - 0.5) * 35;
      span.style.left = `${x + ox}px`;
      span.style.top = `${y + oy}px`;
      fxLayer.appendChild(span);
      setTimeout(() => span.remove(), 950);
    }
  }

  function feedStudent(studentId, pelletsCount) {
    const st = state.students.find((s) => s.id === studentId);
    if (!st) return;

    if (!st.present) {
      st.present = true;
      saveStudentsData();
      renderAquariumFishLayer();
      renderSidePanelList();
    }

    if (state.waitingFish.has(studentId)) {
      const area = document.getElementById('mmqWaitingArea');
      const count = Math.max(1, pelletsCount || 1);
      for (let i = 0; i < count; i++) applyFoodEaten(studentId, area.offsetLeft + area.offsetWidth / 2, area.offsetTop + area.offsetHeight / 2);
      return;
    }

    const phys = state.fishBodies.get(studentId);
    const { width, height } = getTankMetrics();
    const size = fishSize(st.feeds);
    const targetX = phys ? Math.min(Math.max(24, phys.x + size.width * .5), width - 24) : width * .5;
    const targetY = phys ? Math.min(Math.max(34, phys.y + size.height * .5), height - 36) : height * .45;

    const foodLayer = document.getElementById('mmqFoodLayer');
    if (!foodLayer) return;

    const count = Math.max(1, pelletsCount || 1);
    for (let i = 0; i < count; i++) {
      const foodEl = document.createElement('div');
      foodEl.className = 'mmq-food-pellet';
      const fx = Math.min(Math.max(40, targetX + (Math.random() - 0.5) * 44), width - 50);
      const startY = 6 + Math.random() * 12;
      foodEl.style.transform = `translate3d(${fx.toFixed(1)}px, ${startY.toFixed(1)}px, 0)`;
      foodLayer.appendChild(foodEl);

      const foodObj = {
        id: state.foodSeq++,
        targetId: studentId,
        x: fx,
        y: startY,
        targetY: targetY,
        vy: 155 + Math.random() * 40,
        consumed: false,
        expiresAt: performance.now() + 4200,
        el: foodEl
      };
      state.foods.push(foodObj);
      if (phys && !phys.targetFoodId) {
        phys.targetFoodId = foodObj.id;
      }
    }
    const undo = document.querySelector(`#mmqSideStudentList [data-action="undo-feed"][data-id="${CSS.escape(studentId)}"]`);
    if (undo) undo.disabled = false;
  }

  function undoStudentFeed(studentId) {
    const st = state.students.find((item) => item.id === studentId);
    if (!st) return;

    // Henüz yenmemiş en yeni yemi kaldır; sayılmış yeme dokunma.
    for (let i = state.foods.length - 1; i >= 0; i--) {
      const food = state.foods[i];
      if (food.targetId !== studentId || food.consumed) continue;
      state.foods.splice(i, 1);
      food.el?.remove();
      const fish = state.fishBodies.get(studentId);
      if (fish?.targetFoodId === food.id) fish.targetFoodId = null;
      renderSidePanelList();
      showToast('Suya atılan yem geri alındı.', false);
      return;
    }

    if (st.feeds <= 0) return;
    st.feeds--;
    if (!saveStudentsData()) {
      st.feeds++;
      showToast('Yem geri alınamadı. Tarayıcı depolamasını kontrol edin.', false);
      return;
    }
    // Çocuğa zaten verilmiş ödülü ikinci kez kazanılabilir hâle getirme.
    updateSingleFishDOM(st);
    renderSidePanelList();
    showToast('1 yem geri alındı.', false);
  }

  function feedAllPresentStudents() {
    const present = state.students.filter((s) => s.present);
    if (!present.length) {
      showToast('Akvaryumda yüzen balık yok! Sağ panelden öğrenci ekleyin.', false);
      return;
    }
    present.forEach((st, idx) => {
      setTimeout(() => {
        if (state.isOpen) feedStudent(st.id, 1);
      }, idx * 55);
    });
    showToast(`🌟 Tüm sınıfa (${present.length} balığa) yem yağdırıldı!`, false);
  }

  function applyFoodEaten(studentId, hitX, hitY) {
    const st = state.students.find((s) => s.id === studentId);
    if (!st) return;

    const prevLevel = getLevelInfo(st.feeds).level;
    st.feeds += 1;
    const nextLevelObj = getLevelInfo(st.feeds);
    const leveledUp = nextLevelObj.level > prevLevel;

    if (!saveStudentsData()) {
      st.feeds--;
      renderSidePanelList();
      showToast('Yem kaydedilemedi. Tarayıcı depolamasını kontrol edin.', false);
      return;
    }
    updateSingleFishDOM(st);
    renderSidePanelList();
    spawnSparklesAt(hitX, hitY, leveledUp);
    playFeedEffect(leveledUp);

    if (leveledUp) {
      const sprite = document.querySelector(`#mmqFishLayer [data-fish-id="${CSS.escape(st.id)}"] .mmq-fish-svg`);
      if (sprite && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        sprite.classList.add('mmq-hatch-pop');
      }
      if (window.MoliFX && typeof window.MoliFX.confetti === 'function') {
        window.MoliFX.confetti();
      }
      if (nextLevelObj.level === 2) {
        showToast(`🐠 ${st.name}: Yavru balık çıktı!${pendingRewards(st) ? ' İlk ödül hazır.' : ''}`, true);
        return;
      }
      showToast(`🎉 ${st.name} Seviye ${nextLevelObj.level} (${nextLevelObj.name}) oldu!`, true);
    }
  }

  function stepPhysics(ts) {
    if (!state.isOpen) {
      state.rafId = null;
      return;
    }
    if (!state.lastFrameAt) state.lastFrameAt = ts;
    const dt = Math.min(0.05, Math.max(0.008, (ts - state.lastFrameAt) / 1000));
    state.lastFrameAt = ts;

    const { width, height } = getTankMetrics();
    const speedFactor = state.settings.motionMode === 'calm' ? 0.58 : 1.08;
    const panelOffset = state.panelOpen && window.innerWidth > 900 ? 350 : 0;
    const maxStageX = width - panelOffset;

    // 1. Yem düşüşleri ve çarpışma kontrolü
    for (let i = state.foods.length - 1; i >= 0; i--) {
      const f = state.foods[i];
      if (f.consumed) continue;
      if (f.y < f.targetY) {
        f.y = Math.min(f.targetY, f.y + f.vy * dt);
      } else {
        f.y += 14 * dt; // Suda hafif süzülme
      }
      if (f.el) {
        f.el.style.transform = `translate3d(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px, 0)`;
      }

      // Hedef balık yeme yaklaştıysa veya yem 3.5 sn sonra hala ordaysa yedir
      const fish = state.fishBodies.get(f.targetId);
      const st = state.students.find((s) => s.id === f.targetId);
      if (!fish || !st) {
        if (f.el) f.el.remove();
        state.foods.splice(i, 1);
        continue;
      }

      const lv = fishSize(st.feeds);
      const fishCenterX = fish.x + lv.width * 0.5;
      const fishCenterY = fish.y + lv.height * 0.5;
      const dx = f.x - fishCenterX;
      const dy = f.y - fishCenterY;
      const dist = Math.hypot(dx, dy);

      if (dist < 32 || ts >= f.expiresAt) {
        f.consumed = true;
        if (f.el) f.el.remove();
        state.foods.splice(i, 1);
        if (fish.targetFoodId === f.id) fish.targetFoodId = null;
        fish.eatAnimUntil = ts + 450;
        applyFoodEaten(st.id, fishCenterX, fishCenterY);
      }
    }

    // 2. Balık yüzme hareketi
    state.students.forEach((st) => {
      if (!st.present || state.waitingFish.has(st.id)) return;
      const fish = state.fishBodies.get(st.id);
      if (!fish) return;
      const lv = fishSize(st.feeds);
      const domEl = document.querySelector(`#mmqFishLayer .mmq-fish-entity[data-fish-id="${CSS.escape(st.id)}"]`);

      // Hedef yem var mı?
      let targetFood = null;
      if (fish.targetFoodId) {
        targetFood = state.foods.find((fd) => fd.id === fish.targetFoodId && !fd.consumed);
        if (!targetFood) fish.targetFoodId = null;
      }
      if (!targetFood) {
        targetFood = state.foods.find((fd) => fd.targetId === st.id && !fd.consumed) || null;
        if (targetFood) fish.targetFoodId = targetFood.id;
      }

      const bounds = swimBounds(maxStageX, height, lv);
      const { minX, maxX, minY, maxY } = bounds;

      if (targetFood) {
        fish.waypoint = null;
        const cx = fish.x + lv.width * 0.5;
        const cy = fish.y + lv.height * 0.5;
        const dx = targetFood.x - cx;
        const dy = targetFood.y - cy;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const rushSpeed = 235;
        fish.vx = (dx / dist) * rushSpeed;
        fish.vy = (dy / dist) * rushSpeed;
        fish.facingRight = dx >= 0;
      } else {
        // Yüzey, açık su ve dip arasında değişen, yumuşak geçişli rotalar.
        fish.phase += dt * 2.2;
        const goal = fish.waypoint;
        if (!goal || goal.x > maxX || goal.y > maxY ||
            Math.hypot(goal.x - fish.x, goal.y - fish.y) < 17) {
          chooseSwimTarget(fish, bounds, width, lv);
        }
        const dx = fish.waypoint.x - fish.x;
        const dy = fish.waypoint.y - fish.y;
        const speed = fish.baseSpeed * speedFactor;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const turn = Math.min(1, dt * 3.4);
        fish.vx += (dx / dist * speed - fish.vx) * turn;
        fish.vy += (dy / dist * speed + Math.sin(fish.phase) * 7 - fish.vy) * turn;
        if (Math.abs(fish.vx) > 6) fish.facingRight = fish.vx > 0;
      }

      fish.x += fish.vx * dt;
      fish.y += fish.vy * dt;

      // Boyut, ekran döndürme veya panel açılınca balığı suyun içinde tut.
      fish.x = Math.max(minX, Math.min(maxX, fish.x));
      fish.y = Math.max(minY, Math.min(maxY, fish.y));

      if (domEl) {
        const bobScale = fish.eatAnimUntil > ts ? 1.12 : 1;
        domEl.style.transform = `translate3d(${fish.x.toFixed(1)}px, ${fish.y.toFixed(1)}px, 0) scale(${bobScale})`;
        domEl.classList.toggle('is-facing-left', !fish.facingRight);
        domEl.classList.toggle('is-facing-right', fish.facingRight);
        domEl.classList.toggle('is-eating', fish.eatAnimUntil > ts);
      }
    });

    state.rafId = requestAnimationFrame(stepPhysics);
  }

  // ------------------------------------------------------------------------
  // FOTOĞRAF YÜKLEME VE KÜÇÜLTME (128x128 CANVAS CENTER-CROP WEBP/JPEG)
  // ------------------------------------------------------------------------
  function triggerPhotoUpload(studentId) {
    state.photoTargetId = studentId;
    const input = document.getElementById('mmqPhotoFileInput');
    if (input) {
      input.value = '';
      input.click();
    }
  }

  function resizeStudentPhoto(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reader.onabort = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          try {
            const size = 128;
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = size;
            const ctx = canvas.getContext('2d');
            const edge = Math.min(img.width, img.height);
            ctx.drawImage(img, (img.width - edge) / 2, (img.height - edge) / 2,
              edge, edge, 0, 0, size, size);
            resolve(canvas.toDataURL('image/jpeg', 0.78));
          } catch (err) { reject(err); }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handlePhotoSelected(file) {
    const targetId = state.photoTargetId;
    if (!file || !targetId) return;
    try {
      const photo = await resizeStudentPhoto(file);
      const st = state.students.find((s) => s.id === targetId);
      if (!st) return;
      const previous = st.photo;
      st.photo = photo;
      if (!saveStudentsData()) {
        st.photo = previous;
        showToast('Fotoğraf kaydedilemedi. Önceki fotoğraf değişmedi.', false);
        return;
      }
      renderAquariumFishLayer();
      renderSidePanelList();
      showToast('📷 ' + st.name + ' için fotoğraf eklendi!', false);
    } catch (err) {
      showToast('Fotoğraf işlenemedi. Başka bir görsel deneyin.', false);
    }
  }

  function photoNameKey(name) {
    return String(name).toLocaleLowerCase('tr-TR').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i')
      .replace(/[._\u2010-\u2015-]+/g, ' ').trim().replace(/\s+/g, ' ');
  }

  async function importStudentPhotos(files) {
    const button = document.getElementById('mmqBulkPhotoBtn');
    const status = document.getElementById('mmqBulkPhotoStatus');
    const details = document.getElementById('mmqBulkPhotoDetails');
    const detailList = document.getElementById('mmqBulkPhotoDetailList');
    if (!files.length || button.disabled) return;
    button.disabled = true;
    status.textContent = 'Fotoğraflar eşleştiriliyor…';
    detailList.textContent = '';
    details.open = false;
    details.hidden = true;
    const skipped = [];
    const prepared = [];
    let storageFailed = false;
    try {
      const roster = new Map();
      state.students.forEach((student) => {
        const key = photoNameKey(student.name);
        if (!roster.has(key)) roster.set(key, []);
        roster.get(key).push(student.id);
      });
      const counts = new Map();
      const entries = files.map((file) => {
        const key = photoNameKey(file.name.replace(/\.(?:jpe?g|png|webp)$/i, ''));
        if (/\.(?:jpe?g|png|webp)$/i.test(file.name)) counts.set(key, (counts.get(key) || 0) + 1);
        return { file, key };
      });
      for (const { file, key } of entries) {
        const matches = roster.get(key) || [];
        let reason = '';
        if (!/\.(?:jpe?g|png|webp)$/i.test(file.name)) reason = 'JPG, PNG veya WebP değil';
        else if (!matches.length) reason = 'Sınıf listesinde eşleşme yok';
        else if (matches.length > 1) reason = 'İsim birden fazla öğrenciyle eşleşiyor';
        else if (counts.get(key) > 1) reason = 'Bu isimle birden fazla dosya var';
        else if (state.students.find((s) => s.id === matches[0] && s.photo)) reason = 'Öğrencinin zaten fotoğrafı var';
        if (reason) {
          skipped.push([file.name, reason]);
          continue;
        }
        try {
          prepared.push({ file, id: matches[0], photo: await resizeStudentPhoto(file) });
        } catch (err) {
          skipped.push([file.name, 'Görsel açılamadı']);
        }
      }
      const updates = [];
      prepared.forEach(({ file, id, photo }) => {
        const student = state.students.find((s) => s.id === id);
        if (!student || student.photo) {
          skipped.push([file.name, 'Öğrenci yok veya fotoğrafı zaten var']);
        } else {
          updates.push(student);
          student.photo = photo;
        }
      });
      if (updates.length && !saveStudentsData()) {
        storageFailed = true;
        updates.forEach((student) => { student.photo = ''; });
      }
      if (updates.length && !storageFailed) {
        renderAquariumFishLayer();
        renderSidePanelList();
      }
      status.textContent = storageFailed
        ? 'Tarayıcı kaydedemedi. Mevcut fotoğraflar değişmedi.'
        : updates.length + ' fotoğraf eklendi.' + (skipped.length ? ' ' + skipped.length + ' dosya atlandı.' : '');
      skipped.forEach(([name, reason]) => {
        const item = document.createElement('li');
        item.textContent = name + ': ' + reason + '.';
        detailList.appendChild(item);
      });
      details.hidden = !skipped.length;
    } finally {
      button.disabled = false;
    }
  }

  // ------------------------------------------------------------------------
  // SAĞ PANEL & ALT BAR GÜNCELLEMELERİ
  // ------------------------------------------------------------------------
  function updateHeaderCounters() {
    const presentCount = state.students.filter((s) => s.present).length;
    const countEl = document.getElementById('mmqSwimmingCount');
    if (countEl) {
      countEl.textContent = `${presentCount - state.waitingFish.size} balık yüzüyor`;
    }
  }

  function renderSidePanelList() {
    const listEl = document.getElementById('mmqSideStudentList');
    if (!listEl) return;

    document.getElementById('mmqDirectAdd').hidden = state.linkedRoster;
    document.getElementById('mmqLinkedList').hidden = !state.linkedRoster;

    if (!state.students.length) {
      document.getElementById('mmqTrackingSummary').textContent = '0 öğrenci · 0 yem';
      listEl.innerHTML = state.linkedRoster
        ? '<div class="mmq-empty-note">Sınıf listesi boş. Sınıf Listesini Düzenle düğmesinden öğrenci ekleyin.</div>'
        : '<div class="mmq-empty-note">Henüz öğrenci yok. Yukarıdan yeni öğrenci ekleyin.</div>';
      return;
    }

    const total = state.students.reduce((sum, st) => sum + st.feeds, 0);
    const rewards = state.students.reduce((sum, st) => sum + pendingRewards(st), 0);
    document.getElementById('mmqTrackingSummary').textContent = `${state.students.length} öğrenci · ${total} toplam yem` +
      (rewards ? ` · ${rewards} ödül bekliyor` : '');
    const query = state.trackerQuery.trim().toLocaleLowerCase('tr-TR');
    const students = state.students.filter((st) => !query || st.name.toLocaleLowerCase('tr-TR').includes(query));
    if (state.trackerOrder === 'feeds') students.sort((a, b) => b.feeds - a.feeds);
    if (state.trackerOrder === 'rewards') students.sort((a, b) => pendingRewards(b) - pendingRewards(a) || b.feeds - a.feeds);
    if (!students.length) {
      listEl.innerHTML = '<div class="mmq-empty-note">Bu isimle öğrenci bulunamadı.</div>';
      return;
    }
    listEl.innerHTML = students.map((st) => {
      const lv = getLevelInfo(st.feeds);
      const colors = AVATAR_COLORS[st.colorIdx % AVATAR_COLORS.length];
      const thumb = st.photo
        ? `<img src="${escapeHtml(st.photo)}" alt="${escapeHtml(st.name)}">`
        : `<span style="background:linear-gradient(135deg,${colors[0]},${colors[1]});">${escapeHtml(getInitials(st.name))}</span>`;

      return `
        <div class="mmq-panel-row ${st.present ? 'is-present' : 'is-absent'}" data-row-id="${escapeHtml(st.id)}">
          <div class="mmq-row-top">
            <div class="mmq-row-avatar">${thumb}</div>
            <div class="mmq-row-meta">
              <div class="mmq-row-name">${escapeHtml(st.name)}</div>
              <div class="mmq-row-sub">${lv.icon} ${escapeHtml(growthDisplay(st.feeds).name)} · ${lv.level}/5</div>
            </div>
            <button type="button"
                    class="mmq-presence-toggle ${st.present ? 'is-on' : 'is-off'}"
                    data-action="toggle-present"
                    data-id="${escapeHtml(st.id)}"
                    title="Yoklama durumunu değiştir">
              ${st.present ? 'Akvaryumda' : 'Beklemede'}
            </button>
          </div>
          <div class="mmq-growth-readout">
            <strong>${st.feeds} <small>yem</small></strong>
            <span>${EVOLUTION_LEVELS[lv.level] ? `${lv.level === 1 ? "Yavru balığa" : "Sonraki aşamaya"} ${EVOLUTION_LEVELS[lv.level].minFeeds - st.feeds} yem` : 'Son aşamaya ulaştı'}</span>
          </div>
          <progress class="mmq-growth-progress" max="${EVOLUTION_LEVELS[lv.level]?.minFeeds || lv.minFeeds}" value="${st.feeds}" aria-label="Sonraki büyüme aşamasına yem ilerlemesi"></progress>
          ${pendingRewards(st) ? `<button type="button" class="mmq-row-btn mmq-reward" data-action="reward" data-id="${escapeHtml(st.id)}">🎁 ${pendingRewards(st)} ödül bekliyor · Ödül verdim</button>` : ''}
          <div class="mmq-row-actions mmq-feed-adjust" role="group" aria-label="${escapeHtml(st.name)} yem ayarı">
            <button type="button" class="mmq-row-btn is-undo-feed" data-action="undo-feed" data-id="${escapeHtml(st.id)}"
              title="Yanlışlıkla verilen bir yemi geri al" ${st.feeds > 0 || state.foods.some((food) => food.targetId === st.id && !food.consumed) ? '' : 'disabled'}>−1 Yem</button>
            <button type="button" class="mmq-row-btn is-feed" data-action="feed" data-id="${escapeHtml(st.id)}">🍤 +1 Yem</button>
          </div>
          <div class="mmq-row-actions">
            <button type="button" class="mmq-row-btn is-photo" data-action="photo" data-id="${escapeHtml(st.id)}">📷 Fotoğraf</button>
            ${st.present ? `<button type="button" class="mmq-row-btn" data-action="toggle-waiting" data-id="${escapeHtml(st.id)}">${state.waitingFish.has(st.id) ? 'Akvaryuma bırak' : 'Bölmeye al'}</button>` : ''}
            ${state.linkedRoster ? '' : `<button type="button" class="mmq-row-btn is-del" data-action="delete" data-id="${escapeHtml(st.id)}" title="Öğrenciyi çıkar">🗑️</button>`}
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-action');
        const id = btn.getAttribute('data-id');
        if (!id) return;

        if (action === 'toggle-present') {
          const st = state.students.find((s) => s.id === id);
          if (st) {
            st.present = !st.present;
            saveStudentsData();
            renderAquariumFishLayer();
            renderSidePanelList();
          }
        } else if (action === 'toggle-waiting') {
          setFishWaiting(id, !state.waitingFish.has(id), true);
        } else if (action === 'photo') {
          triggerPhotoUpload(id);
        } else if (action === 'feed') {
          feedStudent(id, 1);
        } else if (action === 'undo-feed') {
          undoStudentFeed(id);
          if (!btn.isConnected) {
            const row = listEl.querySelector(`[data-row-id="${CSS.escape(id)}"]`);
            const next = row?.querySelector('[data-action="undo-feed"]:not(:disabled)') || row?.querySelector('[data-action="feed"]');
            next?.focus({ preventScroll: true });
          }
        } else if (action === 'reward') {
          const st = state.students.find((s) => s.id === id);
          if (!st || !pendingRewards(st)) return;
          const before = st.claimedRewards || 0;
          st.claimedRewards = before + 1;
          if (!saveStudentsData()) {
            st.claimedRewards = before;
            showToast('Ödül kaydedilemedi. Tarayıcı depolamasını kontrol edin.', false);
            return;
          }
          renderSidePanelList();
          showToast(`🎁 ${st.name} için ödül verildi olarak işaretlendi.`, false);
        } else if (action === 'delete' && !state.linkedRoster) {
          const st = state.students.find((s) => s.id === id);
          if (st && window.confirm(`${st.name} listeden çıkarılsın mı?`)) {
            state.students = state.students.filter((s) => s.id !== id);
            saveStudentsData();
            renderAquariumFishLayer();
            renderSidePanelList();
          }
        }
      });
    });
  }

  function toggleSidePanel(forceState) {
    state.panelOpen = typeof forceState === 'boolean' ? forceState : !state.panelOpen;
    document.getElementById(MODAL_ID)?.classList.toggle('is-tracking', state.panelOpen);
    const panel = document.getElementById('mmqSidePanel');
    const btn = document.getElementById('mmqTogglePanelBtn');
    if (panel) panel.classList.toggle('is-open', state.panelOpen);
    if (btn) btn.classList.toggle('is-active', state.panelOpen);
  }

  // ------------------------------------------------------------------------
  // YUVARLAK ETKİNLİK SAYACI (03:00)
  // ------------------------------------------------------------------------
  function updateTimerUI() {
    const timeEl = document.getElementById('mmqRingTimerText');
    const ringEl = document.getElementById('mmqRingProgress');
    const wrapEl = document.getElementById('mmqRoundTimerBtn');
    const rem = Math.max(0, state.timer.remainingSeconds);
    const total = Math.max(1, state.timer.totalSeconds);

    const mins = Math.floor(rem / 60);
    const secs = rem % 60;
    if (timeEl) {
      timeEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    if (ringEl) {
      const circumference = 2 * Math.PI * 28; // r=28 -> 175.93
      const ratio = rem / total;
      ringEl.style.strokeDasharray = `${circumference.toFixed(2)}`;
      ringEl.style.strokeDashoffset = `${(circumference * (1 - ratio)).toFixed(2)}`;
    }
    if (wrapEl) {
      wrapEl.classList.toggle('is-running', state.timer.running);
      wrapEl.classList.toggle('is-done', rem === 0);
    }
  }

  function startOrPauseTimer() {
    if (state.timer.running) {
      state.timer.running = false;
      if (state.timer.intervalId) {
        clearInterval(state.timer.intervalId);
        state.timer.intervalId = null;
      }
      updateTimerUI();
      return;
    }

    if (state.timer.remainingSeconds <= 0) {
      state.timer.remainingSeconds = state.timer.totalSeconds;
    }

    state.timer.running = true;
    updateTimerUI();
    state.timer.intervalId = setInterval(() => {
      if (!state.isOpen) return;
      state.timer.remainingSeconds = Math.max(0, state.timer.remainingSeconds - 1);
      updateTimerUI();
      if (state.timer.remainingSeconds <= 0) {
        state.timer.running = false;
        clearInterval(state.timer.intervalId);
        state.timer.intervalId = null;
        updateTimerUI();
        playTimerBell();
        showToast('⏰ Etkinlik süresi doldu!', true);
      }
    }, 1000);
  }

  function resetTimer() {
    state.timer.running = false;
    if (state.timer.intervalId) {
      clearInterval(state.timer.intervalId);
      state.timer.intervalId = null;
    }
    state.timer.remainingSeconds = state.timer.totalSeconds;
    updateTimerUI();
  }

  function adjustTimerMinutes(deltaMin) {
    const nextTotal = Math.min(1800, Math.max(60, state.timer.totalSeconds + deltaMin * 60));
    state.timer.totalSeconds = nextTotal;
    if (!state.timer.running) {
      state.timer.remainingSeconds = nextTotal;
    }
    updateTimerUI();
  }

  // ------------------------------------------------------------------------
  // SU ALTI ATMOSFERİ (KABARCIKLAR, MERCANLAR, YOSUNLAR, IŞIK HUZMELERİ)
  // ------------------------------------------------------------------------
  function buildSeaweedAndCoralsSvg() {
    const plants = [[78,234,1.27],[248,244,.94],[414,240,1.13],[945,236,1.06],[1210,244,1.04],[1380,241,1.26]];
    return `
      <div class="mmq-seafloor-wrap" aria-hidden="true">
        <svg class="mmq-seafloor-svg" viewBox="0 0 1440 270" preserveAspectRatio="none">
          <defs>
            <linearGradient id="mmqSandGrad" x2="8%" y2="100%"><stop stop-color="#c9e5bd"/><stop offset=".34" stop-color="#d2b77f"/><stop offset="1" stop-color="#826348"/></linearGradient>
            <linearGradient id="mmqReefMist" x2="0" y2="100%"><stop stop-color="#55c0b8" stop-opacity=".53"/><stop offset="1" stop-color="#12737e" stop-opacity="0"/></linearGradient>
            <linearGradient id="mmqKelp" x2="85%" y2="95%"><stop stop-color="#abf4a3"/><stop offset=".43" stop-color="#34bd85"/><stop offset="1" stop-color="#0b6e66"/></linearGradient>
            <linearGradient id="mmqCoral" x2="65%" y2="100%"><stop stop-color="#ffd4a5"/><stop offset="1" stop-color="#c95883"/></linearGradient>
          </defs>
          <path d="M0 160Q90 95 187 148T388 153Q503 197 552 126Q597 70 651 145T854 157Q988 102 1129 153T1440 148V270H0Z" fill="url(#mmqReefMist)"/>
          <path d="M0 216Q245 184 468 222T897 218Q1172 193 1440 211V270H0Z" fill="#649789"/>
          <path d="M0 229Q225 208 469 235T949 230Q1220 210 1440 230V270H0Z" fill="url(#mmqSandGrad)"/>
          <g opacity=".32" fill="none" stroke="#fff5d2" stroke-width="2"><path d="M0 241Q210 222 494 248T972 243T1440 243"/><path d="M77 259Q295 245 526 260T1095 254T1422 257"/></g>
          ${plants.map(([x,y,k],i)=>`<g transform="translate(${x} ${y}) scale(${k})"><g class="mmq-seaweed-sway ${i%2?'is-alt':''}" style="animation-delay:-${i*.8}s">
            <path d="M-7 0C-32-29-16-65-34-96C-48-118-39-143-47-163C-9-139-27-116-11-89C4-65 0-22 3 0Z" fill="url(#mmqKelp)"/>
            <path d="M-5 0C18-38-1-64 16-95C28-117 15-139 25-186C49-145 31-114 38-96C47-65 20-31 11 0Z" fill="url(#mmqKelp)"/>
            <path d="M6 0C20-32 46-39 50-75C52-97 64-101 70-123C87-85 63-62 57-45C48-19 32-14 21 0Z" fill="url(#mmqKelp)"/>
            <path d="M15-15Q35-70 28-139M-6-14Q-16-59-19-93" fill="none" stroke="#ebffcd" opacity=".49" stroke-width="2" stroke-linecap="round"/>
          </g></g>`).join('')}
          ${[[337,237],[805,244],[1295,244]].map(([x,y],i)=>`<g transform="translate(${x} ${y}) scale(${i===1?.65:1})"><path d="M0 2C-6-19-24-21-22-40C-21-48-9-48-5-26C-8-47-1-63 6-51L10-26C17-42 30-47 32-34C29-21 20-10 15 3Z" fill="url(#mmqCoral)" stroke="#a84e69" stroke-width="2"/></g>`).join('')}
        </svg>
      </div>
    `;
  }

  function buildForegroundRocksSvg() {
    return `<div class="mmq-seafloor-wrap mmq-foreground-rocks" aria-hidden="true">
        <svg class="mmq-seafloor-svg" viewBox="0 0 1440 270" preserveAspectRatio="none">
          <defs>
            <linearGradient id="mmqRock" x2="40%" y2="100%"><stop stop-color="#a2bdce"/><stop offset=".48" stop-color="#5d8792"/><stop offset="1" stop-color="#263c54"/></linearGradient>
          </defs>
          ${REEF_ROCKS.map(([x,y,k])=>`<g class="mmq-front-rock" transform="translate(${x} ${y}) scale(${k})">
            <ellipse cy="4" rx="79" ry="12" fill="#233247" opacity=".32"/>
            <path d="M-74 2-66-20-42-34-21-31 7-64 49-58 73-24 80 0Q4 12-74 2Z" fill="url(#mmqRock)" stroke="#234e60" stroke-width="2"/>
            <path d="M-21-31 7-64 49-58 25-40-7-31Z" fill="#c2d8d6" opacity=".54"/>
            <path d="M25-40 49-58 73-24 50-11 14-8Z" fill="#2e596b" opacity=".56"/>
            <path d="M-62-17Q-46-32-35-23M-10-26Q6-33 25-28" fill="none" stroke="#63c6a8" stroke-width="5" stroke-linecap="round"/>
          </g>`).join('')}
        </svg>
      </div>`;
  }

  function buildAmbientBubblesHtml() {
    let html = '';
    for (let i = 0; i < 20; i++) {
      const left = (4 + ((i * 19) % 92)).toFixed(1);
      const size = 10 + ((i * 7) % 20);
      const dur = 6.5 + ((i * 1.3) % 6.5);
      const delay = -((i * 1.1) % 7);
      html += `<span class="mmq-ambient-bubble" style="left:${left}%;width:${size}px;height:${size}px;animation-duration:${dur.toFixed(1)}s;animation-delay:${delay.toFixed(1)}s;"></span>`;
    }
    return html;
  }

  // ------------------------------------------------------------------------
  // CSS STİLLERİ (KENDİ KAPSÜLÜ İÇİNDE)
  // ------------------------------------------------------------------------
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      /* Popüler Oyunlar Vitrini Giriş Kartı */
      #arcadeHubSection .arcade-games-grid .arcade-game-card#arcadeCardAquariumGame {
        display: flex !important;
        border-color: #38BDF8 !important;
        border-bottom-color: #0284C7 !important;
      }
      #arcadeCardAquariumGame .banner-aquarium {
        background: linear-gradient(160deg, #0EA5E9 0%, #0369A1 55%, #064E3B 100%);
        position: relative;
        overflow: hidden;
      }
      #arcadeCardAquariumGame .scene-aquarium {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 14px;
        width: 100%;
        height: 100%;
        position: relative;
      }
      #arcadeCardAquariumGame .mini-fish-swim {
        font-size: 2.35rem;
        filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.28));
        animation: mmqMiniFishFloat 2.4s ease-in-out infinite alternate;
      }
      @keyframes mmqMiniFishFloat {
        0% { transform: translateY(4px) rotate(-4deg); }
        100% { transform: translateY(-6px) rotate(4deg); }
      }

      /* Sidebar Menü Butonu */
      #btnSidebarAquarium {
        background: linear-gradient(135deg, #ECFEFF 0%, #CFFAFE 100%) !important;
        border: 1.5px solid #22D3EE !important;
        border-bottom: 3.5px solid #0891B2 !important;
        color: #0E7490 !important;
        font-weight: 800 !important;
      }
      #btnSidebarAquarium:hover {
        background: linear-gradient(135deg, #CFFAFE 0%, #A5F3FC 100%) !important;
      }

      /* Tam Ekran Canlı Akvaryum Modalı */
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 99999;
        display: none;
        flex-direction: column;
        width: 100vw;
        height: 100dvh;
        overflow: hidden;
        background: radial-gradient(ellipse at 52% -5%, #78ebdf 0%, transparent 48%), linear-gradient(180deg,#14798d 0%,#155a83 38%,#0e355c 78%,#082744 100%);
        font-family: 'Nunito', 'Fredoka', sans-serif;
        user-select: none;
        -webkit-user-select: none;
      }
      #${MODAL_ID}.is-open {
        display: flex;
      }
      #${MODAL_ID} * {
        box-sizing: border-box;
      }

      /* Hareketli Su Altı Güneş Işığı Huzmeleri */
      #${MODAL_ID} .mmq-sunbeams {
        position: absolute;
        inset: 0;
        pointer-events: none;
        overflow: hidden;
        z-index: 1;
      }
      #${MODAL_ID} .mmq-beam {
        position: absolute;
        top: -20%;
        width: 170px;
        height: 130%;
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.24) 0%, rgba(186, 230, 253, 0.08) 55%, rgba(255, 255, 255, 0) 100%);
        transform-origin: top center;
        filter: blur(4px);
        animation: mmqBeamSway 9s ease-in-out infinite alternate;
      }
      #${MODAL_ID} .mmq-beam.b1 { left: 10%; transform: rotate(12deg); }
      #${MODAL_ID} .mmq-beam.b2 { left: 36%; width: 220px; animation-delay: -2.5s; transform: rotate(6deg); }
      #${MODAL_ID} .mmq-beam.b3 { left: 66%; width: 150px; animation-delay: -5s; transform: rotate(-7deg); }
      @keyframes mmqBeamSway {
        0% { opacity: 0.45; transform: rotate(8deg) scaleX(0.95); }
        100% { opacity: 0.85; transform: rotate(-4deg) scaleX(1.12); }
      }

      /* Sürekli Yükselen Su Kabarcıkları */
      #${MODAL_ID} .mmq-bubbles-layer {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 2;
      }
      #${MODAL_ID} .mmq-ambient-bubble {
        position: absolute;
        bottom: -40px;
        border-radius: 50%;
        background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.72), rgba(186, 230, 253, 0.16) 65%, rgba(255, 255, 255, 0.35));
        border: 1px solid rgba(255, 255, 255, 0.48);
        animation: mmqBubbleRise linear infinite;
      }
      @keyframes mmqBubbleRise {
        0% { transform: translateY(0) translateX(0) scale(0.8); opacity: 0; }
        10% { opacity: 0.78; }
        50% { transform: translateY(-50vh) translateX(14px) scale(1); }
        90% { opacity: 0.7; }
        100% { transform: translateY(-106vh) translateX(-10px) scale(1.15); opacity: 0; }
      }

      /* Zemin Mercan ve Yosunlar */
      #${MODAL_ID} .mmq-seafloor-wrap {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: min(78%, clamp(170px, 40vh, 345px));
        pointer-events: none;
        z-index: 3;
      }
      #${MODAL_ID} .mmq-seafloor-wrap.mmq-foreground-rocks {
        z-index: 11;
      }
      #${MODAL_ID} .mmq-seafloor-svg {
        width: 100%;
        height: 100%;
        display: block;
      }
      #${MODAL_ID} .mmq-seaweed-sway {
        transform-box: fill-box;
        transform-origin: center bottom;
        animation: mmqSeaweed 4.8s ease-in-out infinite alternate;
      }
      #${MODAL_ID} .mmq-seaweed-sway.is-alt {
        animation-duration: 5.8s;
        animation-delay: -2s;
      }
      @keyframes mmqSeaweed {
        0% { transform: rotate(-6deg); }
        100% { transform: rotate(7deg); }
      }

      /* Üst Bar */
      #${MODAL_ID} .mmq-topbar {
        position: relative;
        z-index: 30;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 18px;
        background: rgba(12, 74, 110, 0.56);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border-bottom: 1.5px solid rgba(186, 230, 253, 0.28);
        flex-shrink: 0;
      }
      #${MODAL_ID} .mmq-top-left,
      #${MODAL_ID} .mmq-top-right {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      #${MODAL_ID} .mmq-btn-pill {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 8px 15px;
        border-radius: 999px;
        border: 1.5px solid rgba(255, 255, 255, 0.35);
        border-bottom: 3.5px solid rgba(15, 23, 42, 0.35);
        background: rgba(255, 255, 255, 0.94);
        color: #0F172A;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.94rem;
        font-weight: 700;
        cursor: pointer;
        touch-action: manipulation;
        transition: transform 0.14s ease, background 0.14s ease;
      }
      #${MODAL_ID} .mmq-btn-pill:hover {
        transform: translateY(-2px);
        background: #FFFFFF;
      }
      #${MODAL_ID} .mmq-btn-pill.is-exit {
        background: #FEF2F2;
        border-color: #FCA5A5;
        border-bottom-color: #EF4444;
        color: #B91C1C;
      }
      #${MODAL_ID} .mmq-btn-pill.is-active {
        background: linear-gradient(135deg, #F59E0B 0%, #EA580C 100%);
        border-color: #FDE047;
        border-bottom-color: #9A3412;
        color: #FFFFFF;
      }
      #${MODAL_ID} .mmq-title-wrap {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      #${MODAL_ID} .mmq-title {
        margin: 0;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: clamp(1.1rem, 1.9vw, 1.48rem);
        color: #FFFFFF;
        text-shadow: 0 2px 6px rgba(15, 23, 42, 0.35);
      }
      #${MODAL_ID} .mmq-count-badge {
        padding: 4px 12px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.22);
        border: 1.5px solid rgba(255, 255, 255, 0.45);
        color: #FEF08A;
        font-size: 0.86rem;
        font-weight: 800;
      }

      /* Akvaryum Ana Alanı */
      #${MODAL_ID} .mmq-stage {
        position: relative;
        flex: 1;
        min-height: 0;
        width: 100%;
        overflow: hidden;
        z-index: 5;
      }
      #${MODAL_ID} .mmq-fish-layer,
      #${MODAL_ID} .mmq-food-layer,
      #${MODAL_ID} .mmq-fx-layer {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      #${MODAL_ID} .mmq-fish-layer {
        z-index: 10;
      }
      #${MODAL_ID} .mmq-food-layer {
        z-index: 12;
      }
      #${MODAL_ID} .mmq-fx-layer {
        z-index: 14;
      }

      #${MODAL_ID} .mmq-paint-bank { position:absolute; pointer-events:none; }
      #${MODAL_ID} .mmq-tracker-controls { padding: 7px 12px; background:#e8f5f6; color:#122b41; }
      #${MODAL_ID} .mmq-tracker-controls p { margin:0 0 5px; font-size:.83rem; font-weight:800; }
      #${MODAL_ID} .mmq-tracker-fields { display:flex; gap:5px; }
      #${MODAL_ID} .mmq-tracker-fields select { max-width:49%; border:1px solid #8dabb9; border-radius:10px; padding:4px; background:#fff; color:#123148; font:inherit; font-size:.8rem; }
      #${MODAL_ID} .mmq-growth-readout { display:flex; justify-content:space-between; align-items:center; gap:7px; color:#164e63; }
      #${MODAL_ID} .mmq-growth-readout strong { font-size:1.3rem; white-space:nowrap; font-variant-numeric:tabular-nums; }
      #${MODAL_ID} .mmq-growth-readout span { font-size:.78rem; text-align:right; }
      #${MODAL_ID} .mmq-growth-progress { height:8px; width:100%; accent-color:#137e7a; }
      #${MODAL_ID} .mmq-row-btn.mmq-reward { background:#fff0bc; border-color:#d7aa4d; color:#633806; min-height:36px; }
      #${MODAL_ID} .mmq-fish-feed { color:#bff7f3; font-weight:900; font-variant-numeric:tabular-nums; }
      @media (prefers-reduced-motion: reduce) {
        #${MODAL_ID} .mmq-seaweed-sway, #${MODAL_ID} .mmq-ambient-bubble, #${MODAL_ID} .mmq-beam, #${MODAL_ID} .mmq-fish-tail { animation:none; }
        #${MODAL_ID} .mmq-fish-entity { transition:none; }
      }
      body.mmq-aquarium-active #moli-floating-kura-fab { visibility:hidden !important; }
      #${MODAL_ID}.is-tracking .mmq-round-timer-dock { visibility:hidden; }
      #${MODAL_ID} .mmq-tracker-fields input { min-height:36px; }
      @media (max-width: 768px) {
        #${MODAL_ID} .mmq-side-panel { top:72px; bottom:73px; width:min(355px,calc(100vw - 12px)); }
      }
      #${MODAL_ID} #mmqWaitingArea {
        --mini-fish-w: 78px; --mini-fish-h: 62px; --mini-lane-h: 67px; --mini-bottom: 122px;
        position: absolute; z-index: 16; left: 10px; top: 8px;
        width: min(236px, 65%); box-sizing: border-box; border: 6px solid #965f37;
        border-radius: 16px; background: #713f26; color: #fff8df;
        box-shadow: 0 9px 18px #061c4066, inset 0 0 0 1px #41260d; overflow: hidden;
        border-image: none;
      }
      #${MODAL_ID} #mmqWaitingArea h3 {
        display:flex; align-items:center; justify-content:space-between; gap:8px;
        margin:0; padding:5px 9px; font:800 .73rem/1.15 system-ui,sans-serif;
        background:repeating-linear-gradient(176deg,#ffffff0e 0 2px,#2b140c22 3px 4px,transparent 5px 9px), linear-gradient(110deg,#724323,#ab7546,#784322);
        color:#fff8df;
      }
      #${MODAL_ID} #mmqWaitingCount { background:#392213b0; padding:2px 7px; border-radius:10px; font-variant-numeric:tabular-nums; }
      #${MODAL_ID} #mmqWaitingFish {
        position:relative; box-sizing:border-box; height:var(--mini-bottom);
        overflow:auto; scrollbar-width:thin; box-shadow:inset 0 0 8px #07162d;
        background:radial-gradient(ellipse at 38% -25%,#a1fff7a6,transparent 60%),
          radial-gradient(circle at 12% 55%,#c0f8f83d 0 2px,transparent 3px),
          radial-gradient(circle at 86% 36%,#c0f8f854 0 2px,transparent 3px),
          linear-gradient(177deg,transparent 0 88%,#c39d62 89%,#8d663e 100%),
          linear-gradient(#1e8d9f,#08536f 68%,#07354e);
      }
      #${MODAL_ID} .mmq-waiting-hint {
        position:absolute; inset:0; display:grid; place-items:center; padding:8px;
        font:800 .68rem/1.2 system-ui,sans-serif; color:#ddffff; text-shadow:0 1px 4px #062b46;
        pointer-events:none;
      }
      #${MODAL_ID} #mmqWaitingArea.is-drop-target { outline:2px dashed #dffbed; outline-offset:-4px; }
      #${MODAL_ID} #mmqWaitingArea.is-drop-over { outline:3px solid #a9ffc1; box-shadow:0 0 0 4px #99ffbb70; }
      #${MODAL_ID} .mmq-mini-water { position:relative; min-height:100%; height:calc(var(--sr) * var(--mini-lane-h)); --cols:var(--sc); --bob:var(--sbob); }
      #${MODAL_ID} .mmq-waiting-fish {
        --col:var(--si); --row:var(--sj); --lane-w:calc(100% / var(--cols));
        --start:calc(var(--col) * var(--lane-w) + 3px);
        --end:calc((var(--col) + 1) * var(--lane-w) - var(--mini-fish-w) - 3px);
        position:absolute; left:var(--start); top:calc(3px + var(--row) * var(--mini-lane-h));
        width:var(--mini-fish-w); height:var(--mini-fish-h); border:0; padding:0;
        background:transparent; color:white; cursor:grab; touch-action:none; user-select:none;
        animation:mmqMiniSwim var(--swim) ease-in-out var(--delay) infinite;
      }
      #${MODAL_ID} .mmq-mini-sprite {
        position:absolute; inset:1px 0 15px; filter:drop-shadow(0 2px 3px #082536b0);
        animation:mmqMiniTurn var(--swim) step-end var(--delay) infinite;
        pointer-events:none;
      }
      #${MODAL_ID} .mmq-mini-sprite .mmq-fish-svg { width:100%; height:100%; }
      #${MODAL_ID} .mmq-mini-avatar {
        position:absolute; top:calc(50% - 7px); left:50%; transform:translate(-50%,-50%);
        width:30px; height:30px; border-radius:50%; border:2px solid #dcfff2;
        background:#147688; color:#fff; display:grid; place-items:center; overflow:hidden;
        font:800 .66rem/1 system-ui,sans-serif; pointer-events:none;
      }
      #${MODAL_ID} .mmq-mini-avatar img { width:100%; height:100%; object-fit:cover; }
      #${MODAL_ID} .mmq-mini-name {
        position:absolute; bottom:1px; left:3px; right:3px; border-radius:8px;
        white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
        color:white; background:#073049ee; padding:2px; font:800 .65rem/1.1 system-ui,sans-serif;
        pointer-events:none;
      }
      #${MODAL_ID} .mmq-waiting-fish:focus-visible { outline:2px solid #fff19d; border-radius:8px; z-index:2; }
      #${MODAL_ID} .mmq-waiting-fish:hover { z-index:2; }
      @keyframes mmqMiniSwim {
        0%,100% { left:var(--start); transform:translateY(1px); }
        25% { transform:translateY(var(--bob)); }
        50% { left:max(var(--start),var(--end)); transform:translateY(-1px); }
        75% { transform:translateY(var(--bob)); }
      }
      @keyframes mmqMiniTurn { 0%,100% { transform:scaleX(1); } 50% { transform:scaleX(-1); } }
      #${MODAL_ID} .is-dragging { opacity:.08; }
      #${MODAL_ID} .mmq-drag-ghost {
        position:absolute; left:0; top:0; z-index:22; opacity:.92; pointer-events:none;
        animation:none; transition:none;
      }
      #${MODAL_ID} .mmq-drag-ghost .mmq-mini-sprite { animation:none; }
      #${MODAL_ID} .mmq-fish-entity img { pointer-events:none; }
      @media (min-width: 960px) {
        #${MODAL_ID} #mmqWaitingArea { width:min(426px,45%); --mini-bottom:149px; --mini-fish-w:112px; --mini-fish-h:69px; --mini-lane-h:73px; border-width:8px; }
        #${MODAL_ID} #mmqWaitingArea h3 { font-size:.86rem; padding:6px 10px; }
        #${MODAL_ID} .mmq-mini-water { height:calc(var(--wr) * var(--mini-lane-h)); --cols:var(--wc); --bob:var(--wbob); }
        #${MODAL_ID} .mmq-waiting-fish { --col:var(--wi); --row:var(--wj); }
        #${MODAL_ID} .mmq-mini-avatar { width:40px; height:40px; }
        #${MODAL_ID} .mmq-mini-name { font-size:.76rem; }
        #${MODAL_ID} .mmq-waiting-hint { font-size:.81rem; }
      }
      @media (max-height: 500px) {
        #${MODAL_ID} #mmqWaitingArea { --mini-bottom:82px; }
        #${MODAL_ID} .mmq-mini-water { --bob:3px; }
      }
      @media (prefers-reduced-motion: reduce) {
        #${MODAL_ID} .mmq-waiting-fish, #${MODAL_ID} .mmq-mini-sprite { animation:none; }
      }

      /* Yüzen Öğrenci Balığı */
      #${MODAL_ID} .mmq-fish-entity {
        position: absolute;
        left: 0;
        top: 0;
        background: transparent;
        border: none;
        padding: 0;
        pointer-events: auto;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transform-origin: center center;
        will-change: transform;
        touch-action: none;
        user-select: none;
        filter: drop-shadow(0 5px 8px rgba(0, 16, 37, .55));
        transition: width .38s ease, height .38s ease;
      }
      #${MODAL_ID} .mmq-fish-entity.lv-4 {
        filter: drop-shadow(0 0 14px rgba(250, 204, 21, 0.72));
      }
      #${MODAL_ID} .mmq-fish-entity.lv-5 {
        filter: drop-shadow(0 0 18px rgba(125, 211, 252, 0.88));
      }
      #${MODAL_ID} .mmq-fish-sprite-flip {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.28s ease;
      }
      #${MODAL_ID} .mmq-fish-entity.is-facing-left .mmq-fish-sprite-flip {
        transform: scaleX(-1);
      }
      #${MODAL_ID} .mmq-fish-svg {
        width: 100%;
        height: 100%;
        overflow: visible;
      }
      #${MODAL_ID} .mmq-fish-tail {
        transform-box: fill-box;
        transform-origin: right center;
        animation: mmqTailWag 0.55s ease-in-out infinite alternate;
      }
      #${MODAL_ID} .mmq-fish-entity.is-eating .mmq-fish-tail {
        animation-duration: 0.22s;
      }
      @keyframes mmqTailWag {
        0% { transform: rotate(-10deg) scaleX(0.94); }
        100% { transform: rotate(10deg) scaleX(1.04); }
      }

      /* Balığın Gövdesindeki Yuvarlak Fotoğraf (Ters Dönmez) */
      #${MODAL_ID} .mmq-fish-avatar {
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -48%);
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: 2.5px solid #FFFFFF;
        box-shadow: 0 3px 8px rgba(15, 23, 42, 0.35);
        overflow: hidden;
        background: #FFFFFF;
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: none;
      }
      #${MODAL_ID} .mmq-fish-entity.lv-1 .mmq-fish-avatar {
        width: 42px; height: 42px; border-width: 1.5px;
        box-shadow: 0 0 8px rgba(151, 243, 255, .48);
      }
      #${MODAL_ID} .mmq-hatch-pop { animation: mmqHatchPop .55s cubic-bezier(.22,.72,.28,1); }
      @keyframes mmqHatchPop {
        0% { transform: scale(.76); opacity: .65; }
        58% { transform: scale(1.14); }
        100% { transform: scale(1); opacity: 1; }
      }
      #${MODAL_ID} .mmq-fish-entity.lv-3 .mmq-fish-avatar { width: 42px; height: 42px; }
      #${MODAL_ID} .mmq-fish-entity.lv-4 .mmq-fish-avatar { width: 46px; height: 46px; border-color: #FDE047; }
      #${MODAL_ID} .mmq-fish-entity.lv-5 .mmq-fish-avatar { width: 52px; height: 52px; border-color: #FEF08A; }
      @media (min-width: 960px) {
        #${MODAL_ID} .mmq-fish-entity.lv-1 .mmq-fish-avatar { width:50px; height:50px; }
        #${MODAL_ID} .mmq-fish-entity.lv-1 .mmq-fish-sprite-flip .mmq-fish-svg { scale:1.12; }
        #${MODAL_ID} .mmq-fish-entity.lv-2 .mmq-fish-avatar { width:55px; height:55px; }
        #${MODAL_ID} .mmq-fish-entity.lv-3 .mmq-fish-avatar { width:62px; height:62px; }
        #${MODAL_ID} .mmq-fish-entity.lv-4 .mmq-fish-avatar { width:68px; height:68px; }
        #${MODAL_ID} .mmq-fish-entity.lv-5 .mmq-fish-avatar { width:76px; height:76px; }
      }
      #${MODAL_ID} .mmq-fish-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      #${MODAL_ID} .mmq-avatar-initials {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.9rem;
        font-weight: 800;
      }

      /* İsim + Seviye Yıldızı Etiketi (Düz Okunur) */
      #${MODAL_ID} .mmq-fish-label {
        position: absolute;
        left: 50%;
        top: calc(100% + 2px);
        transform: translateX(-50%);
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 9px;
        border-radius: 999px;
        background: rgba(5, 28, 51, 0.92);
        border: 1px solid rgba(255, 255, 255, 0.35);
        color: #FFFFFF;
        font-size: 0.76rem;
        font-weight: 800;
        white-space: nowrap;
        pointer-events: none;
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.25);
      }
      #${MODAL_ID} .mmq-fish-lvl-star {
        color: #FDE047;
        font-size: 0.72rem;
      }
      #${MODAL_ID} .mmq-fish-entity.hide-names .mmq-fish-label {
        display: none;
      }

      /* Düşen Balık Yemi */
      #${MODAL_ID} .mmq-food-pellet {
        position: absolute;
        left: 0;
        top: 0;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: radial-gradient(circle at 35% 30%, #FEF08A 0%, #F59E0B 55%, #B45309 100%);
        border: 2px solid #FFFFFF;
        box-shadow: 0 3px 8px rgba(245, 158, 11, 0.65);
      }

      /* Parıltı Efektleri */
      #${MODAL_ID} .mmq-sparkle-pop {
        position: absolute;
        font-size: 1.3rem;
        font-weight: 900;
        color: #FEF08A;
        text-shadow: 0 2px 6px rgba(15, 23, 42, 0.5);
        animation: mmqSparkleUp 0.9s ease-out forwards;
        pointer-events: none;
      }
      @keyframes mmqSparkleUp {
        0% { transform: translate(-50%, 0) scale(0.6); opacity: 1; }
        100% { transform: translate(-50%, -44px) scale(1.25); opacity: 0; }
      }

      /* Bildirim / Seviye Kutlama Toast */
      #${MODAL_ID} .mmq-toast {
        position: absolute;
        top: 76px;
        left: 50%;
        transform: translate(-50%, -20px);
        z-index: 40;
        padding: 10px 22px;
        border-radius: 999px;
        background: rgba(15, 23, 42, 0.88);
        border: 2px solid rgba(255, 255, 255, 0.35);
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.05rem;
        font-weight: 700;
        opacity: 0;
        pointer-events: none;
        transition: all 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35);
      }
      #${MODAL_ID} .mmq-toast.is-visible {
        opacity: 1;
        transform: translate(-50%, 0);
      }
      #${MODAL_ID} .mmq-toast.is-celebration {
        background: linear-gradient(135deg, #F59E0B 0%, #EA580C 100%);
        border-color: #FEF08A;
        font-size: 1.18rem;
      }

      /* Sağ Yoklama & Yönetim Paneli */
      #${MODAL_ID} .mmq-side-panel {
        position: absolute;
        top: 64px;
        right: 0;
        bottom: 66px;
        width: min(355px, 92vw);
        z-index: 32;
        background: rgba(255, 255, 255, 0.96);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border-left: 2px solid #BAE6FD;
        box-shadow: -12px 0 32px rgba(15, 23, 42, 0.24);
        display: flex;
        flex-direction: column;
        transform: translateX(102%);
        transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #${MODAL_ID} .mmq-side-panel.is-open {
        transform: translateX(0);
      }
      #${MODAL_ID} .mmq-panel-head {
        padding: 12px 14px;
        background: linear-gradient(135deg, #E0F2FE 0%, #F0F9FF 100%);
        border-bottom: 1.5px solid #BAE6FD;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      #${MODAL_ID} .mmq-panel-head h3 {
        margin: 0;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.05rem;
        color: #0C4A6E;
      }
      #${MODAL_ID} .mmq-add-row {
        padding: 10px 12px;
        display: flex;
        gap: 7px;
        border-bottom: 1px solid #E2E8F0;
      }
      #${MODAL_ID} #mmqDirectAdd[hidden], #${MODAL_ID} #mmqLinkedList[hidden] { display: none; }
      #${MODAL_ID} #mmqLinkedList {
        padding: 8px 12px;
        border-bottom: 1px solid #E2E8F0;
        color: #334155;
        font-size: 0.78rem;
      }
      #${MODAL_ID} #mmqLinkedList p { margin: 0 0 5px; }
      #${MODAL_ID} #mmqEditLinkedRoster { width: 100%; min-height: 40px; }
      #${MODAL_ID} .mmq-add-input {
        flex: 1;
        min-width: 0;
        padding: 8px 11px;
        border-radius: 12px;
        border: 1.5px solid #CBD5E1;
        font-family: inherit;
        font-size: 0.9rem;
        font-weight: 700;
        color: #0F172A;
      }
      #${MODAL_ID} .mmq-add-btn {
        padding: 8px 13px;
        border-radius: 12px;
        border: 1.5px solid #0284C7;
        border-bottom: 3px solid #0369A1;
        background: #0EA5E9;
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-weight: 700;
        cursor: pointer;
      }
      #${MODAL_ID} .mmq-bulk-photo {
        flex: 0 0 auto;
        padding: 8px 12px;
        border-bottom: 1px solid #E2E8F0;
        color: #334155;
        font-size: 0.78rem;
      }
      #${MODAL_ID} .mmq-bulk-photo .mmq-row-btn {
        width: 100%;
        min-height: 42px;
        background: #E0F2FE;
        color: #075985;
        border-color: #7DD3FC;
      }
      #${MODAL_ID} .mmq-bulk-photo .mmq-row-btn:disabled {
        cursor: wait;
        opacity: 0.65;
      }
      #${MODAL_ID} .mmq-bulk-photo p { margin: 5px 0 0; }
      #${MODAL_ID} .mmq-bulk-photo summary { margin-top: 5px; cursor: pointer; }
      #${MODAL_ID} .mmq-bulk-photo ul {
        max-height: min(19vh, 115px);
        overflow-y: auto;
        overflow-wrap: anywhere;
        margin: 5px 0 0;
        padding-left: 1.15rem;
      }
      #${MODAL_ID} .mmq-panel-list {
        flex: 1;
        overflow-y: auto;
        padding: 10px 12px;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      #${MODAL_ID} .mmq-panel-row {
        padding: 9px 10px;
        border-radius: 15px;
        background: #F8FAFC;
        border: 1.5px solid #E2E8F0;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      #${MODAL_ID} .mmq-panel-row.is-absent {
        opacity: 0.68;
        background: #F1F5F9;
      }
      #${MODAL_ID} .mmq-row-top {
        display: flex;
        align-items: center;
        gap: 9px;
      }
      #${MODAL_ID} .mmq-row-avatar {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        overflow: hidden;
        flex-shrink: 0;
        border: 2px solid #BAE6FD;
      }
      #${MODAL_ID} .mmq-row-avatar img,
      #${MODAL_ID} .mmq-row-avatar span {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #FFFFFF;
        font-weight: 800;
        font-size: 0.85rem;
      }
      #${MODAL_ID} .mmq-row-meta {
        flex: 1;
        min-width: 0;
      }
      #${MODAL_ID} .mmq-row-name {
        font-weight: 800;
        font-size: 0.92rem;
        color: #0F172A;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      #${MODAL_ID} .mmq-row-sub {
        font-size: 0.76rem;
        font-weight: 700;
        color: #475569;
      }
      #${MODAL_ID} .mmq-presence-toggle {
        padding: 4px 9px;
        border-radius: 999px;
        font-size: 0.73rem;
        font-weight: 800;
        border: 1.5px solid transparent;
        cursor: pointer;
      }
      #${MODAL_ID} .mmq-presence-toggle.is-on {
        background: #DCFCE7;
        border-color: #4ADE80;
        color: #166534;
      }
      #${MODAL_ID} .mmq-presence-toggle.is-off {
        background: #E2E8F0;
        border-color: #CBD5E1;
        color: #475569;
      }
      #${MODAL_ID} .mmq-row-actions {
        display: flex;
        gap: 6px;
      }
      #${MODAL_ID} .mmq-row-btn {
        flex: 1;
        padding: 5px 8px;
        border-radius: 10px;
        border: 1.5px solid #CBD5E1;
        background: #FFFFFF;
        font-family: inherit;
        font-size: 0.78rem;
        font-weight: 800;
        color: #1E293B;
        cursor: pointer;
      }
      #${MODAL_ID} .mmq-row-btn.is-feed {
        background: #FFFBEB;
        border-color: #FCD34D;
        color: #B45309;
      }
      #${MODAL_ID} .mmq-feed-adjust .mmq-row-btn { min-height:40px; }
      #${MODAL_ID} .mmq-row-btn.is-undo-feed {
        background:#f7fafc; border-color:#a1b5c6; color:#25394a;
      }
      #${MODAL_ID} .mmq-row-btn.is-undo-feed:disabled {
        opacity:.45; cursor:not-allowed;
      }
      #${MODAL_ID} .mmq-row-btn.is-photo {
        background: #F0F9FF;
        border-color: #BAE6FD;
        color: #0369A1;
      }
      #${MODAL_ID} .mmq-row-btn.is-del {
        flex: 0 0 34px;
        background: #FEF2F2;
        border-color: #FECACA;
      }
      #${MODAL_ID} .mmq-panel-footer {
        padding: 10px 12px;
        border-top: 1.5px solid #E2E8F0;
        background: #F8FAFC;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      #${MODAL_ID} .mmq-footer-btn {
        width: 100%;
        padding: 10px 12px;
        border-radius: 13px;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.94rem;
        font-weight: 700;
        cursor: pointer;
      }
      #${MODAL_ID} .mmq-footer-btn.is-feed-all {
        background: linear-gradient(135deg, #F59E0B 0%, #EA580C 100%);
        border: 1.5px solid #FB923C;
        border-bottom: 3.5px solid #C2410C;
        color: #FFFFFF;
      }
      #${MODAL_ID} .mmq-footer-btn.is-reset {
        background: #FFFFFF;
        border: 1.5px solid #CBD5E1;
        border-bottom: 3px solid #94A3B8;
        color: #475569;
        font-size: 0.85rem;
        padding: 8px 10px;
      }

      /* Alt Kontrol Barı */
      #${MODAL_ID} .mmq-bottombar {
        position: relative;
        z-index: 30;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 9px;
        padding: 9px 105px 10px 16px;
        background: rgba(12, 74, 110, 0.62);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border-top: 1.5px solid rgba(186, 230, 253, 0.25);
        flex-shrink: 0;
      }
      #${MODAL_ID} .mmq-ctrl-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 14px;
        border-radius: 999px;
        border: 1.5px solid rgba(255, 255, 255, 0.32);
        background: rgba(255, 255, 255, 0.16);
        color: #F8FAFC;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.88rem;
        font-weight: 700;
        cursor: pointer;
        touch-action: manipulation;
      }
      #${MODAL_ID} .mmq-ctrl-btn.is-on {
        background: #FFFFFF;
        border-color: #BAE6FD;
        color: #0369A1;
        box-shadow: 0 4px 12px rgba(2, 132, 199, 0.25);
      }

      /* Sağ Alt Yuvarlak Etkinlik Sayacı (03:00) */
      #${MODAL_ID} .mmq-round-timer-dock {
        position: fixed;
        right: 16px;
        bottom: 12px;
        z-index: 35;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
      }
      #${MODAL_ID} .mmq-round-timer-btn {
        position: relative;
        width: 72px;
        height: 72px;
        border-radius: 50%;
        border: none;
        padding: 0;
        background: rgba(15, 23, 42, 0.86);
        box-shadow: 0 10px 24px rgba(15, 23, 42, 0.45), 0 0 0 2px rgba(255, 255, 255, 0.35);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        touch-action: manipulation;
      }
      #${MODAL_ID} .mmq-round-timer-btn.is-running {
        box-shadow: 0 10px 24px rgba(14, 165, 233, 0.55), 0 0 0 2.5px #38BDF8;
      }
      #${MODAL_ID} .mmq-round-timer-btn.is-done {
        animation: mmqTimerBlink 0.7s ease-in-out infinite alternate;
      }
      @keyframes mmqTimerBlink {
        0% { box-shadow: 0 0 0 3px #F59E0B; }
        100% { box-shadow: 0 0 0 7px #EF4444; }
      }
      #${MODAL_ID} .mmq-ring-svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        transform: rotate(-90deg);
      }
      #${MODAL_ID} .mmq-ring-text {
        position: relative;
        z-index: 2;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.94rem;
        font-weight: 800;
        color: #FFFFFF;
      }
      #${MODAL_ID} .mmq-timer-mini-ctrls {
        display: flex;
        gap: 4px;
      }
      #${MODAL_ID} .mmq-timer-mini-btn {
        padding: 2px 7px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.4);
        background: rgba(15, 23, 42, 0.78);
        color: #E2E8F0;
        font-size: 0.7rem;
        font-weight: 800;
        cursor: pointer;
      }

      @media (max-width: 768px) {
        #${MODAL_ID} .mmq-topbar {
          padding: 8px 10px;
          gap: 6px;
        }
        #${MODAL_ID} .mmq-count-badge {
          display: none;
        }
        #${MODAL_ID} .mmq-btn-pill {
          padding: 6px 10px;
          font-size: 0.8rem;
        }
        #${MODAL_ID} .mmq-bottombar {
          padding: 8px 92px 8px 10px;
          gap: 6px;
        }
        #${MODAL_ID} .mmq-ctrl-btn {
          padding: 6px 10px;
          font-size: 0.76rem;
        }
        #${MODAL_ID} .mmq-round-timer-btn {
          width: 62px;
          height: 62px;
        }
        #${MODAL_ID} .mmq-ring-text {
          font-size: 0.82rem;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // ------------------------------------------------------------------------
  // MODAL KURULUMU VE ETKİLEŞİMLER
  // ------------------------------------------------------------------------
  function buildModal() {
    if (document.getElementById(MODAL_ID)) return;
    injectStyles();

    const modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Sınıf Akvaryumu');

    modal.innerHTML = `
      ${buildFishPaint()}
      <div class="mmq-sunbeams" aria-hidden="true">
        <div class="mmq-beam b1"></div>
        <div class="mmq-beam b2"></div>
        <div class="mmq-beam b3"></div>
      </div>

      <div class="mmq-bubbles-layer" aria-hidden="true">
        ${buildAmbientBubblesHtml()}
      </div>

      <header class="mmq-topbar">
        <div class="mmq-top-left">
          <button type="button" class="mmq-btn-pill is-exit" id="mmqExitBtn">← Çıkış</button>
          <div class="mmq-title-wrap">
            <h2 class="mmq-title">🐠 Sınıf Akvaryumu</h2>
            <span class="mmq-count-badge" id="mmqSwimmingCount">0 balık yüzüyor</span>
          </div>
        </div>
        <div class="mmq-top-right">
          <button type="button" class="mmq-btn-pill" id="mmqTogglePanelBtn" aria-label="Sınıf Listesi ve Yem Takibi">🍤 Yem Takibi</button>
          <button type="button" class="mmq-btn-pill" id="mmqFullscreenBtn" title="Tam Ekran Aç/Kapat">⛶ Tam Ekran</button>
        </div>
      </header>

      <main class="mmq-stage" id="mmqTankStage">
        <div class="mmq-fish-layer" id="mmqFishLayer"></div>
        <section id="mmqWaitingArea" aria-labelledby="mmqWaitingTitle">
          <h3 id="mmqWaitingTitle">Mini akvaryum <span id="mmqWaitingCount" aria-label="İçerideki balık sayısı">0</span></h3>
          <div id="mmqWaitingFish"></div>
        </section>
        <div class="mmq-food-layer" id="mmqFoodLayer"></div>
        <div class="mmq-fx-layer" id="mmqFxLayer"></div>
        ${buildSeaweedAndCoralsSvg()}
        ${buildForegroundRocksSvg()}
      </main>

      <div class="mmq-toast" id="mmqAquariumToast" aria-live="polite"></div>

      <aside class="mmq-side-panel" id="mmqSidePanel" aria-label="Yoklama ve Balık Yönetimi">
        <div class="mmq-panel-head">
          <h3>🍤 Yem ve Ödül Takibi</h3>
          <button type="button" class="mmq-row-btn" id="mmqClosePanelBtn" style="flex:0 0 auto;padding:4px 10px;">✕</button>
        </div>
        <div class="mmq-add-row" id="mmqDirectAdd">
          <input type="text" class="mmq-add-input" id="mmqAddStudentInput" placeholder="Yeni öğrenci adı..." maxlength="40">
          <button type="button" class="mmq-add-btn" id="mmqAddStudentBtn">+ Ekle</button>
        </div>
        <div id="mmqLinkedList" hidden>
          <p>Akvaryum, kaydedilen sınıf listesini gösterir.</p>
          <button type="button" class="mmq-row-btn" id="mmqEditLinkedRoster">✏️ Sınıf Listesini Düzenle</button>
        </div>
        <div class="mmq-bulk-photo">
          <button type="button" class="mmq-row-btn" id="mmqBulkPhotoBtn" aria-describedby="mmqBulkPhotoHint">📷 Toplu Fotoğraf Ekle</button>
          <p id="mmqBulkPhotoHint">Dosya adı: Ad Soyad.jpg. Fotoğraflar bu tarayıcıda kalır.</p>
          <p id="mmqBulkPhotoStatus" role="status"></p>
          <details id="mmqBulkPhotoDetails" hidden>
            <summary>Atlanan dosyalar</summary>
            <ul id="mmqBulkPhotoDetailList"></ul>
          </details>
        </div>
        <div class="mmq-tracker-controls">
          <p id="mmqTrackingSummary"></p>
          <div class="mmq-tracker-fields">
            <input type="search" id="mmqTrackerQuery" class="mmq-add-input" aria-label="Öğrenci ara" placeholder="Öğrenci ara">
            <select id="mmqTrackerOrder" aria-label="Öğrenci sıralaması"><option value="roster">Sınıf sırası</option><option value="feeds">En çok yem</option><option value="rewards">Ödül bekleyenler üstte</option></select>
          </div>
        </div>
        <div class="mmq-panel-list" id="mmqSideStudentList"></div>
        <div class="mmq-panel-footer">
          <button type="button" class="mmq-footer-btn is-feed-all" id="mmqFeedAllBtn">🌟 Tüm Sınıfı Besle</button>
          <button type="button" class="mmq-footer-btn is-reset" id="mmqResetGrowthBtn">🔄 Büyümeleri Sıfırla</button>
        </div>
      </aside>

      <footer class="mmq-bottombar">
        <button type="button" class="mmq-ctrl-btn" id="mmqBtnWaterSound">🫧 Su Sesi: Kapalı</button>
        <button type="button" class="mmq-ctrl-btn is-on" id="mmqBtnRewardSound">🔔 Ödül Sesi: Açık</button>
        <button type="button" class="mmq-ctrl-btn is-on" id="mmqBtnShowNames">🏷️ İsimler: Açık</button>
        <button type="button" class="mmq-ctrl-btn is-on" id="mmqBtnMotionMode">⚡ Hareket: Eğlenceli</button>
      </footer>

      <div class="mmq-round-timer-dock">
        <button type="button" class="mmq-round-timer-btn" id="mmqRoundTimerBtn" title="Etkinlik Sayacını Başlat / Durdur">
          <svg class="mmq-ring-svg" viewBox="0 0 68 68" aria-hidden="true">
            <circle cx="34" cy="34" r="28" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="5"/>
            <circle id="mmqRingProgress" cx="34" cy="34" r="28" fill="none" stroke="#38BDF8" stroke-width="5" stroke-linecap="round"/>
          </svg>
          <span class="mmq-ring-text" id="mmqRingTimerText">03:00</span>
        </button>
        <div class="mmq-timer-mini-ctrls">
          <button type="button" class="mmq-timer-mini-btn" id="mmqTimerMinusBtn" title="1 dk azalt">-1</button>
          <button type="button" class="mmq-timer-mini-btn" id="mmqTimerResetBtn" title="Sayacı sıfırla">↺</button>
          <button type="button" class="mmq-timer-mini-btn" id="mmqTimerPlusBtn" title="1 dk artır">+1</button>
        </div>
      </div>

      <input type="file" id="mmqPhotoFileInput" accept="image/*" style="display:none;">
      <input type="file" id="mmqBulkPhotoInput" accept=".jpg,.jpeg,.png,.webp" multiple style="display:none;">
    `;

    document.body.appendChild(modal);
    bindFishDrag(document.getElementById('mmqTankStage'));
    document.getElementById('mmqWaitingFish').addEventListener('click', (e) => {
      const button = e.target.closest('[data-release-fish]');
      if (button && !(e.detail > 0 && Number(button.dataset.skipClickUntil) > performance.now())) {
        setFishWaiting(button.dataset.releaseFish, false, e.detail === 0);
      }
    });

    document.getElementById('mmqExitBtn').addEventListener('click', closeAquarium);
    document.getElementById('mmqTogglePanelBtn').addEventListener('click', () => toggleSidePanel());
    document.getElementById('mmqClosePanelBtn').addEventListener('click', () => toggleSidePanel(false));
    document.getElementById('mmqTrackerQuery').addEventListener('input', (event) => {
      state.trackerQuery = event.target.value;
      renderSidePanelList();
    });
    document.getElementById('mmqTrackerOrder').addEventListener('change', (event) => {
      state.trackerOrder = event.target.value;
      renderSidePanelList();
    });

    document.getElementById('mmqFullscreenBtn').addEventListener('click', () => {
      try {
        if (!document.fullscreenElement) {
          modal.requestFullscreen?.();
        } else {
          document.exitFullscreen?.();
        }
      } catch (e) {}
    });

    const addInput = document.getElementById('mmqAddStudentInput');
    document.getElementById('mmqEditLinkedRoster').addEventListener('click', () => {
      if (typeof window.openMoliStudentPicker !== 'function') return;
      closeAquarium();
      window.openMoliStudentPicker();
    });
    const addStudentAction = () => {
      if (state.linkedRoster) return;
      const val = (addInput.value || '').trim();
      if (!val) return;
      const exists = state.students.some((s) => s.name.toLocaleLowerCase('tr-TR') === val.toLocaleLowerCase('tr-TR'));
      if (exists) {
        showToast('Bu öğrenci zaten akvaryumda!', false);
        return;
      }
      state.students.push({
        id: makeId(val, state.students.length),
        name: val,
        feeds: 0,
        present: true,
        photo: '',
        colorIdx: state.students.length % AVATAR_COLORS.length
      });
      addInput.value = '';
      saveStudentsData();
      renderAquariumFishLayer();
      renderSidePanelList();
      showToast(`🐠 ${val} akvaryuma katıldı!`, false);
    };

    document.getElementById('mmqAddStudentBtn').addEventListener('click', addStudentAction);
    addInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') addStudentAction();
    });

    document.getElementById('mmqFeedAllBtn').addEventListener('click', feedAllPresentStudents);
    document.getElementById('mmqResetGrowthBtn').addEventListener('click', () => {
      if (!window.confirm('Tüm öğrencilerin yem sayısı ve balık seviyesi sıfırlansın mı?')) return;
      state.students.forEach((s) => { s.feeds = 0; s.claimedRewards = 0; });
      saveStudentsData();
      renderAquariumFishLayer();
      renderSidePanelList();
      showToast('🔄 Tüm balıklar Minik Yavru (Lv.1) aşamasına sıfırlandı.', false);
    });

    const btnWater = document.getElementById('mmqBtnWaterSound');
    const btnReward = document.getElementById('mmqBtnRewardSound');
    const btnNames = document.getElementById('mmqBtnShowNames');
    const btnMotion = document.getElementById('mmqBtnMotionMode');

    function syncBottomControlsUI() {
      btnWater.textContent = state.settings.waterSound ? '🫧 Su Sesi: Açık' : '🫧 Su Sesi: Kapalı';
      btnWater.classList.toggle('is-on', state.settings.waterSound);

      btnReward.textContent = state.settings.rewardSound ? '🔔 Ödül Sesi: Açık' : '🔕 Ödül Sesi: Kapalı';
      btnReward.classList.toggle('is-on', state.settings.rewardSound);

      btnNames.textContent = state.settings.showNames ? '🏷️ İsimler: Açık' : '🏷️ İsimler: Gizli';
      btnNames.classList.toggle('is-on', state.settings.showNames);

      btnMotion.textContent = state.settings.motionMode === 'calm' ? '🌙 Hareket: Sakin' : '⚡ Hareket: Eğlenceli';
      btnMotion.classList.toggle('is-on', state.settings.motionMode === 'fun');
    }

    btnWater.addEventListener('click', () => {
      state.settings.waterSound = !state.settings.waterSound;
      if (state.settings.waterSound) startWaterSound();
      else stopWaterSound();
      syncBottomControlsUI();
    });

    btnReward.addEventListener('click', () => {
      state.settings.rewardSound = !state.settings.rewardSound;
      saveStudentsData();
      syncBottomControlsUI();
    });

    btnNames.addEventListener('click', () => {
      state.settings.showNames = !state.settings.showNames;
      saveStudentsData();
      renderAquariumFishLayer();
      syncBottomControlsUI();
    });

    btnMotion.addEventListener('click', () => {
      state.settings.motionMode = state.settings.motionMode === 'fun' ? 'calm' : 'fun';
      saveStudentsData();
      syncBottomControlsUI();
    });

    document.getElementById('mmqRoundTimerBtn').addEventListener('click', startOrPauseTimer);
    document.getElementById('mmqTimerMinusBtn').addEventListener('click', () => adjustTimerMinutes(-1));
    document.getElementById('mmqTimerResetBtn').addEventListener('click', resetTimer);
    document.getElementById('mmqTimerPlusBtn').addEventListener('click', () => adjustTimerMinutes(1));

    const photoInput = document.getElementById('mmqPhotoFileInput');
    photoInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        handlePhotoSelected(e.target.files[0]);
      }
    });

    const bulkInput = document.getElementById('mmqBulkPhotoInput');
    document.getElementById('mmqBulkPhotoBtn').addEventListener('click', () => {
      bulkInput.value = '';
      bulkInput.click();
    });
    bulkInput.addEventListener('change', () => {
      importStudentPhotos(Array.from(bulkInput.files || [])).catch(() => {
        document.getElementById('mmqBulkPhotoStatus').textContent = 'Fotoğraflar işlenemedi.';
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.isOpen) {
        closeAquarium();
      }
    });

    syncBottomControlsUI();
    updateTimerUI();
  }

  function openAquarium() {
    loadStudentsData();
    buildModal();
    state.isOpen = true;
    document.body.classList.add('mmq-aquarium-active');
    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.classList.add('is-open');

    // Açılışta buton durumlarını senkronize et
    const btnReward = document.getElementById('mmqBtnRewardSound');
    const btnNames = document.getElementById('mmqBtnShowNames');
    const btnMotion = document.getElementById('mmqBtnMotionMode');
    if (btnReward) {
      btnReward.textContent = state.settings.rewardSound ? '🔔 Ödül Sesi: Açık' : '🔕 Ödül Sesi: Kapalı';
      btnReward.classList.toggle('is-on', state.settings.rewardSound);
    }
    if (btnNames) {
      btnNames.textContent = state.settings.showNames ? '🏷️ İsimler: Açık' : '🏷️ İsimler: Gizli';
      btnNames.classList.toggle('is-on', state.settings.showNames);
    }
    if (btnMotion) {
      btnMotion.textContent = state.settings.motionMode === 'calm' ? '🌙 Hareket: Sakin' : '⚡ Hareket: Eğlenceli';
      btnMotion.classList.toggle('is-on', state.settings.motionMode === 'fun');
    }

    renderAquariumFishLayer();
    renderSidePanelList();
    updateTimerUI();

    if (state.settings.waterSound) {
      startWaterSound();
    }

    state.lastFrameAt = 0;
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(stepPhysics);
  }

  function closeAquarium() {
    state.isOpen = false;
    clearFishDrag();
    state.waitingFish.clear();
    document.body.classList.remove('mmq-aquarium-active');
    toggleSidePanel(false);
    stopWaterSound();
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    if (state.timer.intervalId) {
      clearInterval(state.timer.intervalId);
      state.timer.intervalId = null;
      state.timer.running = false;
    }
    state.foods.forEach((f) => { if (f.el) f.el.remove(); });
    state.foods = [];
    if (document.fullscreenElement) {
      try { document.exitFullscreen?.(); } catch (e) {}
    }
    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.classList.remove('is-open');
  }

  function refreshLinkedRoster() {
    if (!state.isOpen) return;
    loadStudentsData();
    renderAquariumFishLayer();
    renderSidePanelList();
  }

  window.addEventListener('moli:class-roster-saved', refreshLinkedRoster);
  window.addEventListener('storage', (e) => {
    if (e.storageArea === localStorage && (e.key === STORAGE_KEY_PICKER_LIST || e.key === null)) {
      refreshLinkedRoster();
    }
  });
  window.openMoliAquarium = openAquarium;
  window.closeMoliAquarium = closeAquarium;

  // ------------------------------------------------------------------------
  // GİRİŞ KARTLARI & ÖĞRETMEN ARAÇLARI ENJEKSİYONU
  // ------------------------------------------------------------------------
  function injectEntryPoints() {
    injectStyles();

    // 1) Popüler Oyunlar vitrinine "🐠 Sınıf Akvaryumu" kartı
    const arcadeGrid = document.querySelector('#arcadeHubSection .arcade-games-grid');
    if (arcadeGrid && !document.getElementById('arcadeCardAquariumGame')) {
      const card = document.createElement('div');
      card.className = 'arcade-game-card theme-aquarium';
      card.id = 'arcadeCardAquariumGame';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('data-open-moli-aquarium', '1');
      card.innerHTML = `
        <div class="arcade-card-hero-banner banner-aquarium" aria-hidden="true">
          <div class="scene-aquarium">
            <span class="mini-fish-swim">🐠</span>
            <span class="mini-fish-swim" style="animation-delay:-0.8s;font-size:2rem;">🐟</span>
            <span class="mini-fish-swim" style="animation-delay:-1.5s;font-size:2.1rem;">🐬</span>
            <span class="badge-blinking-new">🐠 CANLI AKVARYUM</span>
          </div>
        </div>
        <div class="arcade-card-top">
          <span class="arcade-card-tag">🐠 Sınıf Ödül &amp; Yoklama</span>
          <span class="arcade-card-chip chip-sky">✨ 5 Evrim Seviyesi</span>
        </div>
        <h3 class="arcade-card-title">🐠 Sınıf Akvaryumu: Balık Evrimi</h3>
        <p class="arcade-card-desc">Her öğrenciye fotoğraflı bir balık ver! Yem verdikçe balıklar büyüyüp evrim geçirsin; canlı su altı atmosferiyle dersi renklendir!</p>
        <div class="arcade-card-badges">
          <span>📷 Öğrenci Fotoğraflı</span>
          <span>🍤 Yem &amp; 5 Evrim</span>
        </div>
        <button class="arcade-card-play-btn" type="button">Akvaryumu Aç ›</button>
      `;

      const memCard = document.getElementById('arcadeCardMemoryGame');
      if (memCard && memCard.nextSibling) {
        arcadeGrid.insertBefore(card, memCard.nextSibling);
      } else {
        arcadeGrid.appendChild(card);
      }

      card.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openAquarium();
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openAquarium();
        }
      });
    }

    // 2) Sağ Çekmece Menü Öğretmen Araçları Listesine "🐠 Sınıf Akvaryumu" Butonu
    const toolsList = document.querySelector('#appSidebar .sidebar-tools-list');
    if (toolsList && !document.getElementById('btnSidebarAquarium')) {
      const btn = document.createElement('button');
      btn.className = 'sidebar-tool-btn';
      btn.id = 'btnSidebarAquarium';
      btn.type = 'button';
      btn.title = 'Fotoğraflı ve İsimli Hareketli Sınıf Akvaryumunu Aç';
      btn.innerHTML = `
        <span class="tool-icon" aria-hidden="true">🐠</span>
        <span class="tool-label">Sınıf Akvaryumu</span>
      `;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (typeof window.closeMobileSidebar === 'function') {
          window.closeMobileSidebar();
        }
        openAquarium();
      });
      toolsList.insertBefore(btn, toolsList.firstChild);
    }

    // 3) Öğretmen Araçları Penceresine (.tt-tabs-nav) Kısayol Butonu
    const ttTabs = document.querySelector('#modalTeacherTools .tt-tabs-nav');
    if (ttTabs && !document.getElementById('btnTtTabAquarium')) {
      const ttBtn = document.createElement('button');
      ttBtn.className = 'tt-tab-btn';
      ttBtn.id = 'btnTtTabAquarium';
      ttBtn.type = 'button';
      ttBtn.innerHTML = `<span aria-hidden="true">🐠</span><span>Sınıf Akvaryumu</span>`;
      ttBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const modalTT = document.getElementById('modalTeacherTools');
        if (modalTT) modalTT.classList.add('hide');
        openAquarium();
      });
      ttTabs.appendChild(ttBtn);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectEntryPoints);
  } else {
    injectEntryPoints();
  }
})();
