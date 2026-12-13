import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, qs } from "../../api/client";
import type { CreateUserResult, Department, Faculty, Page, SaveUser, SysUser, TempPassword, UserRole } from "../../api/types";
import { Empty, Pager, TableCard } from "../../components/common";
import { useConfirm, useToast, errorText } from "../../components/feedback";
import { ErrorText, Modal, PageHeader, Spinner } from "../../components/ui";
import { TempPasswordModal, TempPasswordNote, isExpired } from "../../components/TempPasswordModal";
import { ROLE_LABEL } from "../../lib";

export const useFaculties = () => useQuery({ queryKey: ["faculties"], queryFn: () => api.get<Faculty[]>("/faculties") });
export const useDepartments = () => useQuery({ queryKey: ["departments"], queryFn: () => api.get<Department[]>("/departments") });

/** Hesap listesi: hem Hesaplar hem Kilitli hesaplar sayfasında kullanılır. */
export function UserTable({ fixedStatus }: { fixedStatus?: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const faculties = useFaculties();
  const departments = useDepartments();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [facultyId, setFacultyId] = useState("");
  const [status, setStatus] = useState(fixedStatus ?? "");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<SysUser | "new" | null>(null);
  const [temp, setTemp] = useState<{ user: SysUser; password: string; expiresAt: string | null; expired?: boolean } | null>(null);

  useEffect(() => { const t = setTimeout(() => { setSearch(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);

  const list = useQuery({
    queryKey: ["users", search, role, facultyId, status, page],
    queryFn: () => api.get<Page<SysUser>>("/users" + qs({ q: search, role, facultyId, status, page, pageSize: 25 })),
    placeholderData: keepPreviousData,
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["users"] }); qc.invalidateQueries({ queryKey: ["overview"] }); };

  const act = useMutation({
    mutationFn: ({ u, path, body }: { u: SysUser; path: string; body?: unknown }) => api.post<SysUser | CreateUserResult>(`/users/${u.id}/${path}`, body),
    onSuccess: (r, v) => {
      refresh();
      if (r && "tempPassword" in r) setTemp({ user: r.user, password: r.tempPassword, expiresAt: r.expiresAt });
      else toast.success(`${v.u.fullName}: işlem tamamlandı.`);
    },
    onError: (e) => toast.error(errorText(e)),
  });

  const resetPw = async (u: SysUser) => {
    if (await confirm({ title: "Yeni geçici şifre üretilsin mi?", message: `${u.fullName} için yeni geçici şifre üretilecek; önceki şifre ve açık oturumları geçersiz olur. Hesap kilitliyse kilidi de açılır.`, confirmText: "Üret" }))
      act.mutate({ u, path: "reset-password" });
  };
  const showTemp = async (u: SysUser) => {
    if (isExpired(u.tempPasswordExpiresAt)) { setTemp({ user: u, password: "", expiresAt: u.tempPasswordExpiresAt, expired: true }); return; }
    try {
      const t = await api.get<TempPassword>(`/users/${u.id}/temp-password`);
      setTemp({ user: u, password: t.password, expiresAt: t.expiresAt });
    } catch (e) { toast.error(errorText(e)); }
  };
  const setActive = async (u: SysUser, active: boolean) => {
    if (!active && !(await confirm({ title: "Hesap pasife alınsın mı?", message: `${u.fullName} sisteme giriş yapamaz; açık oturumları kapanır. Kayıtları silinmez.`, confirmText: "Pasife al", tone: "danger" }))) return;
    act.mutate({ u, path: "active", body: { active } });
  };
  const lock = async (u: SysUser) => {
    if (await confirm({ title: "Hesap kilitlensin mi?", message: `${u.fullName} kilit açılana kadar giriş yapamaz; açık oturumları kapanır.`, confirmText: "Kilitle", tone: "danger" }))
      act.mutate({ u, path: "lock" });
  };

  return (
    <>
      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[220px] flex-1">
          <label className="label">Ara</label>
          <input className="input" placeholder="Ad, e-posta ya da personel no" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div>
          <label className="label">Rol</label>
          <select className="input" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
            <option value="">Tümü</option>
            {(Object.keys(ROLE_LABEL) as UserRole[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Fakülte</label>
          <select className="input" value={facultyId} onChange={(e) => { setFacultyId(e.target.value); setPage(1); }}>
            <option value="">Tümü</option>
            {(faculties.data ?? []).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
        {!fixedStatus && (
          <div>
            <label className="label">Durum</label>
            <select className="input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Tümü</option>
              <option value="active">Etkin</option>
              <option value="inactive">Pasif</option>
              <option value="locked">Kilitli</option>
              <option value="temp">Şifre bekliyor</option>
            </select>
          </div>
        )}
        {!fixedStatus && <button className="btn-primary" onClick={() => setEditing("new")}>+ Hesap ekle</button>}
      </div>

      {list.isLoading ? <Spinner /> : list.error ? <ErrorText error={list.error} /> : (
        <TableCard
          head={<tr><th className="px-4 py-2.5">Ad soyad</th><th className="px-4 py-2.5">Rol</th><th className="px-4 py-2.5">Birim</th><th className="px-4 py-2.5">Durum</th><th className="px-4 py-2.5 text-right">İşlemler</th></tr>}
          footer={<Pager page={page} pageSize={25} total={list.data!.total} onPage={setPage} />}>
          {list.data!.items.map((u) => (
            <tr key={u.id} className="align-top">
              <td className="px-4 py-3">
                <div className="font-medium text-stone-900">{u.title ? `${u.title} ` : ""}{u.fullName}</div>
                <div className="text-xs text-stone-500">{u.email} · {u.staffNo}</div>
              </td>
              <td className="px-4 py-3">{ROLE_LABEL[u.role]}</td>
              <td className="px-4 py-3 text-stone-600">
                <div>{u.facultyName ?? "-"}</div>
                {u.departmentName && <div className="text-xs text-stone-500">{u.departmentName}</div>}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  {u.isActive ? <span className="badge bg-emerald-50 text-emerald-700">Etkin</span> : <span className="badge bg-stone-100 text-stone-600">Pasif</span>}
                  {u.locked && <span className="badge bg-red-50 text-red-700" title={`Hatalı deneme: ${u.failedLoginCount}`}>Kilitli</span>}
                  {u.mustChangePassword && u.hasTempPassword && (
                    <button className="badge bg-amber-50 text-amber-700 hover:bg-amber-100" onClick={() => showTemp(u)}>Şifre bekliyor</button>
                  )}
                </div>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap justify-end gap-1.5">
                  <button className="btn-outline btn-sm" onClick={() => setEditing(u)}>Düzenle</button>
                  <button className="btn-outline btn-sm" disabled={act.isPending} onClick={() => resetPw(u)}>Geçici şifre</button>
                  {u.locked
                    ? <button className="btn-gold btn-sm" disabled={act.isPending} onClick={() => act.mutate({ u, path: "unlock" })}>Kilidi aç</button>
                    : <button className="btn-outline btn-sm" disabled={act.isPending} onClick={() => lock(u)}
                        title="Geçici güvenlik önlemi: kilit açılana kadar giriş yapamaz, şifresi değişmez">Kilitle</button>}
                  {u.isActive
                    ? <button className="btn-danger btn-sm" disabled={act.isPending} onClick={() => setActive(u, false)}
                        title="Hesabı kullanımdan kaldırır (ör. kurumdan ayrılan); kayıtları korunur, Etkinleştir ile geri gelir">Pasife al</button>
                    : <button className="btn-gold btn-sm" disabled={act.isPending} onClick={() => setActive(u, true)}>Etkinleştir</button>}
                </div>
              </td>
            </tr>
          ))}
          {list.data!.items.length === 0 && <tr><td colSpan={5}><Empty>{fixedStatus === "locked" ? "Kilitli hesap yok." : "Kayıt bulunamadı."}</Empty></td></tr>}
        </TableCard>
      )}

      {editing && (
        <UserDialog user={editing === "new" ? null : editing} faculties={faculties.data ?? []} departments={departments.data ?? []}
          onClose={() => setEditing(null)}
          onSaved={(r) => { setEditing(null); refresh(); if (r) setTemp({ user: r.user, password: r.tempPassword, expiresAt: r.expiresAt }); else toast.success("Hesap güncellendi."); }} />
      )}
      {temp && (
        <TempPasswordModal open name={temp.user.fullName} password={temp.password} expiresAt={temp.expiresAt} expired={temp.expired}
          busy={act.isPending} onRegenerate={() => { const u = temp.user; setTemp(null); act.mutate({ u, path: "reset-password" }); }}
          onClose={() => setTemp(null)} />
      )}
    </>
  );
}

function UserDialog({ user, faculties, departments, onClose, onSaved }: {
  user: SysUser | null; faculties: Faculty[]; departments: Department[];
  onClose: () => void; onSaved: (created: CreateUserResult | null) => void;
}) {
  const head = user?.isDepartmentHead ?? false;
  // Fakülte kaydı olmayan eski hesaplarda fakülte bölümünden bulunur
  const initialFaculty = user?.facultyId ?? departments.find((d) => d.id === user?.departmentId)?.facultyId ?? null;
  const [form, setForm] = useState<SaveUser>({
    fullName: user?.fullName ?? "", title: user?.title ?? "", email: user?.email ?? "", staffNo: user?.staffNo ?? "",
    role: user?.role ?? "Instructor", facultyId: initialFaculty, departmentId: user?.departmentId ?? null,
  });
  const [facultyFilter, setFacultyFilter] = useState<number | null>(initialFaculty);
  const set = (p: Partial<SaveUser>) => setForm((f) => ({ ...f, ...p }));
  const save = useMutation({
    mutationFn: () => user
      ? api.put<SysUser>(`/users/${user.id}`, form).then(() => null)
      : api.post<CreateUserResult>("/users", form),
    onSuccess: onSaved,
  });
  // Bölüm yalnızca seçilen fakültenin bölümlerinden seçilir; fakülte seçilmeden bölüm listesi kapalıdır.
  const depts = facultyFilter == null ? [] : departments.filter((d) => d.isActive && d.facultyId === facultyFilter);
  const roles: UserRole[] = head ? ["DepartmentHead"] : ["Dean", "Instructor", "Assistant"];

  return (
    <Modal open title={user ? "Hesabı düzenle" : "Hesap ekle"} onClose={onClose}
      footer={<>
        <button className="btn-outline" onClick={onClose}>Vazgeç</button>
        <button className="btn-primary" disabled={save.isPending} onClick={() => save.mutate()}>{user ? "Kaydet" : "Hesabı oluştur"}</button>
      </>}>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div><label className="label">Unvan</label><input className="input" value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Dr. Öğr. Üyesi" /></div>
          <div className="sm:col-span-2"><label className="label">Ad soyad</label><input className="input" value={form.fullName} onChange={(e) => set({ fullName: e.target.value })} /></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2"><label className="label">Kurumsal e-posta</label><input className="input" type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} /></div>
          <div><label className="label">Personel no</label><input className="input" value={form.staffNo} onChange={(e) => set({ staffNo: e.target.value })} /></div>
        </div>
        <div>
          <label className="label">Rol</label>
          <select className="input" value={form.role} disabled={head} onChange={(e) => set({ role: e.target.value as UserRole })}>
            {roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
          <p className="mt-1 text-xs text-stone-500">
            {head ? "Bölüm başkanının rolünü ve bölümünü ilgili fakültenin dekanı değiştirir (Dekanlık Yönetimi > Bölümler)."
              : "Bölüm başkanı bu panelden atanmaz; başkanı ilgili fakültenin dekanı atar."}
          </p>
        </div>
        {form.role === "Dean" ? (
          <div>
            <label className="label">Fakülte</label>
            <select className="input" value={form.facultyId ?? ""} onChange={(e) => set({ facultyId: e.target.value ? Number(e.target.value) : null, departmentId: null })}>
              <option value="">Seçin</option>
              {faculties.filter((f) => f.isActive || f.id === form.facultyId).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Fakülte</label>
              <select className="input" value={facultyFilter ?? ""} disabled={head} onChange={(e) => {
                const fid = e.target.value ? Number(e.target.value) : null;
                setFacultyFilter(fid); set({ facultyId: fid, departmentId: null });
              }}>
                <option value="">Seçin</option>
                {faculties.filter((f) => f.isActive || f.id === facultyFilter).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Bölüm</label>
              <select className="input" value={form.departmentId ?? ""} disabled={head || facultyFilter == null}
                title={facultyFilter == null ? "Önce fakülte seçin" : undefined}
                onChange={(e) => set({ departmentId: e.target.value ? Number(e.target.value) : null })}>
                <option value="">{facultyFilter == null ? "Önce fakülte seçin" : "Seçin"}</option>
                {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                {form.departmentId && !depts.some((d) => d.id === form.departmentId) && (
                  <option value={form.departmentId}>{departments.find((d) => d.id === form.departmentId)?.name ?? "Mevcut bölüm"}</option>
                )}
              </select>
            </div>
          </div>
        )}
        {!user && <TempPasswordNote />}
        <ErrorText error={save.error} />
      </div>
    </Modal>
  );
}

export default function AccountsPage() {
  return (
    <div>
      <PageHeader title="Hesaplar" subtitle="Dekan, öğretim elemanı ve asistan hesaplarını oluşturun, düzenleyin, kilitleyin ya da pasife alın. Kilitleme geçici bir güvenlik önlemidir (kilit açılınca aynı şifreyle girilir); pasife almak hesabı kullanımdan kaldırır (kayıtlar korunur). Hesap oluşturulunca geçici şifre bir kez gösterilir." />
      <UserTable />
    </div>
  );
}
