import { ActiveTabId } from '../components/NavigationTabs';

export type NormalizedPortalRole =
  | 'EMPLOYEE'
  | 'HR'
  | 'PAYROLL'
  | 'FINANCE'
  | 'STATUTORY'
  | 'AUDITOR'
  | 'MANAGEMENT'
  | 'ADMINISTRATOR';

export const ROLE_DISPLAY_LABELS: Record<string, string> = {
  HR: 'HR Operations',
  PAYROLL: 'Payroll Specialist',
  FINANCE: 'Finance Controller',
  MANAGEMENT: 'Executive Management',
  ADMINISTRATOR: 'System Administrator',
  ADMIN: 'System Administrator',
  ATTENDANCE_HR: 'Attendance & HR Lead',
  PAYROLL_EXEC: 'Payroll Execution',
  STATUTORY_SPEC: 'Statutory Compliance',
  EMPLOYEE: 'Employee Self-Service',
  EMPLOYEE_VIEW: 'Employee Self-Service',
};

export function normalizePortalRole(role?: string): NormalizedPortalRole {
  const r = String(role || 'ADMIN').toUpperCase();
  if (r.includes('EMP')) return 'EMPLOYEE';
  if (r.includes('HR') || r.includes('ATTENDANCE')) return 'HR';
  if (r.includes('FINANCE')) return 'FINANCE';
  if (r.includes('PAYROLL')) return 'PAYROLL';
  if (r.includes('STATUTORY')) return 'STATUTORY';
  if (r.includes('AUDITOR')) return 'AUDITOR';
  if (r.includes('MANAGEMENT')) return 'MANAGEMENT';
  return 'ADMINISTRATOR';
}

export function getUserInitials(name?: string): string {
  const parts = String(name || '')
    .replace(/,.*$/, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return 'AD';
}

export function getRoleDisplayLabel(role?: string, fallback?: string): string {
  return ROLE_DISPLAY_LABELS[String(role || '').toUpperCase()] || fallback || 'Authorized User';
}

export function getDashboardTabLabel(role?: string): string {
  switch (normalizePortalRole(role)) {
    case 'HR':
      return 'HR Overview';
    case 'PAYROLL':
      return 'Payroll Overview';
    case 'FINANCE':
      return 'Treasury Overview';
    case 'MANAGEMENT':
      return 'Executive Overview';
    case 'ADMINISTRATOR':
    default:
      return 'Overview';
  }
}

export function isTabAllowedForRole(tabId: string, role?: string): boolean {
  const norm = normalizePortalRole(role);
  if (norm === 'EMPLOYEE') {
    return ['dashboard', 'company-hub', 'manual', 'employee', 'reports'].includes(tabId);
  }
  if (norm === 'HR') {
    return [
      'dashboard', 'employee', 'joinees', 'hr-matrix',
      'recruitment', 'roster', 'time-management', 'manual',
    ].includes(tabId);
  }
  if (norm === 'PAYROLL') {
    return [
      'dashboard', 'archive', 'upload', 'validation', 'reports',
      'department', 'reconciliation', 'ctc-master', 'manual',
    ].includes(tabId);
  }
  if (norm === 'FINANCE') {
    return [
      'dashboard', 'archive', 'validation', 'reports', 'department',
      'pf', 'esi', 'pt', 'tds', 'reconciliation', 'manual',
    ].includes(tabId);
  }
  if (norm === 'STATUTORY') {
    return [
      'dashboard', 'validation', 'archive', 'reports', 'pf', 'esi', 'pt', 'tds',
      'reconciliation', 'manual',
    ].includes(tabId);
  }
  if (norm === 'AUDITOR') {
    return [
      'dashboard', 'validation', 'reports', 'pf', 'esi', 'pt', 'tds',
      'reconciliation', 'manual',
    ].includes(tabId);
  }
  if (norm === 'MANAGEMENT') {
    return ['dashboard', 'bi-analytics', 'manual'].includes(tabId);
  }
  return true;
}

export function getDefaultLandingTabForRole(role?: string): ActiveTabId {
  switch (normalizePortalRole(role)) {
    case 'MANAGEMENT':
      return 'bi-analytics';
    case 'HR':
    case 'PAYROLL':
    case 'FINANCE':
    case 'ADMINISTRATOR':
    default:
      return 'dashboard';
  }
}

export interface RoleDashboardCapabilities {
  normalizedRole: NormalizedPortalRole;
  isAdmin: boolean;
  moduleBadge: string;
  bannerTitle: string;
  bannerSubtitle: string;
  canRunPayrollWizard: boolean;
  canViewBiAnalyticsButton: boolean;
  canViewRecruitmentButton: boolean;
  canExportBankNeft: boolean;
  canViewStatutoryReports: boolean;
  canDownloadMasterZip: boolean;
  canViewEmployeeSummary: boolean;
  canViewPayrollSummary: boolean;
  canViewStatutorySummary: boolean;
  canViewValidationSummary: boolean;
  canViewPayrollStatus: boolean;
  canViewAttendanceHubs: boolean;
  canViewGeoTagMap: boolean;
  canViewDisbursementReadiness: boolean;
  canViewWageCodeMonitor: boolean;
  canViewStatutoryDeposits: boolean;
  canViewStatutoryTimeline: boolean;
  canViewDiscrepancyCenter: boolean;
  canViewIntegrityTiles: boolean;
  canEditCompanyConfig: boolean;
  canRegisterCompany: boolean;
  canManageAddonComponents: boolean;
  canViewBoardroomDossier: boolean;
  canDownloadSourceBackup: boolean;
  canSwitchToManagementBI: boolean;
  canSwitchExperiences: boolean;
  accentBarClass: string;
  accentGlowBarClass: string;
  accentBadgeDarkClass: string;
  accentBadgeLightClass: string;
  accentLightNavActiveClass: string;
  accentIconBoxDarkClass: string;
  accentIconBoxLightClass: string;
}

interface RoleAccentStyle {
  accentBarClass: string;
  accentGlowBarClass: string;
  accentBadgeDarkClass: string;
  accentBadgeLightClass: string;
  accentLightNavActiveClass: string;
  accentIconBoxDarkClass: string;
  accentIconBoxLightClass: string;
}

const ROLE_ACCENT_STYLES: Record<NormalizedPortalRole, RoleAccentStyle> = {
  HR: {
    accentBarClass: 'bg-indigo-600',
    accentGlowBarClass: 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.8)]',
    accentBadgeDarkClass: 'bg-indigo-950/40 text-indigo-300 border-indigo-800/50',
    accentBadgeLightClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    accentLightNavActiveClass: 'bg-indigo-50 text-indigo-900 font-bold shadow-xs border border-indigo-200',
    accentIconBoxDarkClass: 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shadow-xs',
    accentIconBoxLightClass: 'bg-indigo-100 text-indigo-700 border border-indigo-300 shadow-xs',
  },
  PAYROLL: {
    accentBarClass: 'bg-emerald-600',
    accentGlowBarClass: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]',
    accentBadgeDarkClass: 'bg-emerald-950/40 text-emerald-300 border-emerald-800/50',
    accentBadgeLightClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    accentLightNavActiveClass: 'bg-emerald-50 text-emerald-900 font-bold shadow-xs border border-emerald-200',
    accentIconBoxDarkClass: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-xs',
    accentIconBoxLightClass: 'bg-emerald-100 text-emerald-700 border border-emerald-300 shadow-xs',
  },
  FINANCE: {
    accentBarClass: 'bg-purple-600',
    accentGlowBarClass: 'bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.8)]',
    accentBadgeDarkClass: 'bg-purple-950/40 text-purple-300 border-purple-800/50',
    accentBadgeLightClass: 'bg-purple-50 text-purple-700 border-purple-200',
    accentLightNavActiveClass: 'bg-purple-50 text-purple-900 font-bold shadow-xs border border-purple-200',
    accentIconBoxDarkClass: 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-xs',
    accentIconBoxLightClass: 'bg-purple-100 text-purple-700 border border-purple-300 shadow-xs',
  },
  MANAGEMENT: {
    accentBarClass: 'bg-amber-600',
    accentGlowBarClass: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]',
    accentBadgeDarkClass: 'bg-amber-950/40 text-amber-300 border-amber-800/50',
    accentBadgeLightClass: 'bg-amber-50 text-amber-700 border-amber-200',
    accentLightNavActiveClass: 'bg-amber-50 text-amber-900 font-bold shadow-xs border border-amber-200',
    accentIconBoxDarkClass: 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-xs',
    accentIconBoxLightClass: 'bg-amber-100 text-amber-700 border border-amber-300 shadow-xs',
  },
  ADMINISTRATOR: {
    accentBarClass: 'bg-cyan-600',
    accentGlowBarClass: 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]',
    accentBadgeDarkClass: 'bg-cyan-950/40 text-cyan-300 border-cyan-800/50',
    accentBadgeLightClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    accentLightNavActiveClass: 'bg-cyan-50 text-cyan-900 font-bold shadow-xs border border-cyan-200',
    accentIconBoxDarkClass: 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs',
    accentIconBoxLightClass: 'bg-cyan-100 text-cyan-700 border border-cyan-300 shadow-xs',
  },
  STATUTORY: {
    accentBarClass: 'bg-blue-600',
    accentGlowBarClass: 'bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)]',
    accentBadgeDarkClass: 'bg-blue-950/40 text-blue-300 border-blue-800/50',
    accentBadgeLightClass: 'bg-blue-50 text-blue-700 border-blue-200',
    accentLightNavActiveClass: 'bg-blue-50 text-blue-900 font-bold shadow-xs border border-blue-200',
    accentIconBoxDarkClass: 'bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-xs',
    accentIconBoxLightClass: 'bg-blue-100 text-blue-700 border border-blue-300 shadow-xs',
  },
  AUDITOR: {
    accentBarClass: 'bg-teal-600',
    accentGlowBarClass: 'bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.8)]',
    accentBadgeDarkClass: 'bg-teal-950/40 text-teal-300 border-teal-800/50',
    accentBadgeLightClass: 'bg-teal-50 text-teal-700 border-teal-200',
    accentLightNavActiveClass: 'bg-teal-50 text-teal-900 font-bold shadow-xs border border-teal-200',
    accentIconBoxDarkClass: 'bg-teal-500/20 text-teal-300 border border-teal-500/40 shadow-xs',
    accentIconBoxLightClass: 'bg-teal-100 text-teal-700 border border-teal-300 shadow-xs',
  },
  EMPLOYEE: {
    accentBarClass: 'bg-sky-600',
    accentGlowBarClass: 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]',
    accentBadgeDarkClass: 'bg-sky-950/40 text-sky-300 border-sky-800/50',
    accentBadgeLightClass: 'bg-sky-50 text-sky-700 border-sky-200',
    accentLightNavActiveClass: 'bg-sky-50 text-sky-900 font-bold shadow-xs border border-sky-200',
    accentIconBoxDarkClass: 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-xs',
    accentIconBoxLightClass: 'bg-sky-100 text-sky-700 border border-sky-300 shadow-xs',
  },
};

export function getRoleCapabilities(role?: string): RoleDashboardCapabilities {
  const norm = normalizePortalRole(role);
  const isAdmin = norm === 'ADMINISTRATOR';
  const isMgmt = norm === 'MANAGEMENT';
  const isPayroll = norm === 'PAYROLL';
  const isFinance = norm === 'FINANCE';
  const isHR = norm === 'HR';
  const isStatutory = norm === 'STATUTORY';
  const isAuditor = norm === 'AUDITOR';

  const moduleBadges: Record<NormalizedPortalRole, string> = {
    HR: 'HR Operations Module',
    PAYROLL: 'Payroll Processing Module',
    FINANCE: 'Finance & Statutory Module',
    MANAGEMENT: 'Executive BI Module',
    STATUTORY: 'Statutory Module',
    AUDITOR: 'Audit Module',
    EMPLOYEE: 'Employee ESS Portal',
    ADMINISTRATOR: 'Full Control Console',
  };

  const bannerTitles: Record<NormalizedPortalRole, string> = {
    PAYROLL: 'PAYROLL OPERATIONS WORKSPACE',
    FINANCE: 'FINANCE & TREASURY CONSOLE',
    HR: 'HR OPERATIONS & PEOPLE WORKSPACE',
    MANAGEMENT: 'EXECUTIVE MANAGEMENT CONSOLE',
    STATUTORY: 'STATUTORY COMPLIANCE CONSOLE',
    AUDITOR: 'INTERNAL AUDIT & COMPLIANCE',
    EMPLOYEE: 'EMPLOYEE WORKSPACE',
    ADMINISTRATOR: 'PAYROLL CONTROL CENTER',
  };

  const bannerSubtitles: Record<NormalizedPortalRole, string> = {
    PAYROLL: 'Focused payroll execution desk: Salary register processing, 50% wage code validation, discrepancy auto-fix, payslips, and NEFT bank payout batches.',
    FINANCE: 'Treasury disbursement oversight, statutory tax/ECR verification, reconciliation audits, and board compliance readiness.',
    HR: 'People operations workspace: Employee master directory, shift rosters, biometric attendance, leave approvals, onboarding KYC, and 9-Box talent analytics.',
    MANAGEMENT: 'Pan-company financial spend, statutory compliance status, and executive sign-off oversight.',
    STATUTORY: 'EPFO ECR, ESIC Form 5, State PT slabs, and Section 192 TDS return filings.',
    AUDITOR: 'Read-only audit verification across registers, mathematical balances, and statutory filings.',
    EMPLOYEE: 'Employee self-service view.',
    ADMINISTRATOR: 'One platform for People, Payroll & Compliance: End-to-end integration across Employee Master, Attendance, Processing, Validation, Bank Payouts & Statutory Remittances.',
  };

  return {
    normalizedRole: norm,
    isAdmin,
    moduleBadge: moduleBadges[norm],
    bannerTitle: bannerTitles[norm],
    bannerSubtitle: bannerSubtitles[norm],
    canRunPayrollWizard: isAdmin || isPayroll,
    canViewBiAnalyticsButton: isAdmin || isMgmt,
    canViewRecruitmentButton: isAdmin || isHR,
    canExportBankNeft: isAdmin || isPayroll || isFinance || isMgmt,
    canViewStatutoryReports: isAdmin || isFinance || isStatutory || isMgmt || isAuditor,
    canDownloadMasterZip: isAdmin || isPayroll || isFinance || isMgmt,
    canViewEmployeeSummary: isAdmin || isHR || isMgmt,
    canViewPayrollSummary: isAdmin || isPayroll || isFinance || isMgmt,
    canViewStatutorySummary: isAdmin || isFinance || isStatutory || isAuditor || isMgmt,
    canViewValidationSummary: isAdmin || isPayroll || isFinance || isStatutory || isAuditor || isMgmt,
    canViewPayrollStatus: isAdmin || isPayroll || isFinance || isMgmt,
    canViewAttendanceHubs: isAdmin || isHR,
    canViewGeoTagMap: isAdmin || isHR,
    canViewDisbursementReadiness: isAdmin || isPayroll || isFinance || isMgmt,
    canViewWageCodeMonitor: isAdmin || isPayroll || isFinance || isStatutory || isAuditor,
    canViewStatutoryDeposits: isAdmin || isFinance || isStatutory || isAuditor || isMgmt,
    canViewStatutoryTimeline: isAdmin || isFinance || isStatutory || isMgmt,
    canViewDiscrepancyCenter: isAdmin || isPayroll || isFinance || isStatutory || isAuditor,
    canViewIntegrityTiles: isAdmin || isPayroll || isFinance || isStatutory || isAuditor,
    canEditCompanyConfig: isAdmin,
    canRegisterCompany: isAdmin,
    canManageAddonComponents: isAdmin || isPayroll,
    canViewBoardroomDossier: isAdmin || isMgmt || isFinance,
    canDownloadSourceBackup: isAdmin,
    canSwitchToManagementBI: isAdmin || isMgmt,
    canSwitchExperiences: isAdmin,
    ...ROLE_ACCENT_STYLES[norm],
  };
}
