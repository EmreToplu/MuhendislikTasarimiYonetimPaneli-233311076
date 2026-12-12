// Yönetim paneli API istemcisi. Bütün istekler /api/sysadmin altına gider; oturum anahtarı ana sitedekinden ayrıdır.

const TOKEN_KEY = "sy_admin_token";
const BASE = "/api/sysadmin";

export function getToken(): string | null {
  try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; }
}

/** Panel oturumu sekme kapanınca biter (sessionStorage). */
export function setToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch { /* tarayıcı depolaması kapalı olabilir */ }
}

export class ApiError extends Error {
  status: number;
  code?: string;
  detail?: string;
  constructor(status: number, message: string, code?: string, detail?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: () => void) { onUnauthorized = fn; }

async function readError(res: Response): Promise<ApiError> {
  let message = `İşlem başarısız oldu (${res.status}).`;
  let code: string | undefined;
  let detail: string | undefined;
  try {
    const data = await res.json();
    if (data?.message) message = data.message;
    else if (data?.errors) message = Object.values(data.errors as Record<string, string[]>).flat().join(" ");
    code = data?.code ?? undefined;
    detail = data?.detail ?? undefined;
  } catch {
    if (res.status === 429) message = "Çok fazla deneme yapıldı. Bir dakika sonra tekrar deneyin.";
    else if (res.status === 413) message = "Yüklenen dosya çok büyük.";
    else if (res.status === 404) message = "İstenen kayıt ya da adres bulunamadı.";
    else if (res.status === 502 || res.status === 504) message = "Ana sisteme ulaşılamadı. Ana sistem çalışıyor mu kontrol edin.";
  }
  return new ApiError(res.status, message, code, detail);
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  let res: Response;
  try {
    res = await fetch(BASE + url, { method, headers, body: payload });
  } catch (e) {
    throw new ApiError(0, "Sunucuya bağlanılamadı. Ana sistemin ve yönetim panelinin çalıştığını kontrol edin.", "NETWORK", String(e));
  }
  if (res.status === 401 && !url.startsWith("/auth/login")) onUnauthorized?.();
  if (!res.ok) throw await readError(res);
  if (res.status === 204) return undefined as T;
  const type = res.headers.get("content-type") ?? "";
  return (type.includes("application/json") ? res.json() : res.text()) as Promise<T>;
}

export const api = {
  get: <T>(url: string) => request<T>("GET", url),
  post: <T>(url: string, body?: unknown) => request<T>("POST", url, body),
  put: <T>(url: string, body?: unknown) => request<T>("PUT", url, body),
  del: <T>(url: string) => request<T>("DELETE", url),
};

/** Dosya indirir; dosya adı verilmezse sunucunun verdiği ad kullanılır. */
export async function download(url: string, fileName?: string) {
  const token = getToken();
  const res = await fetch(BASE + url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw await readError(res);
  const cd = res.headers.get("content-disposition") ?? "";
  const m = /filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i.exec(cd);
  const name = fileName ?? (m ? decodeURIComponent(m[1] ?? m[2]) : "indirilen-dosya");
  const blob = await res.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Sorgu dizesi kurar (boş değerler atlanır). */
export function qs(params: Record<string, string | number | boolean | null | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== null && v !== undefined && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}
