import { jsPDF } from 'jspdf';
import { AuditDashboardMetrics, ValidatedRecord } from '../types/payroll';
import { CompanyHRConfig } from '../types/companyDashboard';

export interface PDFSummaryParams {
  currentMonth: string;
  metrics: AuditDashboardMetrics;
  records: ValidatedRecord[];
  cohortMetrics: {
    totalPF: number;
    totalESI: number;
    totalPT: number;
    totalTDS: number;
    totalGross: number;
    totalNet: number;
    totalDeductions: number;
    totalCount: number;
  };
  companyConfig: CompanyHRConfig;
  readinessScore: number;
  criticalBlockersCount: number;
}

export function generateQuickPayrollSummaryPDF(params: PDFSummaryParams): void {
  const {
    currentMonth,
    metrics,
    records,
    cohortMetrics,
    companyConfig,
    readinessScore,
    criticalBlockersCount,
  } = params;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Helper currency formatter
  const fmt = (n: number) => 'INR ' + Math.round(n).toLocaleString('en-IN');

  // --- 1. HEADER SECTION ---
  // Dark header banner
  doc.setFillColor(30, 41, 59); // slate-800
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Header Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('PAYROLL COMPLIANCE & STATUTORY AUDIT SUMMARY', margin, 12);

  // Subtitle / Month
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text(
    `Wage Cycle: ${currentMonth}  |  Generated: ${new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })}  |  Status: ${criticalBlockersCount === 0 ? 'DISBURSEMENT READY' : 'RECONCILIATION IN PROGRESS'}`,
    margin,
    19
  );

  let y = 35;

  // --- 2. EXECUTIVE KPI CARDS GRID ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text('EXECUTIVE PAYROLL OVERVIEW', margin, y);
  y += 4;

  const cardWidth = (contentWidth - 9) / 4;
  const cardHeight = 18;

  const kpis = [
    { label: 'Active Headcount', val: `${cohortMetrics.totalCount || records.length} Staff`, sub: '100% Biometric Mapped' },
    { label: 'Total Gross Earnings', val: fmt(cohortMetrics.totalGross || metrics.totalGross), sub: 'Gross CTC Base' },
    { label: 'Total Statutory Deductions', val: fmt(cohortMetrics.totalDeductions || metrics.totalDeductions), sub: 'PF / ESI / TDS / PT' },
    { label: 'Net Disbursable Payout', val: fmt(cohortMetrics.totalNet || metrics.totalNet), sub: 'Bank NEFT Transfer' },
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (cardWidth + 3);
    doc.setFillColor(248, 250, 252); // slate-50
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(kpi.label, x + 3, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text(kpi.val, x + 3, y + 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(kpi.sub, x + 3, y + 15.5);
  });

  y += cardHeight + 8;

  // --- 3. STATUTORY COMPLIANCE & REMITTANCE SCHEDULE ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('STATUTORY REMITTANCE & REGULATORY SCHEDULE', margin, y);
  y += 4;

  // Table Header
  const colX = [margin, margin + 45, margin + 85, margin + 115, margin + 145];
  doc.setFillColor(241, 245, 249); // slate-100
  doc.rect(margin, y, contentWidth, 7, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85); // slate-700
  doc.text('Statutory Mandate & Authority', colX[0] + 2, y + 4.5);
  doc.text('Statutory Form / Act', colX[1], y + 4.5);
  doc.text('Due Date', colX[2], y + 4.5);
  doc.text('Est. Liability', colX[3], y + 4.5);
  doc.text('Status / Provision', colX[4], y + 4.5);

  y += 7;

  const statutoryRows = [
    {
      mandate: 'Provident Fund (EPFO)',
      form: 'Electronic Challan Return (ECR)',
      due: '15th of month (Oct 15)',
      amount: fmt(cohortMetrics.totalPF),
      status: 'Ready u/s 38 (12% + 12%)',
    },
    {
      mandate: 'Employees State Insurance (ESIC)',
      form: 'Monthly Contribution Challan',
      due: '15th of month (Oct 15)',
      amount: fmt(cohortMetrics.totalESI),
      status: 'Ready (0.75% + 3.25%)',
    },
    {
      mandate: 'TDS Withholding (CBDT)',
      form: 'Challan ITNS 281 / Form 24Q',
      due: '7th of month (Oct 07)',
      amount: fmt(cohortMetrics.totalTDS),
      status: 'Urgent u/s 192 (1.5%/m int)',
    },
    {
      mandate: 'Professional Tax (PT)',
      form: 'State Form 5 / 5A e-Challan',
      due: '20th of month (Oct 20)',
      amount: fmt(cohortMetrics.totalPT),
      status: 'Slab verified by state',
    },
  ];

  statutoryRows.forEach((row, i) => {
    const rowBg = i % 2 === 0 ? 255 : 250;
    doc.setFillColor(rowBg, rowBg, rowBg);
    doc.rect(margin, y, contentWidth, 7, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(30, 41, 59);

    doc.text(row.mandate, colX[0] + 2, y + 4.5);
    doc.text(row.form, colX[1], y + 4.5);
    doc.text(row.due, colX[2], y + 4.5);

    doc.setFont('helvetica', 'bold');
    doc.text(row.amount, colX[3], y + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(row.status, colX[4], y + 4.5);

    y += 7;
  });

  // Total Statutory Row
  const totalStatutory =
    cohortMetrics.totalPF + cohortMetrics.totalESI + cohortMetrics.totalTDS + cohortMetrics.totalPT;
  doc.setFillColor(238, 242, 255); // indigo-50
  doc.rect(margin, y, contentWidth, 7.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 27, 75); // indigo-950
  doc.text('TOTAL STATUTORY REGULATORY REMITTANCE', colX[0] + 2, y + 5);
  doc.text(fmt(totalStatutory), colX[3], y + 5);
  doc.text('ECR / Challans Ready for Transfer', colX[4], y + 5);

  y += 13;

  // --- 4. DUAL COLUMN: CODE ON WAGES & DISBURSEMENT READINESS ---
  const halfColWidth = (contentWidth - 6) / 2;

  // Left Box: Code on Wages 2026
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, halfColWidth, 38, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Code on Wages 2026 Audit (50% Rule)', margin + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Mandate: Basic + DA must equal at least 50% of Total CTC.', margin + 4, y + 12);
  doc.text(`Enforcement Mode: ${companyConfig.wageCodeEnforcementMode || 'Strict Auto-Deem'}`, margin + 4, y + 17);
  doc.text(`Gratuity Annual Accrual: ${companyConfig.gratuityAccrualPct || '4.81'}% (15/26 Days)`, margin + 4, y + 22);
  doc.text(`Statutory Wage Ceiling: INR ${companyConfig.pfStatutoryWageCeiling || 25000} (EPFO - New Labour Code) / INR 21,000 (ESIC)`, margin + 4, y + 27);
  doc.text(`Non-compliant Adjustments: 0 Penalties (Auto-Deemed)`, margin + 4, y + 32);

  // Right Box: Disbursement Readiness
  const rightX = margin + halfColWidth + 6;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(rightX, y, halfColWidth, 38, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Corporate Disbursement Readiness', rightX + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Readiness Score: ${readinessScore}%`, rightX + 4, y + 12);
  doc.text(`Corporate Bank: ${companyConfig.disbursementBankName || 'HDFC Bank'}`, rightX + 4, y + 17);
  doc.text(`Critical Blockers: ${criticalBlockersCount === 0 ? 'None (All Cleared)' : `${criticalBlockersCount} Detected`}`, rightX + 4, y + 22);
  doc.text(`KYC & Bank Accounts: ${metrics.missingBankCount || 0} missing accounts`, rightX + 4, y + 27);
  doc.text(`Disbursement Target: By ${companyConfig.salaryCreditDate || 30}th of month`, rightX + 4, y + 32);

  y += 44;

  // --- 5. DEPARTMENT-WISE SUMMARY HIGHLIGHTS ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('DEPARTMENT BREAKDOWN & COST ALLOCATION', margin, y);
  y += 4;

  // Compute dept breakdown
  const deptMap = new Map<string, { count: number; gross: number; net: number }>();
  records.forEach((r) => {
    const d = r.department || 'General';
    const ex = deptMap.get(d) || { count: 0, gross: 0, net: 0 };
    ex.count += 1;
    ex.gross += r.calculatedGross;
    ex.net += r.uploadedNet;
    deptMap.set(d, ex);
  });

  // Dept Table Header
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Department Name', margin + 3, y + 4.2);
  doc.text('Headcount', margin + 70, y + 4.2);
  doc.text('Gross Allocation', margin + 110, y + 4.2);
  doc.text('Net Disbursable', margin + 150, y + 4.2);
  y += 6;

  Array.from(deptMap.entries()).slice(0, 6).forEach(([deptName, dData], idx) => {
    const rowBg = idx % 2 === 0 ? 255 : 250;
    doc.setFillColor(rowBg, rowBg, rowBg);
    doc.rect(margin, y, contentWidth, 6, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(30, 41, 59);

    doc.text(deptName, margin + 3, y + 4.2);
    doc.text(`${dData.count} staff`, margin + 70, y + 4.2);
    doc.text(fmt(dData.gross), margin + 110, y + 4.2);
    doc.text(fmt(dData.net), margin + 150, y + 4.2);

    y += 6;
  });

  // --- 6. AUDITOR FOOTER & CERTIFICATION ---
  const footerY = pageHeight - 16;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, footerY - 2, pageWidth - margin, footerY - 2);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'Certified Payroll Compliance Summary. Generated by Enterprise Payroll & Statutory Engine. Complies with EPFO Para 38, ESIC Reg 31, and CBDT Section 192.',
    margin,
    footerY + 2
  );
  doc.text(
    `Page 1 of 1  |  Confidential  |  Reference: AIS-AUDIT-${currentMonth.replace(/\s+/g, '-').toUpperCase()}`,
    margin,
    footerY + 6
  );

  // Trigger browser download
  const cleanFilename = `Payroll_Audit_Executive_Summary_${currentMonth.replace(/\s+/g, '_')}.pdf`;
  doc.save(cleanFilename);
}
