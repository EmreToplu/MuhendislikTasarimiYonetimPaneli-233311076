// Ortak biçimlendirme ve etiketler.
import type { SecurityEventType, UserRole } from "./api/types";

export const ROLE_LABEL: Record<UserRole, string> = {
  Dean: "Dekanlık",
  DepartmentHead: "Bölüm başkanı",
  Instructor: "Öğretim elemanı",
  Assistant: "Yardımcı",
};

export const EVENT_LABEL: Record<SecurityEventType, string> = {
  LoginFailed: "Hatalı giriş",
  AccountLocked: "Hesap kilitlendi",
  AccountUnlocked: "Kilit açıldı",
  Forbidden: "Yetkisiz istek",
  AdminLoginFailed: "Panel: hatalı giriş",
  AdminLogin: "Panel: giriş",
};

export const dateTime = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleString("tr-TR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";

export const bytes = (b: number | null | undefined) => {
  if (b == null) return "-";
  if (b >= 1024 ** 3) return `${(b / 1024 ** 3).toFixed(1)} GB`;
  if (b >= 1024 ** 2) return `${(b / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(b / 1024))} KB`;
};

export const num = (n: number) => n.toLocaleString("tr-TR");
