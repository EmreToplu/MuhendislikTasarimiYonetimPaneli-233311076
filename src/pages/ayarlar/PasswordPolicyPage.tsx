import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { PasswordPolicy } from "../../api/types";
import { useToast } from "../../components/feedback";
import { ErrorText, PageHeader, Spinner } from "../../components/ui";

export default function PasswordPolicyPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ["password-policy"], queryFn: () => api.get<PasswordPolicy>("/password-policy") });
  const [form, setForm] = useState<PasswordPolicy | null>(null);
  useEffect(() => { if (q.data) setForm(q.data); }, [q.data]);
  const save = useMutation({
    mutationFn: () => api.put<PasswordPolicy>("/password-policy", form),
    onSuccess: (p) => { qc.setQueryData(["password-policy"], p); setForm(p); toast.success("Şifre politikası kaydedildi. Yeni kurallar hemen uygulanır."); },
  });
  if (q.isLoading || !form) return <Spinner />;
  if (q.error) return <ErrorText error={q.error} />;
  const set = (p: Partial<PasswordPolicy>) => setForm({ ...form, ...p });
  const extraCount = form.extraCommonPasswords.split("\n").filter((l) => l.trim()).length;

  return (
    <div>
      <PageHeader title="Şifre politikası" subtitle="Ana sistemin bütün hesaplarına ve bu panelin yönetici hesaplarına uygulanır. Mevcut şifreler geçerli kalır; kurallar yeni belirlenen şifrelerde denetlenir." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card space-y-5 p-5">
          <div>
            <label className="label">En kısa şifre uzunluğu</label>
            <input className="input w-32" type="number" min={8} max={64} value={form.minLength} onChange={(e) => set({ minLength: Number(e.target.value) })} />
            <p className="mt-1 text-xs text-stone-500">8 ile 64 arası. Şifreler ayrıca harf ve rakam içermeli; e-posta ya da personel numarası içeremez.</p>
          </div>
          <div>
            <label className="label">Geçici şifrenin geçerlilik süresi (saat)</label>
            <input className="input w-32" type="number" min={1} max={720} value={form.tempPasswordHours} onChange={(e) => set({ tempPasswordHours: Number(e.target.value) })} />
            <p className="mt-1 text-xs text-stone-500">1 saat ile 30 gün (720 saat) arası. Süresi dolan geçici şifreyle giriş yapılamaz; yeni geçici şifre üretilir.</p>
          </div>
          <div>
            <label className="label">Hesap kilitleme eşiği (art arda hatalı giriş)</label>
            <input className="input w-32" type="number" min={0} max={50} value={form.lockoutThreshold} onChange={(e) => set({ lockoutThreshold: Number(e.target.value) })} />
            <p className="mt-1 text-xs text-stone-500">0 girilirse otomatik kilitleme kapanır. Kilit Kilitli hesaplar sayfasından açılır.</p>
          </div>
        </div>
        <div className="card space-y-3 p-5">
          <div>
            <label className="label">Ek yaygın şifre listesi</label>
            <p className="mb-2 text-xs text-stone-500">
              Sistemde {form.builtInCommonCount.toLocaleString("tr-TR")} yaygın şifre hazır gelir. Kuruma özgü tahmin edilebilir şifreleri her satıra bir tane yazın
              (ör. selcuk2026, kampus123). Büyük/küçük harf fark etmez.
            </p>
            <textarea className="input h-56 font-mono text-sm" value={form.extraCommonPasswords} onChange={(e) => set({ extraCommonPasswords: e.target.value })} />
            <p className="mt-1 text-xs text-stone-500">{extraCount} satır</p>
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button className="btn-primary" disabled={save.isPending} onClick={() => save.mutate()}>Kaydet</button>
        <button className="btn-outline" onClick={() => setForm(q.data!)}>Değişiklikleri geri al</button>
      </div>
      <div className="mt-3"><ErrorText error={save.error} /></div>
    </div>
  );
}
