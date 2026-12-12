import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { Maintenance } from "../../api/types";
import { Switch } from "../../components/common";
import { useConfirm, useToast } from "../../components/feedback";
import { ErrorText, PageHeader, Spinner } from "../../components/ui";

export default function MaintenancePage() {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const q = useQuery({ queryKey: ["maintenance"], queryFn: () => api.get<Maintenance>("/maintenance") });
  const [form, setForm] = useState<Maintenance | null>(null);
  useEffect(() => { if (q.data) setForm(q.data); }, [q.data]);
  const save = useMutation({
    mutationFn: (m: Maintenance) => api.put<Maintenance>("/maintenance", m),
    onSuccess: (m) => { qc.setQueryData(["maintenance"], m); setForm(m); qc.invalidateQueries({ queryKey: ["overview"] }); toast.success("Kaydedildi. Ana sistem en geç bir dakika içinde günceller."); },
  });
  if (q.isLoading || !form) return <Spinner />;
  if (q.error) return <ErrorText error={q.error} />;

  const submit = async () => {
    if (form.maintenanceMode && !q.data!.maintenanceMode && !(await confirm({
      title: "Bakım modu açılsın mı?", tone: "danger", confirmText: "Bakım modunu aç",
      message: "Ana sistemde giriş dahil bütün işlemler durur; kullanıcılar bakım uyarısını görür. Açık işlemler yarım kalabilir. Yönetim paneli çalışmaya devam eder.",
    }))) return;
    save.mutate(form);
  };

  return (
    <div>
      <PageHeader title="Bakım ve duyuru" subtitle="Bakım modu ana sistemi geçici olarak kapatır. Duyuru, ana sistemin bütün sayfalarının üstünde ve giriş ekranında görünür." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className={`card space-y-4 p-5 ${form.maintenanceMode ? "border-red-200" : ""}`}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Bakım modu</h2>
              <p className="text-sm text-stone-500">{q.data!.maintenanceMode ? "Şu an açık: ana sistem kullanılamıyor." : "Şu an kapalı."}</p>
            </div>
            <Switch label="Bakım modu" on={form.maintenanceMode} onChange={(v) => setForm({ ...form, maintenanceMode: v })} />
          </div>
          <div>
            <label className="label">Kullanıcılara gösterilecek mesaj</label>
            <textarea className="input h-24" maxLength={500} value={form.maintenanceMessage} onChange={(e) => setForm({ ...form, maintenanceMessage: e.target.value })}
              placeholder="Sistem 14.00–15.00 arasında bakımdadır." />
          </div>
        </div>
        <div className="card space-y-4 p-5">
          <div>
            <h2 className="text-base font-semibold">Duyuru</h2>
            <p className="text-sm text-stone-500">Boş bırakılırsa duyuru bandı görünmez.</p>
          </div>
          <div>
            <label className="label">Duyuru metni</label>
            <textarea className="input h-24" maxLength={500} value={form.announcement} onChange={(e) => setForm({ ...form, announcement: e.target.value })}
              placeholder="Güz dönemi not girişleri 20 Ocak'ta kapanacaktır." />
          </div>
          {form.announcement.trim() && (
            <div>
              <div className="mb-1 text-xs font-medium text-stone-500">Önizleme</div>
              <div className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-2 text-center text-sm text-orange-800">{form.announcement}</div>
            </div>
          )}
        </div>
      </div>
      <div className="mt-4 flex gap-3">
        <button className="btn-primary" disabled={save.isPending} onClick={submit}>Kaydet</button>
        <button className="btn-outline" onClick={() => setForm(q.data!)}>Değişiklikleri geri al</button>
      </div>
      <div className="mt-3"><ErrorText error={save.error} /></div>
    </div>
  );
}
