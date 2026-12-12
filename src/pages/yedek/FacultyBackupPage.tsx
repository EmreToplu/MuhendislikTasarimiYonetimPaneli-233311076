import { useState } from "react";
import { download } from "../../api/client";
import { errorText, useToast } from "../../components/feedback";
import { PageHeader, Spinner } from "../../components/ui";
import { num } from "../../lib";
import { useFaculties } from "../kullanicilar/AccountsPage";

/** Fakülte bazında yedek: bir fakültenin verisi JSON dosyaları hâlinde ZIP olarak indirilir (salt okunur arşiv). */
export default function FacultyBackupPage() {
  const toast = useToast();
  const faculties = useFaculties();
  const [busy, setBusy] = useState<number | null>(null);
  const run = async (id: number) => {
    setBusy(id);
    try { await download(`/backups/faculty/${id}`); toast.success("Fakülte yedeği indirildi."); }
    catch (e) { toast.error(errorText(e)); }
    finally { setBusy(null); }
  };

  return (
    <div>
      <PageHeader title="Fakülte yedeği"
        subtitle="Tek bir fakültenin bölümlerini, hesaplarını (şifre bilgisi olmadan), derslerini, sınavlarını, notlarını, öğrenme çıktılarını, dönemlerini ve optik düzenlerini ZIP içinde JSON dosyaları olarak indirir." />
      <div className="card mb-4 p-4 text-sm text-stone-600">
        Fakülte yedeği arşiv ve inceleme içindir; sisteme geri yüklenmez. Bütün sistemi geri döndürmek için Sistem yedeği sayfasını kullanın.
      </div>
      {faculties.isLoading ? <Spinner /> : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(faculties.data ?? []).map((f) => (
            <div key={f.id} className="card flex flex-col p-5">
              <div className="font-semibold text-stone-900">{f.name}</div>
              <div className="mt-1 text-sm text-stone-500">{num(f.departmentCount)} bölüm · {num(f.userCount)} kullanıcı · {num(f.courseCount)} ders</div>
              <button className="btn-outline mt-4 self-start" disabled={busy !== null} onClick={() => run(f.id)}>
                {busy === f.id ? "Hazırlanıyor…" : "ZIP indir"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
