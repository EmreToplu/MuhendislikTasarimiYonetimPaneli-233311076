-- Yönetim paneli şifre kurtarma: "admin" hesabına (yoksa "yonetici" hesabına) RASTGELE bir geçici şifre atar ve hesabı etkinleştirir.
-- Teslim veritabanının yöneticisi "admin"dir; boş veritabanıyla ilk kurulumda sistem "yonetici" hesabını açar.
-- Başka bir etkin yönetici varsa bu betiğe gerek yoktur; o yönetici paneldeki Yönetici hesapları sayfasından
-- yeni geçici şifre verebilir.
--
--   * Şifre bu dosyada yazılı değildir; her çalıştırmada yeniden üretilir.
--   * Şifre yalnızca betiği çalıştıran kişiye RAISE NOTICE ile gösterilir; veritabanında yalnızca BCrypt özeti saklanır.
--   * İlk girişte yeni şifre belirlenmesi zorunludur. Açık panel oturumları kapanır.
--   * İkisi de yoksa "admin" hesabı oluşturulur.
--   * Çalıştırma (ana sistemin klasöründe; şifre çıktıdaki NOTICE satırında görünür):
--       PowerShell: Get-Content ..\proje_yonetim\yonetici-sifirla.sql -Raw | docker compose exec -T db psql -U postgres -d sinav_degerlendirme
--       cmd:        docker compose exec -T db psql -U postgres -d sinav_degerlendirme < ..\proje_yonetim\yonetici-sifirla.sql
-- Ana sistemin kullanıcıları ve verileri etkilenmez.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  -- 56 karakter. Bayt değeri 224 (= 56 * 4) altındaysa karakter eşit olasılıkla seçilir.
  karakterler constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  sifre text;
  hedef text;
  bayt int;
  n int;
BEGIN
  LOOP
    sifre := '';
    n := 0;
    WHILE n < 14 LOOP
      bayt := get_byte(gen_random_bytes(1), 0);
      IF bayt < 224 THEN
        sifre := sifre || substr(karakterler, (bayt % 56) + 1, 1);
        n := n + 1;
      END IF;
    END LOOP;
    EXIT WHEN sifre ~ '[ABCDEFGHJKLMNPQRSTUVWXYZ]'
          AND sifre ~ '[abcdefghijkmnopqrstuvwxyz]'
          AND sifre ~ '[23456789]';
  END LOOP;

  hedef := CASE
    WHEN EXISTS (SELECT 1 FROM "SystemAdmins" WHERE "Username" = 'admin') THEN 'admin'
    WHEN EXISTS (SELECT 1 FROM "SystemAdmins" WHERE "Username" = 'yonetici') THEN 'yonetici'
  END;

  IF hedef IS NOT NULL THEN
    UPDATE "SystemAdmins" SET
      "PasswordHash" = crypt(sifre, gen_salt('bf', 11)),
      "MustChangePassword" = true,
      "IsActive" = true,
      "SessionsValidAfter" = now()
    WHERE "Username" = hedef;
  ELSE
    hedef := 'admin';
    INSERT INTO "SystemAdmins" ("Username", "FullName", "PasswordHash", "MustChangePassword", "IsActive", "CreatedAt", "SessionsValidAfter")
    VALUES (hedef, 'Sistem Yöneticisi', crypt(sifre, gen_salt('bf', 11)), true, true, now(), now());
  END IF;

  RAISE NOTICE '% geçici şifre: %', hedef, sifre;
END
$$;

SELECT "Id", "Username", "FullName", "IsActive", "MustChangePassword" FROM "SystemAdmins" ORDER BY "Id";
