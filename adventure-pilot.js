/**
 * ==========================================================================
 * DERSE Bİ' MOLA 2.0 — KONSEPT C: MACERA VE KEŞİF DÜNYASI (PİLOT)
 * Pilot Kapsam: Yalnızca 3. Sınıf Matematik -> Ünite 2 (math_unit2_3)
 * Mevcut soru havuzuna, puanlamaya, zamanlayıcıya ve cevap doğrulamasına dokunmaz.
 * ==========================================================================
 */
(function () {
  'use strict';

  const PILOT_ID = 'math_unit2_3';
  const THEME_ID = 'math-space';

  function isPilotTarget(grade, gameType) {
    return parseInt(grade, 10) === 3 && gameType === PILOT_ID;
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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

    // 1) Üst Çubuk: Sol (Geri + Ahşap Marka) + Orta (Mor Konu Başlığı) + Sağ (Puan, Ses, Tam Ekran)
    const exitBtn = topLeft.querySelector('#btnMqsExit');
    const brandPlaque = document.createElement('div');
    brandPlaque.className = 'adv-brand-plaque';
    brandPlaque.setAttribute('data-adv-added', '1');
    brandPlaque.innerHTML = '<span>Derse <strong>Bi’ Mola</strong></span>';

    const topicPlaque = document.createElement('div');
    topicPlaque.className = 'adv-topic-plaque';
    topicPlaque.setAttribute('data-adv-added', '1');
    topicPlaque.innerHTML = '<span class="adv-topic-icon" aria-hidden="true">+−</span><span>Toplama ve Çıkarma</span>';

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
      const boardFs = document.getElementById('btnBoardFullscreen');
      if (boardFs) {
        boardFs.click();
      } else if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setTimeout(() => syncFullscreenButtonIcon(fsBtn), 80);
    });
    topRight.appendChild(fsBtn);

    topbar.appendChild(topRight);

    // 2) Alt-HUD: Yıldız İlerleme Hapı + Mevcut Zamanlayıcı + Bireysel/Düello Mod Geçişi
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
    if (timerSec) subhud.appendChild(timerSec);
    if (modeSelector) subhud.appendChild(modeSelector);
    topbar.parentNode.insertBefore(subhud, topbar.nextSibling);

    // 3) Bireysel Sahne: Turuncu Moli + Büyük Ahşap Çerçeveli Soru Panosu
    const stageGrid = document.createElement('div');
    stageGrid.className = 'adv-stage-grid';
    stageGrid.id = 'advStageGrid';
    stageGrid.setAttribute('data-adv-added', '1');

    const mascotCol = document.createElement('div');
    mascotCol.className = 'adv-mascot-col';
    mascotCol.innerHTML = `
      <div class="adv-speech-bubble" id="advMoliBubble">Harika gidiyorsun! Doğru cevabı seç!</div>
      <img src="assets/mascot/moly/wave/el_sallama_000.webp" class="adv-moli-figure" alt="Maskot Moli" width="260" height="260">
    `;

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

  function formatQuestionDisplay(stage) {
    const qTextEl = stage.querySelector('#mqsQuestionText');
    if (!qTextEl) return;
    const rawText = (qTextEl.textContent || '').trim();
    if (!rawText) return;

    // 1) "Zihinden toplama: 450 + 300 işleminin sonucu nedir?" veya "348 + 275 işleminin sonucu kaçtır?"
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

    // 2) Sözel matematik soruları da aynı buz-mavisi kesikli kutuda büyük ve yüksek kontrastlı gösterilir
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
      btn.classList.toggle('is-long-opt', text.length > 7);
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
    if (!viewDuel || !stage) return;

    if (!ctx || !isPilotTarget(ctx.grade, ctx.gameType)) {
      cleanup();
      return;
    }

    viewDuel.setAttribute('data-adventure-pilot', PILOT_ID);
    viewDuel.setAttribute('data-adventure-theme', THEME_ID);
    stage.setAttribute('data-adventure-pilot', PILOT_ID);
    stage.setAttribute('data-adventure-theme', THEME_ID);

    mountPilotLayout(stage);
    renderProgressStars(stage, ctx.questionNumber, ctx.totalQuestions);
    formatQuestionDisplay(stage);
    syncOptionSizing(stage);
    setMoliBubble(stage, 'Harika gidiyorsun! Doğru cevabı seç!', 'normal');
    syncSoundButtonIcon(stage.querySelector('#advBtnSoundToggle'));
    syncFullscreenButtonIcon(stage.querySelector('#advBtnFullscreen'));
    viewDuel.scrollTop = 0;
  }

  function onAnswer(isCorrect, clickedBtn) {
    const stage = document.getElementById('moliQuizShowStage');
    if (!stage || stage.getAttribute('data-adventure-pilot') !== PILOT_ID) return;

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
    if (viewDuel) {
      viewDuel.removeAttribute('data-adventure-pilot');
      viewDuel.removeAttribute('data-adventure-theme');
    }
    if (stage) {
      stage.removeAttribute('data-adventure-pilot');
      stage.removeAttribute('data-adventure-theme');
      unmountPilotLayout(stage);
    }
  }

  window.AdventurePilot = {
    sync,
    onAnswer,
    cleanup
  };
})();
