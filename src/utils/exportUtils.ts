import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import {
  AuditDashboardMetrics,
  ReconciliationItem,
  StatutoryPFRow,
  StatutoryESIRow,
  StatutoryPTRow,
  StatutoryTDSRow,
  ValidatedRecord,
} from '../types/payroll';
import { computePFChallanWorking, generateECRText, PFChallanWorking } from './pfEngine';
import { DEFAULT_PF_CONFIG } from './pfEngine';

export function downloadCSV(filename: string, rows: Record<string, any>[]): void {
  if (!rows || rows.length === 0) return;
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerBrowserDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function downloadExcel(filename: string, sheetName: string, rows: Record<string, any>[]): void {
  if (!rows || rows.length === 0) return;
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.substring(0, 31));
  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBrowserDownload(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function downloadText(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  triggerBrowserDownload(blob, filename);
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Packs all generated reports into a single ZIP file:
 * - 01_Payroll_Register_Validated.xlsx
 * - 02_Employee_Wise_Payroll.xlsx
 * - 03_Department_Wise_Payroll.xlsx
 * - 04_PF_Statutory_Report.xlsx
 * - 05_PF_ECR_Unified_Portal.txt
 * - 06_PF_Challan_Working.xlsx
 * - 07_ESI_Statutory_Report.xlsx
 * - 08_PT_State_Report.xlsx
 * - 09_TDS_Income_Tax_Report.xlsx
 * - 10_Master_Reconciliation.xlsx
 * - 11_Exception_And_Audit_Report.xlsx
 */
export async function downloadCompletePayrollPackageZip(
  monthYear: string,
  records: ValidatedRecord[],
  reconciliations: ReconciliationItem[],
  metrics: AuditDashboardMetrics,
  deptSummary: Record<string, any>[]
): Promise<void> {
  const zip = new JSZip();
  const sanitizedMonth = monthYear.replace(/[^a-zA-Z0-9_-]/g, '_');

  // Helper to convert json to xlsx Uint8Array
  const jsonToXlsxBuffer = (sheetName: string, data: Record<string, any>[]): Uint8Array => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, sheetName.substring(0, 31));
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return new Uint8Array(out);
  };

  // 1. Validated Master Register
  const validatedRows = records.map((r) => ({
    Employee_Code: r.employeeCode,
    Employee_Name: r.employeeName,
    Department: r.department,
    Company: r.company,
    Location: r.location,
    Days_Worked: r.daysWorked,
    LOP: r.lop,
    Basic: r.regularEarnings.basic,
    HRA: r.regularEarnings.hra,
    Conveyance: r.regularEarnings.conveyance,
    Medical: r.regularEarnings.medical,
    Total_Regular_Earnings: r.regularEarnings.totalRegular,
    Total_Arrears_Earnings: r.arrearsEarnings.totalArrears,
    Calculated_Gross: r.calculatedGross,
    Uploaded_Gross: r.uploadedGross,
    Gross_Match: r.isGrossMatch ? 'MATCH' : 'MISMATCH',
    PF_ded: r.deductions.pf,
    PT_ded: r.deductions.pt,
    TDS_ded: r.deductions.tds,
    Total_Deductions: r.deductions.uploadedTotalDeductions,
    Net_Salary: r.uploadedNet,
    Status: r.statusDesc,
  }));
  zip.file(`01_Payroll_Register_Validated_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('Validated_Register', validatedRows));

  // 2. Department-wise Summary
  zip.file(`02_Department_Summary_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('Dept_Summary', deptSummary));

  // 3. PF Statutory Report
  const pfRows = records.map((r) => ({
    Employee_Code: r.pf.employeeCode,
    Employee_Name: r.pf.employeeName,
    UAN: r.pf.uan,
    Department: r.pf.department,
    Location: r.pf.location,
    Gross_Salary: r.pf.grossSalary,
    EPF_Wages: r.pf.epfWages,
    EPS_Wages: r.pf.epsWages,
    EE_Share_12Pct: r.pf.eeShare,
    ER_EPS_Share: r.pf.erEpsShare,
    ER_EPF_Share: r.pf.erEpfShare,
    VPF: r.pf.vpf,
    Arrear_PF: r.pf.arrearPf,
    Total_PF_Deposit: r.pf.totalPfDeposit,
    Register_PF: r.pf.uploadedPf,
    Recon_Status: r.pf.status,
  }));
  zip.file(`03_PF_Report_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('PF_Report', pfRows));

  // 4. EPFO ECR Text File
  const ecrText = generateECRText(records.map((r) => r.pf));
  zip.file(`04_EPFO_ECR_Unified_Portal_${sanitizedMonth}.txt`, ecrText);

  // 5. PF Challan Working
  const pfChallan = computePFChallanWorking(records.map((r) => r.pf), DEFAULT_PF_CONFIG);
  const challanData = [
    { Account_Code: 'A/c No. 01 (EE Share)', Particulars: 'Employee EPF 12% Contribution', Amount_INR: pfChallan.account01EE },
    { Account_Code: 'A/c No. 01 (ER Share)', Particulars: 'Employer EPF 3.67% Contribution', Amount_INR: pfChallan.account01ER },
    { Account_Code: 'A/c No. 02 (Admin)', Particulars: 'EPF Administrative Charges (0.50%, Min ₹500)', Amount_INR: pfChallan.account02Admin },
    { Account_Code: 'A/c No. 10 (EPS)', Particulars: 'Employer Pension Scheme (8.33%)', Amount_INR: pfChallan.account10EPS },
    { Account_Code: 'A/c No. 21 (EDLI)', Particulars: 'Employees Deposit Linked Insurance (0.50%, Min ₹200)', Amount_INR: pfChallan.account21EDLI },
    { Account_Code: 'A/c No. 22 (EDLI Admin)', Particulars: 'EDLI Administrative Charges (0%)', Amount_INR: 0 },
    { Account_Code: 'TOTAL CHALLAN', Particulars: 'Total EPFO Remittance Payable', Amount_INR: pfChallan.totalChallanAmount },
  ];
  zip.file(`05_PF_Challan_Working_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('Challan_Working', challanData));

  // 5B. Employer PF Working File (Detailed line-by-line & statutory breakdown)
  const employerPfRows = records.map((r) => ({
    Employee_Code: r.employerPfWorking?.employeeCode || r.employeeCode,
    Employee_Name: r.employerPfWorking?.employeeName || r.employeeName,
    UAN: r.employerPfWorking?.uan || r.uan,
    Company: r.employerPfWorking?.company || r.company,
    Department: r.employerPfWorking?.department || r.department,
    Gross_Salary: r.employerPfWorking?.grossSalary || r.uploadedGross,
    EPF_Wages: r.employerPfWorking?.epfWages || 0,
    EPS_Wages: r.employerPfWorking?.epsWages || 0,
    EDLI_Wages: r.employerPfWorking?.edliWages || 0,
    EE_Share_12Pct: r.employerPfWorking?.eeShare || 0,
    ER_EPS_Share_8_33Pct: r.employerPfWorking?.erEpsShare || 0,
    ER_EPF_Share_3_67Pct: r.employerPfWorking?.erEpfShare || 0,
    EDLI_Contribution_0_50Pct: r.employerPfWorking?.edliContribution || 0,
    Admin_Charges_0_50Pct: r.employerPfWorking?.adminCharges || 0,
    Total_Employer_Cost: r.employerPfWorking?.totalEmployerCost || 0,
    Total_Remittance_Payable: r.employerPfWorking?.totalRemittance || 0,
  }));
  zip.file(`05B_Employer_PF_Working_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('Employer_PF_Working', employerPfRows));

  // 6. ESI Report
  const esiRows = records.map((r) => ({
    Employee_Code: r.esi.employeeCode,
    Employee_Name: r.esi.employeeName,
    Department: r.esi.department,
    Location: r.esi.location,
    State: r.esi.state,
    Gross_Salary: r.esi.grossSalary,
    ESI_Eligibility: r.esi.isEligible ? 'ELIGIBLE' : 'EXEMPT',
    ESI_Wages: r.esi.esiWages,
    EE_Contribution_0_75Pct: r.esi.eeContribution,
    ER_Contribution_3_25Pct: r.esi.erContribution,
    Total_ESI_Contribution: r.esi.totalContribution,
    IP_Number: r.esi.ipNumber || 'NOT CONFIGURED',
    Exception_Remarks: r.esi.exceptionNotice || 'None',
  }));
  zip.file(`06_ESI_Report_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('ESI_Report', esiRows));

  // 7. PT Report
  const ptRows = records.map((r) => ({
    Employee_Code: r.pt.employeeCode,
    Employee_Name: r.pt.employeeName,
    State: r.pt.state,
    Department: r.pt.department,
    Gross_Salary: r.pt.grossSalary,
    Applicable_Slab: r.pt.applicablePtSlab,
    Calculated_PT: r.pt.calculatedPt,
    Payroll_PT_ded: r.pt.uploadedPt,
    Difference: r.pt.difference,
    Status: r.pt.status,
  }));
  zip.file(`07_PT_State_Report_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('PT_Report', ptRows));

  // 8. TDS Report
  const tdsRows = records.map((r) => ({
    Employee_Code: r.tds.employeeCode,
    Employee_Name: r.tds.employeeName,
    PAN: r.tds.pan,
    Department: r.tds.department,
    Company: r.tds.company,
    Monthly_Gross: r.tds.grossSalary,
    Base_TDS: r.tds.tds,
    Health_Edu_Cess: r.tds.cess,
    Surcharge: r.tds.surcharge,
    Total_Income_Tax: r.tds.totalTaxDeduction,
    Estimated_Annual_Gross: r.tds.annualizedGrossEst,
    Estimated_Annual_Tax: r.tds.annualizedTaxEst,
  }));
  zip.file(`08_TDS_Report_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('TDS_Report', tdsRows));

  // 9. Reconciliation Sheet
  const reconRows = reconciliations.map((item) => ({
    Employee_Code: item.employeeCode,
    Employee_Name: item.employeeName,
    Component: item.component,
    Payroll_Register: item.payrollRegister,
    System_Calculation: item.systemCalculation,
    Difference: item.difference,
    Status: item.status,
    Notes: item.notes || '',
  }));
  zip.file(`09_Master_Reconciliation_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('Reconciliation', reconRows));

  // 10. Exception and Audit Report
  const auditRows = records.map((r) => ({
    Employee_Code: r.employeeCode,
    Employee_Name: r.employeeName,
    Department: r.department,
    Errors: r.dataErrors.join(' | ') || 'None',
    Warnings: r.dataWarnings.join(' | ') || 'None',
    Gross_Match: r.isGrossMatch ? 'MATCH' : 'MISMATCH',
    Deduction_Match: r.deductions.isDeductionMatch ? 'MATCH' : 'MISMATCH',
    Net_Match: r.isNetMatch ? 'MATCH' : 'MISMATCH',
  }));
  zip.file(`10_Audit_Exception_Report_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('Exceptions', auditRows));

  // Generate and download ZIP
  const content = await zip.generateAsync({ type: 'blob' });
  triggerBrowserDownload(content, `Complete_Payroll_Package_${sanitizedMonth}.zip`);
}

/**
 * Generates separate complete report packages for EACH entity (Company),
 * plus a consolidated directory, all bundled into one master ZIP download.
 */
export async function downloadSeparateEntityPackagesZip(
  monthYear: string,
  records: ValidatedRecord[],
  reconciliations: ReconciliationItem[],
  metrics: AuditDashboardMetrics,
  deptSummary: Record<string, any>[]
): Promise<void> {
  const zip = new JSZip();
  const sanitizedMonth = monthYear.replace(/[^a-zA-Z0-9_-]/g, '_');

  const jsonToXlsxBuffer = (sheetName: string, data: Record<string, any>[]): Uint8Array => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, sheetName.substring(0, 31));
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return new Uint8Array(out);
  };

  // Group records by entity (Company)
  const entityMap = new Map<string, ValidatedRecord[]>();
  records.forEach((r) => {
    const ent = r.company || 'Unknown_Entity';
    if (!entityMap.has(ent)) entityMap.set(ent, []);
    entityMap.get(ent)!.push(r);
  });

  const populateEntityFolder = (folder: JSZip, entName: string, entRecords: ValidatedRecord[]) => {
    const entSanitized = entName.replace(/[^a-zA-Z0-9_-]/g, '_');

    // 1. Validated Register
    const valRows = entRecords.map((r) => ({
      Employee_Code: r.employeeCode,
      Employee_Name: r.employeeName,
      Department: r.department,
      Company: r.company,
      Location: r.location,
      Days_Worked: r.daysWorked,
      LOP: r.lop,
      Basic: r.regularEarnings.basic,
      HRA: r.regularEarnings.hra,
      Conveyance: r.regularEarnings.conveyance,
      Medical: r.regularEarnings.medical,
      Total_Regular_Earnings: r.regularEarnings.totalRegular,
      Total_Arrears_Earnings: r.arrearsEarnings.totalArrears,
      Total_Addon_Earnings: r.totalAddonEarnings,
      Calculated_Gross: r.calculatedGross,
      Uploaded_Gross: r.uploadedGross,
      Gross_Match: r.isGrossMatch ? 'MATCH' : 'MISMATCH',
      PF_ded: r.deductions.pf,
      PT_ded: r.deductions.pt,
      TDS_ded: r.deductions.tds,
      Total_Addon_Deductions: r.totalAddonDeductions,
      Total_Deductions: r.deductions.uploadedTotalDeductions,
      Net_Salary: r.uploadedNet,
      Status: r.statusDesc,
    }));
    folder.file(`01_Payroll_Register_Validated_${entSanitized}_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('Validated_Register', valRows));

    // 2. Department Summary for Entity
    const deptMap = new Map<string, { count: number; gross: number; net: number; pf: number; esi: number; pt: number; tds: number }>();
    entRecords.forEach((r) => {
      const d = r.department || 'General';
      const cur = deptMap.get(d) || { count: 0, gross: 0, net: 0, pf: 0, esi: 0, pt: 0, tds: 0 };
      cur.count += 1;
      cur.gross += r.uploadedGross;
      cur.net += r.uploadedNet;
      cur.pf += r.deductions.pf;
      cur.esi += r.esi.totalContribution;
      cur.pt += r.deductions.pt;
      cur.tds += r.deductions.tds;
      deptMap.set(d, cur);
    });
    const entDeptSummary = Array.from(deptMap.entries()).map(([dept, vals]) => ({
      Department: dept,
      Employees: vals.count,
      Total_Gross: Math.round(vals.gross),
      Total_Net: Math.round(vals.net),
      Total_PF: Math.round(vals.pf),
      Total_ESI: Math.round(vals.esi),
      Total_PT: Math.round(vals.pt),
      Total_TDS: Math.round(vals.tds),
    }));
    folder.file(`02_Department_Summary_${entSanitized}_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('Dept_Summary', entDeptSummary));

    // 3. PF Statutory Report
    const pfRows = entRecords.map((r) => ({
      Employee_Code: r.pf.employeeCode,
      Employee_Name: r.pf.employeeName,
      UAN: r.pf.uan,
      Department: r.pf.department,
      Location: r.pf.location,
      Gross_Salary: r.pf.grossSalary,
      EPF_Wages: r.pf.epfWages,
      EPS_Wages: r.pf.epsWages,
      EE_Share_12Pct: r.pf.eeShare,
      ER_EPS_Share: r.pf.erEpsShare,
      ER_EPF_Share: r.pf.erEpfShare,
      VPF: r.pf.vpf,
      Arrear_PF: r.pf.arrearPf,
      Total_PF_Deposit: r.pf.totalPfDeposit,
      Register_PF: r.pf.uploadedPf,
      Recon_Status: r.pf.status,
    }));
    folder.file(`03_PF_Report_${entSanitized}_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('PF_Report', pfRows));

    // 4. ECR Text File
    const ecrText = generateECRText(entRecords.map((r) => r.pf));
    folder.file(`04_EPFO_ECR_${entSanitized}_${sanitizedMonth}.txt`, ecrText);

    // 5. PF Challan Working
    const pfChallan = computePFChallanWorking(entRecords.map((r) => r.pf), DEFAULT_PF_CONFIG);
    const challanData = [
      { Account_Code: 'A/c No. 01 (EE Share)', Particulars: 'Employee EPF 12% Contribution', Amount_INR: pfChallan.account01EE },
      { Account_Code: 'A/c No. 01 (ER Share)', Particulars: 'Employer EPF 3.67% Contribution', Amount_INR: pfChallan.account01ER },
      { Account_Code: 'A/c No. 02 (Admin)', Particulars: 'EPF Administrative Charges (0.50%, Min ₹500)', Amount_INR: pfChallan.account02Admin },
      { Account_Code: 'A/c No. 10 (EPS)', Particulars: 'Employer Pension Scheme (8.33%)', Amount_INR: pfChallan.account10EPS },
      { Account_Code: 'A/c No. 21 (EDLI)', Particulars: 'Employees Deposit Linked Insurance (0.50%, Min ₹200)', Amount_INR: pfChallan.account21EDLI },
      { Account_Code: 'A/c No. 22 (EDLI Admin)', Particulars: 'EDLI Administrative Charges (0%)', Amount_INR: 0 },
      { Account_Code: 'TOTAL CHALLAN', Particulars: 'Total EPFO Remittance Payable', Amount_INR: pfChallan.totalChallanAmount },
    ];
    folder.file(`05_PF_Challan_Working_${entSanitized}_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('Challan_Working', challanData));

    // 6. Employer PF Working File
    const empPfRows = entRecords.map((r) => ({
      Employee_Code: r.employerPfWorking?.employeeCode || r.employeeCode,
      Employee_Name: r.employerPfWorking?.employeeName || r.employeeName,
      UAN: r.employerPfWorking?.uan || r.uan,
      Company: r.employerPfWorking?.company || r.company,
      Department: r.employerPfWorking?.department || r.department,
      Gross_Salary: r.employerPfWorking?.grossSalary || r.uploadedGross,
      EPF_Wages: r.employerPfWorking?.epfWages || 0,
      EPS_Wages: r.employerPfWorking?.epsWages || 0,
      EDLI_Wages: r.employerPfWorking?.edliWages || 0,
      EE_Share_12Pct: r.employerPfWorking?.eeShare || 0,
      ER_EPS_Share_8_33Pct: r.employerPfWorking?.erEpsShare || 0,
      ER_EPF_Share_3_67Pct: r.employerPfWorking?.erEpfShare || 0,
      EDLI_Contribution_0_50Pct: r.employerPfWorking?.edliContribution || 0,
      Admin_Charges_0_50Pct: r.employerPfWorking?.adminCharges || 0,
      Total_Employer_Cost: r.employerPfWorking?.totalEmployerCost || 0,
      Total_Remittance_Payable: r.employerPfWorking?.totalRemittance || 0,
    }));
    folder.file(`06_Employer_PF_Working_${entSanitized}_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('Employer_PF_Working', empPfRows));

    // 7. ESI Report
    const esiRows = entRecords.map((r) => ({
      Employee_Code: r.esi.employeeCode,
      Employee_Name: r.esi.employeeName,
      Department: r.esi.department,
      Location: r.esi.location,
      State: r.esi.state,
      Gross_Salary: r.esi.grossSalary,
      ESI_Eligibility: r.esi.isEligible ? 'ELIGIBLE' : 'EXEMPT',
      ESI_Wages: r.esi.esiWages,
      EE_Contribution_0_75Pct: r.esi.eeContribution,
      ER_Contribution_3_25Pct: r.esi.erContribution,
      Total_ESI_Contribution: r.esi.totalContribution,
      IP_Number: r.esi.ipNumber || 'NOT CONFIGURED',
      Exception_Remarks: r.esi.exceptionNotice || 'None',
    }));
    folder.file(`07_ESI_Report_${entSanitized}_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('ESI_Report', esiRows));

    // 8. PT Report
    const ptRows = entRecords.map((r) => ({
      Employee_Code: r.pt.employeeCode,
      Employee_Name: r.pt.employeeName,
      State: r.pt.state,
      Department: r.pt.department,
      Gross_Salary: r.pt.grossSalary,
      Applicable_Slab: r.pt.applicablePtSlab,
      Calculated_PT: r.pt.calculatedPt,
      Payroll_PT_ded: r.pt.uploadedPt,
      Difference: r.pt.difference,
      Status: r.pt.status,
    }));
    folder.file(`08_PT_State_Report_${entSanitized}_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('PT_Report', ptRows));

    // 9. TDS Report
    const tdsRows = entRecords.map((r) => ({
      Employee_Code: r.tds.employeeCode,
      Employee_Name: r.tds.employeeName,
      PAN: r.tds.pan,
      Department: r.tds.department,
      Company: r.tds.company,
      Monthly_Gross: r.tds.grossSalary,
      Base_TDS: r.tds.tds,
      Health_Edu_Cess: r.tds.cess,
      Surcharge: r.tds.surcharge,
      Total_Income_Tax: r.tds.totalTaxDeduction,
      Estimated_Annual_Gross: r.tds.annualizedGrossEst,
      Estimated_Annual_Tax: r.tds.annualizedTaxEst,
    }));
    folder.file(`09_TDS_Report_${entSanitized}_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('TDS_Report', tdsRows));

    // 10. Audit & Exceptions
    const auditRows = entRecords.map((r) => ({
      Employee_Code: r.employeeCode,
      Employee_Name: r.employeeName,
      Department: r.department,
      Errors: r.dataErrors.join(' | ') || 'None',
      Warnings: r.dataWarnings.join(' | ') || 'None',
      Gross_Match: r.isGrossMatch ? 'MATCH' : 'MISMATCH',
      Deduction_Match: r.deductions.isDeductionMatch ? 'MATCH' : 'MISMATCH',
      Net_Match: r.isNetMatch ? 'MATCH' : 'MISMATCH',
    }));
    folder.file(`10_Audit_Exception_Report_${entSanitized}_${sanitizedMonth}.xlsx`, jsonToXlsxBuffer('Exceptions', auditRows));
  };

  // Populate individual entity folders
  entityMap.forEach((entRecords, entName) => {
    const folderName = `Entity_${entName.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    const entityFolder = zip.folder(folderName);
    if (entityFolder) {
      populateEntityFolder(entityFolder, entName, entRecords);
    }
  });

  // Also include Consolidated folder
  const consolidatedFolder = zip.folder('All_Entities_Consolidated');
  if (consolidatedFolder) {
    populateEntityFolder(consolidatedFolder, 'Consolidated_All_Entities', records);
  }

  const content = await zip.generateAsync({ type: 'blob' });
  triggerBrowserDownload(content, `Payroll_Reports_By_Entity_${sanitizedMonth}.zip`);
}

// ---------------------------------------------------------------------------
// Standalone Single-Click Report Exporters for Dropdown Menus
// ---------------------------------------------------------------------------

export function exportEmployerPFWorkingExcel(
  records: ValidatedRecord[],
  month: string,
  entityName?: string
): void {
  const data = records.map((r) => ({
    Employee_Code: r.employerPfWorking?.employeeCode || r.employeeCode,
    Employee_Name: r.employerPfWorking?.employeeName || r.employeeName,
    UAN: r.employerPfWorking?.uan || r.uan,
    Company: r.employerPfWorking?.company || r.company,
    Department: r.employerPfWorking?.department || r.department,
    Gross_Salary: r.employerPfWorking?.grossSalary || r.uploadedGross,
    EPF_Wages: r.employerPfWorking?.epfWages || 0,
    EPS_Wages: r.employerPfWorking?.epsWages || 0,
    EDLI_Wages: r.employerPfWorking?.edliWages || 0,
    EE_Share_12Pct: r.employerPfWorking?.eeShare || 0,
    ER_EPS_Share_8_33Pct: r.employerPfWorking?.erEpsShare || 0,
    ER_EPF_Share_3_67Pct: r.employerPfWorking?.erEpfShare || 0,
    EDLI_Contribution_0_50Pct: r.employerPfWorking?.edliContribution || 0,
    Admin_Charges_0_50Pct: r.employerPfWorking?.adminCharges || 0,
    Total_Employer_Cost: r.employerPfWorking?.totalEmployerCost || 0,
    Total_Remittance_Payable: r.employerPfWorking?.totalRemittance || 0,
  }));

  const prefix = entityName ? `${entityName.replace(/[^a-zA-Z0-9_-]/g, '_')}_` : '';
  downloadExcel(
    `${prefix}Employer_PF_Working_${month.replace(/\s+/g, '_')}`,
    'Employer_PF_Working',
    data
  );
}

export function exportPFExcel(records: ValidatedRecord[], month: string): void {
  const data = records.map((r) => ({
    Employee_Code: r.pf.employeeCode,
    Employee_Name: r.pf.employeeName,
    UAN: r.pf.uan,
    Department: r.pf.department,
    Location: r.pf.location,
    Days_Worked: r.pf.daysWorked,
    NCP_Days: r.pf.ncpDays,
    Gross_Salary: r.pf.grossSalary,
    EPF_Wages: r.pf.epfWages,
    EPS_Wages: r.pf.epsWages,
    EE_Share_12Pct: r.pf.eeShare,
    ER_EPS_Share: r.pf.erEpsShare,
    ER_EPF_Share: r.pf.erEpfShare,
    VPF: r.pf.vpf,
    Arrear_PF: r.pf.arrearPf,
    Total_PF_Deposit: r.pf.totalPfDeposit,
    Register_PF: r.pf.uploadedPf,
    Recon_Status: r.pf.status,
  }));
  downloadExcel(`04_PF_Statutory_Report_${month.replace(/\s+/g, '_')}`, 'PF_Statutory', data);
}

export function exportPFECR(records: ValidatedRecord[], month: string, delimiter = '#~#'): void {
  const text = generateECRText(records.map((r) => r.pf), delimiter);
  downloadText(`05_EPFO_ECR_${month.replace(/\s+/g, '_')}.txt`, text);
}

export function exportPFChallan(records: ValidatedRecord[], month: string): void {
  const pfChallan = computePFChallanWorking(records.map((r) => r.pf), DEFAULT_PF_CONFIG);
  const data = [
    { Account_Code: 'A/c No. 01 (EE Share)', Particulars: 'Employee EPF 12% Contribution', Amount_INR: pfChallan.account01EE },
    { Account_Code: 'A/c No. 01 (ER Share)', Particulars: 'Employer EPF 3.67% Contribution', Amount_INR: pfChallan.account01ER },
    { Account_Code: 'A/c No. 02 (Admin)', Particulars: 'EPF Administrative Charges (0.50%, Min ₹500)', Amount_INR: pfChallan.account02Admin },
    { Account_Code: 'A/c No. 10 (EPS)', Particulars: 'Employer Pension Scheme (8.33%)', Amount_INR: pfChallan.account10EPS },
    { Account_Code: 'A/c No. 21 (EDLI)', Particulars: 'Employees Deposit Linked Insurance (0.50%, Min ₹200)', Amount_INR: pfChallan.account21EDLI },
    { Account_Code: 'A/c No. 22 (EDLI Admin)', Particulars: 'EDLI Administrative Charges (0%)', Amount_INR: 0 },
    { Account_Code: 'TOTAL CHALLAN', Particulars: 'Total EPFO Remittance Payable', Amount_INR: pfChallan.totalChallanAmount },
  ];
  downloadExcel(`06_PF_Challan_Working_${month.replace(/\s+/g, '_')}`, 'Challan_Working', data);
}

export function exportESIExcel(records: ValidatedRecord[], month: string): void {
  const data = records.map((r) => ({
    Employee_Code: r.esi.employeeCode,
    Employee_Name: r.esi.employeeName,
    Department: r.esi.department,
    Location: r.esi.location,
    State: r.esi.state,
    Gross_Salary: r.esi.grossSalary,
    ESI_Eligibility: r.esi.isEligible ? 'ELIGIBLE' : 'EXEMPT',
    ESI_Wages: r.esi.esiWages,
    EE_Contribution_0_75Pct: r.esi.eeContribution,
    ER_Contribution_3_25Pct: r.esi.erContribution,
    Total_ESI_Contribution: r.esi.totalContribution,
    IP_Number: r.esi.ipNumber || 'NOT CONFIGURED',
  }));
  downloadExcel(`07_ESI_Statutory_Report_${month.replace(/\s+/g, '_')}`, 'ESI_Statutory', data);
}

export function exportPTExcel(records: ValidatedRecord[], month: string): void {
  const data = records.map((r) => ({
    Employee_Code: r.pt.employeeCode,
    Employee_Name: r.pt.employeeName,
    State: r.pt.state,
    Department: r.pt.department,
    Gross_Salary: r.pt.grossSalary,
    Applicable_Slab: r.pt.applicablePtSlab,
    Calculated_PT: r.pt.calculatedPt,
    Payroll_PT_ded: r.pt.uploadedPt,
    Difference: r.pt.difference,
    Status: r.pt.status,
  }));
  downloadExcel(`08_PT_State_Report_${month.replace(/\s+/g, '_')}`, 'PT_Report', data);
}

export function exportTDSExcel(records: ValidatedRecord[], month: string): void {
  const data = records.map((r) => ({
    Employee_Code: r.tds.employeeCode,
    Employee_Name: r.tds.employeeName,
    PAN: r.tds.pan,
    Department: r.tds.department,
    Company: r.tds.company,
    Monthly_Gross: r.tds.grossSalary,
    Base_TDS: r.tds.tds,
    Health_Edu_Cess: r.tds.cess,
    Surcharge: r.tds.surcharge,
    Total_Income_Tax: r.tds.totalTaxDeduction,
    Estimated_Annual_Gross: r.tds.annualizedGrossEst,
    Estimated_Annual_Tax: r.tds.annualizedTaxEst,
  }));
  downloadExcel(`09_TDS_Report_${month.replace(/\s+/g, '_')}`, 'TDS_Report', data);
}

export function exportTDS206AAAudit(records: ValidatedRecord[], month: string): void {
  const nonPan = records.filter((r) => {
    const panStr = String(r.pan || '').trim();
    return !panStr || panStr.length !== 10 || panStr.toUpperCase().startsWith('DUMMY');
  });
  const data = nonPan.map((r) => ({
    Employee_Code: r.employeeCode,
    Employee_Name: r.employeeName,
    PAN: r.pan || 'MISSING',
    Department: r.department,
    Gross_Salary: r.uploadedGross,
    TDS_Deducted: r.deductions.tds,
    Sec_206AA_Mandate: 'Higher rate (20%) applicable due to absent/invalid PAN',
  }));
  downloadExcel(`TDS_Sec206AA_Audit_${month.replace(/\s+/g, '_')}`, 'Sec206AA_Audit', data.length ? data : [{ Remarks: 'Zero non-PAN employees detected' }]);
}

export function exportDepartmentExcel(deptSummary: Record<string, any>[], month: string): void {
  downloadExcel(`02_Department_Summary_${month.replace(/\s+/g, '_')}`, 'Dept_Summary', deptSummary);
}

export function exportEmployeeMasterExcel(records: ValidatedRecord[], month: string): void {
  const data = records.map((r) => ({
    Employee_Code: r.employeeCode,
    Employee_Name: r.employeeName,
    Department: r.department,
    Designation: r.designation,
    Location: r.location,
    Company: r.company,
    PAN: r.pan,
    UAN: r.uan,
    Bank_Name: r.bankName,
    Bank_Account: r.bankAccount,
    IFSC: r.ifsc,
    Days_Worked: r.daysWorked,
    LOP: r.lop,
    Basic: r.regularEarnings.basic,
    Gross_Salary: r.uploadedGross,
    Calculated_Gross: r.calculatedGross,
    Total_Deductions: r.deductions.uploadedTotalDeductions,
    Net_Salary: r.uploadedNet,
    Status: r.statusDesc,
  }));
  downloadExcel(`01_Employee_Master_Roster_${month.replace(/\s+/g, '_')}`, 'Employees', data);
}

export function exportReconciliationExcel(reconciliations: ReconciliationItem[], month: string): void {
  const data = reconciliations.map((item) => ({
    Employee_Code: item.employeeCode,
    Employee_Name: item.employeeName,
    Component: item.component,
    Payroll_Register: item.payrollRegister,
    System_Calculation: item.systemCalculation,
    Difference: item.difference,
    Status: item.status,
    Notes: item.notes || '',
  }));
  downloadExcel(`10_Master_Reconciliation_${month.replace(/\s+/g, '_')}`, 'Reconciliation', data);
}

export function exportMismatchesExcel(records: ValidatedRecord[], month: string): void {
  const mismatches = records.filter((r) => !r.isGrossMatch || !r.deductions.isDeductionMatch || !r.isNetMatch);
  const data = mismatches.map((r) => ({
    Employee_Code: r.employeeCode,
    Employee_Name: r.employeeName,
    Department: r.department,
    Gross_Status: r.isGrossMatch ? 'MATCH' : 'MISMATCH',
    Uploaded_Gross: r.uploadedGross,
    Calculated_Gross: r.calculatedGross,
    Gross_Diff: r.grossDiff,
    Deduction_Status: r.deductions.isDeductionMatch ? 'MATCH' : 'MISMATCH',
    Uploaded_Deductions: r.deductions.uploadedTotalDeductions,
    Calculated_Deductions: r.deductions.calculatedTotalDeductions,
    Deduction_Diff: r.deductions.deductionDiff,
    Net_Status: r.isNetMatch ? 'MATCH' : 'MISMATCH',
    Uploaded_Net: r.uploadedNet,
    Calculated_Net: r.calculatedNet,
    Net_Diff: r.netDiff,
  }));
  downloadExcel(`Arithmetic_Mismatches_${month.replace(/\s+/g, '_')}`, 'Mismatches', data.length ? data : [{ Remarks: 'Zero arithmetic mismatches found' }]);
}
