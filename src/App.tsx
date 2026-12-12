import { useState, type ComponentType } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api/client";
import type { Overview } from "./api/types";
import { useAuth } from "./auth";
import { Icon, NavBadge, SideNav, useSelection, useSideNavOpen, type IconName, type SideNavGroup } from "./components/SideNav";
import { Logo, Spinner } from "./components/ui";
import ProfileMenu from "./components/ProfileMenu";
import LoginPage from "./pages/LoginPage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import OverviewPage from "./pages/OverviewPage";
import AccountsPage from "./pages/kullanicilar/AccountsPage";
import PasswordRequestsPage from "./pages/kullanicilar/PasswordRequestsPage";
import LockedPage from "./pages/kullanicilar/LockedPage";
import BolognaImportPage from "./pages/kullanicilar/BolognaImportPage";
import RolesPage from "./pages/kullanicilar/RolesPage";
import AdminsPage from "./pages/kullanicilar/AdminsPage";
import FacultiesPage from "./pages/kurum/FacultiesPage";
import DepartmentsPage from "./pages/kurum/DepartmentsPage";
import PasswordPolicyPage from "./pages/ayarlar/PasswordPolicyPage";
import OpticalPage from "./pages/ayarlar/OpticalPage";
import MaintenancePage from "./pages/ayarlar/MaintenancePage";
import AiModelsPage from "./pages/yz/AiModelsPage";
import AiUsagePage from "./pages/yz/AiUsagePage";
import AiUnitsPage from "./pages/yz/AiUnitsPage";
import SystemBackupPage from "./pages/yedek/SystemBackupPage";
import FacultyBackupPage from "./pages/yedek/FacultyBackupPage";
import ErrorsPage from "./pages/izleme/ErrorsPage";
import SecurityPage from "./pages/izleme/SecurityPage";
import JobsPage from "./pages/izleme/JobsPage";
import AuditPage from "./pages/izleme/AuditPage";

export interface PageProps { go: (id: string) => void }
interface Section { id: string; title: string; icon: IconName; Component: ComponentType<PageProps>; badge?: (o: Overview) => number }

const GROUPS: { title: string; items: Section[] }[] = [
  { title: "Genel", items: [
    { id: "genel", title: "Genel bakış", icon: "home", Component: OverviewPage },
  ] },
  { title: "Kullanıcılar", items: [
    { id: "hesaplar", title: "Hesaplar", icon: "users", Component: AccountsPage },
    { id: "talepler", title: "Şifre talepleri", icon: "key", Component: PasswordRequestsPage, badge: (o) => o.pending.passwordRequests },
    { id: "kilitli", title: "Kilitli hesaplar", icon: "lock", Component: LockedPage, badge: (o) => o.pending.lockedAccounts },
    { id: "bologna", title: "Bologna'dan aktarma", icon: "download", Component: BolognaImportPage },
    { id: "roller", title: "Rol ve yetki tablosu", icon: "table", Component: RolesPage },
    { id: "yoneticiler", title: "Yönetici hesapları", icon: "shield", Component: AdminsPage },
  ] },
  { title: "Kurum yapısı", items: [
    { id: "fakulteler", title: "Fakülteler", icon: "building", Component: FacultiesPage },
    { id: "bolumler", title: "Bölümler", icon: "layers", Component: DepartmentsPage },
  ] },
  { title: "Sistem ayarları", items: [
    { id: "politika", title: "Şifre politikası", icon: "scale", Component: PasswordPolicyPage },
    { id: "optik", title: "Optik formlar", icon: "scan", Component: OpticalPage },
    { id: "bakim", title: "Bakım ve duyuru", icon: "megaphone", Component: MaintenancePage },
  ] },
  { title: "Yapay zekâ", items: [
    { id: "yz-model", title: "Anahtarlar ve model sırası", icon: "spark", Component: AiModelsPage },
    { id: "yz-kullanim", title: "Kullanım ve hatalar", icon: "chart", Component: AiUsagePage, badge: (o) => o.pending.aiErrors24h },
    { id: "yz-birim", title: "Birim bazında", icon: "toggle", Component: AiUnitsPage },
  ] },
  { title: "Yedekleme", items: [
    { id: "yedek", title: "Sistem yedeği", icon: "database", Component: SystemBackupPage },
    { id: "fakulte-yedek", title: "Fakülte yedeği", icon: "archive", Component: FacultyBackupPage },
  ] },
  { title: "İzleme", items: [
    { id: "hatalar", title: "Hata kayıtları", icon: "alert", Component: ErrorsPage, badge: (o) => o.pending.errors24h },
    { id: "guvenlik", title: "Güvenlik olayları", icon: "eye", Component: SecurityPage },
    { id: "isler", title: "Arka plan işleri", icon: "clock", Component: JobsPage, badge: (o) => o.pending.failedJobs },
    { id: "islem", title: "İşlem kayıtları", icon: "list", Component: AuditPage },
  ] },
];
const ALL = GROUPS.flatMap((g) => g.items);

export default function App() {
  const { admin, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center"><Spinner /></div>;
  if (!admin) return <LoginPage />;
  if (admin.mustChangePassword) return <ChangePasswordPage />;
  return <Shell />;
}

function Shell() {
  const [open, setOpen] = useSideNavOpen();
  const [sel, select] = useSelection("sy_page", ALL.map((s) => s.id));
  const [, setTick] = useState(0);
  const overview = useQuery({ queryKey: ["overview"], queryFn: () => api.get<Overview>("/overview"), refetchInterval: 60_000 });
  const active = ALL.find((s) => s.id === sel) ?? ALL[0];
  const groups: SideNavGroup[] = GROUPS.map((g) => ({
    title: g.title,
    items: g.items.map((s) => ({ id: s.id, title: s.title, icon: s.icon,
      badge: s.badge && overview.data ? <NavBadge n={s.badge(overview.data)} on={s.id === active.id} /> : undefined })),
  }));
  const Active = active.Component;
  const go = (id: string) => { select(id); setTick((t) => t + 1); };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/90 backdrop-blur">
        <div className="flex h-16 items-center gap-6 px-4 lg:px-6">
          <button onClick={() => setOpen(!open)} aria-expanded={open}
            title={open ? "Menüyü kapat" : "Menüyü aç"} aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
            className={`-mr-3 rounded-lg p-2 transition ${open ? "bg-orange-50 text-orange-700" : "text-stone-500 hover:bg-stone-100 hover:text-stone-900"}`}>
            <Icon name="menu" />
          </button>
          <button onClick={() => go("genel")} className="flex items-center gap-3 text-left">
            <Logo size={36} />
            <span className="leading-tight">
              <span className="block text-sm font-semibold text-stone-900">Sistem Yönetimi</span>
              <span className="block text-xs text-stone-500">Sınav Değerlendirme Sistemi</span>
            </span>
          </button>
          <div className="ml-auto flex items-center gap-3">
            {overview.data?.health.maintenance && (
              <button onClick={() => go("bakim")} className="badge bg-red-100 text-red-700">Bakım modu açık</button>
            )}
            <ProfileMenu />
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        <aside aria-hidden={!open}
          className={`sticky top-16 h-[calc(100vh-4rem)] shrink-0 overflow-y-auto overflow-x-hidden border-r border-stone-200/80 bg-white transition-[width] duration-200 ${
            open ? "w-64" : "w-0 border-r-0"
          }`}>
          <SideNav groups={groups} active={active.id} onSelect={go} />
        </aside>
        <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 px-4 py-8">
          <Active key={active.id} go={go} />
        </main>
      </div>

      <footer className="py-6 text-center text-xs text-stone-400">
        © {new Date().getFullYear()} Selçuk Üniversitesi · Sınav Değerlendirme Sistemi · Sistem yönetim paneli
      </footer>
    </div>
  );
}
