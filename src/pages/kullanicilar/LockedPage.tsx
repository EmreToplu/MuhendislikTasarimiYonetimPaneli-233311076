import { PageHeader } from "../../components/ui";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { PasswordPolicy } from "../../api/types";
import { UserTable } from "./AccountsPage";

export default function LockedPage() {
  const policy = useQuery({ queryKey: ["password-policy"], queryFn: () => api.get<PasswordPolicy>("/password-policy") });
  const t = policy.data?.lockoutThreshold;
  return (
    <div>
      <PageHeader title="Kilitli hesaplar"
        subtitle={t === 0 ? "Otomatik kilitleme kapalı (Şifre politikası). Burada yalnızca elle kilitlenen hesaplar görünür."
          : `Art arda ${t ?? "…"} hatalı giriş denemesinden sonra hesap kilitlenir. Kilit yalnızca bu panelden açılır.`} />
      <UserTable fixedStatus="locked" />
    </div>
  );
}
