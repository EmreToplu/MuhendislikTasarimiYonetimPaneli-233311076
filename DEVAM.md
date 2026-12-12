# DEVAM: Sistem Yönetim Paneli

Bu dosya yeni bir sohbetin panel üzerinde kaldığı yerden devam edebilmesi içindir. Ana sistemin kayıtları ana deponun `DEVAM.md` dosyasındadır (70. madde panelle ilgilidir).

## Durum (12.12.2026)

İlk sürüm tamamlandı. Kullanıcı (Emre Toplu) üç taslaktan A'yı (sol menü) seçti; menü Dekanlık Yönetimi'ndeki gibi açılıp kapanır, görünüm öğretim elemanı paneliyle aynı (beyaz + turuncu, aynı Tailwind sınıfları: `card`, `btn-primary`, `input`, `badge`).

Kullanıcının kararları:
- Panelin akademik değerlendirme yetkisi yok (sınav, not, rapor, ders ataması).
- Kaldırılanlar: iki adımlı doğrulama, IP kısıtlaması, oturum süresi ve giriş hız sınırı ayarı, açık oturumlar ekranı, KVKK anonimleştirme, dönem dışa aktarma/arşiv.
- Bologna'dan kullanıcı aktarma şimdilik boş sayfa.
- Bölüm başkanı atamasını dekan yapar (ana sistemde zaten böyleydi: `OrganizationController.SetHead`).
- Optik formlar: panel bütün fakülteleri görür ve düzenler, dekan kendi fakültesini düzenlemeye devam eder.
- Yedekler dekanlıktan panele taşındı; fakülte bazında yedek eklendi.
- Dekanlık ve bölüm başkanı şifre taleplerini panel onaylar (önceden bu taleplerin onaylayanı yoktu).

## Mimari

- Bu depo yalnızca arayüz. Arka uç ana sistemin API'sinde `/api/sysadmin/*` (`SysAdminControllers.cs`). Herkese açık `GET /api/system/status` ana sitenin bakım ve duyuru bandı içindir.
- Kimlik: `SystemAdmins` tablosu; JWT şeması `SysAdmin` (audience `Issuer + ".Yonetim"`, anahtar `SHA256(Jwt.Key + "|yonetim-paneli")`), talep `sa_id`, ad talebi "Sistem yöneticisi: Ad". `mcp=1` iken yalnızca `/api/sysadmin/auth/*` çalışır.
- Docker: panel konteyneri (`yonetim`, port 127.0.0.1:8081) ana sistemin `sinav-degerlendirme-ag` ağına dışarıdan katılır; nginx yalnızca `/api/sysadmin/` yolunu `api:8080`'e iletir, `/api/` kalanı 404.
- Panel oturumu `sessionStorage` (`sy_admin_token`); menü durumu `localStorage` (`sy_side_nav_open`, `sy_page`); seçili sayfa adres çubuğunda `?s=`.

## Doğrulama (12.12.2026)

- `npx tsc --noEmit`, `npm run build` temiz.
- Ana depoda: 441 birim testi, kabul 9/9, yetki testi (panel uçları her ana site rolüyle 401 dahil), `tests/yonetim/yonetim_testi.py` 38/38.
- Vite + Playwright ile bütün sayfaların ekran görüntüsü alındı, konsol hatası yok. `yonetici-sifirla.sql` gerçek veritabanında çalıştırılıp üretilen şifreyle giriş denendi.

## Çalışma düzeni

- Kullanıcının klasörü: `C:\Users\Emre\Desktop\proje_yonetim` (git değil). Değişiklik önce bu depoda yapılır, imzalı commit (yalnızca Emre Toplu <topluemre@outlook.com>, Claude ortak yazar satırı yok) ve push, sonra dosyalar klasöre kopyalanır.
- Kullanıcının bilgisayarında `npm install` çalıştırılmaz.
- Panelde bir değişiklik ana sistemi etkiliyorsa (yetki, şifre kuralları, sekmeler, metinler) ana depoda da düzeltilir.

## Sıradakiler

- Bologna'dan kullanıcı aktarma sayfası (kullanıcı ileride tarif edecek).
