import { Fragment, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { AiUsage, AiUsageRow } from "../../api/types";
import { Details, Empty, Pager, TableCard } from "../../components/common";
import { ErrorText, PageHeader, Spinner, StatTile } from "../../components/ui";
import { dateTime, num } from "../../lib";

function UsageTable({ title, rows, label }: { title: string; rows: AiUsageRow[]; label: string }) {
  return (
    <div>
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      <TableCard head={<tr><th className="px-4 py-2.5">{label}</th><th className="px-4 py-2.5 text-right">İstek</th><th className="px-4 py-2.5 text-right">Hata</th><th className="px-4 py-2.5 text-right">Gönderilen / alınan karakter</th></tr>}>
        {rows.map((r) => (
          <tr key={r.unit}>
            <td className="px-4 py-2.5">{r.unit}</td>
            <td className="px-4 py-2.5 text-right tabular-nums">{num(r.requests)}</td>
            <td className={`px-4 py-2.5 text-right tabular-nums ${r.errors ? "text-red-700" : ""}`}>{num(r.errors)}</td>
            <td className="px-4 py-2.5 text-right tabular-nums text-stone-600">{num(r.promptChars)} / {num(r.responseChars)}</td>
          </tr>
        ))}
        {rows.length === 0 && <tr><td colSpan={4}><Empty>Son 30 günde istek yok.</Empty></td></tr>}
      </TableCard>
    </div>
  );
}

const PAGE_SIZE = 25;

export default function AiUsagePage() {
  const [errorsOnly, setErrorsOnly] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ["ai-usage", errorsOnly, page],
    queryFn: () => api.get<AiUsage>(`/ai/usage?errorsOnly=${errorsOnly}&page=${page}&pageSize=${PAGE_SIZE}`),
    placeholderData: keepPreviousData,
  });
  return (
    <div>
      <PageHeader title="Kullanım ve hatalar" subtitle="Son 30 günde yapay zekâya yapılan istekler: birim ve model bazında sayılar, son istekler. Bir satıra tıklayınca kimin, hangi IP adresinden, hangi modelle ve ne kadar sürede istek yaptığı ve hata iletisi görünür. İstek içerikleri saklanmaz." />
      {q.isLoading ? <Spinner /> : q.error ? <ErrorText error={q.error} /> : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatTile label="İstek (30 gün)" value={num(q.data!.total30d)} />
            <StatTile label="Hata (30 gün)" value={num(q.data!.errors30d)} />
            <StatTile label="Hata oranı" value={q.data!.total30d ? `%${Math.round((q.data!.errors30d / q.data!.total30d) * 100)}` : "-"} />
            <StatTile label="Kullanan birim" value={num(q.data!.byUnit.length)} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <UsageTable title="Birim bazında" rows={q.data!.byUnit} label="Fakülte · bölüm" />
            <UsageTable title="Model bazında" rows={q.data!.byModel} label="Model" />
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">Son istekler</h2>
              <label className="flex items-center gap-2 text-sm text-stone-600">
                <input type="checkbox" className="accent-orange-500" checked={errorsOnly} onChange={(e) => { setErrorsOnly(e.target.checked); setPage(1); setOpen(null); }} />
                Yalnızca hatalar
              </label>
            </div>
            <TableCard head={<tr><th className="px-4 py-2.5">Zaman</th><th className="px-4 py-2.5">Kullanıcı</th><th className="px-4 py-2.5">Özellik</th><th className="px-4 py-2.5">Model</th><th className="px-4 py-2.5 text-right">Süre</th><th className="px-4 py-2.5">Sonuç</th></tr>}
              footer={<Pager page={page} pageSize={PAGE_SIZE} total={q.data!.recentTotal ?? q.data!.recent.length} onPage={(p) => { setPage(p); setOpen(null); }} />}>
              {q.data!.recent.map((r) => (
                <Fragment key={r.id}>
                  <tr className={`cursor-pointer transition ${open === r.id ? "row-open" : "hover:bg-orange-50/40"}`} onClick={() => setOpen(open === r.id ? null : r.id)}>
                    <td className="whitespace-nowrap px-4 py-2.5 text-stone-600">{dateTime(r.at)}</td>
                    <td className="px-4 py-2.5"><div>{r.userName ?? "-"}</div><div className="text-xs text-stone-500">{r.unit}</div></td>
                    <td className="px-4 py-2.5">{r.feature}</td>
                    <td className="px-4 py-2.5 text-stone-600">{r.model}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-stone-600">{r.durationMs ? `${(r.durationMs / 1000).toFixed(1)} sn` : "-"}</td>
                    <td className={`px-4 py-2.5 ${r.success ? "text-emerald-700" : "text-red-700"}`}>{r.success ? "Başarılı" : r.errorCode ?? "Hata"} <span className="text-xs text-stone-400">{open === r.id ? "▲" : "▼"}</span></td>
                  </tr>
                  {open === r.id && (
                    <tr><td colSpan={6} className="row-detail px-4 py-3">
                      <Details rows={[
                        ["Kullanıcı", [r.userName, r.userRole, r.email].filter(Boolean).join(" · ") || "-"],
                        ["Birim", r.unit ?? "-"],
                        ["IP adresi", r.ip ?? "-"],
                        ["Tarayıcı", r.userAgent ?? "-"],
                        ["İstek", r.requestPath ?? "-"],
                        ["Anahtar", r.apiKey ?? "-"],
                        ["Model", `${r.model}${r.modelVersion ? ` (${r.modelVersion})` : ""}`],
                        ["Gönderilen / alınan", `${num(r.promptChars)} / ${num(r.responseChars)} karakter`],
                        ["Süre", r.durationMs ? `${num(r.durationMs)} ms` : "-"],
                        ["Hata", r.success ? "-" : [r.errorCode, r.errorMessage].filter(Boolean).join(": ")],
                      ]} />
                    </td></tr>
                  )}
                </Fragment>
              ))}
              {q.data!.recent.length === 0 && <tr><td colSpan={6}><Empty>Kayıt yok.</Empty></td></tr>}
            </TableCard>
          </div>
        </div>
      )}
    </div>
  );
}
