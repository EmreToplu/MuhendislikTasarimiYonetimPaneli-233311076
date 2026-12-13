// Ana sistemin /api/sysadmin uçlarının döndürdüğü veri şekilleri (backend: Dtos/YonetimDtos.cs).

export type UserRole = "Dean" | "Instructor" | "DepartmentHead" | "Assistant";
export type ResetStatus = "Pending" | "Approved" | "Rejected";
export type SecurityEventType = "LoginFailed" | "AccountLocked" | "AccountUnlocked" | "Forbidden" | "AdminLoginFailed" | "AdminLogin";

export interface AdminInfo { id: number; username: string; fullName: string; mustChangePassword: boolean; isActive: boolean; createdAt: string; lastLoginAt: string | null }
export interface LoginResponse { token: string; admin: AdminInfo }
export interface TempPassword { password: string; expiresAt: string | null }

export interface Health {
  databaseOk: boolean; databaseError: string | null; databaseSizeBytes: number | null; diskFreeBytes: number | null; diskTotalBytes: number | null;
  backupAvailable: boolean; backupProblem: string | null; lastBackupAt: string | null; lastBackupHours: number | null; backupStale: boolean;
  version: string; startedAt: string; maintenance: boolean;
}
export interface Counts { users: number; activeUsers: number; faculties: number; departments: number; courses: number; exams: number }
export interface Pending { passwordRequests: number; lockedAccounts: number; failedJobs: number; errors24h: number; securityEvents24h: number; aiErrors24h: number }
export interface Overview { health: Health; counts: Counts; pending: Pending }

export interface SysUser {
  id: number; fullName: string; title: string; email: string; staffNo: string; role: UserRole; facultyId: number | null; facultyName: string | null;
  departmentId: number | null; departmentName: string | null; isActive: boolean; locked: boolean; lockedAt: string | null; failedLoginCount: number;
  mustChangePassword: boolean; hasTempPassword: boolean; tempPasswordExpiresAt: string | null; createdAt: string; isDepartmentHead: boolean;
}
export interface SaveUser { fullName: string; title: string; email: string; staffNo: string; role: UserRole; facultyId: number | null; departmentId: number | null }
export interface CreateUserResult { user: SysUser; tempPassword: string; expiresAt: string | null }
export interface PasswordRequest {
  id: number; userId: number; userName: string; email: string; role: UserRole; facultyName: string | null; departmentName: string | null;
  status: ResetStatus; createdAt: string; resolvedAt: string | null;
}
export interface Page<T> { items: T[]; total: number; page: number; pageSize: number }

export interface Faculty { id: number; name: string; code: string; isActive: boolean; aiEnabled: boolean; departmentCount: number; userCount: number; courseCount: number; deanNames: string | null; deanUserId: number | null; bolognaSyncedAt: string | null }
export interface DeanCandidate { id: number; name: string; email: string; role: string; departmentName: string | null }
export interface Department { id: number; facultyId: number; facultyName: string; name: string; code: string; headName: string | null; isActive: boolean; aiEnabled: boolean; userCount: number; courseCount: number }

export interface PasswordPolicy { minLength: number; tempPasswordHours: number; lockoutThreshold: number; extraCommonPasswords: string; builtInCommonCount: number }
export interface Maintenance { maintenanceMode: boolean; maintenanceMessage: string; announcement: string }

export interface OpticalLayout {
  id: number; name: string; isActive: boolean; facultyId?: number | null;
  studentNoStart: number; studentNoEnd: number; examTypePos: number; nameStart: number; nameEnd: number; bookletPos: number; answersStart: number;
  answerKeyMarker: string; midtermCode: string; finalCode: string; makeupCode: string; sampleLine?: string | null;
}

export interface AiGlobal { aiEnabled: boolean; keyConfigured: boolean }
/** order: 1 birincil, 2 1. yedek… */
export interface AiKey { id: number; label: string; hint: string; createdAt: string; active: boolean; order: number }
export interface AiModelInfo { id: string; name: string; note: string }
export interface AiModelRow { model: string; name: string; enabled: boolean }
export interface AiModels { catalog: AiModelInfo[]; order: AiModelRow[]; retryDelaySeconds: number; isDefault: boolean }
export interface AiUnit { id: number; kind: "faculty" | "department"; name: string; facultyId: number | null; enabled: boolean; requests30d: number; errors30d: number }
export interface AiUsageRow { unit: string; requests: number; errors: number; promptChars: number; responseChars: number }
export interface AiLog { id: number; at: string; userName: string | null; unit: string | null; feature: string; model: string; promptChars: number; responseChars: number; success: boolean; errorCode: string | null;
  modelVersion: string | null; userRole: string | null; email: string | null; ip: string | null; userAgent: string | null; requestPath: string | null; durationMs: number; errorMessage: string | null;
  /** İstekte kullanılan anahtar ("Birincil anahtar (Ana …abcd)") */ apiKey: string | null }
export interface AiUsage { byUnit: AiUsageRow[]; byModel: AiUsageRow[]; recent: AiLog[]; total30d: number; errors30d: number;
  /** Son isteklerin süzgeçten sonraki toplamı (sayfalama için) */ recentTotal: number; page: number; pageSize: number }

export type BackupKind = "Otomatik" | "Elle" | "GeriYuklemeOncesi" | "Yuklenen";
export interface BackupFile { name: string; sizeBytes: number; createdAt: string; kind: BackupKind }
export interface BackupSchedule { intervalHours: number; time: string; retentionDays: number }
export interface BackupStatus {
  available: boolean; files: BackupFile[]; lastBackupAt: string | null; hoursSinceLast: number | null; stale: boolean;
  warning: string | null; restoreHelp: string; schedule: BackupSchedule; nextBackupAt: string | null;
}

export interface ErrorRow { id: number; errorNo: string; at: string; status: number; code: string; method: string; path: string; userId: number | null; userName: string | null; message: string; detail: string;
  query: string | null; ip: string | null; userAgent: string | null; userRole: string | null; traceId: string | null }
export interface SecurityEvent {
  id: number; at: string; type: SecurityEventType; account: string; ip: string; path: string; detail: string;
  method: string | null; query: string | null; userAgent: string | null; referer: string | null; traceId: string | null;
  /** İşlemi yapan oturum (ör. hesabı kilitleyen yönetici) */ actor: string | null;
  accountName: string | null; accountRole: string | null; accountUnit: string | null;
  /** Son 24 saatte başarısız giriş sayısı (bu olay dahil) */ recentFailuresAccount: number | null; recentFailuresIp: number | null;
}

export interface AuditDetail { label: string; old: string | null; new: string | null }
export interface AuditRow {
  id: number; at: string; userId: number | null; userName: string; action: string; entity: string; entityId: string | null;
  oldValue: string | null; newValue: string | null; reason: string | null; ip: string | null; departmentId: number | null;
  entityName?: string | null; details?: AuditDetail[] | null; courseId?: number | null; courseName?: string | null;
  userRole?: string | null; userAgent?: string | null; requestPath?: string | null; departmentName?: string | null;
}
export interface AuditOption { value: string; label: string }

// ---------------------------------------------------------------- Bologna'dan aktarma
export interface BiSettings { url: string; defaultUrl: string }
export interface BiFacultyRow { id: number; name: string; isActive: boolean; departmentCount: number; bolognaDepartmentCount: number; catalogCourseCount: number; outcomeCount: number; bolognaSyncedAt: string | null }
export interface BiUnitScan { name: string; programCount: number; inSystem: boolean; facultyId: number | null; lastSyncedAt: string | null }
export interface BiScan { url: string; units: BiUnitScan[]; skippedInstitutes: number }
export interface BiTotals { units: number; newFaculties: number; departments: number; newDepartments: number; newCourses: number; changedCourses: number; sameCourses: number; missingCourses: number; missingDepartments: number; errors: number; outcomes: number }
export interface BiApplied { newFaculties: number; newDepartments: number; updatedDepartments: number; courses: number; deletedCourses: number; keptCourses: number; passiveDepartments: number; skippedPrograms: number }
export type BiState = "Idle" | "Running" | "Ready" | "Failed" | "Applying" | "Applied";
export interface BiStatus { state: BiState; startedAt: string | null; finishedAt: string | null; startedBy: string | null; units: string[]; programsDone: number; programsTotal: number; coursesDone: number; coursesTotal: number; error: string | null; message: string | null; totals: BiTotals | null; applied: BiApplied | null;
  /** 2. aşama (öğrenim çıktıları): null başlamadı, Running sürüyor, Done bitti, Cancelled vazgeçildi. */
  outcomesState: "Running" | "Done" | "Cancelled" | null; outcomesDone: number; outcomesTotal: number; outcomeFailures: number }
export interface BiDepartment { key: string; name: string; programType: string; bolognaDepartment: string; departmentId: number | null; isNew: boolean; error: string | null; newCount: number; changedCount: number; sameCount: number; missingCount: number; editedCount: number; outcomeFailures: string[] }
export interface BiSystemDepartment { departmentId: number; name: string; catalogCourseCount: number; isActive: boolean }
export interface BiUnit { name: string; facultyId: number | null; isNew: boolean; departments: BiDepartment[]; missingDepartments: BiSystemDepartment[] }
export interface BiPreview { units: BiUnit[]; totals: BiTotals }
export type BiCourseStatus = "new" | "changed" | "same" | "edited";
export interface BiCourse { code: string; name: string; semester: number; ects: number; type: string; coordinator: string; /** null: henüz çekilmedi */ outcomeCount: number | null; status: BiCourseStatus; changes: string | null }
export interface BiMissingCourse { code: string; name: string; edited: boolean }
export interface BiDepartmentDetail { key: string; courses: BiCourse[]; missing: BiMissingCourse[] }
