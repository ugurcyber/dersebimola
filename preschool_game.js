/**
 * ==========================================================================
 * DERSE Bİ' MOLA - BAĞIMSIZ ANA SINIFI OYUN MERKEZİ (preschool_game.js)
 * (4-6 Yaş Okuma Gerektirmeyen Sesli, Dev 3D & ⚔️ 2 Kişilik Düello Modu)
 * - Üst barda "👤 Tek Kişilik" ve "⚔️ 2 Kişilik Düello" mod seçici
 * - 2 Kişilik Düello: Sol (🔵 1. Oyuncu) ve Sağ (🟠 2. Oyuncu) bölünmüş ekran,
 *   üstte büyük ⭐ 0 / 5 skor sayaçları, ortak soru/hedef alanı ve sesli okuma
 * - 5 Ana Sınıfı Etkinliği (her iki modda da tam çalışır):
 *   1) 🧩 Gölge Eşleştirme
 *   2) 🔍 Farklı Olanı Bul
 *   3) 🔢 Say & Bul (1–10)
 *   4) 🎨 Renkler & Şekiller
 *   5) 📏 Zıt Kavramlar
 * - Düelloda doğruya ilk dokunan +1 yıldız alır; yanlış basan taraf 1sn kilitlenir;
 *   5 yıldıza ilk ulaşan dev zafer ekranı, MoliFX.playWin() ve MoliFX.confetti()
 *   ile kutlanır ("🔄 Tekrar Yarış").
 * - app.js ve diğer oyun dosyalarına kesinlikle dokunmaz.
 * ==========================================================================
 */
(function () {
  'use strict';

  const MODAL_ID = 'moli-preschool-modal';
  const STYLE_ID = 'moli-preschool-game-styles';
  const DUEL_TARGET_STARS = 5;
  const DUEL_LOCK_MS = 1000;
  const FLUENT = 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis';

  // 3D FLUENT NESNE / HAYVAN HAVUZU (+ yerel 3D yedek + emoji yedeği)
  const ITEMS_3D = [
    { id: 'elephant', name: 'Fil', emoji: '🐘', cdn: `${FLUENT}/Animals/Elephant.png`, local: 'assets/icons/3d/elephant.webp' },
    { id: 'rocket', name: 'Roket', emoji: '🚀', cdn: `${FLUENT}/Travel%20and%20places/Rocket.png`, local: 'assets/icons/3d/rocket.webp' },
    { id: 'strawberry', name: 'Çilek', emoji: '🍓', cdn: `${FLUENT}/Food/Strawberry.png`, local: 'assets/icons/3d/strawberry.webp' },
    { id: 'car', name: 'Araba', emoji: '🚗', cdn: `${FLUENT}/Travel%20and%20places/Automobile.png`, local: 'assets/icons/3d/car.webp' },
    { id: 'airplane', name: 'Uçak', emoji: '✈️', cdn: `${FLUENT}/Travel%20and%20places/Airplane.png`, local: 'assets/icons/3d/airplane.webp' },
    { id: 'cat', name: 'Kedi', emoji: '🐱', cdn: `${FLUENT}/Animals/Cat%20Face.png`, local: 'assets/icons/3d/cat.webp' },
    { id: 'dino', name: 'Dinozor', emoji: '🦖', cdn: `${FLUENT}/Animals/T-Rex.png`, local: 'assets/icons/3d/turtle.webp' },
    { id: 'fish', name: 'Balık', emoji: '🐟', cdn: `${FLUENT}/Animals/Fish.png`, local: 'assets/icons/3d/fish.webp' },
    { id: 'apple', name: 'Elma', emoji: '🍎', cdn: `${FLUENT}/Food/Red%20Apple.png`, local: 'assets/icons/3d/apple.webp' },
    { id: 'banana', name: 'Muz', emoji: '🍌', cdn: `${FLUENT}/Food/Banana.png`, local: 'assets/icons/3d/banana.webp' },
    { id: 'bee', name: 'Arı', emoji: '🐝', cdn: `${FLUENT}/Animals/Honeybee.png`, local: 'assets/icons/3d/honeybee.webp' },
    { id: 'balloon', name: 'Balon', emoji: '🎈', cdn: `${FLUENT}/Activities/Balloon.png`, local: 'assets/icons/3d/balloon.webp' },
    { id: 'star', name: 'Yıldız', emoji: '⭐', cdn: `${FLUENT}/Travel%20and%20places/Star.png`, local: 'assets/icons/3d/star.webp' },
    { id: 'cookie', name: 'Kurabiye', emoji: '🍪', cdn: `${FLUENT}/Food/Cookie.png`, local: 'assets/icons/3d/cookie.webp' },
    { id: 'butterfly', name: 'Kelebek', emoji: '🦋', cdn: `${FLUENT}/Animals/Butterfly.png`, local: 'assets/icons/3d/butterfly.webp' },
    { id: 'duck', name: 'Ördek', emoji: '🦆', cdn: `${FLUENT}/Animals/Duck.png`, local: 'assets/icons/3d/duck.webp' },
    { id: 'rabbit', name: 'Tavşan', emoji: '🐰', cdn: `${FLUENT}/Animals/Rabbit%20Face.png`, local: 'assets/icons/3d/rabbit.webp' },
    { id: 'sun', name: 'Güneş', emoji: '☀️', cdn: `${FLUENT}/Travel%20and%20places/Sun.png`, local: 'assets/icons/3d/sun.webp' },
    { id: 'lion', name: 'Aslan', emoji: '🦁', cdn: `${FLUENT}/Animals/Lion.png`, local: 'assets/icons/3d/lion.webp' },
    { id: 'turtle', name: 'Kaplumbağa', emoji: '🐢', cdn: `${FLUENT}/Animals/Turtle.png`, local: 'assets/icons/3d/turtle.webp' }
  ];

  const COUNT_ITEMS = [
    ITEMS_3D[11], // Balon
    ITEMS_3D[12], // Yıldız
    ITEMS_3D[13], // Kurabiye
    ITEMS_3D[10], // Arı
    ITEMS_3D[8],  // Elma
    ITEMS_3D[2]   // Çilek
  ];

  const COLOR_ITEMS = [
    { id: 'red', colorName: 'Kırmızı', hex: '#EF4444', border: '#B91C1C', item: ITEMS_3D[8] },
    { id: 'yellow', colorName: 'Sarı', hex: '#FACC15', border: '#CA8A04', item: ITEMS_3D[9] },
    { id: 'blue', colorName: 'Mavi', hex: '#3B82F6', border: '#1D4ED8', item: ITEMS_3D[7] },
    { id: 'green', colorName: 'Yeşil', hex: '#22C55E', border: '#15803D', item: ITEMS_3D[19] },
    { id: 'orange', colorName: 'Turuncu', hex: '#F97316', border: '#C2410C', item: ITEMS_3D[18] }
  ];

  const SHAPES = [
    { id: 'circle', name: 'Daire', color: '#3B82F6', stroke: '#1D4ED8' },
    { id: 'square', name: 'Kare', color: '#22C55E', stroke: '#15803D' },
    { id: 'triangle', name: 'Üçgen', color: '#F59E0B', stroke: '#B45309' },
    { id: 'star', name: 'Yıldız', color: '#EAB308', stroke: '#A16207' },
    { id: 'heart', name: 'Kalp', color: '#EF4444', stroke: '#B91C1C' }
  ];

  const ACTIVITIES = [
    { id: 'shadow', icon: '🧩', label: 'Gölge Eşleştirme' },
    { id: 'odd', icon: '🔍', label: 'Farklı Olanı Bul' },
    { id: 'count', icon: '🔢', label: 'Say & Bul (1–10)' },
    { id: 'colors', icon: '🎨', label: 'Renkler & Şekiller' },
    { id: 'opposites', icon: '📏', label: 'Zıt Kavramlar' }
  ];

  const PRAISE_PHRASES = [
    'Harikasın!',
    'Aferin sana!',
    'Süpersin!',
    'Çok güzel bildin!',
    'Bravo!'
  ];

  const state = {
    isOpen: false,
    mode: 'solo', // 'solo' | 'duel'
    activeTab: 'shadow',
    stars: 0,
    duelScores: { 1: 0, 2: 0 },
    duelLockedUntil: { 1: 0, 2: 0 },
    duelLockTimers: { 1: null, 2: null },
    duelWinner: null, // null | 1 | 2
    locked: false,
    currentPromptText: '',
    currentSpeakText: '',
    nextTimer: null,
    speakTimer: null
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

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function stopVoice() {
    if (state.speakTimer) {
      clearTimeout(state.speakTimer);
      state.speakTimer = null;
    }
    try {
      if (window.MoliVoiceEngine && typeof window.MoliVoiceEngine.stop === 'function') {
        window.MoliVoiceEngine.stop();
      }
    } catch (e) {}
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (e) {}
  }

  function speakText(text) {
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
        utter.rate = 0.92;
        utter.pitch = 1.08;
        window.speechSynthesis.speak(utter);
      } catch (e) {}
    }
  }

  // 3D FLUENT PNG + YEREL 3D YEDEK + ONERROR 3D GÖLGELİ EMOJİ YEDEĞİ
  function build3DArt(item, extraClass) {
    const cdn = escapeHtml(item.cdn || '');
    const local = escapeHtml(item.local || '');
    const alt = escapeHtml(item.name || 'Görsel');
    const emoji = item.emoji || '⭐';
    const cls = extraClass ? ` ${extraClass}` : '';

    const onerrorAttr = local
      ? `if(!this.dataset.triedLocal){this.dataset.triedLocal='1';this.src='${local}';}else{this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='inline-flex';}}`
      : `this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='inline-flex';}`;

    return `
      <div class="mpg-pre-art-box${cls}">
        <img class="mpg-pre-art-img"
             src="${cdn}"
             alt="${alt}"
             loading="eager"
             decoding="async"
             onerror="${onerrorAttr}">
        <span class="mpg-pre-emoji-fallback" style="display:none;" role="img" aria-label="${alt}">${emoji}</span>
      </div>
    `;
  }

  // PARLAK 3D SVG GEOMETRİK ŞEKİLLER
  function buildShapeSvg(shape) {
    const c = shape.color;
    const s = shape.stroke;
    let body = '';
    if (shape.id === 'circle') {
      body = `<circle cx="70" cy="70" r="54" fill="${c}" stroke="${s}" stroke-width="6"/><ellipse cx="52" cy="46" rx="18" ry="10" fill="rgba(255,255,255,0.42)" transform="rotate(-25 52 46)"/>`;
    } else if (shape.id === 'square') {
      body = `<rect x="18" y="18" width="104" height="104" rx="20" fill="${c}" stroke="${s}" stroke-width="6"/><rect x="28" y="26" width="84" height="22" rx="10" fill="rgba(255,255,255,0.34)"/>`;
    } else if (shape.id === 'triangle') {
      body = `<polygon points="70,14 126,120 14,120" fill="${c}" stroke="${s}" stroke-width="6" stroke-linejoin="round"/><polygon points="70,30 98,84 42,84" fill="rgba(255,255,255,0.22)"/>`;
    } else if (shape.id === 'star') {
      body = `<polygon points="70,12 87,49 128,54 98,82 106,123 70,103 34,123 42,82 12,54 53,49" fill="${c}" stroke="${s}" stroke-width="6" stroke-linejoin="round"/>`;
    } else {
      body = `<path d="M70 120 C70 120 16 86 16 48 C16 28 32 16 49 16 C60 16 66 23 70 30 C74 23 80 16 91 16 C108 16 124 28 124 48 C124 86 70 120 70 120 Z" fill="${c}" stroke="${s}" stroke-width="6" stroke-linejoin="round"/><ellipse cx="44" cy="40" rx="12" ry="7" fill="rgba(255,255,255,0.38)" transform="rotate(-25 44 40)"/>`;
    }
    return `
      <svg class="mpg-pre-shape-svg" viewBox="0 0 140 140" role="img" aria-label="${escapeHtml(shape.name)}">
        ${body}
      </svg>
    `;
  }

  function clearDuelLockTimers() {
    if (state.duelLockTimers[1]) {
      clearTimeout(state.duelLockTimers[1]);
      state.duelLockTimers[1] = null;
    }
    if (state.duelLockTimers[2]) {
      clearTimeout(state.duelLockTimers[2]);
      state.duelLockTimers[2] = null;
    }
    state.duelLockedUntil = { 1: 0, 2: 0 };
  }

  function updateStarsBar() {
    const wrap = document.getElementById('moliPreschoolStarsBar');
    if (!wrap) return;

    if (state.mode === 'duel') {
      wrap.style.display = 'none';
      return;
    }
    wrap.style.display = 'inline-flex';
    const shown = Math.min(12, state.stars);
    const starsStr = shown > 0 ? '⭐'.repeat(shown) : '✨ Henüz yıldız yok';
    const extra = state.stars > 12 ? ` +${state.stars - 12}` : '';
    wrap.innerHTML = `
      <span class="mpg-pre-stars-icons">${starsStr}${extra}</span>
      <span class="mpg-pre-stars-count">${state.stars} Yıldız</span>
    `;
  }

  function updateDuelScoreBadges() {
    const p1El = document.getElementById('moliPreDuelScore1');
    const p2El = document.getElementById('moliPreDuelScore2');
    if (p1El) p1El.textContent = `⭐ ${state.duelScores[1]} / ${DUEL_TARGET_STARS}`;
    if (p2El) p2El.textContent = `⭐ ${state.duelScores[2]} / ${DUEL_TARGET_STARS}`;
  }

  // =========================================================================
  // ORTAK SORU VERİSİ ÜRETİCİ (HEM TEK KİŞİLİK HEM 2 KİŞİLİK DÜELLO İÇİN)
  // =========================================================================
  function generateQuestionData(tabId) {
    if (tabId === 'shadow') {
      const picked = shuffleArray(ITEMS_3D).slice(0, 3);
      const target = picked[0];
      const options = shuffleArray(picked);
      return {
        promptText: '🧩 Bunun gölgesi hangisi? Bul bakalım!',
        speakText: 'Bunun gölgesi hangisi? Bul bakalım!',
        cols: 3,
        sharedTopHtml: `
          <div class="mpg-pre-target-hero">
            ${build3DArt(target, 'is-hero')}
          </div>
        `,
        options: options.map((opt) => ({
          isCorrect: opt.id === target.id,
          cardClass: 'is-shadow-card',
          ariaLabel: 'Gölge Seçeneği',
          html: build3DArt(opt, 'is-silhouette')
        }))
      };
    }

    if (tabId === 'odd') {
      const picked = shuffleArray(ITEMS_3D).slice(0, 2);
      const common = picked[0];
      const odd = picked[1];
      const cards = shuffleArray([
        { item: common, isOdd: false },
        { item: common, isOdd: false },
        { item: common, isOdd: false },
        { item: odd, isOdd: true }
      ]);
      return {
        promptText: '🔍 Farklı olan hangisi? Dokun bakalım!',
        speakText: 'Farklı olan hangisi? Dokun bakalım!',
        cols: 4,
        sharedTopHtml: '',
        options: cards.map((c) => ({
          isCorrect: c.isOdd,
          cardClass: 'is-odd-card',
          ariaLabel: c.item.name,
          html: build3DArt(c.item, 'is-large')
        }))
      };
    }

    if (tabId === 'count') {
      const targetNum = Math.floor(Math.random() * 10) + 1;
      const item = pickRandom(COUNT_ITEMS);
      const nums = new Set([targetNum]);
      while (nums.size < 3) {
        const candidate = Math.max(1, Math.min(10, targetNum + Math.floor(Math.random() * 5) - 2));
        nums.add(candidate);
        if (nums.size < 3) nums.add(Math.floor(Math.random() * 10) + 1);
      }
      const options = shuffleArray(Array.from(nums));
      const objectsHtml = Array.from({ length: targetNum }, () => build3DArt(item, 'is-count-item')).join('');
      const dotColors = ['#EF4444', '#F59E0B', '#10B981', '#0EA5E9', '#8B5CF6', '#EC4899'];

      return {
        promptText: `🔢 Kaç tane ${item.name} var? Say ve bul!`,
        speakText: `Kaç tane ${item.name} var? Say ve bul!`,
        cols: 3,
        sharedTopHtml: `
          <div class="mpg-pre-count-tray">
            ${objectsHtml}
          </div>
        `,
        options: options.map((n, idx) => {
          const dots = Array.from(
            { length: n },
            () => `<span class="mpg-pre-dot" style="background:${dotColors[idx % dotColors.length]};"></span>`
          ).join('');
          return {
            isCorrect: n === targetNum,
            cardClass: 'is-number-card',
            ariaLabel: String(n),
            html: `
              <span class="mpg-pre-big-num">${n}</span>
              <div class="mpg-pre-dots-wrap">${dots}</div>
            `
          };
        })
      };
    }

    if (tabId === 'colors') {
      const askShape = Math.random() < 0.5;
      if (askShape) {
        const picked = shuffleArray(SHAPES).slice(0, 3);
        const target = picked[0];
        const options = shuffleArray(picked);
        return {
          promptText: `🎨 ${target.name} şekline dokun!`,
          speakText: `${target.name} şekline dokun!`,
          cols: 3,
          sharedTopHtml: '',
          options: options.map((sh) => ({
            isCorrect: sh.id === target.id,
            cardClass: 'is-shape-card',
            ariaLabel: sh.name,
            html: buildShapeSvg(sh)
          }))
        };
      }
      const picked = shuffleArray(COLOR_ITEMS).slice(0, 3);
      const target = picked[0];
      const options = shuffleArray(picked);
      return {
        promptText: `🎨 ${target.colorName} olanı bul!`,
        speakText: `${target.colorName} olanı bul!`,
        cols: 3,
        sharedTopHtml: '',
        options: options.map((c) => ({
          isCorrect: c.id === target.id,
          cardClass: 'is-color-card',
          style: `border-color:${c.hex};box-shadow:0 9px 0 ${c.border}, 0 16px 24px rgba(0,0,0,0.2);`,
          ariaLabel: c.colorName,
          html: `
            <div class="mpg-pre-color-swatch" style="background:${c.hex};"></div>
            ${build3DArt(c.item, 'is-medium')}
          `
        }))
      };
    }

    // Zıt Kavramlar
    const mode = pickRandom(['big_small', 'more_less', 'long_short']);
    if (mode === 'big_small') {
      const item = pickRandom(ITEMS_3D);
      const askBig = Math.random() < 0.5;
      const cards = shuffleArray([
        { isTarget: askBig, html: build3DArt(item, 'is-giant') },
        { isTarget: !askBig, html: build3DArt(item, 'is-tiny') }
      ]);
      return {
        promptText: askBig ? '📏 Büyük olan hangisi?' : '📏 Küçük olan hangisi?',
        speakText: askBig ? 'Büyük olan hangisi?' : 'Küçük olan hangisi?',
        cols: 2,
        sharedTopHtml: '',
        options: cards.map((c) => ({
          isCorrect: c.isTarget,
          cardClass: 'is-opposite-card',
          ariaLabel: askBig ? 'Büyük veya Küçük' : 'Küçük veya Büyük',
          html: c.html
        }))
      };
    }

    if (mode === 'more_less') {
      const item = pickRandom(COUNT_ITEMS);
      const askMore = Math.random() < 0.5;
      const fewHtml = Array.from({ length: 2 }, () => build3DArt(item, 'is-mini-group')).join('');
      const manyHtml = Array.from({ length: 7 }, () => build3DArt(item, 'is-mini-group')).join('');
      const cards = shuffleArray([
        { isTarget: askMore, html: `<div class="mpg-pre-mini-grid">${manyHtml}</div>` },
        { isTarget: !askMore, html: `<div class="mpg-pre-mini-grid">${fewHtml}</div>` }
      ]);
      return {
        promptText: askMore ? '📏 Çok olan hangisi?' : '📏 Az olan hangisi?',
        speakText: askMore ? 'Çok olan hangisi?' : 'Az olan hangisi?',
        cols: 2,
        sharedTopHtml: '',
        options: cards.map((c) => ({
          isCorrect: c.isTarget,
          cardClass: 'is-opposite-card',
          ariaLabel: 'Az veya Çok',
          html: c.html
        }))
      };
    }

    const askLong = Math.random() < 0.5;
    const col = pickRandom([
      { bg: '#F59E0B', border: '#B45309' },
      { bg: '#0EA5E9', border: '#0369A1' },
      { bg: '#EC4899', border: '#BE185D' }
    ]);
    const longPencil = `<div class="mpg-pre-pencil-wrap"><div class="mpg-pre-pencil is-long" style="background:${col.bg};border-color:${col.border};"><span class="mpg-pre-pencil-tip"></span></div></div>`;
    const shortPencil = `<div class="mpg-pre-pencil-wrap"><div class="mpg-pre-pencil is-short" style="background:${col.bg};border-color:${col.border};"><span class="mpg-pre-pencil-tip"></span></div></div>`;
    const cards = shuffleArray([
      { isTarget: askLong, html: longPencil },
      { isTarget: !askLong, html: shortPencil }
    ]);
    return {
      promptText: askLong ? '📏 Uzun olan hangisi?' : '📏 Kısa olan hangisi?',
      speakText: askLong ? 'Uzun olan hangisi?' : 'Kısa olan hangisi?',
      cols: 2,
      sharedTopHtml: '',
      options: cards.map((c) => ({
        isCorrect: c.isTarget,
        cardClass: 'is-opposite-card',
        ariaLabel: 'Uzun veya Kısa',
        html: c.html
      }))
    };
  }

  function renderOptionButtonsHtml(qData, playerNum) {
    const pAttr = playerNum ? ` data-player="${playerNum}"` : '';
    const duelGridCls = playerNum
      ? (qData.cols === 4 ? 'is-duel-grid-2x2' : `is-duel-cols-${qData.cols}`)
      : `is-cols-${qData.cols}`;

    return `
      <div class="mpg-pre-options-grid ${duelGridCls}">
        ${qData.options.map((opt) => `
          <button type="button"
                  class="mpg-pre-card ${opt.cardClass || ''}"
                  ${opt.style ? `style="${opt.style}"` : ''}
                  data-correct="${opt.isCorrect ? '1' : '0'}"
                  ${pAttr}
                  aria-label="${escapeHtml(opt.ariaLabel || 'Seçenek')}">
            ${opt.html}
          </button>
        `).join('')}
      </div>
    `;
  }

  function handleSoloOptionClick(isCorrect, cardEl) {
    if (!state.isOpen || state.locked) return;

    if (isCorrect) {
      state.locked = true;
      state.stars += 1;
      if (cardEl) cardEl.classList.add('is-correct');
      updateStarsBar();

      const praise = pickRandom(PRAISE_PHRASES);
      const isFiveMilestone = state.stars > 0 && state.stars % 5 === 0;

      window.MoliFX?.playCorrect(isFiveMilestone ? `🎉 ${state.stars} Yıldız! Harikasın!` : `⭐ ${praise}`);
      if (isFiveMilestone) {
        window.MoliFX?.confetti();
        speakText(`Harikasın! Tam ${state.stars} yıldız topladın! Süpersin!`);
      } else {
        speakText(praise);
      }

      state.nextTimer = setTimeout(() => {
        if (state.isOpen) {
          state.locked = false;
          loadQuestionForActiveTab();
        }
      }, isFiveMilestone ? 1500 : 1050);
    } else {
      window.MoliFX?.playWrong();
      if (cardEl) {
        cardEl.classList.remove('is-wrong');
        void cardEl.offsetWidth;
        cardEl.classList.add('is-wrong');
      }
      speakText('Bir daha dene!');
    }
  }

  function handleDuelOptionClick(playerNum, isCorrect, cardEl) {
    if (!state.isOpen || state.locked || state.duelWinner) return;
    if (Date.now() < state.duelLockedUntil[playerNum]) return;

    const sideEl = document.getElementById(`moliPreDuelSide${playerNum}`);

    if (isCorrect) {
      state.locked = true;
      clearDuelLockTimers();
      state.duelScores[playerNum] += 1;
      updateDuelScoreBadges();

      if (cardEl) cardEl.classList.add('is-correct');
      if (sideEl) sideEl.classList.add('is-round-winner');

      const hasWon = state.duelScores[playerNum] >= DUEL_TARGET_STARS;
      const playerLabel = playerNum === 1 ? '1. Oyuncu' : '2. Oyuncu';
      window.MoliFX?.playCorrect(hasWon ? `🏆 ${playerLabel} Şampiyon!` : `⭐ ${playerLabel} +1 Yıldız!`);

      if (hasWon) {
        state.duelWinner = playerNum;
        window.MoliFX?.playWin();
        window.MoliFX?.confetti();
        state.nextTimer = setTimeout(() => {
          if (state.isOpen) {
            renderDuelVictoryOverlay();
            speakText(`Tebrikler! ${playerLabel} beş yıldıza ulaştı ve yarışmayı kazandı!`);
          }
        }, 650);
      } else {
        speakText(`Aferin ${playerLabel}!`);
        state.nextTimer = setTimeout(() => {
          if (state.isOpen && !state.duelWinner) {
            state.locked = false;
            loadQuestionForActiveTab();
          }
        }, 1000);
      }
    } else {
      // Yanlış dokunan taraf 1 saniye kilitlensin (diğer oyuncuya fırsat doğsun)
      window.MoliFX?.playWrong();
      state.duelLockedUntil[playerNum] = Date.now() + DUEL_LOCK_MS;

      if (cardEl) {
        cardEl.classList.remove('is-wrong');
        void cardEl.offsetWidth;
        cardEl.classList.add('is-wrong');
      }
      if (sideEl) {
        sideEl.classList.add('is-locked');
      }

      if (state.duelLockTimers[playerNum]) clearTimeout(state.duelLockTimers[playerNum]);
      state.duelLockTimers[playerNum] = setTimeout(() => {
        state.duelLockedUntil[playerNum] = 0;
        if (sideEl) sideEl.classList.remove('is-locked');
      }, DUEL_LOCK_MS);
    }
  }

  function renderDuelVictoryOverlay() {
    const overlay = document.getElementById('moliPreschoolVictoryOverlay');
    if (!overlay) return;

    if (!state.duelWinner) {
      overlay.className = 'mpg-pre-victory-overlay';
      overlay.innerHTML = '';
      return;
    }

    const isP1 = state.duelWinner === 1;
    overlay.className = 'mpg-pre-victory-overlay is-open';
    overlay.innerHTML = `
      <div class="mpg-pre-victory-card ${isP1 ? 'is-p1' : 'is-p2'}">
        <div class="mpg-pre-victory-icon" aria-hidden="true">${isP1 ? '🔵🏆⭐' : '🟠🏆⭐'}</div>
        <h3 class="mpg-pre-victory-title">
          ${isP1 ? '🏆 1. OYUNCU (MAVİ) KAZANDI!' : '🏆 2. OYUNCU (TURUNCU) KAZANDI!'}
        </h3>
        <p class="mpg-pre-victory-desc">
          Harika yarıştınız! Skor: <strong>🔵 ${state.duelScores[1]} – ${state.duelScores[2]} 🟠</strong>
        </p>
        <div class="mpg-pre-victory-actions">
          <button type="button" class="mpg-pre-btn-replay" id="moliPreDuelReplayBtn">🔄 Tekrar Yarış</button>
          <button type="button" class="mpg-pre-btn-exit" id="moliPreDuelExitBtn">✕ Kapat</button>
        </div>
      </div>
    `;

    document.getElementById('moliPreDuelReplayBtn').addEventListener('click', () => {
      resetDuelMatch();
    });
    document.getElementById('moliPreDuelExitBtn').addEventListener('click', closePreschoolGame);
  }

  function resetDuelMatch() {
    clearDuelLockTimers();
    state.duelScores = { 1: 0, 2: 0 };
    state.duelWinner = null;
    state.locked = false;
    renderDuelVictoryOverlay();
    loadQuestionForActiveTab();
  }

  function loadQuestionForActiveTab() {
    const stage = document.getElementById('moliPreschoolStage');
    const promptBanner = document.getElementById('moliPreschoolPromptText');
    if (!stage) return;

    if (state.nextTimer) {
      clearTimeout(state.nextTimer);
      state.nextTimer = null;
    }
    clearDuelLockTimers();
    state.locked = false;

    const qData = generateQuestionData(state.activeTab);
    state.currentPromptText = qData.promptText;
    state.currentSpeakText = qData.speakText;

    if (promptBanner) {
      promptBanner.textContent = qData.promptText;
    }

    if (state.mode === 'solo') {
      stage.className = 'mpg-pre-stage is-solo-mode';
      stage.innerHTML = `
        ${qData.sharedTopHtml ? `<div class="mpg-pre-prompt-row">${qData.sharedTopHtml}</div>` : ''}
        ${renderOptionButtonsHtml(qData, 0)}
      `;

      stage.querySelectorAll('.mpg-pre-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          const isCorrect = btn.getAttribute('data-correct') === '1';
          handleSoloOptionClick(isCorrect, btn);
        });
      });
    } else {
      // ⚔️ 2 KİŞİLİK BÖLÜNMÜŞ EKRAN (SPLIT-SCREEN)
      stage.className = 'mpg-pre-stage is-duel-mode';
      stage.innerHTML = `
        ${qData.sharedTopHtml ? `<div class="mpg-pre-duel-shared-top">${qData.sharedTopHtml}</div>` : ''}
        <div class="mpg-pre-duel-split">
          <section class="mpg-pre-duel-side is-p1" id="moliPreDuelSide1" aria-label="1. Oyuncu Alanı">
            <div class="mpg-pre-duel-head is-p1">
              <span class="mpg-pre-duel-player-name">🔵 1. Oyuncu</span>
              <span class="mpg-pre-duel-score-pill" id="moliPreDuelScore1">⭐ ${state.duelScores[1]} / ${DUEL_TARGET_STARS}</span>
            </div>
            <div class="mpg-pre-duel-lock-msg">⏳ 1 sn bekle...</div>
            ${renderOptionButtonsHtml(qData, 1)}
          </section>

          <section class="mpg-pre-duel-side is-p2" id="moliPreDuelSide2" aria-label="2. Oyuncu Alanı">
            <div class="mpg-pre-duel-head is-p2">
              <span class="mpg-pre-duel-player-name">🟠 2. Oyuncu</span>
              <span class="mpg-pre-duel-score-pill" id="moliPreDuelScore2">⭐ ${state.duelScores[2]} / ${DUEL_TARGET_STARS}</span>
            </div>
            <div class="mpg-pre-duel-lock-msg">⏳ 1 sn bekle...</div>
            ${renderOptionButtonsHtml(qData, 2)}
          </section>
        </div>
      `;

      stage.querySelectorAll('.mpg-pre-card[data-player]').forEach((btn) => {
        let handledPointerAt = 0;
        const trigger = () => {
          const pNum = parseInt(btn.getAttribute('data-player'), 10);
          const isCorrect = btn.getAttribute('data-correct') === '1';
          handleDuelOptionClick(pNum, isCorrect, btn);
        };
        btn.addEventListener('pointerdown', (e) => {
          if (e.button && e.button !== 0) return;
          handledPointerAt = Date.now();
          trigger();
        });
        btn.addEventListener('click', (e) => {
          if (Date.now() - handledPointerAt < 450) {
            e.preventDefault();
            return;
          }
          trigger();
        });
      });
    }

    state.speakTimer = setTimeout(() => {
      if (state.isOpen && !state.duelWinner) {
        speakText(state.currentSpeakText);
      }
    }, 180);
  }

  function switchMode(nextMode) {
    state.mode = nextMode === 'duel' ? 'duel' : 'solo';
    state.duelWinner = null;
    state.duelScores = { 1: 0, 2: 0 };
    clearDuelLockTimers();
    renderDuelVictoryOverlay();

    document.querySelectorAll(`#${MODAL_ID} .mpg-pre-mode-btn`).forEach((btn) => {
      const active = btn.getAttribute('data-mode') === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    updateStarsBar();
    window.MoliFX?.playClick();
    loadQuestionForActiveTab();
  }

  function switchActivityTab(tabId) {
    state.activeTab = tabId || 'shadow';
    document.querySelectorAll(`#${MODAL_ID} .mpg-pre-tab`).forEach((btn) => {
      const active = btn.getAttribute('data-tab') === state.activeTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    window.MoliFX?.playClick();
    loadQuestionForActiveTab();
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      /* Tam Ekran Bağımsız Ana Sınıfı Penceresi (#moli-preschool-modal) */
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 99999;
        display: none;
        flex-direction: column;
        width: 100vw;
        height: 100dvh;
        max-height: 100dvh;
        background: linear-gradient(135deg, #E0F2FE 0%, #FCE7F3 34%, #FEF9C3 68%, #DCFCE7 100%);
        color: #1E293B;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        overflow-y: auto;
        overflow-x: hidden;
        box-sizing: border-box;
        user-select: none;
        -webkit-user-select: none;
      }
      #${MODAL_ID}.is-open {
        display: flex;
        animation: moliPreFadeIn 0.25s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes moliPreFadeIn {
        0% { opacity: 0; transform: scale(0.96); }
        100% { opacity: 1; transform: scale(1); }
      }
      #${MODAL_ID} * {
        box-sizing: border-box;
      }

      /* Üst Bar: Başlık + Mod Seçici + Ödül Yıldızları + Büyük Kapat Butonu */
      #${MODAL_ID} .mpg-pre-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding: 9px 20px;
        background: rgba(255, 255, 255, 0.94);
        border-bottom: 4px solid #FDE047;
        box-shadow: 0 6px 20px rgba(15, 23, 42, 0.12);
        flex-shrink: 0;
      }
      #${MODAL_ID} .mpg-pre-brand {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      #${MODAL_ID} .mpg-pre-brand-icon {
        width: 44px;
        height: 44px;
        border-radius: 14px;
        background: linear-gradient(135deg, #F472B6 0%, #F59E0B 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.65rem;
        box-shadow: 0 5px 0 #BE185D;
      }
      #${MODAL_ID} .mpg-pre-brand-title {
        margin: 0;
        font-size: clamp(1.08rem, 1.8vw, 1.45rem);
        color: #1E1B4B;
      }

      /* Üst Bar Mod Seçici (👤 Tek Kişilik / ⚔️ 2 Kişilik Düello) */
      #${MODAL_ID} .mpg-pre-mode-switch {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 4px;
        border-radius: 18px;
        background: #F1F5F9;
        border: 2.5px solid #CBD5E1;
      }
      #${MODAL_ID} .mpg-pre-mode-btn {
        padding: 8px 16px;
        border-radius: 14px;
        border: 2px solid transparent;
        background: transparent;
        color: #475569;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.98rem;
        font-weight: 700;
        cursor: pointer;
        touch-action: manipulation;
        transition: all 0.14s ease;
      }
      #${MODAL_ID} .mpg-pre-mode-btn.is-solo.is-active {
        background: linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%);
        border-color: #BAE6FD;
        color: #FFFFFF;
        box-shadow: 0 4px 0 #1D4ED8;
      }
      #${MODAL_ID} .mpg-pre-mode-btn.is-duel.is-active {
        background: linear-gradient(135deg, #F97316 0%, #EA580C 100%);
        border-color: #FEF08A;
        color: #FFFFFF;
        box-shadow: 0 4px 0 #9A3412;
      }

      /* Ödül Yıldızları Barı */
      #${MODAL_ID} .mpg-pre-stars-bar {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 7px 16px;
        border-radius: 999px;
        background: linear-gradient(135deg, #FEF9C3 0%, #FDE68A 100%);
        border: 3px solid #F59E0B;
        box-shadow: 0 4px 0 #D97706;
        font-size: 1rem;
        font-weight: 800;
        color: #78350F;
      }
      #${MODAL_ID} .mpg-pre-stars-icons {
        letter-spacing: 2px;
        font-size: 1.15rem;
      }

      #${MODAL_ID} .mpg-pre-close-btn {
        background: linear-gradient(180deg, #FCA5A5 0%, #EF4444 100%);
        border: 3px solid #FFFFFF;
        box-shadow: 0 6px 0 #B91C1C, 0 10px 18px rgba(185, 28, 28, 0.28);
        color: #FFFFFF;
        border-radius: 16px;
        padding: 9px 20px;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.04rem;
        font-weight: 700;
        cursor: pointer;
        touch-action: manipulation;
      }
      #${MODAL_ID} .mpg-pre-close-btn:active {
        transform: translateY(4px);
        box-shadow: 0 2px 0 #B91C1C;
      }

      /* 5 Büyük İkonlu Etkinlik Sekmesi */
      #${MODAL_ID} .mpg-pre-tabs-bar {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: nowrap;
        overflow-x: auto;
        gap: 10px;
        padding: 8px 16px;
        flex-shrink: 0;
      }
      #${MODAL_ID} .mpg-pre-tab {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 9px 16px;
        border-radius: 17px;
        border: 3px solid #FFFFFF;
        background: rgba(255, 255, 255, 0.92);
        color: #334155;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: clamp(0.9rem, 1.25vw, 1.06rem);
        font-weight: 700;
        white-space: nowrap;
        cursor: pointer;
        box-shadow: 0 6px 0 #CBD5E1, 0 10px 16px rgba(15, 23, 42, 0.12);
        touch-action: manipulation;
        transition: transform 0.12s ease, box-shadow 0.12s ease;
      }
      #${MODAL_ID} .mpg-pre-tab.is-active {
        background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%);
        border-color: #FEF08A;
        color: #FFFFFF;
        box-shadow: 0 6px 0 #7E22CE, 0 12px 22px rgba(139, 92, 246, 0.35);
      }

      /* Üst Orta: Zıplayan Büyük 🔊 Tekrar Dinle Butonu & Yönerge */
      #${MODAL_ID} .mpg-pre-audio-header {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 12px;
        padding: 4px 18px 6px;
        flex-shrink: 0;
      }
      #${MODAL_ID} .mpg-pre-listen-btn {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        padding: 10px 24px;
        border-radius: 999px;
        border: 4px solid #FFFFFF;
        background: linear-gradient(180deg, #38BDF8 0%, #0284C7 100%);
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: clamp(1.05rem, 1.7vw, 1.3rem);
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 7px 0 #0369A1, 0 12px 24px rgba(2, 132, 199, 0.35);
        animation: moliPreListenBounce 2.2s ease-in-out infinite;
        touch-action: manipulation;
      }
      @keyframes moliPreListenBounce {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-5px); }
      }
      #${MODAL_ID} .mpg-pre-listen-btn:active {
        animation: none;
        transform: translateY(4px);
        box-shadow: 0 2px 0 #0369A1;
      }
      #${MODAL_ID} .mpg-pre-prompt-text {
        padding: 9px 20px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.94);
        border: 3px solid #BAE6FD;
        color: #0F172A;
        font-size: clamp(1.05rem, 1.8vw, 1.4rem);
        font-weight: 700;
        box-shadow: 0 6px 16px rgba(15, 23, 42, 0.1);
      }

      /* Ana Oyun Sahnesi */
      #${MODAL_ID} .mpg-pre-stage {
        flex: 1;
        min-height: 0;
        width: 100%;
        max-width: 1220px;
        margin: 0 auto;
        padding: 8px 18px 20px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 16px;
      }
      #${MODAL_ID} .mpg-pre-stage.is-duel-mode {
        max-width: 1400px;
        justify-content: flex-start;
      }

      /* 2 KİŞİLİK BÖLÜNMÜŞ EKRAN (SPLIT-SCREEN) */
      #${MODAL_ID} .mpg-pre-duel-shared-top {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      #${MODAL_ID} .mpg-pre-duel-split {
        flex: 1;
        width: 100%;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 18px;
        align-items: stretch;
        min-height: 0;
      }
      #${MODAL_ID} .mpg-pre-duel-side {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 14px;
        border-radius: 28px;
        border: 4px solid;
        box-shadow: 0 14px 32px rgba(15, 23, 42, 0.16);
        transition: opacity 0.16s ease, transform 0.16s ease, box-shadow 0.16s ease;
      }
      #${MODAL_ID} .mpg-pre-duel-side.is-p1 {
        background: linear-gradient(180deg, rgba(224, 242, 254, 0.92) 0%, rgba(186, 230, 253, 0.85) 100%);
        border-color: #38BDF8;
      }
      #${MODAL_ID} .mpg-pre-duel-side.is-p2 {
        background: linear-gradient(180deg, rgba(255, 237, 213, 0.92) 0%, rgba(254, 215, 170, 0.85) 100%);
        border-color: #FB923C;
      }
      #${MODAL_ID} .mpg-pre-duel-side.is-round-winner {
        background: linear-gradient(180deg, #DCFCE7 0%, #86EFAC 100%) !important;
        border-color: #22C55E !important;
        box-shadow: 0 0 0 5px rgba(34, 197, 94, 0.45), 0 18px 36px rgba(22, 163, 74, 0.35);
      }
      #${MODAL_ID} .mpg-pre-duel-side.is-locked {
        opacity: 0.65;
      }
      #${MODAL_ID} .mpg-pre-duel-lock-msg {
        display: none;
        position: absolute;
        top: 14px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 8;
        padding: 6px 14px;
        border-radius: 999px;
        background: #EF4444;
        color: #FFFFFF;
        font-size: 0.9rem;
        font-weight: 800;
        box-shadow: 0 6px 14px rgba(185, 28, 28, 0.35);
      }
      #${MODAL_ID} .mpg-pre-duel-side.is-locked .mpg-pre-duel-lock-msg {
        display: inline-block;
      }

      #${MODAL_ID} .mpg-pre-duel-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 16px;
        border-radius: 18px;
        color: #FFFFFF;
        font-size: clamp(1.08rem, 1.7vw, 1.35rem);
        font-weight: 700;
      }
      #${MODAL_ID} .mpg-pre-duel-head.is-p1 {
        background: linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%);
        box-shadow: 0 5px 0 #1D4ED8;
      }
      #${MODAL_ID} .mpg-pre-duel-head.is-p2 {
        background: linear-gradient(135deg, #F97316 0%, #EA580C 100%);
        box-shadow: 0 5px 0 #9A3412;
      }
      #${MODAL_ID} .mpg-pre-duel-score-pill {
        padding: 4px 14px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.94);
        color: #0F172A;
        font-size: 1.08rem;
        font-weight: 800;
      }

      /* Gölge Eşleştirme Üst Dev Nesne */
      #${MODAL_ID} .mpg-pre-target-hero {
        width: 185px;
        height: 165px;
        border-radius: 30px;
        background: linear-gradient(180deg, #FFFFFF 0%, #FEF9C3 100%);
        border: 5px solid #FACC15;
        box-shadow: 0 9px 0 #CA8A04, 0 16px 30px rgba(15, 23, 42, 0.18);
        display: flex;
        align-items: center;
        justify-content: center;
      }

      /* Say & Bul Nesne Tepsisi */
      #${MODAL_ID} .mpg-pre-count-tray {
        width: 100%;
        max-width: 960px;
        min-height: 120px;
        padding: 14px 20px;
        border-radius: 28px;
        background: rgba(255, 255, 255, 0.94);
        border: 5px solid #38BDF8;
        box-shadow: 0 9px 0 #0284C7, 0 16px 28px rgba(15, 23, 42, 0.15);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 12px;
      }

      /* Dev 3D Seçenek Kartları Izgarası */
      #${MODAL_ID} .mpg-pre-options-grid {
        width: 100%;
        display: grid;
        gap: 18px;
        align-items: stretch;
        flex: 1;
      }
      #${MODAL_ID} .mpg-pre-options-grid.is-cols-2 {
        grid-template-columns: repeat(2, 1fr);
        max-width: 900px;
      }
      #${MODAL_ID} .mpg-pre-options-grid.is-cols-3 {
        grid-template-columns: repeat(3, 1fr);
        max-width: 1040px;
      }
      #${MODAL_ID} .mpg-pre-options-grid.is-cols-4 {
        grid-template-columns: repeat(4, 1fr);
        max-width: 1120px;
      }
      /* Düello modunda her iki yarıda düzenli kart dizilimi */
      #${MODAL_ID} .mpg-pre-options-grid.is-duel-cols-2 {
        grid-template-columns: repeat(2, 1fr);
        gap: 12px;
      }
      #${MODAL_ID} .mpg-pre-options-grid.is-duel-cols-3 {
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
      }
      #${MODAL_ID} .mpg-pre-options-grid.is-duel-grid-2x2 {
        grid-template-columns: repeat(2, 1fr);
        gap: 12px;
      }

      #${MODAL_ID} .mpg-pre-card {
        position: relative;
        min-height: 195px;
        padding: 16px;
        border-radius: 28px;
        border: 5px solid #A78BFA;
        background: linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%);
        box-shadow: 0 9px 0 #7C3AED, 0 16px 26px rgba(15, 23, 42, 0.18);
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        touch-action: manipulation;
        transition: transform 0.13s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.13s ease;
      }
      #${MODAL_ID} .is-duel-mode .mpg-pre-card {
        min-height: 145px;
        padding: 10px;
        border-radius: 22px;
      }
      #${MODAL_ID} .mpg-pre-card:hover {
        transform: translateY(-3px) scale(1.02);
      }
      #${MODAL_ID} .mpg-pre-card:active {
        transform: translateY(4px) !important;
        box-shadow: 0 3px 0 #7C3AED, 0 8px 14px rgba(15, 23, 42, 0.16) !important;
      }
      #${MODAL_ID} .mpg-pre-card.is-correct {
        background: linear-gradient(145deg, #FEFCE8 0%, #DCFCE7 48%, #4ADE80 100%) !important;
        border-color: #22C55E !important;
        box-shadow: 0 9px 0 #15803D, 0 0 0 6px rgba(250, 204, 21, 0.65), 0 18px 36px rgba(22, 163, 74, 0.45) !important;
        transform: scale(1.05);
      }
      #${MODAL_ID} .mpg-pre-card.is-wrong {
        animation: moliPreGentleShake 0.4s ease;
        border-color: #F59E0B !important;
      }
      @keyframes moliPreGentleShake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-10px) rotate(-2deg); }
        50% { transform: translateX(10px) rotate(2deg); }
        75% { transform: translateX(-6px); }
      }

      /* 3D Görsel Kutuları */
      #${MODAL_ID} .mpg-pre-art-box {
        display: flex;
        align-items: center;
        justify-content: center;
      }
      #${MODAL_ID} .mpg-pre-art-img {
        width: 128px;
        height: 128px;
        object-fit: contain;
        filter: drop-shadow(0 10px 14px rgba(15, 23, 42, 0.25));
      }
      #${MODAL_ID} .is-duel-mode .mpg-pre-art-img {
        width: 96px;
        height: 96px;
      }
      #${MODAL_ID} .mpg-pre-emoji-fallback {
        font-size: 5rem;
        line-height: 1;
        filter: drop-shadow(0 8px 10px rgba(0, 0, 0, 0.3));
      }
      #${MODAL_ID} .mpg-pre-art-box.is-hero .mpg-pre-art-img {
        width: 136px;
        height: 136px;
      }
      #${MODAL_ID} .mpg-pre-art-box.is-silhouette .mpg-pre-art-img,
      #${MODAL_ID} .mpg-pre-art-box.is-silhouette .mpg-pre-emoji-fallback {
        filter: brightness(0) drop-shadow(0 8px 12px rgba(15, 23, 42, 0.32));
      }
      #${MODAL_ID} .mpg-pre-art-box.is-count-item .mpg-pre-art-img {
        width: 72px;
        height: 72px;
      }
      #${MODAL_ID} .mpg-pre-art-box.is-medium .mpg-pre-art-img {
        width: 105px;
        height: 105px;
      }
      #${MODAL_ID} .mpg-pre-art-box.is-giant .mpg-pre-art-img {
        width: 160px;
        height: 160px;
      }
      #${MODAL_ID} .is-duel-mode .mpg-pre-art-box.is-giant .mpg-pre-art-img {
        width: 125px;
        height: 125px;
      }
      #${MODAL_ID} .mpg-pre-art-box.is-tiny .mpg-pre-art-img {
        width: 62px;
        height: 62px;
      }
      #${MODAL_ID} .mpg-pre-art-box.is-mini-group .mpg-pre-art-img {
        width: 56px;
        height: 56px;
      }

      /* Sayı Kartları & Renkli Noktalar */
      #${MODAL_ID} .mpg-pre-big-num {
        font-size: clamp(2.8rem, 4.8vw, 4.4rem);
        font-weight: 800;
        color: #1E1B4B;
        line-height: 1;
      }
      #${MODAL_ID} .mpg-pre-dots-wrap {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 6px;
        max-width: 155px;
      }
      #${MODAL_ID} .mpg-pre-dot {
        width: 16px;
        height: 16px;
        border-radius: 999px;
        box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.22);
      }

      /* Renk & Şekil Kartları */
      #${MODAL_ID} .mpg-pre-color-swatch {
        width: 82%;
        height: 20px;
        border-radius: 999px;
        box-shadow: inset 0 -4px 0 rgba(0, 0, 0, 0.18);
      }
      #${MODAL_ID} .mpg-pre-shape-svg {
        width: 132px;
        height: 132px;
        filter: drop-shadow(0 10px 14px rgba(15, 23, 42, 0.24));
      }
      #${MODAL_ID} .is-duel-mode .mpg-pre-shape-svg {
        width: 96px;
        height: 96px;
      }

      /* Zıt Kavramlar: Az-Çok & Uzun-Kısa */
      #${MODAL_ID} .mpg-pre-mini-grid {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 8px;
      }
      #${MODAL_ID} .mpg-pre-pencil-wrap {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px 6px;
      }
      #${MODAL_ID} .mpg-pre-pencil {
        position: relative;
        height: 38px;
        border-radius: 12px 5px 5px 12px;
        border: 4px solid;
        box-shadow: 0 6px 0 rgba(0, 0, 0, 0.2);
      }
      #${MODAL_ID} .mpg-pre-pencil.is-long {
        width: 86%;
      }
      #${MODAL_ID} .mpg-pre-pencil.is-short {
        width: 34%;
      }
      #${MODAL_ID} .mpg-pre-pencil-tip {
        position: absolute;
        right: -20px;
        top: -4px;
        width: 0;
        height: 0;
        border-top: 19px solid transparent;
        border-bottom: 19px solid transparent;
        border-left: 20px solid #FDE68A;
      }

      /* Düello Zafer Overlay */
      #${MODAL_ID} .mpg-pre-victory-overlay {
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
      #${MODAL_ID} .mpg-pre-victory-overlay.is-open {
        display: flex;
      }
      #${MODAL_ID} .mpg-pre-victory-card {
        width: 100%;
        max-width: 520px;
        background: #FFFFFF;
        border: 6px solid #22C55E;
        box-shadow: 0 12px 0 #15803D, 0 28px 65px rgba(0, 0, 0, 0.45);
        border-radius: 32px;
        padding: 32px 26px;
        text-align: center;
        animation: moliPreFadeIn 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      #${MODAL_ID} .mpg-pre-victory-card.is-p1 {
        border-color: #0EA5E9;
        box-shadow: 0 12px 0 #0369A1, 0 28px 65px rgba(0, 0, 0, 0.45);
      }
      #${MODAL_ID} .mpg-pre-victory-card.is-p2 {
        border-color: #F97316;
        box-shadow: 0 12px 0 #C2410C, 0 28px 65px rgba(0, 0, 0, 0.45);
      }
      #${MODAL_ID} .mpg-pre-victory-icon {
        font-size: 4.2rem;
        margin-bottom: 8px;
      }
      #${MODAL_ID} .mpg-pre-victory-title {
        margin: 0 0 10px;
        font-size: clamp(1.45rem, 2.8vw, 2.1rem);
        color: #0F172A;
      }
      #${MODAL_ID} .mpg-pre-victory-desc {
        margin: 0 0 22px;
        font-size: 1.15rem;
        font-weight: 700;
        color: #475569;
      }
      #${MODAL_ID} .mpg-pre-victory-actions {
        display: grid;
        grid-template-columns: 1.4fr 1fr;
        gap: 12px;
      }
      #${MODAL_ID} .mpg-pre-btn-replay {
        padding: 15px 18px;
        border-radius: 18px;
        border: 3px solid #FFFFFF;
        background: linear-gradient(180deg, #22C55E 0%, #16A34A 100%);
        box-shadow: 0 6px 0 #15803D;
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.15rem;
        font-weight: 700;
        cursor: pointer;
      }
      #${MODAL_ID} .mpg-pre-btn-exit {
        padding: 15px 18px;
        border-radius: 18px;
        border: 3px solid #CBD5E1;
        background: #F8FAFC;
        box-shadow: 0 6px 0 #94A3B8;
        color: #334155;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.08rem;
        font-weight: 700;
        cursor: pointer;
      }

      /* Mobil Uyumluluk */
      @media (max-width: 768px) {
        #${MODAL_ID} .mpg-pre-topbar {
          padding: 7px 10px;
        }
        #${MODAL_ID} .mpg-pre-mode-btn {
          padding: 6px 10px;
          font-size: 0.82rem;
        }
        #${MODAL_ID} .mpg-pre-tabs-bar {
          justify-content: flex-start;
          padding: 5px 10px;
        }
        #${MODAL_ID} .mpg-pre-tab {
          padding: 6px 11px;
          font-size: 0.82rem;
        }
        #${MODAL_ID} .mpg-pre-options-grid.is-cols-4 {
          grid-template-columns: repeat(2, 1fr);
        }
        #${MODAL_ID} .mpg-pre-duel-split {
          grid-template-columns: 1fr;
          gap: 12px;
        }
        #${MODAL_ID} .mpg-pre-card {
          min-height: 140px;
          padding: 10px;
          border-radius: 20px;
        }
        #${MODAL_ID} .mpg-pre-art-img {
          width: 86px;
          height: 86px;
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
    modal.setAttribute('aria-label', 'Ana Sınıfı Oyun Merkezi');

    const tabsHtml = ACTIVITIES.map((act) => `
      <button type="button"
              class="mpg-pre-tab ${act.id === state.activeTab ? 'is-active' : ''}"
              role="tab"
              data-tab="${act.id}"
              aria-selected="${act.id === state.activeTab ? 'true' : 'false'}">
        <span aria-hidden="true">${act.icon}</span>
        <span>${escapeHtml(act.label)}</span>
      </button>
    `).join('');

    modal.innerHTML = `
      <header class="mpg-pre-topbar">
        <div class="mpg-pre-brand">
          <div class="mpg-pre-brand-icon" aria-hidden="true">🧸</div>
          <h2 class="mpg-pre-brand-title">🧸 Ana Sınıfı Oyun Merkezi</h2>
        </div>

        <!-- 1) ÜST BAR MOD SEÇİCİ -->
        <div class="mpg-pre-mode-switch" role="group" aria-label="Oyun Modu Seçimi">
          <button type="button" class="mpg-pre-mode-btn is-solo is-active" data-mode="solo" aria-pressed="true">
            👤 Tek Kişilik
          </button>
          <button type="button" class="mpg-pre-mode-btn is-duel" data-mode="duel" aria-pressed="false">
            ⚔️ 2 Kişilik Düello
          </button>
        </div>

        <div class="mpg-pre-stars-bar" id="moliPreschoolStarsBar" aria-live="polite">
          <span class="mpg-pre-stars-icons">✨ Henüz yıldız yok</span>
          <span class="mpg-pre-stars-count">0 Yıldız</span>
        </div>

        <button type="button" class="mpg-pre-close-btn" id="moliPreschoolCloseBtn" aria-label="Ana Sınıfı Oyun Merkezini Kapat">✕ Kapat</button>
      </header>

      <nav class="mpg-pre-tabs-bar" role="tablist" aria-label="Ana Sınıfı Etkinlikleri">
        ${tabsHtml}
      </nav>

      <div class="mpg-pre-audio-header">
        <button type="button" class="mpg-pre-listen-btn" id="moliPreschoolListenBtn">
          <span aria-hidden="true">🔊</span>
          <span>Tekrar Dinle</span>
        </button>
        <div class="mpg-pre-prompt-text" id="moliPreschoolPromptText">🧩 Hazır mısın?</div>
      </div>

      <main class="mpg-pre-stage" id="moliPreschoolStage" aria-live="polite"></main>

      <div class="mpg-pre-victory-overlay" id="moliPreschoolVictoryOverlay" aria-live="polite"></div>
    `;

    document.body.appendChild(modal);

    document.getElementById('moliPreschoolCloseBtn').addEventListener('click', closePreschoolGame);
    document.getElementById('moliPreschoolListenBtn').addEventListener('click', () => {
      speakText(state.currentSpeakText);
    });

    modal.querySelectorAll('.mpg-pre-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchMode(btn.getAttribute('data-mode'));
      });
    });

    modal.querySelectorAll('.mpg-pre-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchActivityTab(btn.getAttribute('data-tab'));
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.isOpen) {
        closePreschoolGame();
      }
    });
  }

  function openPreschoolGame(initialTab) {
    buildModal();
    state.isOpen = true;
    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.classList.add('is-open');
    updateStarsBar();
    switchActivityTab(initialTab || state.activeTab || 'shadow');
  }

  function closePreschoolGame() {
    state.isOpen = false;
    stopVoice();
    clearDuelLockTimers();
    if (state.nextTimer) {
      clearTimeout(state.nextTimer);
      state.nextTimer = null;
    }
    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.classList.remove('is-open');
  }

  window.openMoliPreschoolGame = openPreschoolGame;
  window.closeMoliPreschoolGame = closePreschoolGame;

  function injectShowcaseCardAndBindButtons() {
    const arcadeGrid = document.querySelector('#arcadeHubSection .arcade-games-grid');
    if (arcadeGrid && !document.getElementById('arcadeCardPreschoolGame')) {
      const card = document.createElement('div');
      card.className = 'arcade-game-card theme-memory';
      card.id = 'arcadeCardPreschoolGame';
      card.setAttribute('data-open-moli-preschool', '1');
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.innerHTML = `
        <div class="arcade-card-hero-banner banner-memory" aria-hidden="true" style="background:linear-gradient(135deg,#F472B6 0%,#FBBF24 52%,#38BDF8 100%);">
          <div class="banner-scene scene-wheel">
            <div class="mini-wheel-wrap">
              <span class="mini-wheel-icon">🧸</span>
              <span class="mini-gift-icon">⚔️</span>
            </div>
            <span class="badge-blinking-new">🧸 4-6 YAŞ</span>
          </div>
        </div>
        <div class="arcade-card-top">
          <span class="arcade-card-tag">🧸 Ana Sınıfı &amp; ⚔️ Düello</span>
          <span class="arcade-card-chip chip-orange">🔊 Sesli &amp; 3D</span>
        </div>
        <h3 class="arcade-card-title">🧸 Ana Sınıfı Oyun Merkezi</h3>
        <p class="arcade-card-desc">Tek kişilik veya 2 Kişilik Düello! Gölge Eşleştirme, Farklı Olanı Bul, Say &amp; Bul, Renkler-Şekiller ve Zıt Kavramlar!</p>
        <div class="arcade-card-badges">
          <span>🧩 5 Eğlenceli Oyun</span>
          <span>⚔️ 2 Kişilik Split-Screen</span>
        </div>
        <button class="arcade-card-play-btn" type="button">Oyunlara Gir ›</button>
      `;
      arcadeGrid.insertBefore(card, arcadeGrid.firstChild);
    }

    document.querySelectorAll('[data-open-moli-preschool], #arcadeCardPreschoolGame').forEach((el) => {
      if (el.dataset.moliPreschoolBound) return;
      el.dataset.moliPreschoolBound = '1';
      el.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openPreschoolGame();
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          openPreschoolGame();
        }
      });
    });

    document.querySelectorAll('.stage-grade-card[data-grade="0"], #chipGrade0').forEach((el) => {
      if (el.dataset.moliPreschoolGradeBound) return;
      el.dataset.moliPreschoolGradeBound = '1';
      el.addEventListener(
        'click',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === 'function') {
            e.stopImmediatePropagation();
          }
          openPreschoolGame();
        },
        true
      );
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectShowcaseCardAndBindButtons);
  } else {
    injectShowcaseCardAndBindButtons();
  }
})();
