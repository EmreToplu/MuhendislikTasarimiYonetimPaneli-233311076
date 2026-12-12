import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { AdminInfo, TempPassword } from "../../api/types";
import { useAuth } from "../../auth";
import { TableCard } from "../../components/common";
import { errorText, useConfirm, useToast } from "../../components/feedback";
import { ErrorText, Modal, PageHeader, Spinner } from "../../components/ui";
import { TempPasswordModal } from "../../components/TempPasswordModal";
import { dateTime } from "../../lib";

export default function AdminsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const { admin: me } = useAuth();
  const list = useQuery({ queryKey: ["admins"], queryFn: () => api.get<AdminInfo[]>("/admins") });
  const [adding, setAdding] = useState(false);
  const [temp, setTemp] = useState<{ name: string; t: TempPassword } | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["admins"] });

  const setActive = useMutation({
    mutationFn: ({ a, active }: { a: AdminInfo; active: boolean }) => api.post(`/admins/${a.id}/active`, { active }),
    onSuccess: refresh, onError: (e) => toast.error(errorText(e)),
  });
  const reset = useMutation({
    mutationFn: (a: AdminInfo) => api.post<TempPassword>(`/admins/${a.id}/reset-password`),
    onSuccess: (t, a) => { refresh(); setTemp({ name: a.fullName || a.username, t }); }, onError: (e) => toast.error(errorText(e)),
  });

  return (
    <div>
      <PageHeader title="Yönetici hesapları" subtitle="Bu paneli kullanan sistem yöneticileri. Ana sistemin hesaplarıyla ilgisi yoktur; en az bir etkin yönetici kalmalıdır."
        actions={<button className="btn-primary" onClick={() => setAdding(true)}>+ Yönetici ekle</button>} />
      {list.isLoading ? <Spinner /> : list.error ? <ErrorText error={list.error} /> : (
        <TableCard head={<tr><th className="px-4 py-2.5">Kullanıcı adı</th><th className="px-4 py-2.5">Ad soyad</th><th className="px-4 py-2.5">Son giriş</th><th className="px-4 py-2.5">Durum</th><th className="px-4 py-2.5 text-right">İşlemler</th></tr>}>
          {list.data!.map((a) => (
            <tr key={a.id}>
              <td className="px-4 py-3 font-mono">{a.username}{a.id === me?.id && <span className="ml-2 font-sans text-xs text-stone-400">(siz)</span>}</td>
              <td className="px-4 py-3">{a.fullName || "-"}</td>
              <td className="px-4 py-3 text-stone-600">{dateTime(a.lastLoginAt)}</td>
              <td className="px-4 py-3">
                {a.isActive ? <span className="badge bg-emerald-50 text-emerald-700">Etkin</span> : <span className="badge bg-stone-100 text-stone-600">Pasif</span>}
                {a.mustChangePassword && <span className="badge ml-1 bg-amber-50 text-amber-700">Şifre bekliyor</span>}
              </td>
              <td className="px-4 py-3">
                {a.id !== me?.id && (
                  <div className="flex justify-end gap-1.5">
                    <button className="btn-outline btn-sm" disabled={reset.isPending}
                      onClick={async () => { if (await confirm({ title: "Yeni geçici şifre üretilsin mi?", message: `${a.username} için yeni geçici şifre üretilecek; açık panel oturumları kapanır.`, confirmText: "Üret" })) reset.mutate(a); }}>Geçici şifre</button>
                    {a.isActive
                      ? <button className="btn-danger btn-sm" onClick={async () => { if (await confirm({ title: "Yönetici pasife alınsın mı?", message: `${a.username} panele giriş yapamaz.`, confirmText: "Pasife al", tone: "danger" })) setActive.mutate({ a, active: false }); }}>Pasife al</button>
                      : <button className="btn-gold btn-sm" onClick={() => setActive.mutate({ a, active: true })}>Etkinleştir</button>}
                  </div>
                )}
              </td>
            </tr>
          ))}
        </TableCard>
      )}
      {adding && <AddAdmin onClose={() => setAdding(false)} onCreated={(name, t) => { setAdding(false); refresh(); setTemp({ name, t }); }} />}
      {temp && <TempPasswordModal open name={temp.name} password={temp.t.password} expiresAt={temp.t.expiresAt} onClose={() => setTemp(null)} />}
    </div>
  );
}

function AddAdmin({ onClose, onCreated }: { onClose: () => void; onCreated: (name: string, t: TempPassword) => void }) {
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const save = useMutation({ mutationFn: () => api.post<TempPassword>("/admins", { username, fullName }), onSuccess: (t) => onCreated(fullName || username, t) });
  return (
    <Modal open title="Yönetici ekle" onClose={onClose}
      footer={<><button className="btn-outline" onClick={onClose}>Vazgeç</button><button className="btn-primary" disabled={!username || save.isPending} onClick={() => save.mutate()}>Ekle</button></>}>
      <div className="space-y-4">
        <div><label className="label">Kullanıcı adı</label><input className="input font-mono" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} placeholder="ad.soyad" />
          <p className="mt-1 text-xs text-stone-500">3–50 karakter; küçük harf, rakam, nokta, alt çizgi ve tire.</p></div>
        <div><label className="label">Ad soyad</label><input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
        <ErrorText error={save.error} />
      </div>
    </Modal>
  );
}
