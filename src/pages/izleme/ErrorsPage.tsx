import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, qs } from "../../api/client";
import type { ErrorRow, Page } from "../../api/types";
import { Empty, Pager, TableCard } from "../../components/common";
import { ErrorText, Modal, PageHeader, Spinner } from "../../components/ui";
import { dateTime } from "../../lib";

export default function ErrorsPage() {
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<ErrorRow | null>(null);
  useEffect(() => { const t = setTimeout(() => { setSearch(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const list = useQuery({
    queryKey: ["errors", search, from, to, page],
    queryFn: () => api.get<Page<ErrorRow>>("/errors" + qs({ q: search, from, to, page, pageSize: 25 })),
    placeholderData: keepPreviousData,
  });

  return (
    <div>
      <PageHeader title="Hata kayıtları"
        subtitle="Ana sistemde oluşan beklenmeyen hatalar ve sunucu taraflı (5xx) hatalar. Kullanıcı hata ekranında 8 haneli bir numara görür; o numarayı buraya yazarak kimin, hangi IP adresinden, hangi istekte hata aldığını ve teknik ayrıntıyı bulun. Liste boşsa sistemde henüz beklenmeyen hata oluşmamıştır." />
      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[220px] flex-1">
          <label className="label">Hata numarası ya da adres</label>
          <input className="input font-mono uppercase" placeholder="ör. 2D4181AA" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div><label className="label">Başlangıç</label><input className="input" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} /></div>
        <div><label className="label">Bitiş</label><input className="input" type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} /></div>
      </div>
      {list.isLoading ? <Spinner /> : list.error ? <ErrorText error={list.error} /> : (
        <TableCard head={<tr><th className="px-4 py-2.5">Numara</th><th className="px-4 py-2.5">Zaman</th><th className="px-4 py-2.5">İstek</th><th className="px-4 py-2.5">Kullanıcı</th><th className="px-4 py-2.5">Hata</th></tr>}
          footer={<Pager page={page} pageSize={25} total={list.data!.total} onPage={setPage} />}>
          {list.data!.items.map((e) => (
            <tr key={e.id} className="cursor-pointer hover:bg-orange-50/40" onClick={() => setOpen(e)}>
              <td className="px-4 py-2.5 font-mono font-semibold">{e.errorNo}</td>
              <td className="whitespace-nowrap px-4 py-2.5 text-stone-600">{dateTime(e.at)}</td>
              <td className="px-4 py-2.5 font-mono text-xs text-stone-600">{e.method} {e.path}</td>
              <td className="px-4 py-2.5 text-stone-600"><div>{e.userName ?? "-"}</div><div className="font-mono text-xs text-stone-400">{e.ip ?? ""}</div></td>
              <td className="max-w-md truncate px-4 py-2.5" title={e.message}>{e.message}</td>
            </tr>
          ))}
          {list.data!.items.length === 0 && <tr><td colSpan={5}><Empty>{search ? "Bu numarayla kayıt bulunamadı." : "Hata kaydı yok."}</Empty></td></tr>}
        </TableCard>
      )}
      {open && (
        <Modal open wide title={`Hata ${open.errorNo}`} onClose={() => setOpen(null)}>
          <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-stone-500">Zaman</dt><dd>{dateTime(open.at)}</dd>
            <dt className="text-stone-500">İstek</dt><dd className="font-mono text-xs">{open.method} {open.path}</dd>
            <dt className="text-stone-500">Durum kodu</dt><dd>{open.status} · {open.code}</dd>
            <dt className="text-stone-500">Kullanıcı</dt><dd>{open.userName ?? "Oturum yok"}{open.userId ? ` (#${open.userId})` : ""}{open.userRole ? ` · ${open.userRole}` : ""}</dd>
            <dt className="text-stone-500">IP adresi</dt><dd className="font-mono text-xs">{open.ip ?? "-"}</dd>
            <dt className="text-stone-500">Tarayıcı</dt><dd className="break-all text-xs">{open.userAgent ?? "-"}</dd>
            <dt className="text-stone-500">Sorgu</dt><dd className="break-all font-mono text-xs">{open.query ?? "-"}</dd>
            <dt className="text-stone-500">İz numarası</dt><dd className="font-mono text-xs">{open.traceId ?? "-"}</dd>
            <dt className="text-stone-500">İleti</dt><dd>{open.message}</dd>
          </dl>
          <div className="mt-4">
            <div className="mb-1 text-xs font-medium text-stone-500">Teknik ayrıntı</div>
            <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-stone-50 p-3 font-mono text-xs text-stone-700">{open.detail}</pre>
          </div>
        </Modal>
      )}
    </div>
  );
}
