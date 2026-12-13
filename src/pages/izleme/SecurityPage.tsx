import { Fragment, useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, qs } from "../../api/client";
import type { Page, SecurityEvent, SecurityEventType } from "../../api/types";
import { Details, Empty, Pager, TableCard } from "../../components/common";
import { ErrorText, PageHeader, Spinner } from "../../components/ui";
import { EVENT_LABEL, dateTime } from "../../lib";

const TONE: Record<SecurityEventType, string> = {
  LoginFailed: "bg-amber-50 text-amber-700", AccountLocked: "bg-red-50 text-red-700", AccountUnlocked: "bg-emerald-50 text-emerald-700",
  Forbidden: "bg-red-50 text-red-700", AdminLoginFailed: "bg-amber-50 text-amber-700", AdminLogin: "bg-stone-100 text-stone-600",
};

export default function SecurityPage() {
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => { const t = setTimeout(() => { setSearch(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const list = useQuery({
    queryKey: ["security", type, search, page],
    queryFn: () => api.get<Page<SecurityEvent>>("/security-events" + qs({ type, q: search, page, pageSize: 25 })),
    placeholderData: keepPreviousData,
  });

  return (
    <div>
      <PageHeader title="Güvenlik olayları" subtitle="Hatalı girişler, hesap kilitlenmeleri, yetkisiz istekler ve yönetim paneli girişleri." />
      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="label">Olay</label>
          <select className="input" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
            <option value="">Tümü</option>
            {(Object.keys(EVENT_LABEL) as SecurityEventType[]).map((t) => <option key={t} value={t}>{EVENT_LABEL[t]}</option>)}
          </select>
        </div>
        <div className="min-w-[220px] flex-1">
          <label className="label">Hesap, ad ya da IP</label>
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      {list.isLoading ? <Spinner /> : list.error ? <ErrorText error={list.error} /> : (
        <TableCard head={<tr><th className="px-4 py-2.5">Zaman</th><th className="px-4 py-2.5">Olay</th><th className="px-4 py-2.5">Hesap</th><th className="px-4 py-2.5">IP</th><th className="px-4 py-2.5">Ayrıntı</th></tr>}
          footer={<Pager page={page} pageSize={25} total={list.data!.total} onPage={setPage} />}>
          {list.data!.items.map((e) => (
            <Fragment key={e.id}>
              <tr className={`cursor-pointer transition ${open === e.id ? "row-open" : "hover:bg-orange-50/40"}`} onClick={() => setOpen(open === e.id ? null : e.id)}>
                <td className="whitespace-nowrap px-4 py-2.5 text-stone-600">{dateTime(e.at)}</td>
                <td className="px-4 py-2.5"><span className={`badge ${TONE[e.type]}`}>{EVENT_LABEL[e.type]}</span></td>
                <td className="px-4 py-2.5"><div>{e.accountName ?? e.account ?? "-"}</div>{e.accountName && <div className="text-xs text-stone-400">{e.account}</div>}</td>
                <td className="px-4 py-2.5 font-mono text-xs text-stone-600">{e.ip || "-"}</td>
                <td className="px-4 py-2.5 text-stone-600"><div>{e.detail} <span className="text-xs text-stone-400">{open === e.id ? "▲" : "▼"}</span></div>{e.path && <div className="font-mono text-xs text-stone-400">{[e.method, e.path].filter(Boolean).join(" ")}</div>}</td>
              </tr>
              {open === e.id && (
                <tr><td colSpan={5} className="row-detail px-4 py-3">
                  <Details rows={[
                    ["Olay", EVENT_LABEL[e.type]],
                    ["Ayrıntı", e.detail || "-"],
                    ["Hesap", e.account || "-"],
                    ["Hesap sahibi", [e.accountName, e.accountRole].filter(Boolean).join(" · ") || "Sistemde kayıtlı değil"],
                    ["Birimi", e.accountUnit || "-"],
                    ["İşlemi yapan", e.actor ?? "Oturum yok"],
                    ["IP adresi", e.ip || "-"],
                    ["Son 24 saatte başarısız giriş", e.recentFailuresAccount == null ? "-" : `Bu hesap: ${e.recentFailuresAccount} · Bu IP: ${e.recentFailuresIp ?? "-"}`],
                    ["Tarayıcı", e.userAgent ?? "-"],
                    ["İstek", [e.method, e.path].filter(Boolean).join(" ") + (e.query ?? "") || "-"],
                    ["Geldiği sayfa", e.referer ?? "-"],
                    ["İzleme numarası", e.traceId ?? "-"],
                  ]} />
                </td></tr>
              )}
            </Fragment>
          ))}
          {list.data!.items.length === 0 && <tr><td colSpan={5}><Empty>Kayıt yok.</Empty></td></tr>}
        </TableCard>
      )}
    </div>
  );
}
