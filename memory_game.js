/**
 * ==========================================================================
 * DERSE Bİ' MOLA - BAĞIMSIZ KART EŞLEŞTİRME & HAFIZA OYUNU (memory_game.js)
 * (Görsel Yükseltme: Büyük, Profesyonel 3D Fluent İllüstrasyonlu & 3D Kartlar)
 * - Popüler Oyunlar vitrininde "🃏 Kart Eşleştirme" kartını görünür yapar ve
 *   tıklandığında tam ekran bağımsız pencere (#moli-memory-modal,
 *   position: fixed; inset: 0; z-index: 99999;) açar.
 * - 5 Konu Sekmesi:
 *   1) 📖 1. Sınıf Okuma (Kelime - 3D Görsel)
 *   2) ✖️ Çarpma (İşlem - Sonuç)
 *   3) 🕒 Saatler (3D Analog Saat - Dijital)
 *   4) 🍕 Kesirler (3D Pasta Şekil - Kesir)
 *   5) 🇬🇧 İngilizce (Kelime - 3D Görsel)
 * - Profesyonel 3D Görseller:
 *   * Yüksek çözünürlüklü 3D Fluent Emoji PNG (Animated-Fluent-Emojis CDN) +
 *     yerel assets/icons/3d/ yedeği + onerror ile kırık resim göstermeden
 *     anında büyük 3D gölgeli (drop-shadow) emojiye düşen çift katmanlı yapı.
 * - Büyük Kartlar (max-width: 1150px; gap: 18px; min-height: 155px-175px),
 *   perspective: 1200px gerçek 3D çevirme, parlak cam yansımalı kapalı yüz ve
 *   altın/yeşil 3D parıltılı eşleşme animasyonu.
 * - app.js ve diğer oyun dosyalarına kesinlikle dokunmaz.
 * ==========================================================================
 */
(function () {
  'use strict';

  const MODAL_ID = 'moli-memory-modal';
  const STYLE_ID = 'moli-memory-game-styles';
  const CONFETTI_CANVAS_ID = 'moli-memory-confetti-canvas';
  const FLUENT_CDN_BASE = 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis';

  // 1) 📖 1. SINIF OKUMA (KELİME - 3D FLUENT GÖRSEL ÇİFTLERİ)
  const READING1_PAIRS = [
    {
      id: 'r1',
      word: 'ELMA',
      emoji: '🍎',
      cdn: `${FLUENT_CDN_BASE}/Food/Red%20Apple.png`,
      local: 'assets/icons/3d/apple.webp',
      spoken: 'Elma!'
    },
    {
      id: 'r2',
      word: 'LALE',
      emoji: '🌷',
      cdn: `${FLUENT_CDN_BASE}/Animals/Tulip.png`,
      local: 'assets/icons/3d/hibiscus.webp',
      spoken: 'Lale!'
    },
    {
      id: 'r3',
      word: 'AT',
      emoji: '🐴',
      cdn: `${FLUENT_CDN_BASE}/Animals/Horse%20Face.png`,
      local: 'assets/icons/3d/horse.webp',
      spoken: 'At!'
    },
    {
      id: 'r4',
      word: 'ROKET',
      emoji: '🚀',
      cdn: `${FLUENT_CDN_BASE}/Travel%20and%20places/Rocket.png`,
      local: 'assets/icons/3d/rocket.webp',
      spoken: 'Roket!'
    },
    {
      id: 'r5',
      word: 'ARABA',
      emoji: '🚗',
      cdn: `${FLUENT_CDN_BASE}/Travel%20and%20places/Automobile.png`,
      local: 'assets/icons/3d/car.webp',
      spoken: 'Araba!'
    },
    {
      id: 'r6',
      word: 'KALEM',
      emoji: '✏️',
      cdn: `${FLUENT_CDN_BASE}/Objects/Pencil.png`,
      local: 'assets/icons/3d/open_book.webp',
      spoken: 'Kalem!'
    },
    {
      id: 'r7',
      word: 'BALON',
      emoji: '🎈',
      cdn: `${FLUENT_CDN_BASE}/Activities/Balloon.png`,
      local: 'assets/icons/3d/balloon.webp',
      spoken: 'Balon!'
    },
    {
      id: 'r8',
      word: 'ARI',
      emoji: '🐝',
      cdn: `${FLUENT_CDN_BASE}/Animals/Honeybee.png`,
      local: 'assets/icons/3d/honeybee.webp',
      spoken: 'Arı!'
    },
    {
      id: 'r9',
      word: 'İNEK',
      emoji: '🐄',
      cdn: `${FLUENT_CDN_BASE}/Animals/Cow%20Face.png`,
      local: 'assets/icons/3d/cow.webp',
      spoken: 'İnek!'
    },
    {
      id: 'r10',
      word: 'KEDİ',
      emoji: '🐱',
      cdn: `${FLUENT_CDN_BASE}/Animals/Cat%20Face.png`,
      local: 'assets/icons/3d/cat.webp',
      spoken: 'Kedi!'
    },
    {
      id: 'r11',
      word: 'ÖRDEK',
      emoji: '🦆',
      cdn: `${FLUENT_CDN_BASE}/Animals/Duck.png`,
      local: 'assets/icons/3d/duck.webp',
      spoken: 'Ördek!'
    },
    {
      id: 'r12',
      word: 'ÜZÜM',
      emoji: '🍇',
      cdn: `${FLUENT_CDN_BASE}/Food/Grapes.png`,
      local: 'assets/icons/3d/grapes.webp',
      spoken: 'Üzüm!'
    },
    {
      id: 'r13',
      word: 'YILDIZ',
      emoji: '⭐',
      cdn: `${FLUENT_CDN_BASE}/Travel%20and%20places/Star.png`,
      local: 'assets/icons/3d/star.webp',
      spoken: 'Yıldız!'
    },
    {
      id: 'r14',
      word: 'BALIK',
      emoji: '🐟',
      cdn: `${FLUENT_CDN_BASE}/Animals/Fish.png`,
      local: 'assets/icons/3d/fish.webp',
      spoken: 'Balık!'
    },
    {
      id: 'r15',
      word: 'ÇİLEK',
      emoji: '🍓',
      cdn: `${FLUENT_CDN_BASE}/Food/Strawberry.png`,
      local: 'assets/icons/3d/strawberry.webp',
      spoken: 'Çilek!'
    },
    {
      id: 'r16',
      word: 'GÜNEŞ',
      emoji: '☀️',
      cdn: `${FLUENT_CDN_BASE}/Travel%20and%20places/Sun.png`,
      local: 'assets/icons/3d/sun.webp',
      spoken: 'Güneş!'
    },
    {
      id: 'r17',
      word: 'KELEBEK',
      emoji: '🦋',
      cdn: `${FLUENT_CDN_BASE}/Animals/Butterfly.png`,
      local: 'assets/icons/3d/butterfly.webp',
      spoken: 'Kelebek!'
    },
    {
      id: 'r18',
      word: 'UÇAK',
      emoji: '✈️',
      cdn: `${FLUENT_CDN_BASE}/Travel%20and%20places/Airplane.png`,
      local: 'assets/icons/3d/airplane.webp',
      spoken: 'Uçak!'
    },
    {
      id: 'r19',
      word: 'KİTAP',
      emoji: '📘',
      cdn: `${FLUENT_CDN_BASE}/Objects/Books.png`,
      local: 'assets/icons/3d/books.webp',
      spoken: 'Kitap!'
    },
    {
      id: 'r20',
      word: 'TAVŞAN',
      emoji: '🐰',
      cdn: `${FLUENT_CDN_BASE}/Animals/Rabbit%20Face.png`,
      local: 'assets/icons/3d/rabbit.webp',
      spoken: 'Tavşan!'
    },
    {
      id: 'r21',
      word: 'FİL',
      emoji: '🐘',
      cdn: `${FLUENT_CDN_BASE}/Animals/Elephant.png`,
      local: 'assets/icons/3d/elephant.webp',
      spoken: 'Fil!'
    },
    {
      id: 'r22',
      word: 'ÇİÇEK',
      emoji: '🌻',
      cdn: `${FLUENT_CDN_BASE}/Animals/Sunflower.png`,
      local: 'assets/icons/3d/sunflower.webp',
      spoken: 'Çiçek!'
    }
  ];

  // 2) ✖️ ÇARPMA (İŞLEM - SONUÇ ÇİFTLERİ)
  const MULTIPLICATION_PAIRS = [
    { id: 'm1', op: '2 × 3', res: '6', spoken: 'İki kere üç, altı!' },
    { id: 'm2', op: '3 × 4', res: '12', spoken: 'Üç kere dört, on iki!' },
    { id: 'm3', op: '4 × 5', res: '20', spoken: 'Dört kere beş, yirmi!' },
    { id: 'm4', op: '3 × 5', res: '15', spoken: 'Üç kere beş, on beş!' },
    { id: 'm5', op: '4 × 4', res: '16', spoken: 'Dört kere dört, on altı!' },
    { id: 'm6', op: '5 × 5', res: '25', spoken: 'Beş kere beş, yirmi beş!' },
    { id: 'm7', op: '6 × 4', res: '24', spoken: 'Altı kere dört, yirmi dört!' },
    { id: 'm8', op: '6 × 7', res: '42', spoken: 'Altı kere yedi, kırk iki!' },
    { id: 'm9', op: '7 × 8', res: '56', spoken: 'Yedi kere sekiz, elli altı!' },
    { id: 'm10', op: '8 × 9', res: '72', spoken: 'Sekiz kere dokuz, yetmiş iki!' },
    { id: 'm11', op: '9 × 9', res: '81', spoken: 'Dokuz kere dokuz, seksen bir!' },
    { id: 'm12', op: '6 × 8', res: '48', spoken: 'Altı kere sekiz, kırk sekiz!' },
    { id: 'm13', op: '7 × 7', res: '49', spoken: 'Yedi kere yedi, kırk dokuz!' },
    { id: 'm14', op: '9 × 6', res: '54', spoken: 'Dokuz kere altı, elli dört!' },
    { id: 'm15', op: '8 × 4', res: '32', spoken: 'Sekiz kere dört, otuz iki!' },
    { id: 'm16', op: '7 × 5', res: '35', spoken: 'Yedi kere beş, otuz beş!' }
  ];

  // 3) 🕒 SAATLER (ANALOG SAAT SVG - DİJİTAL SAAT ÇİFTLERİ)
  const CLOCK_PAIRS = [
    { id: 'c1', time: '03:00', label: 'Saat Tam 3', spoken: 'Saat tam üç! 03:00' },
    { id: 'c2', time: '03:30', label: 'Üç Buçuk', spoken: 'Saat üç buçuk! 03:30' },
    { id: 'c3', time: '06:00', label: 'Saat Tam 6', spoken: 'Saat tam altı! 06:00' },
    { id: 'c4', time: '07:15', label: 'Yediyi Çeyrek Geçiyor', spoken: 'Yediyi çeyrek geçiyor! 07:15' },
    { id: 'c5', time: '08:30', label: 'Sekiz Buçuk', spoken: 'Saat sekiz buçuk! 08:30' },
    { id: 'c6', time: '09:45', label: 'Ona Çeyrek Var', spoken: 'Ona çeyrek var! 09:45' },
    { id: 'c7', time: '10:15', label: 'Onu Çeyrek Geçiyor', spoken: 'Onu çeyrek geçiyor! 10:15' },
    { id: 'c8', time: '12:00', label: 'Saat Tam 12', spoken: 'Saat tam on iki! 12:00' },
    { id: 'c9', time: '01:30', label: 'Bir Buçuk', spoken: 'Saat bir buçuk! 01:30' },
    { id: 'c10', time: '04:45', label: 'Beşe Çeyrek Var', spoken: 'Beşe çeyrek var! 04:45' },
    { id: 'c11', time: '02:15', label: 'İkiyi Çeyrek Geçiyor', spoken: 'İkiyi çeyrek geçiyor! 02:15' },
    { id: 'c12', time: '11:30', label: 'On Bir Buçuk', spoken: 'Saat on bir buçuk! 11:30' }
  ];

  // 4) 🍕 KESİRLER (RENKLİ PASTA ŞEKLİ - KESİR GÖSTERİMİ)
  const FRACTION_PAIRS = [
    { id: 'f1', frac: '1/2', title: 'Yarım', spoken: 'İkide bir, yani yarım!' },
    { id: 'f2', frac: '1/4', title: 'Çeyrek', spoken: 'Dörtte bir, yani çeyrek!' },
    { id: 'f3', frac: '3/4', title: 'Dörtte Üç', spoken: 'Dörtte üç!' },
    { id: 'f4', frac: '1/3', title: 'Üçte Bir', spoken: 'Üçte bir!' },
    { id: 'f5', frac: '2/3', title: 'Üçte İki', spoken: 'Üçte iki!' },
    { id: 'f6', frac: '2/5', title: 'Beşte İki', spoken: 'Beşte iki!' },
    { id: 'f7', frac: '3/5', title: 'Beşte Üç', spoken: 'Beşte üç!' },
    { id: 'f8', frac: '4/5', title: 'Beşte Dört', spoken: 'Beşte dört!' },
    { id: 'f9', frac: '5/8', title: 'Sekizde Beş', spoken: 'Sekizde beş!' },
    { id: 'f10', frac: '3/8', title: 'Sekizde Üç', spoken: 'Sekizde üç!' },
    { id: 'f11', frac: '5/6', title: 'Altıda Beş', spoken: 'Altıda beş!' },
    { id: 'f12', frac: '4/4', title: 'Bir Tam', spoken: 'Dörtte dört, yani bir tam!' }
  ];

  // 5) 🇬🇧 İNGİLİZCE (KELİME - 3D FLUENT GÖRSEL & TÜRKÇE İPUCU)
  const ENGLISH_PAIRS = [
    {
      id: 'e1',
      word: 'APPLE',
      tr: 'Elma',
      emoji: '🍎',
      cdn: `${FLUENT_CDN_BASE}/Food/Red%20Apple.png`,
      local: 'assets/icons/3d/apple.webp',
      spoken: 'Apple! Elma.'
    },
    {
      id: 'e2',
      word: 'CAT',
      tr: 'Kedi',
      emoji: '🐱',
      cdn: `${FLUENT_CDN_BASE}/Animals/Cat%20Face.png`,
      local: 'assets/icons/3d/cat.webp',
      spoken: 'Cat! Kedi.'
    },
    {
      id: 'e3',
      word: 'DOG',
      tr: 'Köpek',
      emoji: '🐶',
      cdn: `${FLUENT_CDN_BASE}/Animals/Dog%20Face.png`,
      local: 'assets/icons/3d/dog.webp',
      spoken: 'Dog! Köpek.'
    },
    {
      id: 'e4',
      word: 'SUN',
      tr: 'Güneş',
      emoji: '☀️',
      cdn: `${FLUENT_CDN_BASE}/Travel%20and%20places/Sun.png`,
      local: 'assets/icons/3d/sun.webp',
      spoken: 'Sun! Güneş.'
    },
    {
      id: 'e5',
      word: 'BOOK',
      tr: 'Kitap',
      emoji: '📘',
      cdn: `${FLUENT_CDN_BASE}/Objects/Books.png`,
      local: 'assets/icons/3d/books.webp',
      spoken: 'Book! Kitap.'
    },
    {
      id: 'e6',
      word: 'CAR',
      tr: 'Araba',
      emoji: '🚗',
      cdn: `${FLUENT_CDN_BASE}/Travel%20and%20places/Automobile.png`,
      local: 'assets/icons/3d/car.webp',
      spoken: 'Car! Araba.'
    },
    {
      id: 'e7',
      word: 'FISH',
      tr: 'Balık',
      emoji: '🐟',
      cdn: `${FLUENT_CDN_BASE}/Animals/Fish.png`,
      local: 'assets/icons/3d/fish.webp',
      spoken: 'Fish! Balık.'
    },
    {
      id: 'e8',
      word: 'STAR',
      tr: 'Yıldız',
      emoji: '⭐',
      cdn: `${FLUENT_CDN_BASE}/Travel%20and%20places/Star.png`,
      local: 'assets/icons/3d/star.webp',
      spoken: 'Star! Yıldız.'
    },
    {
      id: 'e9',
      word: 'BANANA',
      tr: 'Muz',
      emoji: '🍌',
      cdn: `${FLUENT_CDN_BASE}/Food/Banana.png`,
      local: 'assets/icons/3d/banana.webp',
      spoken: 'Banana! Muz.'
    },
    {
      id: 'e10',
      word: 'BIRD',
      tr: 'Kuş',
      emoji: '🐦',
      cdn: `${FLUENT_CDN_BASE}/Animals/Bird.png`,
      local: 'assets/icons/3d/bird.webp',
      spoken: 'Bird! Kuş.'
    },
    {
      id: 'e11',
      word: 'ROCKET',
      tr: 'Roket',
      emoji: '🚀',
      cdn: `${FLUENT_CDN_BASE}/Travel%20and%20places/Rocket.png`,
      local: 'assets/icons/3d/rocket.webp',
      spoken: 'Rocket! Roket.'
    },
    {
      id: 'e12',
      word: 'LION',
      tr: 'Aslan',
      emoji: '🦁',
      cdn: `${FLUENT_CDN_BASE}/Animals/Lion.png`,
      local: 'assets/icons/3d/lion.webp',
      spoken: 'Lion! Aslan.'
    },
    {
      id: 'e13',
      word: 'BALL',
      tr: 'Top',
      emoji: '⚽',
      cdn: `${FLUENT_CDN_BASE}/Activities/Soccer%20Ball.png`,
      local: 'assets/icons/3d/soccer.webp',
      spoken: 'Ball! Top.'
    },
    {
      id: 'e14',
      word: 'TURTLE',
      tr: 'Kaplumbağa',
      emoji: '🐢',
      cdn: `${FLUENT_CDN_BASE}/Animals/Turtle.png`,
      local: 'assets/icons/3d/turtle.webp',
      spoken: 'Turtle! Kaplumbağa.'
    }
  ];

  const MEMORY_TOPICS = {
    reading1: {
      id: 'reading1',
      tabLabel: '📖 1. Sınıf Okuma (Kelime-Görsel)',
      subtitle: 'Kelime kartı ile 3D görselini eşleştir!'
    },
    mult: {
      id: 'mult',
      tabLabel: '✖️ Çarpma (İşlem-Sonuç)',
      subtitle: 'Çarpma işlemi ile doğru sonucu eşleştir!'
    },
    clock: {
      id: 'clock',
      tabLabel: '🕒 Saatler (Analog Saat-Dijital)',
      subtitle: 'Analog saat ile dijital saati eşleştir!'
    },
    fractions: {
      id: 'fractions',
      tabLabel: '🍕 Kesirler (Şekil-Kesir)',
      subtitle: 'Boyalı kesir pastası ile kesir sayısını eşleştir!'
    },
    english: {
      id: 'english',
      tabLabel: '🇬🇧 İngilizce (Kelime-Görsel)',
      subtitle: 'İngilizce kelime ile 3D görselini eşleştir!'
    }
  };

  const state = {
    isOpen: false,
    activeTopicId: 'reading1',
    cardCount: 12, // 12 (6 çift) veya 16 (8 çift)
    players: 1, // 1 veya 2 kişilik
    turn: 1,
    p1Score: 0,
    p2Score: 0,
    cards: [],
    flippedIndices: [],
    matchedPairs: 0,
    moves: 0,
    busy: false,
    elapsedSeconds: 0,
    clockTimer: null,
    isFinished: false,
    audioCtx: null
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function formatDuration(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  // PROFESYONEL 3D FLUENT GÖRSEL + YEREL 3D YEDEK + ONERROR 3D GÖLGELİ EMOJİ YEDEĞİ
  // Kırık resim ikonu ASLA görünmez!
  function build3DIllustrationHtml(item, subtitleText) {
    const cdnUrl = escapeHtml(item.cdn || item.local || '');
    const localUrl = escapeHtml(item.local || '');
    const altText = escapeHtml(item.word || item.tr || 'Görsel');
    const emojiChar = item.emoji || '⭐';

    const onerrorAttr = localUrl
      ? `if(!this.dataset.triedLocal){this.dataset.triedLocal='1';this.src='${localUrl}';}else{this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='inline-flex';}}`
      : `this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='inline-flex';}`;

    return `
      <div class="mmg-3d-art-wrap">
        <img class="mmg-3d-art-img"
             src="${cdnUrl}"
             alt="${altText}"
             loading="eager"
             decoding="async"
             onerror="${onerrorAttr}">
        <span class="mmg-3d-emoji-fallback" style="display:none;" role="img" aria-label="${altText}">${emojiChar}</span>
      </div>
      ${subtitleText ? `<span class="mmg-card-sub">${escapeHtml(subtitleText)}</span>` : ''}
    `;
  }

  function getAudioContext() {
    if (window.isMuted === true) return null;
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

  function playFlipSound() {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.065);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch (e) {}
  }

  function playMatchApplauseSound(isGrandVictory) {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = isGrandVictory
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.001, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.15, now + idx * 0.06 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.32);
      });

      const claps = isGrandVictory ? 9 : 4;
      for (let i = 0; i < claps; i++) {
        const start = now + 0.04 + i * 0.07;
        const bufLen = Math.floor(ctx.sampleRate * 0.048);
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
        clapGain.gain.setValueAtTime(0.13, start);
        clapGain.gain.exponentialRampToValueAtTime(0.001, start + 0.048);
        noise.connect(filter);
        filter.connect(clapGain);
        clapGain.connect(ctx.destination);
        noise.start(start);
        noise.stop(start + 0.052);
      }
    } catch (e) {}
  }

  function playMismatchSound() {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.18);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
    } catch (e) {}
  }

  function stopVoice() {
    try {
      if (window.MoliVoiceEngine && typeof window.MoliVoiceEngine.stop === 'function') {
        window.MoliVoiceEngine.stop();
      }
    } catch (e) {}
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (e) {}
  }

  function speakWithMoli(text) {
    if (!text || !state.isOpen) return;
    stopVoice();
    if (window.MoliVoiceEngine && typeof window.MoliVoiceEngine.speak === 'function') {
      try {
        window.MoliVoiceEngine.speak(text);
        return;
      } catch (e) {}
    }
    if ('speechSynthesis' in window) {
      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'tr-TR';
        utter.rate = 0.96;
        window.speechSynthesis.speak(utter);
      } catch (e) {}
    }
  }

  function launchMemoryConfetti() {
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
    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.42;
    const particles = Array.from({ length: 100 }, () => {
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

  // KART İÇERİĞİ İÇİN BÜYÜK 3D ANALOG SAAT SVG
  function buildCardAnalogClockSvg(timeStr) {
    const parts = String(timeStr || '12:00').split(':');
    const hours = parseInt(parts[0], 10) || 0;
    const minutes = parseInt(parts[1], 10) || 0;
    const h12 = hours % 12;

    const minAngleDeg = minutes * 6;
    const hourAngleDeg = h12 * 30 + minutes * 0.5;
    const minRad = ((minAngleDeg - 90) * Math.PI) / 180;
    const hourRad = ((hourAngleDeg - 90) * Math.PI) / 180;

    const cx = 65;
    const cy = 65;
    const r = 54;

    let nums = '';
    for (let n = 1; n <= 12; n++) {
      const ang = ((n * 30 - 90) * Math.PI) / 180;
      const nx = cx + Math.cos(ang) * (r - 13);
      const ny = cy + Math.sin(ang) * (r - 13) + 1;
      nums += `<text x="${nx.toFixed(1)}" y="${ny.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#0F172A" font-family="'Fredoka','Nunito',sans-serif" font-size="${n % 3 === 0 ? '13.5' : '10.5'}" font-weight="800">${n}</text>`;
    }

    const hx = cx + Math.cos(hourRad) * 28;
    const hy = cy + Math.sin(hourRad) * 28;
    const mx = cx + Math.cos(minRad) * 40;
    const my = cy + Math.sin(minRad) * 40;

    return `
      <div class="mmg-3d-art-wrap">
        <svg class="mmg-clock-svg" viewBox="0 0 130 130" role="img" aria-label="Saat ${escapeHtml(timeStr)}">
          <circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="#F59E0B"/>
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          ${nums}
          <line x1="${cx}" y1="${cy}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#DC2626" stroke-width="4.5" stroke-linecap="round"/>
          <line x1="${cx}" y1="${cy}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#2563EB" stroke-width="6.5" stroke-linecap="round"/>
          <circle cx="${cx}" cy="${cy}" r="5.5" fill="#0F172A" stroke="#FFFFFF" stroke-width="1.5"/>
        </svg>
      </div>
    `;
  }

  // KART İÇERİĞİ İÇİN BÜYÜK 3D RENKLİ KESİR PASTASI SVG
  function buildCardFractionPieSvg(fracStr) {
    const parts = String(fracStr || '1/2').split('/');
    const num = Math.max(1, parseInt(parts[0], 10) || 1);
    const den = Math.max(1, parseInt(parts[1], 10) || 2);
    const cx = 60;
    const cy = 60;
    const r = 51;
    const palette = ['#F97316', '#10B981', '#8B5CF6', '#0EA5E9'];
    const fillCol = palette[(num + den) % palette.length];

    let paths = '';
    for (let i = 0; i < den; i++) {
      const startAng = ((i * 360) / den - 90) * (Math.PI / 180);
      const endAng = (((i + 1) * 360) / den - 90) * (Math.PI / 180);
      const x1 = cx + r * Math.cos(startAng);
      const y1 = cy + r * Math.sin(startAng);
      const x2 = cx + r * Math.cos(endAng);
      const y2 = cy + r * Math.sin(endAng);
      const largeArc = 360 / den > 180 ? 1 : 0;
      const isFilled = i < num;
      const d = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
      paths += `<path d="${d}" fill="${isFilled ? fillCol : '#F1F5F9'}" stroke="#1E293B" stroke-width="3" stroke-linejoin="round"/>`;
    }

    return `
      <div class="mmg-3d-art-wrap">
        <svg class="mmg-pie-svg" viewBox="0 0 120 120" role="img" aria-label="Kesir ${escapeHtml(fracStr)}">
          ${paths}
        </svg>
      </div>
    `;
  }

  function buildDeckForActiveTopic() {
    const pairCount = state.cardCount / 2;
    const topicId = state.activeTopicId;
    const deck = [];

    if (topicId === 'reading1') {
      const picked = shuffleArray(READING1_PAIRS).slice(0, pairCount);
      picked.forEach((item) => {
        deck.push({
          pairId: item.id,
          kind: 'word',
          html: `<span class="mmg-card-word">${escapeHtml(item.word)}</span>`,
          spoken: item.spoken
        });
        deck.push({
          pairId: item.id,
          kind: 'art3d',
          html: build3DIllustrationHtml(item, ''),
          spoken: item.spoken
        });
      });
    } else if (topicId === 'mult') {
      const picked = shuffleArray(MULTIPLICATION_PAIRS).slice(0, pairCount);
      picked.forEach((item) => {
        deck.push({
          pairId: item.id,
          kind: 'op',
          html: `<span class="mmg-card-math-op">${escapeHtml(item.op)}</span>`,
          spoken: item.spoken
        });
        deck.push({
          pairId: item.id,
          kind: 'res',
          html: `<span class="mmg-card-math-res">= ${escapeHtml(item.res)}</span>`,
          spoken: item.spoken
        });
      });
    } else if (topicId === 'clock') {
      const picked = shuffleArray(CLOCK_PAIRS).slice(0, pairCount);
      picked.forEach((item) => {
        deck.push({
          pairId: item.id,
          kind: 'analog',
          html: buildCardAnalogClockSvg(item.time),
          spoken: item.spoken
        });
        deck.push({
          pairId: item.id,
          kind: 'digital',
          html: `
            <span class="mmg-card-digital">${escapeHtml(item.time)}</span>
            <span class="mmg-card-sub">${escapeHtml(item.label)}</span>
          `,
          spoken: item.spoken
        });
      });
    } else if (topicId === 'fractions') {
      const picked = shuffleArray(FRACTION_PAIRS).slice(0, pairCount);
      picked.forEach((item) => {
        deck.push({
          pairId: item.id,
          kind: 'pie',
          html: buildCardFractionPieSvg(item.frac),
          spoken: item.spoken
        });
        deck.push({
          pairId: item.id,
          kind: 'frac',
          html: `
            <span class="mmg-card-frac">${escapeHtml(item.frac)}</span>
            <span class="mmg-card-sub">${escapeHtml(item.title)}</span>
          `,
          spoken: item.spoken
        });
      });
    } else {
      const picked = shuffleArray(ENGLISH_PAIRS).slice(0, pairCount);
      picked.forEach((item) => {
        deck.push({
          pairId: item.id,
          kind: 'en-word',
          html: `
            <span class="mmg-en-flag-pill">🇬🇧 ENGLISH</span>
            <span class="mmg-card-en-word">${escapeHtml(item.word)}</span>
          `,
          spoken: item.spoken
        });
        deck.push({
          pairId: item.id,
          kind: 'en-pic',
          html: build3DIllustrationHtml(item, item.tr),
          spoken: item.spoken
        });
      });
    }

    return shuffleArray(deck).map((c, idx) => ({
      ...c,
      index: idx,
      flipped: false,
      matched: false,
      mismatch: false
    }));
  }

  function startNewMemoryGame(topicId) {
    if (topicId && MEMORY_TOPICS[topicId]) {
      state.activeTopicId = topicId;
    }

    stopVoice();
    if (state.clockTimer) clearInterval(state.clockTimer);

    state.cards = buildDeckForActiveTopic();
    state.flippedIndices = [];
    state.matchedPairs = 0;
    state.moves = 0;
    state.busy = false;
    state.elapsedSeconds = 0;
    state.isFinished = false;
    state.turn = 1;
    state.p1Score = 0;
    state.p2Score = 0;

    document.querySelectorAll(`#${MODAL_ID} .mmg-topic-tab`).forEach((btn) => {
      const active = btn.getAttribute('data-topic-id') === state.activeTopicId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    document.querySelectorAll(`#${MODAL_ID} [data-card-count]`).forEach((btn) => {
      const cnt = parseInt(btn.getAttribute('data-card-count'), 10);
      btn.classList.toggle('is-active', cnt === state.cardCount);
    });

    document.querySelectorAll(`#${MODAL_ID} [data-players]`).forEach((btn) => {
      const p = parseInt(btn.getAttribute('data-players'), 10);
      btn.classList.toggle('is-active', p === state.players);
    });

    updateMemoryHud();
    renderCardsGrid();
    renderVictoryOverlay();

    state.clockTimer = setInterval(() => {
      if (state.isOpen && !state.isFinished) {
        state.elapsedSeconds += 1;
        updateMemoryHud();
      }
    }, 1000);
  }

  function updateMemoryHud() {
    const totalPairs = state.cardCount / 2;
    const pairsEl = document.getElementById('moliMemHudPairs');
    const movesEl = document.getElementById('moliMemHudMoves');
    const timeEl = document.getElementById('moliMemHudTime');
    const duelWrap = document.getElementById('moliMemDuelScoreboard');

    if (pairsEl) {
      pairsEl.innerHTML = `🃏 Eşleşen: <strong>${state.matchedPairs} / ${totalPairs}</strong>`;
    }
    if (movesEl) {
      movesEl.innerHTML = `👆 Hamle: <strong>${state.moves}</strong>`;
    }
    if (timeEl) {
      timeEl.innerHTML = `⏱️ Süre: <strong>${formatDuration(state.elapsedSeconds)}</strong>`;
    }

    if (duelWrap) {
      if (state.players === 2) {
        duelWrap.style.display = 'flex';
        duelWrap.innerHTML = `
          <div class="mmg-player-pill is-p1 ${state.turn === 1 ? 'is-turn' : ''}">
            <span>🔵 1. Öğrenci:</span>
            <strong>${state.p1Score} Çift</strong>
          </div>
          <div class="mmg-turn-indicator">
            👉 Sıra: <strong>${state.turn === 1 ? '🔵 1. Öğrenci' : '🟠 2. Öğrenci'}</strong>
          </div>
          <div class="mmg-player-pill is-p2 ${state.turn === 2 ? 'is-turn' : ''}">
            <span>🟠 2. Öğrenci:</span>
            <strong>${state.p2Score} Çift</strong>
          </div>
        `;
      } else {
        duelWrap.style.display = 'none';
      }
    }
  }

  function renderCardsGrid() {
    const grid = document.getElementById('moliMemCardsGrid');
    if (!grid) return;

    const star3dCdn = `${FLUENT_CDN_BASE}/Travel%20and%20places/Glowing%20Star.png`;
    grid.className = `mmg-cards-grid is-grid-${state.cardCount}`;
    grid.innerHTML = state.cards.map((card, idx) => {
      const classes = [
        'mmg-flip-card',
        (card.flipped || card.matched) ? 'is-flipped' : '',
        card.matched ? 'is-matched' : '',
        card.mismatch ? 'is-mismatch' : ''
      ].filter(Boolean).join(' ');

      return `
        <button type="button"
                class="${classes}"
                data-card-idx="${idx}"
                ${card.flipped || card.matched ? 'aria-pressed="true"' : 'aria-pressed="false"'}
                aria-label="${idx + 1}. Hafıza Kartı">
          <div class="mmg-card-inner">
            <!-- KARTIN KAPALI YÜZÜ: Parlak Cam Yansıması + Kalın 3D Alt Kenar Gölgesi + Kabartmalı Moli/Yıldız Amblemi -->
            <div class="mmg-card-face mmg-card-back">
              <div class="mmg-back-glass-shine" aria-hidden="true"></div>
              <div class="mmg-back-pattern">
                <span class="mmg-back-num">${idx + 1}</span>
                <div class="mmg-back-emblem" aria-hidden="true">
                  <img class="mmg-back-emblem-img"
                       src="${star3dCdn}"
                       alt=""
                       loading="eager"
                       decoding="async"
                       onerror="if(!this.dataset.triedLocal){this.dataset.triedLocal='1';this.src='assets/icons/3d/star.webp';}else{this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='inline-flex';}}">
                  <span class="mmg-back-emblem-fallback" style="display:none;">⭐</span>
                </div>
                <span class="mmg-back-brand">MOLİ 3D</span>
              </div>
            </div>

            <!-- KARTIN AÇIK YÜZÜ: Beyaz-Krem Parlak Yüzey + %70 Kaplayan 3D Görsel / Yüksek Kontrastlı Metin -->
            <div class="mmg-card-face mmg-card-front is-kind-${escapeHtml(card.kind)}">
              <div class="mmg-front-body">
                ${card.html}
              </div>
              ${card.matched ? '<span class="mmg-match-badge" aria-hidden="true">✓</span>' : ''}
            </div>
          </div>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('.mmg-flip-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-card-idx'), 10);
        if (!Number.isNaN(idx)) {
          onCardClicked(idx);
        }
      });
    });
  }

  function updateSingleCardDOM(idx) {
    const card = state.cards[idx];
    const btn = document.querySelector(`#${MODAL_ID} .mmg-flip-card[data-card-idx="${idx}"]`);
    if (!card || !btn) return;

    btn.classList.toggle('is-flipped', !!(card.flipped || card.matched));
    btn.classList.toggle('is-matched', !!card.matched);
    btn.classList.toggle('is-mismatch', !!card.mismatch);
    btn.setAttribute('aria-pressed', (card.flipped || card.matched) ? 'true' : 'false');

    const frontFace = btn.querySelector('.mmg-card-front');
    if (frontFace && card.matched && !frontFace.querySelector('.mmg-match-badge')) {
      const badge = document.createElement('span');
      badge.className = 'mmg-match-badge';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = '✓';
      frontFace.appendChild(badge);
    }
  }

  function onCardClicked(idx) {
    if (state.busy || state.isFinished) return;
    const card = state.cards[idx];
    if (!card || card.flipped || card.matched) return;

    card.flipped = true;
    state.flippedIndices.push(idx);
    playFlipSound();
    updateSingleCardDOM(idx);

    if (state.flippedIndices.length === 2) {
      state.busy = true;
      state.moves += 1;
      updateMemoryHud();

      const [i1, i2] = state.flippedIndices;
      const c1 = state.cards[i1];
      const c2 = state.cards[i2];

      if (c1.pairId === c2.pairId) {
        setTimeout(() => {
          c1.matched = true;
          c2.matched = true;
          state.matchedPairs += 1;
          if (state.players === 2) {
            if (state.turn === 1) state.p1Score += 1;
            else state.p2Score += 1;
          }
          state.flippedIndices = [];
          state.busy = false;

          updateSingleCardDOM(i1);
          updateSingleCardDOM(i2);
          updateMemoryHud();

          const totalPairs = state.cardCount / 2;
          const allDone = state.matchedPairs >= totalPairs;
          playMatchApplauseSound(allDone);
          window.MoliFX?.playCorrect(allDone ? '🏆 Tüm Çiftler Bulundu!' : '+10 ⭐ Harika!');

          if (c1.spoken) {
            speakWithMoli(c1.spoken);
          }

          if (allDone) {
            state.isFinished = true;
            launchMemoryConfetti();
            window.MoliFX?.confetti();
            setTimeout(() => {
              renderVictoryOverlay();
              speakWithMoli(`Tebrikler! Tüm kart çiftlerini ${state.moves} hamlede buldun!`);
            }, 550);
          }
        }, 340);
      } else {
        c1.mismatch = true;
        c2.mismatch = true;
        updateSingleCardDOM(i1);
        updateSingleCardDOM(i2);
        playMismatchSound();
        window.MoliFX?.playWrong();

        setTimeout(() => {
          c1.flipped = false;
          c2.flipped = false;
          c1.mismatch = false;
          c2.mismatch = false;
          state.flippedIndices = [];
          if (state.players === 2) {
            state.turn = state.turn === 1 ? 2 : 1;
          }
          state.busy = false;
          updateSingleCardDOM(i1);
          updateSingleCardDOM(i2);
          updateMemoryHud();
        }, 840);
      }
    }
  }

  function renderVictoryOverlay() {
    const overlay = document.getElementById('moliMemVictoryOverlay');
    if (!overlay) return;

    if (!state.isFinished) {
      overlay.className = 'mmg-victory-overlay';
      overlay.innerHTML = '';
      return;
    }

    let titleText = '🏆 TEBRİKLER! Hafıza Şampiyonu!';
    let subText = `Tüm <strong>${state.cardCount / 2}</strong> kart çiftini başarıyla eşleştirdin!`;

    if (state.players === 2) {
      if (state.p1Score > state.p2Score) {
        titleText = '🏆 1. ÖĞRENCİ (MAVİ) KAZANDI!';
        subText = `<strong>${state.p1Score} - ${state.p2Score}</strong> skorla Kart Eşleştirme Düellosunu kazandın!`;
      } else if (state.p2Score > state.p1Score) {
        titleText = '🏆 2. ÖĞRENCİ (TURUNCU) KAZANDI!';
        subText = `<strong>${state.p2Score} - ${state.p1Score}</strong> skorla Kart Eşleştirme Düellosunu kazandın!`;
      } else {
        titleText = '🤝 DOSTLUK KAZANDI! Berabere!';
        subText = `Her iki yarışmacı da <strong>${state.p1Score}</strong> çift buldu!`;
      }
    }

    overlay.className = 'mmg-victory-overlay is-open';
    overlay.innerHTML = `
      <div class="mmg-victory-card">
        <div class="mmg-victory-icon" aria-hidden="true">🃏🏆🎉</div>
        <h3 class="mmg-victory-title">${titleText}</h3>
        <p class="mmg-victory-desc">${subText}</p>
        <div class="mmg-victory-stats">
          <span>👆 Hamle: <strong>${state.moves}</strong></span>
          <span>⏱️ Süre: <strong>${formatDuration(state.elapsedSeconds)}</strong></span>
        </div>
        <div class="mmg-victory-actions">
          <button type="button" class="mmg-btn-replay" id="moliMemVictoryReplayBtn">🔄 Yeni Oyun</button>
          <button type="button" class="mmg-btn-close" id="moliMemVictoryCloseBtn">✕ Kapat</button>
        </div>
      </div>
    `;

    document.getElementById('moliMemVictoryReplayBtn').addEventListener('click', () => startNewMemoryGame());
    document.getElementById('moliMemVictoryCloseBtn').addEventListener('click', closeMemoryGame);
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      /* Popüler Oyunlar Vitrinindeki Kart Eşleştirme Kartını Görünür Yap */
      #arcadeHubSection .arcade-games-grid .arcade-game-card[data-arcade-game="memory"],
      #arcadeHubSection .arcade-games-grid #arcadeCardMemoryGame {
        display: flex !important;
      }

      /* Tam Ekran Bağımsız Pencere (#moli-memory-modal) */
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 99999;
        display: none;
        flex-direction: column;
        width: 100vw;
        height: 100dvh;
        max-height: 100dvh;
        background: radial-gradient(circle at 50% 25%, #1E293B 0%, #0F172A 55%, #064E3B 100%);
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

      /* Üst Başlık Barı */
      #${MODAL_ID} .mmg-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 9px 22px;
        background: rgba(255, 255, 255, 0.97);
        border-bottom: 3px solid #CBD5E1;
        box-shadow: 0 6px 20px rgba(15, 23, 42, 0.28);
        flex-shrink: 0;
      }
      #${MODAL_ID} .mmg-brand {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      #${MODAL_ID} .mmg-brand-icon {
        width: 42px;
        height: 42px;
        border-radius: 13px;
        background: linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.5rem;
        box-shadow: 0 6px 14px rgba(37, 99, 235, 0.35);
      }
      #${MODAL_ID} .mmg-brand-title {
        margin: 0;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: clamp(1.1rem, 1.85vw, 1.42rem);
        font-weight: 700;
        color: #0F172A;
      }
      #${MODAL_ID} .mmg-brand-sub {
        margin: 0;
        font-size: 0.8rem;
        font-weight: 800;
        color: #64748B;
      }
      #${MODAL_ID} .mmg-close-btn {
        background: #FEF2F2;
        border: 2px solid #FCA5A5;
        border-bottom: 4px solid #EF4444;
        color: #B91C1C;
        border-radius: 13px;
        padding: 8px 18px;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.96rem;
        font-weight: 700;
        cursor: pointer;
        touch-action: manipulation;
      }

      /* 5 Konu Sekmesi Barı */
      #${MODAL_ID} .mmg-topics-bar {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: nowrap;
        overflow-x: auto;
        gap: 8px;
        padding: 7px 16px;
        background: rgba(15, 23, 42, 0.65);
        border-bottom: 1px solid rgba(255, 255, 255, 0.16);
        flex-shrink: 0;
      }
      #${MODAL_ID} .mmg-topic-tab {
        padding: 7px 14px;
        border-radius: 13px;
        border: 2px solid rgba(255, 255, 255, 0.25);
        border-bottom: 3.5px solid rgba(15, 23, 42, 0.45);
        background: rgba(255, 255, 255, 0.95);
        color: #1E293B;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: clamp(0.84rem, 1.12vw, 0.96rem);
        font-weight: 700;
        white-space: nowrap;
        cursor: pointer;
        touch-action: manipulation;
        transition: all 0.14s ease;
      }
      #${MODAL_ID} .mmg-topic-tab.is-active {
        background: linear-gradient(135deg, #F59E0B 0%, #EA580C 100%);
        border-color: #FDE047;
        border-bottom-color: #9A3412;
        color: #FFFFFF;
        box-shadow: 0 5px 15px rgba(245, 158, 11, 0.45);
        transform: translateY(-1px);
      }

      /* Kontrol ve HUD Çubuğu */
      #${MODAL_ID} .mmg-controls-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        max-width: 1150px;
        width: 100%;
        margin: 8px auto 0;
        padding: 0 18px;
        flex-shrink: 0;
      }
      #${MODAL_ID} .mmg-mode-group,
      #${MODAL_ID} .mmg-hud-group {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
      }
      #${MODAL_ID} .mmg-ctrl-pill {
        padding: 7px 14px;
        border-radius: 13px;
        border: 2px solid rgba(255, 255, 255, 0.28);
        background: rgba(255, 255, 255, 0.14);
        color: #F8FAFC;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.9rem;
        font-weight: 700;
        cursor: pointer;
        touch-action: manipulation;
      }
      #${MODAL_ID} .mmg-ctrl-pill.is-active {
        background: linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%);
        border-color: #BAE6FD;
        color: #FFFFFF;
        box-shadow: 0 4px 12px rgba(14, 165, 233, 0.42);
      }
      #${MODAL_ID} .mmg-ctrl-pill.is-shuffle {
        background: linear-gradient(135deg, #10B981 0%, #059669 100%);
        border-color: #A7F3D0;
        color: #FFFFFF;
      }
      #${MODAL_ID} .mmg-hud-pill {
        padding: 7px 15px;
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.96);
        border: 2px solid #E2E8F0;
        border-bottom: 4px solid #CBD5E1;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.95rem;
        font-weight: 700;
        color: #0F172A;
      }

      /* 2 Kişilik Düello Skor Barı */
      #${MODAL_ID} .mmg-duel-bar {
        display: none;
        align-items: center;
        justify-content: center;
        gap: 14px;
        max-width: 960px;
        width: 100%;
        margin: 6px auto 0;
        padding: 0 18px;
        flex-shrink: 0;
      }
      #${MODAL_ID} .mmg-player-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 16px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.16);
        border: 2px solid rgba(255, 255, 255, 0.3);
        color: #F8FAFC;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.95rem;
      }
      #${MODAL_ID} .mmg-player-pill.is-p1.is-turn {
        background: #E0F2FE;
        border-color: #38BDF8;
        color: #0369A1;
        box-shadow: 0 0 0 4px rgba(56, 189, 248, 0.35);
      }
      #${MODAL_ID} .mmg-player-pill.is-p2.is-turn {
        background: #FFEDD5;
        border-color: #FB923C;
        color: #9A3412;
        box-shadow: 0 0 0 4px rgba(251, 146, 60, 0.35);
      }
      #${MODAL_ID} .mmg-turn-indicator {
        padding: 5px 14px;
        border-radius: 999px;
        background: rgba(250, 204, 21, 0.22);
        border: 1.5px solid #FDE047;
        color: #FEF08A;
        font-size: 0.9rem;
        font-weight: 800;
      }

      /* 2) DAHA BÜYÜK KARTLAR VE TAM EKRAN DOLULUĞU (max-width: 1150px; gap: 18px) */
      #${MODAL_ID} .mmg-stage-wrap {
        flex: 1;
        min-height: 0;
        width: 100%;
        max-width: 1150px;
        margin: 0 auto;
        padding: 12px 18px 22px;
        display: flex;
        align-items: stretch;
        justify-content: center;
      }
      #${MODAL_ID} .mmg-cards-grid {
        width: 100%;
        max-width: 1150px;
        height: 100%;
        display: grid;
        gap: 18px;
        align-content: stretch;
      }
      #${MODAL_ID} .mmg-cards-grid.is-grid-12 {
        grid-template-columns: repeat(4, 1fr);
        grid-template-rows: repeat(3, minmax(168px, 1fr));
      }
      #${MODAL_ID} .mmg-cards-grid.is-grid-16 {
        grid-template-columns: repeat(4, 1fr);
        grid-template-rows: repeat(4, minmax(150px, 1fr));
      }

      /* 3) GERÇEK 3D KART HİSSİ VE PARLAK TASARIM */
      #${MODAL_ID} .mmg-flip-card {
        position: relative;
        width: 100%;
        height: 100%;
        min-height: 155px;
        background: transparent;
        border: none;
        padding: 0;
        cursor: pointer;
        perspective: 1200px;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }
      #${MODAL_ID} .mmg-cards-grid.is-grid-12 .mmg-flip-card {
        min-height: 172px;
      }
      #${MODAL_ID} .mmg-card-inner {
        position: relative;
        width: 100%;
        height: 100%;
        transform-style: preserve-3d;
        transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      #${MODAL_ID} .mmg-flip-card.is-flipped .mmg-card-inner {
        transform: rotateY(180deg);
      }
      #${MODAL_ID} .mmg-card-face {
        position: absolute;
        inset: 0;
        border-radius: 24px;
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }

      /* KARTIN KAPALI YÜZÜ: Canlı Gradyan + Parlak Cam Yansıması + Kalın 3D Alt Kenar Gölgesi */
      #${MODAL_ID} .mmg-card-back {
        background: linear-gradient(145deg, #3B82F6 0%, #2563EB 48%, #1D4ED8 100%);
        border: 3.5px solid #93C5FD;
        box-shadow: 0 8px 0 #1e3a8a, 0 14px 20px rgba(0, 0, 0, 0.25);
        transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
      }
      #${MODAL_ID} .mmg-flip-card:hover:not(.is-flipped) .mmg-card-back {
        border-color: #FDE047;
        transform: translateY(-3px);
        box-shadow: 0 11px 0 #1e3a8a, 0 18px 26px rgba(0, 0, 0, 0.32);
      }
      #${MODAL_ID} .mmg-back-glass-shine {
        position: absolute;
        inset: 0;
        background: linear-gradient(135deg, rgba(255, 255, 255, 0.34) 0%, rgba(255, 255, 255, 0.08) 38%, rgba(255, 255, 255, 0) 60%);
        pointer-events: none;
      }
      #${MODAL_ID} .mmg-back-pattern {
        width: calc(100% - 18px);
        height: calc(100% - 18px);
        border-radius: 18px;
        border: 2px dashed rgba(255, 255, 255, 0.42);
        background: radial-gradient(circle at 50% 45%, rgba(255, 255, 255, 0.14) 0%, rgba(15, 23, 42, 0.12) 100%);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        position: relative;
      }
      #${MODAL_ID} .mmg-back-num {
        position: absolute;
        top: 8px;
        left: 12px;
        padding: 2px 9px;
        border-radius: 999px;
        background: rgba(15, 23, 42, 0.32);
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.88rem;
        font-weight: 700;
        color: #FFFFFF;
      }
      #${MODAL_ID} .mmg-back-emblem {
        width: 68px;
        height: 68px;
        border-radius: 999px;
        background: radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.32), rgba(30, 58, 138, 0.45));
        border: 2.5px solid rgba(254, 240, 138, 0.75);
        box-shadow: inset 0 2px 6px rgba(255, 255, 255, 0.45), 0 6px 14px rgba(15, 23, 42, 0.35);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      #${MODAL_ID} .mmg-back-emblem-img {
        width: 48px;
        height: 48px;
        object-fit: contain;
        filter: drop-shadow(0 5px 8px rgba(0, 0, 0, 0.32));
      }
      #${MODAL_ID} .mmg-back-emblem-fallback {
        font-size: 2.3rem;
        filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.3));
      }
      #${MODAL_ID} .mmg-back-brand {
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.84rem;
        font-weight: 700;
        letter-spacing: 0.1em;
        color: #FEF08A;
        text-shadow: 0 2px 4px rgba(15, 23, 42, 0.45);
      }

      /* KARTIN AÇIK YÜZÜ: Beyaz-Krem Parlak Yüzey, Belirgin 3D Kenarlık & Altın/Yeşil Eşleşme Parıltısı */
      #${MODAL_ID} .mmg-card-front {
        transform: rotateY(180deg);
        background: linear-gradient(180deg, #FFFFFF 0%, #FFFBEB 100%);
        border: 4px solid #F59E0B;
        box-shadow: 0 8px 0 #B45309, 0 14px 24px rgba(0, 0, 0, 0.28);
        padding: 10px 12px;
      }
      #${MODAL_ID} .mmg-flip-card.is-matched .mmg-card-front {
        background: linear-gradient(145deg, #FEFCE8 0%, #DCFCE7 52%, #BBF7D0 100%);
        border-color: #22C55E;
        box-shadow: 0 8px 0 #15803D, 0 0 0 4px rgba(250, 204, 21, 0.65), 0 16px 32px rgba(22, 163, 74, 0.42);
        animation: mmgMatch3DBounce 0.55s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      #${MODAL_ID} .mmg-flip-card.is-mismatch .mmg-card-front {
        background: linear-gradient(135deg, #FEF2F2 0%, #FECACA 100%);
        border-color: #EF4444;
        box-shadow: 0 8px 0 #B91C1C, 0 14px 24px rgba(185, 28, 28, 0.32);
      }
      @keyframes mmgMatch3DBounce {
        0% { transform: rotateY(180deg) scale(1); }
        45% { transform: rotateY(180deg) scale(1.08); }
        100% { transform: rotateY(180deg) scale(1.02); }
      }

      #${MODAL_ID} .mmg-front-body {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        gap: 6px;
        width: 100%;
        height: 100%;
      }

      /* 3D GÖRSEL ALANI: Kart Alanının En Az %70'ini Kaplayacak Kadar Büyük ve Net */
      #${MODAL_ID} .mmg-3d-art-wrap {
        width: 100%;
        height: 76%;
        min-height: 88px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      #${MODAL_ID} .mmg-3d-art-img {
        width: 78%;
        height: 92%;
        max-width: 128px;
        max-height: 128px;
        object-fit: contain;
        filter: drop-shadow(0 10px 14px rgba(15, 23, 42, 0.26));
        transition: transform 0.2s ease;
      }
      #${MODAL_ID} .mmg-flip-card.is-matched .mmg-3d-art-img {
        transform: scale(1.06);
      }
      #${MODAL_ID} .mmg-3d-emoji-fallback {
        font-size: clamp(3.4rem, 6vw, 5.2rem);
        line-height: 1;
        filter: drop-shadow(0 8px 10px rgba(0, 0, 0, 0.3));
        align-items: center;
        justify-content: center;
      }

      /* KALIN, YÜKSEK KONTRASTLI VE HAFİF GÖLGELİ METİNLER */
      #${MODAL_ID} .mmg-card-word,
      #${MODAL_ID} .mmg-card-math-op,
      #${MODAL_ID} .mmg-card-math-res,
      #${MODAL_ID} .mmg-card-digital,
      #${MODAL_ID} .mmg-card-frac,
      #${MODAL_ID} .mmg-card-en-word {
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: clamp(1.65rem, 3.1vw, 2.65rem);
        font-weight: 800;
        color: #0F172A;
        line-height: 1.12;
        letter-spacing: 0.02em;
        text-shadow: 0 2px 0 rgba(255, 255, 255, 0.9), 0 4px 10px rgba(15, 23, 42, 0.14);
      }
      #${MODAL_ID} .mmg-card-math-res {
        color: #15803D;
        font-size: clamp(1.85rem, 3.4vw, 2.85rem);
      }
      #${MODAL_ID} .mmg-en-flag-pill {
        padding: 3px 10px;
        border-radius: 999px;
        background: #DBEAFE;
        border: 1.5px solid #93C5FD;
        color: #1E40AF;
        font-size: 0.74rem;
        font-weight: 800;
        letter-spacing: 0.05em;
      }
      #${MODAL_ID} .mmg-card-en-word {
        color: #1D4ED8;
        font-size: clamp(1.55rem, 2.8vw, 2.35rem);
      }
      #${MODAL_ID} .mmg-card-sub {
        font-size: clamp(0.84rem, 1.25vw, 1.04rem);
        font-weight: 800;
        color: #334155;
        background: rgba(241, 245, 249, 0.9);
        padding: 2px 10px;
        border-radius: 999px;
      }
      #${MODAL_ID} .mmg-clock-svg,
      #${MODAL_ID} .mmg-pie-svg {
        width: 88%;
        height: 92%;
        max-width: 122px;
        max-height: 122px;
        filter: drop-shadow(0 8px 12px rgba(15, 23, 42, 0.22));
      }
      #${MODAL_ID} .mmg-match-badge {
        position: absolute;
        top: 10px;
        right: 12px;
        width: 28px;
        height: 28px;
        border-radius: 999px;
        background: linear-gradient(135deg, #22C55E 0%, #15803D 100%);
        border: 2px solid #FEF08A;
        color: #FFFFFF;
        font-size: 0.95rem;
        font-weight: 900;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 10px rgba(22, 163, 74, 0.4);
      }

      /* Zafer / Bitiş Ekranı */
      #${MODAL_ID} .mmg-victory-overlay {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 100002;
        background: rgba(15, 23, 42, 0.78);
        backdrop-filter: blur(8px);
        align-items: center;
        justify-content: center;
        padding: 20px;
      }
      #${MODAL_ID} .mmg-victory-overlay.is-open {
        display: flex;
      }
      #${MODAL_ID} .mmg-victory-card {
        width: 100%;
        max-width: 480px;
        background: #FFFFFF;
        border: 5px solid #22C55E;
        border-bottom: 10px solid #15803D;
        border-radius: 30px;
        padding: 28px 24px;
        text-align: center;
        box-shadow: 0 28px 65px rgba(0, 0, 0, 0.45);
      }
      #${MODAL_ID} .mmg-victory-icon {
        font-size: 3.6rem;
        margin-bottom: 8px;
      }
      #${MODAL_ID} .mmg-victory-title {
        margin: 0 0 8px;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: clamp(1.4rem, 2.5vw, 1.95rem);
        color: #14532D;
      }
      #${MODAL_ID} .mmg-victory-desc {
        margin: 0 0 16px;
        font-size: 1rem;
        font-weight: 700;
        color: #475569;
      }
      #${MODAL_ID} .mmg-victory-stats {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 16px;
        margin-bottom: 20px;
        padding: 10px 14px;
        border-radius: 14px;
        background: #F8FAFC;
        font-size: 1rem;
        font-weight: 800;
        color: #0F172A;
      }
      #${MODAL_ID} .mmg-victory-actions {
        display: grid;
        grid-template-columns: 1.3fr 1fr;
        gap: 12px;
      }
      #${MODAL_ID} .mmg-btn-replay {
        padding: 13px 16px;
        border-radius: 16px;
        border: 2px solid #10B981;
        border-bottom: 5px solid #047857;
        background: linear-gradient(180deg, #10B981 0%, #059669 100%);
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.08rem;
        font-weight: 700;
        cursor: pointer;
      }
      #${MODAL_ID} .mmg-btn-close {
        padding: 13px 16px;
        border-radius: 16px;
        border: 2px solid #CBD5E1;
        border-bottom: 5px solid #94A3B8;
        background: #F8FAFC;
        color: #334155;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.05rem;
        font-weight: 700;
        cursor: pointer;
      }

      /* Mobil Uyumluluk (@media (max-width: 768px)) */
      @media (max-width: 768px) {
        #${MODAL_ID} {
          overflow: hidden;
        }
        #${MODAL_ID} .mmg-topbar {
          padding: 6px 12px;
        }
        #${MODAL_ID} .mmg-brand-icon {
          width: 32px;
          height: 32px;
          font-size: 1.15rem;
        }
        #${MODAL_ID} .mmg-brand-sub {
          display: none;
        }
        #${MODAL_ID} .mmg-close-btn {
          padding: 5px 12px;
          font-size: 0.84rem;
        }
        #${MODAL_ID} .mmg-topics-bar {
          justify-content: flex-start;
          padding: 5px 10px;
          gap: 6px;
        }
        #${MODAL_ID} .mmg-topic-tab {
          padding: 5px 10px;
          font-size: 0.78rem;
        }
        #${MODAL_ID} .mmg-controls-row {
          margin: 5px auto 0;
          padding: 0 10px;
          gap: 6px;
          justify-content: center;
        }
        #${MODAL_ID} .mmg-ctrl-pill,
        #${MODAL_ID} .mmg-hud-pill {
          padding: 4px 9px;
          font-size: 0.76rem;
          border-radius: 10px;
        }
        #${MODAL_ID} .mmg-duel-bar {
          padding: 0 10px;
          gap: 6px;
        }
        #${MODAL_ID} .mmg-player-pill,
        #${MODAL_ID} .mmg-turn-indicator {
          padding: 4px 10px;
          font-size: 0.76rem;
        }
        #${MODAL_ID} .mmg-stage-wrap {
          padding: 8px 10px 14px;
        }
        #${MODAL_ID} .mmg-cards-grid {
          gap: 10px;
        }
        #${MODAL_ID} .mmg-cards-grid.is-grid-12 {
          grid-template-columns: repeat(3, 1fr);
          grid-template-rows: repeat(4, minmax(92px, 1fr));
        }
        #${MODAL_ID} .mmg-cards-grid.is-grid-16 {
          grid-template-columns: repeat(4, 1fr);
          grid-template-rows: repeat(4, minmax(84px, 1fr));
        }
        #${MODAL_ID} .mmg-flip-card,
        #${MODAL_ID} .mmg-cards-grid.is-grid-12 .mmg-flip-card {
          min-height: 84px;
        }
        #${MODAL_ID} .mmg-card-face {
          border-radius: 16px;
        }
        #${MODAL_ID} .mmg-card-back {
          box-shadow: 0 5px 0 #1e3a8a, 0 8px 14px rgba(0, 0, 0, 0.25);
        }
        #${MODAL_ID} .mmg-card-front {
          box-shadow: 0 5px 0 #B45309, 0 8px 14px rgba(0, 0, 0, 0.25);
          padding: 6px;
        }
        #${MODAL_ID} .mmg-back-emblem {
          width: 44px;
          height: 44px;
        }
        #${MODAL_ID} .mmg-back-emblem-img {
          width: 32px;
          height: 32px;
        }
        #${MODAL_ID} .mmg-3d-art-wrap {
          min-height: 54px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function buildModal() {
    if (document.getElementById(MODAL_ID)) return;
    injectStyles();

    const modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Kart Eşleştirme Oyunu');

    const tabsHtml = Object.values(MEMORY_TOPICS).map((t) => `
      <button type="button"
              class="mmg-topic-tab ${t.id === state.activeTopicId ? 'is-active' : ''}"
              role="tab"
              data-topic-id="${t.id}"
              aria-selected="${t.id === state.activeTopicId ? 'true' : 'false'}">
        ${escapeHtml(t.tabLabel)}
      </button>
    `).join('');

    modal.innerHTML = `
      <header class="mmg-topbar">
        <div class="mmg-brand">
          <div class="mmg-brand-icon" aria-hidden="true">🃏</div>
          <div>
            <h2 class="mmg-brand-title">🃏 Kart Eşleştirme: 3D Hafıza &amp; Eşini Bul</h2>
            <p class="mmg-brand-sub">3D Kartları Çevir; Kelime-Görsel, Çarpma, Saat, Kesir ve İngilizce Çiftlerini Eşleştir!</p>
          </div>
        </div>
        <button type="button" class="mmg-close-btn" id="moliMemCloseBtn" aria-label="Kart Eşleştirme Oyununu Kapat">✕ Kapat</button>
      </header>

      <nav class="mmg-topics-bar" role="tablist" aria-label="Kart Eşleştirme Konu Sekmeleri">
        ${tabsHtml}
      </nav>

      <div class="mmg-controls-row">
        <div class="mmg-mode-group">
          <button type="button" class="mmg-ctrl-pill is-active" data-card-count="12">🃏 12 Kart (6 Çift)</button>
          <button type="button" class="mmg-ctrl-pill" data-card-count="16">🃏 16 Kart (8 Çift)</button>
          <button type="button" class="mmg-ctrl-pill is-active" data-players="1">👤 1 Kişilik</button>
          <button type="button" class="mmg-ctrl-pill" data-players="2">👥 2 Kişilik Düello</button>
          <button type="button" class="mmg-ctrl-pill is-shuffle" id="moliMemRestartBtn">🔄 Karıştır</button>
        </div>

        <div class="mmg-hud-group">
          <div class="mmg-hud-pill" id="moliMemHudPairs">🃏 Eşleşen: <strong>0 / 6</strong></div>
          <div class="mmg-hud-pill" id="moliMemHudMoves">👆 Hamle: <strong>0</strong></div>
          <div class="mmg-hud-pill" id="moliMemHudTime">⏱️ Süre: <strong>00:00</strong></div>
        </div>
      </div>

      <div class="mmg-duel-bar" id="moliMemDuelScoreboard" aria-live="polite"></div>

      <main class="mmg-stage-wrap">
        <div class="mmg-cards-grid is-grid-12" id="moliMemCardsGrid" aria-live="polite"></div>
      </main>

      <div class="mmg-victory-overlay" id="moliMemVictoryOverlay" aria-live="polite"></div>
    `;

    document.body.appendChild(modal);

    document.getElementById('moliMemCloseBtn').addEventListener('click', closeMemoryGame);
    document.getElementById('moliMemRestartBtn').addEventListener('click', () => startNewMemoryGame());

    modal.querySelectorAll('.mmg-topic-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const topicId = btn.getAttribute('data-topic-id');
        startNewMemoryGame(topicId);
      });
    });

    modal.querySelectorAll('[data-card-count]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cnt = parseInt(btn.getAttribute('data-card-count'), 10);
        if (cnt === 12 || cnt === 16) {
          state.cardCount = cnt;
          startNewMemoryGame();
        }
      });
    });

    modal.querySelectorAll('[data-players]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.getAttribute('data-players'), 10);
        if (p === 1 || p === 2) {
          state.players = p;
          startNewMemoryGame();
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.isOpen) {
        closeMemoryGame();
      }
    });
  }

  function openMemoryGame(initialTopicId) {
    buildModal();
    state.isOpen = true;
    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.classList.add('is-open');
    startNewMemoryGame(initialTopicId || state.activeTopicId);
  }

  function closeMemoryGame() {
    state.isOpen = false;
    stopVoice();
    if (state.clockTimer) {
      clearInterval(state.clockTimer);
      state.clockTimer = null;
    }
    const confetti = document.getElementById(CONFETTI_CANVAS_ID);
    if (confetti) confetti.remove();
    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.classList.remove('is-open');
  }

  window.openMoliMemoryGame = openMemoryGame;
  window.closeMoliMemoryGame = closeMemoryGame;

  function injectAndBindShowcaseCard() {
    injectStyles();
    const arcadeGrid = document.querySelector('#arcadeHubSection .arcade-games-grid');

    let existingCard = arcadeGrid
      ? arcadeGrid.querySelector('.arcade-game-card[data-arcade-game="memory"], #arcadeCardMemoryGame')
      : null;

    if (arcadeGrid && !existingCard) {
      existingCard = document.createElement('div');
      existingCard.className = 'arcade-game-card theme-memory';
      existingCard.id = 'arcadeCardMemoryGame';
      arcadeGrid.appendChild(existingCard);
    }

    if (existingCard) {
      existingCard.id = 'arcadeCardMemoryGame';
      existingCard.setAttribute('data-open-moli-memory', '1');
      existingCard.setAttribute('role', 'button');
      existingCard.setAttribute('tabindex', '0');
      existingCard.style.display = 'flex';
      existingCard.innerHTML = `
        <div class="arcade-card-hero-banner banner-memory" aria-hidden="true">
          <div class="banner-scene scene-memory">
            <div class="mini-card-pair">
              <div class="mini-flip-card card-back">
                <span class="card-pattern-icon">🃏</span>
              </div>
              <div class="mini-flip-card card-front">
                <img src="assets/icons/3d/star.webp" alt="Yıldız" width="28" height="28">
              </div>
            </div>
            <span class="badge-blinking-new">🃏 3D KART</span>
          </div>
        </div>
        <div class="arcade-card-top">
          <span class="arcade-card-tag">🃏 1 veya 2 Kişilik</span>
          <span class="arcade-card-chip chip-sky">✨ 3D Görseller</span>
        </div>
        <h3 class="arcade-card-title">🃏 Kart Eşleştirme: Eşini Bul</h3>
        <p class="arcade-card-desc">1. Sınıf Okuma, Çarpma, Saatler, Kesirler ve İngilizce! Büyük 3D kartları çevir, sesli dinle ve eşlerini bul!</p>
        <div class="arcade-card-badges">
          <span>🃏 3D Fluent İllüstrasyon</span>
          <span>🔊 Sesli Okuma &amp; Düello</span>
        </div>
        <button class="arcade-card-play-btn" type="button">Kartları Çevir ›</button>
      `;

      const pathCard = document.getElementById('arcadeCardPathGame');
      const turboCard = document.getElementById('arcadeCardTurboRacer');
      const anchor = pathCard || turboCard;
      if (arcadeGrid && anchor && anchor.nextSibling !== existingCard) {
        arcadeGrid.insertBefore(existingCard, anchor.nextSibling);
      }
    }

    document.querySelectorAll('[data-open-moli-memory], #arcadeCardMemoryGame').forEach((el) => {
      if (el.dataset.moliMemoryBound) return;
      el.dataset.moliMemoryBound = '1';
      el.addEventListener(
        'click',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === 'function') {
            e.stopImmediatePropagation();
          }
          const topic = el.getAttribute('data-memory-topic') || undefined;
          openMemoryGame(topic);
        },
        true
      );
      el.addEventListener(
        'keydown',
        (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            if (typeof e.stopImmediatePropagation === 'function') {
              e.stopImmediatePropagation();
            }
            const topic = el.getAttribute('data-memory-topic') || undefined;
            openMemoryGame(topic);
          }
        },
        true
      );
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectAndBindShowcaseCard);
  } else {
    injectAndBindShowcaseCard();
  }
})();
