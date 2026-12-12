// Sağ üstteki profil kartı (ana sistemdeki gibi): yönetici adı, kullanıcı adı; Şifre değiştir, Çıkış.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../auth";
import { dateTime } from "../lib";
import { ErrorText, Modal } from "./ui";
import { useToast } from "./feedback";

export default function ProfileMenu() {
  const { admin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  if (!admin) return null;
  const name = admin.fullName || admin.username;
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toLocaleUpperCase("tr");
  const Item = ({ icon, children, onClick, danger }: { icon: string; children: string; onClick: () => void; danger?: boolean }) => (
    <button onClick={onClick} className={`flex w-full items-center gap-3 px-4 py-2 text-left text-sm transition hover:bg-stone-50 ${danger ? "text-red-600" : "text-stone-700"}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"
        className={`h-[18px] w-[18px] ${danger ? "" : "text-stone-400"}`} aria-hidden="true"><path d={icon} /></svg>
      {children}
    </button>
  );

  return (
    <div className="relative" ref={box}>
      <button onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open}
        className={`flex items-center gap-3 rounded-xl py-1 pl-3 pr-1 transition hover:bg-stone-100 ${open ? "bg-stone-100" : ""}`}>
        <span className="hidden text-right leading-tight sm:block">
          <span className="block text-sm font-medium text-stone-900">{name}</span>
          <span className="block text-xs text-stone-500">Sistem yöneticisi</span>
        </span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 text-xs font-semibold text-orange-700">{initials}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-lg">
          <div className="border-b border-stone-100 px-4 py-3 leading-snug">
            <div className="truncate text-sm font-medium text-stone-900">{name}</div>
            <div className="truncate text-xs text-stone-500">Kullanıcı adı: {admin.username}</div>
            <div className="truncate text-xs text-stone-500">Son giriş: {dateTime(admin.lastLoginAt)}</div>
          </div>
          <div className="py-1">
            <Item icon="M5 13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM8 11V7a4 4 0 1 1 8 0v4" onClick={() => { setOpen(false); setDialog(true); }}>Şifre değiştir</Item>
          </div>
          <div className="border-t border-stone-100 py-1">
            <Item icon="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" onClick={logout} danger>Çıkış yap</Item>
          </div>
        </div>
      )}
      {dialog && createPortal(<PasswordDialog onClose={() => setDialog(false)} />, document.body)}
    </div>
  );
}

function PasswordDialog({ onClose }: { onClose: () => void }) {
  const { changePassword } = useAuth();
  const toast = useToast();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const mismatch = again.length > 0 && next !== again;
  const save = async () => {
    setBusy(true);
    setError(null);
    try { await changePassword(cur, next); toast.success("Şifreniz değiştirildi. Diğer panel oturumlarınız kapandı."); onClose(); }
    catch (e) { setError(e); } finally { setBusy(false); }
  };
  return (
    <Modal open title="Şifre değiştir" onClose={onClose}
      footer={<>
        <button className="btn-outline" onClick={onClose}>Vazgeç</button>
        <button className="btn-primary" disabled={!cur || !next || next !== again || busy} onClick={save}>Şifreyi değiştir</button>
      </>}>
      <div className="space-y-4">
        <div><label className="label">Mevcut şifre</label><input className="input" type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></div>
        <div><label className="label">Yeni şifre</label><input className="input" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
          <p className="mt-1 text-xs text-stone-500">Ana sistemin şifre politikası uygulanır.</p></div>
        <div><label className="label">Yeni şifre (tekrar)</label><input className="input" type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" />
          {mismatch && <p className="mt-1 text-xs text-red-600">Şifreler aynı değil.</p>}</div>
        <ErrorText error={error} />
      </div>
    </Modal>
  );
}
