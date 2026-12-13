import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import type {
  BiCourse, BiDepartment, BiDepartmentDetail, BiFacultyRow, BiPreview, BiScan, BiSettings, BiStatus, BiUnit,
} from "../../api/types";
import { Empty, TableCard } from "../../components/common";
import { errorText, useConfirm, useToast } from "../../components/feedback";
import { Alert, ErrorText, Modal, PageHeader, Spinner } from "../../components/ui";
import { dateTime, num } from "../../lib";

/**
 * Bologna'dan aktarma. Sayfa: kaynak adresi + sistemdeki birimler tablosu (son güncelleme). "Birimleri tara" penceresi
 * (1 birim seç, 2 çek) çekimi başlatıp kapanır; çekim arka planda sürer, ilerleme tabloda görünür. Bitince sağdan açılan
 * inceleme paneli kendiliğinden açılır (kapatılabilir, "İncelemeyi aç" ile yeniden açılır). Onaylanınca sisteme işlenir.
 */
export default function BolognaPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const settings = useQuery({ queryKey: ["bi-settings"], queryFn: () => api.get<BiSettings>("/bologna/settings") });
  const faculties = useQuery({ queryKey: ["bi-faculties"], queryFn: () => api.get<BiFacultyRow[]>("/bologna/faculties") });
  const status = useQuery({
    queryKey: ["bi-status"],
    queryFn: () => api.get<BiStatus>("/bologna/status"),
    refetchInterval: (q) => (q.state.data?.state === "Running" || q.state.data?.state === "Applying" ? 1500
      : q.state.data?.outcomesState === "Running" ? 3000 : 15_000),
  });
  const [url, setUrl] = useState("");
  const [scanOpen, setScanOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  useEffect(() => { if (settings.data) setUrl(settings.data.url); }, [settings.data]);

  // Çekim bitince inceleme paneli kendiliğinden açılır; uygulanınca tablo tazelenir
  const prev = useRef<string | undefined>(undefined);
  const prevOut = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    // Onaydan sonra çıktılar da bitince tablo (çıktı sayıları) tazelenir
    const out = status.data?.outcomesState;
    if (prevOut.current === "Running" && out === "Done" && status.data?.state === "Applied") {
      toast.success("Öğrenim çıktıları da işlendi.");
      qc.invalidateQueries({ queryKey: ["bi-faculties"] });
    }
    prevOut.current = out;
  }, [status.data, qc, toast]);
  useEffect(() => {
    const st = status.data?.state;
    if (prev.current === "Running" && st === "Ready") setPanelOpen(true);   // panelin açılması yeterli bildirim
    if (prev.current === "Running" && st === "Failed") toast.error(status.data?.error ?? "Aktarım başarısız oldu.");
    if (prev.current === "Applying" && st === "Applied") {
      toast.success("Bologna verileri sisteme işlendi.");
      qc.invalidateQueries({ queryKey: ["bi-faculties"] });
      qc.invalidateQueries({ queryKey: ["faculties"] });
      qc.invalidateQueries({ queryKey: ["departments"] });
    }
    prev.current = st;
  }, [status.data, qc, toast]);

  const saveUrl = useMutation({
    mutationFn: (u: string) => api.put<BiSettings>("/bologna/settings", { url: u }),
    onSuccess: (s) => { qc.setQueryData(["bi-settings"], s); setUrl(s.url); toast.success("Kaynak adresi kaydedildi."); },
    onError: (e) => toast.error(errorText(e)),
  });
  const startOne = useMutation({
    mutationFn: (name: string) => api.post<BiStatus>("/bologna/start", { url, units: [name] }),
    onSuccess: (s) => { qc.setQueryData(["bi-status"], s); prev.current = "Running"; },
    onError: (e) => toast.error(errorText(e)),
  });

  const st = status.data;
  const busy = st?.state === "Running" || st?.state === "Applying";
  const dirtyUrl = !!settings.data && url.trim() !== settings.data.url;

  return (
    <div>
      <PageHeader title="Bologna'dan aktarma"
        subtitle="Bologna Birimler sayfasından fakülteleri, bölümleri, dersleri ve derslerin öğrenme çıktılarını sisteme aktarın. Enstitüler listelenmez. Çekilen veriler önce incelemeye gelir; siz onaylamadan sisteme işlenmez." />

      <div className="card mb-4 p-4">
        <label className="label">Kaynak adresi (Bologna Birimler sayfası)</label>
        <div className="flex flex-wrap gap-2">
          <input className="input min-w-[280px] flex-1 font-mono text-sm" value={url} onChange={(e) => setUrl(e.target.value)} />
          {settings.data && url.trim() !== settings.data.defaultUrl && (
            <button className="btn-outline" onClick={() => setUrl(settings.data!.defaultUrl)}>Varsayılana dön</button>
          )}
          {dirtyUrl && <button className="btn-outline" disabled={saveUrl.isPending} onClick={() => saveUrl.mutate(url)}>Adresi kaydet</button>}
          <button className="btn-primary" disabled={busy} onClick={() => setScanOpen(true)}>Birimleri tara</button>
        </div>
        {dirtyUrl && <p className="mt-1.5 text-xs text-stone-500">Kaydetmeden tararsanız bu adres yalnızca bu tarama için kullanılır.</p>}
      </div>

      {st && st.state !== "Idle" && <JobBanner st={st} onOpen={() => setPanelOpen(true)} />}

      {faculties.isLoading ? <Spinner /> : faculties.error ? <ErrorText error={faculties.error} /> : (
        <TableCard head={<tr>
          <th className="px-4 py-2.5">Birim</th><th className="px-4 py-2.5 text-right">Bölüm</th><th className="px-4 py-2.5 text-right">Ders</th>
          <th className="px-4 py-2.5 text-right">Öğrenme çıktısı</th><th className="px-4 py-2.5">Son güncelleme</th><th className="px-4 py-2.5 text-right">İşlem</th>
        </tr>}>
          {faculties.data!.map((f) => {
            const running = busy && st!.units.some((u) => u.toLocaleLowerCase("tr") === f.name.toLocaleLowerCase("tr"));
            return (
              <tr key={f.id} className={running ? "bg-orange-50/50" : ""}>
                <td className="px-4 py-3">
                  <div className="font-medium">{f.name}</div>
                  {!f.isActive && <span className="badge bg-stone-100 text-stone-600">Pasif</span>}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{num(f.departmentCount)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{num(f.catalogCourseCount)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{num(f.outcomeCount)}</td>
                <td className="px-4 py-3 text-stone-600">
                  {running ? <span className="text-orange-700">Çekiliyor…</span> : f.bolognaSyncedAt ? dateTime(f.bolognaSyncedAt) : <span className="text-stone-400">Hiç aktarılmadı</span>}
                </td>
                <td className="px-4 py-3 text-right">
                  <button className="btn-outline btn-sm" disabled={busy || startOne.isPending} onClick={() => startOne.mutate(f.name)}
                    title="Yalnızca bu birimi Bologna'dan çeker">Güncelle</button>
                </td>
              </tr>
            );
          })}
          {faculties.data!.length === 0 && <tr><td colSpan={6}><Empty>Sistemde birim yok. "Birimleri tara" ile Bologna'dan aktarın.</Empty></td></tr>}
        </TableCard>
      )}
      <p className="mt-2 text-xs text-stone-500">
        Bologna'daki adıyla sistemde bulunmayan birimler tabloda görünmez; taramada "Yeni" olarak listelenir ve onaylanınca eklenir.
      </p>

      {scanOpen && <ScanDialog url={url} onClose={() => setScanOpen(false)}
        onStarted={(s) => { qc.setQueryData(["bi-status"], s); prev.current = "Running"; setScanOpen(false); toast.success("Veriler arka planda çekiliyor. Bitince inceleme paneli açılır."); }} />}
      {panelOpen && st && (st.state === "Ready" || st.state === "Applying" || st.state === "Applied") &&
        <ReviewPanel st={st} onClose={() => setPanelOpen(false)} />}
    </div>
  );
}

function JobBanner({ st, onOpen }: { st: BiStatus; onOpen: () => void }) {
  const pct = st.state === "Running" ? Math.round((st.programsTotal ? st.programsDone / st.programsTotal : 0) * 100) : 100;
  const outRunning = st.outcomesState === "Running" && (st.state === "Ready" || st.state === "Applying" || st.state === "Applied");
  const outPct = st.outcomesTotal ? Math.round((st.outcomesDone / st.outcomesTotal) * 100) : 0;
  const units = st.units.length > 3 ? `${st.units.slice(0, 3).join(", ")} ve ${st.units.length - 3} birim daha` : st.units.join(", ");
  return (
    <div className={`card mb-4 border p-4 ${st.state === "Failed" ? "border-red-200" : "border-orange-200"}`}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          {st.state === "Running" && <div className="text-sm font-medium">Ders listeleri çekiliyor: {units}</div>}
          {st.state === "Ready" && <div className="text-sm font-medium">Ders listeleri çekildi, onayınızı bekliyor: {units}</div>}
          {st.state === "Applying" && <div className="text-sm font-medium">Sisteme işleniyor… {st.message ?? ""}</div>}
          {st.state === "Applied" && <div className="text-sm font-medium">Aktarım tamamlandı: {units}</div>}
          {st.state === "Failed" && <div className="text-sm font-medium text-red-700">Aktarım başarısız: {st.error}</div>}
          <div className="mt-0.5 text-xs text-stone-500">
            {st.state === "Running"
              ? `${num(st.programsDone)} / ${num(st.programsTotal)} bölüm · ${num(st.coursesTotal)} ders`
              : `${st.startedBy ?? ""} · ${dateTime(st.startedAt)}`}
          </div>
          {outRunning && (
            <div className="mt-2 text-xs text-stone-600">
              Öğrenim çıktıları arkada çekiliyor: {num(st.outcomesDone)} / {num(st.outcomesTotal)} ders.{" "}
              {st.state === "Ready" ? "Beklemeden onaylayabilirsiniz; onaydan sonra gelen çıktılar da işlenir." : "Geldikçe ilgili bölümlere yazılıyor."}
              <div className="mt-1 h-1.5 w-full max-w-md rounded-full bg-stone-100"><div className="h-1.5 rounded-full bg-orange-400 transition-all" style={{ width: `${outPct}%` }} /></div>
            </div>
          )}
          {st.state === "Applied" && st.outcomesState === "Done" && (
            <div className="mt-1 text-xs text-stone-500">Öğrenim çıktıları da işlendi{st.outcomeFailures ? `; ${num(st.outcomeFailures)} dersin çıktısı okunamadı` : ""}.</div>
          )}
        </div>
        {st.state === "Running" && (
          <div className="h-2 w-48 rounded-full bg-orange-100"><div className="h-2 rounded-full bg-orange-500 transition-all" style={{ width: `${pct}%` }} /></div>
        )}
        {(st.state === "Ready" || st.state === "Applying" || st.state === "Applied") && (
          <button className={st.state === "Ready" ? "btn-primary" : "btn-outline"} onClick={onOpen}>
            {st.state === "Applied" ? "Sonucu gör" : "İncelemeyi aç"}
          </button>
        )}
      </div>
    </div>
  );
}

// =============================================================================================== Pencere: 1 birim seç, 2 çek
type Filter = "all" | "fakulte" | "myo" | "diger";
const kindOf = (n: string): Filter => (/fakülte/i.test(n) ? "fakulte" : /meslek yüksekokulu/i.test(n) ? "myo" : "diger");

function ScanDialog({ url, onClose, onStarted }: { url: string; onClose: () => void; onStarted: (s: BiStatus) => void }) {
  const scan = useQuery({ queryKey: ["bi-scan", url], queryFn: () => api.post<BiScan>("/bologna/scan", { url }), retry: false, staleTime: 60_000 });
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const start = useMutation({ mutationFn: () => api.post<BiStatus>("/bologna/start", { url, units: [...sel] }), onSuccess: onStarted });

  const units = scan.data?.units ?? [];
  const shown = units.filter((u) => (filter === "all" || kindOf(u.name) === filter) && u.name.toLocaleLowerCase("tr").includes(q.toLocaleLowerCase("tr")));
  const allShownSelected = shown.length > 0 && shown.every((u) => sel.has(u.name));
  const toggle = (n: string) => setSel((s) => { const x = new Set(s); if (x.has(n)) x.delete(n); else x.add(n); return x; });
  const toggleShown = () => setSel((s) => { const x = new Set(s); shown.forEach((u) => (allShownSelected ? x.delete(u.name) : x.add(u.name))); return x; });
  const programs = units.filter((u) => sel.has(u.name)).reduce((a, u) => a + u.programCount, 0);
  const count = (f: Filter) => units.filter((u) => f === "all" || kindOf(u.name) === f).length;

  return (
    <Modal open wide title="Bologna'dan aktarma" onClose={onClose}
      footer={<>
        <button className="btn-outline" onClick={onClose}>Vazgeç</button>
        <button className="btn-primary" disabled={sel.size === 0 || start.isPending} onClick={() => start.mutate()}>
          {start.isPending ? "Başlatılıyor…" : `Verileri çekmeye başla${sel.size ? ` (${sel.size} birim)` : ""}`}
        </button>
      </>}>
      <div className="space-y-4">
        <div className="flex gap-2 text-xs">
          <span className="rounded-full bg-orange-100 px-3 py-1 font-medium text-orange-800">1 Birim seç</span>
          <span className="rounded-full bg-stone-100 px-3 py-1 text-stone-500">2 Verileri çek</span>
        </div>
        {scan.isLoading ? <Spinner label="Birimler sayfası taranıyor…" /> : scan.error ? <ErrorText error={scan.error} /> : (
          <>
            <p className="text-sm text-stone-600">
              Bu adreste gördüğüm birimler aşağıda. Hangi birimlerin bölümlerini, derslerini ve öğrenme çıktılarını güncellemek istiyorsunuz?
              {scan.data!.skippedInstitutes > 0 && <span className="text-stone-400"> ({scan.data!.skippedInstitutes} enstitü listelenmedi.)</span>}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {([["all", "Tümü"], ["fakulte", "Fakülteler"], ["myo", "Meslek yüksekokulları"], ["diger", "Diğer"]] as [Filter, string][]).map(([f, l]) => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`rounded-full px-3 py-1 text-xs ring-1 ${filter === f ? "bg-orange-50 font-medium text-orange-800 ring-orange-300" : "text-stone-600 ring-stone-200 hover:bg-stone-50"}`}>
                  {l} {count(f)}
                </button>
              ))}
              <input className="input ml-auto h-8 w-48 text-sm" placeholder="Birim ara" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="max-h-[50vh] overflow-y-auto rounded-xl border border-stone-200">
              <label className="flex cursor-pointer items-center gap-3 border-b border-stone-100 bg-stone-50 px-4 py-2.5 text-sm font-medium">
                <input type="checkbox" className="accent-orange-500" checked={allShownSelected} onChange={toggleShown} />
                {filter === "all" && !q ? "Tümünü seç" : "Listelenenlerin tümünü seç"}
              </label>
              {shown.map((u) => (
                <label key={u.name} className={`flex cursor-pointer items-center gap-3 border-b border-stone-100 px-4 py-2.5 text-sm last:border-0 ${sel.has(u.name) ? "bg-orange-50/60" : "hover:bg-stone-50"}`}>
                  <input type="checkbox" className="accent-orange-500" checked={sel.has(u.name)} onChange={() => toggle(u.name)} />
                  <span className="flex-1">{u.name}</span>
                  <span className="text-xs text-stone-500">{u.programCount} bölüm</span>
                  {u.inSystem
                    ? <span className="w-40 text-right text-xs text-stone-500">{u.lastSyncedAt ? `Güncel: ${dateTime(u.lastSyncedAt)}` : "Sistemde var"}</span>
                    : <span className="w-40 text-right"><span className="badge bg-emerald-50 text-emerald-700">Yeni</span></span>}
                </label>
              ))}
              {shown.length === 0 && <Empty>Birim bulunamadı.</Empty>}
            </div>
            <p className="text-xs text-stone-500">
              {sel.size > 0 ? `${sel.size} birim, ${programs} bölüm seçildi. ` : ""}
              Çekme arka planda sürer; bu pencere kapanır, ilerlemeyi sayfada görürsünüz. Bölümler aynı anda paralel çekilir.
            </p>
            <ErrorText error={start.error} />
          </>
        )}
      </div>
    </Modal>
  );
}

// =============================================================================================== Sağdan açılan inceleme paneli
type Tab = "preview" | "missing" | "errors";

function ReviewPanel({ st, onClose }: { st: BiStatus; onClose: () => void }) {
  const qc = useQueryClient();
  const confirm = useConfirm();
  const outRunning = st.outcomesState === "Running";
  const preview = useQuery({
    queryKey: ["bi-preview", st.startedAt], queryFn: () => api.get<BiPreview>("/bologna/preview"),
    enabled: st.state !== "Applied" || !st.applied,
    refetchInterval: outRunning ? 5000 : false,   // okunamayan çıktı listeleri güncellensin
  });
  const [tab, setTab] = useState<Tab>("preview");
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [courseDec, setCourseDec] = useState<Record<string, Record<string, "keep" | "delete">>>({});
  const [deptDec, setDeptDec] = useState<Record<number, "keep" | "passive">>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const apply = useMutation({
    mutationFn: () => api.post<BiStatus>("/bologna/apply", {
      excludedPrograms: [...excluded],
      missingCourses: courseDec,
      missingDepartments: deptDec,
    }),
    onSuccess: (s) => qc.setQueryData(["bi-status"], s),
  });
  const discard = useMutation({
    mutationFn: () => api.post("/bologna/discard"),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["bi-status"] }); onClose(); },
  });

  const p = preview.data;
  const missingDepts = useMemo(() => (p?.units ?? []).flatMap((u) => u.missingDepartments.map((d) => ({ unit: u.name, ...d }))), [p]);
  const errorDepts = useMemo(() => (p?.units ?? []).flatMap((u) => u.departments.filter((d) => d.error || d.outcomeFailures.length).map((d) => ({ unit: u.name, ...d }))), [p]);
  const missingCount = (p?.units ?? []).flatMap((u) => u.departments).filter((d) => !excluded.has(d.key)).reduce((a, d) => a + d.missingCount, 0);
  const decided = Object.entries(courseDec).filter(([k]) => !excluded.has(k)).reduce((a, [, v]) => a + Object.keys(v).length, 0);
  const undecided = Math.max(0, missingCount - decided);

  const submit = async () => {
    const ok = await confirm({
      title: "Veriler sisteme işlensin mi?",
      message: `${p!.totals.units} birimin ${p!.totals.departments - excluded.size} bölümü işlenecek. Yeni fakülte ve bölümler eklenir, ders katalogları ve öğrenme çıktıları güncellenir. Açılmış dersler, sınavlar ve notlar silinmez.`
        + (outRunning ? ` Öğrenim çıktılarının ${num(st.outcomesTotal - st.outcomesDone)} tanesi henüz gelmedi; onaydan sonra arkada çekilip bu bölümlere yazılacak.` : ""),
      confirmText: "Onayla ve işle",
    });
    if (ok) apply.mutate();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onMouseDown={onClose}>
      <aside role="dialog" aria-label="Bologna aktarımı incelemesi" onMouseDown={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-3xl flex-col border-l-4 border-orange-500 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-stone-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold">Bologna aktarımı: inceleme</h2>
            <p className="text-sm text-stone-500">{st.units.join(", ")} · {dateTime(st.finishedAt ?? st.startedAt)}</p>
          </div>
          <button className="btn-outline btn-sm" onClick={onClose}>Kapat</button>
        </div>

        {st.state === "Applied" && st.applied ? (
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <Alert kind="success">Aktarım sisteme işlendi.</Alert>
            {outRunning && (
              <Alert kind="info">Öğrenim çıktıları arkada çekilmeye devam ediyor: {num(st.outcomesDone)} / {num(st.outcomesTotal)} ders. Geldikçe ilgili bölümlerin kataloğuna ve açılmış derslerine yazılıyor; bu pencereyi kapatabilirsiniz.</Alert>
            )}
            {st.outcomesState === "Done" && (
              <Alert kind="success">Öğrenim çıktıları da işlendi{st.outcomeFailures ? `; ${num(st.outcomeFailures)} dersin çıktısı Bologna'dan okunamadı` : ""}.</Alert>
            )}
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              {([["Yeni birim", st.applied.newFaculties], ["Yeni bölüm", st.applied.newDepartments], ["Güncellenen bölüm", st.applied.updatedDepartments],
                ["Katalog dersi", st.applied.courses], ["Silinen ders", st.applied.deletedCourses], ["Saklanan ders", st.applied.keptCourses],
                ["Pasife alınan bölüm", st.applied.passiveDepartments], ["Aktarılmayan bölüm", st.applied.skippedPrograms]] as [string, number][]).map(([k, v]) => (
                <div key={k} className="rounded-xl bg-stone-50 p-3"><dt className="text-xs text-stone-500">{k}</dt><dd className="text-xl font-semibold tabular-nums">{num(v)}</dd></div>
              ))}
            </dl>
            <p className="text-sm text-stone-500">Bölüm başkanlarını ilgili fakültenin dekanı atar. Yeni fakülteye dekan atamak için Fakülteler sayfasını kullanın.</p>
          </div>
        ) : preview.isLoading || !p ? <div className="px-6"><Spinner /></div> : preview.error ? <div className="px-6 py-4"><ErrorText error={preview.error} /></div> : (
          <>
            <div className="flex flex-wrap gap-2 border-b border-stone-100 px-6 py-3 text-xs">
              <Chip tone="green">Yeni birim {p.totals.newFaculties}</Chip>
              <Chip tone="green">Yeni bölüm {p.totals.newDepartments}</Chip>
              <Chip tone="green">Yeni ders {p.totals.newCourses}</Chip>
              <Chip tone="orange">Değişen ders {p.totals.changedCourses}</Chip>
              <Chip tone="gray">Aynı {p.totals.sameCourses}</Chip>
              <Chip tone="red">Bologna'da yok {p.totals.missingCourses + p.totals.missingDepartments}</Chip>
              {p.totals.errors > 0 && <Chip tone="red">Hatalı {p.totals.errors}</Chip>}
              <Chip tone="gray">Öğrenme çıktısı {num(st.totals?.outcomes ?? p.totals.outcomes)}{outRunning ? ` (${num(st.outcomesDone)} / ${num(st.outcomesTotal)} ders okundu)` : ""}</Chip>
            </div>
            {outRunning && st.state === "Ready" && (
              <div className="border-b border-stone-100 bg-orange-50 px-6 py-2 text-xs text-orange-800">
                Ders listeleri hazır. Öğrenim çıktıları arkada çekiliyor; Bologna sitesi ders başına 1-2 saniyede yanıt verdiği için bu kısım birkaç dakika sürebilir. Beklemeden onaylayabilirsiniz, sonradan gelen çıktılar da işlenir.
              </div>
            )}
            <div className="flex gap-1 border-b border-stone-200 px-6">
              {([["preview", "Önizleme"], ["missing", `Bologna'da olmayanlar${missingCount + missingDepts.length ? ` (${missingCount + missingDepts.length})` : ""}`],
                ["errors", `Hatalar${errorDepts.length ? ` (${errorDepts.length})` : ""}`]] as [Tab, string][]).map(([t, l]) => (
                <button key={t} onClick={() => setTab(t)}
                  className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${tab === t ? "border-orange-500 text-orange-700" : "border-transparent text-stone-500 hover:text-stone-800"}`}>{l}</button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {tab === "preview" && p.units.map((u) => (
                <UnitNode key={u.name} unit={u} excluded={excluded}
                  toggle={(k) => setExcluded((s) => { const x = new Set(s); if (x.has(k)) x.delete(k); else x.add(k); return x; })} />
              ))}
              {tab === "missing" && (
                <MissingTab units={p.units} excluded={excluded} courseDec={courseDec} setCourseDec={setCourseDec}
                  missingDepts={missingDepts} deptDec={deptDec} setDeptDec={setDeptDec} />
              )}
              {tab === "errors" && (errorDepts.length === 0 ? <Empty>Hata yok; bütün bölümler ve öğrenme çıktıları okundu.</Empty> : (
                <div className="space-y-2">
                  {errorDepts.map((d) => (
                    <div key={d.key} className="rounded-xl border border-red-200 p-3 text-sm">
                      <div className="font-medium">{d.unit} · {d.name}</div>
                      {d.error && <div className="text-red-700">{d.error} Bu bölüm aktarılmaz; sistemdeki hâli değişmez.</div>}
                      {d.outcomeFailures.length > 0 && <div className="text-stone-600">Öğrenme çıktısı okunamayan dersler: {d.outcomeFailures.join(", ")}</div>}
                      <a className="text-xs text-orange-700 underline" href={d.key} target="_blank" rel="noreferrer">Bologna'da aç</a>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 px-6 py-4">
              <div className="text-xs text-stone-500">
                {undecided > 0 ? <span className="text-red-700">Bologna'da olmayan {undecided} ders için karar bekleniyor.</span> : "Bütün kararlar verildi."}
                {excluded.size > 0 && <> · {excluded.size} bölüm aktarılmayacak</>}
                {st.error && <div className="text-red-700">{st.error}</div>}
              </div>
              <div className="flex gap-2">
                <button className="btn-outline" disabled={discard.isPending || st.state === "Applying"}
                  onClick={async () => { if (await confirm({ title: "Çekilen veriler silinsin mi?", message: "Sisteme hiçbir şey işlenmez; yeniden aktarmak için birimleri tekrar taramanız gerekir.", confirmText: "Vazgeç ve sil", tone: "danger" })) discard.mutate(); }}>
                  Vazgeç
                </button>
                <button className="btn-primary" disabled={undecided > 0 || apply.isPending || st.state === "Applying"} onClick={submit}
                  title={undecided > 0 ? "Önce Bologna'da olmayan dersler için Sakla ya da Sil seçin" : undefined}>
                  {st.state === "Applying" ? "İşleniyor…" : "Onayla ve işle"}
                </button>
              </div>
            </div>
            {apply.error && <div className="px-6 pb-3"><ErrorText error={apply.error} /></div>}
          </>
        )}
      </aside>
    </div>
  );
}

function Chip({ tone, children }: { tone: "green" | "orange" | "red" | "gray"; children: React.ReactNode }) {
  const cls = { green: "bg-emerald-50 text-emerald-800", orange: "bg-orange-50 text-orange-800", red: "bg-red-50 text-red-800", gray: "bg-stone-100 text-stone-700" }[tone];
  return <span className={`rounded-md px-2 py-1 font-medium ${cls}`}>{children}</span>;
}

function UnitNode({ unit, excluded, toggle }: { unit: BiUnit; excluded: Set<string>; toggle: (k: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-2 rounded-xl border border-stone-200">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-4 py-3 text-left">
        <span className="w-4 text-stone-400">{open ? "▾" : "▸"}</span>
        <span className="flex-1 font-medium">{unit.name}</span>
        {unit.isNew && <span className="badge bg-emerald-50 text-emerald-700">Yeni birim</span>}
        <span className="text-xs text-stone-500">{unit.departments.length} bölüm</span>
      </button>
      {open && (
        <div className="border-t border-stone-100 px-2 pb-2">
          {unit.departments.map((d) => <DeptNode key={d.key} d={d} excluded={excluded.has(d.key)} toggle={() => toggle(d.key)} />)}
        </div>
      )}
    </div>
  );
}

const STATUS: Record<BiCourse["status"], { label: string; cls: string }> = {
  new: { label: "yeni", cls: "text-emerald-700" },
  changed: { label: "değişti", cls: "text-orange-700" },
  same: { label: "aynı", cls: "text-stone-400" },
  edited: { label: "elle düzenlenmiş, korunur", cls: "text-sky-700" },
};

function DeptNode({ d, excluded, toggle }: { d: BiDepartment; excluded: boolean; toggle: () => void }) {
  const [open, setOpen] = useState(false);
  const detail = useQuery({
    queryKey: ["bi-dept", d.key],
    queryFn: () => api.get<BiDepartmentDetail>(`/bologna/preview/department?key=${encodeURIComponent(d.key)}`),
    enabled: open && !d.error,
    refetchInterval: (q) => (q.state.data?.courses.some((c) => c.outcomeCount === null) ? 4000 : false),
  });
  return (
    <div className={`mt-1 rounded-lg ${excluded ? "opacity-50" : ""}`}>
      <div className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-stone-50">
        <button onClick={() => setOpen(!open)} disabled={!!d.error} className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm">
          <span className="w-4 text-stone-400">{d.error ? "·" : open ? "▾" : "▸"}</span>
          <span className={`truncate ${excluded ? "line-through" : ""}`}>{d.name}</span>
          <span className="shrink-0 text-xs text-stone-400">{d.programType}</span>
          {d.isNew && <span className="badge shrink-0 bg-emerald-50 text-emerald-700">Yeni bölüm</span>}
          {d.error && <span className="badge shrink-0 bg-red-50 text-red-700">Çekilemedi</span>}
        </button>
        {!d.error && (
          <span className="hidden shrink-0 text-xs text-stone-500 sm:inline">
            {d.newCount > 0 && <span className="text-emerald-700">{d.newCount} yeni · </span>}
            {d.changedCount > 0 && <span className="text-orange-700">{d.changedCount} değişen · </span>}
            {d.sameCount} aynı{d.missingCount > 0 && <span className="text-red-700"> · {d.missingCount} Bologna'da yok</span>}
          </span>
        )}
        <button className={excluded ? "btn-gold btn-sm" : "btn-danger btn-sm"} onClick={toggle}
          title={excluded ? "Bölümü yeniden aktarıma ekle" : "Bu bölümü aktarmadan çıkar; sistemde varsa hâli değişmez"}>
          {excluded ? "Geri al" : "Çıkar"}
        </button>
      </div>
      {open && !d.error && (
        <div className="mb-2 ml-9 mr-2 rounded-lg border border-stone-100">
          {detail.isLoading ? <Spinner /> : detail.error ? <ErrorText error={detail.error} /> : (
            <table className="w-full text-xs">
              <thead className="bg-stone-50 text-left text-stone-500">
                <tr><th className="px-3 py-1.5">Kod</th><th className="px-3 py-1.5">Ders</th><th className="px-3 py-1.5 text-right">Yy</th><th className="px-3 py-1.5 text-right">AKTS</th><th className="px-3 py-1.5 text-right">ÖÇ</th><th className="px-3 py-1.5">Durum</th></tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {detail.data!.courses.map((c) => (
                  <tr key={c.code}>
                    <td className="whitespace-nowrap px-3 py-1.5 font-mono">{c.code}</td>
                    <td className="px-3 py-1.5"><div>{c.name}</div>{c.coordinator && <div className="text-stone-400">{c.coordinator}</div>}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{c.semester}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{c.ects}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums" title={c.outcomeCount === null ? "Öğrenim çıktıları henüz çekilmedi" : undefined}>{c.outcomeCount ?? <span className="text-stone-300">…</span>}</td>
                    <td className={`px-3 py-1.5 ${STATUS[c.status].cls}`}>{STATUS[c.status].label}{c.changes ? `: ${c.changes}` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

function MissingTab({ units, excluded, courseDec, setCourseDec, missingDepts, deptDec, setDeptDec }: {
  units: BiUnit[]; excluded: Set<string>;
  courseDec: Record<string, Record<string, "keep" | "delete">>;
  setCourseDec: (f: (x: Record<string, Record<string, "keep" | "delete">>) => Record<string, Record<string, "keep" | "delete">>) => void;
  missingDepts: { unit: string; departmentId: number; name: string; catalogCourseCount: number; isActive: boolean }[];
  deptDec: Record<number, "keep" | "passive">; setDeptDec: (f: (x: Record<number, "keep" | "passive">) => Record<number, "keep" | "passive">) => void;
}) {
  const depts = units.flatMap((u) => u.departments.filter((d) => d.missingCount > 0 && !excluded.has(d.key)).map((d) => ({ unit: u.name, ...d })));
  const toast = useToast();
  const setAll = async (v: "keep" | "delete") => {
    try {
      const details = await Promise.all(depts.map((d) => api.get<BiDepartmentDetail>(`/bologna/preview/department?key=${encodeURIComponent(d.key)}`)));
      setCourseDec(() => Object.fromEntries(details.map((x) => [x.key, Object.fromEntries(x.missing.map((m) => [m.code, v]))])));
    } catch (e) { toast.error(errorText(e)); }
  };
  if (depts.length === 0 && missingDepts.length === 0) return <Empty>Sistemde olup Bologna'da bulunmayan ders ya da bölüm yok.</Empty>;
  return (
    <div className="space-y-5">
      {depts.length > 0 && (
        <section>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Sistemdeki katalogda olup Bologna'da görünmeyen dersler</h3>
            <div className="flex gap-1.5">
              <button className="btn-outline btn-sm" onClick={() => setAll("keep")}>Hepsini sakla</button>
              <button className="btn-outline btn-sm" onClick={() => setAll("delete")}>Hepsini sil</button>
            </div>
          </div>
          <p className="mb-2 text-xs text-stone-500">
            Sakla: ders bölüm kataloğunda kalır. Sil: ders bölüm kataloğundan kaldırılır. Bu dersle açılmış dönem dersleri, sınavlar ve notlar her iki durumda da silinmez.
          </p>
          {depts.map((d) => <MissingDept key={d.key} unit={d.unit} d={d} dec={courseDec[d.key] ?? {}}
            set={(code, v) => setCourseDec((x) => ({ ...x, [d.key]: { ...(x[d.key] ?? {}), [code]: v } }))} />)}
        </section>
      )}
      {missingDepts.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold">Sistemde olup Bologna'da görünmeyen bölümler</h3>
          <p className="mb-2 text-xs text-stone-500">Bu bölümler Bologna'daki programlarla eşleşmedi. Sakla seçilirse olduğu gibi kalır; pasife alınırsa yeni ders açılamaz, verileri korunur.</p>
          {missingDepts.map((d) => (
            <div key={d.departmentId} className="mb-1.5 flex items-center gap-2 rounded-lg border border-stone-200 px-3 py-2 text-sm">
              <div className="min-w-0 flex-1"><div className="truncate">{d.name}</div><div className="text-xs text-stone-500">{d.unit} · {d.catalogCourseCount} katalog dersi{d.isActive ? "" : " · zaten pasif"}</div></div>
              <Decision value={deptDec[d.departmentId] ?? "keep"} options={[["keep", "Sakla"], ["passive", "Pasife al"]]}
                onChange={(v) => setDeptDec((x) => ({ ...x, [d.departmentId]: v as "keep" | "passive" }))} />
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function MissingDept({ unit, d, dec, set }: { unit: string; d: BiDepartment; dec: Record<string, "keep" | "delete">; set: (code: string, v: "keep" | "delete") => void }) {
  const detail = useQuery({ queryKey: ["bi-dept", d.key], queryFn: () => api.get<BiDepartmentDetail>(`/bologna/preview/department?key=${encodeURIComponent(d.key)}`) });
  return (
    <div className="mb-3 rounded-xl border border-red-200">
      <div className="border-b border-red-100 bg-red-50/50 px-3 py-2 text-sm font-medium">{unit} · {d.name}</div>
      {detail.isLoading ? <Spinner /> : (detail.data?.missing ?? []).map((m) => (
        <div key={m.code} className="flex items-center gap-2 border-b border-stone-100 px-3 py-2 text-sm last:border-0">
          <span className="w-24 shrink-0 font-mono text-xs">{m.code}</span>
          <span className="min-w-0 flex-1 truncate">{m.name}{m.edited && <span className="ml-1 text-xs text-sky-700">(elle düzenlenmiş)</span>}</span>
          <Decision value={dec[m.code]} options={[["keep", "Sakla"], ["delete", "Sil"]]} onChange={(v) => set(m.code, v as "keep" | "delete")} />
        </div>
      ))}
    </div>
  );
}

function Decision({ value, options, onChange }: { value: string | undefined; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div className="flex shrink-0 overflow-hidden rounded-lg ring-1 ring-stone-200">
      {options.map(([v, l]) => (
        <button key={v} onClick={() => onChange(v)}
          className={`px-3 py-1 text-xs ${value === v ? (v === "delete" || v === "passive" ? "bg-red-600 text-white" : "bg-orange-500 text-white") : "bg-white text-stone-600 hover:bg-stone-50"}`}>{l}</button>
      ))}
    </div>
  );
}
