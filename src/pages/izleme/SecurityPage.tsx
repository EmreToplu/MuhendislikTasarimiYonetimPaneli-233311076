import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, qs } from "../../api/client";
import type { Page, SecurityEvent, SecurityEventType } from "../../api/types";
import { Empty, Pager, TableCard } from "../../components/common";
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
          <label className="label">Hesap ya da IP</label>
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      {list.isLoading ? <Spinner /> : list.error ? <ErrorText error={list.error} /> : (
        <TableCard head={<tr><th className="px-4 py-2.5">Zaman</th><th className="px-4 py-2.5">Olay</th><th className="px-4 py-2.5">Hesap</th><th className="px-4 py-2.5">IP</th><th className="px-4 py-2.5">Ayrıntı</th></tr>}
          footer={<Pager page={page} pageSize={25} total={list.data!.total} onPage={setPage} />}>
          {list.data!.items.map((e) => (
            <tr key={e.id}>
              <td className="whitespace-nowrap px-4 py-2.5 text-stone-600">{dateTime(e.at)}</td>
              <td className="px-4 py-2.5"><span className={`badge ${TONE[e.type]}`}>{EVENT_LABEL[e.type]}</span></td>
              <td className="px-4 py-2.5">{e.account || "-"}</td>
              <td className="px-4 py-2.5 font-mono text-xs text-stone-600">{e.ip || "-"}</td>
              <td className="px-4 py-2.5 text-stone-600"><div>{e.detail}</div>{e.path && <div className="font-mono text-xs text-stone-400">{e.path}</div>}</td>
            </tr>
          ))}
          {list.data!.items.length === 0 && <tr><td colSpan={5}><Empty>Kayıt yok.</Empty></td></tr>}
        </TableCard>
      )}
    </div>
  );
}
