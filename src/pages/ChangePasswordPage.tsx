import { useState, type FormEvent } from "react";
import { useAuth } from "../auth";
import { AuthButton, AuthError, AuthField, AuthShell } from "../components/AuthShell";

/** İlk girişte ve şifresi sıfırlanan yönetici, panele geçmeden önce şifresini değiştirir. */
export default function ChangePasswordPage() {
  const { changePassword, logout } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const mismatch = again.length > 0 && next !== again;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (next !== again) return;
    setBusy(true);
    setError(null);
    try { await changePassword(current, next); } catch (err) { setError(err); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Şifrenizi belirleyin" subtitle="Geçici şifreyle giriş yaptınız. Devam etmek için kendi şifrenizi belirleyin.">
      <form onSubmit={submit} className="space-y-5">
        <AuthField id="mevcut" label="Geçici şifre" icon="lock" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required />
        <AuthField id="yeni" label="Yeni şifre" icon="lock" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" required
          hint="Ana sistemin şifre politikası uygulanır: en kısa uzunluk, harf ve rakam, yaygın şifre olmamalı." />
        <AuthField id="tekrar" label="Yeni şifre (tekrar)" icon="lock" type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" required
          error={mismatch ? "Şifreler aynı değil." : undefined} />
        <AuthError error={error} />
        <AuthButton busy={busy} disabled={mismatch}>Şifreyi kaydet</AuthButton>
        <button type="button" onClick={logout} className="w-full text-center text-sm text-stone-500 hover:text-stone-800">Çıkış yap</button>
      </form>
    </AuthShell>
  );
}
