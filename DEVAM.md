# DEVAM: Sistem Yönetim Paneli

Bu dosya yeni bir sohbetin panel üzerinde kaldığı yerden devam edebilmesi içindir. Ana sistemin güncel durumu ve çalışma düzeni ana deponun kısa `DEVAM.md` dosyasındadır; ayrıntılı geçmiş ana deponun `GECMIS.md` dosyasında (70-72. maddeler panelle ilgilidir). Test ve kopyalama araçları ana depoda `tests/araclar/` (panel için: `kopya_hazirla.sh $PANEL proje_yonetim`).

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

## 13.12.2026 güncellemesi

- Bologna'dan aktarma (Kurum yapısı altında): kullanıcı Sayfa A (tablo), pencere A'nın ilk iki adımı (birim seç, çek) ve inceleme için sağdan açılan panel B'yi seçti. Birimler sayfası varsayılan https://bologna.selcuk.edu.tr/tr/Birimler (değiştirilebilir, SystemSettings.BolognaUnitsUrl). Enstitüler listelenmez (kullanıcı kararı). Birim → fakülte, program → bölüm (aynı birimde aynı adlı programlar türüyle ayrılır), ders kataloğu + öğrenme çıktıları. Paralel çekim: 6 program × 6 ayrıntı isteği. Bologna'da olmayan dersler için Sakla/Sil kararı zorunlu, olmayan bölümler Sakla/Pasife al, bölüm "Çıkar" ile aktarımdan çıkarılır. Arka uç: `BolognaUnitsParser`, `BolognaImportJobs`, `SysAdminBolognaController` (ana depo). Gerçek Birimler sayfasıyla denendi: 51 birim, 258 program (enstitüler hariç).
- Şifre talepleri: panel bütün hesapların taleplerini görür (bölüm başkanı kendi sayfasında yalnızca bölümündeki öğretim elemanı ve asistanları görür; ana sistemde zaten böyleydi).
- Adlar: Yardımcı → Asistan, Dekanlık rolü → Dekan (ana sistem ve panel). "Dekanlık Yönetimi" sayfa adı olarak kaldı.
- İşlem kayıtları: öğretim elemanı kendi kayıtlarını ve sorumlu olduğu derslerdeki asistanlarının kayıtlarını görür (dersten bağımsız asistan kayıtları da eklendi); asistanlar işlem kayıtlarını göremez (403, menü gizli).
- Fakülte düzenle penceresinde dekan değiştirme (`PUT faculties/{id}/dean`): önceki dekan bölümdeyse öğretim elemanı olur, bölümü yoksa pasife alınır.
- Optik formlar: "Tümü" seçeneği (`PUT optical-layouts/all`): düzen bütün fakültelere yazılır ve aktif yapılır; fakülte bazında ayar sürüyor.
- Kaldırılanlar: Fakülte yedeği ve Arka plan işleri sayfaları (uçları da).
- Kayıt ayrıntıları: işlem kayıtlarına rol, tarayıcı, istek adresi; YZ kayıtlarına IP, tarayıcı, istek, süre, hata iletisi; hata kayıtlarına IP, tarayıcı, sorgu, kullanıcı, rol, iz numarası eklendi. Sunucu taraflı (5xx) bilinen hatalar da hata kayıtlarına yazılıyor.
- Giriş ekranları kullanıcının gönderdiği örneğe göre: ortada iki bölmeli kart, solda logo ve üniversite adı, sağda form; ana sistemde e-posta alanında "@selcuk.edu.tr" eki (tam adres yazılırsa olduğu gibi kullanılır).
- Doğrulama: 445 birim testi, kabul 9/9, yetki 290/290, yönetim testi 39/39 (sahte Bologna ile 44/44), iki uygulamada `tsc`, ekranlar Playwright ile.

## Sıradakiler

- Yok (kullanıcıdan yeni istek bekleniyor).

## 13.12.2026 (gece): Bologna aktarımı iki aşamalı

- Gerçek Birimler sayfası listeyi sonradan `/tr/partialBirimListele/?id=` adresinden yüklüyor; tarama artık oradan okuyor (ana depo).
- Bologna ders ayrıntısı sunucusu saniyede 1-2 ders veriyor; aktarım iki aşamaya ayrıldı. 1. aşama yalnızca bölümlerin ders listeleri (birkaç saniye), inceleme hemen açılır. 2. aşama öğrenim çıktıları arkada çekilir; banner ve inceleme panelinde ilerleme ("Öğrenim çıktıları arkada çekiliyor: 230 / 665 ders"), ders tablosunda gelmemiş ÖÇ "…". Beklemeden onaylanabilir; sonradan gelen çıktılar işlenmiş bölümlere yazılır, bitince "Öğrenim çıktıları da işlendi" bildirimi ve tablo tazelenir.
- Arka uç ayrıntısı ana deponun DEVAM.md'sinde (71. madde).

## 13.12.2026 (sabah): anahtar sırası, hesap formu, güvenlik olayları, açık satır rengi

- Anahtarlar ve model sırası: sıra sütunu, "Birincil" / "N. yedek" rozeti, ↑ ↓ ve "Birincil yap" (`PUT /ai/keys/order`). Birincil anahtar geçersiz, yetkisiz ya da kotası dolmuşsa sistem sıradaki yedeğe geçer; YZ kullanım ayrıntısında hangi anahtarın kullanıldığı görünür. Model listesi Gemini API'nin güncel metin modelleri (Gemini 4 Hydrogen/Neon/Carbon dahil).
- Hesap ekle/düzenle: fakülte seçilmeden bölüm seçilemez.
- Güvenlik olayları: satır açılınca hesap sahibi, rolü, birimi, işlemi yapan, tarayıcı, istek, geldiği sayfa, izleme numarası, son 24 saatte başarısız giriş sayıları.
- Açılan satırlar turuncu (`row-open`, `row-detail`): işlem kayıtları, YZ kullanımı, güvenlik olayları.


## 13.12.2026 (öğle): program çıktıları (PÇ) da aktarılıyor
Panelin kodu değişmedi. Ana sistemin `BolognaImportJobs` 1. aşaması artık her programın "Program Çıktıları" sayfasını (`/tr/ProgramCikti/{slug}`) da okur ve onayla birlikte bölüme yazar (`DepartmentProgramOutcomes`); ders ayrıntısındaki DÖÇ-PÇ ilişki tablosu da 2. aşamada katalog çıktılarına (`ProgramOutcomes`) yazılır. Sayfa okunamazsa bölümün eldeki PÇ listesi korunur. Bu veriler ana sistemdeki bölüm başkanı "MÜDEK kanıt dosyası" ve dekanlık "PÇ özeti" sekmelerinde kullanılır (ana sistem DEVAM 73. madde). Yönetim testi 45/45 (sahte Bologna'da PÇ sayfası olmadığında aktarım sorunsuz sürüyor).

## 14.12.2026: YZ birim ayarı, son istekler, kısa kod

- Yapay zekâ > Birim bazında: fakülteler satır olarak listelenir; satıra tıklanınca o fakültenin bölümleri açılır ("Hepsini aç/kapat"). Anahtar tıklaması satırı açıp kapatmaz.
- Yapay zekâ > Kullanım ve hatalar: son istekler sayfa başına 25 (`GET ai/usage?page=&pageSize=`, yanıtta `recentTotal`), "Yalnızca hatalar" değişince 1. sayfaya döner.
- Fakülteler: kısa kod sütunu ve penceredeki alan kaldırıldı (hiçbir işte kullanılmıyordu). Ayrıntı ana deponun GECMIS.md 82. maddesinde.

## 14.12.2026: README ve şifre kurtarma betiği

- README: kullanılan teknolojiler, ilk giriş (teslim veritabanında yönetici `admin`, ilk şifre depoda yok), yapılandırma tablosu (port, ağ, nginx, `API_URL`), depoda gizli bilgi olmadığı notu.
- `yonetici-sifirla.sql`: önce `admin`, yoksa `yonetici` hesabını sıfırlar; ikisi de yoksa `admin` açar. NOTICE satırında hesap adı da yazar. Teslim veritabanının kopyasında denendi. Ayrıntı ana deponun GECMIS.md 86. maddesinde.
