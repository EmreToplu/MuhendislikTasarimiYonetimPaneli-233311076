import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { CreateUserResult, PasswordRequest, ResetStatus } from "../../api/types";
import { Empty, TableCard } from "../../components/common";
import { errorText, useConfirm, useToast } from "../../components/feedback";
import { ErrorText, PageHeader, Spinner } from "../../components/ui";
import { TempPasswordModal } from "../../components/TempPasswordModal";
import { ROLE_LABEL, dateTime } from "../../lib";

const TABS: { id: ResetStatus; label: string }[] = [
  { id: "Pending", label: "Bekleyen" }, { id: "Approved", label: "Onaylanan" }, { id: "Rejected", label: "Reddedilen" },
];

export default function PasswordRequestsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState<ResetStatus>("Pending");
  const [temp, setTemp] = useState<{ name: string; r: CreateUserResult } | null>(null);
  const list = useQuery({ queryKey: ["password-requests", tab], queryFn: () => api.get<PasswordRequest[]>(`/password-requests?status=${tab}`) });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["password-requests"] }); qc.invalidateQueries({ queryKey: ["overview"] }); qc.invalidateQueries({ queryKey: ["users"] }); };

  const approve = useMutation({
    mutationFn: (r: PasswordRequest) => api.post<CreateUserResult>(`/password-requests/${r.id}/approve`),
    onSuccess: (res, r) => { refresh(); setTemp({ name: r.userName, r: res }); },
    onError: (e) => toast.error(errorText(e)),
  });
  const reject = useMutation({
    mutationFn: (r: PasswordRequest) => api.post(`/password-requests/${r.id}/reject`),
    onSuccess: (_, r) => { refresh(); toast.success(`${r.userName} kullanıcısının talebi reddedildi.`); },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <div>
      <PageHeader title="Şifre talepleri"
        subtitle="Bütün hesapların şifre sıfırlama talepleri: dekan, bölüm başkanı, öğretim elemanı ve asistan. Öğretim elemanı ve asistan taleplerini bölüm başkanı da kendi sayfasından onaylayabilir; hangisi önce onaylarsa talep kapanır." />
      <div className="mb-4 flex gap-1 border-b border-stone-200">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === t.id ? "border-orange-500 text-orange-700" : "border-transparent text-stone-500 hover:text-stone-800"}`}>
            {t.label}
          </button>
        ))}
      </div>
      {list.isLoading ? <Spinner /> : list.error ? <ErrorText error={list.error} /> : (
        <TableCard head={<tr><th className="px-4 py-2.5">Kişi</th><th className="px-4 py-2.5">Rol ve birim</th><th className="px-4 py-2.5">Talep zamanı</th><th className="px-4 py-2.5 text-right">{tab === "Pending" ? "İşlemler" : "Sonuç zamanı"}</th></tr>}>
          {list.data!.map((r) => (
            <tr key={r.id}>
              <td className="px-4 py-3"><div className="font-medium">{r.userName}</div><div className="text-xs text-stone-500">{r.email}</div></td>
              <td className="px-4 py-3 text-stone-600"><div>{ROLE_LABEL[r.role]}</div><div className="text-xs text-stone-500">{[r.facultyName, r.departmentName].filter(Boolean).join(" · ")}</div></td>
              <td className="px-4 py-3 text-stone-600">{dateTime(r.createdAt)}</td>
              <td className="px-4 py-3 text-right">
                {tab === "Pending" ? (
                  <div className="flex justify-end gap-1.5">
                    <button className="btn-primary btn-sm" disabled={approve.isPending}
                      onClick={async () => { if (await confirm({ title: "Talep onaylansın mı?", message: `${r.userName} için yeni geçici şifre üretilecek; açık oturumları kapanır. Şifreyi kişiye yüz yüze ya da kurumsal kanaldan iletin.`, confirmText: "Onayla" })) approve.mutate(r); }}>Onayla</button>
                    <button className="btn-danger btn-sm" disabled={reject.isPending} onClick={() => reject.mutate(r)}>Reddet</button>
                  </div>
                ) : <span className="text-stone-600">{dateTime(r.resolvedAt)}</span>}
              </td>
            </tr>
          ))}
          {list.data!.length === 0 && <tr><td colSpan={4}><Empty>Kayıt yok.</Empty></td></tr>}
        </TableCard>
      )}
      {temp && <TempPasswordModal open name={temp.name} password={temp.r.tempPassword} expiresAt={temp.r.expiresAt} onClose={() => setTemp(null)} />}
    </div>
  );
}
