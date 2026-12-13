import { Fragment, useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, download, qs } from "../../api/client";
import type { AuditOption, AuditRow, Page } from "../../api/types";
import { Details, Empty, Pager, TableCard } from "../../components/common";
import { errorText, useToast } from "../../components/feedback";
import { ErrorText, PageHeader, Spinner } from "../../components/ui";
import { dateTime } from "../../lib";

/** Bütün işlem kayıtları (salt okunur). Ana sistemin İşlem kayıtları ekranıyla aynı biçimde sunulur. */
export default function AuditPage() {
  const toast = useToast();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [user, setUser] = useState("");
  const [userQ, setUserQ] = useState("");
  const [action, setAction] = useState("");
  const [adminOnly, setAdminOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<number | null>(null);
  useEffect(() => { const t = setTimeout(() => { setUserQ(user); setPage(1); }, 300); return () => clearTimeout(t); }, [user]);

  const filters = { from, to, user: userQ, action, adminOnly: adminOnly || undefined };
  const actions = useQuery({ queryKey: ["audit-actions"], queryFn: () => api.get<AuditOption[]>("/audit/actions") });
  const list = useQuery({
    queryKey: ["audit", filters, page],
    queryFn: () => api.get<Page<AuditRow>>("/audit" + qs({ ...filters, page, pageSize: 25 })),
    placeholderData: keepPreviousData,
  });
  const label = (a: string) => actions.data?.find((o) => o.value === a)?.label ?? a;
  const exportCsv = async () => {
    try { await download("/audit/export" + qs(filters)); } catch (e) { toast.error(errorText(e)); }
  };

  return (
    <div>
      <PageHeader title="İşlem kayıtları"
        subtitle="Ana sistemdeki ve bu paneldeki bütün kullanıcı işlemleri. Satıra tıklayınca IP adresi, tarayıcı, istek, bölüm, ders ve değişen alanlar görünür. Kayıtlar değiştirilemez ve silinemez; yöneticilerin işlemleri 'Sistem yöneticisi:' adıyla görünür."
        actions={<button className="btn-outline" onClick={exportCsv}>CSV indir</button>} />
      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div><label className="label">Başlangıç</label><input className="input" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} /></div>
        <div><label className="label">Bitiş</label><input className="input" type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} /></div>
        <div className="min-w-[200px] flex-1"><label className="label">Kullanıcı</label><input className="input" value={user} onChange={(e) => setUser(e.target.value)} placeholder="Ad ya da yönetici adı" /></div>
        <div>
          <label className="label">İşlem</label>
          <select className="input max-w-xs" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }}>
            <option value="">Tümü</option>
            {(actions.data ?? []).map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 pb-2.5 text-sm text-stone-600">
          <input type="checkbox" className="accent-orange-500" checked={adminOnly} onChange={(e) => { setAdminOnly(e.target.checked); setPage(1); }} />
          Yalnızca yöneticilerin işlemleri
        </label>
      </div>
      {list.isLoading ? <Spinner /> : list.error ? <ErrorText error={list.error} /> : (
        <TableCard head={<tr><th className="px-4 py-2.5">Zaman</th><th className="px-4 py-2.5">Kullanıcı</th><th className="px-4 py-2.5">İşlem</th><th className="px-4 py-2.5">Kayıt</th><th className="px-4 py-2.5">Gerekçe</th></tr>}
          footer={<Pager page={page} pageSize={25} total={list.data!.total} onPage={setPage} />}>
          {list.data!.items.map((r) => {
            const hasDetail = true;
            return (
              <Fragment key={r.id}>
                <tr className={hasDetail ? `cursor-pointer transition ${openId === r.id ? "row-open" : "hover:bg-orange-50/40"}` : ""} onClick={() => hasDetail && setOpenId(openId === r.id ? null : r.id)}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-stone-600">{dateTime(r.at)}</td>
                  <td className="px-4 py-2.5"><div>{r.userName}</div><div className="text-xs text-stone-400">{[r.userRole, r.ip].filter(Boolean).join(" · ")}</div></td>
                  <td className="px-4 py-2.5">{label(r.action)}{hasDetail && <span className="ml-1 text-xs text-stone-400">{openId === r.id ? "▲" : "▼"}</span>}</td>
                  <td className="px-4 py-2.5 text-stone-600">{[r.entityName, r.courseName].filter(Boolean).join(" · ") || "-"}</td>
                  <td className="px-4 py-2.5 text-stone-600">{r.reason ?? ""}</td>
                </tr>
                {openId === r.id && hasDetail && (
                  <tr><td colSpan={5} className="row-detail px-4 py-3">
                    <Details rows={[
                      ["Kullanıcı", [r.userName, r.userRole].filter(Boolean).join(" · ")],
                      ["IP adresi", r.ip ?? "-"],
                      ["Tarayıcı", r.userAgent ?? "-"],
                      ["İstek", r.requestPath ?? "-"],
                      ["Bölüm", r.departmentName ?? "-"],
                      ["Ders", r.courseName ?? "-"],
                      ["Kayıt", r.entityName ?? "-"],
                    ]} />
                    {!!r.details?.length && (
                      <table className="mt-3 text-xs">
                        <thead><tr className="text-left text-stone-500"><th className="pr-6">Alan</th><th className="pr-6">Önceki</th><th>Yeni</th></tr></thead>
                        <tbody>{r.details!.map((d, i) => <tr key={i}><td className="pr-6 font-medium">{d.label}</td><td className="pr-6 text-stone-500">{d.old ?? "-"}</td><td>{d.new ?? "-"}</td></tr>)}</tbody>
                      </table>
                    )}
                  </td></tr>
                )}
              </Fragment>
            );
          })}
          {list.data!.items.length === 0 && <tr><td colSpan={5}><Empty>Kayıt yok.</Empty></td></tr>}
        </TableCard>
      )}
    </div>
  );
}
