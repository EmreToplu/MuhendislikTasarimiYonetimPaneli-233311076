import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { Department } from "../../api/types";
import { Empty, TableCard } from "../../components/common";
import { errorText, useConfirm, useToast } from "../../components/feedback";
import { ErrorText, PageHeader, Spinner } from "../../components/ui";
import { num } from "../../lib";
import { useDepartments, useFaculties } from "../kullanicilar/AccountsPage";

export default function DepartmentsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const faculties = useFaculties();
  const list = useDepartments();
  const [facultyId, setFacultyId] = useState("");
  const setActive = useMutation({
    mutationFn: ({ d, active }: { d: Department; active: boolean }) => api.post(`/departments/${d.id}/active`, { active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["departments"] }),
    onError: (e) => toast.error(errorText(e)),
  });
  const rows = (list.data ?? []).filter((d) => !facultyId || d.facultyId === Number(facultyId));

  return (
    <div>
      <PageHeader title="Bölümler"
        subtitle="Bütün fakültelerin bölümleri. Bölüm açma, Bologna adresi ve bölüm başkanı ataması fakültenin dekanındadır; burada bölüm yalnızca pasife alınıp etkinleştirilebilir." />
      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="label">Fakülte</label>
          <select className="input" value={facultyId} onChange={(e) => setFacultyId(e.target.value)}>
            <option value="">Tümü</option>
            {(faculties.data ?? []).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
      </div>
      {list.isLoading ? <Spinner /> : list.error ? <ErrorText error={list.error} /> : (
        <TableCard head={<tr><th className="px-4 py-2.5">Bölüm</th><th className="px-4 py-2.5">Fakülte</th><th className="px-4 py-2.5">Bölüm başkanı</th><th className="px-4 py-2.5 text-right">Kullanıcı</th><th className="px-4 py-2.5 text-right">Ders</th><th className="px-4 py-2.5">Durum</th><th className="px-4 py-2.5 text-right">İşlem</th></tr>}>
          {rows.map((d) => (
            <tr key={d.id}>
              <td className="px-4 py-3"><div className="font-medium">{d.name}</div><div className="text-xs text-stone-500">{d.code}</div></td>
              <td className="px-4 py-3 text-stone-600">{d.facultyName}</td>
              <td className="px-4 py-3 text-stone-600">{d.headName ?? <span className="text-stone-400">Atanmamış</span>}</td>
              <td className="px-4 py-3 text-right tabular-nums">{num(d.userCount)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{num(d.courseCount)}</td>
              <td className="px-4 py-3">{d.isActive ? <span className="badge bg-emerald-50 text-emerald-700">Etkin</span> : <span className="badge bg-stone-100 text-stone-600">Pasif</span>}</td>
              <td className="px-4 py-3 text-right">
                {d.isActive
                  ? <button className="btn-danger btn-sm" onClick={async () => { if (await confirm({ title: "Bölüm pasife alınsın mı?", message: `${d.name} listelerde pasif görünür. Ders, sınav ve hesap kayıtları silinmez.`, confirmText: "Pasife al", tone: "danger" })) setActive.mutate({ d, active: false }); }}>Pasife al</button>
                  : <button className="btn-gold btn-sm" onClick={() => setActive.mutate({ d, active: true })}>Etkinleştir</button>}
              </td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={7}><Empty>Bölüm yok.</Empty></td></tr>}
        </TableCard>
      )}
    </div>
  );
}
