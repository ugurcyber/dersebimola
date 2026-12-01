# Derse Bi’ Mola inceleme raporu

1 Aralık 2026 tarihli başlangıç değerlendirmesi. Puanlar tasarım değişikliklerinden önceki duruma aittir. Genel puan **67/100** ve sekiz alanın eşit ağırlıklı ortalamasıdır. Envanter 2.698 Git dosyasını kapsar. Canlı HTTP yanıtları ölçüldü. Görsel ve cihaz puanları HTML/CSS incelemesine dayanır. Fiziksel akıllı tahta, tarayıcı çizim süreleri ve giriş akışları çalıştırılarak doğrulanmadı.

## Alan puanları

| Alan | Puan | Bulgular ve ilgili dosyalar |
| --- | ---: | --- |
| Klasör yapısı | 67 | `index.html` lobi, modallar ve oyun görünümlerini içeriyor. `app.js` gezinme, soru bankası, profiller ve oyun davranışlarını bir araya getiriyor. Ayrı oyun betikleri ve medya klasörleri mevcut. |
| Teknoloji | 79 | Statik HTML/CSS/JavaScript, Pointer Events, Canvas/SVG, Web Audio ve localStorage. Hostinger yayın kuralları `.htaccess` içinde. Python ses araçları `tools/ses-uretimi/`, `generate_sounds.py` ve `generate_question_voices.py` altında. |
| Görsel kimlik | 73 | Ana sayfa 72, arka plan 76, renkler 71, tipografi 74, menü 66, kartlar 68, Moli 88. `index.html` ve `style.css` içindeki pastel yüzeyler ve Moli iyi bir temel. Sınıf seçimi, bilmece ve yüzen kontroller ilk ekranda dikkat için yarışıyor. |
| Cihaz uyumluluğu | 69 | Masaüstü 77, mobil 64, tablet 68, akıllı tahta 73. `index.html` içinde viewport yakınlaştırması kısıtlı. `style.css` içinde kısa yatay ekranlar ve yüzen kontroller için fiziksel cihaz doğrulaması gerekiyor. |
| Tasarım tutarlılığı | 63 | `style.css` içinde sınıf, etkinlik ve oyun kartlarında farklı kenarlık, gölge ve buton biçimleri var. Nunito arayüz, Fredoka kısa oyun başlıkları için uygun. |
| Performans ve güvenlik | 49 | Performans 58, güvenlik 40. `app.js` ve `student_picker.js` yerel profilleri ve sınıf verisini saklıyor. `index.html` ilk açılışta oyun betiklerini bağlıyor. |
| Oyun ve çoklu dokunma | 78 | `index.html` bölünmüş oyun alanına sahip. `app.js` bazı sürükleme akışlarında pointer yakalama ve iptal desteği içeriyor. Eşzamanlı iki fiziksel dokunuş ölçülmeli. |
| Gereksiz kod ve tekrarlar | 55 | `style.css` içinde ana sahne ve başlık seçicileri tekrar tanımlanıyor. `memory_game.js`, `mendil_game.js`, `path_game.js` ve `turbo_racer.js` içinde HTML kaçış, dizi karıştırma ve ses kurulumu benzer biçimde tekrar ediyor. |

## Teknik bulgular

- **Yerel profiller.** `app.js` parola ve PIN değerlerini yerel kayıtlarda tutuyor. Giriş denetimi parola alanı boşken uygulanmıyor ve yönetim denetimi istemcide çalışıyor. Cihaza özel profiller için parola toplamayı kaldırmak, gerçek hesaplar için sunucu tarafında oturum ve yetki kontrolü uygulamak gerekiyor. `student_picker.js` öğrencileri, seçim geçmişini ve puanları tarayıcıda saklıyor. Öğretmenin ortak cihazdan sınıf verisini temizleyebilmesi sağlanmalı.
- **İlk yük.** Canlı HTTPS ölçümünde HTML 42 KB, CSS 150 KB ve ana JS 607 KB transfer edildi. Üç kaynak yaklaşık 799 KB. Tek ana sayfa isteğinde ilk bayt yaklaşık 0,62 saniyede geldi. `app.js` ham boyutta yaklaşık 2,75 MB, `style.css` yaklaşık 878 KB. Oyunları ve soru paketlerini ihtiyaç anında yüklemek ilk açılışı hafifletebilir.
- **Önbellek ve HTTP başlıkları.** Canlı HTML `no-store` döndürdü. `.htaccess` aynı politikayı JS ve CSS için de tanımlıyor. İçerik sürümüne göre adlandırılmış statik kaynaklar daha uzun süre önbelleğe alınabilir. Canlı CSP yalnızca HTTPS yükseltmesini belirtiyor. Daha sıkı politika gömme senaryolarıyla birlikte önce raporlama modunda değerlendirilmeli.
- **Okul ağı ve varlıklar.** `index.html` Google Fonts ve Google Analytics çağrıları içeriyor, `README.md` ise harici bağımlılık olmadığını söylüyor. Yazı tipleri yerelde sunulabilir. `sky-hills-bg.webp` için ön yükleme var, kullanım ağ kaydıyla doğrulanmalı. Medya envanterinde `sesler/` 47,5 MiB, `sounds/` 9 MiB, `Maskot Moli/` 25,8 MiB. Bu değerler açılış transferini göstermez.

## Öncelik sırası

1. **P0 · Yerel profil ve sınıf verisi.** Parola/PIN saklamayı ele alın. Ortak cihazda veri temizleme akışı sağlayın. Gerçek hesap gerekiyorsa oturum ve rolü sunucuda doğrulayın.
2. **P1 · Oyun doğrulaması.** Fiziksel Pardus ETAP tahtasında iki eşzamanlı cevap, tek skor, dokunma iptali, ilk ses, tam ekran ve oyundan dönüşü doğrulayın. Mobil ve tablette yön değişimini kontrol edin.
3. **P1 · Tasarım.** Açık nötr yüzeyler, koyu lacivert metin ve mavi birincil eylem ile profesyonel katmanı kurun. Moli, Günün Bilmecesi ve oyuna özgü görseller eğlenceli katmanı taşısın. Sınıf seçimini öne çıkarın. Tıklama alanı, klavye odağı, yakınlaştırma ve taşmayı doğrulayın.
4. **P1 · Performans.** Yerel yazı tipleri, ihtiyaç anında oyun yükleme ve sürümlü önbellek uygulayın. Paylaşım bağlantısı, ilk ses ve lobiye dönüşü yeniden kontrol edin.
5. **P2 · Bakım.** CSS geçersiz kılmalarını lobiyle başlayarak sadeleştirin. Benzer yardımcıları davranışları karşılaştırıldıktan sonra birleştirin. Ses ve dokunma kodunu ayrı değişikliklerde ele alın. Yayın envanterini ve README’yi güncelleyin.
