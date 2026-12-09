/**
 * ==========================================================================
 * DERSE Bİ' MOLA — KONSEPT B PROFESYONEL ÖĞRETMEN PANELİ (teacher-panel.js)
 * - Mevcut veri kaynaklarını salt-okunur okur (veritabanı/algoritmalara dokunmaz)
 * - Sahte istatistik üretmez, çalışmayan buton barındırmaz
 * - Masaüstü, Akıllı Tahta, Tablet ve Telefon uyumludur
 * ==========================================================================
 */
(function () {
  'use strict';

  const VIEW_ID = 'teacherPanelView';
  const STORAGE_KEYS = {
    TEACHER: 'dersebimola_teacher',
    PICKER_LIST: 'moli_student_picker_list_v1',
    PICKER_SCORES: 'moli_student_picker_scores_v1',
    PICKER_DRAWN: 'moli_student_picker_drawn_v1',
    AQUARIUM: 'moli_aquarium_data_v1',
    CUSTOM_QUIZZES: 'custom_quizzes',
    SELECTED_GRADE: 'dbm_tp_selected_grade_v1'
  };

  const GRADE_LABELS = {
    0: 'Anasınıfı',
    1: '1. Sınıf',
    2: '2. Sınıf',
    3: '3. Sınıf',
    4: '4. Sınıf'
  };

  const FISH_THRESHOLDS = [
    { level: 1, minFeeds: 0 },
    { level: 2, minFeeds: 3 },
    { level: 3, minFeeds: 6 },
    { level: 4, minFeeds: 10 },
    { level: 5, minFeeds: 15 }
  ];

  const panelState = {
    isOpen: false,
    isCollapsed: false,
    isMobileDrawerOpen: false,
    activeNav: 'overview',
    selectedGrade: loadInitialGrade(),
    lastSignature: ''
  };

  function safeParseJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null || raw === '') return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function loadInitialGrade() {
    try {
      const saved = parseInt(localStorage.getItem(STORAGE_KEYS.SELECTED_GRADE), 10);
      if (!Number.isNaN(saved) && saved >= 0 && saved <= 4) return saved;
    } catch (e) {}
    return 2;
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeNameKey(name) {
    return String(name || '')
      .normalize('NFC')
      .trim()
      .replace(/\s+/g, ' ')
      .toLocaleLowerCase('tr-TR');
  }

  function getFishLevel(feeds) {
    const count = Math.max(0, parseInt(feeds, 10) || 0);
    for (let i = FISH_THRESHOLDS.length - 1; i >= 0; i--) {
      if (count >= FISH_THRESHOLDS[i].minFeeds) {
        return FISH_THRESHOLDS[i].level;
      }
    }
    return 1;
  }

  function readDashboardSnapshot() {
    const teacher = safeParseJSON(STORAGE_KEYS.TEACHER, { isLoggedIn: false, name: '', school: '', email: '' });
    const pickerList = safeParseJSON(STORAGE_KEYS.PICKER_LIST, null);
    const pickerScores = safeParseJSON(STORAGE_KEYS.PICKER_SCORES, {});
    const pickerDrawn = safeParseJSON(STORAGE_KEYS.PICKER_DRAWN, []);
    const aquariumData = safeParseJSON(STORAGE_KEYS.AQUARIUM, {});
    const customQuizzes = safeParseJSON(STORAGE_KEYS.CUSTOM_QUIZZES, []);

    const aquaStudents = Array.isArray(aquariumData && aquariumData.students)
      ? aquariumData.students
      : [];

    const aquaMap = new Map();
    aquaStudents.forEach((st) => {
      if (st && typeof st.name === 'string' && st.name.trim()) {
        aquaMap.set(normalizeNameKey(st.name), st);
      }
    });

    const drawnSet = new Set(
      (Array.isArray(pickerDrawn) ? pickerDrawn : []).map(normalizeNameKey)
    );

    const scoreMap = new Map();
    if (pickerScores && typeof pickerScores === 'object') {
      Object.keys(pickerScores).forEach((k) => {
        scoreMap.set(normalizeNameKey(k), Math.max(0, parseInt(pickerScores[k], 10) || 0));
      });
    }

    let names = [];
    if (Array.isArray(pickerList)) {
      names = pickerList
        .filter((n) => typeof n === 'string' && n.trim())
        .map((n) => n.trim().replace(/\s+/g, ' '));
    } else if (aquaStudents.length > 0) {
      names = aquaStudents
        .filter((st) => st && typeof st.name === 'string' && st.name.trim())
        .map((st) => st.name.trim().replace(/\s+/g, ' '));
    }

    const uniqueStudents = [];
    const seen = new Set();
    names.forEach((name) => {
      const key = normalizeNameKey(name);
      if (!key || seen.has(key)) return;
      seen.add(key);
      const aqua = aquaMap.get(key) || {};
      const feeds = Math.max(0, parseInt(aqua.feeds, 10) || 0);
      const score = scoreMap.get(key) || 0;
      const level = getFishLevel(feeds);
      const progressPct = Math.min(100, Math.round((feeds / 15) * 100));
      uniqueStudents.push({
        name,
        score,
        feeds,
        level,
        progressPct,
        photo: typeof aqua.photo === 'string' ? aqua.photo : '',
        present: aqua.present !== false,
        isDrawn: drawnSet.has(key)
      });
    });

    const totalStudents = uniqueStudents.length;
    const totalPoints = uniqueStudents.reduce((sum, st) => sum + st.score, 0);
    const totalFeeds = uniqueStudents.reduce((sum, st) => sum + st.feeds, 0);
    const avgProgress = totalStudents > 0
      ? Math.round(uniqueStudents.reduce((sum, st) => sum + st.progressPct, 0) / totalStudents)
      : 0;
    const maxFishLevel = uniqueStudents.reduce((maxLv, st) => Math.max(maxLv, st.level), totalStudents > 0 ? 1 : 0);
    const growingFishCount = uniqueStudents.filter((st) => st.level >= 2).length;
    const starterFishCount = uniqueStudents.filter((st) => st.level === 1).length;
    const drawnCount = uniqueStudents.filter((st) => st.isDrawn).length;

    const sortedStudents = uniqueStudents.slice().sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.feeds !== a.feeds) return b.feeds - a.feeds;
      return a.name.localeCompare(b.name, 'tr-TR');
    });

    const quizzes = Array.isArray(customQuizzes) ? customQuizzes : [];

    return {
      teacher: {
        isLoggedIn: Boolean(teacher && teacher.isLoggedIn),
        name: (teacher && teacher.name) ? String(teacher.name).trim() : 'Öğretmenim',
        school: (teacher && teacher.school) ? String(teacher.school).trim() : '',
        email: (teacher && teacher.email) ? String(teacher.email).trim() : ''
      },
      students: sortedStudents,
      totalStudents,
      totalPoints,
      totalFeeds,
      avgProgress,
      maxFishLevel,
      growingFishCount,
      starterFishCount,
      drawnCount,
      quizzes
    };
  }

  function getSubjectsForGrade(grade) {
    const config = window.GRADE_SUBJECTS_CONFIG;
    if (!config) return [];
    const list = config[grade] || config[1] || [];
    if (!Array.isArray(list)) return [];
    const seenNames = new Set();
    const unique = [];
    list.forEach((subj) => {
      if (!subj || !subj.name) return;
      const key = String(subj.name).trim().toLocaleLowerCase('tr-TR');
      if (seenNames.has(key)) return;
      seenNames.add(key);
      unique.push(subj);
    });
    return unique.slice(0, 6);
  }

  function formatNumber(n) {
    return new Intl.NumberFormat('tr-TR').format(Number(n) || 0);
  }

  function getInitials(name) {
    const parts = String(name || 'Ö').trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toLocaleUpperCase('tr-TR');
    }
    return (parts[0] || 'Ö').slice(0, 2).toLocaleUpperCase('tr-TR');
  }

  function buildShellIfNeeded() {
    let root = document.getElementById(VIEW_ID);
    if (root) return root;

    root = document.createElement('section');
    root.id = VIEW_ID;
    root.className = 'tp-root hide';
    root.setAttribute('aria-label', 'Öğretmen Paneli');
    root.hidden = true;

    root.innerHTML = `
      <header class="tp-topbar">
        <div class="tp-topbar-left">
          <button type="button" class="tp-sidebar-toggle" id="tpBtnSidebarToggle" aria-label="Menüyü Aç veya Daralt" aria-expanded="true" title="Menüyü Aç / Kapat">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
          <button type="button" class="tp-brand" id="tpBtnBrandHome" title="Ana Sayfaya Dön">
            <img src="assets/mascot/moli.webp" alt="Moli" width="38" height="38">
            <span>Derse Bi’ <strong>Mola</strong></span>
          </button>
        </div>

        <nav class="tp-topnav" aria-label="Öğretmen Paneli Üst Menü">
          <button type="button" class="tp-topnav-item is-active" id="tpTopHome">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
            <span>Ana Sayfa</span>
          </button>
          <button type="button" class="tp-topnav-item" id="tpTopGames">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="4"></rect><line x1="6" y1="12" x2="10" y2="12"></line><line x1="8" y1="10" x2="8" y2="14"></line><circle cx="16" cy="11" r="1"></circle><circle cx="18" cy="13" r="1"></circle></svg>
            <span>Oyunlar</span>
          </button>
          <button type="button" class="tp-topnav-item" id="tpTopDuel">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>
            <span>Düello</span>
          </button>
          <details class="tp-topnav-details" id="tpActivitiesMenu">
            <summary>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>
              <span>Etkinlikler</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
            </summary>
            <div class="tp-dropdown-menu">
              <button type="button" data-tp-action="workshop">🪄 Hikaye &amp; Bilmece Atölyesi</button>
              <button type="button" data-tp-action="bilsem">🧠 BİLSEM Akademisi</button>
              <button type="button" data-tp-action="english">🇬🇧 İngilizce Etkinlikleri</button>
            </div>
          </details>
          <button type="button" class="tp-topnav-item" id="tpTopSubjects">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect></svg>
            <span>Ders İçerikleri</span>
          </button>
        </nav>

        <div class="tp-topbar-right">
          <button type="button" class="tp-icon-btn" id="tpBtnFullscreen" aria-label="Tam Ekrana Geç" title="Tam Ekran">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/></svg>
          </button>
          <button type="button" class="tp-icon-btn" id="tpBtnTopSettings" aria-label="Ayarlar" title="Ayarlar">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
          </button>
          <details class="tp-topnav-details" id="tpProfileMenu">
            <summary class="tp-profile-btn" id="tpProfileSummary">
              <span class="tp-profile-avatar" id="tpProfileInitials">Ö</span>
              <span class="tp-profile-name" id="tpProfileName">Öğretmenim</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
            </summary>
            <div class="tp-dropdown-menu is-right">
              <button type="button" data-tp-action="account">👤 Hesap &amp; Oturum</button>
              <button type="button" data-tp-action="settings">⚙️ Sistem Ayarları</button>
              <button type="button" data-tp-action="home">🏠 Ana Sayfaya Dön</button>
              <button type="button" class="is-danger" data-tp-action="logout">🚪 Çıkış Yap</button>
            </div>
          </details>
        </div>
      </header>

      <div class="tp-shell">
        <div class="tp-sidebar-backdrop" id="tpSidebarBackdrop"></div>
        <aside class="tp-sidebar" id="tpSidebar" aria-label="Öğretmen Yönetim Menüsü">
          <div class="tp-sidebar-head">
            <div class="tp-sidebar-badge" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
            </div>
            <div class="tp-sidebar-title-wrap">
              <h2>Öğretmen Paneli</h2>
              <p>Sınıfını yönet, içeriklere ulaş, ilerlemeyi takip et.</p>
            </div>
            <button type="button" class="tp-sidebar-close-mobile" id="tpBtnSidebarCloseMobile" aria-label="Menüyü Kapat">✕</button>
          </div>

          <div class="tp-class-select-box">
            <label class="tp-class-select-label" for="tpClassSelect">Sınıf Seç</label>
            <select class="tp-class-select" id="tpClassSelect">
              <option value="0">Anasınıfı</option>
              <option value="1">1. Sınıf</option>
              <option value="2">2. Sınıf</option>
              <option value="3">3. Sınıf</option>
              <option value="4">4. Sınıf</option>
            </select>
          </div>

          <nav class="tp-menu" aria-label="Panel Bölümleri">
            <button type="button" class="tp-menu-btn is-active" data-tp-nav="overview" data-tp-action="overview" title="Genel Bakış">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
              <span class="tp-menu-label">Genel Bakış</span>
            </button>
            <button type="button" class="tp-menu-btn" data-tp-nav="students" data-tp-action="picker" title="Öğrencilerim ve Kura">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
              <span class="tp-menu-label">Öğrencilerim</span>
            </button>
            <button type="button" class="tp-menu-btn" data-tp-nav="aquarium" data-tp-action="aquarium" title="Sınıf Akvaryumu">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.46-3.44 6-7 6-3.56 0-7.56-2.54-8.5-6Z"></path><path d="M18 12v.5"></path><path d="M16 17.93a9.77 9.77 0 0 1-2-.93"></path><path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"></path></svg>
              <span class="tp-menu-label">Sınıf Akvaryumu</span>
            </button>
            <button type="button" class="tp-menu-btn" data-tp-nav="subjects" data-tp-action="subjects" title="Ders İçerikleri">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>
              <span class="tp-menu-label">Ders İçerikleri</span>
            </button>
            <button type="button" class="tp-menu-btn" data-tp-nav="quizzes" data-tp-action="customq" title="Özel Sınavlarım">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1"></rect></svg>
              <span class="tp-menu-label">Özel Sınavlarım</span>
            </button>
            <button type="button" class="tp-menu-btn" data-tp-nav="duel" data-tp-action="duel" title="Sınıf Düellosu">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>
              <span class="tp-menu-label">Sınıf Düellosu</span>
            </button>
            <button type="button" class="tp-menu-btn" data-tp-nav="league" data-tp-action="league" title="Sınıf Ligi">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
              <span class="tp-menu-label">Sınıf Ligi</span>
            </button>
            <button type="button" class="tp-menu-btn" data-tp-nav="tools" data-tp-action="tools-timer" title="Öğretmen Araçları">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path></svg>
              <span class="tp-menu-label">Öğretmen Araçları</span>
            </button>
            <button type="button" class="tp-menu-btn" data-tp-nav="workshop" data-tp-action="workshop" title="Hikaye ve Bilmece Atölyesi">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z"></path></svg>
              <span class="tp-menu-label">Hikaye &amp; Bilmece</span>
            </button>
            <div class="tp-menu-divider"></div>
            <button type="button" class="tp-menu-btn" data-tp-nav="settings" data-tp-action="settings" title="Ayarlar">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
              <span class="tp-menu-label">Ayarlar</span>
            </button>
          </nav>
        </aside>

        <main class="tp-main" id="tpMainContent">
          <div class="tp-hero">
            <div class="tp-hero-clouds" aria-hidden="true"></div>
            <div class="tp-hero-copy">
              <h1 id="tpHeroTitle">Hoş geldiniz, Öğretmenim! 👋</h1>
              <p id="tpHeroSubtitle">2. Sınıf sınıfınızın öğrenme araçları ve öğrenci takibi hazır.</p>
            </div>
            <div class="tp-hero-mascot">
              <img src="assets/mascot/moly/wave/el_sallama_000.webp" alt="Maskot Moli" width="84" height="84">
            </div>
          </div>

          <section class="tp-kpi-grid" aria-label="Sınıf Özeti">
            <div class="tp-kpi-card">
              <div class="tp-kpi-icon is-mint" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
              </div>
              <div class="tp-kpi-meta">
                <div class="tp-kpi-value" id="tpKpiStudents">0</div>
                <div class="tp-kpi-label">Kayıtlı Öğrenci</div>
              </div>
            </div>
            <div class="tp-kpi-card">
              <div class="tp-kpi-icon is-amber" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="8" r="6"></circle><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"></path></svg>
              </div>
              <div class="tp-kpi-meta">
                <div class="tp-kpi-value" id="tpKpiPoints">0</div>
                <div class="tp-kpi-label">Toplam Lig Puanı</div>
              </div>
            </div>
            <div class="tp-kpi-card">
              <div class="tp-kpi-icon is-indigo" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
              </div>
              <div class="tp-kpi-meta">
                <div class="tp-kpi-value" id="tpKpiFeeds">0</div>
                <div class="tp-kpi-label">Toplam Yem</div>
              </div>
            </div>
            <div class="tp-kpi-card">
              <div class="tp-kpi-icon is-rose" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
              </div>
              <div class="tp-kpi-meta">
                <div class="tp-kpi-value" id="tpKpiQuizzes">0</div>
                <div class="tp-kpi-label">Kayıtlı Sınav</div>
              </div>
            </div>
          </section>

          <div class="tp-cards-grid">
            <section class="tp-card" aria-labelledby="tpCardStudentsTitle">
              <div class="tp-card-head">
                <h2 class="tp-card-title" id="tpCardStudentsTitle">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg>
                  <span>Öğrenci Listesi</span>
                </h2>
                <button type="button" class="tp-card-link" data-tp-action="picker">Tümünü Gör →</button>
              </div>
              <div class="tp-student-table-head">
                <span>Öğrenci</span>
                <span>Puan</span>
                <span>Akvaryum</span>
              </div>
              <div class="tp-student-rows" id="tpStudentRows"></div>
            </section>

            <section class="tp-card" aria-labelledby="tpCardProgressTitle">
              <div class="tp-card-head">
                <h2 class="tp-card-title" id="tpCardProgressTitle">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
                  <span>Akvaryum &amp; Kura Durumu</span>
                </h2>
              </div>
              <div class="tp-donut-body">
                <div class="tp-donut-wrap">
                  <svg class="tp-donut-svg" viewBox="0 0 120 120" aria-hidden="true">
                    <circle cx="60" cy="60" r="46" fill="none" stroke="#E7EEF6" stroke-width="14"></circle>
                    <circle id="tpDonutGrowing" cx="60" cy="60" r="46" fill="none" stroke="#10B981" stroke-width="14" stroke-linecap="round" stroke-dasharray="0 289.03"></circle>
                    <circle id="tpDonutStarter" cx="60" cy="60" r="46" fill="none" stroke="#38BDF8" stroke-width="14" stroke-dasharray="0 289.03"></circle>
                  </svg>
                  <div class="tp-donut-center">
                    <span class="tp-donut-pct" id="tpDonutPct">%0</span>
                    <span class="tp-donut-sub">Gelişim<br>Oranı</span>
                  </div>
                </div>
                <div class="tp-donut-legend">
                  <div class="tp-legend-row">
                    <span class="tp-legend-left"><span class="tp-legend-dot is-teal"></span>Gelişen (S2+)</span>
                    <strong id="tpLegendGrowing">0</strong>
                  </div>
                  <div class="tp-legend-row">
                    <span class="tp-legend-left"><span class="tp-legend-dot is-sky"></span>Başlangıç (S1)</span>
                    <strong id="tpLegendStarter">0</strong>
                  </div>
                  <div class="tp-legend-row">
                    <span class="tp-legend-left"><span class="tp-legend-dot is-violet"></span>Kura Seçilen</span>
                    <strong id="tpLegendDrawn">0</strong>
                  </div>
                </div>
              </div>
            </section>

            <section class="tp-card" aria-labelledby="tpCardAquaTitle">
              <div class="tp-card-head">
                <h2 class="tp-card-title" id="tpCardAquaTitle">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.46-3.44 6-7 6-3.56 0-7.56-2.54-8.5-6Z"></path></svg>
                  <span>Sınıf Akvaryumu</span>
                </h2>
                <button type="button" class="tp-card-link" data-tp-action="aquarium">Akvaryuma Git →</button>
              </div>
              <div class="tp-aqua-preview" role="button" tabindex="0" data-tp-action="aquarium" title="Sınıf Akvaryumunu Aç">
                <svg class="tp-aqua-svg" viewBox="0 0 320 118" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                  <defs>
                    <linearGradient id="tpWaterBg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#6DD5FA"></stop>
                      <stop offset="65%" stop-color="#22A7E0"></stop>
                      <stop offset="100%" stop-color="#0D80BC"></stop>
                    </linearGradient>
                    <linearGradient id="tpSandBg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#FDE68A"></stop>
                      <stop offset="100%" stop-color="#F59E0B"></stop>
                    </linearGradient>
                  </defs>
                  <rect width="320" height="118" fill="url(#tpWaterBg)"></rect>
                  <ellipse cx="90" cy="18" rx="46" ry="12" fill="rgba(255,255,255,0.2)"></ellipse>
                  <ellipse cx="220" cy="24" rx="54" ry="10" fill="rgba(255,255,255,0.16)"></ellipse>
                  <path d="M0 96 Q80 86 160 94 T320 92 L320 118 L0 118 Z" fill="url(#tpSandBg)"></path>
                  <path d="M22 104 Q16 80 28 60 Q32 82 30 104 Z" fill="#10B981"></path>
                  <path d="M36 106 Q42 84 35 66 Q48 84 44 106 Z" fill="#34D399"></path>
                  <path d="M276 104 Q270 78 282 58 Q288 80 284 104 Z" fill="#EC4899" opacity="0.85"></path>
                  <path d="M292 105 Q298 86 290 70 Q304 86 300 105 Z" fill="#10B981"></path>
                  <circle cx="110" cy="30" r="3" fill="rgba(255,255,255,0.65)"></circle>
                  <circle cx="118" cy="20" r="2" fill="rgba(255,255,255,0.55)"></circle>
                  <circle cx="195" cy="26" r="3.2" fill="rgba(255,255,255,0.6)"></circle>
                  <g transform="translate(58,42)">
                    <ellipse cx="24" cy="14" rx="18" ry="11" fill="#FF7A00"></ellipse>
                    <polygon points="6,14 -5,6 -5,22" fill="#FB923C"></polygon>
                    <path d="M20,4 Q24,14 20,24" stroke="#FFFFFF" stroke-width="3" fill="none"></path>
                    <circle cx="33" cy="11" r="2.6" fill="#0F172A"></circle>
                    <circle cx="34" cy="10" r="0.9" fill="#FFFFFF"></circle>
                  </g>
                  <g transform="translate(138,26)">
                    <ellipse cx="20" cy="12" rx="14" ry="9" fill="#FACC15"></ellipse>
                    <polygon points="6,12 -4,5 -4,19" fill="#FDE047"></polygon>
                    <circle cx="27" cy="10" r="2.2" fill="#0F172A"></circle>
                    <circle cx="28" cy="9" r="0.8" fill="#FFFFFF"></circle>
                  </g>
                  <g transform="translate(178,60)">
                    <ellipse cx="18" cy="11" rx="13" ry="8.5" fill="#A855F7"></ellipse>
                    <polygon points="5,11 -4,5 -4,17" fill="#C084FC"></polygon>
                    <circle cx="25" cy="9" r="2" fill="#0F172A"></circle>
                    <circle cx="26" cy="8" r="0.7" fill="#FFFFFF"></circle>
                  </g>
                  <g transform="translate(226,40)">
                    <ellipse cx="22" cy="13" rx="16" ry="10.5" fill="#2563EB"></ellipse>
                    <polygon points="38,13 48,6 48,20" fill="#60A5FA"></polygon>
                    <circle cx="13" cy="11" r="2.3" fill="#0F172A"></circle>
                    <circle cx="12" cy="10" r="0.8" fill="#FFFFFF"></circle>
                  </g>
                </svg>
              </div>
              <div class="tp-aqua-pills">
                <div class="tp-aqua-pill is-pink">🐠 <span id="tpAquaFishCount">0 Balık</span></div>
                <div class="tp-aqua-pill is-blue">🍤 <span id="tpAquaFeedCount">0 Yem</span></div>
                <div class="tp-aqua-pill is-amber">⭐ <span id="tpAquaMaxLevel">Seviye 1</span></div>
              </div>
            </section>

            <section class="tp-card" aria-labelledby="tpCardSubjectsTitle">
              <div class="tp-card-head">
                <h2 class="tp-card-title" id="tpCardSubjectsTitle">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>
                  <span>Ders İçerikleri</span>
                </h2>
                <button type="button" class="tp-card-link" data-tp-action="subjects">Hızlı Erişim ›</button>
              </div>
              <div class="tp-subjects-grid" id="tpSubjectsGrid"></div>
            </section>

            <section class="tp-card" aria-labelledby="tpCardQuickTitle">
              <div class="tp-card-head">
                <h2 class="tp-card-title" id="tpCardQuickTitle">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
                  <span>Hızlı İşlemler</span>
                </h2>
              </div>
              <div class="tp-quick-grid">
                <button type="button" class="tp-quick-btn" data-tp-action="customq">
                  <span class="tp-quick-icon" aria-hidden="true">➕</span>
                  <span class="tp-quick-text"><strong>İçerik Ekle</strong><span>Özel sınav oluştur</span></span>
                </button>
                <button type="button" class="tp-quick-btn" data-tp-action="picker">
                  <span class="tp-quick-icon" aria-hidden="true">🎲</span>
                  <span class="tp-quick-text"><strong>Öğrenci Kurası</strong><span>Rastgele seçim</span></span>
                </button>
                <button type="button" class="tp-quick-btn" data-tp-action="tools-timer">
                  <span class="tp-quick-icon" aria-hidden="true">⏱️</span>
                  <span class="tp-quick-text"><strong>Sayaç</strong><span>Süre yönetimi</span></span>
                </button>
                <button type="button" class="tp-quick-btn" data-tp-action="tools-quiet">
                  <span class="tp-quick-icon" aria-hidden="true">🤫</span>
                  <span class="tp-quick-text"><strong>Sessizlik</strong><span>Yıldız sayacı</span></span>
                </button>
              </div>
            </section>

            <section class="tp-card" aria-labelledby="tpCardToolsTitle">
              <div class="tp-card-head">
                <h2 class="tp-card-title" id="tpCardToolsTitle">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                  <span>Sınıf Araçları &amp; Sınavlar</span>
                </h2>
                <button type="button" class="tp-card-link" data-tp-action="customq">Tümünü Gör →</button>
              </div>
              <div class="tp-activity-list" id="tpActivityList"></div>
            </section>
          </div>
        </main>
      </div>
    `;

    document.body.appendChild(root);
    bindShellEvents(root);
    return root;
  }

  function closeDropdowns(root) {
    if (!root) return;
    root.querySelectorAll('details[open]').forEach((d) => {
      d.open = false;
    });
  }

  function setMobileDrawer(open) {
    const root = document.getElementById(VIEW_ID);
    panelState.isMobileDrawerOpen = Boolean(open);
    if (root) {
      root.classList.toggle('is-mobile-drawer-open', panelState.isMobileDrawerOpen);
    }
  }

  function handleAction(action) {
    const root = document.getElementById(VIEW_ID);
    closeDropdowns(root);
    setMobileDrawer(false);

    switch (action) {
      case 'overview':
        panelState.activeNav = 'overview';
        syncActiveMenu(root);
        refreshTeacherPanel();
        break;
      case 'home':
        closeTeacherPanel();
        if (typeof window.openHomePage === 'function') window.openHomePage();
        break;
      case 'games':
        closeTeacherPanel();
        if (typeof window.navigateTo === 'function') {
          window.navigateTo('populer-oyunlar');
        } else if (typeof window.openArcadeHub === 'function') {
          window.openArcadeHub();
        }
        break;
      case 'duel': {
        closeTeacherPanel();
        const duelBtn = document.getElementById('btnBoardDuel');
        if (duelBtn) {
          duelBtn.click();
        } else if (typeof window.selectGrade === 'function') {
          window.selectGrade(panelState.selectedGrade);
        }
        break;
      }
      case 'subjects':
        closeTeacherPanel();
        if (typeof window.selectGrade === 'function') {
          window.selectGrade(panelState.selectedGrade);
        } else if (typeof window.setGrade === 'function') {
          window.setGrade(panelState.selectedGrade);
        }
        break;
      case 'bilsem':
        closeTeacherPanel();
        if (typeof window.navigateTo === 'function') window.navigateTo('bilsem');
        break;
      case 'english':
        closeTeacherPanel();
        if (typeof window.navigateTo === 'function') window.navigateTo('ingilizce');
        break;
      case 'picker':
        if (typeof window.openMoliStudentPicker === 'function') {
          window.openMoliStudentPicker('picker');
        }
        break;
      case 'league':
        if (typeof window.openMoliStudentPicker === 'function') {
          window.openMoliStudentPicker('league');
        } else if (typeof window.openLeaderboardModal === 'function') {
          window.openLeaderboardModal();
        }
        break;
      case 'aquarium':
        if (typeof window.openMoliAquarium === 'function') {
          window.openMoliAquarium();
        }
        break;
      case 'customq':
        if (typeof window.openCustomQModal === 'function') {
          window.openCustomQModal();
        } else {
          const m = document.getElementById('modalCustomQ');
          if (m) m.classList.remove('hide');
        }
        break;
      case 'tools-timer':
        if (typeof window.openTeacherToolsModal === 'function') {
          window.openTeacherToolsModal('timer');
        }
        break;
      case 'tools-quiet':
        if (typeof window.openTeacherToolsModal === 'function') {
          window.openTeacherToolsModal('quiet');
        }
        break;
      case 'floating-kura':
        if (typeof window.toggleMoliFloatingKuraBar === 'function') {
          window.toggleMoliFloatingKuraBar();
        }
        break;
      case 'workshop':
        if (typeof window.openMoliStoryWorkshop === 'function') {
          window.openMoliStoryWorkshop();
        }
        break;
      case 'settings':
        if (typeof window.openSettingsModal === 'function') {
          window.openSettingsModal();
        } else {
          const s = document.getElementById('modalSettings');
          if (s) s.classList.remove('hide');
        }
        break;
      case 'account':
        if (typeof window.openAuthModalDirect === 'function') {
          window.openAuthModalDirect();
        } else {
          const authModal = document.getElementById('modalAuth');
          if (authModal) authModal.classList.remove('hide');
        }
        break;
      case 'logout': {
        closeTeacherPanel();
        const logoutBtn = document.getElementById('btnAuthLogout');
        if (logoutBtn) logoutBtn.click();
        break;
      }
      default:
        break;
    }
  }

  function syncActiveMenu(root) {
    if (!root) return;
    root.querySelectorAll('.tp-menu-btn[data-tp-nav]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-tp-nav') === panelState.activeNav);
    });
  }

  function bindShellEvents(root) {
    const toggleBtn = root.querySelector('#tpBtnSidebarToggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (window.innerWidth < 1024) {
          setMobileDrawer(!panelState.isMobileDrawerOpen);
        } else {
          panelState.isCollapsed = !panelState.isCollapsed;
          root.classList.toggle('is-sidebar-collapsed', panelState.isCollapsed);
          toggleBtn.setAttribute('aria-expanded', String(!panelState.isCollapsed));
        }
      });
    }

    const backdrop = root.querySelector('#tpSidebarBackdrop');
    if (backdrop) {
      backdrop.addEventListener('click', () => setMobileDrawer(false));
    }

    const mobileClose = root.querySelector('#tpBtnSidebarCloseMobile');
    if (mobileClose) {
      mobileClose.addEventListener('click', () => setMobileDrawer(false));
    }

    const brandHome = root.querySelector('#tpBtnBrandHome');
    if (brandHome) brandHome.addEventListener('click', () => handleAction('home'));

    const topHome = root.querySelector('#tpTopHome');
    if (topHome) topHome.addEventListener('click', () => handleAction('home'));

    const topGames = root.querySelector('#tpTopGames');
    if (topGames) topGames.addEventListener('click', () => handleAction('games'));

    const topDuel = root.querySelector('#tpTopDuel');
    if (topDuel) topDuel.addEventListener('click', () => handleAction('duel'));

    const topSubjects = root.querySelector('#tpTopSubjects');
    if (topSubjects) topSubjects.addEventListener('click', () => handleAction('subjects'));

    const topSettings = root.querySelector('#tpBtnTopSettings');
    if (topSettings) topSettings.addEventListener('click', () => handleAction('settings'));

    const fsBtn = root.querySelector('#tpBtnFullscreen');
    if (fsBtn) {
      fsBtn.addEventListener('click', () => {
        const boardFs = document.getElementById('btnBoardFullscreen');
        if (boardFs) {
          boardFs.click();
        } else if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      });
    }

    const classSelect = root.querySelector('#tpClassSelect');
    if (classSelect) {
      classSelect.value = String(panelState.selectedGrade);
      classSelect.addEventListener('change', () => {
        const nextGrade = parseInt(classSelect.value, 10);
        if (!Number.isNaN(nextGrade) && nextGrade >= 0 && nextGrade <= 4) {
          panelState.selectedGrade = nextGrade;
          try { localStorage.setItem(STORAGE_KEYS.SELECTED_GRADE, String(nextGrade)); } catch (e) {}
          refreshTeacherPanel();
        }
      });
    }

    root.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-tp-action]');
      if (actionEl) {
        e.preventDefault();
        handleAction(actionEl.getAttribute('data-tp-action'));
        return;
      }

      const subjectBtn = e.target.closest('[data-tp-subject]');
      if (subjectBtn) {
        const subjectId = subjectBtn.getAttribute('data-tp-subject');
        closeTeacherPanel();
        if (typeof window.selectGrade === 'function') {
          window.selectGrade(panelState.selectedGrade);
        }
        if (subjectId && typeof window.selectSubject === 'function') {
          window.selectSubject(subjectId);
        }
        return;
      }

      if (!e.target.closest('details.tp-topnav-details')) {
        closeDropdowns(root);
      }
    });

    root.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const actionEl = e.target.closest('.tp-aqua-preview[data-tp-action]');
        if (actionEl) {
          e.preventDefault();
          handleAction(actionEl.getAttribute('data-tp-action'));
        }
      }
    });
  }

  function renderStudentRows(root, snap) {
    const container = root.querySelector('#tpStudentRows');
    if (!container) return;

    if (!snap.students.length) {
      container.innerHTML = '<div class="tp-empty-note">Henüz kayıtlı öğrenci bulunmuyor. Öğrencilerim üzerinden sınıf listenizi ekleyebilirsiniz.</div>';
      return;
    }

    const topFive = snap.students.slice(0, 5);
    container.innerHTML = topFive.map((st, idx) => {
      const avatarHtml = st.photo
        ? `<img src="${escapeHtml(st.photo)}" alt="${escapeHtml(st.name)}" loading="lazy">`
        : `<span>${escapeHtml(getInitials(st.name))}</span>`;
      const crown = idx === 0 && st.score > 0 ? '<span class="tp-student-crown" aria-hidden="true">👑</span>' : '';
      return `
        <div class="tp-student-row">
          <div class="tp-student-person">
            <span class="tp-student-avatar">${avatarHtml}</span>
            <span class="tp-student-name">${escapeHtml(st.name)}${crown}</span>
          </div>
          <span class="tp-student-score">${formatNumber(st.score)}</span>
          <div class="tp-student-progress-wrap">
            <div class="tp-progress-track"><div class="tp-progress-fill" style="width:${st.progressPct}%"></div></div>
            <span class="tp-progress-pct">%${st.progressPct}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderDonut(root, snap) {
    const circumference = 2 * Math.PI * 46; // 289.03
    const total = snap.totalStudents;
    const growingEl = root.querySelector('#tpDonutGrowing');
    const starterEl = root.querySelector('#tpDonutStarter');
    const pctEl = root.querySelector('#tpDonutPct');
    const legGrowing = root.querySelector('#tpLegendGrowing');
    const legStarter = root.querySelector('#tpLegendStarter');
    const legDrawn = root.querySelector('#tpLegendDrawn');

    const growingArc = total > 0 ? (snap.growingFishCount / total) * circumference : 0;
    const starterArc = total > 0 ? (snap.starterFishCount / total) * circumference : 0;

    if (growingEl) {
      growingEl.setAttribute('stroke-dasharray', `${growingArc.toFixed(2)} ${circumference.toFixed(2)}`);
      growingEl.setAttribute('stroke-dashoffset', '0');
    }
    if (starterEl) {
      starterEl.setAttribute('stroke-dasharray', `${starterArc.toFixed(2)} ${circumference.toFixed(2)}`);
      starterEl.setAttribute('stroke-dashoffset', `-${growingArc.toFixed(2)}`);
    }

    if (pctEl) pctEl.textContent = `%${snap.avgProgress}`;
    if (legGrowing) legGrowing.textContent = formatNumber(snap.growingFishCount);
    if (legStarter) legStarter.textContent = formatNumber(snap.starterFishCount);
    if (legDrawn) legDrawn.textContent = formatNumber(snap.drawnCount);
  }

  function renderSubjects(root) {
    const grid = root.querySelector('#tpSubjectsGrid');
    if (!grid) return;
    const subjects = getSubjectsForGrade(panelState.selectedGrade);
    if (!subjects.length) {
      grid.innerHTML = '<div class="tp-empty-note">Bu sınıf için ders listesi yükleniyor.</div>';
      return;
    }

    grid.innerHTML = subjects.map((subj, idx) => `
      <button type="button" class="tp-subject-tile tone-${idx % 6}" data-tp-subject="${escapeHtml(subj.id)}">
        <span class="tp-subject-emoji" aria-hidden="true">${escapeHtml(subj.icon || '📘')}</span>
        <span>${escapeHtml(subj.name)}</span>
      </button>
    `).join('');
  }

  function renderActivities(root, snap) {
    const listEl = root.querySelector('#tpActivityList');
    if (!listEl) return;

    const latestQuiz = snap.quizzes.length > 0 ? snap.quizzes[snap.quizzes.length - 1] : null;
    const items = [
      {
        action: 'duel',
        ico: '🏆',
        title: 'Sınıf Düellosu',
        sub: `${GRADE_LABELS[panelState.selectedGrade] || 'Sınıf'} karşılaştırmalı yarışma`,
        badge: 'Başlat'
      },
      {
        action: 'floating-kura',
        ico: '🎲',
        title: 'Yüzen Kura & Lig Çubuğu',
        sub: `${formatNumber(snap.totalStudents)} kayıtlı öğrenci havuzu`,
        badge: 'Aç / Gizle'
      },
      latestQuiz
        ? {
            action: 'customq',
            ico: '📝',
            title: latestQuiz.title || 'Kayıtlı Özel Sınav',
            sub: `${Array.isArray(latestQuiz.questions) ? latestQuiz.questions.length : 0} soruluk öğretmen sınavı`,
            badge: `${snap.quizzes.length} Sınav`
          }
        : {
            action: 'workshop',
            ico: '🪄',
            title: 'Hikaye & Bilmece Atölyesi',
            sub: 'Sınıf içi etkileşimli etkinlikler',
            badge: 'Aç'
          }
    ];

    listEl.innerHTML = items.map((item) => `
      <button type="button" class="tp-activity-item" data-tp-action="${escapeHtml(item.action)}">
        <span class="tp-activity-left">
          <span class="tp-activity-ico" aria-hidden="true">${item.ico}</span>
          <span class="tp-activity-text">
            <strong>${escapeHtml(item.title)}</strong>
            <span>${escapeHtml(item.sub)}</span>
          </span>
        </span>
        <span class="tp-activity-badge">${escapeHtml(item.badge)}</span>
      </button>
    `).join('');
  }

  function refreshTeacherPanel() {
    const root = document.getElementById(VIEW_ID);
    if (!root) return;

    const snap = readDashboardSnapshot();
    const gradeLabel = GRADE_LABELS[panelState.selectedGrade] || '2. Sınıf';
    const displayName = snap.teacher.name || 'Öğretmenim';

    const titleEl = root.querySelector('#tpHeroTitle');
    const subEl = root.querySelector('#tpHeroSubtitle');
    const profileNameEl = root.querySelector('#tpProfileName');
    const profileInitEl = root.querySelector('#tpProfileInitials');
    const classSelect = root.querySelector('#tpClassSelect');

    if (titleEl) titleEl.textContent = `Hoş geldiniz, ${displayName}! 👋`;
    if (subEl) {
      subEl.textContent = snap.teacher.school
        ? `${snap.teacher.school} • ${gradeLabel} sınıfı öğrenme ve akvaryum takibi`
        : `${gradeLabel} sınıfınızın öğrenme araçları ve öğrenci takibi hazır.`;
    }
    if (profileNameEl) profileNameEl.textContent = displayName;
    if (profileInitEl) profileInitEl.textContent = getInitials(displayName);
    if (classSelect && classSelect.value !== String(panelState.selectedGrade)) {
      classSelect.value = String(panelState.selectedGrade);
    }

    const kpiStudents = root.querySelector('#tpKpiStudents');
    const kpiPoints = root.querySelector('#tpKpiPoints');
    const kpiFeeds = root.querySelector('#tpKpiFeeds');
    const kpiQuizzes = root.querySelector('#tpKpiQuizzes');

    if (kpiStudents) kpiStudents.textContent = formatNumber(snap.totalStudents);
    if (kpiPoints) kpiPoints.textContent = formatNumber(snap.totalPoints);
    if (kpiFeeds) kpiFeeds.textContent = formatNumber(snap.totalFeeds);
    if (kpiQuizzes) kpiQuizzes.textContent = formatNumber(snap.quizzes.length);

    const aquaFish = root.querySelector('#tpAquaFishCount');
    const aquaFeed = root.querySelector('#tpAquaFeedCount');
    const aquaLv = root.querySelector('#tpAquaMaxLevel');
    if (aquaFish) aquaFish.textContent = `${formatNumber(snap.totalStudents)} Balık`;
    if (aquaFeed) aquaFeed.textContent = `${formatNumber(snap.totalFeeds)} Yem`;
    if (aquaLv) aquaLv.textContent = `Seviye ${snap.maxFishLevel || 1}`;

    renderStudentRows(root, snap);
    renderDonut(root, snap);
    renderSubjects(root);
    renderActivities(root, snap);
  }

  function openTeacherPanel() {
    const root = buildShellIfNeeded();
    panelState.isOpen = true;
    panelState.activeNav = 'overview';
    syncActiveMenu(root);
    refreshTeacherPanel();
    root.hidden = false;
    root.classList.remove('hide');
    document.body.classList.add('tp-open');
  }

  function closeTeacherPanel() {
    const root = document.getElementById(VIEW_ID);
    panelState.isOpen = false;
    setMobileDrawer(false);
    if (root) {
      closeDropdowns(root);
      root.classList.add('hide');
      root.hidden = true;
    }
    document.body.classList.remove('tp-open');
  }

  function enhanceAuthActiveSessionBox() {
    const box = document.getElementById('authActiveSessionBox');
    if (!box) return;
    const logoutBtn = document.getElementById('btnAuthLogout');
    if (!logoutBtn) return;

    let actionsWrap = box.querySelector('.auth-active-session-actions');
    if (!actionsWrap) {
      actionsWrap = document.createElement('div');
      actionsWrap.className = 'auth-active-session-actions';
      logoutBtn.parentNode.insertBefore(actionsWrap, logoutBtn);
      actionsWrap.appendChild(logoutBtn);
    }

    let openBtn = box.querySelector('#btnAuthOpenTeacherPanel');
    if (!openBtn) {
      openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.id = 'btnAuthOpenTeacherPanel';
      openBtn.className = 'btn-auth-open-panel';
      openBtn.textContent = 'Öğretmen Panelini Aç →';
      openBtn.addEventListener('click', () => {
        const modal = document.getElementById('modalAuth');
        if (modal) modal.classList.add('hide');
        openTeacherPanel();
      });
      actionsWrap.insertBefore(openBtn, logoutBtn);
    }

    const teacher = safeParseJSON(STORAGE_KEYS.TEACHER, { isLoggedIn: false });
    openBtn.classList.toggle('hide', !(teacher && teacher.isLoggedIn));
  }

  function injectSidebarTeacherButton() {
    const toolsList = document.querySelector('#appSidebar .sidebar-tools-list');
    if (!toolsList || document.getElementById('btnSidebarTeacherPanel')) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnSidebarTeacherPanel';
    btn.className = 'sidebar-tool-btn';
    btn.title = 'Profesyonel Öğretmen Panelini Aç';
    btn.innerHTML = `
      <span class="tool-icon" aria-hidden="true">🎓</span>
      <span class="tool-label">Öğretmen Paneli</span>
    `;
    btn.addEventListener('click', () => {
      if (typeof window.closeMobileSidebar === 'function') window.closeMobileSidebar();
      const teacher = safeParseJSON(STORAGE_KEYS.TEACHER, { isLoggedIn: false });
      if (teacher && teacher.isLoggedIn) {
        openTeacherPanel();
      } else {
        const loginBtn = document.getElementById('btnDesktopLogin');
        if (loginBtn) loginBtn.click();
      }
    });

    const authBtn = document.getElementById('btnTeacherAuth');
    if (authBtn && authBtn.parentNode === toolsList) {
      toolsList.insertBefore(btn, authBtn);
    } else {
      toolsList.appendChild(btn);
    }
  }

  function bindGlobalSync() {
    window.addEventListener('storage', () => {
      if (panelState.isOpen) refreshTeacherPanel();
      enhanceAuthActiveSessionBox();
    });
    window.addEventListener('moli:class-roster-saved', () => {
      if (panelState.isOpen) refreshTeacherPanel();
    });
    window.addEventListener('focus', () => {
      if (panelState.isOpen) refreshTeacherPanel();
    });

    // Akvaryum / Kura / Özel Sınav kapatıldığında panel verilerini tazele
    document.addEventListener('click', (e) => {
      if (!panelState.isOpen) return;
      if (e.target.closest('.modal-close-btn, .mmq-close-btn, .msp-close-btn, .msw-close-btn, #btnCloseTeacherTools')) {
        setTimeout(refreshTeacherPanel, 120);
      }
    });

    const authModal = document.getElementById('modalAuth');
    if (authModal && typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(() => {
        if (!authModal.classList.contains('hide')) {
          enhanceAuthActiveSessionBox();
        }
      });
      obs.observe(authModal, { attributes: true, attributeFilter: ['class'] });
    }
  }

  function init() {
    injectSidebarTeacherButton();
    enhanceAuthActiveSessionBox();
    bindGlobalSync();
  }

  window.openTeacherPanel = openTeacherPanel;
  window.closeTeacherPanel = closeTeacherPanel;
  window.refreshTeacherPanel = refreshTeacherPanel;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
