/**
 * ==========================================================================
 * MOLI METIN NORMALIZASYON KATMANI (moli-text-normalizer.js)
 *
 * Uc ayri, birbirinden yalitilmis normalizasyon hatti saglar:
 *  1) Turkce & Matematik (mode: 'tr' | 'math')
 *     - NFC Unicode, emoji/HTML temizligi, buyuk harf -> Turkce kucuk harf
 *     - Sayilar, sira sayilari, ulestirme, ondalik, saat, kesme ekleri
 *     - Dort islem, kesirler, yuzde, boyut (2x2), karsilastirma, oruntu dizisi
 *     - Birimler (TL, kr, cm, kg...) ve dogal noktalama duraklari
 *  2) Ilk Okuma Yazma / Fonetik (mode: 'phonics')
 *     - Ses temelli harf sesleri (a -> aaa, k -> ke, g_yumusak -> yumusak ge)
 *     - Hece ayirimi ve kucuk harf acik/kapali hece korumasi
 *  3) Ingilizce Telaffuz (mode: 'en')
 *     - Daraltmalari (I'm, don't, what's...) korur, Turkce kurallara karismaz
 *
 * Not: EMA Lightning anahtar hesaplamasini bozmaz; yalnizca seslendirme
 * (ozellikle cihaz TTS) oncesi metni dogal konusma diline hazirlar.
 * ==========================================================================
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.MoliTextNormalizer = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  const TR_ONES = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
  const TR_TENS = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
  const TR_SCALES = ['', 'bin', 'milyon', 'milyar', 'trilyon'];

  const TR_ORDINAL_STEMS = {
    'sıfır': 'sıfırıncı',
    'bir': 'birinci',
    'iki': 'ikinci',
    'üç': 'üçüncü',
    'dört': 'dördüncü',
    'beş': 'beşinci',
    'altı': 'altıncı',
    'yedi': 'yedinci',
    'sekiz': 'sekizinci',
    'dokuz': 'dokuzuncu',
    'on': 'onuncu',
    'yirmi': 'yirminci',
    'otuz': 'otuzuncu',
    'kırk': 'kırkıncı',
    'elli': 'ellinci',
    'altmış': 'altmışıncı',
    'yetmiş': 'yetmişinci',
    'seksen': 'sekseninci',
    'doksan': 'doksanıncı',
    'yüz': 'yüzüncü',
    'bin': 'bininci',
    'milyon': 'milyonuncu',
    'milyar': 'milyarıncı',
    'trilyon': 'trilyonuncu'
  };

  const TR_DISTRIBUTIVE_LAST = {
    'bir': 'birer',
    'iki': 'ikişer',
    'üç': 'üçer',
    'dört': 'dörder',
    'beş': 'beşer',
    'altı': 'altışar',
    'yedi': 'yedişer',
    'sekiz': 'sekizer',
    'dokuz': 'dokuzar',
    'on': 'onar',
    'yirmi': 'yirmişer',
    'otuz': 'otuzar',
    'kırk': 'kırkar',
    'elli': 'ellişer',
    'altmış': 'altmışar',
    'yetmiş': 'yetmişer',
    'seksen': 'seksener',
    'doksan': 'doksanar',
    'yüz': 'yüzer',
    'bin': 'biner'
  };

  // ---------------------------------------------------------------------
  // ILK OKUMA YAZMA: HARF ADI ile HARF SESI AYRIMI (Ses Temelli Cumle Yontemi)
  //  - Harf ADI (alfabe / "K harfi" baglami): a, be, ce, ke ...
  //  - Harf SESI ("K sesi", tek harf kartlari, balon/kutu geri bildirimi):
  //      * Unluler uzatilir: aaa, eee ...
  //      * Surekli unsuzler uzatilir (unlu eklenmez): mmm, sss, şşş ...
  //      * Patlamali unsuzler (b, c, ç, d, g, k, p, t) ve h, j, y tek basina unlusuz
  //        seslendirilemedigi icin harf adiyla ("ke") DEGIL, tanidik bir kelimenin ilk sesi
  //        olarak verilir: "kedi kelimesinin ilk sesi".
  //      * ğ'nin tek basina sesi yoktur; "yumuşak ge" olarak kalir.
  // ---------------------------------------------------------------------
  const LETTER_NAME_MAP = {
    'a': 'a', 'e': 'e', 'ı': 'ı', 'i': 'i', 'o': 'o', 'ö': 'ö', 'u': 'u', 'ü': 'ü',
    'b': 'be', 'c': 'ce', 'ç': 'çe', 'd': 'de', 'f': 'fe', 'g': 'ge', 'ğ': 'yumuşak ge',
    'h': 'he', 'j': 'je', 'k': 'ke', 'l': 'le', 'm': 'me', 'n': 'ne', 'p': 'pe',
    'r': 're', 's': 'se', 'ş': 'şe', 't': 'te', 'v': 've', 'y': 'ye', 'z': 'ze'
  };

  const SUSTAINED_SOUND_MAP = {
    'a': 'aaa', 'e': 'eee', 'ı': 'ııı', 'i': 'iii', 'o': 'ooo', 'ö': 'ööö', 'u': 'uuu', 'ü': 'üüü',
    'm': 'mmm', 'n': 'nnn', 'l': 'lll', 'r': 'rrr', 's': 'sss', 'ş': 'şşş', 'z': 'zzz',
    'f': 'fff', 'v': 'vvv', 'ğ': 'yumuşak ge'
  };

  const LETTER_SOUND_ANCHOR_MAP = {
    'b': 'balık', 'c': 'ceviz', 'ç': 'çiçek', 'd': 'dede', 'g': 'göz', 'h': 'horoz',
    'j': 'jöle', 'k': 'kedi', 'p': 'pasta', 't': 'top', 'y': 'yol'
  };

  const TURKISH_VOWELS = 'aeıioöuü';

  // Geriye donuk uyumluluk: eski API adi (harf SESI karsiligi; tek kelimelik bicim)
  const PHONICS_LETTER_MAP = (function () {
    const out = {};
    Object.keys(LETTER_NAME_MAP).forEach((ch) => {
      out[ch] = SUSTAINED_SOUND_MAP[ch] || (LETTER_SOUND_ANCHOR_MAP[ch] + ' kelimesinin ilk sesi');
    });
    return out;
  })();

  const LETTER_NAME_TO_CHAR = (function () {
    const out = {};
    Object.keys(LETTER_NAME_MAP).forEach((ch) => {
      if (TURKISH_VOWELS.indexOf(ch) === -1) out[LETTER_NAME_MAP[ch]] = ch;
    });
    return out;
  })();

  function getLetterName(ch) {
    const l = String(ch || '').toLocaleLowerCase('tr-TR');
    return LETTER_NAME_MAP[l] || l;
  }

  // sesWord: "sesi", "sesini", "sesiyle"... (yoksa tek basina ses)
  function getLetterSoundPhrase(ch, sesWord) {
    const l = String(ch || '').toLocaleLowerCase('tr-TR');
    if (SUSTAINED_SOUND_MAP[l]) {
      return sesWord ? (SUSTAINED_SOUND_MAP[l] + ' ' + sesWord) : SUSTAINED_SOUND_MAP[l];
    }
    if (LETTER_SOUND_ANCHOR_MAP[l]) {
      return LETTER_SOUND_ANCHOR_MAP[l] + ' kelimesinin ilk ' + (sesWord || 'sesi');
    }
    return sesWord ? (l + ' ' + sesWord) : l;
  }

  function isConsonantLetter(ch) {
    const l = String(ch || '').toLocaleLowerCase('tr-TR');
    return Boolean(LETTER_NAME_MAP[l]) && TURKISH_VOWELS.indexOf(l) === -1;
  }

  const ROMAN_RE = /^(?=[IVXLCDM]+$)M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})$/;

  function toNFC(text) {
    const raw = text == null ? '' : String(text);
    try {
      return raw.normalize('NFC');
    } catch (e) {
      return raw;
    }
  }

  function stripEmojisAndHtml(text) {
    let s = toNFC(text);
    s = s.replace(/<[^>]*>/g, ' ');
    // Dekoratif oklar
    s = s.replace(/->|=>|➔|➡️?|→|←|⬆|⬇/g, ' ');
    // Emojiler, varyasyon seciciler, zero-width karakterler
    try {
      s = s.replace(/\p{Extended_Pictographic}/gu, ' ');
    } catch (e) {}
    s = s
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}]/gu, ' ')
      .replace(/[\uFE00-\uFE0F\u200B-\u200F\u202A-\u202E]/g, '');
    return s;
  }

  function threeDigitToTurkish(num) {
    const n = Math.floor(num);
    if (n === 0) return '';
    const h = Math.floor(n / 100);
    const t = Math.floor((n % 100) / 10);
    const o = n % 10;
    const parts = [];
    if (h === 1) parts.push('yüz');
    else if (h > 1) parts.push(TR_ONES[h] + ' yüz');
    if (t > 0) parts.push(TR_TENS[t]);
    if (o > 0) parts.push(TR_ONES[o]);
    return parts.join(' ');
  }

  function numberToTurkishWords(value) {
    const str = String(value == null ? '' : value).trim();
    if (!str) return '';

    if (str.startsWith('-')) {
      const rest = str.slice(1);
      if (/^\d+$/.test(rest)) {
        return 'eksi ' + numberToTurkishWords(rest);
      }
    }

    const clean = str.replace(/\./g, '');
    if (!/^\d+$/.test(clean)) return str;

    // 007 -> "sıfır yedi" gibi baştaki sıfırları koruma gereği yoksa standart tamsayı
    const num = Number(clean);
    if (!Number.isFinite(num)) return str;
    if (num === 0) return 'sıfır';
    if (num > 999999999999999) return clean.split('').map(d => numberToTurkishWords(d)).join(' ');

    const groups = [];
    let rem = num;
    while (rem > 0) {
      groups.push(rem % 1000);
      rem = Math.floor(rem / 1000);
    }

    const parts = [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const g = groups[i];
      if (g === 0) continue;
      if (i === 1 && g === 1) {
        parts.push('bin');
      } else {
        const w = threeDigitToTurkish(g);
        if (TR_SCALES[i]) {
          parts.push(w + ' ' + TR_SCALES[i]);
        } else {
          parts.push(w);
        }
      }
    }
    return parts.join(' ');
  }

  function numberToOrdinalTurkish(numStr) {
    const words = numberToTurkishWords(numStr);
    if (!words) return numStr;
    const parts = words.split(' ');
    const last = parts[parts.length - 1];
    parts[parts.length - 1] = TR_ORDINAL_STEMS[last] || (last + 'inci');
    return parts.join(' ');
  }

  function numberToDistributiveTurkish(numStr) {
    const words = numberToTurkishWords(numStr);
    if (!words) return numStr;
    const parts = words.split(' ');
    const last = parts[parts.length - 1];
    if (TR_DISTRIBUTIVE_LAST[last]) {
      parts[parts.length - 1] = TR_DISTRIBUTIVE_LAST[last];
      return parts.join(' ');
    }
    const endsVowel = /[aeıioöuü]$/i.test(last);
    const backVowel = /[aıou][^aeıioöuü]*$/i.test(last);
    return parts.slice(0, -1).concat([last + (endsVowel ? 'ş' : '') + (backVowel ? 'ar' : 'er')]).join(' ');
  }

  function toLocativeTurkish(word) {
    const s = String(word || '').trim();
    if (!s) return s;
    const lastChar = s.charAt(s.length - 1);
    const hardConsonant = /[fstkçşhp]/i.test(lastChar);
    const vowels = s.match(/[aeıioöuü]/gi);
    const lastVowel = vowels ? vowels[vowels.length - 1].toLocaleLowerCase('tr-TR') : 'e';
    const isBack = /[aıou]/.test(lastVowel);
    const consonant = hardConsonant ? 't' : 'd';
    const vowel = isBack ? 'a' : 'e';
    return s + consonant + vowel;
  }

  function applyNumberSuffix(numWords, rawSuffix) {
    const suffix = String(rawSuffix || '').toLocaleLowerCase('tr-TR');
    if (!suffix) return numWords;
    // Yumusama: dort -> dordu / dorde / dordun / dorduncu (ama dortte sert kalir)
    let stem = numWords;
    if (/(?:^|\s)dört$/.test(stem) && /^[aeıioöuü]/.test(suffix)) {
      stem = stem.replace(/dört$/, 'dörd');
    }
    return stem + suffix;
  }

  function applyFractionSuffix(phrase, rawSuffix) {
    const suffix = String(rawSuffix || '').toLocaleLowerCase('tr-TR');
    if (!suffix) return phrase;
    const words = phrase.split(' ');
    const last = words[words.length - 1];
    const vowels = last.match(/[aeıioöuü]/g);
    const lastVowel = vowels ? vowels[vowels.length - 1] : 'i';
    const endsWithVowel = /[aeıioöuü]$/.test(last);

    const possessiveMap = {
      'a': 'sı', 'ı': 'sı',
      'e': 'si', 'i': 'si',
      'o': 'su', 'u': 'su',
      'ö': 'sü', 'ü': 'sü'
    };
    const possessiveConsonantMap = {
      'a': 'ı', 'ı': 'ı',
      'e': 'i', 'i': 'i',
      'o': 'u', 'u': 'u',
      'ö': 'ü', 'ü': 'ü'
    };

    // 3. tekil iyelik ekleri (1/4'u -> dortte biri, 1/6'si -> altida biri, 3/4'u -> dortte ucu)
    if (/^(?:s?[iıuü])$/.test(suffix)) {
      let stem = last;
      if (stem === 'dört') stem = 'dörd';
      const ending = endsWithVowel ? possessiveMap[lastVowel] : possessiveConsonantMap[lastVowel];
      words[words.length - 1] = stem + ending;
      return words.join(' ');
    }

    // Hal ekleri (-e/-a, -de/-da, -den/-dan, -i/-ı/-u/-ü, -ne/-na, -ni/-nı, -nden/-ndan)
    const isBack = /[aıou]/.test(lastVowel);
    const eA = isBack ? 'a' : 'e';
    if (/^(?:y?[ea])$/.test(suffix)) {
      let stem = last;
      if (stem === 'dört') stem = 'dörd';
      words[words.length - 1] = stem + (endsWithVowel ? 'y' : '') + eA;
      return words.join(' ');
    }
    if (/^(?:n[dt]?[ea]n?|n[iıuü]|[dt][ea]n?)$/.test(suffix)) {
      if (suffix.startsWith('n')) {
        const poss = endsWithVowel ? possessiveMap[lastVowel] : possessiveConsonantMap[lastVowel];
        let stem = last === 'dört' ? 'dörd' : last;
        const rest = suffix.slice(1); // e/a, de/da, den/dan, i/ı...
        if (rest === 'e' || rest === 'a') {
          words[words.length - 1] = stem + poss + 'n' + eA;
        } else if (rest === 'den' || rest === 'dan' || rest === 'ten' || rest === 'tan') {
          words[words.length - 1] = stem + poss + 'nd' + eA + 'n';
        } else if (rest === 'de' || rest === 'da' || rest === 'te' || rest === 'ta') {
          words[words.length - 1] = stem + poss + 'nd' + eA;
        } else {
          words[words.length - 1] = stem + poss + 'n' + possessiveConsonantMap[lastVowel];
        }
        return words.join(' ');
      }
      const hard = /[fstkçşhp]$/.test(last);
      const cons = hard ? 't' : 'd';
      const hasN = suffix.endsWith('n');
      words[words.length - 1] = last + cons + eA + (hasN ? 'n' : '');
      return words.join(' ');
    }

    return applyNumberSuffix(phrase, suffix);
  }

  function normalizeFraction(numStr, denStr, suffix) {
    const numWords = numberToTurkishWords(numStr);
    const denWords = numberToTurkishWords(denStr);
    const denLocative = toLocativeTurkish(denWords);
    const phrase = denLocative + ' ' + numWords;
    return suffix ? applyFractionSuffix(phrase, suffix) : phrase;
  }

  function expandTurkishUnits(text) {
    let s = text;
    // Sayi + TL / ₺ ve kesme ekli halleri
    s = s.replace(/(\d+)\s*(?:₺|TL)\s*['’]?(ya|ye|na|ne|yı|yi|nı|ni|dan|den|tan|ten|da|de|ta|te|lık|lik|luk|lük)?\b/gi, (_, num, suf) => {
      if (!suf) return num + ' Türk lirası';
      const lowerSuf = suf.toLocaleLowerCase('tr-TR');
      if (lowerSuf === 'ye' || lowerSuf === 'ya' || lowerSuf === 'na' || lowerSuf === 'ne') return num + ' Türk lirasına';
      if (lowerSuf === 'yi' || lowerSuf === 'yı' || lowerSuf === 'ni' || lowerSuf === 'nı') return num + ' Türk lirasını';
      if (lowerSuf === 'den' || lowerSuf === 'dan' || lowerSuf === 'ten' || lowerSuf === 'tan') return num + ' Türk lirasından';
      if (lowerSuf === 'de' || lowerSuf === 'da' || lowerSuf === 'te' || lowerSuf === 'ta') return num + ' Türk lirasında';
      if (lowerSuf.startsWith('l')) return num + ' Türk liralık';
      return num + ' Türk lirası ' + lowerSuf;
    });
    // Tek basina TL veya ₺
    s = s.replace(/₺/g, ' Türk lirası ').replace(/\bTL\b/g, ' Türk lirası ');

    // Sayi sonrasi diger olcu/para/zaman birimleri
    const unitMap = [
      [/(\d+)\s*(?:krş|kr)\.?(?=\s|$|[.,!?;:])/gi, '$1 kuruş'],
      [/(\d+)\s*cm\.?(?=\s|$|[.,!?;:])/gi, '$1 santimetre'],
      [/(\d+)\s*mm\.?(?=\s|$|[.,!?;:])/gi, '$1 milimetre'],
      [/(\d+)\s*km\.?(?=\s|$|[.,!?;:])/gi, '$1 kilometre'],
      [/(\d+)\s*kg\.?(?=\s|$|[.,!?;:])/gi, '$1 kilogram'],
      [/(\d+)\s*gr\.?(?=\s|$|[.,!?;:])/gi, '$1 gram'],
      [/(\d+)\s*g\.?(?=\s|$|[.,!?;:])/g, '$1 gram'],
      [/(\d+)\s*mL\.?(?=\s|$|[.,!?;:])/gi, '$1 mililitre'],
      [/(\d+)\s*lt\.?(?=\s|$|[.,!?;:])/gi, '$1 litre'],
      [/(\d+)\s*dk\.?(?=\s|$|[.,!?;:])/gi, '$1 dakika'],
      [/(\d+)\s*sn\.?(?=\s|$|[.,!?;:])/gi, '$1 saniye']
    ];
    for (const [re, rep] of unitMap) {
      s = s.replace(re, rep);
    }
    return s;
  }

  function lowercaseAllCapsTurkishWords(text) {
    // 2+ harfli tamami buyuk harfli Turkce kelimeleri (Romen rakami olmayan) kucuk harfe cevir.
    // Not: JS \b siniri Turkce harfleri (İ, Ü, Ş...) kelime disi saydigi icin acik sinir kontrolu kullanilir.
    return text.replace(/(^|[^A-Za-z0-9çğıöşüÇĞİÖŞÜ])([A-ZÇĞİÖŞÜ]{2,})(?=$|[^A-Za-z0-9çğıöşüÇĞİÖŞÜ])/g, (full, prefix, word) => {
      if (ROMAN_RE.test(word) && word.length <= 4 && !/^(İŞ|İL|İZ|ÜÇ|ON|İKİ|AL|EL|AT|ET|EV|AY|SU|GÜN)$/.test(word)) {
        return prefix + word;
      }
      return prefix + word.toLocaleLowerCase('tr-TR');
    });
  }

  function normalizeMathAndNumbers(text) {
    let s = text;

    // Bosluk / kutu yer tutuculari
    s = s
      .replace(/\[\s*\?\s*\]/g, ' soru işaretli kutu ')
      .replace(/\(\s*\)/g, ' boşluk ')
      .replace(/_{2,}/g, ' boşluk ');

    // Boyut ifadeleri (2x2, 3x3, 4x4)
    s = s
      .replace(/(^|[^\d])2\s*[xX×]\s*2(?!\d)/g, '$1ikiye iki')
      .replace(/(^|[^\d])3\s*[xX×]\s*3(?!\d)/g, '$1üçe üç')
      .replace(/(^|[^\d])4\s*[xX×]\s*4(?!\d)/g, '$1dörde dört');

    // Sayi oruntusu: "1 - 3 - 5 - 7 - ?" -> "1, 3, 5, 7, soru işareti" (en az iki tireli dizi)
    s = s.replace(/(\d+(?:\s*[-−–]\s*\d+){2,})(?:\s*[-−–]\s*\?)?/g, (match) => {
      const hasQuestion = /\?\s*$/.test(match);
      const nums = match.match(/\d+/g) || [];
      return nums.join(', ') + (hasQuestion ? ', soru işareti' : '');
    });

    // Yuzde ifadeleri: %50 -> yuzde elli
    s = s.replace(/%\s*(\d+)/g, (_, n) => 'yüzde ' + numberToTurkishWords(n));

    // Kesirler (1/4, 1/4'u, 3/4) - tarihten (29.10.1923) farkli olarak / icerir
    s = s.replace(/\b(\d+)\s*\/\s*(\d+)(?:\s*['’]([a-zçğıöşüA-ZÇĞİÖŞÜ]+))?/g, (_, num, den, suf) => {
      return normalizeFraction(num, den, suf);
    });

    // Saat ifadeleri: 14:30 -> on dort otuz, 09:00 -> dokuz
    s = s.replace(/\b(\d{1,2}):(\d{2})\b/g, (_, hh, mm) => {
      const hNum = parseInt(hh, 10);
      const mNum = parseInt(mm, 10);
      if (hNum > 23 || mNum > 59) return hh + ':' + mm;
      if (mNum === 0) return numberToTurkishWords(hNum);
      return numberToTurkishWords(hNum) + ' ' + numberToTurkishWords(mNum);
    });

    // Ondalik sayilar: 3,5 veya 12,25 (iki basamak arasi virgul, bosluksuz)
    s = s.replace(/\b(\d+),(\d+)\b/g, (_, intPart, fracPart) => {
      const fracWords = fracPart.startsWith('0')
        ? fracPart.split('').map(d => numberToTurkishWords(d)).join(' ')
        : numberToTurkishWords(fracPart);
      return numberToTurkishWords(intPart) + ' virgül ' + fracWords;
    });

    // Ulestirme sayilari: 2'ser, 5'er, 10'ar
    s = s.replace(/\b(\d+)\s*['’](?:şer|şar|er|ar)\b/gi, (_, n) => {
      return numberToDistributiveTurkish(n);
    });

    // Kesme isaretli sayi ekleri: 6'yi, 12'yi, 10'dan, 4'ten, 8'e
    s = s.replace(/\b(\d+)\s*['’]([a-zçğıöşüA-ZÇĞİÖŞÜ]+)\b/g, (_, n, suf) => {
      return applyNumberSuffix(numberToTurkishWords(n), suf);
    });

    // Sira sayilari: "1. Sınıf", "2. soru", "1. (Birinci)" - cumle sonu olmayanlar
    s = s.replace(/\b(\d+)\.(?=\s+(?:[a-zçğıöşü(]|Sınıf|Soru|Adım|Sıra|Gün|Kat|Ünite|Bölüm|Madde|Derece|Aşama))/g, (_, n) => {
      return numberToOrdinalTurkish(n);
    });

    // Matematik operatorleri ve karsilastirma isaretleri
    s = s
      .replace(/➕/g, ' artı ')
      .replace(/➖/g, ' eksi ')
      .replace(/✖️?/g, ' çarpı ')
      .replace(/➗/g, ' bölü ')
      .replace(/\s*\+\s*/g, ' artı ')
      .replace(/(\d|\)|[a-zA-Z])\s*[−–]\s*(\d|\(|[a-zA-Z?])/g, '$1 eksi $2')
      .replace(/(\d|\))\s*-\s*(\d|\(|\?)/g, '$1 eksi $2')
      .replace(/([a-zA-ZçğıöşüÇĞİÖŞÜ])-(?=[a-zA-ZçğıöşüÇĞİÖŞÜ])/g, '$1 ')
      .replace(/(\d|\))\s*[*×xX]\s*(\d|\(|\?)/g, '$1 çarpı $2')
      .replace(/(^|\s)[*×](\s|$)/g, '$1çarpı$2')
      .replace(/(\d|\))\s*[÷]\s*(\d|\(|\?)/g, '$1 bölü $2')
      .replace(/(\d|\))\s+:\s+(\d|\(|\?)/g, '$1 bölü $2')
      .replace(/\s*≤\s*/g, ' küçük eşittir ')
      .replace(/\s*≥\s*/g, ' büyük eşittir ')
      .replace(/\s*≠\s*/g, ' eşit değildir ')
      .replace(/\s*<\s*/g, ' küçüktür ')
      .replace(/\s*>\s*/g, ' büyüktür ');

    // "= ?" kaliplari (cift "kac" tekrarini engelle)
    s = s.replace(/\s*=\s*\?(?:\s*(?:işleminin sonucu\s*)?(kaç\s*eder|kaçtır)\s*\??)?/gi, (_, tail) => {
      if (tail) return ' eşittir ' + tail.toLowerCase() + '?';
      return ' eşittir kaç?';
    });
    s = s.replace(/\s*=\s*/g, ' eşittir ');

    // Kalan tum tam sayilari (orn. 1.000 veya 348) Turkce yaziya cevir
    s = s.replace(/\b\d{1,3}(?:\.\d{3})+\b|\b\d+\b/g, (numToken) => {
      return numberToTurkishWords(numToken);
    });

    return s;
  }

  function normalizePunctuationForSpeech(text) {
    let s = text;
    // Uc nokta -> kisa duraklama
    s = s.replace(/\.{2,}|…/g, '. ');
    // Tirnak, parantez ve gereksiz sembolleri yumusat
    s = s.replace(/["'“”„«»`()\[\]{}|_~^#*\\]/g, ' ');
    // Noktalama oncesi boslugu kaldir, sonrasina tek bosluk koy
    s = s.replace(/\s*([,.;:!?])\s*/g, '$1 ');
    // Art arda gelen noktalama temizligi ("?." -> "?")
    s = s.replace(/([!?])\s*[.,]/g, '$1');
    s = s.replace(/\s+/g, ' ').trim();
    return s;
  }

  function normalizeTurkishOrMath(rawText, mode) {
    let s = stripEmojisAndHtml(rawText);
    if (!s.trim()) return '';
    s = expandTurkishUnits(s);
    s = lowercaseAllCapsTurkishWords(s);
    s = normalizeMathAndNumbers(s);
    if (mode === 'math') {
      // Matematikte ayri kalmis 'x' carpma isareti kalmadiysa bile sayi harici tek basina x varsa koru
      s = s.replace(/\s+/g, ' ').trim();
    }
    s = normalizePunctuationForSpeech(s);
    return s;
  }

  function normalizePhonics(rawText, ctx) {
    const info = ctx || {};
    info.corrected = false;
    let s = stripEmojisAndHtml(rawText).trim();
    if (!s) return '';
    const L = 'a-zA-ZçğıöşüÇĞİÖŞÜ';
    const markIfConsonant = (ch) => { if (isConsonantLetter(ch)) info.corrected = true; };

    // [ A ] veya [ A ] sesi
    const bracketMatch = s.match(new RegExp('^\\[\\s*([' + L + '])\\s*\\](\\s*sesi)?[!?.]*$', 'i'));
    if (bracketMatch) {
      markIfConsonant(bracketMatch[1]);
      return getLetterSoundPhrase(bracketMatch[1], bracketMatch[2] ? 'sesi' : '') + '!';
    }

    // Tek harf ("A", "k!", "E") -> harf SESI
    const stripped = s.replace(/[!?.…"'«»()\[\]\s]/g, '');
    if (Array.from(stripped).length === 1 && LETTER_NAME_MAP[stripped.toLocaleLowerCase('tr-TR')]) {
      markIfConsonant(stripped);
      return getLetterSoundPhrase(stripped, '') + '!';
    }

    // Harf ADI ses yerine kullanilmis tek ifade ("ke!", "Te!", "yumuşak ge!") -> harf SESI
    const nameOnly = s.toLocaleLowerCase('tr-TR').replace(/[!?.…"'«»\s]+$/g, '').replace(/^["'«\s]+/, '').trim();
    if (LETTER_NAME_TO_CHAR[nameOnly] && nameOnly !== 'yumuşak ge' && /!/.test(s)) {
      info.corrected = true;
      return getLetterSoundPhrase(LETTER_NAME_TO_CHAR[nameOnly], '') + '!';
    }

    // "K" sesi / K sesi / k! sesi (tek basina)
    const letterSession = s.match(new RegExp('^["\'«\\[]?([' + L + '])["\'»\\]]?!?\\s+sesi[!?.]*$', 'i'));
    if (letterSession) {
      markIfConsonant(letterSession[1]);
      return getLetterSoundPhrase(letterSession[1], 'sesi') + '!';
    }

    const SES_WORD = '(ses(?:i|ini|ine|inin|iyle|inden|idir))(?![' + L + '])';

    // Cumle ici harf ADI + "!" + ses* : "Sadece te! sesi olan" -> "Sadece top kelimesinin ilk sesi olan"
    const names = Object.keys(LETTER_NAME_TO_CHAR).filter((n) => n !== 'yumuşak ge').join('|');
    s = s.replace(new RegExp('(^|[\\s,(])(' + names + ')!\\s*' + SES_WORD, 'gi'), (_, pre, nm, sesWord) => {
      info.corrected = true;
      return pre + getLetterSoundPhrase(LETTER_NAME_TO_CHAR[nm.toLocaleLowerCase('tr-TR')], sesWord.toLocaleLowerCase('tr-TR'));
    });

    // Cumle ici tirnakli/koseli tek harf + ses*: Hangisinin adinda "A" sesi var?
    s = s.replace(new RegExp('["\'«\\[]([' + L + '])["\'»\\]]!?\\s*' + SES_WORD, 'gi'), (_, ch, sesWord) => {
      markIfConsonant(ch);
      return ', ' + getLetterSoundPhrase(ch, sesWord.toLocaleLowerCase('tr-TR')) + ',';
    });

    // Cumle ici tirnaksiz tek harf + ses*: "İçinde K sesi olan", "küçük a! sesi olan"
    // (kucuk harf yalnizca "!" ile kabul edilir: "o sesi" gibi zamir kullanimlari bozulmasin)
    s = s.replace(new RegExp('(^|[\\s,(])(?:([A-ZÇĞİÖŞÜ])!?|([a-zçğıöşü])!)\\s*' + SES_WORD, 'g'), (_, pre, up, low, sesWord) => {
      const ch = up || low;
      markIfConsonant(ch);
      return pre + getLetterSoundPhrase(ch, sesWord.toLocaleLowerCase('tr-TR'));
    });

    // Harf ADI baglami: "K harfi", "\"K\" harfini", "İ harfiyle" -> "ke harfi", "i harfini"
    const HARF_WORD = '(harf(?:i|ini|ine|inin|iyle|inden|idir|le))(?![' + L + '])';
    s = s.replace(new RegExp('["\'«\\[]([' + L + '])["\'»\\]]\\s*' + HARF_WORD, 'g'), (_, ch, hw) => getLetterName(ch) + ' ' + hw);
    s = s.replace(new RegExp('(^|[\\s,(])([' + L + '])\\s+' + HARF_WORD, 'g'), (_, pre, ch, hw) => pre + getLetterName(ch) + ' ' + hw);

    // Hece ayrimli kelimeler (ka-lem -> ka, lem)
    s = s.replace(/([a-zA-ZçğıöşüÇĞİÖŞÜ]{1,5})-([a-zA-ZçğıöşüÇĞİÖŞÜ]{1,5})/g, '$1, $2');

    // Acik/kapali kisa heceleri ve Turkce metni genel Turkce hattiyla temizle
    s = expandTurkishUnits(s);
    s = lowercaseAllCapsTurkishWords(s);
    s = normalizeMathAndNumbers(s);
    s = normalizePunctuationForSpeech(s);
    s = s.replace(/^,\s*/, '').replace(/,\s*,/g, ',').replace(/\s+/g, ' ').trim();
    return s;
  }

  function normalizeEnglish(rawText, options) {
    const opts = options || {};
    let s = stripEmojisAndHtml(rawText).trim();
    if (!s) return '';

    if (opts.stripTurkishGloss) {
      // Baslik sonundaki "(Renkler & Hayvanlar)" veya "(Meslekler)" gibi cevirileri ayikla
      s = s.replace(/\s*\([^)]*\)\s*/g, ' ');
    }

    // & -> and
    s = s.replace(/\s*&\s*/g, ' and ');
    // Slash ile ayrilmis ikili kelimeler (and/or gibi)
    s = s.replace(/([a-zA-Z])\/([a-zA-Z])/g, '$1 or $2');
    // Daraltmalardaki apostroflari (I'm, don't, what's, o'clock) kesinlikle koru; sadece susleme tirnaklarini temizle
    s = s.replace(/[“”„«»\[\]{}|_~^#*\\]/g, ' ');
    s = s.replace(/\s*([,.;:!?])\s*/g, '$1 ');
    s = s.replace(/\s+/g, ' ').trim();
    return s;
  }

  function resolveMode(rawMode) {
    const m = String(rawMode || 'tr').toLowerCase().trim();
    if (m === 'en' || m.startsWith('en-') || m.startsWith('en_')) return 'en';
    if (m === 'phonics' || m === 'firstreading' || m === 'maarif') return 'phonics';
    if (m === 'math' || m === 'matematik') return 'math';
    return 'tr';
  }

  function normalize(text, options) {
    const opts = options || {};
    const raw = text == null ? '' : String(text);
    const mode = resolveMode(opts.mode || opts.lang);
    let normalized = '';
    const phonicsInfo = { corrected: false };

    if (mode === 'en') {
      normalized = normalizeEnglish(raw, opts);
    } else if (mode === 'phonics') {
      normalized = normalizePhonics(raw, phonicsInfo);
    } else {
      normalized = normalizeTurkishOrMath(raw, mode);
    }

    return {
      raw,
      normalized,
      lang: mode === 'en' ? 'en-US' : 'tr-TR',
      mode,
      // Harf adi, harf sesi yerine kullanilmis ve duzeltilmisse true (eski kayit calinmaz)
      phonicsCorrected: Boolean(phonicsInfo.corrected)
    };
  }

  return {
    normalize,
    normalizeTurkish: function (text, opts) { return normalize(text, Object.assign({}, opts, { mode: 'tr' })).normalized; },
    normalizeMath: function (text, opts) { return normalize(text, Object.assign({}, opts, { mode: 'math' })).normalized; },
    normalizePhonics: function (text, opts) { return normalize(text, Object.assign({}, opts, { mode: 'phonics' })).normalized; },
    normalizeEnglish: function (text, opts) { return normalize(text, Object.assign({}, opts, { mode: 'en' })).normalized; },
    numberToTurkishWords,
    numberToOrdinalTurkish,
    numberToDistributiveTurkish,
    getLetterName,
    getLetterSoundPhrase,
    LETTER_NAME_MAP,
    SUSTAINED_SOUND_MAP,
    LETTER_SOUND_ANCHOR_MAP,
    PHONICS_LETTER_MAP
  };
});
