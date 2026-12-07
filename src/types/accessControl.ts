export interface AttendanceScope {
  canViewRoster: boolean;
  canEditRosterConfig: boolean;
  canUploadPunches: boolean;
  canApproveGraceExceptions: boolean;
  canApproveSaturdayOff: boolean;
  canExportAttendanceReports: boolean;
}

export interface PayrollScope {
  canViewSalaryRegister: boolean;
  canEditComponents: boolean;
  canProcessPayrollRun: boolean;
  canEnrollJoinees: boolean;
  canResolveVariances: boolean;
  canFreezePayroll: boolean;
}

export interface StatutoryScope {
  canViewStatutoryModules: boolean;
  canExportPFECR: boolean;
  canEditPFSettings: boolean;
  canExportESICReturn: boolean;
  canConfigurePTSlabs: boolean;
  canGenerateTDS24Q: boolean;
}

export interface PayslipAndReportsScope {
  canViewPayslips: boolean;
  canDownloadPayslips: boolean;
  canDownloadBankFile: boolean;
  canDownloadStatutoryReports: boolean;
  canDownloadCostCenterReports: boolean;
  canDownloadFullMasterPackage: boolean;
}

export type RolePresetId =
  | 'ADMIN'
  | 'ATTENDANCE_HR'
  | 'PAYROLL_EXEC'
  | 'STATUTORY_SPEC'
  | 'EMPLOYEE_VIEW'
  | 'CUSTOM';

export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'INVITED';

export interface HRPersonnelUser {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  rolePreset: RolePresetId;
  status: UserStatus;
  scopes: {
    attendance: AttendanceScope;
    payroll: PayrollScope;
    statutory: StatutoryScope;
    payslip: PayslipAndReportsScope;
  };
  canAccessAdminModule: boolean;
  lastLogin?: string;
  createdAt: string;
  notes?: string;
}

export interface AuditTrailEntry {
  id: string;
  timestamp: string;
  performedBy: string;
  actionType:
    | 'CREATE_USER'
    | 'UPDATE_SCOPES'
    | 'CHANGE_STATUS'
    | 'DELETE_USER'
    | 'PRESET_APPLIED';
  targetUserId: string;
  targetUserName: string;
  summary: string;
  details: string;
}
