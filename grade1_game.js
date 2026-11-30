/**
 * ==========================================================================
 * DERSE Bİ' MOLA - BAĞIMSIZ 1. SINIF OYUN MERKEZİ (grade1_game.js)
 * (Üstten 5 Renkli Sekmeli, 3D Görselli & ⚔️ 2 Kişilik Düellolu)
 * - Ana sayfadaki "1. Sınıf" kartına veya Popüler Oyunlar'daki
 *   "🎒 1. Sınıf Oyun Merkezi" kartına tıklanınca tam ekran bağımsız pencere
 *   (#moli-grade1-modal, position: fixed; inset: 0; z-index: 99999;) açar.
 * - Üst barda "📂 Eski Ders Listesi" butonu mevcut eski 1. sınıf ders ekranını
 *   açar; app.js ve mevcut 1. sınıf kodlarına KESİNLİKLE dokunmaz.
 * - 5 Etkinlik Sekmesi (Tek Kişilik & 2 Kişilik Split-Screen Düello):
 *   1) 🧩 Hece Kur (5 MEB Grubu: ANETİL, OKURIM, ÜSÖYDZ, ÇBGCŞ, PHVĞFJ + Kümülatif)
 *   2) 📖 Mini Cümle (Okuma-Anlama: Kısa cümle + 3 dev 3D görsel)
 *   3) 🍎 Toplama-Çıkarma (20'ye kadar somut 3D nesneler + üstü çizili çıkarma)
 *   4) 🧱 Onluk & Ritmik (11-20 SVG Onluk Çubuk + Birlik Küp & 2-5-10 Ritmik)
 *   5) 🚦 Hayat Bilgisi (Trafik, okul, sağlık, mevsimler + ✅ Doğru / ❌ Yanlış)
 * ==========================================================================
 */
(function () {
  'use strict';

  const MODAL_ID = 'moli-grade1-modal';
  const STYLE_ID = 'moli-grade1-game-styles';
  const DUEL_TARGET_STARS = 5;
  const DUEL_LOCK_MS = 1000;
  const FLUENT = 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis';

  // MEB MAARİF MODELİ 29 HARF KÜMÜLATİF SIRASI
  const MEB_ORDER = ['A','N','E','T','İ','L','O','K','U','R','I','M','Ü','S','Ö','Y','D','Z','Ç','B','G','C','Ş','P','H','V','Ğ','F','J'];

  const MEB_GROUPS = [
    { id: 'g1', label: '1. Grup (ANETİL)', letters: ['A', 'N', 'E', 'T', 'İ', 'L'], lastLetter: 'L' },
    { id: 'g2', label: '2. Grup (OKURIM)', letters: ['O', 'K', 'U', 'R', 'I', 'M'], lastLetter: 'M' },
    { id: 'g3', label: '3. Grup (ÜSÖYDZ)', letters: ['Ü', 'S', 'Ö', 'Y', 'D', 'Z'], lastLetter: 'Z' },
    { id: 'g4', label: '4. Grup (ÇBGCŞ)', letters: ['Ç', 'B', 'G', 'C', 'Ş'], lastLetter: 'Ş' },
    { id: 'g5', label: '5. Grup (PHVĞFJ)', letters: ['P', 'H', 'V', 'Ğ', 'F', 'J'], lastLetter: 'J' }
  ];

  const ACTIVITIES = [
    { id: 'reading_legacy', icon: '✏️', label: 'Okuma-Yazma' },
    { id: 'hece', icon: '🧩', label: 'Hece Kur' },
    { id: 'sentence', icon: '📖', label: 'Mini Cümle' },
    { id: 'math', icon: '🍎', label: 'Toplama-Çıkarma' },
    { id: 'tens', icon: '🧱', label: 'Onluk & Ritmik' },
    { id: 'life', icon: '🚦', label: 'Hayat Bilgisi' }
  ];

  // ESKİ 1. SINIF OKUMA-YAZMA OYUNLARI (app.js içindeki orijinal oyunlar)
  const LEGACY_READING_GAMES = [
    {
      id: 'maarif_sound_find',
      title: 'Sesi Hisset (Görsel Seç)',
      desc: 'Sesi dinle, adında o ses olan görseli bul!',
      badge: '👂 Ses Tanıma',
      emoji: '👂',
      cdn: `${FLUENT}/People/Ear.png`,
      local: 'assets/icons/3d/bell.webp',
      needsLetterN: false
    },
    {
      id: 'maarif_letter_basket',
      title: 'Akıllı Harf Sepeti',
      desc: 'Sözcükleri ve görselleri doğru harf sepetine bırak!',
      badge: '🧺 Sürükle & Bırak',
      emoji: '🧺',
      cdn: `${FLUENT}/Objects/Basket.png`,
      local: 'assets/icons/3d/gift.webp',
      needsLetterN: false
    },
    {
      id: 'maarif_balloon_pop',
      title: 'Uçan Balon Avcısı',
      desc: 'Harf, hece ve kelime balonlarını okuyup patlat!',
      badge: '🎈 Balon Patlatma',
      emoji: '🎈',
      cdn: `${FLUENT}/Activities/Balloon.png`,
      local: 'assets/icons/3d/balloon.webp',
      needsLetterN: false
    },
    {
      id: 'maarif_case_match',
      title: 'Büyük - Küçük Harf Eşleştir',
      desc: 'Büyük harf yuvaları ile küçük harf taşlarını eşleştir!',
      badge: '🔤 Harf Eşleştir',
      emoji: '🔤',
      cdn: `${FLUENT}/Symbols/Input%20Latin%20Letters.png`,
      local: 'assets/icons/3d/abc_blocks.webp',
      needsLetterN: false
    },
    {
      id: 'maarif_missing_letter',
      title: 'Eksik Harfi Tamamla',
      desc: 'Kelimeyi dinle, eksik bırakılan harfi yerine koy!',
      badge: '🧩 Eksik Harf',
      emoji: '🧩',
      cdn: `${FLUENT}/Activities/Puzzle%20Piece.png`,
      local: 'assets/icons/3d/puzzle_piece.webp',
      needsLetterN: false
    },
    {
      id: 'maarif_flash_word',
      title: 'Şimşek Kelime (Hızlı Okuma)',
      desc: 'Renkli heceli kelimeyi bir bakışta oku, resmini seç!',
      badge: '⚡ Hızlı Okuma',
      emoji: '⚡',
      cdn: `${FLUENT}/Travel%20and%20places/High%20Voltage.png`,
      local: 'assets/icons/3d/lightning.webp',
      needsLetterN: false
    },
    {
      id: 'maarif_word_train',
      title: 'Hece ve Kelime Treni',
      desc: 'Harf ve hece vagonlarını sırayla trene bağla!',
      badge: '🚂 Vagon Birleştir',
      emoji: '🚂',
      cdn: `${FLUENT}/Travel%20and%20places/Locomotive.png`,
      local: 'assets/icons/3d/car.webp',
      needsLetterN: true
    },
    {
      id: 'maarif_pyramid',
      title: 'Piramit Okuma (Akıcı Cümle)',
      desc: 'Basamakları adım adım oku, doğru resmi bul!',
      badge: '🏔️ Akıcı Okuma',
      emoji: '🏔️',
      cdn: `${FLUENT}/Travel%20and%20places/Snow-Capped%20Mountain.png`,
      local: 'assets/icons/3d/open_book.webp',
      needsLetterN: true
    },
    {
      id: 'prep_lines',
      title: 'Çizgi ve Labirent Çalışması',
      desc: 'Parmağınla çizgileri takip ederek yazmaya hazırlan!',
      badge: '✏️ Yazma Hazırlık',
      emoji: '✏️',
      cdn: `${FLUENT}/Objects/Pencil.png`,
      local: 'assets/icons/3d/open_book.webp',
      isPrep: true
    }
  ];

  // 1) 🧩 HECE KUR KELİME HAVUZU (MEB 5 GRUBA KÜMÜLATİF UYUMLU + BİREBİR 3D GÖRSEL)
  const HECE_WORDS = [
    // Grup 1 (ANETİL)
    { word: 'AT', syllables: ['AT'], emoji: '🐴', cdn: `${FLUENT}/Animals/Horse%20Face.png`, local: 'assets/icons/3d/horse.webp' },
    { word: 'EL', syllables: ['EL'], emoji: '✋', cdn: `${FLUENT}/Hand%20gestures/Raised%20Hand.png`, local: '' },
    { word: 'LALE', syllables: ['LA', 'LE'], emoji: '🌷', cdn: `${FLUENT}/Animals/Tulip.png`, local: 'assets/icons/3d/hibiscus.webp' },
    { word: 'ANNE', syllables: ['AN', 'NE'], emoji: '👩', cdn: `${FLUENT}/People/Woman.png`, local: 'assets/icons/3d/heart.webp' },
    { word: 'NANE', syllables: ['NA', 'NE'], emoji: '🌿', cdn: `${FLUENT}/Animals/Herb.png`, local: 'assets/icons/3d/seedling.webp' },
    { word: 'NİNE', syllables: ['Nİ', 'NE'], emoji: '👵', cdn: `${FLUENT}/People/Old%20Woman.png`, local: 'assets/icons/3d/heart.webp' },
    { word: 'ALET', syllables: ['A', 'LET'], emoji: '🛠️', cdn: `${FLUENT}/Objects/Hammer%20and%20Wrench.png`, local: 'assets/icons/3d/key.webp' },
    // Grup 2 (+ OKURIM)
    { word: 'ELMA', syllables: ['EL', 'MA'], emoji: '🍎', cdn: `${FLUENT}/Food/Red%20Apple.png`, local: 'assets/icons/3d/apple.webp' },
    { word: 'OKUL', syllables: ['O', 'KUL'], emoji: '🏫', cdn: `${FLUENT}/Travel%20and%20places/School.png`, local: 'assets/icons/3d/books.webp' },
    { word: 'KULE', syllables: ['KU', 'LE'], emoji: '🗼', cdn: `${FLUENT}/Travel%20and%20places/Tokyo%20Tower.png`, local: '' },
    { word: 'KALEM', syllables: ['KA', 'LEM'], emoji: '✏️', cdn: `${FLUENT}/Objects/Pencil.png`, local: 'assets/icons/3d/open_book.webp' },
    { word: 'LİMON', syllables: ['Lİ', 'MON'], emoji: '🍋', cdn: `${FLUENT}/Food/Lemon.png`, local: 'assets/icons/3d/orange.webp' },
    { word: 'ARI', syllables: ['A', 'RI'], emoji: '🐝', cdn: `${FLUENT}/Animals/Honeybee.png`, local: 'assets/icons/3d/honeybee.webp' },
    { word: 'İNEK', syllables: ['İ', 'NEK'], emoji: '🐄', cdn: `${FLUENT}/Animals/Cow%20Face.png`, local: 'assets/icons/3d/cow.webp' },
    { word: 'KUTU', syllables: ['KU', 'TU'], emoji: '🎁', cdn: `${FLUENT}/Activities/Wrapped%20Gift.png`, local: 'assets/icons/3d/gift.webp' },
    { word: 'MARUL', syllables: ['MA', 'RUL'], emoji: '🥬', cdn: `${FLUENT}/Food/Leafy%20Green.png`, local: '' },
    { word: 'TREN', syllables: ['TREN'], emoji: '🚂', cdn: `${FLUENT}/Travel%20and%20places/Locomotive.png`, local: '' },
    { word: 'MUM', syllables: ['MUM'], emoji: '🕯️', cdn: `${FLUENT}/Objects/Candle.png`, local: '' },
    // Grup 3 (+ ÜSÖYDZ)
    { word: 'SÜT', syllables: ['SÜT'], emoji: '🥛', cdn: `${FLUENT}/Food/Glass%20of%20Milk.png`, local: '' },
    { word: 'ÜZÜM', syllables: ['Ü', 'ZÜM'], emoji: '🍇', cdn: `${FLUENT}/Food/Grapes.png`, local: 'assets/icons/3d/grapes.webp' },
    { word: 'SAAT', syllables: ['SA', 'AT'], emoji: '⏰', cdn: `${FLUENT}/Travel%20and%20places/Alarm%20Clock.png`, local: 'assets/icons/3d/alarm_clock.webp' },
    { word: 'MASA', syllables: ['MA', 'SA'], emoji: '🪑', cdn: `${FLUENT}/Objects/Chair.png`, local: '' },
    { word: 'ÖRDEK', syllables: ['ÖR', 'DEK'], emoji: '🦆', cdn: `${FLUENT}/Animals/Duck.png`, local: 'assets/icons/3d/duck.webp' },
    { word: 'KEDİ', syllables: ['KE', 'Dİ'], emoji: '🐱', cdn: `${FLUENT}/Animals/Cat%20Face.png`, local: 'assets/icons/3d/cat.webp' },
    { word: 'YILDIZ', syllables: ['YIL', 'DIZ'], emoji: '⭐', cdn: `${FLUENT}/Travel%20and%20places/Star.png`, local: 'assets/icons/3d/star.webp' },
    { word: 'DENİZ', syllables: ['DE', 'NİZ'], emoji: '🌊', cdn: `${FLUENT}/Travel%20and%20places/Water%20Wave.png`, local: '' },
    { word: 'ZİL', syllables: ['ZİL'], emoji: '🔔', cdn: `${FLUENT}/Objects/Bell.png`, local: 'assets/icons/3d/bell.webp' },
    { word: 'YILAN', syllables: ['YI', 'LAN'], emoji: '🐍', cdn: `${FLUENT}/Animals/Snake.png`, local: '' },
    // Grup 4 (+ ÇBGCŞ)
    { word: 'ÇİÇEK', syllables: ['Çİ', 'ÇEK'], emoji: '🌸', cdn: `${FLUENT}/Animals/Cherry%20Blossom.png`, local: 'assets/icons/3d/cherry_blossom.webp' },
    { word: 'ÇİLEK', syllables: ['Çİ', 'LEK'], emoji: '🍓', cdn: `${FLUENT}/Food/Strawberry.png`, local: 'assets/icons/3d/strawberry.webp' },
    { word: 'BALIK', syllables: ['BA', 'LIK'], emoji: '🐟', cdn: `${FLUENT}/Animals/Fish.png`, local: 'assets/icons/3d/fish.webp' },
    { word: 'GÜNEŞ', syllables: ['GÜ', 'NEŞ'], emoji: '☀️', cdn: `${FLUENT}/Travel%20and%20places/Sun.png`, local: 'assets/icons/3d/sun.webp' },
    { word: 'BALON', syllables: ['BA', 'LON'], emoji: '🎈', cdn: `${FLUENT}/Activities/Balloon.png`, local: 'assets/icons/3d/balloon.webp' },
    { word: 'UÇAK', syllables: ['U', 'ÇAK'], emoji: '✈️', cdn: `${FLUENT}/Travel%20and%20places/Airplane.png`, local: 'assets/icons/3d/airplane.webp' },
    { word: 'KELEBEK', syllables: ['KE', 'LE', 'BEK'], emoji: '🦋', cdn: `${FLUENT}/Animals/Butterfly.png`, local: 'assets/icons/3d/butterfly.webp' },
    { word: 'GEMİ', syllables: ['GE', 'Mİ'], emoji: '🚢', cdn: `${FLUENT}/Travel%20and%20places/Ship.png`, local: 'assets/icons/3d/sailboat.webp' },
    { word: 'CEVİZ', syllables: ['CE', 'VİZ'], emoji: '🌰', cdn: `${FLUENT}/Food/Chestnut.png`, local: '' },
    { word: 'ŞEKER', syllables: ['ŞE', 'KER'], emoji: '🍬', cdn: `${FLUENT}/Food/Candy.png`, local: '' },
    // Grup 5 (+ PHVĞFJ)
    { word: 'KİTAP', syllables: ['Kİ', 'TAP'], emoji: '📘', cdn: `${FLUENT}/Objects/Books.png`, local: 'assets/icons/3d/books.webp' },
    { word: 'TAVŞAN', syllables: ['TAV', 'ŞAN'], emoji: '🐰', cdn: `${FLUENT}/Animals/Rabbit%20Face.png`, local: 'assets/icons/3d/rabbit.webp' },
    { word: 'HAVUÇ', syllables: ['HA', 'VUÇ'], emoji: '🥕', cdn: `${FLUENT}/Food/Carrot.png`, local: 'assets/icons/3d/carrot.webp' },
    { word: 'VAZO', syllables: ['VA', 'ZO'], emoji: '🏺', cdn: `${FLUENT}/Objects/Amphora.png`, local: '' },
    { word: 'AĞAÇ', syllables: ['A', 'ĞAÇ'], emoji: '🌳', cdn: `${FLUENT}/Animals/Deciduous%20Tree.png`, local: 'assets/icons/3d/seedling.webp' },
    { word: 'FİL', syllables: ['FİL'], emoji: '🐘', cdn: `${FLUENT}/Animals/Elephant.png`, local: 'assets/icons/3d/elephant.webp' },
    { word: 'FENER', syllables: ['FE', 'NER'], emoji: '🔦', cdn: `${FLUENT}/Objects/Flashlight.png`, local: 'assets/icons/3d/light_bulb.webp' },
    { word: 'JET', syllables: ['JET'], emoji: '✈️', cdn: `${FLUENT}/Travel%20and%20places/Airplane.png`, local: 'assets/icons/3d/airplane.webp' }
  ];

  // 2) 📖 MİNİ CÜMLE HAVUZU (Kısa 1. Sınıf Cümlesi + 3 Dev 3D Görsel)
  const MINI_SENTENCES = [
    {
      text: 'Kedi süt iç.',
      target: { name: 'Kedi', emoji: '🐱', cdn: `${FLUENT}/Animals/Cat%20Face.png`, local: 'assets/icons/3d/cat.webp' },
      distractors: [
        { name: 'Köpek', emoji: '🐶', cdn: `${FLUENT}/Animals/Dog%20Face.png`, local: 'assets/icons/3d/dog.webp' },
        { name: 'Balık', emoji: '🐟', cdn: `${FLUENT}/Animals/Fish.png`, local: 'assets/icons/3d/fish.webp' }
      ]
    },
    {
      text: 'Ela iki elma al.',
      target: { name: 'Elma', emoji: '🍎', cdn: `${FLUENT}/Food/Red%20Apple.png`, local: 'assets/icons/3d/apple.webp' },
      distractors: [
        { name: 'Muz', emoji: '🍌', cdn: `${FLUENT}/Food/Banana.png`, local: 'assets/icons/3d/banana.webp' },
        { name: 'Üzüm', emoji: '🍇', cdn: `${FLUENT}/Food/Grapes.png`, local: 'assets/icons/3d/grapes.webp' }
      ]
    },
    {
      text: 'Ali kırmızı araba sür.',
      target: { name: 'Araba', emoji: '🚗', cdn: `${FLUENT}/Travel%20and%20places/Automobile.png`, local: 'assets/icons/3d/car.webp' },
      distractors: [
        { name: 'Uçak', emoji: '✈️', cdn: `${FLUENT}/Travel%20and%20places/Airplane.png`, local: 'assets/icons/3d/airplane.webp' },
        { name: 'Roket', emoji: '🚀', cdn: `${FLUENT}/Travel%20and%20places/Rocket.png`, local: 'assets/icons/3d/rocket.webp' }
      ]
    },
    {
      text: 'Tavşan havuç ye.',
      target: { name: 'Tavşan', emoji: '🐰', cdn: `${FLUENT}/Animals/Rabbit%20Face.png`, local: 'assets/icons/3d/rabbit.webp' },
      distractors: [
        { name: 'Aslan', emoji: '🦁', cdn: `${FLUENT}/Animals/Lion.png`, local: 'assets/icons/3d/lion.webp' },
        { name: 'Ördek', emoji: '🦆', cdn: `${FLUENT}/Animals/Duck.png`, local: 'assets/icons/3d/duck.webp' }
      ]
    },
    {
      text: 'Sarı güneş doğdu.',
      target: { name: 'Güneş', emoji: '☀️', cdn: `${FLUENT}/Travel%20and%20places/Sun.png`, local: 'assets/icons/3d/sun.webp' },
      distractors: [
        { name: 'Ay', emoji: '🌙', cdn: `${FLUENT}/Travel%20and%20places/Crescent%20Moon.png`, local: 'assets/icons/3d/crescent_moon.webp' },
        { name: 'Yıldız', emoji: '⭐', cdn: `${FLUENT}/Travel%20and%20places/Star.png`, local: 'assets/icons/3d/star.webp' }
      ]
    },
    {
      text: 'Ece yeni kitap oku.',
      target: { name: 'Kitap', emoji: '📘', cdn: `${FLUENT}/Objects/Books.png`, local: 'assets/icons/3d/books.webp' },
      distractors: [
        { name: 'Top', emoji: '⚽', cdn: `${FLUENT}/Activities/Soccer%20Ball.png`, local: 'assets/icons/3d/soccer.webp' },
        { name: 'Balon', emoji: '🎈', cdn: `${FLUENT}/Activities/Balloon.png`, local: 'assets/icons/3d/balloon.webp' }
      ]
    },
    {
      text: 'Arı çiçekten bal yap.',
      target: { name: 'Arı', emoji: '🐝', cdn: `${FLUENT}/Animals/Honeybee.png`, local: 'assets/icons/3d/honeybee.webp' },
      distractors: [
        { name: 'Kelebek', emoji: '🦋', cdn: `${FLUENT}/Animals/Butterfly.png`, local: 'assets/icons/3d/butterfly.webp' },
        { name: 'Kaplumbağa', emoji: '🐢', cdn: `${FLUENT}/Animals/Turtle.png`, local: 'assets/icons/3d/turtle.webp' }
      ]
    },
    {
      text: 'Mert bahçede top oyna.',
      target: { name: 'Top', emoji: '⚽', cdn: `${FLUENT}/Activities/Soccer%20Ball.png`, local: 'assets/icons/3d/soccer.webp' },
      distractors: [
        { name: 'Gitar', emoji: '🎸', cdn: `${FLUENT}/Objects/Guitar.png`, local: 'assets/icons/3d/guitar.webp' },
        { name: 'Bisiklet', emoji: '🚲', cdn: `${FLUENT}/Travel%20and%20places/Bicycle.png`, local: 'assets/icons/3d/bicycle.webp' }
      ]
    }
  ];

  // 3) 🍎 SOMUT 3D NESNELER (TOPLAMA-ÇIKARMA)
  const MATH_OBJECTS = [
    { name: 'Elma', emoji: '🍎', cdn: `${FLUENT}/Food/Red%20Apple.png`, local: 'assets/icons/3d/apple.webp' },
    { name: 'Balon', emoji: '🎈', cdn: `${FLUENT}/Activities/Balloon.png`, local: 'assets/icons/3d/balloon.webp' },
    { name: 'Çilek', emoji: '🍓', cdn: `${FLUENT}/Food/Strawberry.png`, local: 'assets/icons/3d/strawberry.webp' },
    { name: 'Yıldız', emoji: '⭐', cdn: `${FLUENT}/Travel%20and%20places/Star.png`, local: 'assets/icons/3d/star.webp' }
  ];

  // 5) 🚦 HAYAT BİLGİSİ DOĞRU / YANLIŞ HAVUZU
  const LIFE_SCIENCE_QUESTIONS = [
    {
      text: 'Kırmızı ışık yanınca durmalıyız.',
      isTrue: true,
      art: { name: 'Trafik Işığı', emoji: '🚦', cdn: `${FLUENT}/Travel%20and%20places/Vertical%20Traffic%20Light.png`, local: 'assets/icons/3d/red_circle.webp' }
    },
    {
      text: 'Sınıfta söz almadan yüksek sesle konuşmalıyız.',
      isTrue: false,
      art: { name: 'Okul', emoji: '🏫', cdn: `${FLUENT}/Travel%20and%20places/School.png`, local: 'assets/icons/3d/books.webp' }
    },
    {
      text: 'Yemeklerden önce ve sonra ellerimizi sabunla yıkamalıyız.',
      isTrue: true,
      art: { name: 'El Yıkama', emoji: '🧼', cdn: `${FLUENT}/Objects/Soap.png`, local: 'assets/icons/3d/sparkles.webp' }
    },
    {
      text: 'Kış mevsiminde denize girmek için ince tişört giyeriz.',
      isTrue: false,
      art: { name: 'Kış', emoji: '⛄', cdn: `${FLUENT}/Travel%20and%20places/Snowman.png`, local: 'assets/icons/3d/cloud_rain.webp' }
    },
    {
      text: 'Meyve ve sebze yemek bizi sağlıklı ve güçlü yapar.',
      isTrue: true,
      art: { name: 'Meyve', emoji: '🍎', cdn: `${FLUENT}/Food/Red%20Apple.png`, local: 'assets/icons/3d/apple.webp' }
    },
    {
      text: 'Karşıdan karşıya geçerken yaya geçidini kullanmalıyız.',
      isTrue: true,
      art: { name: 'Yaya', emoji: '🚶', cdn: `${FLUENT}/Travel%20and%20places/Automobile.png`, local: 'assets/icons/3d/car.webp' }
    },
    {
      text: 'Dişlerimizi günde en az iki kez fırçalamalıyız.',
      isTrue: true,
      art: { name: 'Diş Fırçası', emoji: '🪥', cdn: `${FLUENT}/Objects/Toothbrush.png`, local: 'assets/icons/3d/sparkles.webp' }
    },
    {
      text: 'Okul koridorlarında koşarak arkadaşlarımızı itebiliriz.',
      isTrue: false,
      art: { name: 'Uyarı', emoji: '⚠️', cdn: `${FLUENT}/Symbols/Warning.png`, local: 'assets/icons/3d/bell.webp' }
    },
    {
      text: 'İlkbaharda çiçekler açar ve havalar ısınmaya başlar.',
      isTrue: true,
      art: { name: 'İlkbahar', emoji: '🌸', cdn: `${FLUENT}/Animals/Cherry%20Blossom.png`, local: 'assets/icons/3d/cherry_blossom.webp' }
    },
    {
      text: 'Çöplerimizi yere değil, çöp kutusuna atmalıyız.',
      isTrue: true,
      art: { name: 'Geri Dönüşüm', emoji: '♻️', cdn: `${FLUENT}/Symbols/Recycling%20Symbol.png`, local: 'assets/icons/3d/seedling.webp' }
    }
  ];

  const state = {
    isOpen: false,
    mode: 'solo', // 'solo' | 'duel'
    activeTab: 'reading_legacy', // 'reading_legacy' | 'hece' | 'sentence' | 'math' | 'tens' | 'life'
    activeMebGroup: 'g2', // Varsayılan ilk 2 grup (ANETİL + OKURIM)
    activeMebLetter: 'ALL', // 'ALL' veya tekil harf ('A', 'S', 'Ü' vb.)
    stars: 0,
    duelScores: { 1: 0, 2: 0 },
    duelLockedUntil: { 1: 0, 2: 0 },
    duelLockTimers: { 1: null, 2: null },
    duelWinner: null,
    locked: false,
    // Hece kur tek kişilik durumu
    heceTargetWord: null,
    hecePickedIndices: [],
    heceShuffledPool: [],
    currentPromptText: '',
    currentSpeakText: '',
    nextTimer: null,
    speakTimer: null,
    returnObserver: null,
    waitingLegacyReturn: false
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
        utter.rate = 0.94;
        window.speechSynthesis.speak(utter);
      } catch (e) {}
    }
  }

  function build3DArt(item, extraClass) {
    const cdn = escapeHtml(item.cdn || '');
    const local = escapeHtml(item.local || '');
    const alt = escapeHtml(item.name || item.word || 'Görsel');
    const emoji = item.emoji || '⭐';
    const cls = extraClass ? ` ${extraClass}` : '';

    const onerrorAttr = local
      ? `if(!this.dataset.triedLocal){this.dataset.triedLocal='1';this.src='${local}';}else{this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='inline-flex';}}`
      : `this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='inline-flex';}`;

    return `
      <div class="mg1-art-box${cls}">
        <img class="mg1-art-img"
             src="${cdn}"
             alt="${alt}"
             loading="eager"
             decoding="async"
             onerror="${onerrorAttr}">
        <span class="mg1-emoji-fallback" style="display:none;" role="img" aria-label="${alt}">${emoji}</span>
      </div>
    `;
  }

  function toTurkishUpper(str) {
    return String(str || '').toLocaleUpperCase('tr-TR');
  }

  function isWordStrictlyAllowed(word, allowedSet) {
    const upper = toTurkishUpper(word);
    if (!upper) return false;
    for (let i = 0; i < upper.length; i++) {
      if (!allowedSet.has(upper[i])) return false;
    }
    return true;
  }

  function getCumulativeAllowedSet(groupId, letterFilter) {
    const grp = MEB_GROUPS.find((g) => g.id === groupId) || MEB_GROUPS[0];
    const cutoffLetter =
      letterFilter && letterFilter !== 'ALL'
        ? toTurkishUpper(letterFilter)
        : toTurkishUpper(grp.lastLetter || 'L');
    const cutoffIdx = MEB_ORDER.indexOf(cutoffLetter);
    const maxIdx = cutoffIdx >= 0 ? cutoffIdx : MEB_ORDER.length - 1;
    return new Set(MEB_ORDER.slice(0, maxIdx + 1));
  }

  function getFilteredHeceWords() {
    const grp = MEB_GROUPS.find((g) => g.id === state.activeMebGroup) || MEB_GROUPS[0];
    const letter = state.activeMebLetter || 'ALL';
    const allowedSet = getCumulativeAllowedSet(grp.id, letter);

    // 1) Kelimedeki tüm harfler MEB_ORDER içinde ilgili sınıra kadar olan harflerden oluşmalı
    const cumulativeWords = HECE_WORDS.filter((item) => isWordStrictlyAllowed(item.word, allowedSet));

    let matched = [];
    if (letter !== 'ALL') {
      // Tekil harf seçildiğinde: Kelime MUTLAKA seçilen harfi içermeli
      const targetUpper = toTurkishUpper(letter);
      matched = cumulativeWords.filter((item) => toTurkishUpper(item.word).includes(targetUpper));
    } else {
      // Grup için "Tümü" seçildiğinde: Kelime MUTLAKA o grubun harflerinden en az birini içermeli
      const grpSet = new Set(grp.letters.map((l) => toTurkishUpper(l)));
      matched = cumulativeWords.filter((item) => {
        const w = toTurkishUpper(item.word);
        for (let i = 0; i < w.length; i++) {
          if (grpSet.has(w[i])) return true;
        }
        return false;
      });
    }

    if (matched.length > 0) return matched;
    return cumulativeWords.length > 0 ? cumulativeWords : HECE_WORDS.slice(0, 6);
  }

  // SVG ONLUK ÇUBUK + BİRLİK KÜP MODELİ (11-20 ARASI)
  function buildTensAndOnesSvg(num) {
    const tens = Math.floor(num / 10);
    const ones = num % 10;

    let tensRects = '';
    for (let t = 0; t < tens; t++) {
      const baseX = 16 + t * 38;
      for (let r = 0; r < 10; r++) {
        tensRects += `<rect x="${baseX}" y="${10 + r * 14}" width="26" height="12" rx="3" fill="#0EA5E9" stroke="#0369A1" stroke-width="1.6"/>`;
      }
    }

    let onesRects = '';
    const onesStartX = 16 + tens * 48 + 14;
    for (let o = 0; o < ones; o++) {
      const col = o % 3;
      const row = Math.floor(o / 3);
      onesRects += `<rect x="${onesStartX + col * 24}" y="${114 - row * 24}" width="19" height="19" rx="4" fill="#F59E0B" stroke="#B45309" stroke-width="1.8"/>`;
    }

    return `
      <div class="mg1-tens-svg-wrap">
        <svg viewBox="0 0 210 156" class="mg1-tens-svg" role="img" aria-label="${tens} Onluk ${ones} Birlik">
          ${tensRects}
          ${onesRects}
        </svg>
        <div class="mg1-tens-legend">
          <span class="mg1-leg-ten">🔵 ${tens} Onluk</span>
          <span class="mg1-leg-one">🟠 ${ones} Birlik</span>
        </div>
      </div>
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
    const wrap = document.getElementById('moliGrade1StarsBar');
    if (!wrap) return;
    if (state.mode === 'duel') {
      wrap.style.display = 'none';
      return;
    }
    wrap.style.display = 'inline-flex';
    const shown = Math.min(10, state.stars);
    const starsStr = shown > 0 ? '⭐'.repeat(shown) : '✨';
    const extra = state.stars > 10 ? ` +${state.stars - 10}` : '';
    wrap.innerHTML = `<span>${starsStr}${extra}</span><strong>${state.stars} Yıldız</strong>`;
  }

  function updateDuelScoreBadges() {
    const p1 = document.getElementById('moliG1DuelScore1');
    const p2 = document.getElementById('moliG1DuelScore2');
    if (p1) p1.textContent = `⭐ ${state.duelScores[1]} / ${DUEL_TARGET_STARS}`;
    if (p2) p2.textContent = `⭐ ${state.duelScores[2]} / ${DUEL_TARGET_STARS}`;
  }

  function renderSingleLetterBar() {
    const row = document.getElementById('moliGrade1SingleLetterBar');
    if (!row) return;
    const grp = MEB_GROUPS.find((g) => g.id === state.activeMebGroup) || MEB_GROUPS[0];
    const isAll = state.activeMebLetter === 'ALL';

    const buttonsHtml = [
      `<button type="button" class="mg1-letter-btn ${isAll ? 'is-active' : ''}" data-meb-letter="ALL">🌟 Tümü</button>`
    ].concat(
      grp.letters.map((l) => {
        const active = state.activeMebLetter === l;
        return `<button type="button" class="mg1-letter-btn ${active ? 'is-active' : ''}" data-meb-letter="${escapeHtml(l)}">${escapeHtml(l)}</button>`;
      })
    );

    row.innerHTML = `<span class="mg1-letter-label">🎯 Harf Seç:</span>${buttonsHtml.join('')}`;
    row.querySelectorAll('.mg1-letter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeMebLetter = btn.getAttribute('data-meb-letter') || 'ALL';
        window.MoliFX?.playClick();
        loadQuestionForActiveTab();
      });
    });
  }

  function syncMebGroupBarVisibility() {
    const wrap = document.getElementById('moliGrade1MebWrap');
    if (!wrap) return;
    wrap.style.display = state.activeTab === 'hece' ? 'flex' : 'none';
    wrap.querySelectorAll('.mg1-meb-btn').forEach((btn) => {
      const active = btn.getAttribute('data-meb-group') === state.activeMebGroup;
      btn.classList.toggle('is-active', active);
    });
    renderSingleLetterBar();
  }

  // =========================================================================
  // 5 ETKİNLİK İÇİN ORTAK SORU VERİSİ ÜRETİCİSİ
  // =========================================================================
  function generateQuestionData(tabId) {
    // 1) 🧩 HECE KUR
    if (tabId === 'hece') {
      const pool = getFilteredHeceWords();
      const target = pickRandom(pool);

      if (state.mode === 'solo') {
        state.heceTargetWord = target;
        state.hecePickedIndices = [];
        state.heceShuffledPool = shuffleArray(target.syllables.map((s, idx) => ({ text: s, origIdx: idx })));
        return {
          isHeceBuilder: true,
          promptText: `🧩 Heceleri sırayla dizip kelimeyi kur!`,
          speakText: `${target.word}! Heceleri sırayla dizip ${target.word} kelimesini kur!`,
          target
        };
      }

      // Düello modunda: Üstte dev 3D görsel, iki tarafta 3 büyük heceli kelime kartı
      const distractors = shuffleArray(pool.filter((w) => w.word !== target.word)).slice(0, 2);
      const opts = shuffleArray([target, ...distractors]);
      return {
        promptText: `🧩 "${target.word}" kelimesinin heceleri hangisi?`,
        speakText: `${target.word}! Doğru heceli kartı bul!`,
        cols: 3,
        sharedTopHtml: `
          <div class="mg1-hero-card">
            ${build3DArt(target, 'is-hero')}
          </div>
        `,
        options: opts.map((w) => ({
          isCorrect: w.word === target.word,
          html: `<span class="mg1-syllable-chip">${escapeHtml(w.syllables.join(' - '))}</span>`
        }))
      };
    }

    // 2) 📖 MİNİ CÜMLE
    if (tabId === 'sentence') {
      const item = pickRandom(MINI_SENTENCES);
      const opts = shuffleArray([
        { ...item.target, isCorrect: true },
        { ...item.distractors[0], isCorrect: false },
        { ...item.distractors[1], isCorrect: false }
      ]);
      return {
        promptText: `📖 "${item.text}"`,
        speakText: `${item.text} Doğru resme dokun!`,
        cols: 3,
        sharedTopHtml: `<div class="mg1-sentence-banner">${escapeHtml(item.text)}</div>`,
        options: opts.map((o) => ({
          isCorrect: o.isCorrect,
          html: `${build3DArt(o, 'is-large')}<span class="mg1-card-caption">${escapeHtml(o.name)}</span>`
        }))
      };
    }

    // 3) 🍎 TOPLAMA-ÇIKARMA (20'YE KADAR SOMUT 3D NESNELER)
    if (tabId === 'math') {
      const obj = pickRandom(MATH_OBJECTS);
      const isAdd = Math.random() < 0.55;
      let a, b, ans, visualHtml, promptText, speakText;

      if (isAdd) {
        a = Math.floor(Math.random() * 8) + 2; // 2..9
        b = Math.floor(Math.random() * Math.min(8, 19 - a)) + 1; // toplam <= 19
        ans = a + b;
        const leftIcons = Array.from({ length: a }, () => build3DArt(obj, 'is-math-item')).join('');
        const rightIcons = Array.from({ length: b }, () => build3DArt(obj, 'is-math-item')).join('');
        visualHtml = `
          <div class="mg1-math-visual-box">
            <div class="mg1-math-group">${leftIcons}</div>
            <span class="mg1-math-op-sign">+</span>
            <div class="mg1-math-group">${rightIcons}</div>
            <span class="mg1-math-op-sign">= ?</span>
          </div>
        `;
        promptText = `🍎 ${a} + ${b} = ?`;
        speakText = `${a} artı ${b} kaç eder?`;
      } else {
        a = Math.floor(Math.random() * 9) + 5; // 5..13
        b = Math.floor(Math.random() * (a - 2)) + 1;
        ans = a - b;
        const icons = Array.from({ length: a }, (_, idx) => {
          const crossed = idx >= a - b;
          return `<div class="mg1-sub-item ${crossed ? 'is-crossed' : ''}">${build3DArt(obj, 'is-math-item')}</div>`;
        }).join('');
        visualHtml = `
          <div class="mg1-math-visual-box">
            <div class="mg1-math-group">${icons}</div>
            <span class="mg1-math-op-sign">(${a} − ${b} = ?)</span>
          </div>
        `;
        promptText = `🍎 ${a} − ${b} = ?`;
        speakText = `${a} eksi ${b} kaç kalır?`;
      }

      const numSet = new Set([ans]);
      while (numSet.size < 3) {
        const cand = Math.max(1, Math.min(20, ans + pickRandom([-3, -2, -1, 1, 2, 3])));
        numSet.add(cand);
      }
      const opts = shuffleArray(Array.from(numSet));

      return {
        promptText,
        speakText,
        cols: 3,
        sharedTopHtml: visualHtml,
        options: opts.map((n) => ({
          isCorrect: n === ans,
          html: `<span class="mg1-big-number">${n}</span>`
        }))
      };
    }

    // 4) 🧱 ONLUK & RİTMİK SAYMA
    if (tabId === 'tens') {
      const isTensMode = Math.random() < 0.5;
      if (isTensMode) {
        const num = Math.floor(Math.random() * 10) + 11; // 11..20
        const tens = Math.floor(num / 10);
        const ones = num % 10;
        const set = new Set([num]);
        while (set.size < 3) {
          set.add(Math.floor(Math.random() * 10) + 11);
        }
        const opts = shuffleArray(Array.from(set));
        return {
          promptText: `🧱 ${tens} Onluk + ${ones} Birlik kaç eder?`,
          speakText: `${tens} onluk ve ${ones} birlik hangi sayıdır?`,
          cols: 3,
          sharedTopHtml: buildTensAndOnesSvg(num),
          options: opts.map((n) => ({
            isCorrect: n === num,
            html: `<span class="mg1-big-number">${n}</span>`
          }))
        };
      }

      // 2'şer, 5'er veya 10'ar ritmik sayma boşluk doldurma
      const step = pickRandom([2, 5, 10]);
      const startMul = step === 10 ? Math.floor(Math.random() * 3) + 1 : Math.floor(Math.random() * 4) + 1;
      const seq = [0, 1, 2, 3, 4].map((i) => (startMul + i) * step);
      const missingIdx = pickRandom([2, 3, 4]);
      const ans = seq[missingIdx];

      const seqHtml = seq
        .map((v, idx) =>
          idx === missingIdx
            ? `<span class="mg1-seq-pill is-missing">?</span>`
            : `<span class="mg1-seq-pill">${v}</span>`
        )
        .join('<span class="mg1-seq-arrow">➜</span>');

      const set = new Set([ans]);
      while (set.size < 3) {
        const cand = Math.max(2, ans + pickRandom([-step, step, 2, -2]));
        set.add(cand);
      }
      const opts = shuffleArray(Array.from(set));

      return {
        promptText: `🧱 ${step}'şer ritmik saymada boş yere hangi sayı gelir?`,
        speakText: `${step}'şer ritmik sayıyoruz! Boş yere hangi sayı gelir?`,
        cols: 3,
        sharedTopHtml: `<div class="mg1-seq-row">${seqHtml}</div>`,
        options: opts.map((n) => ({
          isCorrect: n === ans,
          html: `<span class="mg1-big-number">${n}</span>`
        }))
      };
    }

    // 5) 🚦 HAYAT BİLGİSİ (✅ Doğru / ❌ Yanlış)
    const q = pickRandom(LIFE_SCIENCE_QUESTIONS);
    return {
      promptText: `🚦 ${q.text}`,
      speakText: `${q.text} Doğru mu, yanlış mı?`,
      cols: 2,
      sharedTopHtml: `
        <div class="mg1-life-hero">
          ${build3DArt(q.art, 'is-life')}
          <div class="mg1-life-statement">${escapeHtml(q.text)}</div>
        </div>
      `,
      options: [
        {
          isCorrect: q.isTrue === true,
          cardClass: 'is-true-btn',
          html: `<span class="mg1-tf-label">✅ Doğru</span>`
        },
        {
          isCorrect: q.isTrue === false,
          cardClass: 'is-false-btn',
          html: `<span class="mg1-tf-label">❌ Yanlış</span>`
        }
      ]
    };
  }

  // =========================================================================
  // 🧩 HECE KUR (TEK KİŞİLİK İNTERAKTİF BLOK DİZME)
  // =========================================================================
  function renderSoloHeceBuilder(stage) {
    const target = state.heceTargetWord;
    const slotsHtml = target.syllables
      .map((_, idx) => {
        const pickedPoolIdx = state.hecePickedIndices[idx];
        const filledText =
          typeof pickedPoolIdx === 'number' ? state.heceShuffledPool[pickedPoolIdx].text : '';
        return `<div class="mg1-hece-slot ${filledText ? 'is-filled' : ''}">${filledText || '___'}</div>`;
      })
      .join('<span class="mg1-hece-dash">-</span>');

    const blocksHtml = state.heceShuffledPool
      .map((item, poolIdx) => {
        const used = state.hecePickedIndices.includes(poolIdx);
        return `
          <button type="button"
                  class="mg1-hece-block ${used ? 'is-used' : ''}"
                  data-hece-idx="${poolIdx}"
                  ${used ? 'disabled' : ''}>
            ${escapeHtml(item.text)}
          </button>
        `;
      })
      .join('');

    stage.className = 'mg1-stage is-solo-mode';
    stage.innerHTML = `
      <div class="mg1-hero-card">
        ${build3DArt(target, 'is-hero')}
      </div>
      <div class="mg1-hece-slots-row">${slotsHtml}</div>
      <div class="mg1-hece-blocks-row">${blocksHtml}</div>
    `;

    stage.querySelectorAll('.mg1-hece-block').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        const poolIdx = parseInt(btn.getAttribute('data-hece-idx'), 10);
        const expectedStep = state.hecePickedIndices.length;
        const clickedItem = state.heceShuffledPool[poolIdx];
        const expectedText = target.syllables[expectedStep];

        if (clickedItem && clickedItem.text === expectedText) {
          state.hecePickedIndices.push(poolIdx);
          window.MoliFX?.playClick();

          if (state.hecePickedIndices.length >= target.syllables.length) {
            state.locked = true;
            state.stars += 1;
            updateStarsBar();
            renderSoloHeceBuilder(stage);
            const isFive = state.stars % 5 === 0;
            window.MoliFX?.playCorrect(isFive ? `🎉 ${state.stars} Yıldız!` : `⭐ ${target.word}!`);
            if (isFive) window.MoliFX?.confetti();
            speakText(`Harikasın! ${target.word}!`);
            state.nextTimer = setTimeout(() => {
              if (state.isOpen) {
                state.locked = false;
                loadQuestionForActiveTab();
              }
            }, 1150);
          } else {
            renderSoloHeceBuilder(stage);
          }
        } else {
          window.MoliFX?.playWrong();
          btn.classList.remove('is-wrong');
          void btn.offsetWidth;
          btn.classList.add('is-wrong');
          speakText('Bir daha dene!');
        }
      });
    });
  }

  function renderOptionButtonsHtml(qData, playerNum) {
    const pAttr = playerNum ? ` data-player="${playerNum}"` : '';
    const gridCls = playerNum ? `is-duel-cols-${qData.cols}` : `is-cols-${qData.cols}`;

    return `
      <div class="mg1-options-grid ${gridCls}">
        ${qData.options.map((opt) => `
          <button type="button"
                  class="mg1-card ${opt.cardClass || ''}"
                  data-correct="${opt.isCorrect ? '1' : '0'}"
                  ${pAttr}>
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

      const isFive = state.stars % 5 === 0;
      window.MoliFX?.playCorrect(isFive ? `🎉 ${state.stars} Yıldız! Harikasın!` : '+10 ⭐ Harika!');
      if (isFive) {
        window.MoliFX?.confetti();
        speakText(`Harikasın! Tam ${state.stars} yıldız topladın!`);
      } else {
        speakText('Harikasın!');
      }

      state.nextTimer = setTimeout(() => {
        if (state.isOpen) {
          state.locked = false;
          loadQuestionForActiveTab();
        }
      }, isFive ? 1400 : 1000);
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

    const sideEl = document.getElementById(`moliG1DuelSide${playerNum}`);

    if (isCorrect) {
      state.locked = true;
      clearDuelLockTimers();
      state.duelScores[playerNum] += 1;
      updateDuelScoreBadges();

      if (cardEl) cardEl.classList.add('is-correct');
      if (sideEl) sideEl.classList.add('is-round-winner');

      const hasWon = state.duelScores[playerNum] >= DUEL_TARGET_STARS;
      const pLabel = playerNum === 1 ? '1. Oyuncu' : '2. Oyuncu';
      window.MoliFX?.playCorrect(hasWon ? `🏆 ${pLabel} Şampiyon!` : `⭐ ${pLabel} +1 Yıldız!`);

      if (hasWon) {
        state.duelWinner = playerNum;
        window.MoliFX?.playWin();
        window.MoliFX?.confetti();
        state.nextTimer = setTimeout(() => {
          if (state.isOpen) {
            renderDuelVictoryOverlay();
            speakText(`Tebrikler! ${pLabel} beş yıldıza ulaştı ve yarışmayı kazandı!`);
          }
        }, 650);
      } else {
        speakText(`Aferin ${pLabel}!`);
        state.nextTimer = setTimeout(() => {
          if (state.isOpen && !state.duelWinner) {
            state.locked = false;
            loadQuestionForActiveTab();
          }
        }, 1000);
      }
    } else {
      window.MoliFX?.playWrong();
      state.duelLockedUntil[playerNum] = Date.now() + DUEL_LOCK_MS;
      if (cardEl) {
        cardEl.classList.remove('is-wrong');
        void cardEl.offsetWidth;
        cardEl.classList.add('is-wrong');
      }
      if (sideEl) sideEl.classList.add('is-locked');

      if (state.duelLockTimers[playerNum]) clearTimeout(state.duelLockTimers[playerNum]);
      state.duelLockTimers[playerNum] = setTimeout(() => {
        state.duelLockedUntil[playerNum] = 0;
        if (sideEl) sideEl.classList.remove('is-locked');
      }, DUEL_LOCK_MS);
    }
  }

  function renderDuelVictoryOverlay() {
    const overlay = document.getElementById('moliGrade1VictoryOverlay');
    if (!overlay) return;
    if (!state.duelWinner) {
      overlay.className = 'mg1-victory-overlay';
      overlay.innerHTML = '';
      return;
    }

    const isP1 = state.duelWinner === 1;
    overlay.className = 'mg1-victory-overlay is-open';
    overlay.innerHTML = `
      <div class="mg1-victory-card ${isP1 ? 'is-p1' : 'is-p2'}">
        <div class="mg1-victory-icon" aria-hidden="true">${isP1 ? '🔵🏆⭐' : '🟠🏆⭐'}</div>
        <h3 class="mg1-victory-title">${isP1 ? '🏆 1. OYUNCU (MAVİ) KAZANDI!' : '🏆 2. OYUNCU (TURUNCU) KAZANDI!'}</h3>
        <p class="mg1-victory-desc">Skor: <strong>🔵 ${state.duelScores[1]} – ${state.duelScores[2]} 🟠</strong></p>
        <div class="mg1-victory-actions">
          <button type="button" class="mg1-btn-replay" id="moliG1DuelReplayBtn">🔄 Tekrar Yarış</button>
          <button type="button" class="mg1-btn-exit" id="moliG1DuelExitBtn">✕ Kapat</button>
        </div>
      </div>
    `;
    document.getElementById('moliG1DuelReplayBtn').addEventListener('click', () => {
      state.duelScores = { 1: 0, 2: 0 };
      state.duelWinner = null;
      renderDuelVictoryOverlay();
      loadQuestionForActiveTab();
    });
    document.getElementById('moliG1DuelExitBtn').addEventListener('click', closeGrade1Game);
  }

  // =========================================================================
  // ✏️ ESKİ OKUMA-YAZMA OYUNLARINI TEK TIKLA BAŞLATMA & GERİ DÖNÜŞ TAKİBİ
  // =========================================================================
  function watchReturnFromLegacyGame() {
    if (state.returnObserver) {
      state.returnObserver.disconnect();
      state.returnObserver = null;
    }
    state.waitingLegacyReturn = true;
    const viewGame = document.getElementById('viewGame');
    const viewLobby = document.getElementById('viewLobby');
    if (!viewGame && !viewLobby) return;

    let sawGameActive = false;
    const checkState = () => {
      if (!state.waitingLegacyReturn) return;
      const isGameActive = viewGame && viewGame.classList.contains('active');
      if (isGameActive) {
        sawGameActive = true;
      } else if (sawGameActive) {
        state.waitingLegacyReturn = false;
        if (state.returnObserver) {
          state.returnObserver.disconnect();
          state.returnObserver = null;
        }
        // Eski oyundan çıkıldığında tekrar 1. Sınıf Oyun Merkezi'ne dön
        setTimeout(() => {
          openGrade1Game('reading_legacy');
        }, 120);
      }
    };

    state.returnObserver = new MutationObserver(checkState);
    if (viewGame) {
      state.returnObserver.observe(viewGame, { attributes: true, attributeFilter: ['class'] });
    }
    if (viewLobby) {
      state.returnObserver.observe(viewLobby, { attributes: true, attributeFilter: ['class'] });
    }
  }

  function launchLegacyReadingGame(gameMeta) {
    if (!gameMeta || !gameMeta.id) return;
    window.MoliFX?.playClick();

    // 1) #moli-grade1-modal penceresini geçici olarak gizle
    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.classList.remove('is-open');
    state.isOpen = false;
    stopVoice();

    // 2) Eski 1. Sınıf -> İlk Okuma Yazma bölümünü aç ve ilgili oyun kartını tetikle
    if (typeof window.selectGrade === 'function') {
      window.selectGrade(1);
    }

    setTimeout(() => {
      const frSubjectCard = document.querySelector('.subject-card[data-subject-id="firstreading"], [data-subject="firstreading"]');
      if (frSubjectCard) frSubjectCard.click();

      setTimeout(() => {
        if (gameMeta.isPrep) {
          const prepTab = document.querySelector('.maarif-group-tab[data-group-id="g0_prep"]');
          if (prepTab) prepTab.click();
        } else {
          const g1Tab = document.querySelector('.maarif-group-tab[data-group-id="g1"]');
          if (g1Tab && !g1Tab.classList.contains('active')) g1Tab.click();
          if (gameMeta.needsLetterN) {
            const letterNChip = document.querySelector('.maarif-letter-chip[data-letter="n"]');
            if (letterNChip) letterNChip.click();
          }
        }

        setTimeout(() => {
          const targetCard = document.querySelector(`.game-card[data-game-id="${gameMeta.id}"]`);
          if (targetCard) {
            watchReturnFromLegacyGame();
            targetCard.click();
          }
        }, 140);
      }, 140);
    }, 100);
  }

  function renderLegacyReadingHub(stage) {
    const audioHeader = document.getElementById('moliGrade1AudioHeader');
    if (audioHeader) audioHeader.style.display = 'none';

    stage.className = 'mg1-stage is-legacy-hub';
    stage.innerHTML = `
      <div class="mg1-legacy-hub-wrap">
        <div class="mg1-legacy-section-head">
          <h3>✏️ 1. Sınıf İlk Okuma-Yazma Oyunları (Orijinal MEB Maarif Etkinlikleri)</h3>
          <p>Bir karta dokun, oyun kendi orijinal mekaniği ve düello moduyla hemen başlasın!</p>
        </div>

        <div class="mg1-legacy-grid">
          ${LEGACY_READING_GAMES.map((g) => `
            <button type="button" class="mg1-legacy-card" data-legacy-game-id="${escapeHtml(g.id)}">
              <span class="mg1-legacy-badge">${escapeHtml(g.badge)}</span>
              ${build3DArt(g, 'is-legacy-icon')}
              <span class="mg1-legacy-title">${escapeHtml(g.title)}</span>
              <span class="mg1-legacy-desc">${escapeHtml(g.desc)}</span>
              <span class="mg1-legacy-play-pill">Hemen Oyna ▶</span>
            </button>
          `).join('')}
        </div>

        <div class="mg1-quick-reading-bar">
          <div class="mg1-quick-reading-title">⚡ Bağımsız 1. Sınıf Okuma Oyunlarına Hızlı Geçiş:</div>
          <div class="mg1-quick-reading-btns">
            <button type="button" class="mg1-quick-btn is-wheel" data-quick-open="wheel">🎡 Akıllı Çark (1. Sınıf Okuma)</button>
            <button type="button" class="mg1-quick-btn is-mendil" data-quick-open="mendil">🧣 Mendil Kapmaca (1. Sınıf Okuma)</button>
            <button type="button" class="mg1-quick-btn is-turbo" data-quick-open="turbo">🏎️ Turbo Otoban (1. Sınıf Okuma)</button>
            <button type="button" class="mg1-quick-btn is-path" data-quick-open="path">🐸 Zıpla &amp; Tamamla (1. Sınıf Okuma)</button>
          </div>
        </div>
      </div>
    `;

    stage.querySelectorAll('.mg1-legacy-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const gid = btn.getAttribute('data-legacy-game-id');
        const meta = LEGACY_READING_GAMES.find((x) => x.id === gid);
        if (meta) launchLegacyReadingGame(meta);
      });
    });

    stage.querySelectorAll('[data-quick-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-quick-open');
        window.MoliFX?.playClick();
        closeGrade1Game();
        if (target === 'wheel' && typeof window.openMoliSmartWheel === 'function') {
          window.openMoliSmartWheel('reading1');
        } else if (target === 'mendil' && typeof window.openMoliMendilGame === 'function') {
          window.openMoliMendilGame('reading1');
        } else if (target === 'turbo' && typeof window.openMoliTurboRacer === 'function') {
          window.openMoliTurboRacer('reading1');
        } else if (target === 'path' && typeof window.openMoliPathGame === 'function') {
          window.openMoliPathGame('reading1');
        }
      });
    });
  }

  function loadQuestionForActiveTab() {
    const stage = document.getElementById('moliGrade1Stage');
    const promptBanner = document.getElementById('moliGrade1PromptText');
    const audioHeader = document.getElementById('moliGrade1AudioHeader');
    if (!stage) return;

    if (state.nextTimer) {
      clearTimeout(state.nextTimer);
      state.nextTimer = null;
    }
    clearDuelLockTimers();
    state.locked = false;
    syncMebGroupBarVisibility();

    // En baştaki ✏️ Okuma-Yazma sekmesi seçiliyse eski okuma-yazma oyunları vitrinini göster
    if (state.activeTab === 'reading_legacy') {
      renderLegacyReadingHub(stage);
      return;
    }
    if (audioHeader) audioHeader.style.display = 'flex';

    const qData = generateQuestionData(state.activeTab);
    state.currentPromptText = qData.promptText;
    state.currentSpeakText = qData.speakText;

    if (promptBanner) {
      promptBanner.textContent = qData.promptText;
    }

    if (qData.isHeceBuilder) {
      renderSoloHeceBuilder(stage);
    } else if (state.mode === 'solo') {
      stage.className = 'mg1-stage is-solo-mode';
      stage.innerHTML = `
        ${qData.sharedTopHtml ? `<div class="mg1-shared-top">${qData.sharedTopHtml}</div>` : ''}
        ${renderOptionButtonsHtml(qData, 0)}
      `;
      stage.querySelectorAll('.mg1-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          handleSoloOptionClick(btn.getAttribute('data-correct') === '1', btn);
        });
      });
    } else {
      stage.className = 'mg1-stage is-duel-mode';
      stage.innerHTML = `
        ${qData.sharedTopHtml ? `<div class="mg1-shared-top">${qData.sharedTopHtml}</div>` : ''}
        <div class="mg1-duel-split">
          <section class="mg1-duel-side is-p1" id="moliG1DuelSide1">
            <div class="mg1-duel-head is-p1">
              <span>🔵 1. Oyuncu</span>
              <span class="mg1-duel-score-pill" id="moliG1DuelScore1">⭐ ${state.duelScores[1]} / ${DUEL_TARGET_STARS}</span>
            </div>
            <div class="mg1-duel-lock-msg">⏳ 1 sn bekle...</div>
            ${renderOptionButtonsHtml(qData, 1)}
          </section>

          <section class="mg1-duel-side is-p2" id="moliG1DuelSide2">
            <div class="mg1-duel-head is-p2">
              <span>🟠 2. Oyuncu</span>
              <span class="mg1-duel-score-pill" id="moliG1DuelScore2">⭐ ${state.duelScores[2]} / ${DUEL_TARGET_STARS}</span>
            </div>
            <div class="mg1-duel-lock-msg">⏳ 1 sn bekle...</div>
            ${renderOptionButtonsHtml(qData, 2)}
          </section>
        </div>
      `;

      stage.querySelectorAll('.mg1-card[data-player]').forEach((btn) => {
        let lastPtr = 0;
        const fire = () => {
          const pNum = parseInt(btn.getAttribute('data-player'), 10);
          handleDuelOptionClick(pNum, btn.getAttribute('data-correct') === '1', btn);
        };
        btn.addEventListener('pointerdown', (e) => {
          if (e.button && e.button !== 0) return;
          lastPtr = Date.now();
          fire();
        });
        btn.addEventListener('click', (e) => {
          if (Date.now() - lastPtr < 450) {
            e.preventDefault();
            return;
          }
          fire();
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

    document.querySelectorAll(`#${MODAL_ID} .mg1-mode-btn`).forEach((btn) => {
      const active = btn.getAttribute('data-mode') === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    updateStarsBar();
    window.MoliFX?.playClick();
    loadQuestionForActiveTab();
  }

  function switchActivityTab(tabId) {
    state.activeTab = tabId || 'hece';
    document.querySelectorAll(`#${MODAL_ID} .mg1-tab`).forEach((btn) => {
      const active = btn.getAttribute('data-tab') === state.activeTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    window.MoliFX?.playClick();
    loadQuestionForActiveTab();
  }

  function openLegacyGrade1List() {
    closeGrade1Game();
    if (typeof window.selectGrade === 'function') {
      window.selectGrade(1);
    }
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 99999;
        display: none;
        flex-direction: column;
        width: 100vw;
        height: 100dvh;
        max-height: 100dvh;
        background: linear-gradient(135deg, #EFF6FF 0%, #FEF3C7 48%, #ECFDF5 100%);
        color: #0F172A;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        overflow-y: auto;
        overflow-x: hidden;
        box-sizing: border-box;
        user-select: none;
        -webkit-user-select: none;
      }
      #${MODAL_ID}.is-open {
        display: flex;
        animation: mg1FadeIn 0.25s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes mg1FadeIn {
        0% { opacity: 0; transform: scale(0.96); }
        100% { opacity: 1; transform: scale(1); }
      }
      #${MODAL_ID} * { box-sizing: border-box; }

      /* Üst Bar */
      #${MODAL_ID} .mg1-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding: 9px 20px;
        background: rgba(255, 255, 255, 0.96);
        border-bottom: 4px solid #FB923C;
        box-shadow: 0 6px 20px rgba(15, 23, 42, 0.12);
        flex-shrink: 0;
      }
      #${MODAL_ID} .mg1-brand {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      #${MODAL_ID} .mg1-brand-icon {
        width: 44px;
        height: 44px;
        border-radius: 14px;
        background: linear-gradient(135deg, #F97316 0%, #EA580C 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.6rem;
        box-shadow: 0 5px 0 #9A3412;
      }
      #${MODAL_ID} .mg1-brand-title {
        margin: 0;
        font-size: clamp(1.08rem, 1.8vw, 1.45rem);
        color: #1E1B4B;
      }

      #${MODAL_ID} .mg1-mode-switch {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px;
        border-radius: 16px;
        background: #F1F5F9;
        border: 2px solid #CBD5E1;
      }
      #${MODAL_ID} .mg1-mode-btn {
        padding: 7px 14px;
        border-radius: 12px;
        border: 2px solid transparent;
        background: transparent;
        color: #475569;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.94rem;
        font-weight: 700;
        cursor: pointer;
      }
      #${MODAL_ID} .mg1-mode-btn.is-solo.is-active {
        background: linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%);
        color: #FFFFFF;
        box-shadow: 0 4px 0 #1D4ED8;
      }
      #${MODAL_ID} .mg1-mode-btn.is-duel.is-active {
        background: linear-gradient(135deg, #F97316 0%, #EA580C 100%);
        color: #FFFFFF;
        box-shadow: 0 4px 0 #9A3412;
      }

      #${MODAL_ID} .mg1-topbar-right {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      #${MODAL_ID} .mg1-stars-bar {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 14px;
        border-radius: 999px;
        background: #FEF9C3;
        border: 2.5px solid #F59E0B;
        color: #78350F;
        font-size: 0.94rem;
        font-weight: 800;
      }
      #${MODAL_ID} .mg1-legacy-btn {
        padding: 8px 13px;
        border-radius: 13px;
        border: 2px solid #CBD5E1;
        background: #F8FAFC;
        color: #334155;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.86rem;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 4px 0 #94A3B8;
      }
      #${MODAL_ID} .mg1-close-btn {
        background: linear-gradient(180deg, #FCA5A5 0%, #EF4444 100%);
        border: 2.5px solid #FFFFFF;
        box-shadow: 0 5px 0 #B91C1C;
        color: #FFFFFF;
        border-radius: 14px;
        padding: 8px 18px;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.98rem;
        font-weight: 700;
        cursor: pointer;
      }

      /* 5 Büyük Renkli Sekme */
      #${MODAL_ID} .mg1-tabs-bar {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: nowrap;
        overflow-x: auto;
        gap: 10px;
        padding: 8px 16px;
        flex-shrink: 0;
      }
      #${MODAL_ID} .mg1-tab {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 9px 16px;
        border-radius: 16px;
        border: 3px solid #FFFFFF;
        background: rgba(255, 255, 255, 0.94);
        color: #334155;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: clamp(0.9rem, 1.25vw, 1.06rem);
        font-weight: 700;
        white-space: nowrap;
        cursor: pointer;
        box-shadow: 0 6px 0 #CBD5E1, 0 10px 16px rgba(15, 23, 42, 0.1);
      }
      #${MODAL_ID} .mg1-tab.is-active {
        background: linear-gradient(135deg, #F97316 0%, #EC4899 100%);
        border-color: #FEF08A;
        color: #FFFFFF;
        box-shadow: 0 6px 0 #BE185D;
      }

      /* MEB 2 Satırlı Harf Grubu + Tekil Harf Seçici (Sadece Hece Kur sekmesinde görünür) */
      #${MODAL_ID} .mg1-meb-wrap {
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding: 4px 14px 6px;
        flex-shrink: 0;
      }
      #${MODAL_ID} .mg1-meb-bar,
      #${MODAL_ID} .mg1-single-letter-bar {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: nowrap;
        overflow-x: auto;
        gap: 6px;
      }
      #${MODAL_ID} .mg1-letter-label {
        font-size: 0.82rem;
        font-weight: 800;
        color: #475569;
        white-space: nowrap;
      }
      #${MODAL_ID} .mg1-meb-btn {
        padding: 5px 12px;
        border-radius: 999px;
        border: 2px solid #CBD5E1;
        background: #FFFFFF;
        color: #334155;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.82rem;
        font-weight: 700;
        white-space: nowrap;
        cursor: pointer;
      }
      #${MODAL_ID} .mg1-meb-btn.is-active {
        background: linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%);
        border-color: #BAE6FD;
        color: #FFFFFF;
      }
      #${MODAL_ID} .mg1-letter-btn {
        min-width: 38px;
        height: 32px;
        padding: 0 11px;
        border-radius: 10px;
        border: 2px solid #CBD5E1;
        border-bottom: 3.5px solid #94A3B8;
        background: #FFFFFF;
        color: #1E293B;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.92rem;
        font-weight: 800;
        white-space: nowrap;
        cursor: pointer;
      }
      #${MODAL_ID} .mg1-letter-btn.is-active {
        background: linear-gradient(135deg, #F97316 0%, #EA580C 100%);
        border-color: #FEF08A;
        border-bottom-color: #9A3412;
        color: #FFFFFF;
        box-shadow: 0 4px 10px rgba(234, 88, 12, 0.35);
      }

      /* Sesli Dinle & Yönerge */
      #${MODAL_ID} .mg1-audio-header {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 10px;
        padding: 4px 16px 6px;
        flex-shrink: 0;
      }
      #${MODAL_ID} .mg1-listen-btn {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 9px 22px;
        border-radius: 999px;
        border: 3.5px solid #FFFFFF;
        background: linear-gradient(180deg, #38BDF8 0%, #0284C7 100%);
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.1rem;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 6px 0 #0369A1;
      }
      #${MODAL_ID} .mg1-prompt-text {
        padding: 8px 18px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.94);
        border: 2.5px solid #BAE6FD;
        color: #0F172A;
        font-size: clamp(1rem, 1.65vw, 1.32rem);
        font-weight: 700;
      }

      /* Ana Sahne */
      #${MODAL_ID} .mg1-stage {
        flex: 1;
        min-height: 0;
        width: 100%;
        max-width: 1200px;
        margin: 0 auto;
        padding: 8px 18px 20px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 16px;
      }
      #${MODAL_ID} .mg1-stage.is-duel-mode {
        max-width: 1400px;
        justify-content: flex-start;
      }
      #${MODAL_ID} .mg1-shared-top {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      /* Hero / Hece Kur / Cümle / Matematik / Onluk / Hayat Bilgisi */
      #${MODAL_ID} .mg1-hero-card {
        width: 190px;
        height: 165px;
        border-radius: 28px;
        background: linear-gradient(180deg, #FFFFFF 0%, #FEF9C3 100%);
        border: 5px solid #FACC15;
        box-shadow: 0 9px 0 #CA8A04, 0 16px 28px rgba(15, 23, 42, 0.16);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      #${MODAL_ID} .mg1-hece-slots-row,
      #${MODAL_ID} .mg1-hece-blocks-row {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 14px;
      }
      #${MODAL_ID} .mg1-hece-slot {
        min-width: 118px;
        height: 76px;
        padding: 0 18px;
        border-radius: 20px;
        border: 4px dashed #94A3B8;
        background: rgba(255, 255, 255, 0.85);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 2.1rem;
        font-weight: 800;
        color: #64748B;
      }
      #${MODAL_ID} .mg1-hece-slot.is-filled {
        border-style: solid;
        border-color: #22C55E;
        background: linear-gradient(180deg, #DCFCE7 0%, #86EFAC 100%);
        color: #14532D;
        box-shadow: 0 6px 0 #15803D;
      }
      #${MODAL_ID} .mg1-hece-dash {
        font-size: 2rem;
        font-weight: 800;
        color: #64748B;
      }
      #${MODAL_ID} .mg1-hece-block {
        min-width: 120px;
        height: 82px;
        padding: 0 22px;
        border-radius: 22px;
        border: 4px solid #38BDF8;
        background: linear-gradient(180deg, #FFFFFF 0%, #E0F2FE 100%);
        color: #0369A1;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 2.1rem;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 8px 0 #0284C7, 0 14px 20px rgba(15, 23, 42, 0.16);
      }
      #${MODAL_ID} .mg1-hece-block.is-used {
        opacity: 0.35;
        transform: scale(0.92);
        cursor: default;
      }
      #${MODAL_ID} .mg1-hece-block.is-wrong {
        animation: mg1Shake 0.35s ease;
        border-color: #EF4444;
      }

      #${MODAL_ID} .mg1-sentence-banner {
        padding: 16px 32px;
        border-radius: 26px;
        background: linear-gradient(180deg, #FFFFFF 0%, #FEF9C3 100%);
        border: 5px solid #F59E0B;
        box-shadow: 0 8px 0 #B45309, 0 16px 28px rgba(15, 23, 42, 0.15);
        font-size: clamp(1.65rem, 3.2vw, 2.7rem);
        font-weight: 800;
        color: #0F172A;
        text-align: center;
      }

      #${MODAL_ID} .mg1-math-visual-box {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 12px;
        padding: 14px 22px;
        border-radius: 26px;
        background: rgba(255, 255, 255, 0.94);
        border: 4px solid #38BDF8;
        box-shadow: 0 8px 0 #0284C7;
        max-width: 960px;
      }
      #${MODAL_ID} .mg1-math-group {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 6px;
        max-width: 360px;
      }
      #${MODAL_ID} .mg1-math-op-sign {
        font-size: clamp(1.7rem, 3vw, 2.5rem);
        font-weight: 800;
        color: #0F172A;
        padding: 0 6px;
      }
      #${MODAL_ID} .mg1-sub-item {
        position: relative;
        display: inline-flex;
      }
      #${MODAL_ID} .mg1-sub-item.is-crossed {
        opacity: 0.48;
      }
      #${MODAL_ID} .mg1-sub-item.is-crossed::after {
        content: '✕';
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 2.6rem;
        font-weight: 900;
        color: #DC2626;
        text-shadow: 0 2px 4px #FFFFFF;
      }

      #${MODAL_ID} .mg1-tens-svg-wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        padding: 10px 20px;
        border-radius: 24px;
        background: rgba(255, 255, 255, 0.95);
        border: 4px solid #8B5CF6;
        box-shadow: 0 8px 0 #6D28D9;
      }
      #${MODAL_ID} .mg1-tens-svg {
        width: 210px;
        height: 136px;
      }
      #${MODAL_ID} .mg1-tens-legend {
        display: flex;
        gap: 14px;
        font-size: 0.96rem;
        font-weight: 800;
      }
      #${MODAL_ID} .mg1-seq-row {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 10px;
        padding: 14px 22px;
        border-radius: 24px;
        background: rgba(255, 255, 255, 0.95);
        border: 4px solid #10B981;
        box-shadow: 0 8px 0 #047857;
      }
      #${MODAL_ID} .mg1-seq-pill {
        min-width: 66px;
        height: 60px;
        padding: 0 12px;
        border-radius: 16px;
        background: #EFF6FF;
        border: 3px solid #60A5FA;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.8rem;
        font-weight: 800;
        color: #1E3A8A;
      }
      #${MODAL_ID} .mg1-seq-pill.is-missing {
        background: #FEF08A;
        border-color: #F59E0B;
        color: #9A3412;
      }
      #${MODAL_ID} .mg1-seq-arrow {
        font-size: 1.4rem;
        color: #64748B;
      }

      #${MODAL_ID} .mg1-life-hero {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 18px;
        padding: 16px 26px;
        border-radius: 28px;
        background: rgba(255, 255, 255, 0.95);
        border: 5px solid #22C55E;
        box-shadow: 0 9px 0 #15803D;
        max-width: 920px;
      }
      #${MODAL_ID} .mg1-life-statement {
        font-size: clamp(1.35rem, 2.4vw, 2rem);
        font-weight: 800;
        color: #0F172A;
        line-height: 1.25;
      }

      /* 3D Seçenek Kartları */
      #${MODAL_ID} .mg1-options-grid {
        width: 100%;
        display: grid;
        gap: 18px;
        align-items: stretch;
        flex: 1;
      }
      #${MODAL_ID} .mg1-options-grid.is-cols-2 { grid-template-columns: repeat(2, 1fr); max-width: 820px; }
      #${MODAL_ID} .mg1-options-grid.is-cols-3 { grid-template-columns: repeat(3, 1fr); max-width: 1040px; }
      #${MODAL_ID} .mg1-options-grid.is-duel-cols-2 { grid-template-columns: repeat(2, 1fr); gap: 10px; }
      #${MODAL_ID} .mg1-options-grid.is-duel-cols-3 { grid-template-columns: repeat(3, 1fr); gap: 10px; }

      #${MODAL_ID} .mg1-card {
        min-height: 165px;
        padding: 16px;
        border-radius: 26px;
        border: 5px solid #A78BFA;
        background: linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%);
        box-shadow: 0 9px 0 #7C3AED, 0 16px 24px rgba(15, 23, 42, 0.16);
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        touch-action: manipulation;
        transition: transform 0.12s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.12s ease;
      }
      #${MODAL_ID} .is-duel-mode .mg1-card {
        min-height: 130px;
        padding: 10px;
        border-radius: 20px;
      }
      #${MODAL_ID} .mg1-card:active {
        transform: translateY(4px) !important;
      }
      #${MODAL_ID} .mg1-card.is-true-btn {
        background: linear-gradient(180deg, #ECFDF5 0%, #86EFAC 100%);
        border-color: #22C55E;
        box-shadow: 0 9px 0 #15803D;
      }
      #${MODAL_ID} .mg1-card.is-false-btn {
        background: linear-gradient(180deg, #FEF2F2 0%, #FCA5A5 100%);
        border-color: #EF4444;
        box-shadow: 0 9px 0 #B91C1C;
      }
      #${MODAL_ID} .mg1-tf-label {
        font-size: clamp(1.5rem, 2.8vw, 2.3rem);
        font-weight: 800;
        color: #0F172A;
      }
      #${MODAL_ID} .mg1-card.is-correct {
        background: linear-gradient(145deg, #FEFCE8 0%, #DCFCE7 48%, #4ADE80 100%) !important;
        border-color: #22C55E !important;
        box-shadow: 0 9px 0 #15803D, 0 0 0 5px rgba(250, 204, 21, 0.65) !important;
        transform: scale(1.05);
      }
      #${MODAL_ID} .mg1-card.is-wrong {
        animation: mg1Shake 0.38s ease;
        border-color: #F59E0B !important;
      }
      @keyframes mg1Shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-8px); }
        50% { transform: translateX(8px); }
        75% { transform: translateX(-5px); }
      }

      #${MODAL_ID} .mg1-big-number {
        font-size: clamp(2.8rem, 4.8vw, 4.4rem);
        font-weight: 800;
        color: #1E1B4B;
      }
      #${MODAL_ID} .mg1-syllable-chip {
        font-size: clamp(1.25rem, 2.2vw, 1.9rem);
        font-weight: 800;
        color: #1E3A8A;
      }
      #${MODAL_ID} .mg1-card-caption {
        font-size: 1.08rem;
        font-weight: 800;
        color: #334155;
      }

      /* 3D Görseller */
      #${MODAL_ID} .mg1-art-box {
        display: flex;
        align-items: center;
        justify-content: center;
      }
      #${MODAL_ID} .mg1-art-img {
        width: 118px;
        height: 118px;
        object-fit: contain;
        filter: drop-shadow(0 8px 12px rgba(15, 23, 42, 0.24));
      }
      #${MODAL_ID} .mg1-emoji-fallback {
        font-size: 4.5rem;
        line-height: 1;
        filter: drop-shadow(0 8px 10px rgba(0, 0, 0, 0.3));
      }
      #${MODAL_ID} .mg1-art-box.is-math-item .mg1-art-img {
        width: 54px;
        height: 54px;
      }
      #${MODAL_ID} .mg1-art-box.is-math-item .mg1-emoji-fallback {
        font-size: 2.5rem;
      }
      #${MODAL_ID} .mg1-art-box.is-life .mg1-art-img {
        width: 100px;
        height: 100px;
      }
      #${MODAL_ID} .is-duel-mode .mg1-art-img {
        width: 84px;
        height: 84px;
      }

      /* 2 Kişilik Split-Screen Düello */
      #${MODAL_ID} .mg1-duel-split {
        flex: 1;
        width: 100%;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
        align-items: stretch;
      }
      #${MODAL_ID} .mg1-duel-side {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 14px;
        border-radius: 26px;
        border: 4px solid;
      }
      #${MODAL_ID} .mg1-duel-side.is-p1 {
        background: rgba(224, 242, 254, 0.9);
        border-color: #38BDF8;
      }
      #${MODAL_ID} .mg1-duel-side.is-p2 {
        background: rgba(255, 237, 213, 0.9);
        border-color: #FB923C;
      }
      #${MODAL_ID} .mg1-duel-side.is-round-winner {
        background: #DCFCE7 !important;
        border-color: #22C55E !important;
      }
      #${MODAL_ID} .mg1-duel-side.is-locked {
        opacity: 0.62;
      }
      #${MODAL_ID} .mg1-duel-lock-msg {
        display: none;
        position: absolute;
        top: 14px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 8;
        padding: 5px 14px;
        border-radius: 999px;
        background: #EF4444;
        color: #FFFFFF;
        font-size: 0.88rem;
        font-weight: 800;
      }
      #${MODAL_ID} .mg1-duel-side.is-locked .mg1-duel-lock-msg {
        display: inline-block;
      }
      #${MODAL_ID} .mg1-duel-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 9px 15px;
        border-radius: 16px;
        color: #FFFFFF;
        font-size: 1.15rem;
        font-weight: 700;
      }
      #${MODAL_ID} .mg1-duel-head.is-p1 { background: linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%); box-shadow: 0 5px 0 #1D4ED8; }
      #${MODAL_ID} .mg1-duel-head.is-p2 { background: linear-gradient(135deg, #F97316 0%, #EA580C 100%); box-shadow: 0 5px 0 #9A3412; }
      #${MODAL_ID} .mg1-duel-score-pill {
        padding: 4px 12px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.95);
        color: #0F172A;
        font-size: 1rem;
        font-weight: 800;
      }

      /* Zafer Overlay */
      #${MODAL_ID} .mg1-victory-overlay {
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
      #${MODAL_ID} .mg1-victory-overlay.is-open { display: flex; }
      #${MODAL_ID} .mg1-victory-card {
        width: 100%;
        max-width: 500px;
        background: #FFFFFF;
        border: 6px solid #22C55E;
        box-shadow: 0 12px 0 #15803D, 0 28px 65px rgba(0, 0, 0, 0.45);
        border-radius: 30px;
        padding: 30px 24px;
        text-align: center;
      }
      #${MODAL_ID} .mg1-victory-icon { font-size: 4rem; margin-bottom: 8px; }
      #${MODAL_ID} .mg1-victory-title { margin: 0 0 10px; font-size: 1.8rem; color: #0F172A; }
      #${MODAL_ID} .mg1-victory-desc { margin: 0 0 20px; font-size: 1.1rem; color: #475569; }
      #${MODAL_ID} .mg1-victory-actions { display: grid; grid-template-columns: 1.4fr 1fr; gap: 12px; }
      #${MODAL_ID} .mg1-btn-replay {
        padding: 14px;
        border-radius: 16px;
        border: 3px solid #FFFFFF;
        background: linear-gradient(180deg, #22C55E 0%, #16A34A 100%);
        box-shadow: 0 6px 0 #15803D;
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.12rem;
        font-weight: 700;
        cursor: pointer;
      }
      #${MODAL_ID} .mg1-btn-exit {
        padding: 14px;
        border-radius: 16px;
        border: 3px solid #CBD5E1;
        background: #F8FAFC;
        box-shadow: 0 6px 0 #94A3B8;
        color: #334155;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 1.06rem;
        font-weight: 700;
        cursor: pointer;
      }

      /* ✏️ ESKİ OKUMA-YAZMA OYUNLARI VİTRİNİ & HIZLI GEÇİŞ */
      #${MODAL_ID} .mg1-stage.is-legacy-hub {
        justify-content: flex-start;
        max-width: 1320px;
      }
      #${MODAL_ID} .mg1-legacy-hub-wrap {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      #${MODAL_ID} .mg1-legacy-section-head {
        text-align: center;
      }
      #${MODAL_ID} .mg1-legacy-section-head h3 {
        margin: 0 0 4px;
        font-size: clamp(1.2rem, 2vw, 1.65rem);
        color: #1E1B4B;
      }
      #${MODAL_ID} .mg1-legacy-section-head p {
        margin: 0;
        font-size: 0.96rem;
        font-weight: 700;
        color: #475569;
      }
      #${MODAL_ID} .mg1-legacy-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
        gap: 16px;
      }
      #${MODAL_ID} .mg1-legacy-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 8px;
        padding: 16px 14px;
        border-radius: 24px;
        border: 4px solid #38BDF8;
        background: linear-gradient(180deg, #FFFFFF 0%, #F0F9FF 100%);
        box-shadow: 0 8px 0 #0284C7, 0 14px 22px rgba(15, 23, 42, 0.14);
        cursor: pointer;
        touch-action: manipulation;
        transition: transform 0.13s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.13s ease;
      }
      #${MODAL_ID} .mg1-legacy-card:hover {
        transform: translateY(-4px) scale(1.02);
      }
      #${MODAL_ID} .mg1-legacy-card:active {
        transform: translateY(4px) !important;
        box-shadow: 0 3px 0 #0284C7 !important;
      }
      #${MODAL_ID} .mg1-legacy-badge {
        padding: 3px 11px;
        border-radius: 999px;
        background: #FEF3C7;
        color: #92400E;
        font-size: 0.78rem;
        font-weight: 800;
      }
      #${MODAL_ID} .mg1-art-box.is-legacy-icon .mg1-art-img {
        width: 80px;
        height: 80px;
      }
      #${MODAL_ID} .mg1-art-box.is-legacy-icon .mg1-emoji-fallback {
        font-size: 3.4rem;
      }
      #${MODAL_ID} .mg1-legacy-title {
        font-size: 1.08rem;
        font-weight: 800;
        color: #0F172A;
      }
      #${MODAL_ID} .mg1-legacy-desc {
        font-size: 0.84rem;
        font-weight: 700;
        color: #475569;
        line-height: 1.3;
      }
      #${MODAL_ID} .mg1-legacy-play-pill {
        margin-top: auto;
        padding: 6px 16px;
        border-radius: 999px;
        background: linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%);
        color: #FFFFFF;
        font-size: 0.86rem;
        font-weight: 800;
      }

      #${MODAL_ID} .mg1-quick-reading-bar {
        padding: 14px 18px;
        border-radius: 22px;
        background: rgba(255, 255, 255, 0.94);
        border: 3px solid #FDE047;
        box-shadow: 0 6px 0 #CA8A04;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
      }
      #${MODAL_ID} .mg1-quick-reading-title {
        font-size: 1rem;
        font-weight: 800;
        color: #78350F;
      }
      #${MODAL_ID} .mg1-quick-reading-btns {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 10px;
      }
      #${MODAL_ID} .mg1-quick-btn {
        padding: 10px 16px;
        border-radius: 15px;
        border: 3px solid #FFFFFF;
        color: #FFFFFF;
        font-family: 'Fredoka', 'Nunito', sans-serif;
        font-size: 0.94rem;
        font-weight: 700;
        cursor: pointer;
        touch-action: manipulation;
      }
      #${MODAL_ID} .mg1-quick-btn.is-wheel { background: linear-gradient(135deg, #F59E0B, #EA580C); box-shadow: 0 5px 0 #9A3412; }
      #${MODAL_ID} .mg1-quick-btn.is-mendil { background: linear-gradient(135deg, #10B981, #059669); box-shadow: 0 5px 0 #065F46; }
      #${MODAL_ID} .mg1-quick-btn.is-turbo { background: linear-gradient(135deg, #EF4444, #DC2626); box-shadow: 0 5px 0 #991B1B; }
      #${MODAL_ID} .mg1-quick-btn.is-path { background: linear-gradient(135deg, #8B5CF6, #6D28D9); box-shadow: 0 5px 0 #4C1D95; }

      @media (max-width: 768px) {
        #${MODAL_ID} .mg1-topbar { padding: 7px 10px; }
        #${MODAL_ID} .mg1-tabs-bar,
        #${MODAL_ID} .mg1-meb-bar { justify-content: flex-start; }
        #${MODAL_ID} .mg1-duel-split { grid-template-columns: 1fr; }
        #${MODAL_ID} .mg1-life-hero { flex-direction: column; text-align: center; }
        #${MODAL_ID} .mg1-card { min-height: 125px; padding: 10px; }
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
    modal.setAttribute('aria-label', '1. Sınıf Oyun Merkezi');

    const tabsHtml = ACTIVITIES.map((act) => `
      <button type="button"
              class="mg1-tab ${act.id === state.activeTab ? 'is-active' : ''}"
              role="tab"
              data-tab="${act.id}"
              aria-selected="${act.id === state.activeTab ? 'true' : 'false'}">
        <span aria-hidden="true">${act.icon}</span>
        <span>${escapeHtml(act.label)}</span>
      </button>
    `).join('');

    const mebBtnsHtml = MEB_GROUPS.map((g) => `
      <button type="button"
              class="mg1-meb-btn ${g.id === state.activeMebGroup ? 'is-active' : ''}"
              data-meb-group="${g.id}">
        ${escapeHtml(g.label)}
      </button>
    `).join('');

    modal.innerHTML = `
      <header class="mg1-topbar">
        <div class="mg1-brand">
          <div class="mg1-brand-icon" aria-hidden="true">🎒</div>
          <h2 class="mg1-brand-title">🎒 1. Sınıf Oyun Merkezi</h2>
        </div>

        <div class="mg1-mode-switch" role="group" aria-label="Oyun Modu">
          <button type="button" class="mg1-mode-btn is-solo is-active" data-mode="solo" aria-pressed="true">👤 Tek Kişilik</button>
          <button type="button" class="mg1-mode-btn is-duel" data-mode="duel" aria-pressed="false">⚔️ 2 Kişilik Düello</button>
        </div>

        <div class="mg1-topbar-right">
          <div class="mg1-stars-bar" id="moliGrade1StarsBar"><span>✨</span><strong>0 Yıldız</strong></div>
          <button type="button" class="mg1-legacy-btn" id="moliGrade1LegacyBtn" title="Eski 1. Sınıf Ders Listesini Aç">📂 Eski Ders Listesi</button>
          <button type="button" class="mg1-close-btn" id="moliGrade1CloseBtn">✕ Kapat</button>
        </div>
      </header>

      <nav class="mg1-tabs-bar" role="tablist" aria-label="1. Sınıf Etkinlikleri">
        ${tabsHtml}
      </nav>

      <div class="mg1-meb-wrap" id="moliGrade1MebWrap">
        <div class="mg1-meb-bar" id="moliGrade1MebBar" role="toolbar" aria-label="MEB Harf Grubu Seçici">
          ${mebBtnsHtml}
        </div>
        <div class="mg1-single-letter-bar" id="moliGrade1SingleLetterBar" role="toolbar" aria-label="Tekil Harf Seçici"></div>
      </div>

      <div class="mg1-audio-header" id="moliGrade1AudioHeader">
        <button type="button" class="mg1-listen-btn" id="moliGrade1ListenBtn">
          <span aria-hidden="true">🔊</span>
          <span>Tekrar Dinle</span>
        </button>
        <div class="mg1-prompt-text" id="moliGrade1PromptText">🧩 Hazır mısın?</div>
      </div>

      <main class="mg1-stage" id="moliGrade1Stage" aria-live="polite"></main>

      <div class="mg1-victory-overlay" id="moliGrade1VictoryOverlay" aria-live="polite"></div>
    `;

    document.body.appendChild(modal);

    document.getElementById('moliGrade1CloseBtn').addEventListener('click', closeGrade1Game);
    document.getElementById('moliGrade1LegacyBtn').addEventListener('click', openLegacyGrade1List);
    document.getElementById('moliGrade1ListenBtn').addEventListener('click', () => {
      speakText(state.currentSpeakText);
    });

    modal.querySelectorAll('.mg1-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchMode(btn.getAttribute('data-mode')));
    });

    modal.querySelectorAll('.mg1-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchActivityTab(btn.getAttribute('data-tab')));
    });

    modal.querySelectorAll('.mg1-meb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeMebGroup = btn.getAttribute('data-meb-group') || 'g2';
        state.activeMebLetter = 'ALL';
        window.MoliFX?.playClick();
        loadQuestionForActiveTab();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.isOpen) {
        closeGrade1Game();
      }
    });
  }

  function openGrade1Game(initialTab) {
    buildModal();
    state.isOpen = true;
    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.classList.add('is-open');
    updateStarsBar();
    switchActivityTab(initialTab || state.activeTab || 'reading_legacy');
  }

  function closeGrade1Game() {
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

  window.openMoliGrade1Game = openGrade1Game;
  window.closeMoliGrade1Game = closeGrade1Game;

  function injectShowcaseCardAndBindGrade1() {
    const arcadeGrid = document.querySelector('#arcadeHubSection .arcade-games-grid');
    if (arcadeGrid && !document.getElementById('arcadeCardGrade1Game')) {
      const card = document.createElement('div');
      card.className = 'arcade-game-card theme-tug';
      card.id = 'arcadeCardGrade1Game';
      card.setAttribute('data-open-moli-grade1', '1');
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.innerHTML = `
        <div class="arcade-card-hero-banner banner-tug" aria-hidden="true" style="background:linear-gradient(135deg,#F97316 0%,#F59E0B 50%,#EC4899 100%);">
          <div class="banner-scene scene-wheel">
            <div class="mini-wheel-wrap">
              <span class="mini-wheel-icon">🎒</span>
              <span class="mini-gift-icon">🧩</span>
            </div>
            <span class="badge-blinking-new">🎒 1. SINIF</span>
          </div>
        </div>
        <div class="arcade-card-top">
          <span class="arcade-card-tag">🎒 1. Sınıf &amp; ⚔️ Düello</span>
          <span class="arcade-card-chip chip-orange">✨ 5 Etkinlik</span>
        </div>
        <h3 class="arcade-card-title">🎒 1. Sınıf Oyun Merkezi</h3>
        <p class="arcade-card-desc">Hece Kur (MEB 5 Grup), Mini Cümle, Toplama-Çıkarma, Onluk &amp; Ritmik Sayma ve Hayat Bilgisi — tek kişi veya 2 kişilik düello!</p>
        <div class="arcade-card-badges">
          <span>🧩 MEB 29 Harf Uyumlu</span>
          <span>⚔️ 2 Kişilik Split-Screen</span>
        </div>
        <button class="arcade-card-play-btn" type="button">Oyunlara Gir ›</button>
      `;
      const preCard = document.getElementById('arcadeCardPreschoolGame');
      if (preCard && preCard.nextSibling) {
        arcadeGrid.insertBefore(card, preCard.nextSibling);
      } else {
        arcadeGrid.insertBefore(card, arcadeGrid.firstChild);
      }
    }

    document.querySelectorAll('[data-open-moli-grade1], #arcadeCardGrade1Game').forEach((el) => {
      if (el.dataset.moliGrade1Bound) return;
      el.dataset.moliGrade1Bound = '1';
      el.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openGrade1Game();
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          openGrade1Game();
        }
      });
    });

    // Ana sayfadaki ve yan menüdeki "1. Sınıf" kartlarını (data-grade="1") 1. Sınıf Oyun Merkezine bağla
    document.querySelectorAll('.stage-grade-card[data-grade="1"], #chipGrade1').forEach((el) => {
      if (el.dataset.moliGrade1CardBound) return;
      el.dataset.moliGrade1CardBound = '1';
      el.addEventListener(
        'click',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === 'function') {
            e.stopImmediatePropagation();
          }
          openGrade1Game();
        },
        true
      );
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectShowcaseCardAndBindGrade1);
  } else {
    injectShowcaseCardAndBindGrade1();
  }
})();
