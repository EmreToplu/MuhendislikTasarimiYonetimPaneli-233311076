import { Fragment, useState } from "react";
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
  const [open, setOpen] = useState<Set<number>>(new Set());
  const flip = (id: number) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const faculties = (q.data ?? []).filter((u) => u.kind === "faculty");
  const deptsOf = (fid: number) => (q.data ?? []).filter((u) => u.kind === "department" && u.facultyId === fid)
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));
  const orphans = (q.data ?? []).filter((u) => u.kind === "department" && !faculties.some((f) => f.id === u.facultyId));
  const allOpen = faculties.length > 0 && faculties.every((f) => open.has(f.id));
  const cells = (u: AiUnit, muted: boolean) => (
    <>
      <td className="px-4 py-2.5 text-right tabular-nums">{num(u.requests30d)}</td>
      <td className={`px-4 py-2.5 text-right tabular-nums ${u.errors30d ? "text-red-700" : ""}`}>{num(u.errors30d)}</td>
      <td className="px-4 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
        <span className={muted ? "opacity-60" : ""}>
          <Switch label={`${u.name} yapay zekâ`} on={u.enabled} disabled={toggle.isPending} onChange={() => toggle.mutate(u)} />
        </span>
      </td>
    </>
  );

  return (
    <div>
      <PageHeader title="Birim bazında açma/kapama"
        subtitle="Yapay zekâyı bir fakülte ya da bölüm için kapatabilirsiniz. Fakülte kapalıysa bölüm ayarı ne olursa olsun o fakültede yapay zekâ çalışmaz. Bölümleri görmek için fakülte satırına tıklayın."
        actions={faculties.length > 0 ? <button className="btn-outline btn-sm" onClick={() => setOpen(allOpen ? new Set() : new Set(faculties.map((f) => f.id)))}>{allOpen ? "Hepsini kapat" : "Hepsini aç"}</button> : undefined} />
      {g.data && !g.data.aiEnabled && <div className="mb-4"><Alert kind="warning">Yapay zekâ bütün sistemde kapalı; buradaki ayarlar sistem genelinde açılınca geçerli olur.</Alert></div>}
      {q.isLoading ? <Spinner /> : q.error ? <ErrorText error={q.error} /> : (
        <TableCard head={<tr><th className="px-4 py-2.5">Birim</th><th className="px-4 py-2.5 text-right">İstek (30 gün)</th><th className="px-4 py-2.5 text-right">Hata</th><th className="px-4 py-2.5 text-right">Yapay zekâ</th></tr>}>
          {faculties.map((f) => {
            const depts = deptsOf(f.id);
            const isOpen = open.has(f.id);
            const offCount = depts.filter((d) => !d.enabled).length;
            return (
              <Fragment key={"f" + f.id}>
                <tr className={`cursor-pointer transition ${isOpen ? "bg-orange-50" : "hover:bg-orange-50/40"}`} onClick={() => flip(f.id)} aria-expanded={isOpen}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className={`inline-block w-3 text-xs text-stone-400 transition-transform ${isOpen ? "rotate-90" : ""}`}>▶</span>
                      <span className="font-semibold">{f.name}</span>
                      <span className="text-xs font-normal text-stone-500">{depts.length} bölüm{offCount ? ` · ${offCount} bölümde kapalı` : ""}</span>
                    </div>
                  </td>
                  {cells(f, false)}
                </tr>
                {isOpen && depts.map((d) => (
                  <tr key={"d" + d.id} className="bg-stone-50/50">
                    <td className="py-2.5 pl-12 pr-4 text-stone-700">
                      {d.name}
                      {!f.enabled && <span className="ml-2 text-xs text-stone-400">fakülte kapalı</span>}
                    </td>
                    {cells(d, !f.enabled)}
                  </tr>
                ))}
                {isOpen && depts.length === 0 && <tr className="bg-stone-50/50"><td colSpan={4} className="py-2.5 pl-12 text-sm text-stone-500">Bu fakültede bölüm yok.</td></tr>}
              </Fragment>
            );
          })}
          {orphans.map((d) => (
            <tr key={"o" + d.id}><td className="px-4 py-2.5 text-stone-700">{d.name}</td>{cells(d, false)}</tr>
          ))}
        </TableCard>
      )}
    </div>
  );
}
