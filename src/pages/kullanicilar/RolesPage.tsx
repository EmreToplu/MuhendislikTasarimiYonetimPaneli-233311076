import { PageHeader } from "../../components/ui";

// Ana sistemdeki yetki kurallarının özeti (backend: Logic/AccessRules.cs ve denetçilerdeki yetki denetimleri).
// Tablo bilgi amaçlıdır; yetkiler kodda tanımlıdır, buradan değiştirilmez.
const COLS = ["Dekan", "Bölüm başkanı", "Öğretim elemanı", "Asistan", "Sistem yöneticisi"];
type Cell = true | false | string;
const ROWS: { area: string; what: string; cells: Cell[] }[] = [
  { area: "Ders", what: "Sınav açma, cevap anahtarı, optik okuma, not girişi, rapor taslağı",
    cells: ["Sorumlu olduğu derslerde", "Sorumlu olduğu derslerde", "Sorumlu olduğu derslerde", "Atandığı derslerde", false] },
  { area: "Ders", what: "Raporu bölüme gönderme, ders bilgisini düzenleme, derse asistan atama",
    cells: ["Sorumlu olduğu derslerde", "Sorumlu olduğu derslerde", "Sorumlu olduğu derslerde", false, false] },
  { area: "Bölüm", what: "Ders açma, derse öğretim elemanı atama, Bologna aktarımı",
    cells: [false, "Kendi bölümünde", false, false, "Başarısız Bologna işini yeniden başlatma"] },
  { area: "Bölüm", what: "Gönderilen rapor için düzeltme isteme",
    cells: ["Fakültesinde (kendi raporu hariç)", "Bölümünde (kendi raporu hariç)", false, false, false] },
  { area: "Hesap", what: "Öğretim elemanı ve asistan hesapları",
    cells: [false, "Kendi bölümünde", false, false, "Bütün hesaplar"] },
  { area: "Hesap", what: "Şifre sıfırlama taleplerini onaylama",
    cells: [false, "Bölümündeki öğretim elemanı ve asistanlar", false, false, "Bütün hesaplar"] },
  { area: "Hesap", what: "Hesap kilitleme ve kilit açma",
    cells: [false, false, false, false, true] },
  { area: "Fakülte", what: "Bölüm açma, bölüm başkanı atama, dönem açma/kapama, not yönetmeliği, çıktı başarı eşiği",
    cells: ["Kendi fakültesinde", false, false, false, false] },
  { area: "Fakülte", what: "Optik form düzenleri",
    cells: ["Kendi fakültesinde", false, false, false, "Bütün fakültelerde"] },
  { area: "Fakülte", what: "Fakülte dekanını değiştirme, Bologna'dan fakülte, bölüm ve ders aktarma",
    cells: [false, false, false, false, true] },
  { area: "Sistem", what: "Fakülte açma/pasife alma, şifre politikası, bakım modu ve duyuru",
    cells: [false, false, false, false, true] },
  { area: "Sistem", what: "Yapay zekâ anahtarları, model sırası, birim bazında açma/kapama",
    cells: [false, false, false, false, true] },
  { area: "Sistem", what: "Sistem yedeği, hata kayıtları, güvenlik olayları",
    cells: [false, false, false, false, true] },
  { area: "Kayıt", what: "İşlem kayıtlarını görme (salt okunur)",
    cells: ["Fakültesindeki kayıtlar", "Bölümündeki kayıtlar", "Kendi kayıtları ve sorumlu olduğu derslerdeki asistanlarının kayıtları", false, "Bütün kayıtlar"] },
];

function CellView({ c }: { c: Cell }) {
  if (c === true) return <span className="badge bg-emerald-50 text-emerald-700">Evet</span>;
  if (c === false) return <span className="text-stone-300">Hayır</span>;
  return <span className="text-stone-700">{c}</span>;
}

export default function RolesPage() {
  return (
    <div>
      <PageHeader title="Rol ve yetki tablosu"
        subtitle="Hangi rolün ne yapabildiğinin özeti. Yetkiler ana sistemin kodunda tanımlıdır; bu tablo bilgi içindir. Sistem yöneticisinin sınav, not ve rapor üzerinde yetkisi yoktur." />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-stone-50 text-left text-xs font-medium text-stone-500">
            <tr><th className="px-4 py-2.5">Alan</th><th className="px-4 py-2.5">İşlem</th>{COLS.map((c) => <th key={c} className="px-4 py-2.5">{c}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {ROWS.map((r, i) => (
              <tr key={i} className="align-top">
                <td className="px-4 py-3 text-xs font-medium text-stone-500">{r.area}</td>
                <td className="px-4 py-3 text-stone-900">{r.what}</td>
                {r.cells.map((c, j) => <td key={j} className="px-4 py-3"><CellView c={c} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-stone-500">
        Bir dekan ya da bölüm başkanı aynı zamanda ders veriyorsa, sorumlu olduğu derslerde öğretim elemanı yetkileriyle çalışır.
      </p>
    </div>
  );
}
