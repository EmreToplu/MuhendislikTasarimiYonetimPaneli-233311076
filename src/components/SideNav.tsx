// Sol dikey menü: ana sistemdeki Dekanlık Yönetimi menüsüyle aynı görünüm. Başlıklı gruplar, seçili öğe turuncu dolgulu,
// panel üst çubuktaki düğmeyle tamamen kapanır; açık/kapalı durumu tarayıcıda hatırlanır.
import { useState, type ReactNode } from "react";

const OPEN_KEY = "sy_side_nav_open";

export function useSideNavOpen() {
  const [open, setOpenState] = useState<boolean>(() => {
    try { return localStorage.getItem(OPEN_KEY) !== "0"; } catch { return true; }
  });
  const setOpen = (v: boolean) => {
    setOpenState(v);
    try { localStorage.setItem(OPEN_KEY, v ? "1" : "0"); } catch { /* yoksay */ }
  };
  return [open, setOpen] as const;
}

export interface SideNavItem { id: string; title: string; icon: IconName; badge?: ReactNode }
export interface SideNavGroup { title: string; items: SideNavItem[] }

export function SideNav({ groups, active, onSelect }: { groups: SideNavGroup[]; active: string; onSelect: (id: string) => void }) {
  return (
    <nav className="w-64 space-y-5 px-3 py-5" aria-label="Yönetim menüsü">
      {groups.map((g) => (
        <div key={g.title}>
          <div className="px-3 pb-1.5 text-xs font-medium text-stone-400">{g.title}</div>
          <div className="space-y-0.5">
            {g.items.map((it) => {
              const on = it.id === active;
              return (
                <button key={it.id} onClick={() => onSelect(it.id)} aria-current={on ? "page" : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${
                    on ? "bg-orange-500 font-medium text-white shadow-sm" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                  }`}>
                  <Icon name={it.icon} className={`h-[18px] w-[18px] shrink-0 ${on ? "text-white" : "text-stone-400"}`} />
                  <span className="flex-1 leading-snug">{it.title}</span>
                  {it.badge}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

/** Menüde sayı rozeti (bekleyen iş). */
export function NavBadge({ n, on }: { n: number | undefined; on?: boolean }) {
  if (!n) return null;
  return <span className={`rounded-full px-1.5 text-[11px] font-semibold ${on ? "bg-white/25 text-white" : "bg-orange-100 text-orange-700"}`}>{n}</span>;
}

/** Seçili sayfayı adres çubuğunda (?s=) ve tarayıcıda tutar; geçersiz değerde ilk öğeye düşer. */
export function useSelection(storageKey: string, ids: string[]) {
  const read = () => {
    const q = new URLSearchParams(window.location.search).get("s");
    if (q && ids.includes(q)) return q;
    try { const v = localStorage.getItem(storageKey); if (v && ids.includes(v)) return v; } catch { /* yoksay */ }
    return ids[0];
  };
  const [sel, setSel] = useState<string>(read);
  const select = (id: string) => {
    setSel(id);
    try { localStorage.setItem(storageKey, id); } catch { /* yoksay */ }
    const u = new URL(window.location.href);
    u.searchParams.set("s", id);
    window.history.replaceState(window.history.state, "", u.toString());
    window.scrollTo({ top: 0 });
  };
  return [sel, select] as const;
}

export type IconName =
  | "home" | "users" | "key" | "lock" | "download" | "table" | "shield" | "building" | "layers" | "scale" | "scan" | "megaphone"
  | "spark" | "chart" | "toggle" | "archive" | "database" | "alert" | "eye" | "clock" | "list" | "menu";

const PATHS: Record<IconName, string> = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  users: "M9 7a4 4 0 1 0 0 .01M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0-3-3.85",
  key: "M15 7a2 2 0 0 1 2 2M15 3a6 6 0 1 1-5.7 7.9L3 17.2V21h3.8v-2h2v-2h2l1.3-1.3A6 6 0 0 1 15 3z",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4M12 15v2",
  download: "M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 11l5 5 5-5M12 4v12",
  table: "M3 5h18v14H3zM3 10h18M3 15h18M9 5v14",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4",
  building: "M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9v.01M9 12v.01M9 15v.01M9 18v.01",
  layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
  scale: "M7 20h10M6 6l6-1 6 1M12 3v17M9 12l-3-6-3 6a3 3 0 0 0 6 0M21 12l-3-6-3 6a3 3 0 0 0 6 0",
  scan: "M4 7V6a2 2 0 0 1 2-2h2M4 17v1a2 2 0 0 0 2 2h2M16 4h2a2 2 0 0 1 2 2v1M16 20h2a2 2 0 0 0 2-2v-1M5 12h14",
  megaphone: "M3 11v3a1 1 0 0 0 1 1h2l4 4V6L6 10H4a1 1 0 0 0-1 1zM14 8a5 5 0 0 1 0 8M17 5a9 9 0 0 1 0 14",
  spark: "M16 18a2 2 0 0 1 2 2 2 2 0 0 1 2-2 2 2 0 0 1-2-2 2 2 0 0 1-2 2zM16 6a2 2 0 0 1 2 2 2 2 0 0 1 2-2 2 2 0 0 1-2-2 2 2 0 0 1-2 2zM9 18a6 6 0 0 1 6-6 6 6 0 0 1-6-6 6 6 0 0 1-6 6 6 6 0 0 1 6 6z",
  chart: "M3 3v18h18M7 16v-4M11 16V8M15 16v-6M19 16V5",
  toggle: "M8 7h8a5 5 0 0 1 0 10H8A5 5 0 0 1 8 7zM16 12v.01",
  archive: "M3 4h18v4H3zM5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4",
  database: "M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6",
  alert: "M12 9v4M12 17v.01M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  clock: "M12 7v5l3 3M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
  list: "M9 6h11M9 12h11M9 18h11M5 6v.01M5 12v.01M5 18v.01",
  menu: "M4 6h16M4 12h16M4 18h16",
};

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
