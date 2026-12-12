import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { Job } from "../../api/types";
import type { PageProps } from "../../App";
import { Empty, TableCard } from "../../components/common";
import { errorText, useConfirm, useToast } from "../../components/feedback";
import { ErrorText, PageHeader, Spinner } from "../../components/ui";
import { dateTime } from "../../lib";

const STATE: Record<string, { label: string; cls: string }> = {
  Running: { label: "Çalışıyor", cls: "bg-sky-50 text-sky-700" },
  Succeeded: { label: "Tamamlandı", cls: "bg-emerald-50 text-emerald-700" },
  Failed: { label: "Başarısız", cls: "bg-red-50 text-red-700" },
  Scheduled: { label: "Zamanlandı", cls: "bg-stone-100 text-stone-600" },
  Unavailable: { label: "Kullanılamıyor", cls: "bg-amber-50 text-amber-700" },
};

export default function JobsPage({ go }: PageProps) {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const q = useQuery({
    queryKey: ["jobs"], queryFn: () => api.get<Job[]>("/jobs"),
    refetchInterval: (query) => (query.state.data?.some((j) => j.state === "Running") ? 3000 : 30_000),
  });
  const restart = useMutation({
    mutationFn: (j: Job) => api.post<Job>(`/jobs/bologna/${j.departmentId}/restart`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["jobs"] }); toast.success("Bologna aktarımı yeniden başlatıldı."); },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <div>
      <PageHeader title="Arka plan işleri"
        subtitle="Bologna ders aktarımları ve otomatik yedek. Bologna aktarımları API yeniden başlatılınca listeden düşer; başarısız aktarım bölümün kayıtlı adresinden yeniden başlatılabilir." />
      {q.isLoading ? <Spinner /> : q.error ? <ErrorText error={q.error} /> : (
        <TableCard head={<tr><th className="px-4 py-2.5">İş</th><th className="px-4 py-2.5">Durum</th><th className="px-4 py-2.5">Başlangıç / son çalışma</th><th className="px-4 py-2.5">Bitiş / sonraki</th><th className="px-4 py-2.5 text-right">İşlem</th></tr>}>
          {q.data!.map((j, i) => {
            const st = STATE[j.state] ?? { label: j.state, cls: "bg-stone-100 text-stone-600" };
            return (
              <tr key={i} className="align-top">
                <td className="px-4 py-3">
                  <div className="font-medium">{j.name}</div>
                  {j.state === "Running" && j.total > 0 && <div className="text-xs text-stone-500">{j.done}/{j.total} ders</div>}
                  {j.error && <div className="mt-1 max-w-lg text-xs text-red-700">{j.error}</div>}
                </td>
                <td className="px-4 py-3"><span className={`badge ${st.cls}`}>{st.label}</span></td>
                <td className="whitespace-nowrap px-4 py-3 text-stone-600">{dateTime(j.startedAt)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-stone-600">{dateTime(j.finishedAt)}</td>
                <td className="px-4 py-3 text-right">
                  {j.kind === "bologna" && j.canRestart && (
                    <button className="btn-outline btn-sm" disabled={restart.isPending}
                      onClick={async () => { if (await confirm({ title: "Aktarım yeniden başlatılsın mı?", message: "Bölümün ders kataloğu Bologna'dan yeniden çekilir. Elle düzenlenen dersler korunur.", confirmText: "Başlat" })) restart.mutate(j); }}>
                      Yeniden başlat
                    </button>
                  )}
                  {j.kind === "backup" && <button className="btn-outline btn-sm" onClick={() => go("yedek")}>Yedek ayarları</button>}
                </td>
              </tr>
            );
          })}
          {q.data!.length === 0 && <tr><td colSpan={5}><Empty>İş yok.</Empty></td></tr>}
        </TableCard>
      )}
    </div>
  );
}
