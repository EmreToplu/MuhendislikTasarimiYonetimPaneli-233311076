import { useState, type FormEvent } from "react";
import { useAuth } from "../auth";
import { AuthButton, AuthError, AuthField, AuthShell } from "../components/AuthShell";

export default function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try { await login(username.trim(), password); } catch (err) { setError(err); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Yönetici girişi" subtitle="Yönetim paneline erişmek için sistem yöneticisi bilgilerinizi girin. Ana sistemin hesapları bu panelde geçmez.">
      <form onSubmit={submit} className="space-y-5">
        <AuthField id="kullanici" label="Kullanıcı adı" icon="user" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
        <AuthField id="sifre" label="Şifre" icon="lock" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        <AuthError error={error} />
        <AuthButton busy={busy}>Giriş yap</AuthButton>
        <p className="text-xs leading-relaxed text-stone-500">
          Şifrenizi unuttuysanız başka bir sistem yöneticisi panelden yeni geçici şifre verebilir. Tek yönetici varsa sunucudaki
          yonetici-sifirla.sql betiği kullanılır (README).
        </p>
      </form>
    </AuthShell>
  );
}
