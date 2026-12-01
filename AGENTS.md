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
