import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { AiGlobal, AiUnit } from "../../api/types";
import { Switch, TableCard } from "../../components/common";
import { errorText, useToast } from "../../components/feedback";
import { Alert, ErrorText, PageHeader, Spinner } from "../../components/ui";
import { num } from "../../lib";

export default function AiUnitsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ["ai-units"], queryFn: () => api.get<AiUnit[]>("/ai/units") });
  const g = useQuery({ queryKey: ["ai-global"], queryFn: () => api.get<AiGlobal>("/ai/global") });
  const toggle = useMutation({
    mutationFn: (u: AiUnit) => api.put(`/ai/units/${u.kind}/${u.id}`, { enabled: !u.enabled }),
    onSuccess: (_, u) => { qc.invalidateQueries({ queryKey: ["ai-units"] }); toast.success(`${u.name}: yapay zekâ ${u.enabled ? "kapatıldı" : "açıldı"}.`); },
    onError: (e) => toast.error(errorText(e)),
  });
  const facultyOff = (id: number | null) => !!q.data?.find((u) => u.kind === "faculty" && u.id === id && !u.enabled);

  return (
    <div>
      <PageHeader title="Birim bazında açma/kapama"
        subtitle="Yapay zekâyı bir fakülte ya da bölüm için kapatabilirsiniz. Fakülte kapalıysa bölüm ayarı ne olursa olsun o fakültede yapay zekâ çalışmaz." />
      {g.data && !g.data.aiEnabled && <div className="mb-4"><Alert kind="warning">Yapay zekâ bütün sistemde kapalı; buradaki ayarlar sistem genelinde açılınca geçerli olur.</Alert></div>}
      {q.isLoading ? <Spinner /> : q.error ? <ErrorText error={q.error} /> : (
        <TableCard head={<tr><th className="px-4 py-2.5">Birim</th><th className="px-4 py-2.5 text-right">İstek (30 gün)</th><th className="px-4 py-2.5 text-right">Hata</th><th className="px-4 py-2.5 text-right">Yapay zekâ</th></tr>}>
          {q.data!.map((u) => {
            const inherited = u.kind === "department" && facultyOff(u.facultyId);
            return (
              <tr key={u.kind + u.id} className={u.kind === "faculty" ? "bg-stone-50/60" : ""}>
                <td className={`px-4 py-2.5 ${u.kind === "faculty" ? "font-semibold" : "pl-10 text-stone-700"}`}>
                  {u.name}
                  {inherited && <span className="ml-2 text-xs font-normal text-stone-400">fakülte kapalı</span>}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums">{num(u.requests30d)}</td>
                <td className={`px-4 py-2.5 text-right tabular-nums ${u.errors30d ? "text-red-700" : ""}`}>{num(u.errors30d)}</td>
                <td className="px-4 py-2.5 text-right">
                  <Switch label={`${u.name} yapay zekâ`} on={u.enabled} disabled={toggle.isPending} onChange={() => toggle.mutate(u)} />
                </td>
              </tr>
            );
          })}
        </TableCard>
      )}
    </div>
  );
}
