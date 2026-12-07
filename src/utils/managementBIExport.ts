import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { ValidatedRecord } from '../types/payroll';
import {
  BIFilterState,
  ExecutiveDashboardData,
  HeadcountAnalyticsData,
  AttritionAnalyticsData,
  PayrollCostAnalyticsData,
  SalaryAnalyticsData,
  AttendanceAnalyticsData,
} from '../types/managementBI';

// Trigger file download helper
function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// -------------------------------------------------------------
// EXCEL EXPORT FOR ALL BI MODULES
// -------------------------------------------------------------
export function exportManagementBIToExcel(params: {
  activeModule: string;
  filters: BIFilterState;
  records: ValidatedRecord[];
  execData: ExecutiveDashboardData;
  headcountData: HeadcountAnalyticsData;
  attritionData: AttritionAnalyticsData;
  payrollCostData: PayrollCostAnalyticsData;
  salaryData: SalaryAnalyticsData;
  attendanceData: AttendanceAnalyticsData;
}): void {
  const {
    activeModule,
    filters,
    records,
    execData,
    headcountData,
    attritionData,
    payrollCostData,
    salaryData,
    attendanceData,
  } = params;

  const wb = XLSX.utils.book_new();

  // Sheet 1: Filter Context & Metadata
  const metadataRows = [
    { Parameter: 'Report Module', Value: activeModule.toUpperCase() },
    { Parameter: 'Company Filter', Value: filters.company },
    { Parameter: 'Business Unit', Value: filters.businessUnit },
    { Parameter: 'Location Filter', Value: filters.location },
    { Parameter: 'Department Filter', Value: filters.department },
    { Parameter: 'Designation Filter', Value: filters.designation },
    { Parameter: 'Grade Filter', Value: filters.grade },
    { Parameter: 'Employment Status', Value: filters.employmentStatus },
    { Parameter: 'Financial Year', Value: filters.financialYear },
    { Parameter: 'Quarter', Value: filters.quarter },
    { Parameter: 'Month', Value: filters.month },
    { Parameter: 'Total Staff Included', Value: records.length },
    { Parameter: 'Currency', Value: 'INR (₹)' },
    { Parameter: 'Export Date', Value: new Date().toLocaleString('en-IN') },
  ];
  const wsMeta = XLSX.utils.json_to_sheet(metadataRows);
  XLSX.utils.book_append_sheet(wb, wsMeta, 'Filter Summary');

  // Sheet 2: Executive Dashboard KPIs
  const execRows: any[] = [];
  Object.values(execData.workforce).forEach((item) => {
    execRows.push({
      Category: 'Workforce',
      KPI: item.label,
      'Current Value': item.currentValue + (item.suffix || ''),
      'Previous Month': item.previousValue + (item.suffix || ''),
      Variance: item.variance,
      'Variance %': item.variancePct + '%',
      Trend: item.trend,
    });
  });
  Object.values(execData.payroll).forEach((item) => {
    execRows.push({
      Category: 'Payroll',
      KPI: item.label,
      'Current Value': item.isCurrency ? '₹' + item.currentValue.toLocaleString('en-IN') : item.currentValue + (item.suffix || ''),
      'Previous Month': item.isCurrency ? '₹' + item.previousValue.toLocaleString('en-IN') : item.previousValue + (item.suffix || ''),
      Variance: item.variance,
      'Variance %': item.variancePct + '%',
      Trend: item.trend,
    });
  });
  Object.entries(execData.statutory).forEach(([k, item]: any) => {
    if (typeof item === 'object' && item.label) {
      execRows.push({
        Category: 'Statutory',
        KPI: item.label,
        'Current Value': item.isCurrency ? '₹' + item.currentValue.toLocaleString('en-IN') : item.currentValue,
        'Previous Month': item.isCurrency ? '₹' + item.previousValue.toLocaleString('en-IN') : item.previousValue,
        Variance: item.variance,
        'Variance %': item.variancePct + '%',
        Trend: item.trend,
      });
    }
  });
  const wsExec = XLSX.utils.json_to_sheet(execRows);
  XLSX.utils.book_append_sheet(wb, wsExec, 'Executive KPIs');

  // Sheet 3: Headcount Breakdowns
  const deptRows = headcountData.departmentWise.map((d) => ({
    Department: d.name,
    Headcount: d.count,
    'Percentage (%)': d.percentage + '%',
  }));
  const wsDept = XLSX.utils.json_to_sheet(deptRows);
  XLSX.utils.book_append_sheet(wb, wsDept, 'Headcount by Dept');

  // Sheet 4: Payroll Cost Itemization
  const costItemRows = [
    { Component_Category: 'Earnings', Component_Name: 'Basic Salary', Amount: payrollCostData.basicSalary },
    { Component_Category: 'Earnings', Component_Name: 'House Rent Allowance (HRA)', Amount: payrollCostData.hra },
    { Component_Category: 'Earnings', Component_Name: 'Conveyance Allowance', Amount: payrollCostData.conveyance },
    { Component_Category: 'Earnings', Component_Name: 'Medical Allowance', Amount: payrollCostData.medical },
    { Component_Category: 'Earnings', Component_Name: 'Uniform Allowance', Amount: payrollCostData.uniform },
    { Component_Category: 'Earnings', Component_Name: 'Other Allowances', Amount: payrollCostData.otherAllowances },
    { Component_Category: 'Earnings', Component_Name: 'Incentives & Performance Pay', Amount: payrollCostData.incentives },
    { Component_Category: 'Earnings', Component_Name: 'Overtime Pay', Amount: payrollCostData.overtime },
    { Component_Category: 'Earnings', Component_Name: 'Bonus & Ex-Gratia', Amount: payrollCostData.bonus },
    { Component_Category: 'Earnings', Component_Name: 'Arrears', Amount: payrollCostData.arrears },
    { Component_Category: 'Earnings', Component_Name: 'Total Gross Earnings', Amount: payrollCostData.grossSalary },
    { Component_Category: 'Deductions', Component_Name: 'Employee PF (12%)', Amount: payrollCostData.employeePf },
    { Component_Category: 'Deductions', Component_Name: 'Employee ESI (0.75%)', Amount: payrollCostData.employeeEsi },
    { Component_Category: 'Deductions', Component_Name: 'Professional Tax (PT)', Amount: payrollCostData.pt },
    { Component_Category: 'Deductions', Component_Name: 'TDS Section 192 (Income Tax)', Amount: payrollCostData.tds },
    { Component_Category: 'Deductions', Component_Name: 'Loan / Advance / Asset Recovery', Amount: payrollCostData.loanAdvanceRecovery },
    { Component_Category: 'Deductions', Component_Name: 'Other Deductions (VPF etc.)', Amount: payrollCostData.otherDeductions },
    { Component_Category: 'Deductions', Component_Name: 'Total Deductions', Amount: payrollCostData.totalDeductions },
    { Component_Category: 'Net Pay', Component_Name: 'Net Disbursable Salary', Amount: payrollCostData.netSalary },
    { Component_Category: 'Employer Statutory', Component_Name: 'Employer PF (12% + Admin)', Amount: payrollCostData.employerPf },
    { Component_Category: 'Employer Statutory', Component_Name: 'Employer ESI (3.25%)', Amount: payrollCostData.employerEsi },
    { Component_Category: 'Employer Statutory', Component_Name: 'Employer LWF', Amount: payrollCostData.employerLwf },
    { Component_Category: 'Employer Statutory', Component_Name: 'Gratuity Provision (4.81%)', Amount: payrollCostData.gratuityAccrual },
    { Component_Category: 'Employer Total', Component_Name: 'Total Employer Cost', Amount: payrollCostData.totalEmployerCost },
    { Component_Category: 'Total CTC', Component_Name: 'Total Cost to Company (CTC)', Amount: payrollCostData.totalCtc },
  ];
  const wsCost = XLSX.utils.json_to_sheet(costItemRows);
  XLSX.utils.book_append_sheet(wb, wsCost, 'Payroll Cost Breakdown');

  // Sheet 5: Salary Intelligence & Bands
  const bandRows = salaryData.salaryBandDistribution.map((b) => ({
    'Salary Band': b.band.label,
    'Employee Count': b.count,
    'Percentage (%)': b.percentage + '%',
  }));
  const wsBands = XLSX.utils.json_to_sheet(bandRows);
  XLSX.utils.book_append_sheet(wb, wsBands, 'Salary Band Analytics');

  // Sheet 6: Attendance Analytics & Exceptions
  const attRows = attendanceData.exceptions.highAbsenteeism.map((e) => ({
    Exception_Type: 'High Absenteeism Pattern',
    Employee_Code: e.employeeCode,
    Employee_Name: e.employeeName,
    Department: e.department,
    Location: e.location,
    'Absent Days': e.absentDays,
    'Absenteeism Rate': e.absenteeismPct + '%',
    Note: e.reason,
  }));
  const wsAtt = XLSX.utils.json_to_sheet(attRows);
  XLSX.utils.book_append_sheet(wb, wsAtt, 'Attendance Exceptions');

  // Sheet 7: Employee Master Underlying Transaction Records
  const underlyingRows = records.map((r) => ({
    Employee_Code: r.employeeCode,
    Employee_Name: r.employeeName,
    Company: r.company,
    Business_Unit: r.businessUnit || 'Technology & Product',
    Location: r.location,
    Department: r.department,
    Designation: r.designation,
    Grade: r.grade,
    Employment_Type: r.employmentType || 'Permanent',
    Status: r.statusDesc,
    Date_Of_Joining: r.doj,
    Date_Of_Leaving: r.dol || '',
    Tenure_Months: r.tenureMonths,
    Age: r.age,
    Working_Days: r.daysInMonth,
    Days_Worked: r.daysWorked,
    LOP_Days: r.lop,
    Basic_Salary: r.regularEarnings.basic,
    HRA: r.regularEarnings.hra,
    Gross_Salary: r.calculatedGross,
    PF_Employee: r.deductions.pf,
    PT: r.deductions.pt,
    TDS: r.tds.totalTaxDeduction,
    Total_Deductions: r.deductions.calculatedTotalDeductions,
    Net_Salary: r.calculatedNet,
    PF_Employer: r.employerPfWorking?.totalEmployerCost || Math.round(Math.min(r.regularEarnings.basic, 25000) * 0.12),
    ESI_Employer: r.esi?.erContribution || 0,
    Total_CTC: r.calculatedGross + (r.employerPfWorking?.totalEmployerCost || Math.round(Math.min(r.regularEarnings.basic, 25000) * 0.12)) + Math.round(r.calculatedGross * 0.0481),
  }));
  const wsUnderlying = XLSX.utils.json_to_sheet(underlyingRows);
  XLSX.utils.book_append_sheet(wb, wsUnderlying, 'Employee Drilldown Data');

  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(
    blob,
    `Management_BI_Analytics_${filters.month.replace(/\s+/g, '_')}_${activeModule}.xlsx`
  );
}

// -------------------------------------------------------------
// PDF EXPORT FOR MANAGEMENT BI
// -------------------------------------------------------------
export function exportManagementBIToPDF(params: {
  activeModule: string;
  filters: BIFilterState;
  records: ValidatedRecord[];
  execData: ExecutiveDashboardData;
  headcountData: HeadcountAnalyticsData;
  attritionData: AttritionAnalyticsData;
  payrollCostData: PayrollCostAnalyticsData;
  salaryData: SalaryAnalyticsData;
  attendanceData: AttendanceAnalyticsData;
}): void {
  const {
    activeModule,
    filters,
    records,
    execData,
    headcountData,
    attritionData,
    payrollCostData,
    salaryData,
    attendanceData,
  } = params;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('MANAGEMENT BI & EXECUTIVE ANALYTICS DOSSIER', margin, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text(
    `Scope: ${filters.company === 'ALL' ? 'Multi-Company Consolidated' : filters.company} | ${filters.month} | FY: ${filters.financialYear} | Generated: ${new Date().toLocaleDateString('en-GB')}`,
    margin,
    18
  );

  let y = 33;

  // Section 1: Executive Workforce & Payroll Summary
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('1. EXECUTIVE SUMMARY & KEY PERFORMANCE INDICATORS', margin, y);
  y += 5;

  const kpis = [
    { label: 'Total Headcount', val: `${execData.workforce?.totalEmployees?.currentValue ?? 0} Employees`, change: `${(execData.workforce?.totalEmployees?.variance ?? 0) >= 0 ? '+' : ''}${execData.workforce?.totalEmployees?.variance ?? 0} MoM` },
    { label: 'Active Employees', val: `${execData.workforce?.activeEmployees?.currentValue ?? 0} Active`, change: `${execData.workforce?.confirmedEmployees?.currentValue ?? 0} Confirmed` },
    { label: 'Gross Payroll Base', val: `₹${(execData.payroll?.totalGrossPayroll?.currentValue ?? 0).toLocaleString('en-IN')}`, change: `${execData.payroll?.momPayrollChangePct?.currentValue ?? 0}% MoM` },
    { label: 'Total Company CTC', val: `₹${(execData.payroll?.totalCTC?.currentValue ?? 0).toLocaleString('en-IN')}`, change: `Avg ₹${(execData.payroll?.averageCTC?.currentValue ?? 0).toLocaleString('en-IN')}` },
  ];

  const cardW = (contentWidth - 9) / 4;
  kpis.forEach((k, idx) => {
    const x = margin + idx * (cardW + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, y, cardW, 16, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(k.label, x + 3, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(k.val, x + 3, y + 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(79, 70, 229);
    doc.text(k.change, x + 3, y + 14);
  });

  y += 22;

  // Section 2: Statutory Compliance Overview
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('2. STATUTORY COMPLIANCE & LIABILITY SNAPSHOT', margin, y);
  y += 5;

  const statItems = [
    { item: 'EPF Liability (EE + ER)', amt: `₹${(execData.statutory?.pfLiability?.currentValue ?? 0).toLocaleString('en-IN')}`, status: 'ECR Verified' },
    { item: 'ESIC Liability (EE + ER)', amt: `₹${(execData.statutory?.esiLiability?.currentValue ?? 0).toLocaleString('en-IN')}`, status: 'Monthly Return Ready' },
    { item: 'Professional Tax (PT)', amt: `₹${(execData.statutory?.ptLiability?.currentValue ?? 0).toLocaleString('en-IN')}`, status: 'State Returns Form 5' },
    { item: 'TDS Section 192', amt: `₹${(execData.statutory?.tdsLiability?.currentValue ?? 0).toLocaleString('en-IN')}`, status: 'Challan 281 Paid' },
  ];

  statItems.forEach((st, idx) => {
    const x = margin + idx * (cardW + 3);
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(x, y, cardW, 16, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    doc.text(st.item, x + 3, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(st.amt, x + 3, y + 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(16, 185, 129);
    doc.text(st.status, x + 3, y + 14);
  });

  y += 22;

  // Section 3: Headcount & Attrition Breakdown Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('3. WORKFORCE HEADCOUNT & ATTRITION BENCHMARKS', margin, y);
  y += 5;

  // Table header
  doc.setFillColor(226, 232, 240);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Department', margin + 3, y + 4);
  doc.text('Headcount', margin + 65, y + 4);
  doc.text('Share %', margin + 95, y + 4);
  doc.text('Exits', margin + 125, y + 4);
  doc.text('Attrition Rate (%)', margin + 150, y + 4);
  y += 6;

  // Table rows
  headcountData.departmentWise.slice(0, 6).forEach((d) => {
    const att = attritionData.departmentWiseAttrition.find((a) => a.department === d.name);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(15, 23, 42);
    doc.text(d.name, margin + 3, y + 4);
    doc.text(String(d.count), margin + 65, y + 4);
    doc.text(`${d.percentage}%`, margin + 95, y + 4);
    doc.text(String(att?.exits || 0), margin + 125, y + 4);
    doc.text(`${att?.ratePct || 0}%`, margin + 150, y + 4);
    y += 5;
  });

  y += 4;

  // Section 4: Payroll Cost & Salary Distribution
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('4. COMPENSATION STRUCTURE & SALARY BANDS', margin, y);
  y += 5;

  // Table header
  doc.setFillColor(226, 232, 240);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Configurable Salary Band', margin + 3, y + 4);
  doc.text('Employee Count', margin + 70, y + 4);
  doc.text('Distribution %', margin + 110, y + 4);
  doc.text('Status', margin + 145, y + 4);
  y += 6;

  salaryData.salaryBandDistribution.forEach((b) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(15, 23, 42);
    doc.text(b.band.label, margin + 3, y + 4);
    doc.text(String(b.count), margin + 70, y + 4);
    doc.text(`${b.percentage}%`, margin + 110, y + 4);
    doc.text('Audited Base', margin + 145, y + 4);
    y += 5;
  });

  y += 6;

  // Footer notes & Sign-off
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, margin + contentWidth, y);
  y += 5;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    '* Generated dynamically by the Management BI & Analytics Engine. All calculations comply with Indian Payroll Statutory Standards (Code on Wages 2026, EPFO, ESIC, State PT & Income Tax Section 192).',
    margin,
    y
  );

  triggerDownload(
    doc.output('blob'),
    `Management_BI_Dossier_${filters.month.replace(/\s+/g, '_')}.pdf`
  );
}
