import React, { useState, useMemo } from 'react';
import {
  Flame,
  Shield,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Filter,
  Download,
  Info,
  CheckCircle2,
  FileSpreadsheet,
  Users,
  Search,
  Sliders,
  Sparkles,
  ArrowRight,
  X,
  RotateCcw,
  Check,
  Building2,
  UserCheck,
  ExternalLink,
  FileText,
  ChevronDown,
} from 'lucide-react';
import {
  HRPersonnelUser,
  RolePresetId,
  AuditTrailEntry,
} from '../types/accessControl';
import { exportHeatmapToCSV, exportHeatmapToPDF } from '../utils/heatmapExportUtils';
import * as XLSX from 'xlsx';

export type SensitivityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type AccessLevel = 'FULL_WRITE_EXPORT' | 'READ_ONLY' | 'MASKED_AGGREGATE' | 'NO_ACCESS';

export interface SensitiveDataCategory {
  id: string;
  name: string;
  categoryGroup: string;
  sensitivity: SensitivityLevel;
  iconType: 'salary' | 'pii' | 'tax' | 'bank' | 'statutory' | 'attendance' | 'pms' | 'package';
  description: string;
  dataFields: string[];
  complianceRisk: string;
  allowedRolesPoLP: RolePresetId[];
}

export const SENSITIVE_CATEGORIES: SensitiveDataCategory[] = [
  {
    id: 'SALARY_COMPENSATION',
    name: 'Salary & Compensation',
    categoryGroup: 'Financial & Payroll',
    sensitivity: 'CRITICAL',
    iconType: 'salary',
    description: 'Basic pay, monthly Gross CTC, individual allowances, Net take-home disbursements, and wage structures.',
    dataFields: ['BASIC_SALARY', 'Gross_Salary', 'NET_PAY', 'CONVEYANCE', 'HOUSE_RENT_ALLOWANCE'],
    complianceRisk: 'Confidentiality breach, wage disparity leakage, unauthorized payroll compensation tampering.',
    allowedRolesPoLP: ['ADMIN', 'PAYROLL_EXEC'],
  },
  {
    id: 'PERSONAL_PII',
    name: 'Personal Details & PII',
    categoryGroup: 'Demographics & Identity',
    sensitivity: 'HIGH',
    iconType: 'pii',
    description: 'Full legal name, Date of Birth, gender, personal mobile number, permanent residential address, next-of-kin.',
    dataFields: ['Date_of_Birth', 'Gender', 'Permanent_Address', 'Contact_Number', 'Emergency_Contact'],
    complianceRisk: 'Identity theft, violation of Digital Personal Data Protection (DPDP) Act 2023, personal privacy compromise.',
    allowedRolesPoLP: ['ADMIN', 'ATTENDANCE_HR', 'PAYROLL_EXEC'],
  },
  {
    id: 'GOVT_TAX_IDENTIFIERS',
    name: 'Government Tax Records (PAN / TDS)',
    categoryGroup: 'Tax & Regulatory',
    sensitivity: 'CRITICAL',
    iconType: 'tax',
    description: 'Income Tax PAN numbers, Form 16 / 24Q quarterly returns, Section 192 tax brackets, Aadhaar linkage status.',
    dataFields: ['PAN', 'TDS', 'Taxable_Income', 'Form_24Q_Challan', 'Chapter_VIA_Deductions'],
    complianceRisk: 'IT Department Section 192 misreporting penalties, illegal PAN exposure, confidential tax disclosure.',
    allowedRolesPoLP: ['ADMIN', 'STATUTORY_SPEC', 'PAYROLL_EXEC'],
  },
  {
    id: 'BANKING_CREDENTIALS',
    name: 'Banking & Payout Credentials',
    categoryGroup: 'Financial & Banking',
    sensitivity: 'CRITICAL',
    iconType: 'bank',
    description: 'Beneficiary bank account numbers, IFSC codes, bank names, and corporate NEFT salary disbursement batch files.',
    dataFields: ['Bank_Account_Number', 'IFSCode', 'Bank_name', 'NEFT_Batch_File'],
    complianceRisk: 'Direct financial diversion, fraudulent beneficiary modification, corporate payout exfiltration.',
    allowedRolesPoLP: ['ADMIN', 'PAYROLL_EXEC'],
  },
  {
    id: 'STATUTORY_REMITTANCES',
    name: 'EPFO & ESIC Remittance Records',
    categoryGroup: 'Statutory Compliance',
    sensitivity: 'HIGH',
    iconType: 'statutory',
    description: 'Universal Account Numbers (UAN), EPF monthly ECR text files, ESIC insured wage sheets, Professional Tax state filings.',
    dataFields: ['UAN_No', 'PF_ded', 'ESIC_IP_No', 'PT_ded', 'EPFO_ECR_Text'],
    complianceRisk: 'EPFO Para 38 / 7Q penalty damages, statutory non-compliance fines, misattributed employee retirement funds.',
    allowedRolesPoLP: ['ADMIN', 'STATUTORY_SPEC'],
  },
  {
    id: 'ATTENDANCE_BIOMETRICS',
    name: 'Attendance & Geofence Coordinates',
    categoryGroup: 'Time & Operations',
    sensitivity: 'MEDIUM',
    iconType: 'attendance',
    description: 'Biometric fingerprint punch timestamps, GPS geofence clock-in coordinates, shift grace infractions, and Loss of Pay (LOP) flags.',
    dataFields: ['Days_Worked', 'LOP', 'Punch_Coordinates', 'Shift_Grace_Instances'],
    complianceRisk: 'Unauthorized overtime manipulation, fraudulent roster regularization, biometric telemetry leakage.',
    allowedRolesPoLP: ['ADMIN', 'ATTENDANCE_HR'],
  },
  {
    id: 'PMS_APPRAISAL',
    name: 'PMS Multipliers & Appraisal Ratings',
    categoryGroup: 'Performance Management',
    sensitivity: 'HIGH',
    iconType: 'pms',
    description: 'Performance Management System factor multipliers (0.0x–2.5x), 9-Box talent quadrant placements, performance bonus disbursements.',
    dataFields: ['PMS_Factor', 'PMS_Rating', 'PERFORMANCE_ALLOWANCE', 'Variable_Incentive'],
    complianceRisk: 'Premature appraisal disclosure, workplace discord, unauthorized manipulation of executive performance bonuses.',
    allowedRolesPoLP: ['ADMIN', 'PAYROLL_EXEC'],
  },
  {
    id: 'MASTER_EXPORT_PACKAGES',
    name: 'Master Package & System Override',
    categoryGroup: 'System Administration',
    sensitivity: 'CRITICAL',
    iconType: 'package',
    description: 'Bulk download of unmasked payroll registers, encrypted backup archives, user permission delegation, and administrative audit trails.',
    dataFields: ['Full_Master_Zip', 'User_Scope_Delegation', 'System_Audit_Trail', 'Bank_Disbursement_CSV'],
    complianceRisk: 'Complete company data exfiltration, privilege escalation, unmonitored scope tampering.',
    allowedRolesPoLP: ['ADMIN'],
  },
];

export interface OverProvisioningFinding {
  id: string;
  userId: string;
  userName: string;
  userRole: RolePresetId;
  userDesignation: string;
  categoryId: string;
  categoryName: string;
  currentAccessLevel: AccessLevel;
  recommendedPoLPAccess: AccessLevel;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  reasons: string[];
  violatingScopeKeys: string[];
  remediationAdvice: string;
}

export interface PermissionsHeatmapViewProps {
  personnelList: HRPersonnelUser[];
  onUpdatePersonnel: (updated: HRPersonnelUser[]) => void;
  auditTrail: AuditTrailEntry[];
  onAddAuditEntry: (entry: AuditTrailEntry) => void;
  activeImpersonatedUser: HRPersonnelUser;
  currentMonth: string;
  onOpenEditUser?: (user: HRPersonnelUser) => void;
}

export const PermissionsHeatmapView: React.FC<PermissionsHeatmapViewProps> = ({
  personnelList,
  onUpdatePersonnel,
  onAddAuditEntry,
  activeImpersonatedUser,
  currentMonth,
  onOpenEditUser,
}) => {
  // View mode: By Role Presets or By Individual Personnel Users
  const [viewMode, setViewMode] = useState<'USERS' | 'ROLES'>('USERS');

  // Filter states
  const [filterOverProvisionedOnly, setFilterOverProvisionedOnly] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');

  // Selected cell for detailed Risk Inspector Drawer
  const [inspectedFinding, setInspectedFinding] = useState<{
    user: HRPersonnelUser;
    category: SensitiveDataCategory;
    currentAccess: AccessLevel;
    recommendedAccess: AccessLevel;
    isOverProvisioned: boolean;
    reasons: string[];
    violatingKeys: string[];
  } | null>(null);

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Evaluate Access Level of a User for a Sensitive Data Category
  const evaluateUserAccessToCategory = (
    user: HRPersonnelUser,
    category: SensitiveDataCategory
  ): AccessLevel => {
    // If user is suspended, they have NO ACCESS
    if (user.status === 'SUSPENDED') return 'NO_ACCESS';

    // Super Admin has full write/export
    if (user.rolePreset === 'ADMIN' || user.canAccessAdminModule) {
      return 'FULL_WRITE_EXPORT';
    }

    switch (category.id) {
      case 'SALARY_COMPENSATION':
        if (user.scopes.payroll.canEditComponents || user.scopes.payroll.canProcessPayrollRun) {
          return 'FULL_WRITE_EXPORT';
        }
        if (user.scopes.payroll.canViewSalaryRegister) {
          return 'READ_ONLY';
        }
        if (user.scopes.payslip.canDownloadCostCenterReports) {
          return 'MASKED_AGGREGATE';
        }
        return 'NO_ACCESS';

      case 'PERSONAL_PII':
        if (user.scopes.payroll.canEnrollJoinees || user.scopes.attendance.canEditRosterConfig) {
          return 'FULL_WRITE_EXPORT';
        }
        if (user.scopes.attendance.canViewRoster || user.scopes.payslip.canViewPayslips) {
          return 'READ_ONLY';
        }
        return 'NO_ACCESS';

      case 'GOVT_TAX_IDENTIFIERS':
        if (user.scopes.statutory.canGenerateTDS24Q) {
          return 'FULL_WRITE_EXPORT';
        }
        if (user.scopes.statutory.canViewStatutoryModules) {
          return 'READ_ONLY';
        }
        if (user.scopes.payroll.canViewSalaryRegister) {
          return 'MASKED_AGGREGATE';
        }
        return 'NO_ACCESS';

      case 'BANKING_CREDENTIALS':
        if (user.scopes.payslip.canDownloadBankFile) {
          return 'FULL_WRITE_EXPORT';
        }
        if (user.scopes.payroll.canViewSalaryRegister) {
          return 'READ_ONLY';
        }
        return 'NO_ACCESS';

      case 'STATUTORY_REMITTANCES':
        if (
          user.scopes.statutory.canExportPFECR ||
          user.scopes.statutory.canExportESICReturn ||
          user.scopes.statutory.canEditPFSettings
        ) {
          return 'FULL_WRITE_EXPORT';
        }
        if (
          user.scopes.statutory.canViewStatutoryModules ||
          user.scopes.payslip.canDownloadStatutoryReports
        ) {
          return 'READ_ONLY';
        }
        return 'NO_ACCESS';

      case 'ATTENDANCE_BIOMETRICS':
        if (
          user.scopes.attendance.canEditRosterConfig ||
          user.scopes.attendance.canUploadPunches ||
          user.scopes.attendance.canApproveGraceExceptions
        ) {
          return 'FULL_WRITE_EXPORT';
        }
        if (
          user.scopes.attendance.canViewRoster ||
          user.scopes.attendance.canExportAttendanceReports
        ) {
          return 'READ_ONLY';
        }
        return 'NO_ACCESS';

      case 'PMS_APPRAISAL':
        if (user.scopes.payroll.canEditComponents) {
          return 'FULL_WRITE_EXPORT';
        }
        if (user.scopes.payroll.canViewSalaryRegister) {
          return 'READ_ONLY';
        }
        return 'NO_ACCESS';

      case 'MASTER_EXPORT_PACKAGES':
        if (
          user.scopes.payslip.canDownloadFullMasterPackage ||
          user.scopes.payroll.canFreezePayroll
        ) {
          return 'FULL_WRITE_EXPORT';
        }
        return 'NO_ACCESS';

      default:
        return 'NO_ACCESS';
    }
  };

  // Compute Recommended Principle of Least Privilege (PoLP) Access Level
  const getRecommendedPoLPAccess = (
    user: HRPersonnelUser,
    category: SensitiveDataCategory
  ): AccessLevel => {
    if (user.status === 'SUSPENDED') return 'NO_ACCESS';
    if (user.rolePreset === 'ADMIN') return 'FULL_WRITE_EXPORT';

    // Check if role is in PoLP approved roles
    const isApprovedRole = category.allowedRolesPoLP.includes(user.rolePreset);

    if (!isApprovedRole) {
      // Special allowance for Finance/Audit users: Masked Aggregate only
      if (user.designation?.toLowerCase().includes('auditor') || user.department?.toLowerCase().includes('audit')) {
        return category.sensitivity === 'CRITICAL' && category.id === 'BANKING_CREDENTIALS'
          ? 'NO_ACCESS'
          : 'READ_ONLY';
      }
      return 'NO_ACCESS';
    }

    // Role is legitimately in the domain
    if (user.rolePreset === 'PAYROLL_EXEC') {
      if (category.id === 'BANKING_CREDENTIALS' || category.id === 'SALARY_COMPENSATION') {
        return 'FULL_WRITE_EXPORT';
      }
      if (category.id === 'ATTENDANCE_BIOMETRICS') return 'READ_ONLY';
      if (category.id === 'STATUTORY_REMITTANCES') return 'READ_ONLY';
      if (category.id === 'MASTER_EXPORT_PACKAGES') return 'NO_ACCESS'; // Even payroll lead should not have unrestricted master zip
      return 'READ_ONLY';
    }

    if (user.rolePreset === 'STATUTORY_SPEC') {
      if (category.id === 'STATUTORY_REMITTANCES' || category.id === 'GOVT_TAX_IDENTIFIERS') {
        return 'FULL_WRITE_EXPORT';
      }
      if (category.id === 'SALARY_COMPENSATION') return 'READ_ONLY';
      if (category.id === 'BANKING_CREDENTIALS') return 'NO_ACCESS'; // Statutory specialist has zero need for raw bank account numbers
      return 'NO_ACCESS';
    }

    if (user.rolePreset === 'ATTENDANCE_HR') {
      if (category.id === 'ATTENDANCE_BIOMETRICS') return 'FULL_WRITE_EXPORT';
      if (category.id === 'PERSONAL_PII') return 'READ_ONLY';
      return 'NO_ACCESS'; // Strict zero access to salary, banking, tax, or ECR returns
    }

    if (user.rolePreset === 'EMPLOYEE_VIEW') {
      return 'NO_ACCESS';
    }

    return 'READ_ONLY';
  };

  // Detect Over-Provisioning
  const checkOverProvisioning = (
    user: HRPersonnelUser,
    category: SensitiveDataCategory
  ): { isOverProvisioned: boolean; severity: 'CRITICAL' | 'HIGH' | 'MEDIUM'; reasons: string[]; violatingKeys: string[] } => {
    if (user.status === 'SUSPENDED') {
      return { isOverProvisioned: false, severity: 'MEDIUM', reasons: [], violatingKeys: [] };
    }

    // Super Admin by definition has full discretionary override
    if (user.rolePreset === 'ADMIN') {
      return { isOverProvisioned: false, severity: 'MEDIUM', reasons: [], violatingKeys: [] };
    }

    const current = evaluateUserAccessToCategory(user, category);
    const polp = getRecommendedPoLPAccess(user, category);

    const accessScoreMap: Record<AccessLevel, number> = {
      NO_ACCESS: 0,
      MASKED_AGGREGATE: 1,
      READ_ONLY: 2,
      FULL_WRITE_EXPORT: 3,
    };

    const currentScore = accessScoreMap[current];
    const polpScore = accessScoreMap[polp];

    if (currentScore <= polpScore) {
      return { isOverProvisioned: false, severity: 'MEDIUM', reasons: [], violatingKeys: [] };
    }

    // Over-provisioned! Determine severity and specific offending keys
    const reasons: string[] = [];
    const violatingKeys: string[] = [];
    let severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' = 'MEDIUM';

    // 1. Banking Credentials Over-provisioning (Highest risk)
    if (category.id === 'BANKING_CREDENTIALS') {
      if (user.scopes.payslip.canDownloadBankFile && user.rolePreset !== 'PAYROLL_EXEC') {
        reasons.push(`User role '${user.rolePreset}' possesses 'canDownloadBankFile'. Banking payout batches should be strictly restricted to Payroll Lead and Super Admin.`);
        violatingKeys.push('payslip.canDownloadBankFile');
        severity = 'CRITICAL';
      }
      if (user.scopes.payroll.canViewSalaryRegister && !category.allowedRolesPoLP.includes(user.rolePreset)) {
        reasons.push(`Unmasked bank account view granted to non-financial role.`);
        violatingKeys.push('payroll.canViewSalaryRegister');
        severity = 'HIGH';
      }
    }

    // 2. Master Package Download Over-provisioning
    if (category.id === 'MASTER_EXPORT_PACKAGES') {
      if (user.scopes.payslip.canDownloadFullMasterPackage) {
        reasons.push(`Possesses 'canDownloadFullMasterPackage'. Exfiltration risk of entire corporate payroll & biometric master bundle.`);
        violatingKeys.push('payslip.canDownloadFullMasterPackage');
        severity = 'CRITICAL';
      }
    }

    // 3. Salary & Compensation Over-provisioning
    if (category.id === 'SALARY_COMPENSATION') {
      if (user.rolePreset === 'ATTENDANCE_HR') {
        reasons.push(`Attendance specialist has access to sensitive salary registers or payslip viewing.`);
        if (user.scopes.payslip.canViewPayslips) violatingKeys.push('payslip.canViewPayslips');
        if (user.scopes.payroll.canViewSalaryRegister) violatingKeys.push('payroll.canViewSalaryRegister');
        severity = 'HIGH';
      }
      if (user.scopes.payroll.canEditComponents && user.rolePreset !== 'PAYROLL_EXEC') {
        reasons.push(`Possesses 'canEditComponents' without Payroll Lead designation.`);
        violatingKeys.push('payroll.canEditComponents');
        severity = 'CRITICAL';
      }
    }

    // 4. Tax Records (PAN & TDS 24Q) Over-provisioning
    if (category.id === 'GOVT_TAX_IDENTIFIERS') {
      if (user.scopes.statutory.canGenerateTDS24Q && user.rolePreset !== 'STATUTORY_SPEC') {
        reasons.push(`Possesses Form 24Q generation privileges outside Statutory Compliance team.`);
        violatingKeys.push('statutory.canGenerateTDS24Q');
        severity = 'HIGH';
      }
    }

    // 5. Statutory ECR & Returns
    if (category.id === 'STATUTORY_REMITTANCES') {
      if (user.scopes.statutory.canExportPFECR && user.rolePreset !== 'STATUTORY_SPEC') {
        reasons.push(`Possesses EPFO ECR return generation rights without statutory ownership.`);
        violatingKeys.push('statutory.canExportPFECR');
        severity = 'HIGH';
      }
    }

    // 6. Generic privilege escalation fallback
    if (reasons.length === 0) {
      reasons.push(`Current access (${current}) exceeds the Principle of Least Privilege baseline (${polp}) for this job tier.`);
      severity = category.sensitivity === 'CRITICAL' ? 'HIGH' : 'MEDIUM';
    }

    return {
      isOverProvisioned: true,
      severity,
      reasons,
      violatingKeys,
    };
  };

  // Compile all findings across all active personnel
  const allFindings = useMemo(() => {
    const list: OverProvisioningFinding[] = [];

    personnelList.forEach((user) => {
      SENSITIVE_CATEGORIES.forEach((cat) => {
        const check = checkOverProvisioning(user, cat);
        if (check.isOverProvisioned) {
          list.push({
            id: `${user.id}-${cat.id}`,
            userId: user.id,
            userName: user.name,
            userRole: user.rolePreset,
            userDesignation: user.designation,
            categoryId: cat.id,
            categoryName: cat.name,
            currentAccessLevel: evaluateUserAccessToCategory(user, cat),
            recommendedPoLPAccess: getRecommendedPoLPAccess(user, cat),
            severity: check.severity,
            reasons: check.reasons,
            violatingScopeKeys: check.violatingKeys,
            remediationAdvice: `Revoke unnecessary scopes [${check.violatingKeys.join(', ')}] to enforce ${getRecommendedPoLPAccess(user, cat)} level.`,
          });
        }
      });
    });

    return list;
  }, [personnelList]);

  // Heatmap Matrix Data (Users vs Categories)
  const heatmapData = useMemo(() => {
    return personnelList
      .filter((user) => {
        const term = searchTerm.toLowerCase().trim();
        const matchesSearch =
          !term ||
          user.name.toLowerCase().includes(term) ||
          user.employeeCode.toLowerCase().includes(term) ||
          user.department.toLowerCase().includes(term) ||
          user.rolePreset.toLowerCase().includes(term);

        if (!matchesSearch) return false;

        if (filterOverProvisionedOnly) {
          const hasAnyOverProvisioning = SENSITIVE_CATEGORIES.some(
            (cat) => checkOverProvisioning(user, cat).isOverProvisioned
          );
          if (!hasAnyOverProvisioning) return false;
        }

        return true;
      })
      .map((user) => {
        const categoryAssessments = SENSITIVE_CATEGORIES.map((cat) => {
          const currentAccess = evaluateUserAccessToCategory(user, cat);
          const recommendedPoLP = getRecommendedPoLPAccess(user, cat);
          const check = checkOverProvisioning(user, cat);

          return {
            category: cat,
            currentAccess,
            recommendedPoLP,
            isOverProvisioned: check.isOverProvisioned,
            severity: check.severity,
            reasons: check.reasons,
            violatingKeys: check.violatingKeys,
          };
        });

        const totalOverProvisionedCount = categoryAssessments.filter((c) => c.isOverProvisioned).length;
        const maxSeverity = categoryAssessments.some((c) => c.isOverProvisioned && c.severity === 'CRITICAL')
          ? 'CRITICAL'
          : categoryAssessments.some((c) => c.isOverProvisioned && c.severity === 'HIGH')
          ? 'HIGH'
          : totalOverProvisionedCount > 0
          ? 'MEDIUM'
          : 'CLEAN';

        return {
          user,
          assessments: categoryAssessments,
          totalOverProvisionedCount,
          maxSeverity,
        };
      });
  }, [personnelList, searchTerm, filterOverProvisionedOnly]);

  // Aggregate Security Posture Stats
  const postureMetrics = useMemo(() => {
    const totalUsers = personnelList.length || 1;
    const totalPossiblePoints = totalUsers * SENSITIVE_CATEGORIES.length;
    const cleanCellsCount = totalPossiblePoints - allFindings.length;
    const polpComplianceScore = Math.max(0, Math.round((cleanCellsCount / totalPossiblePoints) * 100));

    const criticalViolations = allFindings.filter((f) => f.severity === 'CRITICAL').length;
    const highViolations = allFindings.filter((f) => f.severity === 'HIGH').length;
    const mediumViolations = allFindings.filter((f) => f.severity === 'MEDIUM').length;

    const affectedUsersCount = new Set(allFindings.map((f) => f.userId)).size;

    return {
      polpComplianceScore,
      totalFindings: allFindings.length,
      criticalViolations,
      highViolations,
      mediumViolations,
      affectedUsersCount,
    };
  }, [personnelList, allFindings]);

  // Remediate a Single Finding
  const handleRemediateSingleFinding = (
    userId: string,
    violatingKeys: string[],
    categoryName: string
  ) => {
    const targetUser = personnelList.find((u) => u.id === userId);
    if (!targetUser) return;

    // Create deep copy of scopes
    const updatedScopes = JSON.parse(JSON.stringify(targetUser.scopes));

    violatingKeys.forEach((keyPath) => {
      const parts = keyPath.split('.');
      if (parts.length === 2) {
        const [scopeCat, scopeField] = parts;
        if (updatedScopes[scopeCat] && scopeField in updatedScopes[scopeCat]) {
          updatedScopes[scopeCat][scopeField] = false;
        }
      }
    });

    const updatedUser: HRPersonnelUser = {
      ...targetUser,
      scopes: updatedScopes,
    };

    const updatedList = personnelList.map((u) => (u.id === userId ? updatedUser : u));
    onUpdatePersonnel(updatedList);

    // Audit Log
    onAddAuditEntry({
      id: `AUD-REM-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      performedBy: `${activeImpersonatedUser.name} (Admin)`,
      actionType: 'UPDATE_SCOPES',
      targetUserId: targetUser.id,
      targetUserName: targetUser.name,
      summary: `PoLP Remediation: Revoked excess scopes on ${categoryName}`,
      details: `Revoked offending permissions [${violatingKeys.join(', ')}] for ${targetUser.name} (${targetUser.rolePreset}) to eliminate over-provisioning risk.`,
    });

    setInspectedFinding(null);
    showToast(`Remediated ${categoryName} permissions for ${targetUser.name}.`);
  };

  // One-Click Bulk Auto-Remediation of all Over-Provisioned scopes
  const handleBulkRemediateAll = () => {
    if (allFindings.length === 0) {
      showToast('All personnel already adhere to strict Least Privilege guidelines!');
      return;
    }

    let remediatedUsersCount = 0;
    const updatedList = personnelList.map((user) => {
      const userFindings = allFindings.filter((f) => f.userId === user.id);
      if (userFindings.length === 0) return user;

      remediatedUsersCount++;
      const updatedScopes = JSON.parse(JSON.stringify(user.scopes));

      userFindings.forEach((finding) => {
        finding.violatingScopeKeys.forEach((keyPath) => {
          const parts = keyPath.split('.');
          if (parts.length === 2) {
            const [scopeCat, scopeField] = parts;
            if (updatedScopes[scopeCat] && scopeField in updatedScopes[scopeCat]) {
              updatedScopes[scopeCat][scopeField] = false;
            }
          }
        });
      });

      return {
        ...user,
        scopes: updatedScopes,
      };
    });

    onUpdatePersonnel(updatedList);

    // Audit log
    onAddAuditEntry({
      id: `AUD-BULK-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      performedBy: `${activeImpersonatedUser.name} (Admin)`,
      actionType: 'UPDATE_SCOPES',
      targetUserId: 'ALL_HR_PERSONNEL',
      targetUserName: 'Multiple Personnel',
      summary: `Automated PoLP Remediation Across ${remediatedUsersCount} HR Personnel`,
      details: `Resolved ${allFindings.length} over-provisioned permission violations to enforce baseline Principle of Least Privilege across all sensitive data categories.`,
    });

    setInspectedFinding(null);
    showToast(`Successfully remediated ${allFindings.length} over-provisioned scopes across ${remediatedUsersCount} users!`);
  };

  // Export Permissions Heatmap Report to Excel
  const handleExportHeatmapExcel = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Matrix Heatmap
    const matrixRows = personnelList.map((user) => {
      const rowObj: Record<string, any> = {
        Employee_Code: user.employeeCode,
        Name: user.name,
        Department: user.department,
        Designation: user.designation,
        Role_Preset: user.rolePreset,
        Account_Status: user.status,
      };

      SENSITIVE_CATEGORIES.forEach((cat) => {
        const current = evaluateUserAccessToCategory(user, cat);
        const check = checkOverProvisioning(user, cat);
        rowObj[cat.name] = check.isOverProvisioned
          ? `[OVER-PROVISIONED: ${check.severity}] ${current}`
          : current;
      });

      return rowObj;
    });

    const wsMatrix = XLSX.utils.json_to_sheet(matrixRows);
    XLSX.utils.book_append_sheet(wb, wsMatrix, 'Permissions_Heatmap');

    // Sheet 2: Over-Provisioning Audit Findings
    const findingsRows = allFindings.map((f) => ({
      Finding_ID: f.id,
      Severity: f.severity,
      User_Name: f.userName,
      Role: f.userRole,
      Designation: f.userDesignation,
      Sensitive_Category: f.categoryName,
      Current_Access: f.currentAccessLevel,
      Recommended_PoLP: f.recommendedPoLPAccess,
      Violating_Scopes: f.violatingScopeKeys.join(', '),
      Audit_Reasons: f.reasons.join(' | '),
      Remediation: f.remediationAdvice,
    }));

    const wsFindings = XLSX.utils.json_to_sheet(findingsRows);
    XLSX.utils.book_append_sheet(wb, wsFindings, 'OverProvisioning_Findings');

    XLSX.writeFile(
      wb,
      `HR_Permissions_Heatmap_Audit_${currentMonth.replace(/\s+/g, '_')}.xlsx`
    );

    showToast('Downloaded HR Permissions Heatmap & Over-Provisioning Audit Excel.');
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP HEADER & SECURITY POSTURE BANNER */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 rounded-2xl border border-slate-800 p-6 text-white shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start space-x-3.5">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-rose-500/25">
              <Flame className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2.5 flex-wrap">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  Visual Permissions Heatmap &amp; PoLP Audit Center
                </h2>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  Data Governance
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  ISO 27001 / DPDP
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                Visual matrix mapping HR personnel and role scopes against 8 sensitive data categories. Automatically detects and highlights <strong>Over-Provisioning</strong> (privilege creep, unauthorized salary view, banking exfiltration risks) according to the Principle of Least Privilege (PoLP).
              </p>
            </div>
          </div>

          {/* Quick Action Toolbar */}
          <div className="flex items-center space-x-2.5 flex-wrap">
            <button
              onClick={handleBulkRemediateAll}
              disabled={allFindings.length === 0}
              className={`inline-flex items-center px-3.5 py-2 text-xs font-bold rounded-xl shadow-xs transition cursor-pointer ${
                allFindings.length > 0
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              Auto-Remediate All ({allFindings.length})
            </button>

            <button
              onClick={() => exportHeatmapToPDF(personnelList, currentMonth)}
              className="inline-flex items-center px-3.5 py-2 text-xs font-semibold text-rose-200 bg-rose-950/70 hover:bg-rose-900 border border-rose-600/60 rounded-xl transition cursor-pointer shadow-xs"
              title="Download formal landscape PDF audit report"
            >
              <FileText className="w-3.5 h-3.5 mr-1.5 text-rose-400" />
              Export PDF (.pdf)
            </button>

            <button
              onClick={() => exportHeatmapToCSV(personnelList, currentMonth)}
              className="inline-flex items-center px-3.5 py-2 text-xs font-semibold text-sky-200 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 rounded-xl transition cursor-pointer"
              title="Download structured CSV file"
            >
              <Download className="w-3.5 h-3.5 mr-1.5 text-sky-400" />
              Export CSV (.csv)
            </button>

            <button
              onClick={handleExportHeatmapExcel}
              className="inline-flex items-center px-3.5 py-2 text-xs font-semibold text-slate-200 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 rounded-xl transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
              Export Excel (.xlsx)
            </button>
          </div>
        </div>

        {/* SECURITY POSTURE METRICS STRIP */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 mt-6 pt-5 border-t border-slate-800/80 text-xs">
          <div className="p-3 bg-slate-800/60 rounded-xl border border-slate-700/60">
            <div className="text-slate-400 text-[11px] font-medium uppercase tracking-wider">
              PoLP Compliance Score
            </div>
            <div className="text-xl font-bold text-white mt-1 flex items-baseline space-x-1.5">
              <span className={postureMetrics.polpComplianceScore >= 90 ? 'text-emerald-400' : 'text-amber-400'}>
                {postureMetrics.polpComplianceScore}%
              </span>
              <span className="text-[10px] text-slate-400 font-normal">
                ({postureMetrics.totalFindings === 0 ? 'Optimal' : `${postureMetrics.totalFindings} violations`})
              </span>
            </div>
            <div className="w-full bg-slate-700/50 rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  postureMetrics.polpComplianceScore >= 90 ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                style={{ width: `${postureMetrics.polpComplianceScore}%` }}
              />
            </div>
          </div>

          <div className="p-3 bg-slate-800/60 rounded-xl border border-slate-700/60">
            <div className="text-slate-400 text-[11px] font-medium uppercase tracking-wider">
              Critical Risk Flags
            </div>
            <div className="text-xl font-bold text-rose-400 mt-1 flex items-baseline space-x-1">
              <span>{postureMetrics.criticalViolations}</span>
              <span className="text-[10px] text-slate-400 font-normal">
                {postureMetrics.criticalViolations > 0 ? 'Payout / Master Exfiltration' : 'Zero Critical'}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">Requires immediate remediation</div>
          </div>

          <div className="p-3 bg-slate-800/60 rounded-xl border border-slate-700/60">
            <div className="text-slate-400 text-[11px] font-medium uppercase tracking-wider">
              High / Medium Warnings
            </div>
            <div className="text-xl font-bold text-amber-300 mt-1 flex items-baseline space-x-1">
              <span>{postureMetrics.highViolations + postureMetrics.mediumViolations}</span>
              <span className="text-[10px] text-slate-400 font-normal">
                ({postureMetrics.highViolations} High · {postureMetrics.mediumViolations} Med)
              </span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">Salary &amp; Tax record scopes</div>
          </div>

          <div className="p-3 bg-slate-800/60 rounded-xl border border-slate-700/60">
            <div className="text-slate-400 text-[11px] font-medium uppercase tracking-wider">
              Affected Personnel
            </div>
            <div className="text-xl font-bold text-indigo-300 mt-1">
              {postureMetrics.affectedUsersCount} of {personnelList.length} Staff
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              {postureMetrics.affectedUsersCount === 0 ? 'All Scopes Segregated' : 'Scope trim recommended'}
            </div>
          </div>

          <div className="p-3 bg-slate-800/60 rounded-xl border border-slate-700/60 col-span-2 sm:col-span-4 lg:col-span-1">
            <div className="text-slate-400 text-[11px] font-medium uppercase tracking-wider">
              Audit Status
            </div>
            <div className="text-base font-bold text-emerald-400 mt-1 flex items-center space-x-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400 mr-1" />
              <span>Real-Time Monitored</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">Cycle: {currentMonth}</div>
          </div>
        </div>
      </div>

      {/* 2. HEATMAP LEGEND & FILTER TOOLBAR */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
        {/* Legend */}
        <div className="flex items-center space-x-3 flex-wrap gap-y-2">
          <span className="font-bold text-slate-700 flex items-center">
            <Info className="w-3.5 h-3.5 mr-1 text-slate-400" />
            Access Levels:
          </span>

          <span className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-md bg-purple-50 text-purple-900 border border-purple-200 font-semibold">
            <span className="w-2 h-2 rounded-full bg-purple-600"></span>
            <span>Full Write / Export</span>
          </span>

          <span className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-md bg-sky-50 text-sky-900 border border-sky-200 font-semibold">
            <span className="w-2 h-2 rounded-full bg-sky-600"></span>
            <span>Read-Only</span>
          </span>

          <span className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-semibold">
            <span className="w-2 h-2 rounded-full bg-slate-400"></span>
            <span>Masked / Aggregate</span>
          </span>

          <span className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-md bg-slate-50 text-slate-400 border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-slate-300"></span>
            <span>No Access</span>
          </span>

          {/* Over-provisioning Alert Pill */}
          <span className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-300 font-black animate-pulse">
            <AlertTriangle className="w-3 h-3 text-rose-600" />
            <span>Over-Provisioned (PoLP Violation)</span>
          </span>
        </div>

        {/* Filters */}
        <div className="flex items-center space-x-2.5 flex-wrap justify-end">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search personnel, role..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="text-xs pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 w-44"
            />
          </div>

          <button
            onClick={() => setFilterOverProvisionedOnly(!filterOverProvisionedOnly)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
              filterOverProvisionedOnly
                ? 'bg-rose-50 text-rose-700 border-rose-300 shadow-2xs'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Only Over-Provisioned ({allFindings.length})</span>
          </button>
        </div>
      </div>

      {/* 3. VISUAL PERMISSIONS HEATMAP TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <span>Role &amp; Personnel Permissions Heatmap Grid</span>
              <span className="text-[10px] font-mono bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200">
                {heatmapData.length} Personnel Rows × {SENSITIVE_CATEGORIES.length} Sensitive Data Columns
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any cell to inspect permission justification, view contributing scopes, or execute one-click remediation.
            </p>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            Active Scrutiny: <span className="font-bold text-slate-800">{currentMonth}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            {/* Header: Sensitive Data Categories */}
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3.5 w-60 sticky left-0 bg-slate-100 z-10 border-r border-slate-200 shadow-xs">
                  HR Personnel &amp; Role Preset
                </th>
                {SENSITIVE_CATEGORIES.map((cat) => (
                  <th key={cat.id} className="py-2.5 px-3 min-w-[135px] text-center border-r border-slate-200">
                    <div className="flex flex-col items-center justify-center">
                      <div className="flex items-center space-x-1">
                        <span className="font-bold text-slate-900 text-center leading-tight">
                          {cat.name}
                        </span>
                      </div>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.2 rounded mt-1 ${
                          cat.sensitivity === 'CRITICAL'
                            ? 'bg-rose-100 text-rose-800'
                            : cat.sensitivity === 'HIGH'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {cat.sensitivity}
                      </span>
                    </div>
                  </th>
                ))}
                <th className="py-3 px-3 text-center w-28">Risk Status</th>
              </tr>
            </thead>

            {/* Body: Personnel Rows */}
            <tbody className="divide-y divide-slate-100">
              {heatmapData.length === 0 ? (
                <tr>
                  <td colSpan={SENSITIVE_CATEGORIES.length + 2} className="py-12 text-center text-slate-400 italic">
                    No personnel match the selected search or over-provisioning filter.
                  </td>
                </tr>
              ) : (
                heatmapData.map(({ user, assessments, totalOverProvisionedCount, maxSeverity }) => (
                  <tr key={user.id} className="hover:bg-slate-50/80 transition group">
                    {/* User Info Sticky Column */}
                    <td className="py-3 px-3.5 sticky left-0 bg-white group-hover:bg-slate-50/90 z-10 border-r border-slate-200 shadow-xs">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                            <span>{user.name}</span>
                            {user.status === 'SUSPENDED' && (
                              <span className="text-[9px] font-bold bg-slate-200 text-slate-600 px-1 py-0.2 rounded">
                                SUSPENDED
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                            {user.employeeCode} · {user.department}
                          </div>
                          <div className="mt-1">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                                user.rolePreset === 'ADMIN'
                                  ? 'bg-purple-50 text-purple-800 border-purple-200'
                                  : user.rolePreset === 'PAYROLL_EXEC'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : user.rolePreset === 'STATUTORY_SPEC'
                                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                                  : user.rolePreset === 'ATTENDANCE_HR'
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {user.rolePreset}
                            </span>
                          </div>
                        </div>

                        {onOpenEditUser && (
                          <button
                            onClick={() => onOpenEditUser(user)}
                            className="text-[10px] text-indigo-600 hover:text-indigo-800 font-semibold p-1"
                            title="Edit User Scopes"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>

                    {/* Cells for each Sensitive Category */}
                    {assessments.map((cell) => {
                      // Styling based on access level & over-provisioning
                      let cellBg = 'bg-slate-50/50 hover:bg-slate-100/70 text-slate-400';
                      let label = 'No Access';
                      let icon = <Lock className="w-3 h-3 text-slate-300" />;

                      if (cell.currentAccess === 'FULL_WRITE_EXPORT') {
                        cellBg = 'bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200/60';
                        label = 'Write & Export';
                        icon = <Unlock className="w-3 h-3 text-purple-600" />;
                      } else if (cell.currentAccess === 'READ_ONLY') {
                        cellBg = 'bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200/60';
                        label = 'Read Only';
                        icon = <Eye className="w-3 h-3 text-sky-600" />;
                      } else if (cell.currentAccess === 'MASKED_AGGREGATE') {
                        cellBg = 'bg-slate-100 hover:bg-slate-200/80 text-slate-700 border border-slate-200/80';
                        label = 'Masked / Agg';
                        icon = <EyeOff className="w-3 h-3 text-slate-500" />;
                      }

                      // If Over-Provisioned, OVERRIDE with Alert styling!
                      if (cell.isOverProvisioned) {
                        cellBg =
                          cell.severity === 'CRITICAL'
                            ? 'bg-rose-100 hover:bg-rose-200 text-rose-950 border-2 border-rose-400 shadow-xs'
                            : 'bg-amber-100 hover:bg-amber-200 text-amber-950 border-2 border-amber-400 shadow-xs';
                        icon = <AlertTriangle className={`w-3.5 h-3.5 ${cell.severity === 'CRITICAL' ? 'text-rose-600 animate-bounce' : 'text-amber-600'}`} />;
                      }

                      return (
                        <td
                          key={cell.category.id}
                          onClick={() =>
                            setInspectedFinding({
                              user,
                              category: cell.category,
                              currentAccess: cell.currentAccess,
                              recommendedAccess: cell.recommendedPoLP,
                              isOverProvisioned: cell.isOverProvisioned,
                              reasons: cell.reasons,
                              violatingKeys: cell.violatingKeys,
                            })
                          }
                          className={`p-2 border-r border-slate-200 text-center cursor-pointer transition select-none`}
                        >
                          <div
                            className={`p-2 rounded-xl flex flex-col items-center justify-center space-y-1 ${cellBg}`}
                          >
                            <div className="flex items-center space-x-1">
                              {icon}
                              <span className="font-bold text-[11px] leading-tight">{label}</span>
                            </div>

                            {/* Over-provisioning Warning Tag */}
                            {cell.isOverProvisioned ? (
                              <span
                                className={`text-[9px] font-black px-1.5 py-0.2 rounded-full ${
                                  cell.severity === 'CRITICAL'
                                    ? 'bg-rose-600 text-white shadow-2xs'
                                    : 'bg-amber-600 text-white'
                                }`}
                              >
                                OVER-PROVISIONED
                              </span>
                            ) : (
                              <span className="text-[9px] text-slate-400 font-mono">
                                PoLP OK
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}

                    {/* Overall Risk Column */}
                    <td className="py-3 px-3 text-center">
                      {totalOverProvisionedCount > 0 ? (
                        <div
                          onClick={() => {
                            const firstViolating = assessments.find((c) => c.isOverProvisioned);
                            if (firstViolating) {
                              setInspectedFinding({
                                user,
                                category: firstViolating.category,
                                currentAccess: firstViolating.currentAccess,
                                recommendedAccess: firstViolating.recommendedPoLP,
                                isOverProvisioned: true,
                                reasons: firstViolating.reasons,
                                violatingKeys: firstViolating.violatingKeys,
                              });
                            }
                          }}
                          className={`inline-flex flex-col items-center justify-center px-2 py-1 rounded-xl cursor-pointer ${
                            maxSeverity === 'CRITICAL'
                              ? 'bg-rose-50 text-rose-700 border border-rose-300'
                              : 'bg-amber-50 text-amber-700 border border-amber-300'
                          }`}
                        >
                          <span className="font-black text-xs">
                            {totalOverProvisionedCount} {totalOverProvisionedCount === 1 ? 'Risk' : 'Risks'}
                          </span>
                          <span className="text-[9px] font-semibold uppercase">{maxSeverity}</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span className="font-bold text-[10px]">PoLP Clean</span>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. MODAL / RISK INSPECTION DRAWER */}
      {inspectedFinding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-6">
            {/* Header */}
            <div
              className={`p-5 border-b flex items-start justify-between ${
                inspectedFinding.isOverProvisioned
                  ? 'bg-rose-50/80 border-rose-100'
                  : 'bg-slate-50 border-slate-100'
              }`}
            >
              <div className="flex items-start space-x-3">
                <div
                  className={`p-2.5 rounded-xl ${
                    inspectedFinding.isOverProvisioned
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-500/20'
                      : 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                  }`}
                >
                  {inspectedFinding.isOverProvisioned ? (
                    <ShieldAlert className="w-5 h-5" />
                  ) : (
                    <ShieldCheck className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      Permission Inspector: {inspectedFinding.category.name}
                    </h3>
                    {inspectedFinding.isOverProvisioned && (
                      <span className="text-[10px] font-black bg-rose-600 text-white px-2 py-0.5 rounded-full">
                        OVER-PROVISIONING DETECTED
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    User: <strong>{inspectedFinding.user.name}</strong> ({inspectedFinding.user.rolePreset}) · {inspectedFinding.user.designation}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInspectedFinding(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-xs">
              {/* Category Sensitivity Banner */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                    Data Category Sensitivity
                  </span>
                  <span className="font-bold text-slate-900 text-xs">
                    {inspectedFinding.category.name} ({inspectedFinding.category.categoryGroup})
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 text-xs font-bold rounded-md ${
                    inspectedFinding.category.sensitivity === 'CRITICAL'
                      ? 'bg-rose-100 text-rose-800 border border-rose-300'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                  }`}
                >
                  {inspectedFinding.category.sensitivity}
                </span>
              </div>

              {/* Access Level Comparison */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl border border-slate-200 bg-white">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                    Current Effective Access
                  </span>
                  <span className="text-sm font-black text-slate-900 mt-1 block">
                    {inspectedFinding.currentAccess}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-0.5 block">
                    Granted through configured user scopes
                  </span>
                </div>

                <div
                  className={`p-3 rounded-xl border ${
                    inspectedFinding.isOverProvisioned
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                >
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                    PoLP Recommended Baseline
                  </span>
                  <span className="text-sm font-black text-emerald-800 mt-1 block">
                    {inspectedFinding.recommendedAccess}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-0.5 block">
                    Standard for {inspectedFinding.user.rolePreset}
                  </span>
                </div>
              </div>

              {/* Over-provisioning Justifications & Violating Scopes */}
              {inspectedFinding.isOverProvisioned && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl space-y-2">
                  <div className="flex items-center space-x-1.5 text-rose-900 font-bold">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>Principle of Least Privilege (PoLP) Violation Analysis</span>
                  </div>

                  <ul className="list-disc list-inside space-y-1 text-rose-900 text-[11px] leading-relaxed">
                    {inspectedFinding.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>

                  {inspectedFinding.violatingKeys.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-rose-200/80">
                      <span className="font-bold text-[11px] text-rose-950 block mb-1">
                        Offending Scope Keys to Revoke:
                      </span>
                      <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                        {inspectedFinding.violatingKeys.map((k) => (
                          <span
                            key={k}
                            className="bg-white border border-rose-300 text-rose-800 font-mono text-[10px] font-bold px-2 py-0.5 rounded"
                          >
                            {k}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Category Sensitive Fields Protected */}
              <div className="space-y-1.5">
                <span className="font-semibold text-slate-700 block">
                  Underlying Confidential Data Fields:
                </span>
                <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                  {inspectedFinding.category.dataFields.map((f) => (
                    <span
                      key={f}
                      className="bg-slate-100 text-slate-700 font-mono text-[10px] px-2 py-0.5 rounded border border-slate-200"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>

              {/* Compliance Impact Description */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-600 space-y-1">
                <span className="font-bold text-slate-800 block">Compliance &amp; Security Impact:</span>
                <p className="text-[11px] leading-snug">{inspectedFinding.category.complianceRisk}</p>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setInspectedFinding(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800 font-semibold"
              >
                Close Inspector
              </button>

              <div className="flex items-center space-x-2">
                {onOpenEditUser && (
                  <button
                    type="button"
                    onClick={() => {
                      const u = inspectedFinding.user;
                      setInspectedFinding(null);
                      onOpenEditUser(u);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition"
                  >
                    Open Full Scope Editor
                  </button>
                )}

                {inspectedFinding.isOverProvisioned && (
                  <button
                    type="button"
                    onClick={() =>
                      handleRemediateSingleFinding(
                        inspectedFinding.user.id,
                        inspectedFinding.violatingKeys,
                        inspectedFinding.category.name
                      )
                    }
                    className="inline-flex items-center px-4 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 mr-1.5" />
                    Remediate This Scope
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md bg-slate-900 text-white p-3.5 rounded-xl shadow-2xl border border-slate-800 animate-in slide-in-from-bottom-3 duration-200 flex items-center space-x-2.5 text-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="flex-1 font-medium">{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
