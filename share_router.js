/**
 * ==========================================================================
 * DERSE Bİ' MOLA - BAĞIMSIZ DOĞRUDAN SAYFA / OYUN PAYLAŞIMI (share_router.js)
 * (Deep Linking & Akıllı Paylaşım Motoru)
 * - Açılan bağımsız oyunlara ve sınıf/ders ekranlarına göre sayfayı yenilemeden
 *   history.replaceState ile URL'yi otomatik günceller (?oyun=... / ?sayfa=...).
 * - Oyun penceresi kapatılıp ana sayfaya dönüldüğünde URL'yi temizler (/).
 * - Her oyun penceresinin üst barına (✕ Kapat yanına) şık "🔗 Paylaş" butonu
 *   ekler; mobilde navigator.share, masaüstü/Pardus akıllı tahtada panoya
 *   kopyalama + "✅ Doğrudan oyun linki kopyalandı!" bildirimi gösterir.
 * - Sitedeki mevcut Paylaş butonlarının o anki tam adresi (window.location.href)
 *   paylaşmasını sağlar.
 * - Sayfa yüklendikten 300ms sonra ?oyun= veya ?sayfa= parametresini okuyup
 *   ilgili oyun veya sınıf ekranını otomatik açar.
 * - app.js ve mevcut oyun mekaniklerine KESİNLİKLE dokunmaz.
 * ==========================================================================
 */
(function () {
  'use strict';

  const STYLE_ID = 'moli-share-router-styles';
  const TOAST_ID = 'moli-share-router-toast';

  const GAME_ROUTES = [
    {
      param: 'cark',
      modalId: 'moli-wheel-modal',
      topbarSel: '#moli-wheel-modal .mwg-topbar',
      title: '🎡 Akıllı Çark: Çevir & Çöz — Derse Bi\' Mola',
      open: () => window.openMoliSmartWheel && window.openMoliSmartWheel()
    },
    {
      param: 'mendil',
      modalId: 'moli-mendil-modal',
      topbarSel: '#moli-mendil-modal .mmg-topbar',
      title: '🧣 Mendil Kapmaca: Canlı Yarış — Derse Bi\' Mola',
      open: () => window.openMoliMendilGame && window.openMoliMendilGame()
    },
    {
      param: 'turbo',
      modalId: 'moli-turbo-modal',
      topbarSel: '#moli-turbo-modal .mtr-topbar',
      title: '🏎️ Turbo Otoban Yarışı — Derse Bi\' Mola',
      open: () => window.openMoliTurboRacer && window.openMoliTurboRacer()
    },
    {
      param: 'zipla',
      modalId: 'moli-path-modal',
      topbarSel: '#moli-path-modal .mpg-topbar',
      title: '🐸 Neşeli Patika: Zıpla & Tamamla — Derse Bi\' Mola',
      open: () => window.openMoliPathGame && window.openMoliPathGame()
    },
    {
      param: 'hafiza',
      modalId: 'moli-memory-modal',
      topbarSel: '#moli-memory-modal .mmg-topbar',
      title: '🃏 Kart Eşleştirme: 3D Hafıza — Derse Bi\' Mola',
      open: () => window.openMoliMemoryGame && window.openMoliMemoryGame()
    },
    {
      param: 'anasinifi',
      modalId: 'moli-preschool-modal',
      topbarSel: '#moli-preschool-modal .mpg-pre-topbar',
      title: '🧸 Ana Sınıfı Oyun Merkezi (4-6 Yaş) — Derse Bi\' Mola',
      open: () => window.openMoliPreschoolGame && window.openMoliPreschoolGame()
    },
    {
      param: 'kura',
      modalId: 'moli-picker-modal',
      topbarSel: '#moli-picker-modal .msp-topbar',
      title: '🎲 Öğrenci Kura & Sınıf Ligi — Derse Bi\' Mola',
      open: () => window.openMoliStudentPicker && window.openMoliStudentPicker('picker')
    }
  ];

  const routerState = {
    currentPageParam: null, // '1-sinif', '2-sinif', '3-sinif', '4-sinif', 'bilsem', 'ingilizce', 'populer-oyunlar'
    activeGameParam: null,
    toastTimer: null
  };

  function safeReplaceUrl(searchStr) {
    try {
      const basePath = window.location.pathname || '/';
      const nextUrl = searchStr ? `${basePath}${searchStr}` : basePath;
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
    } catch (e) {}
  }

  function syncUrlFromState() {
    if (routerState.activeGameParam) {
      safeReplaceUrl(`?oyun=${encodeURIComponent(routerState.activeGameParam)}`);
    } else if (routerState.currentPageParam) {
      safeReplaceUrl(`?sayfa=${encodeURIComponent(routerState.currentPageParam)}`);
    } else {
      safeReplaceUrl('');
    }
  }

  function showShareToast(message) {
    let toast = document.getElementById(TOAST_ID);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = TOAST_ID;
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message || '✅ Doğrudan oyun linki kopyalandı!';
    toast.classList.add('is-visible');
    clearTimeout(routerState.toastTimer);
    routerState.toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 3000);
  }

  function getActiveShareTitle() {
    if (routerState.activeGameParam) {
      const route = GAME_ROUTES.find((r) => r.param === routerState.activeGameParam);
      if (route) return route.title;
    }
    if (routerState.currentPageParam) {
      const labels = {
        '1-sinif': '1. Sınıf Oyunları — Derse Bi\' Mola',
        '2-sinif': '2. Sınıf Oyunları — Derse Bi\' Mola',
        '3-sinif': '3. Sınıf Oyunları — Derse Bi\' Mola',
        '4-sinif': '4. Sınıf Oyunları — Derse Bi\' Mola',
        'bilsem': '🧠 BİLSEM Hazırlık Akademisi — Derse Bi\' Mola',
        'ingilizce': '🇬🇧 İngilizce Oyunları — Derse Bi\' Mola',
        'populer-oyunlar': '🔥 Popüler Oyunlar — Derse Bi\' Mola'
      };
      return labels[routerState.currentPageParam] || document.title;
    }
    return document.title || 'Derse Bi\' Mola | Akıllı Tahta Oyunları';
  }

  function isMobileDevice() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || window.innerWidth <= 768;
  }

  async function shareCurrentUrl(customTitle) {
    syncUrlFromState();
    const url = window.location.href;
    const title = customTitle || getActiveShareTitle();
    const text = `${title} — Doğrudan açmak için linke tıkla:`;

    // Mobilde öncelikle yerel Paylaşım Menüsünü (WhatsApp vb.) aç
    if (isMobileDevice() && navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    // Masaüstü ve Pardus akıllı tahtada panoya kopyala + bildirim göster
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch (e) {}

    if (!copied) {
      try {
        const tmp = document.createElement('textarea');
        tmp.value = url;
        tmp.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
        document.body.appendChild(tmp);
        tmp.focus();
        tmp.select();
        copied = document.execCommand('copy');
        tmp.remove();
      } catch (e) {}
    }

    window.MoliFX?.playClick();
    showShareToast(copied ? '✅ Doğrudan oyun linki kopyalandı!' : `🔗 Link: ${url}`);
  }

  // =========================================================================
  // 1) OYUN PENCERELERİNİN ÜST BARINA "🔗 Paylaş" BUTONU ENJEKSİYONU
  // =========================================================================
  function injectShareButtonsIntoGameModals() {
    GAME_ROUTES.forEach((route) => {
      const topbar = document.querySelector(route.topbarSel);
      if (!topbar || topbar.querySelector('.msr-game-share-btn')) return;

      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'msr-game-share-btn';
      shareBtn.title = 'Bu oyunun doğrudan linkini paylaş veya kopyala';
      shareBtn.innerHTML = `<span aria-hidden="true">🔗</span><span class="msr-share-txt">Paylaş</span>`;
      shareBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        routerState.activeGameParam = route.param;
        shareCurrentUrl(route.title);
      });

      const rightWrap = topbar.querySelector('.mfx-topbar-actions-wrap');
      const closeBtn = topbar.querySelector('button[id$="CloseBtn"]');
      if (rightWrap) {
        rightWrap.insertBefore(shareBtn, rightWrap.firstChild);
      } else if (closeBtn && closeBtn.parentNode) {
        closeBtn.parentNode.insertBefore(shareBtn, closeBtn);
      } else {
        topbar.appendChild(shareBtn);
      }
    });
  }

  function scanOpenGameModals() {
    let foundParam = null;
    for (let i = 0; i < GAME_ROUTES.length; i++) {
      const el = document.getElementById(GAME_ROUTES[i].modalId);
      if (el && el.classList.contains('is-open')) {
        foundParam = GAME_ROUTES[i].param;
        break;
      }
    }
    if (routerState.activeGameParam !== foundParam) {
      routerState.activeGameParam = foundParam;
      syncUrlFromState();
    }
    injectShareButtonsIntoGameModals();
  }

  function bindPageAndShareObservers() {
    // 1) Bağımsız oyun modalları açıldığında/kapandığında URL'yi otomatik güncelle
    const bodyObserver = new MutationObserver(() => {
      scanOpenGameModals();
    });
    if (document.body) {
      bodyObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class']
      });
    }

    // 2) Sınıf / BİLSEM / İngilizce / Popüler Oyunlar / Ana Sayfa geçişlerini izle
    document.addEventListener(
      'click',
      (e) => {
        const target = e.target;
        if (!target || typeof target.closest !== 'function') return;

        // Ana sayfaya dönüş butonları
        if (target.closest('#btnNavHome, #logoBtn, #btnDesktopHome, #heroCenterBrandLogo, #btnArcadeBackHome, .btn-back-to-home')) {
          routerState.currentPageParam = null;
          setTimeout(syncUrlFromState, 60);
          return;
        }

        // Sınıf kartları (1-4. Sınıf)
        const gradeEl = target.closest('[data-grade]');
        if (gradeEl) {
          const g = gradeEl.getAttribute('data-grade');
          if (g === '1' || g === '2' || g === '3' || g === '4') {
            routerState.currentPageParam = `${g}-sinif`;
            setTimeout(syncUrlFromState, 60);
          }
          return;
        }

        // BİLSEM, İngilizce, Popüler Oyunlar
        if (target.closest('#btnSidebarBilsem, #btnStageQuickBilsem, [data-route="/bilsem"]')) {
          routerState.currentPageParam = 'bilsem';
          setTimeout(syncUrlFromState, 60);
        } else if (target.closest('#btnSidebarEnglish, #btnStageQuickEnglish, [data-route="/ingilizce"]')) {
          routerState.currentPageParam = 'ingilizce';
          setTimeout(syncUrlFromState, 60);
        } else if (target.closest('#btnSidebarDuels, #btnStageQuickDuels, [data-route="/populer-oyunlar"]')) {
          routerState.currentPageParam = 'populer-oyunlar';
          setTimeout(syncUrlFromState, 60);
        }
      },
      true
    );

    // 3) Sitedeki mevcut Paylaş butonlarının her zaman o anki tam adresi (window.location.href) paylaşmasını sağla
    ['btnDesktopShare', 'btnSidebarShare', 'btnShareModalCopy'].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn || btn.dataset.msrBound) return;
      btn.dataset.msrBound = '1';
      btn.addEventListener(
        'click',
        (e) => {
          // Eğer bir oyun veya alt sayfa açıksa doğrudan tam adresi paylaş
          if (routerState.activeGameParam || routerState.currentPageParam || id === 'btnShareModalCopy') {
            e.preventDefault();
            e.stopPropagation();
            if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
            shareCurrentUrl();
          }
        },
        true
      );
    });

    const waBtn = document.getElementById('btnShareModalWhatsApp');
    if (waBtn && !waBtn.dataset.msrBound) {
      waBtn.dataset.msrBound = '1';
      waBtn.addEventListener(
        'click',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
          syncUrlFromState();
          const msg = `${getActiveShareTitle()}\n${window.location.href}`;
          window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
        },
        true
      );
    }
  }

  // =========================================================================
  // 3) LİNKE TIKLAYANI DOĞRUDAN O SAYFAYA / OYUNA GÖTÜR (load + 300ms)
  // =========================================================================
  function handleInitialDeepLink() {
    const params = new URLSearchParams(window.location.search);
    const oyun = (params.get('oyun') || '').trim().toLocaleLowerCase('tr-TR');
    const sayfa = (params.get('sayfa') || '').trim().toLocaleLowerCase('tr-TR');

    if (oyun) {
      const route = GAME_ROUTES.find((r) => r.param === oyun);
      if (route && typeof route.open === 'function') {
        routerState.activeGameParam = route.param;
        route.open();
        setTimeout(injectShareButtonsIntoGameModals, 120);
        return;
      }
    }

    if (sayfa) {
      routerState.currentPageParam = sayfa;
      if (sayfa === '1-sinif' && typeof window.selectGrade === 'function') {
        window.selectGrade(1);
      } else if (sayfa === '2-sinif' && typeof window.selectGrade === 'function') {
        window.selectGrade(2);
      } else if (sayfa === '3-sinif' && typeof window.selectGrade === 'function') {
        window.selectGrade(3);
      } else if (sayfa === '4-sinif' && typeof window.selectGrade === 'function') {
        window.selectGrade(4);
      } else if (sayfa === 'bilsem') {
        if (typeof window.navigateTo === 'function') window.navigateTo('bilsem');
        else if (typeof window.openBilsemHub === 'function') window.openBilsemHub();
      } else if (sayfa === 'ingilizce') {
        if (typeof window.navigateTo === 'function') window.navigateTo('ingilizce');
      } else if (sayfa === 'populer-oyunlar') {
        if (typeof window.navigateTo === 'function') window.navigateTo('populer-oyunlar');
      }
    }
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .msr-game-share-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 14px;
        border-radius: 12px;
        border: 2px solid #86EFAC;
        background: linear-gradient(180deg, #ECFDF5 0%, #DCFCE7 100%);
        color: #15803D;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.9rem;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 4px 0 rgba(21, 128, 61, 0.28);
        touch-action: manipulation;
        transition: transform 0.12s ease, box-shadow 0.12s ease;
      }
      .msr-game-share-btn:active {
        transform: translateY(3px);
        box-shadow: 0 1px 0 rgba(21, 128, 61, 0.28);
      }

      #${TOAST_ID} {
        position: fixed;
        left: 50%;
        bottom: 28px;
        transform: translate(-50%, 30px);
        z-index: 100020;
        padding: 12px 22px;
        border-radius: 999px;
        background: linear-gradient(135deg, #059669 0%, #10B981 100%);
        border: 3px solid #FEF08A;
        box-shadow: 0 12px 30px rgba(15, 23, 42, 0.45);
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1rem;
        font-weight: 700;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.22s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #${TOAST_ID}.is-visible {
        opacity: 1;
        transform: translate(-50%, 0);
      }

      @media (max-width: 768px) {
        .msr-game-share-btn {
          padding: 4px 9px;
          font-size: 0.78rem;
          border-radius: 9px;
        }
        .msr-game-share-btn .msr-share-txt {
          display: none;
        }
      }
    `;
    document.head.appendChild(style);
  }

  window.MoliShareRouter = {
    shareCurrentUrl,
    syncUrlFromState
  };

  function initRouter() {
    injectStyles();
    bindPageAndShareObservers();
    scanOpenGameModals();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRouter);
  } else {
    initRouter();
  }

  window.addEventListener('load', () => {
    setTimeout(handleInitialDeepLink, 300);
  });
})();
