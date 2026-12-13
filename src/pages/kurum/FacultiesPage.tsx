import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { DeanCandidate, Faculty } from "../../api/types";
import { Empty, TableCard } from "../../components/common";
import { errorText, useConfirm, useToast } from "../../components/feedback";
import { ErrorText, Modal, PageHeader, Spinner } from "../../components/ui";
import { num } from "../../lib";
import { useFaculties } from "../kullanicilar/AccountsPage";

export default function FacultiesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const list = useFaculties();
  const [editing, setEditing] = useState<Faculty | "new" | null>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["faculties"] }); qc.invalidateQueries({ queryKey: ["overview"] }); };
  const setActive = useMutation({
    mutationFn: ({ f, active }: { f: Faculty; active: boolean }) => api.post<Faculty>(`/faculties/${f.id}/active`, { active }),
    onSuccess: (f) => { refresh(); toast.success(`${f.name} ${f.isActive ? "etkinleştirildi" : "pasife alındı"}.`); },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <div>
      <PageHeader title="Fakülteler"
        subtitle="Fakülte açın, adını ve dekanını değiştirin ya da pasife alın. Bölümleri ve bölüm başkanlarını fakültenin dekanı yönetir; pasif fakültede yeni bölüm açılamaz."
        actions={<button className="btn-primary" onClick={() => setEditing("new")}>+ Fakülte ekle</button>} />
      {list.isLoading ? <Spinner /> : list.error ? <ErrorText error={list.error} /> : (
        <TableCard head={<tr><th className="px-4 py-2.5">Fakülte</th><th className="px-4 py-2.5">Dekan</th><th className="px-4 py-2.5 text-right">Bölüm</th><th className="px-4 py-2.5 text-right">Kullanıcı</th><th className="px-4 py-2.5 text-right">Ders</th><th className="px-4 py-2.5">Durum</th><th className="px-4 py-2.5 text-right">İşlemler</th></tr>}>
          {list.data!.map((f) => (
            <tr key={f.id}>
              <td className="px-4 py-3"><div className="font-medium">{f.name}</div><div className="text-xs text-stone-500">{f.code || "Kod yok"}</div></td>
              <td className="px-4 py-3 text-stone-600">{f.deanNames || <span className="text-stone-400">Dekan atanmamış</span>}</td>
              <td className="px-4 py-3 text-right tabular-nums">{num(f.departmentCount)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{num(f.userCount)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{num(f.courseCount)}</td>
              <td className="px-4 py-3">{f.isActive ? <span className="badge bg-emerald-50 text-emerald-700">Etkin</span> : <span className="badge bg-stone-100 text-stone-600">Pasif</span>}</td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1.5">
                  <button className="btn-outline btn-sm" onClick={() => setEditing(f)}>Düzenle</button>
                  {f.isActive
                    ? <button className="btn-danger btn-sm" onClick={async () => { if (await confirm({ title: "Fakülte pasife alınsın mı?", message: `${f.name} pasife alınınca dekanı yeni bölüm açamaz. Mevcut bölümler, dersler ve hesaplar değişmez.`, confirmText: "Pasife al", tone: "danger" })) setActive.mutate({ f, active: false }); }}>Pasife al</button>
                    : <button className="btn-gold btn-sm" onClick={() => setActive.mutate({ f, active: true })}>Etkinleştir</button>}
                </div>
              </td>
            </tr>
          ))}
          {list.data!.length === 0 && <tr><td colSpan={7}><Empty>Fakülte yok.</Empty></td></tr>}
        </TableCard>
      )}
      {editing && <FacultyDialog faculty={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); toast.success("Kaydedildi."); }} />}
    </div>
  );
}

function FacultyDialog({ faculty, onClose, onSaved }: { faculty: Faculty | null; onClose: () => void; onSaved: () => void }) {
  const confirm = useConfirm();
  const [name, setName] = useState(faculty?.name ?? "");
  const [code, setCode] = useState(faculty?.code ?? "");
  const [dean, setDean] = useState<number | "">(faculty?.deanUserId ?? "");
  const candidates = useQuery({
    queryKey: ["dean-candidates", faculty?.id],
    queryFn: () => api.get<DeanCandidate[]>(`/faculties/${faculty!.id}/dean-candidates`),
    enabled: !!faculty,
  });
  const deanChanged = !!faculty && (dean === "" ? null : dean) !== faculty.deanUserId;
  const save = useMutation({
    mutationFn: async () => {
      if (faculty) {
        await api.put(`/faculties/${faculty.id}`, { name, code });
        if (deanChanged) await api.put(`/faculties/${faculty.id}/dean`, { userId: dean === "" ? null : dean });
      } else await api.post("/faculties", { name, code });
    },
    onSuccess: onSaved,
  });
  const submit = async () => {
    if (deanChanged) {
      const next = candidates.data?.find((c) => c.id === dean);
      const ok = await confirm({
        title: "Dekan değiştirilsin mi?",
        message: `${next ? `${next.name} ${faculty!.name} dekanı olacak.` : `${faculty!.name} dekansız kalacak.`} Önceki dekan bir bölümdeyse öğretim elemanı olur, bölümü yoksa hesabı pasife alınır. Değişen hesapların açık oturumları kapanır.`,
        confirmText: "Değiştir",
      });
      if (!ok) return;
    }
    save.mutate();
  };
  return (
    <Modal open title={faculty ? "Fakülteyi düzenle" : "Fakülte ekle"} onClose={onClose}
      footer={<><button className="btn-outline" onClick={onClose}>Vazgeç</button><button className="btn-primary" disabled={!name.trim() || save.isPending} onClick={submit}>Kaydet</button></>}>
      <div className="space-y-4">
        <div><label className="label">Fakülte adı</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Teknoloji Fakültesi" /></div>
        <div><label className="label">Kısa kod</label><input className="input w-40 uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="TEKNO" /></div>
        {faculty && (
          <div>
            <label className="label">Dekan</label>
            {candidates.isLoading ? <Spinner /> : (
              <select className="input" value={dean} onChange={(e) => setDean(e.target.value ? Number(e.target.value) : "")}>
                <option value="">Dekan atanmamış</option>
                {(candidates.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>{c.name} · {c.role}{c.departmentName ? ` · ${c.departmentName}` : ""}</option>
                ))}
              </select>
            )}
            <p className="mt-1 text-xs text-stone-500">Fakültedeki etkin hesaplar listelenir; bölüm başkanları dekan yapılamaz. Fakültede hesap yoksa önce Hesaplar sayfasından dekan hesabı açın.</p>
          </div>
        )}
        {!faculty && <p className="text-xs text-stone-500">Yeni fakülteye varsayılan optik form düzeni eklenir. Dekanı fakülteyi oluşturduktan sonra bu pencereden seçebilir ya da Hesaplar sayfasından dekan hesabı açabilirsiniz.</p>}
        <ErrorText error={save.error} />
      </div>
    </Modal>
  );
}
