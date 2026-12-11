/**
 * ==========================================================================
 * DERSE Bİ' MOLA 2.0 — KONSEPT C: MACERA VE KEŞİF DÜNYASI (TÜM OYUNLAR)
 * 6 Ders Teması:
 * - Türkçe: Masal ve Kitap Ormanı (theme-turkish-forest.webp)
 * - Matematik: Uzay ve Keşif (theme-math-space.webp)
 * - Hayat Bilgisi / Sosyal: Doğa ve Yaşam (theme-lifescience-nature.webp)
 * - Fen Bilimleri: Bilim Laboratuvarı (theme-science-lab.webp)
 * - İngilizce: İngiltere Macerası (theme-english-london.webp)
 * - Anasınıfı: Renkli Oyuncak Dünyası (theme-kinder-toys.webp)
 * Mevcut soru havuzlarına, algoritmalara, puanlamaya ve doğrulamaya dokunmaz.
 * ==========================================================================
 */
(function () {
  'use strict';

  const THEMES = {
    'math-space': {
      id: 'math-space',
      icon: '+−',
      label: 'Matematik',
      hasBakedMoli: false
    },
    'turkish-forest': {
      id: 'turkish-forest',
      icon: '📖',
      label: 'Türkçe',
      hasBakedMoli: true
    },
    'lifescience-nature': {
      id: 'lifescience-nature',
      icon: '🌿',
      label: 'Hayat Bilgisi',
      hasBakedMoli: false
    },
    'science-lab': {
      id: 'science-lab',
      icon: '🔬',
      label: 'Fen Bilimleri',
      hasBakedMoli: true
    },
    'english-london': {
      id: 'english-london',
      icon: '🇬🇧',
      label: 'İngilizce',
      hasBakedMoli: true
    },
    'kinder-toys': {
      id: 'kinder-toys',
      icon: '🧸',
      label: 'Anasınıfı',
      hasBakedMoli: true
    }
  };

  function resolveTheme(grade, subject, gameType) {
    const g = parseInt(grade, 10);
    const s = String(subject || '').toLowerCase();
    const t = String(gameType || '').toLowerCase();

    if (s === 'english' || t.startsWith('english')) {
      return THEMES['english-london'];
    }
    if (
      g === 0 ||
      t.startsWith('kinder') ||
      t === 'color_balloon' ||
      t === 'count_tap' ||
      t === 'shadow_match' ||
      t === 'memory'
    ) {
      return THEMES['kinder-toys'];
    }
    if (s === 'math' || t.startsWith('math')) {
      return THEMES['math-space'];
    }
    if (
      s === 'turkish' ||
      s === 'firstreading' ||
      t.startsWith('turkish') ||
      t.startsWith('maarif') ||
      t.startsWith('reading') ||
      t.startsWith('hece')
    ) {
      return THEMES['turkish-forest'];
    }
    if (s === 'science' || t.startsWith('science')) {
      return THEMES['science-lab'];
    }
    if (
      s === 'lifescience' ||
      s === 'social' ||
      t.startsWith('lifescience') ||
      t.startsWith('social')
    ) {
      return THEMES['lifescience-nature'];
    }
    return THEMES['math-space'];
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toggleFullscreenSafe() {
    const boardFs = document.getElementById('btnBoardFullscreen');
    if (boardFs) {
      boardFs.click();
    } else if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function syncSoundButtonIcon(btn) {
    if (!btn) return;
    const muted = Boolean(window.isMuted);
    btn.classList.toggle('is-muted', muted);
    btn.classList.toggle('is-teal', !muted);
    btn.setAttribute('aria-pressed', String(muted));
    btn.title = muted ? 'Sesi Aç' : 'Sesi Kapat';
    btn.innerHTML = muted
      ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>'
      : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
  }

  function syncFullscreenButtonIcon(btn) {
    if (!btn) return;
    const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    btn.setAttribute('aria-pressed', String(active));
    btn.title = active ? 'Tam Ekrandan Çık' : 'Tam Ekrana Geç';
    btn.innerHTML = active
      ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h5V3m8 0v5h5M8 21v-5H3m18 0h-5v5"/></svg>'
      : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/></svg>';
  }

  function mountPilotLayout(stage) {
    if (!stage || stage.dataset.advMounted === '1') return;

    const topbar = stage.querySelector('.mqs-topbar');
    const topLeft = stage.querySelector('.mqs-topbar-left');
    const modeSelector = stage.querySelector('.mqs-mode-selector');
    const duelScoresWrap = stage.querySelector('#mqsDuelScoresWrap');
    const timerSec = stage.querySelector('#mqsTimerSection');
    const scoreBadge = stage.querySelector('#mqsScoreBadge');
    const shareBtn = stage.querySelector('#btnMqsShareWA');
    const viewSolo = stage.querySelector('#mqsViewSolo');
    const jokersBar = viewSolo ? viewSolo.querySelector('.mqs-jokers-bar') : null;
    const askBanner = viewSolo ? viewSolo.querySelector('#mqsAskClassBanner') : null;
    const hintCard = viewSolo ? viewSolo.querySelector('#mqsMoliHintCard') : null;
    const qCard = viewSolo ? viewSolo.querySelector('#mqsQuestionCard') : null;
    const optGrid = viewSolo ? viewSolo.querySelector('#mqsOptionsGrid') : null;
    const solBox = viewSolo ? viewSolo.querySelector('#mqsSolutionBox') : null;
    const listenBtn = qCard ? qCard.querySelector('#btnMqsListen') : null;

    if (!topbar || !topLeft || !viewSolo) return;

    const exitBtn = topLeft.querySelector('#btnMqsExit');
    const brandPlaque = document.createElement('div');
    brandPlaque.className = 'adv-brand-plaque';
    brandPlaque.setAttribute('data-adv-added', '1');
    brandPlaque.innerHTML = '<span>Derse <strong>Bi’ Mola</strong></span>';

    const topicPlaque = document.createElement('div');
    topicPlaque.className = 'adv-topic-plaque';
    topicPlaque.id = 'advTopicPlaque';
    topicPlaque.setAttribute('data-adv-added', '1');
    topicPlaque.innerHTML = '<span class="adv-topic-icon" id="advTopicIcon" aria-hidden="true">⭐</span><span id="advTopicTitle">Macera Oyunu</span>';

    if (exitBtn && exitBtn.nextSibling) {
      topLeft.insertBefore(brandPlaque, exitBtn.nextSibling);
    } else {
      topLeft.appendChild(brandPlaque);
    }
    topbar.insertBefore(topicPlaque, topLeft.nextSibling);

    const topRight = document.createElement('div');
    topRight.className = 'adv-topbar-right';
    topRight.setAttribute('data-adv-added', '1');

    if (scoreBadge) topRight.appendChild(scoreBadge);

    const soundBtn = document.createElement('button');
    soundBtn.type = 'button';
    soundBtn.id = 'advBtnSoundToggle';
    soundBtn.className = 'adv-circle-ctrl is-teal';
    soundBtn.setAttribute('aria-label', 'Sesi Aç veya Kapat');
    syncSoundButtonIcon(soundBtn);
    soundBtn.addEventListener('click', () => {
      if (typeof window.toggleMute === 'function') {
        window.toggleMute();
      }
      syncSoundButtonIcon(soundBtn);
    });
    topRight.appendChild(soundBtn);

    const fsBtn = document.createElement('button');
    fsBtn.type = 'button';
    fsBtn.id = 'advBtnFullscreen';
    fsBtn.className = 'adv-circle-ctrl is-purple';
    fsBtn.setAttribute('aria-label', 'Tam Ekran');
    syncFullscreenButtonIcon(fsBtn);
    fsBtn.addEventListener('click', () => {
      toggleFullscreenSafe();
      setTimeout(() => syncFullscreenButtonIcon(fsBtn), 80);
    });
    topRight.appendChild(fsBtn);

    topbar.appendChild(topRight);

    const subhud = document.createElement('div');
    subhud.className = 'adv-subhud';
    subhud.id = 'advSubhud';
    subhud.setAttribute('data-adv-added', '1');

    const progressPill = document.createElement('div');
    progressPill.className = 'adv-progress-pill';
    progressPill.innerHTML = `
      <div class="adv-stars-row" id="advStarsRow" aria-hidden="true"></div>
      <span class="adv-progress-text" id="advProgressText">1 / 10</span>
    `;
    subhud.appendChild(progressPill);
    if (duelScoresWrap) subhud.appendChild(duelScoresWrap);
    if (timerSec) subhud.appendChild(timerSec);
    if (modeSelector) subhud.appendChild(modeSelector);
    topbar.parentNode.insertBefore(subhud, topbar.nextSibling);

    const stageGrid = document.createElement('div');
    stageGrid.className = 'adv-stage-grid';
    stageGrid.id = 'advStageGrid';
    stageGrid.setAttribute('data-adv-added', '1');

    const mascotCol = document.createElement('div');
    mascotCol.className = 'adv-mascot-col';
    mascotCol.innerHTML = `
      <div class="adv-speech-bubble" id="advMoliBubble" role="button" tabindex="0" title="Moli'yi Dinle">Harika gidiyorsun! Doğru cevabı seç!</div>
      <img src="assets/mascot/moly/wave/el_sallama_000.webp" class="adv-moli-figure" alt="Maskot Moli" width="260" height="260">
    `;
    const bubbleEl = mascotCol.querySelector('#advMoliBubble');
    if (bubbleEl) {
      const speakAdvBubble = () => {
        const msg = (bubbleEl.textContent || '').trim();
        if (msg && window.MoliAudioEngine && typeof window.MoliAudioEngine.speak === 'function') {
          window.MoliAudioEngine.speak(msg, { mode: 'tr', recordForRepeat: false });
        }
      };
      bubbleEl.addEventListener('click', speakAdvBubble);
      bubbleEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); speakAdvBubble(); }
      });
    }

    const board = document.createElement('div');
    board.className = 'adv-board';
    board.innerHTML = `
      <div class="adv-board-clip" aria-hidden="true"></div>
      <div class="adv-board-medal" aria-hidden="true">⭐</div>
    `;

    if (qCard) board.appendChild(qCard);
    if (optGrid) board.appendChild(optGrid);
    if (askBanner) board.appendChild(askBanner);
    if (hintCard) board.appendChild(hintCard);
    if (solBox) board.appendChild(solBox);

    const boardFooter = document.createElement('div');
    boardFooter.className = 'adv-board-footer';
    boardFooter.setAttribute('data-adv-added', '1');
    if (jokersBar) boardFooter.appendChild(jokersBar);
    if (listenBtn) boardFooter.appendChild(listenBtn);
    if (shareBtn) boardFooter.appendChild(shareBtn);
    board.appendChild(boardFooter);

    stageGrid.appendChild(mascotCol);
    stageGrid.appendChild(board);
    viewSolo.appendChild(stageGrid);

    stage.dataset.advMounted = '1';
  }

  function unmountPilotLayout(stage) {
    if (!stage || stage.dataset.advMounted !== '1') return;

    const topbar = stage.querySelector('.mqs-topbar');
    const topLeft = stage.querySelector('.mqs-topbar-left');
    const counterBadge = stage.querySelector('#mqsQuestionCounter');
    const modeSelector = stage.querySelector('.mqs-mode-selector');
    const duelScoresWrap = stage.querySelector('#mqsDuelScoresWrap');
    const timerSec = stage.querySelector('#mqsTimerSection');
    const scoreBadge = stage.querySelector('#mqsScoreBadge');
    const shareBtn = stage.querySelector('#btnMqsShareWA');
    const viewSolo = stage.querySelector('#mqsViewSolo');
    const jokersBar = stage.querySelector('.mqs-jokers-bar');
    const askBanner = stage.querySelector('#mqsAskClassBanner');
    const hintCard = stage.querySelector('#mqsMoliHintCard');
    const qCard = stage.querySelector('#mqsQuestionCard');
    const qTop = qCard ? qCard.querySelector('.mqs-question-top') : null;
    const listenBtn = stage.querySelector('#btnMqsListen');
    const optGrid = stage.querySelector('#mqsOptionsGrid');
    const solBox = stage.querySelector('#mqsSolutionBox');

    if (topLeft) {
      if (modeSelector) {
        if (counterBadge && counterBadge.nextSibling) {
          topLeft.insertBefore(modeSelector, counterBadge.nextSibling);
        } else {
          topLeft.appendChild(modeSelector);
        }
      }
      if (scoreBadge) topLeft.appendChild(scoreBadge);
      if (duelScoresWrap) topLeft.appendChild(duelScoresWrap);
    }

    if (topbar && timerSec) {
      if (shareBtn) timerSec.appendChild(shareBtn);
      topbar.appendChild(timerSec);
    }

    if (qTop && listenBtn) {
      qTop.appendChild(listenBtn);
    }

    if (viewSolo) {
      if (jokersBar) viewSolo.appendChild(jokersBar);
      if (askBanner) viewSolo.appendChild(askBanner);
      if (hintCard) viewSolo.appendChild(hintCard);
      if (qCard) viewSolo.appendChild(qCard);
      if (optGrid) viewSolo.appendChild(optGrid);
      if (solBox) viewSolo.appendChild(solBox);
    }

    stage.querySelectorAll('[data-adv-added="1"]').forEach((node) => node.remove());
    delete stage.dataset.advMounted;
  }

  function updateTopicPlaque(stage, ctx, theme) {
    const iconEl = stage.querySelector('#advTopicIcon');
    const titleEl = stage.querySelector('#advTopicTitle');
    if (iconEl) iconEl.textContent = theme.icon || '⭐';

    let rawTitle = (ctx && ctx.gameTitle) ? String(ctx.gameTitle).trim() : '';
    if (!rawTitle) {
      const catEl = stage.querySelector('#mqsCategoryTag');
      rawTitle = catEl ? (catEl.textContent || '').trim() : '';
    }
    rawTitle = rawTitle.replace(/^[\p{Extended_Pictographic}\s]+/gu, '').trim();
    if (rawTitle.length > 34) {
      rawTitle = rawTitle.slice(0, 32).trim() + '…';
    }
    if (titleEl) titleEl.textContent = rawTitle || theme.label;
  }

  function formatQuestionDisplay(stage) {
    const qTextEl = stage.querySelector('#mqsQuestionText');
    if (!qTextEl) return;
    const rawText = (qTextEl.textContent || '').trim();
    if (!rawText) return;

    const prefixedOp = rawText.match(/^([^:]{2,36}):\s*(.+?)\s+işleminin sonucu (?:kaçtır|nedir)\??/i);
    if (prefixedOp && prefixedOp[1] && prefixedOp[2]) {
      const lead = prefixedOp[1].trim() + ':';
      const expr = prefixedOp[2].trim();
      qTextEl.innerHTML = `
        <div class="adv-prompt-lead">${escapeHtml(lead)}</div>
        <div class="adv-equation-box is-equation">
          <span>${escapeHtml(expr)} =</span>
          <span class="adv-equation-qmark">?</span>
        </div>
      `;
      return;
    }

    const simpleOp = rawText.match(/^(.+?)\s+işleminin sonucu (?:kaçtır|nedir)\??/i);
    if (simpleOp && simpleOp[1]) {
      const expr = simpleOp[1].trim();
      qTextEl.innerHTML = `
        <div class="adv-prompt-lead">İşlemin sonucu kaçtır?</div>
        <div class="adv-equation-box is-equation">
          <span>${escapeHtml(expr)} =</span>
          <span class="adv-equation-qmark">?</span>
        </div>
      `;
      return;
    }

    const existingHtml = qTextEl.innerHTML;
    if (!qTextEl.querySelector('.adv-equation-box')) {
      qTextEl.innerHTML = `<div class="adv-equation-box is-text"><span>${existingHtml}</span></div>`;
    }
  }

  function syncOptionSizing(stage) {
    if (!stage) return;
    stage.querySelectorAll('#mqsOptionsGrid .mqs-option-btn').forEach((btn) => {
      const txtEl = btn.querySelector('.mqs-opt-text');
      const text = (txtEl ? txtEl.textContent : '').trim();
      btn.classList.toggle('is-medium-opt', text.length >= 5 && text.length <= 10);
      btn.classList.toggle('is-long-opt', text.length > 10);
    });
  }

  function renderProgressStars(stage, current, total) {
    const row = stage.querySelector('#advStarsRow');
    const txt = stage.querySelector('#advProgressText');
    const safeTotal = Math.max(1, parseInt(total, 10) || 10);
    const safeCurrent = Math.max(1, Math.min(safeTotal, parseInt(current, 10) || 1));

    if (txt) txt.textContent = `${safeCurrent} / ${safeTotal}`;
    if (row) {
      let html = '';
      for (let i = 1; i <= safeTotal; i++) {
        const cls = i < safeCurrent ? 'is-filled' : (i === safeCurrent ? 'is-current' : '');
        html += `<span class="adv-star-dot ${cls}">★</span>`;
      }
      row.innerHTML = html;
    }
  }

  function setMoliBubble(stage, text, tone) {
    const bubble = stage.querySelector('#advMoliBubble');
    if (!bubble) return;
    bubble.textContent = text;
    bubble.classList.remove('is-happy', 'is-encourage');
    if (tone === 'happy') bubble.classList.add('is-happy');
    if (tone === 'encourage') bubble.classList.add('is-encourage');
  }

  function sync(ctx) {
    const viewDuel = document.getElementById('viewDuel');
    const stage = document.getElementById('moliQuizShowStage');
    if (!viewDuel || !stage || !ctx) return;

    const theme = resolveTheme(ctx.grade, ctx.subject, ctx.gameType);

    viewDuel.setAttribute('data-adventure-theme', theme.id);
    viewDuel.setAttribute('data-adventure-mode', 'mqs');
    stage.setAttribute('data-adventure-theme', theme.id);
    if (theme.hasBakedMoli) {
      viewDuel.setAttribute('data-adventure-baked-moli', '1');
      stage.setAttribute('data-adventure-baked-moli', '1');
    } else {
      viewDuel.removeAttribute('data-adventure-baked-moli');
      stage.removeAttribute('data-adventure-baked-moli');
    }

    mountPilotLayout(stage);
    updateTopicPlaque(stage, ctx, theme);
    renderProgressStars(stage, ctx.questionNumber, ctx.totalQuestions);
    formatQuestionDisplay(stage);
    syncOptionSizing(stage);
    setMoliBubble(stage, 'Harika gidiyorsun! Doğru cevabı seç!', 'normal');
    syncSoundButtonIcon(stage.querySelector('#advBtnSoundToggle'));
    syncFullscreenButtonIcon(stage.querySelector('#advBtnFullscreen'));
    viewDuel.scrollTop = 0;
  }

  function syncDuelStage(ctx) {
    const viewDuel = document.getElementById('viewDuel');
    const stage = document.getElementById('moliQuizShowStage');
    if (!viewDuel || !ctx) return;

    if (stage) {
      unmountPilotLayout(stage);
      stage.removeAttribute('data-adventure-theme');
      stage.removeAttribute('data-adventure-baked-moli');
    }

    const theme = resolveTheme(ctx.grade, ctx.subject, ctx.gameType);
    viewDuel.setAttribute('data-adventure-theme', theme.id);
    viewDuel.setAttribute('data-adventure-mode', 'classic');
    if (theme.hasBakedMoli) {
      viewDuel.setAttribute('data-adventure-baked-moli', '1');
    } else {
      viewDuel.removeAttribute('data-adventure-baked-moli');
    }

    const hudActions = viewDuel.querySelector('.duel-hud .hud-actions');
    if (hudActions && !document.getElementById('btnHudFullscreenAdv')) {
      const fsBtn = document.createElement('button');
      fsBtn.type = 'button';
      fsBtn.id = 'btnHudFullscreenAdv';
      fsBtn.className = 'hud-btn hud-fullscreen-adv-btn';
      fsBtn.setAttribute('data-adv-added', '1');
      fsBtn.title = 'Tam Ekran';
      fsBtn.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/></svg><span>Tam Ekran</span>';
      fsBtn.addEventListener('click', toggleFullscreenSafe);
      hudActions.appendChild(fsBtn);
    }

    viewDuel.scrollTop = 0;
  }

  function onAnswer(isCorrect, clickedBtn) {
    const stage = document.getElementById('moliQuizShowStage');
    if (!stage || !stage.hasAttribute('data-adventure-theme')) return;

    if (isCorrect) {
      setMoliBubble(stage, 'Süpersin! Yıldız kazandın! ⭐', 'happy');
      if (clickedBtn) {
        const burst = document.createElement('span');
        burst.className = 'adv-star-burst';
        burst.textContent = '⭐ ✨ ⭐';
        burst.setAttribute('aria-hidden', 'true');
        clickedBtn.appendChild(burst);
        setTimeout(() => {
          if (burst.parentNode) burst.remove();
        }, 950);
      }
    } else {
      setMoliBubble(stage, 'Sorun değil! Çözüme bakalım, sen yaparsın!', 'encourage');
    }
  }

  function cleanup() {
    const viewDuel = document.getElementById('viewDuel');
    const stage = document.getElementById('moliQuizShowStage');
    if (stage) {
      stage.removeAttribute('data-adventure-theme');
      stage.removeAttribute('data-adventure-baked-moli');
      unmountPilotLayout(stage);
    }
    if (viewDuel) {
      viewDuel.removeAttribute('data-adventure-theme');
      viewDuel.removeAttribute('data-adventure-mode');
      viewDuel.removeAttribute('data-adventure-baked-moli');
      viewDuel.querySelectorAll('[data-adv-added="1"]').forEach((node) => node.remove());
    }
  }

  window.AdventurePilot = {
    sync,
    syncDuelStage,
    onAnswer,
    cleanup
  };
})();
