// Ana sistemin Dekanlık > Yapay zekâ ekranındaki anahtar ve model sırası kartları; bu panele taşındı.
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { AiGlobal, AiKey, AiModelRow, AiModels } from "../../api/types";
import { Switch } from "../../components/common";
import { Alert, ErrorText, Modal, PageHeader, Spinner } from "../../components/ui";
import { errorText, useConfirm, useToast } from "../../components/feedback";


/**
 * Gemini API anahtarları. Anahtar eklenir ve gösterilmez (yalnızca son 4 karakter). En son eklenen anahtar kullanılır;
 * bir anahtar silinip yenisi eklendiğinde sistem hemen yeni anahtar üzerinden çalışır.
 */
function AiKeysCard() {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const keys = useQuery({ queryKey: ["ai-keys"], queryFn: () => api.get<AiKey[]>("/ai/keys") });
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("");
  const [key, setKey] = useState("");

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["ai-keys"] });
    qc.invalidateQueries({ queryKey: ["ai-global"] });
  };

  const add = useMutation({
    mutationFn: () => api.post<AiKey>("/ai/keys", { label, key }),
    onSuccess: () => { toast.success("API anahtarı eklendi ve birincil yapıldı; öncekiler yedeğe geçti."); setAdding(false); setLabel(""); setKey(""); refresh(); },
    onError: (e) => toast.error(errorText(e)),
  });
  // Sıra: ilk anahtar birincil, sonrakiler sırasıyla yedek
  const reorder = useMutation({
    mutationFn: (ids: number[]) => api.put<AiKey[]>("/ai/keys/order", { ids }),
    onSuccess: (list) => { qc.setQueryData(["ai-keys"], list); toast.success("Anahtar sırası kaydedildi."); },
    onError: (e) => toast.error(errorText(e)),
  });
  const move = (i: number, to: number) => {
    const ids = (keys.data ?? []).map((k) => k.id);
    const [x] = ids.splice(i, 1);
    ids.splice(to, 0, x);
    reorder.mutate(ids);
  };

  const remove = async (k: AiKey) => {
    const ok = await confirm({
      title: "API anahtarı silinsin mi?",
      message: `${k.label} (…${k.hint}) silinecek. ${k.active ? "Bu anahtar birincil; silinince sıradaki yedek anahtar birincil olur (yedek yoksa yalnızca .env anahtarı kullanılır)." : ""}`,
      confirmText: "Sil", tone: "danger",
    });
    if (!ok) return;
    try {
      await api.del(`/ai/keys/${k.id}`);
      toast.success("Anahtar silindi.");
      refresh();
    } catch (e) { toast.error(errorText(e)); }
  };

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Gemini API anahtarları</h2>
          <p className="mt-1 text-sm text-stone-600">Yapay zekâ önce birincil anahtarı kullanır. Anahtar geçersizse, yetkisi yoksa ya da kotası dolduysa sıradaki yedek anahtara geçer. Yeni eklenen anahtar birincil olur; sırayı oklarla ya da "Birincil yap" ile değiştirebilirsiniz. Anahtarlar şifreli saklanır, ekranda yalnızca son 4 karakter görünür.</p>
        </div>
        <button className="btn-gold" onClick={() => setAdding(true)}>+ Anahtar ekle</button>
      </div>

      {keys.isLoading ? <Spinner /> : keys.error ? <ErrorText error={keys.error} /> : (
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th className="w-12">Sıra</th><th>Ad</th><th>Anahtar</th><th>Eklenme</th><th>Durum</th><th className="text-right">İşlem</th></tr></thead>
            <tbody>
              {(keys.data ?? []).map((k, i, all) => (
                <tr key={k.id}>
                  <td className="tabular-nums text-stone-500">{i + 1}</td>
                  <td>{k.label}</td>
                  <td className="font-mono text-xs">…{k.hint}</td>
                  <td className="text-xs text-stone-600">{new Date(k.createdAt).toLocaleDateString("tr-TR")}</td>
                  <td>{i === 0
                    ? <span className="badge bg-emerald-100 text-emerald-800">Birincil</span>
                    : <span className="badge bg-stone-200 text-stone-700">{i}. yedek</span>}</td>
                  <td className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <button className="btn-outline btn-sm" disabled={i === 0 || reorder.isPending} onClick={() => move(i, i - 1)} title="Yukarı taşı" aria-label={`${k.label} yukarı`}>↑</button>
                      <button className="btn-outline btn-sm" disabled={i === all.length - 1 || reorder.isPending} onClick={() => move(i, i + 1)} title="Aşağı taşı" aria-label={`${k.label} aşağı`}>↓</button>
                      {i > 0 && <button className="btn-outline btn-sm" disabled={reorder.isPending} onClick={() => move(i, 0)}>Birincil yap</button>}
                      <button className="btn-outline btn-sm" onClick={() => remove(k)}>Sil</button>
                    </div>
                  </td>
                </tr>
              ))}
              {(keys.data ?? []).length === 0 && <tr><td colSpan={6} className="py-6 text-center text-stone-500">Kayıtlı anahtar yok. Eklenmezse yalnızca proje klasöründeki .env anahtarı kullanılır.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={adding} title="Gemini API anahtarı ekle" onClose={() => setAdding(false)}
        footer={<>
          <button className="btn-outline" onClick={() => setAdding(false)}>Vazgeç</button>
          <button className="btn-primary" disabled={key.trim().length < 20 || add.isPending} onClick={() => add.mutate()}>Ekle</button>
        </>}>
        <div className="space-y-3">
          <div>
            <label className="label">Ad (isteğe bağlı)</label>
            <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Örn. Bölüm hesabı 2026" />
          </div>
          <div>
            <label className="label">API anahtarı</label>
            <input className="input font-mono" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
          </div>
          <p className="text-xs text-stone-500">Anahtar eklendikten sonra tekrar görüntülenmez. Yeni anahtar birincil olur, mevcut anahtarlar yedek olarak kalır.</p>
          <ErrorText error={add.error} />
        </div>
      </Modal>
    </div>
  );
}

/**
 * Model sırası: tüm yapay zekâ işlemleri önce ilk açık modeli dener, hata olursa sıradakine geçer.
 * Sıra ve bekleme süresi burada ayarlanır; kodda ya da .env dosyasında tutulmaz.
 */
function ModelOrderCard() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ["ai-models"], queryFn: () => api.get<AiModels>("/ai/models") });
  const [rows, setRows] = useState<AiModelRow[]>([]);
  const [delay, setDelay] = useState("8");
  const [adding, setAdding] = useState("");

  useEffect(() => {
    if (q.data) { setRows(q.data.order); setDelay(String(q.data.retryDelaySeconds)); }
  }, [q.data]);

  const noteOf = (id: string) => q.data?.catalog.find((c) => c.id === id)?.note ?? "";
  const d = Number(delay);
  const delayOk = delay.trim() !== "" && Number.isInteger(d) && d >= 0 && d <= 60;
  const anyOn = rows.some((r) => r.enabled);
  const changed = !!q.data && (q.data.isDefault || d !== q.data.retryDelaySeconds
    || rows.length !== q.data.order.length
    || rows.some((r, i) => r.model !== q.data!.order[i].model || r.enabled !== q.data!.order[i].enabled));
  const available = (q.data?.catalog ?? []).filter((c) => !rows.some((r) => r.model === c.id));

  const move = (i: number, by: number) => {
    const j = i + by;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    setRows(next);
  };

  const save = useMutation({
    mutationFn: () => api.put<AiModels>("/ai/models", { order: rows.map((r) => ({ model: r.model, enabled: r.enabled })), retryDelaySeconds: d }),
    onSuccess: (res) => {
      toast.success("Model sırası kaydedildi.");
      qc.setQueryData(["ai-models"], res);
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <div className="card space-y-4 p-5">
      <div>
        <h2 className="text-lg font-semibold">Model sırası</h2>
        <p className="mt-1 text-sm text-stone-600">Yapay zekâ işlemleri önce ilk modeli dener; hata alırsa kısa bir beklemeden sonra bir kez daha dener, yine olmazsa sıradaki modele geçer.</p>
      </div>
      {q.isLoading ? <Spinner /> : q.error ? <ErrorText error={q.error} /> : (
        <>
          {q.data!.isDefault && <Alert kind="info">Varsayılan sıra kullanılıyor; kaydedince bu sıra geçerli olur.</Alert>}
          {!anyOn && <Alert kind="warning">En az bir model açık olmalı.</Alert>}
          <ol className="divide-y divide-stone-100 rounded-lg border border-stone-200">
            {rows.map((r, i) => (
              <li key={r.model} className={`flex items-center gap-3 px-3 py-2 ${r.enabled ? "" : "opacity-50"}`}>
                <span className="w-6 text-center text-sm font-semibold text-stone-500">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{r.name}</div>
                  <div className="truncate text-xs text-stone-500">{noteOf(r.model)}</div>
                </div>
                <button type="button" role="switch" aria-checked={r.enabled}
                  aria-label={`${r.name} ${r.enabled ? "açık" : "kapalı"}`}
                  className={`btn-sm rounded-full border px-3 text-xs font-medium ${r.enabled ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-stone-300 bg-stone-100 text-stone-600"}`}
                  onClick={() => setRows(rows.map((x, k) => (k === i ? { ...x, enabled: !x.enabled } : x)))}>
                  {r.enabled ? "Açık" : "Kapalı"}
                </button>
                <button type="button" className="btn-outline btn-sm" disabled={i === 0} aria-label="Yukarı taşı" onClick={() => move(i, -1)}>↑</button>
                <button type="button" className="btn-outline btn-sm" disabled={i === rows.length - 1} aria-label="Aşağı taşı" onClick={() => move(i, 1)}>↓</button>
                <button type="button" className="btn-outline btn-sm" aria-label="Kaldır" onClick={() => setRows(rows.filter((_, k) => k !== i))}>Kaldır</button>
              </li>
            ))}
            {rows.length === 0 && <li className="px-3 py-4 text-center text-sm text-stone-500">Listede model yok.</li>}
          </ol>
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label className="label">Model ekle</label>
              <select className="input" value={adding} disabled={available.length === 0}
                onChange={(e) => {
                  const c = available.find((x) => x.id === e.target.value);
                  if (c) setRows([...rows, { model: c.id, name: c.name, enabled: true }]);
                  setAdding("");
                }}>
                <option value="">{available.length === 0 ? "Eklenecek model kalmadı" : "Model seçin…"}</option>
                {available.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Hata sonrası bekleme</label>
              <div className="flex items-center gap-2">
                <input className="input w-20" inputMode="numeric" value={delay} onChange={(e) => setDelay(e.target.value)} />
                <span className="text-sm text-stone-600">sn</span>
              </div>
            </div>
            <button className="btn-primary" disabled={!changed || !anyOn || !delayOk || save.isPending} onClick={() => save.mutate()}>Kaydet</button>
          </div>
          {!delayOk && <p className="text-xs text-red-700">Bekleme 0 ile 60 saniye arasında olmalı.</p>}
        </>
      )}
    </div>
  );
}

function GlobalCard() {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const q = useQuery({ queryKey: ["ai-global"], queryFn: () => api.get<AiGlobal>("/ai/global") });
  const save = useMutation({
    mutationFn: (enabled: boolean) => api.put<AiGlobal>("/ai/global", { enabled }),
    onSuccess: (g) => { qc.setQueryData(["ai-global"], g); toast.success(g.aiEnabled ? "Yapay zekâ özellikleri açıldı." : "Yapay zekâ özellikleri bütün sistemde kapatıldı."); },
    onError: (e) => toast.error(errorText(e)),
  });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorText error={q.error} />;
  const g = q.data!;
  return (
    <div className="card space-y-3 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Yapay zekâ özellikleri</h2>
          <p className="mt-1 text-sm text-stone-600">Kapatılınca ana sistemde bütün yapay zekâ işlemleri durur (cevap anahtarı okuma, eşleştirme önerileri, rapor yorumları). Notlar yapay zekâ tarafından hiçbir koşulda değiştirilmez.</p>
        </div>
        <Switch label="Yapay zekâ özellikleri" on={g.aiEnabled} disabled={save.isPending}
          onChange={async (v) => { if (v || await confirm({ title: "Yapay zekâ kapatılsın mı?", message: "Bütün fakülte ve bölümlerde yapay zekâ işlemleri durur.", confirmText: "Kapat", tone: "danger" })) save.mutate(v); }} />
      </div>
      {!g.keyConfigured && <Alert kind="warning">Kullanılabilir API anahtarı yok. Yapay zekâ işlemleri anahtar eklenene kadar çalışmaz.</Alert>}
      <p className="text-xs text-stone-500">Fakülte ya da bölüm bazında kapatmak için Birim bazında açma/kapama sayfasını kullanın.</p>
    </div>
  );
}

export default function AiModelsPage() {
  return (
    <div>
      <PageHeader title="Anahtarlar ve model sırası" subtitle="Gemini API anahtarları ve yapay zekâ işlemlerinin hangi modelleri hangi sırayla deneyeceği." />
      <div className="space-y-6">
        <GlobalCard />
        <AiKeysCard />
        <ModelOrderCard />
      </div>
    </div>
  );
}
