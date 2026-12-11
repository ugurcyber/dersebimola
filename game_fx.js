/**
 * ==========================================================================
 * DERSE Bİ' MOLA - PROFESYONEL OYUN DENEYİMİ VE EFEKT MOTORU (game_fx.js)
 * - Harici MP3 gerektirmeden Web Audio API ile tok, neşeli ve anında çalışan
 *   merkezi ses motoru: window.MoliFX
 *   * MoliFX.playClick()   -> Yumuşak tok tıklama sesi
 *   * MoliFX.playCorrect() -> Neşeli yükselen iki notalı başarı çanı + popup
 *   * MoliFX.playWrong()   -> Kısa, rahatsız etmeyen yumuşak hata uyarısı
 *   * MoliFX.playWin()     -> Zafer fanfarı ve alkış melodisi
 * - Görsel Efektler:
 *   * MoliFX.popup(text)   -> Ekranın ortasından yukarı süzülen "+10 ⭐ Harika!" / "🔥 Süper!"
 *   * MoliFX.confetti()    -> Tüm ekranı kaplayan akıcı Canvas konfeti patlaması
 * - Üst köşede ve oyun pencerelerinin üst barlarında çalışan "🔊/🔇" ses kontrolü
 * - Sadece 5 oyun penceresi (#moli-wheel-modal, #moli-mendil-modal,
 *   #moli-turbo-modal, #moli-path-modal, #moli-memory-modal) için 3D dokunmatik
 *   buton hissi, 0.25s yumuşak scale+fade açılış ve akıllı tahta kontrast cilası.
 * - app.js dosyasına ve mevcut oyun mekaniklerine kesinlikle dokunmaz.
 * ==========================================================================
 */
(function () {
  'use strict';

  const STYLE_ID = 'moli-game-fx-global-styles';
  const CONFETTI_CANVAS_ID = 'moli-fx-global-confetti-canvas';
  const POPUP_CONTAINER_ID = 'moli-fx-popup-layer';
  const STORAGE_KEY_MUTE = 'moli_fx_muted_v1';

  const GAME_MODAL_IDS = [
    'moli-wheel-modal',
    'moli-mendil-modal',
    'moli-turbo-modal',
    'moli-path-modal',
    'moli-memory-modal'
  ];

  const POSITIVE_POPUPS = [
    '+10 ⭐ Harika!',
    '🔥 Süper!',
    '🌟 Muhteşem!',
    '👏 Tam İsabet!',
    '⚡ Süper Hız!',
    '+10 🏆 Aferin!'
  ];

  const fxState = {
    muted: false,
    audioCtx: null,
    comboCount: 0,
    lastCorrectAt: 0,
    confettiRaf: null
  };

  function loadMutePreference() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MUTE);
      if (saved === '1') {
        fxState.muted = true;
      } else if (typeof window.isMuted === 'boolean') {
        fxState.muted = window.isMuted;
      }
    } catch (e) {}
  }

  function isFxMuted() {
    if (window.MoliAudioEngine && typeof window.MoliAudioEngine.isChannelAudible === 'function') {
      return !window.MoliAudioEngine.isChannelAudible('sfx');
    }
    return fxState.muted === true || window.isMuted === true;
  }

  function setFxMuted(nextMuted) {
    fxState.muted = !!nextMuted;
    try {
      localStorage.setItem(STORAGE_KEY_MUTE, fxState.muted ? '1' : '0');
    } catch (e) {}
    if (window.MoliAudioEngine && typeof window.MoliAudioEngine.setChannelMuted === 'function') {
      try {
        const currentCh = window.MoliAudioEngine.getChannelState('sfx');
        if (currentCh && currentCh.muted !== fxState.muted) {
          window.MoliAudioEngine.setChannelMuted('sfx', fxState.muted);
        }
      } catch (e) {}
    }
    syncAllMuteButtonsUI();
    if (!fxState.muted) {
      playClick();
    }
  }

  function syncFromEngine() {
    if (window.MoliAudioEngine && typeof window.MoliAudioEngine.getChannelState === 'function') {
      const ch = window.MoliAudioEngine.getChannelState('sfx');
      fxState.muted = Boolean(ch && ch.muted);
    }
    syncAllMuteButtonsUI();
  }

  function toggleFxMuted() {
    setFxMuted(!isFxMuted());
    return isFxMuted();
  }

  function getAudioContext() {
    if (isFxMuted()) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!fxState.audioCtx || fxState.audioCtx.state === 'closed') {
        fxState.audioCtx = new AudioCtx();
      }
      if (fxState.audioCtx.state === 'suspended') {
        fxState.audioCtx.resume();
      }
      return fxState.audioCtx;
    } catch (e) {
      return null;
    }
  }

  // 1) Yumuşak tok tıklama sesi
  function playClick() {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.038);

      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    } catch (e) {}
  }

  // 2) Neşeli yükselen iki notalı başarı çanı (+ görsel kombo popup)
  function playCorrect(customPopupText) {
    const nowMs = Date.now();
    if (nowMs - fxState.lastCorrectAt < 5000) {
      fxState.comboCount += 1;
    } else {
      fxState.comboCount = 1;
    }
    fxState.lastCorrectAt = nowMs;

    if (customPopupText !== false) {
      const defaultMsg = fxState.comboCount >= 3
        ? `🔥 ${fxState.comboCount}x Süper Kombo!`
        : POSITIVE_POPUPS[(fxState.comboCount - 1) % POSITIVE_POPUPS.length];
      popup(typeof customPopupText === 'string' && customPopupText ? customPopupText : defaultMsg);
    }

    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      // İki notalı parlak ve tok başarı çanı (C5 -> G5 + hafif oktav parıltısı)
      const notes = [
        { freq: 587.33, start: 0, dur: 0.16, peak: 0.15 },
        { freq: 880.0, start: 0.085, dur: 0.28, peak: 0.18 },
        { freq: 1174.66, start: 0.11, dur: 0.24, peak: 0.08 }
      ];
      notes.forEach((n) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        gain.gain.setValueAtTime(0.001, now + n.start);
        gain.gain.exponentialRampToValueAtTime(n.peak, now + n.start + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.02);
      });
    } catch (e) {}
  }

  // 3) Kısa, rahatsız etmeyen yumuşak hata uyarısı
  function playWrong() {
    fxState.comboCount = 0;
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = [
        { freq: 270, start: 0, dur: 0.11 },
        { freq: 210, start: 0.09, dur: 0.16 }
      ];
      notes.forEach((n) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        gain.gain.setValueAtTime(0.001, now + n.start);
        gain.gain.exponentialRampToValueAtTime(0.11, now + n.start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.02);
      });
    } catch (e) {}
  }

  // 4) Zafer fanfarı ve alkış melodisi
  function playWin() {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const melody = [
        { freq: 523.25, t: 0.0, d: 0.14 },
        { freq: 659.25, t: 0.09, d: 0.14 },
        { freq: 783.99, t: 0.18, d: 0.16 },
        { freq: 1046.5, t: 0.28, d: 0.42 }
      ];
      melody.forEach((m) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(m.freq, now + m.t);
        gain.gain.setValueAtTime(0.001, now + m.t);
        gain.gain.exponentialRampToValueAtTime(0.17, now + m.t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + m.t + m.d);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + m.t);
        osc.stop(now + m.t + m.d + 0.02);
      });

      // Hafif alkış dokusu
      for (let i = 0; i < 8; i++) {
        const start = now + 0.06 + i * 0.07;
        const bufLen = Math.floor(ctx.sampleRate * 0.05);
        const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let k = 0; k < bufLen; k++) {
          data[k] = (Math.random() * 2 - 1) * Math.exp(-k / (bufLen * 0.26));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1200 + Math.random() * 550, start);
        const clapGain = ctx.createGain();
        clapGain.gain.setValueAtTime(0.12, start);
        clapGain.gain.exponentialRampToValueAtTime(0.001, start + 0.05);
        noise.connect(filter);
        filter.connect(clapGain);
        clapGain.connect(ctx.destination);
        noise.start(start);
        noise.stop(start + 0.055);
      }
    } catch (e) {}
  }

  // =========================================================================
  // 2) GÖRSEL EFEKTLER: YUKARI SÜZÜLEN KOMBO YAZISI & CANVAS KONFETİ
  // =========================================================================
  function ensurePopupContainer() {
    let layer = document.getElementById(POPUP_CONTAINER_ID);
    if (!layer) {
      layer = document.createElement('div');
      layer.id = POPUP_CONTAINER_ID;
      layer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(layer);
    }
    return layer;
  }

  function popup(text, options) {
    const msg = String(text || '+10 ⭐ Harika!');
    const layer = ensurePopupContainer();

    const badge = document.createElement('div');
    badge.className = 'mfx-floating-popup';
    if (options && options.variant === 'fire') {
      badge.classList.add('is-fire');
    } else if (/🔥|Süper|Kombo/i.test(msg)) {
      badge.classList.add('is-fire');
    }
    badge.textContent = msg;

    const jitterX = (Math.random() - 0.5) * 80;
    badge.style.setProperty('--mfx-offset-x', `${Math.round(jitterX)}px`);

    layer.appendChild(badge);
    setTimeout(() => {
      if (badge.parentNode) badge.remove();
    }, 1150);
  }

  function confetti(options) {
    if (options && options.playWinSound !== false) {
      playWin();
    }

    let canvas = document.getElementById(CONFETTI_CANVAS_ID);
    if (canvas) {
      if (fxState.confettiRaf) cancelAnimationFrame(fxState.confettiRaf);
      canvas.remove();
    }

    canvas = document.createElement('canvas');
    canvas.id = CONFETTI_CANVAS_ID;
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:100009;';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      canvas.remove();
      return;
    }

    const colors = ['#F59E0B', '#10B981', '#0EA5E9', '#EC4899', '#8B5CF6', '#FACC15', '#EF4444'];
    const count = (options && options.particleCount) || 110;
    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.4;

    const particles = Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 5 + Math.random() * 12;
      return {
        x: cx + (Math.random() - 0.5) * (canvas.width * 0.35),
        y: cy + (Math.random() - 0.5) * 90,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4.5,
        w: 7 + Math.random() * 7,
        h: 5 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.26,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1
      };
    });

    let frame = 0;
    function step() {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.27;
        p.vx *= 0.986;
        p.rot += p.vRot;
        p.life -= 0.011;
        if (p.life <= 0) continue;
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive && frame < 120) {
        fxState.confettiRaf = requestAnimationFrame(step);
      } else {
        canvas.remove();
        fxState.confettiRaf = null;
      }
    }
    fxState.confettiRaf = requestAnimationFrame(step);
  }

  // =========================================================================
  // 3) OYUN PENCERELERİNİN ÜST BARINA "🔊/🔇" SES BUTONU ENJEKSİYONU
  // =========================================================================
  function syncAllMuteButtonsUI() {
    const muted = isFxMuted();
    document.querySelectorAll('.mfx-mute-toggle-btn').forEach((btn) => {
      btn.classList.toggle('is-muted', muted);
      btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      btn.title = muted ? 'Oyun Efekt Seslerini Aç (🔊)' : 'Oyun Efekt Seslerini Kapat (🔇)';
      btn.innerHTML = `<span aria-hidden="true">${muted ? '🔇' : '🔊'}</span><span class="mfx-mute-txt">${muted ? 'Sessiz' : 'Ses Açık'}</span>`;
    });
  }

  function injectMuteButtonsIntoGameModals() {
    const topbarSelectors = [
      '#moli-wheel-modal .mwg-topbar',
      '#moli-mendil-modal .mmg-topbar',
      '#moli-turbo-modal .mtr-topbar',
      '#moli-path-modal .mpg-topbar',
      '#moli-memory-modal .mmg-topbar'
    ];

    topbarSelectors.forEach((sel) => {
      const topbar = document.querySelector(sel);
      if (!topbar || topbar.querySelector('.mfx-mute-toggle-btn')) return;

      const closeBtn = topbar.querySelector('button[id$="CloseBtn"]');
      const muteBtn = document.createElement('button');
      muteBtn.type = 'button';
      muteBtn.className = 'mfx-mute-toggle-btn';
      muteBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFxMuted();
      });

      if (closeBtn) {
        let rightWrap = topbar.querySelector('.mfx-topbar-actions-wrap');
        if (!rightWrap) {
          rightWrap = document.createElement('div');
          rightWrap.className = 'mfx-topbar-actions-wrap';
          closeBtn.parentNode.insertBefore(rightWrap, closeBtn);
          rightWrap.appendChild(muteBtn);
          rightWrap.appendChild(closeBtn);
        }
      } else {
        topbar.appendChild(muteBtn);
      }
    });

    syncAllMuteButtonsUI();
  }

  // =========================================================================
  // 4) PROFESYONEL ARAYÜZ CİLASI (SADECE 5 OYUN PENCERESİ İÇİN GLOBAL CSS)
  // =========================================================================
  function injectGlobalGamePolishStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      /* Yukarı Süzülen "+10 ⭐ Harika!" / "🔥 Süper!" Kombo Katmanı */
      #${POPUP_CONTAINER_ID} {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 100010;
        overflow: hidden;
      }
      .mfx-floating-popup {
        position: absolute;
        left: calc(50% + var(--mfx-offset-x, 0px));
        top: 46%;
        transform: translate(-50%, -50%) scale(0.7);
        padding: 12px 24px;
        border-radius: 999px;
        background: linear-gradient(135deg, #10B981 0%, #059669 100%);
        border: 3px solid #FEF08A;
        box-shadow: 0 6px 0 #065F46, 0 18px 38px rgba(15, 23, 42, 0.45);
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: clamp(1.35rem, 2.6vw, 2rem);
        font-weight: 700;
        white-space: nowrap;
        text-shadow: 0 2px 4px rgba(0, 0, 0, 0.28);
        animation: mfxPopupFloatUp 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      .mfx-floating-popup.is-fire {
        background: linear-gradient(135deg, #F59E0B 0%, #EA580C 100%);
        border-color: #FEF08A;
        box-shadow: 0 6px 0 #9A3412, 0 18px 38px rgba(234, 88, 12, 0.5);
      }
      @keyframes mfxPopupFloatUp {
        0% {
          opacity: 0;
          transform: translate(-50%, 10px) scale(0.55);
        }
        20% {
          opacity: 1;
          transform: translate(-50%, -18px) scale(1.08);
        }
        35% {
          transform: translate(-50%, -28px) scale(1);
        }
        100% {
          opacity: 0;
          transform: translate(-50%, -95px) scale(0.92);
        }
      }

      /* Üst Bar Ses Aç/Kapat (🔊/🔇) Butonu */
      .mfx-topbar-actions-wrap {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .mfx-mute-toggle-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 14px;
        border-radius: 12px;
        border: 2px solid #7DD3FC;
        background: #E0F2FE;
        color: #0369A1;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.9rem;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 4px 0 rgba(2, 132, 199, 0.28);
        touch-action: manipulation;
        transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.15s ease;
      }
      .mfx-mute-toggle-btn.is-muted {
        background: #F1F5F9;
        border-color: #CBD5E1;
        color: #64748B;
        box-shadow: 0 4px 0 rgba(100, 116, 139, 0.25);
      }
      .mfx-mute-toggle-btn:active {
        transform: translateY(3px);
        box-shadow: 0 1px 0 rgba(0, 0, 0, 0.2);
      }

      /* 1) YUMUŞAK AÇILIŞ: 5 Oyun Penceresi İçin 0.25s Scale + Fade Animasyonu */
      @keyframes mfxModalSmoothInCentered {
        0% {
          opacity: 0;
          transform: translate(-50%, -50%) scale(0.94);
        }
        100% {
          opacity: 1;
          transform: translate(-50%, -50%) scale(1);
        }
      }
      @keyframes mfxModalSmoothInFullscreen {
        0% {
          opacity: 0;
          transform: scale(0.96);
        }
        100% {
          opacity: 1;
          transform: scale(1);
        }
      }

      #moli-wheel-modal.is-open,
      #moli-mendil-modal.is-open,
      #moli-turbo-modal.is-open,
      #moli-path-modal.is-open {
        animation: mfxModalSmoothInCentered 0.25s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #moli-memory-modal.is-open {
        animation: mfxModalSmoothInFullscreen 0.25s cubic-bezier(0.22, 1, 0.36, 1);
      }

      /* 2) 3D DOKUNMATİK BUTON HİSSİ VE NET AKILLI TAHTA KONTRASTI */
      #moli-wheel-modal .mwg-spin-btn,
      #moli-wheel-modal .mwg-action-btn,
      #moli-wheel-modal .mwg-topic-tab,
      #moli-wheel-modal .mwg-single-letter-btn,
      #moli-wheel-modal .mwg-close-btn,
      #moli-mendil-modal .mmg-answer-card,
      #moli-mendil-modal .mmg-btn-listen,
      #moli-mendil-modal .mmg-topic-tab,
      #moli-mendil-modal .mmg-single-letter-btn,
      #moli-mendil-modal .mmg-close-btn,
      #moli-turbo-modal .mtr-listen-btn,
      #moli-turbo-modal .mtr-lane-btn,
      #moli-turbo-modal .mtr-turbo-btn,
      #moli-turbo-modal .mtr-topic-tab,
      #moli-turbo-modal .mtr-single-letter-btn,
      #moli-turbo-modal .mtr-close-btn,
      #moli-path-modal .mpg-answer-card,
      #moli-path-modal .mpg-btn-listen,
      #moli-path-modal .mpg-topic-tab,
      #moli-path-modal .mpg-single-letter-btn,
      #moli-path-modal .mpg-close-btn,
      #moli-memory-modal .mmg-topic-tab,
      #moli-memory-modal .mmg-ctrl-pill,
      #moli-memory-modal .mmg-close-btn {
        box-shadow: 0 5px 0 rgba(0, 0, 0, 0.2), 0 8px 18px rgba(15, 23, 42, 0.16);
        transition: transform 0.12s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.12s ease, filter 0.12s ease;
      }

      #moli-wheel-modal .mwg-spin-btn:active:not(:disabled),
      #moli-wheel-modal .mwg-action-btn:active:not(:disabled),
      #moli-wheel-modal .mwg-topic-tab:active:not(:disabled),
      #moli-wheel-modal .mwg-single-letter-btn:active:not(:disabled),
      #moli-wheel-modal .mwg-close-btn:active:not(:disabled),
      #moli-mendil-modal .mmg-answer-card:active:not(:disabled),
      #moli-mendil-modal .mmg-btn-listen:active:not(:disabled),
      #moli-mendil-modal .mmg-topic-tab:active:not(:disabled),
      #moli-mendil-modal .mmg-single-letter-btn:active:not(:disabled),
      #moli-mendil-modal .mmg-close-btn:active:not(:disabled),
      #moli-turbo-modal .mtr-listen-btn:active:not(:disabled),
      #moli-turbo-modal .mtr-lane-btn:active:not(:disabled),
      #moli-turbo-modal .mtr-turbo-btn:active:not(:disabled),
      #moli-turbo-modal .mtr-topic-tab:active:not(:disabled),
      #moli-turbo-modal .mtr-single-letter-btn:active:not(:disabled),
      #moli-turbo-modal .mtr-close-btn:active:not(:disabled),
      #moli-path-modal .mpg-answer-card:active:not(:disabled),
      #moli-path-modal .mpg-btn-listen:active:not(:disabled),
      #moli-path-modal .mpg-topic-tab:active:not(:disabled),
      #moli-path-modal .mpg-single-letter-btn:active:not(:disabled),
      #moli-path-modal .mpg-close-btn:active:not(:disabled),
      #moli-memory-modal .mmg-topic-tab:active:not(:disabled),
      #moli-memory-modal .mmg-ctrl-pill:active:not(:disabled),
      #moli-memory-modal .mmg-close-btn:active:not(:disabled) {
        transform: translateY(3px) !important;
        box-shadow: 0 2px 0 rgba(0, 0, 0, 0.22), 0 4px 10px rgba(15, 23, 42, 0.14) !important;
      }

      /* 3) TEMİZ TİPOGRAFİ VE AKILLI TAHTA PARLAMA ÖNLEYİCİ KONTRAST */
      #moli-wheel-modal,
      #moli-mendil-modal,
      #moli-turbo-modal,
      #moli-path-modal,
      #moli-memory-modal {
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        text-rendering: optimizeLegibility;
      }

      @media (max-width: 768px) {
        #moli-wheel-modal.is-open,
        #moli-mendil-modal.is-open,
        #moli-turbo-modal.is-open,
        #moli-path-modal.is-open,
        #moli-memory-modal.is-open {
          animation: mfxModalSmoothInFullscreen 0.22s ease-out;
        }
        .mfx-mute-toggle-btn {
          padding: 4px 9px;
          font-size: 0.78rem;
          border-radius: 9px;
        }
        .mfx-mute-toggle-btn .mfx-mute-txt {
          display: none;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function setupDelegatedClickSoundsAndObserver() {
    // 5 oyun penceresi içindeki sekme, harf ve kontrol butonlarına basıldığında tok tıklama sesi
    document.addEventListener(
      'pointerdown',
      (e) => {
        const target = e.target;
        if (!target || typeof target.closest !== 'function') return;
        const inGameModal = target.closest(
          '#moli-wheel-modal, #moli-mendil-modal, #moli-turbo-modal, #moli-path-modal, #moli-memory-modal'
        );
        if (!inGameModal) return;

        const clickable = target.closest(
          '.mwg-topic-tab, .mwg-letter-group-btn, .mwg-single-letter-btn, .mwg-spin-btn, .mwg-btn-listen,' +
          '.mmg-topic-tab, .mmg-letter-group-btn, .mmg-single-letter-btn, .mmg-btn-listen, .mmg-ctrl-pill,' +
          '.mtr-topic-tab, .mtr-letter-group-btn, .mtr-single-letter-btn, .mtr-listen-btn, .mtr-lane-btn,' +
          '.mpg-topic-tab, .mpg-letter-group-btn, .mpg-single-letter-btn, .mpg-btn-listen'
        );
        if (clickable && !clickable.disabled) {
          playClick();
        }
      },
      true
    );

    // Oyun pencereleri DOM'a eklendiğinde otomatik 🔊/🔇 ses butonunu yerleştir
    const observer = new MutationObserver(() => {
      for (let i = 0; i < GAME_MODAL_IDS.length; i++) {
        const el = document.getElementById(GAME_MODAL_IDS[i]);
        if (el && !el.dataset.mfxMuteInjected) {
          el.dataset.mfxMuteInjected = '1';
          injectMuteButtonsIntoGameModals();
        }
      }
    });

    if (document.body) {
      observer.observe(document.body, { childList: true });
    }
  }

  function initMoliFX() {
    loadMutePreference();
    injectGlobalGamePolishStyles();
    injectMuteButtonsIntoGameModals();
    setupDelegatedClickSoundsAndObserver();
  }

  window.MoliFX = {
    playClick,
    playCorrect,
    playWrong,
    playWin,
    popup,
    confetti,
    toggleMute: toggleFxMuted,
    setMuted: setFxMuted,
    isMuted: isFxMuted,
    syncFromEngine
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMoliFX);
  } else {
    initMoliFX();
  }
})();
