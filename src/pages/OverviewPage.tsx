import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import type { Overview } from "../api/types";
import type { PageProps } from "../App";
import { StatusDot } from "../components/common";
import { ErrorText, PageHeader, Spinner, StatTile } from "../components/ui";
import { bytes, dateTime, num } from "../lib";

export default function OverviewPage({ go }: PageProps) {
  const q = useQuery({ queryKey: ["overview"], queryFn: () => api.get<Overview>("/overview"), refetchInterval: 60_000 });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorText error={q.error} />;
  const { health: h, counts: c, pending: p } = q.data!;
  const diskPct = h.diskFreeBytes != null && h.diskTotalBytes ? Math.round((h.diskFreeBytes / h.diskTotalBytes) * 100) : null;

  const todo: { n: number; text: string; page: string }[] = [
    { n: p.passwordRequests, text: "dekan / bölüm başkanı şifre talebi bekliyor", page: "talepler" },
    { n: p.lockedAccounts, text: "kilitli hesap var", page: "kilitli" },
    { n: p.failedJobs, text: "arka plan işi başarısız oldu", page: "isler" },
    { n: p.errors24h, text: "beklenmeyen hata (son 24 saat)", page: "hatalar" },
    { n: p.securityEvents24h, text: "güvenlik olayı (son 24 saat)", page: "guvenlik" },
    { n: p.aiErrors24h, text: "başarısız yapay zekâ isteği (son 24 saat)", page: "yz-kullanim" },
  ].filter((t) => t.n > 0);

  return (
    <div>
      <PageHeader title="Genel bakış" subtitle={`Sürüm ${h.version} · API açılışı ${dateTime(h.startedAt)}`} />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card p-5">
          <div className="text-xs font-medium text-stone-500">Veritabanı</div>
          <div className="mt-2 text-lg font-semibold"><StatusDot ok={h.databaseOk}>{h.databaseOk ? "Çalışıyor" : "Erişilemiyor"}</StatusDot></div>
          <div className="mt-1 text-sm text-stone-500">{h.databaseOk ? `Boyut ${bytes(h.databaseSizeBytes)}` : h.databaseError}</div>
        </div>
        <div className="card p-5">
          <div className="text-xs font-medium text-stone-500">Son yedek</div>
          <div className="mt-2 text-lg font-semibold">
            <StatusDot ok={h.backupAvailable && !h.backupStale}>{h.lastBackupAt ? `${h.lastBackupHours} saat önce` : "Yedek yok"}</StatusDot>
          </div>
          <div className="mt-1 text-sm text-stone-500">{h.backupProblem ?? (h.backupStale ? "Yedek gecikmiş; Sistem yedeği sayfasını kontrol edin." : dateTime(h.lastBackupAt))}</div>
        </div>
        <div className="card p-5">
          <div className="text-xs font-medium text-stone-500">Disk</div>
          <div className="mt-2 text-lg font-semibold"><StatusDot ok={diskPct == null ? null : diskPct >= 10}>{bytes(h.diskFreeBytes)} boş</StatusDot></div>
          <div className="mt-1 text-sm text-stone-500">{diskPct == null ? "Bilgi alınamadı" : `Toplam ${bytes(h.diskTotalBytes)}, %${diskPct} boş`}</div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <StatTile label="Kullanıcı" value={num(c.users)} hint={`${num(c.activeUsers)} etkin`} />
        <StatTile label="Fakülte" value={num(c.faculties)} />
        <StatTile label="Bölüm" value={num(c.departments)} />
        <StatTile label="Ders" value={num(c.courses)} />
        <StatTile label="Sınav" value={num(c.exams)} />
        <StatTile label="Bakım modu" value={h.maintenance ? "Açık" : "Kapalı"} />
      </div>

      <div className="card mt-6 p-5">
        <h2 className="text-base font-semibold">Bekleyen işler</h2>
        {todo.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">Bekleyen iş yok.</p>
        ) : (
          <ul className="mt-3 divide-y divide-stone-100">
            {todo.map((t) => (
              <li key={t.page} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span><span className="font-semibold tabular-nums text-orange-700">{num(t.n)}</span> {t.text}</span>
                <button className="btn-outline btn-sm" onClick={() => go(t.page)}>Aç</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
