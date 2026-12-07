import { jsPDF } from 'jspdf';
import { HRPersonnelUser, RolePresetId } from '../types/accessControl';
import { SENSITIVE_CATEGORIES, SensitiveDataCategory, AccessLevel } from '../components/PermissionsHeatmapView';
import { downloadCSV } from './exportUtils';

// Helper to evaluate access level
export function evaluateUserAccess(
  user: HRPersonnelUser,
  catId: string
): AccessLevel {
  if (user.status === 'SUSPENDED') return 'NO_ACCESS';
  if (user.rolePreset === 'ADMIN' || user.canAccessAdminModule) {
    return 'FULL_WRITE_EXPORT';
  }

  switch (catId) {
    case 'SALARY_COMPENSATION':
      if (user.scopes.payroll.canEditComponents || user.scopes.payroll.canProcessPayrollRun) {
        return 'FULL_WRITE_EXPORT';
      }
      if (user.scopes.payroll.canViewSalaryRegister) return 'READ_ONLY';
      if (user.scopes.payslip.canDownloadCostCenterReports) return 'MASKED_AGGREGATE';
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
      if (user.scopes.statutory.canGenerateTDS24Q) return 'FULL_WRITE_EXPORT';
      if (user.scopes.statutory.canViewStatutoryModules) return 'READ_ONLY';
      if (user.scopes.payroll.canViewSalaryRegister) return 'MASKED_AGGREGATE';
      return 'NO_ACCESS';

    case 'BANKING_CREDENTIALS':
      if (user.scopes.payslip.canDownloadBankFile) return 'FULL_WRITE_EXPORT';
      if (user.scopes.payroll.canViewSalaryRegister) return 'READ_ONLY';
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
      if (user.scopes.payroll.canEditComponents) return 'FULL_WRITE_EXPORT';
      if (user.scopes.payroll.canViewSalaryRegister) return 'READ_ONLY';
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
}

// Recommended PoLP baseline
export function getRecommendedPoLP(
  user: HRPersonnelUser,
  cat: SensitiveDataCategory
): AccessLevel {
  if (user.status === 'SUSPENDED') return 'NO_ACCESS';
  if (user.rolePreset === 'ADMIN') return 'FULL_WRITE_EXPORT';

  const isApprovedRole = cat.allowedRolesPoLP.includes(user.rolePreset);
  if (!isApprovedRole) {
    if (user.designation?.toLowerCase().includes('auditor') || user.department?.toLowerCase().includes('audit')) {
      return cat.id === 'BANKING_CREDENTIALS' ? 'NO_ACCESS' : 'READ_ONLY';
    }
    return 'NO_ACCESS';
  }

  if (user.rolePreset === 'PAYROLL_EXEC') {
    if (cat.id === 'BANKING_CREDENTIALS' || cat.id === 'SALARY_COMPENSATION') {
      return 'FULL_WRITE_EXPORT';
    }
    if (cat.id === 'MASTER_EXPORT_PACKAGES') return 'NO_ACCESS';
    return 'READ_ONLY';
  }

  if (user.rolePreset === 'STATUTORY_SPEC') {
    if (cat.id === 'STATUTORY_REMITTANCES' || cat.id === 'GOVT_TAX_IDENTIFIERS') {
      return 'FULL_WRITE_EXPORT';
    }
    if (cat.id === 'SALARY_COMPENSATION') return 'READ_ONLY';
    if (cat.id === 'BANKING_CREDENTIALS') return 'NO_ACCESS';
    return 'NO_ACCESS';
  }

  if (user.rolePreset === 'ATTENDANCE_HR') {
    if (cat.id === 'ATTENDANCE_BIOMETRICS') return 'FULL_WRITE_EXPORT';
    if (cat.id === 'PERSONAL_PII') return 'READ_ONLY';
    return 'NO_ACCESS';
  }

  return 'NO_ACCESS';
}

// Check Over-provisioning
export function checkUserOverProvisioning(
  user: HRPersonnelUser,
  cat: SensitiveDataCategory
): { isOverProvisioned: boolean; severity: 'CRITICAL' | 'HIGH' | 'MEDIUM'; reason: string } {
  if (user.status === 'SUSPENDED' || user.rolePreset === 'ADMIN') {
    return { isOverProvisioned: false, severity: 'MEDIUM', reason: '' };
  }

  const current = evaluateUserAccess(user, cat.id);
  const polp = getRecommendedPoLP(user, cat);

  const scores: Record<AccessLevel, number> = {
    NO_ACCESS: 0,
    MASKED_AGGREGATE: 1,
    READ_ONLY: 2,
    FULL_WRITE_EXPORT: 3,
  };

  if (scores[current] <= scores[polp]) {
    return { isOverProvisioned: false, severity: 'MEDIUM', reason: '' };
  }

  let severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' = 'MEDIUM';
  let reason = `Access (${current}) exceeds PoLP baseline (${polp}).`;

  if (cat.id === 'BANKING_CREDENTIALS') {
    severity = 'CRITICAL';
    reason = `Banking disbursement/payout file access granted outside authorized Payroll Lead mandate.`;
  } else if (cat.id === 'MASTER_EXPORT_PACKAGES') {
    severity = 'CRITICAL';
    reason = `Master zip export access granted to non-admin staff.`;
  } else if (cat.id === 'SALARY_COMPENSATION' && user.rolePreset === 'ATTENDANCE_HR') {
    severity = 'HIGH';
    reason = `Attendance specialist granted access to salary registers and payslip files.`;
  } else if (cat.id === 'GOVT_TAX_IDENTIFIERS' && user.rolePreset !== 'STATUTORY_SPEC') {
    severity = 'HIGH';
    reason = `Tax 24Q filing generation rights granted outside statutory team.`;
  }

  return { isOverProvisioned: true, severity, reason };
}

/**
 * Generates and triggers download of Permissions Heatmap as a CSV file
 */
export function exportHeatmapToCSV(
  personnelList: HRPersonnelUser[],
  currentMonth: string
): void {
  const rows = personnelList.map((user) => {
    let overProvisionedCount = 0;
    const rowObj: Record<string, any> = {
      'Employee Code': user.employeeCode,
      'Name': user.name,
      'Department': user.department,
      'Designation': user.designation,
      'Role Preset': user.rolePreset,
      'Status': user.status,
    };

    SENSITIVE_CATEGORIES.forEach((cat) => {
      const current = evaluateUserAccess(user, cat.id);
      const check = checkUserOverProvisioning(user, cat);

      if (check.isOverProvisioned) {
        overProvisionedCount++;
        rowObj[cat.name] = `[OVER-PROVISIONED - ${check.severity}] ${current} (PoLP: ${getRecommendedPoLP(user, cat)})`;
      } else {
        rowObj[cat.name] = current;
      }
    });

    rowObj['PoLP Compliance Status'] = overProvisionedCount > 0 ? `FLAGGED (${overProvisionedCount} risks)` : 'COMPLIANT';
    rowObj['Audit Cycle'] = currentMonth;
    return rowObj;
  });

  const filename = `HR_Permissions_Heatmap_Audit_${currentMonth.replace(/\s+/g, '_')}.csv`;
  downloadCSV(filename, rows);
}

/**
 * Generates a formal, printable Landscape PDF Audit Documentation of the Permissions Matrix
 */
export function exportHeatmapToPDF(
  personnelList: HRPersonnelUser[],
  currentMonth: string,
  companyName: string = 'Enterprise HR Operations'
): void {
  // Use landscape A4 for maximum table width
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297 mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210 mm
  const margin = 12;

  // 1. Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 26, 'F');

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('HR SENSITIVE DATA ACCESS PERMISSIONS HEATMAP & PoLP AUDIT', margin, 10);

  // Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text(
    `${companyName} · Audit Cycle: ${currentMonth} · Principle of Least Privilege (PoLP) & ISO 27001 / DPDP Security Verification`,
    margin,
    16
  );

  // Timestamp & Doc ID on right
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184); // slate-400
  const dateStr = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  doc.text(`Generated: ${dateStr}`, pageWidth - margin - 45, 10);
  doc.text(`Doc Ref: SEC-HEATMAP-${Date.now().toString().slice(-6)}`, pageWidth - margin - 45, 16);

  // 2. Executive Posture Summary Strip
  let totalViolations = 0;
  let criticalCount = 0;
  let affectedStaff = new Set<string>();

  personnelList.forEach((u) => {
    SENSITIVE_CATEGORIES.forEach((cat) => {
      const chk = checkUserOverProvisioning(u, cat);
      if (chk.isOverProvisioned) {
        totalViolations++;
        affectedStaff.add(u.id);
        if (chk.severity === 'CRITICAL') criticalCount++;
      }
    });
  });

  const totalPoints = personnelList.length * SENSITIVE_CATEGORIES.length;
  const score = Math.round(((totalPoints - totalViolations) / (totalPoints || 1)) * 100);

  let y = 31;
  doc.setFillColor(241, 245, 249); // slate-100
  doc.roundedRect(margin, y, pageWidth - margin * 2, 12, 1.5, 1.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59); // slate-800
  doc.text('AUDIT METRICS:', margin + 4, y + 7.5);

  doc.setFont('helvetica', 'normal');
  doc.text(
    `Total Personnel: ${personnelList.length} Staff    |    PoLP Compliance Score: ${score}%    |    Over-Provisioning Risks: ${totalViolations} (${criticalCount} Critical)    |    Affected Personnel: ${affectedStaff.size} Staff`,
    margin + 33,
    y + 7.5
  );

  // Legend on right side
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(225, 29, 72); // rose-600
  doc.text('ALERT: [ ! ] = Over-Provisioned', pageWidth - margin - 60, y + 7.5);

  // 3. Matrix Table
  y = 47;
  const colWidths = {
    emp: 52, // Code, Name, Role
    cat: 25, // 8 categories * 25 = 200 mm
    status: 21, // 52 + 200 + 21 = 273 mm (fits in 297 - 24 = 273mm)
  };

  // Table Header
  doc.setFillColor(30, 41, 59); // slate-800
  doc.rect(margin, y, pageWidth - margin * 2, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);

  doc.text('HR Personnel & Role', margin + 2, y + 5.5);

  const shortNames = [
    '1. Salary',
    '2. PII Data',
    '3. Tax & PAN',
    '4. Banking',
    '5. Statutory',
    '6. Attendance',
    '7. PMS Rating',
    '8. Master Pkg',
  ];

  shortNames.forEach((name, i) => {
    const x = margin + colWidths.emp + i * colWidths.cat;
    doc.text(name, x + 2, y + 5.5);
  });

  doc.text('Risk State', margin + colWidths.emp + 8 * colWidths.cat + 2, y + 5.5);

  y += 8;

  // Table Body Rows
  personnelList.forEach((user, idx) => {
    // Check if we need a new page
    if (y > pageHeight - 25) {
      doc.addPage('landscape');
      y = 15;
      // Repeat header
      doc.setFillColor(30, 41, 59);
      doc.rect(margin, y, pageWidth - margin * 2, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text('HR Personnel & Role', margin + 2, y + 5.5);
      shortNames.forEach((name, i) => {
        const x = margin + colWidths.emp + i * colWidths.cat;
        doc.text(name, x + 2, y + 5.5);
      });
      doc.text('Risk State', margin + colWidths.emp + 8 * colWidths.cat + 2, y + 5.5);
      y += 8;
    }

    const isEven = idx % 2 === 0;
    doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
    doc.rect(margin, y, pageWidth - margin * 2, 7.5, 'F');

    // Personnel name & role
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(15, 23, 42); // slate-900

    const userLabel = `${user.name} (${user.rolePreset})`;
    doc.text(userLabel.length > 28 ? userLabel.slice(0, 27) + '…' : userLabel, margin + 2, y + 3.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(`${user.employeeCode} · ${user.designation?.slice(0, 22) || ''}`, margin + 2, y + 6.4);

    let userOverCount = 0;

    // Categories cells
    SENSITIVE_CATEGORIES.forEach((cat, cIdx) => {
      const x = margin + colWidths.emp + cIdx * colWidths.cat;
      const current = evaluateUserAccess(user, cat.id);
      const chk = checkUserOverProvisioning(user, cat);

      if (chk.isOverProvisioned) {
        userOverCount++;
        // Red highlight box for over-provisioning
        doc.setFillColor(254, 226, 226); // rose-100
        doc.rect(x + 0.5, y + 0.5, colWidths.cat - 1, 6.5, 'F');
        doc.setTextColor(190, 18, 60); // rose-700
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6);
        doc.text(`[!] ${abbreviateAccess(current)}`, x + 2, y + 4.5);
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);

        if (current === 'FULL_WRITE_EXPORT') {
          doc.setTextColor(109, 40, 217); // purple-700
          doc.text('Write/Export', x + 2, y + 4.5);
        } else if (current === 'READ_ONLY') {
          doc.setTextColor(3, 105, 161); // sky-700
          doc.text('Read Only', x + 2, y + 4.5);
        } else if (current === 'MASKED_AGGREGATE') {
          doc.setTextColor(71, 85, 105); // slate-600
          doc.text('Masked', x + 2, y + 4.5);
        } else {
          doc.setTextColor(148, 163, 184); // slate-400
          doc.text('No Access', x + 2, y + 4.5);
        }
      }
    });

    // Row status cell
    const statusX = margin + colWidths.emp + 8 * colWidths.cat;
    if (userOverCount > 0) {
      doc.setFillColor(255, 241, 242);
      doc.rect(statusX + 0.5, y + 0.5, colWidths.status - 1, 6.5, 'F');
      doc.setTextColor(225, 29, 72);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.text(`${userOverCount} Alert${userOverCount > 1 ? 's' : ''}`, statusX + 2, y + 4.5);
    } else {
      doc.setTextColor(16, 185, 129); // emerald-500
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.text('PoLP OK', statusX + 2, y + 4.5);
    }

    // Border line
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 7.5, pageWidth - margin, y + 7.5);

    y += 7.5;
  });

  // 4. Over-Provisioning Audit Notes & Remediation Action Plan
  if (y > pageHeight - 45) {
    doc.addPage('landscape');
    y = 15;
  } else {
    y += 6;
  }

  doc.setFillColor(248, 250, 252); // slate-50
  doc.roundedRect(margin, y, pageWidth - margin * 2, 22, 1.5, 1.5, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 22, 1.5, 1.5, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text('AUDIT FINDINGS & COMPLIANCE CERTIFICATION:', margin + 4, y + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `1. Principle of Least Privilege (PoLP): Identified ${totalViolations} permissions where effective access exceeded operational necessity.`,
    margin + 4,
    y + 9.5
  );
  doc.text(
    `2. Data Exfiltration Safeguards: Corporate Banking NEFT batches and Full Master packages must remain restricted to Super Admin & Payroll Lead.`,
    margin + 4,
    y + 13.5
  );
  doc.text(
    `3. Auditor Sign-Off: This document serves as an immutable compliance artifact for ISO 27001 Annex A.9 (Access Control) and India DPDP Act 2023.`,
    margin + 4,
    y + 17.5
  );

  // Signatures on right
  const signX = pageWidth - margin - 65;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text('Auditor / CISO Verification:', signX, y + 6);
  doc.setDrawColor(148, 163, 184);
  doc.line(signX, y + 16, signX + 55, y + 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.text('Authorized Signature & Corporate Seal', signX, y + 19);

  // Save the generated PDF
  doc.save(`HR_Permissions_Heatmap_Audit_${currentMonth.replace(/\s+/g, '_')}.pdf`);
}

function abbreviateAccess(access: AccessLevel): string {
  switch (access) {
    case 'FULL_WRITE_EXPORT':
      return 'Write';
    case 'READ_ONLY':
      return 'Read';
    case 'MASKED_AGGREGATE':
      return 'Masked';
    default:
      return 'Denied';
  }
}
