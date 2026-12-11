# Derse Bi' Mola - Agent Çalışma Kuralları

## Dil Kuralı (Türkçe İletişim)
- Kullanıcı ile her zaman **Türkçe** iletişim kur. Tüm açıklamaları, özetleri, planları ve hata raporlarını Türkçe olarak sun.

## Otomatik Git Yükleme (Auto Push to GitHub)
- Kod üzerinde yapılan geliştirme, hata düzeltmesi veya yeni özellik ekleme işlemleri tamamlandığında ve sözdizimi doğrulandığında, kullanıcıya sormadan **otomatik olarak** `git add`, `git commit` ve `git push origin main` komutlarını çalıştır.
- Commit mesajlarını Türkçe ve açıklayıcı convention'lara uygun yaz (Örn: `feat: ...`, `fix: ...`).

## Tam Yetki ve Otonom Uygulama
- Kullanıcının verdiği tüm görevleri, geliştirmeleri, dosya düzenlemelerini ve komutları **tekrar onay sormadan** doğrudan uygula, test et ve yayına al.


## Görsel Arşiv Kullanımı (`TümResimler/`)
- Gelecekte yeni oyun, etkinlik veya kart görseli gerektiğinde önce `TümResimler/_asset_catalog/catalog.sqlite3` kataloğundan `has_alpha=1` ve `representation_type='single_subject'` ölçütlerine uyan görseller seçilmeli, şeffaf kenarları kırpılıp en fazla `320x320` piksel WebP formatına dönüştürülerek `assets/illustrations/` altına optimize edilip projeye eklenmelidir.
- Ham `TümResimler/` arşivi boyutu nedeniyle asla Git deposuna eklenmemelidir (`.gitignore` içinde korunmalıdır).

## Zorunlu Moli Ses Motoru Standardı

- Mevcut ve yeni bütün oyunlar konuşmayı `MoliAudioEngine` veya ona bağlı ortak adaptör üzerinden yürütür. Konuşma dışındaki efekt ve müzik, motorun `sfx` ve `bgm` kanal ayarlarına uyar.
- Oyunlara bağımsız TTS, doğrudan Web Speech kullanımı veya ayrı ses motoru eklenmez.
- Mevcut 3.551 ses kaydı, EMA Lightning üretim ayarları ve kayıt anahtarı hesaplama yöntemi açık kullanıcı onayıyla değiştirilebilir.
- Yeni sabit sesli içerikler için MP3 karşılığını doğrula ve eksik kayıtları raporla. Türkçe platform taraması için `node tools/ses-uretimi/extract_platform_missing.js --check` komutunu kullan. Tarama kapsamı dışındaki kaynakları, İngilizceyi ve ilk okuma yazma setlerini ilgili mod ve arşiv üzerinden ayrıca doğrula. Kişisel veriler arşive girmez.
- Türkçe, matematik, İngilizce ve ilk okuma yazma normalizasyonu ile telaffuz kurallarını `moli-text-normalizer.js` üzerinden koru. Hazır MP3 bulunamadığında yalnızca istenen dildeki cihaz sesini kullan.
- Pardus ve eski akıllı tahtalarda MP3 oynatma ile uygun cihaz sesi bulunmadığındaki sessiz davranışı koru ve değişiklikleri bu koşullarda test et.
- Ses profili seçimi ve varsayılanları merkezi motorda yönetilir. Profil değişikliği için oyun kodu değişikliği gerekmemelidir.
- Ses değişikliklerinde `node --test tests/moli-audio.test.cjs` komutuyla regresyon testlerini çalıştır.
