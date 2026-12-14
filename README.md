# Sınav Değerlendirme Sistemi · Sistem Yönetim Paneli

Selçuk Üniversitesi Sınav Değerlendirme Sistemi'nin teknik yönetim paneli. Ana sistem: https://github.com/EmreToplu/MuhendislikTasarimi-233311076

Panel hesapları, kurum yapısını, sistem ayarlarını, yapay zekâ anahtarlarını, yedekleri ve izleme kayıtlarını yönetir. Sınav, not, rapor ve ders ataması üzerinde yetkisi yoktur; akademik değerlendirme ana sistemde kalır.

## Kullanılan teknolojiler

React 18, TypeScript, Vite 5, Tailwind CSS 3, TanStack Query 5; Docker ve Nginx ile sunulur. Arka uç, veritabanı ve kimlik doğrulama ana sistemdedir (ASP.NET Core 8, PostgreSQL 16, ayrı JWT şeması, BCrypt).

## Nasıl çalışır

- Panel yalnızca arayüzdür (React 18, TypeScript, Vite, Tailwind). Kendi veritabanı ve sunucusu yoktur.
- Arka uç uçları ana sistemin API'sinde `/api/sysadmin/*` altındadır. Panelin nginx'i yalnızca bu yolu ana sistemin `api` konteynerine iletir; ana sistemin diğer uçları bu adresten kullanılamaz.
- Ana sistemin web sitesi (`localhost:8080`) `/api/sysadmin` yolunu kapatır; panel yalnızca kendi adresinden (`localhost:8081`) açılır.
- Yönetici hesapları ana sistemin kullanıcılarından ayrıdır (`SystemAdmins` tablosu). Panelin oturum anahtarı ayrı bir JWT şemasıyla imzalanır: ana sistemin belirteci panelde, panelin belirteci ana sistemde geçmez. Panel oturumu tarayıcı sekmesi kapanınca biter.

## Kurulum (Docker)

1. Ana sistemi başlatın (ana sistemin klasöründe `guncelle.bat` ya da `docker compose up -d --build`). Ana sistem `sinav-degerlendirme-ag` adlı Docker ağını oluşturur.
2. Bu klasörde `baslat.bat` (ya da `docker compose up -d --build`).
3. Tarayıcıda http://localhost:8081

Durdurmak için `durdur.bat`; ana sistem çalışmaya devam eder.

Port yalnızca bu bilgisayara açıktır (`127.0.0.1:8081`). Ağdaki başka bir bilgisayardan açılacaksa `docker-compose.yml` içindeki satırı `"8081:80"` yapın ve erişimi güvenlik duvarıyla sınırlayın.

## İlk giriş

Teslim veritabanında (ana sistem README'si, 2.2) yönetici hesabının kullanıcı adı `admin`'dir. İlk şifre depoda yazılı değildir, teslim e-postasında bildirilir. İlk girişte yeni şifre belirlemek zorunludur; ana sistemin şifre politikası yönetici hesaplarına da uygulanır.

Teslim yedeği yüklenmeden boş veritabanıyla ilk kez açılan ana sistem `yonetici` hesabını oluşturur ve rastgele geçici şifresini API günlüğüne bir kez yazar:

```
docker compose logs api | Select-String -Context 0,1 "yonetici"        (ana sistemin klasöründe, PowerShell)
```

Şifre unutulursa: başka bir etkin yönetici varsa Kullanıcılar > Yönetici hesapları sayfasından yeni geçici şifre verir. Tek yönetici varsa ana sistemin klasöründe (PowerShell):

```
Get-Content ..\proje_yonetim\yonetici-sifirla.sql -Raw | docker compose exec -T db psql -U postgres -d sinav_degerlendirme
```

Komut isteminde (cmd) `docker compose exec -T db psql -U postgres -d sinav_degerlendirme < ..\proje_yonetim\yonetici-sifirla.sql` de olur.

Betik `admin` hesabına (yoksa `yonetici` hesabına, ikisi de yoksa yeni bir `admin` hesabına) rastgele geçici şifre atar ve şifreyi yalnızca çıktıdaki NOTICE satırında gösterir. Şifre dosyada yazılı değildir.

## Yapılandırma

Panelin kendine ait ayarı ya da gizli bilgisi yoktur; `.env` dosyası gerekmez. Değiştirilebilecekler:

| Yer | Ayar |
|---|---|
| `docker-compose.yml` | Port (`127.0.0.1:8081:80`) ve ana sistemin ağ adı (`sinav-degerlendirme-ag`) |
| `nginx.conf` | `/api/sysadmin/` isteklerinin iletildiği adres (ana sistemin `api` konteyneri, port 8080) |
| `vite.config.ts` | Geliştirmede API adresi: `API_URL` ortam değişkeni (varsayılan http://localhost:5000) |

Gemini anahtarları, şifre politikası, Bologna kaynak adresi, yedekleme sıklığı gibi sistem ayarları panelin kendi sayfalarından değiştirilir ve ana sistemin veritabanında saklanır. Gemini ve Bologna entegrasyonlarının ayrıntısı ana sistem README'sinin 5. bölümündedir.

## Menü

| Bölüm | Sayfalar |
|---|---|
| Genel | Genel bakış: veritabanı, son yedek, disk, sayılar, bekleyen işler |
| Kullanıcılar | Hesaplar · Şifre talepleri (bütün hesaplar) · Kilitli hesaplar · Rol ve yetki tablosu · Yönetici hesapları |
| Kurum yapısı | Fakülteler (ekle, düzenle, dekan değiştir, pasife al) · Bölümler (bütün fakülteler) · Bologna'dan aktarma |
| Sistem ayarları | Şifre politikası · Optik formlar (Tümü ya da fakülte seçilerek) · Bakım ve duyuru |
| Yapay zekâ | Anahtarlar ve model sırası · Kullanım ve hatalar (kim, IP, model, süre, hata iletisi) · Birim bazında açma/kapama |
| Yedekleme | Sistem yedeği (al, indir, geri yükle, otomatik yedek ayarı) |
| İzleme | Hata kayıtları (8 haneli numarayla arama; IP, tarayıcı, sorgu, teknik ayrıntı) · Güvenlik olayları · İşlem kayıtları (IP, rol, tarayıcı, istek) |

## Bologna'dan aktarma

Kaynak adresi varsayılan olarak https://bologna.selcuk.edu.tr/tr/Birimler; sayfadan değiştirilip kaydedilebilir.

1. "Birimleri tara" sayfayı okur ve birimleri listeler (enstitüler listelenmez; sistem lisansüstü programlara göre kurulmadı).
2. Seçilen birimler için "Verileri çekmeye başla": pencere kapanır, bölümlerin Dersler sayfaları ve derslerin ayrıntı sayfaları (öğrenme çıktıları) arka planda paralel çekilir (aynı anda 6 bölüm, her bölümde 6 ayrıntı isteği). İlerleme tabloda görünür.
3. Çekim bitince sağdan inceleme paneli açılır (kapatılabilir; "İncelemeyi aç" ile yeniden açılır): birim > bölüm > ders ağacı, yeni/değişen/aynı dersler, Bologna'da olmayan dersler (her biri için Sakla ya da Sil seçimi zorunlu) ve bölümler (Sakla ya da Pasife al), okunamayan bölümler. İstenen bölüm "Çıkar" ile aktarımdan çıkarılır.
4. "Onayla ve işle": yeni birimler fakülte, programlar bölüm olarak eklenir (aynı birimde aynı adlı birden fazla program varsa türü parantezle eklenir); bölüm ders katalogları ve öğrenme çıktıları güncellenir, açılmış derslerin çıktıları katalogla eşitlenir. Açılmış dersler, sınavlar ve notlar silinmez. Elle düzenlenmiş katalog dersleri korunur.

Sol menü üst çubuktaki düğmeyle kapanır; açık/kapalı durumu hatırlanır.

## Yetki sınırları

- Bölüm başkanını panel atamaz; ilgili fakültenin dekanı atar. Başkanın rolü ve bölümü panelden değiştirilemez.
- Bölüm açmak ve Bologna adresi dekanın işidir; panel bölümü yalnızca pasife alıp etkinleştirir.
- Panel bütün hesapların şifre taleplerini görür ve onaylar. Bölüm başkanı kendi sayfasında yalnızca kendi bölümündeki öğretim elemanı ve asistanların taleplerini görür.
- Panelde yapılan her işlem ana sistemin işlem kayıtlarına "Sistem yöneticisi: Ad" olarak yazılır ve silinemez.

## Geliştirme

```
npm ci
API_URL=http://localhost:5000 npm run dev      # http://localhost:5174, ana sistemin API'si 5000 portunda
npm run build
```

## Dosyalar

```
├─ src/
│  ├─ api/        client.ts (yalnızca /api/sysadmin) · types.ts
│  ├─ components/ SideNav · ProfileMenu · AuthShell · ui · feedback · TempPasswordModal · common
│  ├─ pages/      OverviewPage · LoginPage · ChangePasswordPage
│  │  ├─ kullanicilar/  AccountsPage · PasswordRequestsPage · LockedPage · RolesPage · AdminsPage
│  │  ├─ kurum/         FacultiesPage · DepartmentsPage · BolognaPage
│  │  ├─ ayarlar/       PasswordPolicyPage · OpticalPage · MaintenancePage
│  │  ├─ yz/            AiModelsPage · AiUsagePage · AiUnitsPage
│  │  ├─ yedek/         SystemBackupPage
│  │  └─ izleme/        ErrorsPage · SecurityPage · AuditPage
│  ├─ App.tsx  auth.tsx  lib.ts  main.tsx  index.css
├─ Dockerfile  nginx.conf  docker-compose.yml
├─ baslat.bat  durdur.bat
├─ yonetici-sifirla.sql
└─ README.md  DEVAM.md
```

Depoda API anahtarı, şifre ya da kişisel veri yoktur; `.env` dosyaları `.gitignore` ile dışlanmıştır.

Arka uç kodu ana sistemin deposundadır: `backend/SinavDegerlendirme.Api/Controllers/SysAdminControllers.cs`, `Services/YonetimSupport.cs`, `Domain/YonetimEntities.cs`, `Dtos/YonetimDtos.cs`, `Logic/PasswordPolicy.cs`, `Services/OpticalLayoutService.cs`; API testi `tests/yonetim/yonetim_testi.py`.
