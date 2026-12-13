// Panel sayfalarında ortak küçük parçalar: sayfalama, aç/kapa anahtarı, boş durum, tablo kabuğu.
import { Fragment, type ReactNode } from "react";

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-stone-100 px-4 py-3 text-sm text-stone-500">
      <span>{total.toLocaleString("tr-TR")} kayıt · Sayfa {page}/{pages}</span>
      <div className="flex gap-2">
        <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Önceki</button>
        <button className="btn-outline btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Sonraki</button>
      </div>
    </div>
  );
}

export function Switch({ on, onChange, disabled, label }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:opacity-50 ${on ? "bg-orange-500" : "bg-stone-300"}`}>
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${on ? "translate-x-5" : "translate-x-0.5"}`} />
    </button>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-4 py-10 text-center text-sm text-stone-400">{children}</div>;
}

/** Tablo kartı: başlık satırı açık gri, satırlar ince çizgili. */
export function TableCard({ head, children, footer }: { head: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-xs font-medium text-stone-500">{head}</thead>
          <tbody className="divide-y divide-stone-100">{children}</tbody>
        </table>
      </div>
      {footer}
    </div>
  );
}

export function StatusDot({ ok, children }: { ok: boolean | null; children: ReactNode }) {
  const c = ok === null ? "bg-stone-300" : ok ? "bg-emerald-500" : "bg-red-500";
  return <span className="inline-flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${c}`} />{children}</span>;
}

/** Etiket–değer ayrıntı listesi (kayıt satırı açılınca). */
export function Details({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-1.5 text-xs">
      {rows.map(([k, v]) => (
        <Fragment key={k}>
          <dt className="text-stone-500">{k}</dt>
          <dd className="break-all text-stone-800">{v}</dd>
        </Fragment>
      ))}
    </dl>
  );
}
