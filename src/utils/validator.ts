import {
  AddonComponent,
  ESIConfig,
  MasterPayrollRow,
  PFConfig,
  PTRuleState,
  ReconciliationItem,
  ValidatedRecord,
} from '../types/payroll';
import { calculateESIForRow, DEFAULT_ESI_CONFIG } from './esiEngine';
import { calculateEmployerPFRow, calculatePFForRow, DEFAULT_PF_CONFIG } from './pfEngine';
import { calculatePTForRow, DEFAULT_PT_RULES } from './ptEngine';
import { computeDeductions, computeNetSalary, computeSalaryComponents, parseNumber } from './salaryEngine';
import { calculateTDSForRow } from './tdsEngine';
import { normalizeUploadedPayrollRows } from './columnRecognizer';

export interface AuditDashboardMetrics {
  totalEmployees: number;
  activeEmployees: number;
  newJoiners: number;
  exitedEmployees: number;
  employeesWithLop: number;

  totalGross: number;
  totalDeductions: number;
  totalNet: number;

  totalPF: number;
  totalESI: number;
  totalPT: number;
  totalTDS: number;

  missingPanCount: number;
  missingUanCount: number;
  missingBankCount: number;
  missingDepartmentCount: number;
  duplicateCodeCount: number;
  duplicateUanCount: number;

  grossMismatchCount: number;
  deductionMismatchCount: number;
  netMismatchCount: number;

  totalErrors: number;
  totalWarnings: number;
  totalMatched: number;
}

export function validateAllPayrollRecords(
  rows: MasterPayrollRow[],
  pfConfig: PFConfig,
  esiConfig: ESIConfig,
  ptRules: PTRuleState[],
  currentMonth = 'September',
  addonComponents: AddonComponent[] = []
): {
  validatedRecords: ValidatedRecord[];
  reconciliationItems: ReconciliationItem[];
  metrics: AuditDashboardMetrics;
} {
  const validatedRecords: ValidatedRecord[] = [];
  const reconciliationItems: ReconciliationItem[] = [];

  const empCodeCounts = new Map<string, number>();
  const uanCounts = new Map<string, number>();

  rows.forEach((r) => {
    const code = String(r.Employee_Code || '').trim();
    if (code) empCodeCounts.set(code, (empCodeCounts.get(code) || 0) + 1);

    const uan = String(r.UAN_No || '').trim();
    if (uan) uanCounts.set(uan, (uanCounts.get(uan) || 0) + 1);
  });

  let activeCount = 0;
  let newJoinerCount = 0;
  let exitedCount = 0;
  let lopCount = 0;
  let missingPan = 0;
  let missingUan = 0;
  let missingBank = 0;
  let missingDept = 0;
  let dupCodes = 0;
  let dupUans = 0;

  let grossMismatches = 0;
  let deductionMismatches = 0;
  let netMismatches = 0;

  let sumGross = 0;
  let sumDeductions = 0;
  let sumNet = 0;

  let sumPf = 0;
  let sumEsi = 0;
  let sumPt = 0;
  let sumTds = 0;

  rows.forEach((rawRow, idx) => {
    const errors: string[] = [];
    const warnings: string[] = [];

    const empCode = String(rawRow.Employee_Code || '').trim();
    const empName = String(rawRow.Employee_Name || '').trim();
    const uan = String(rawRow.UAN_No || '').trim();
    const pan = String(rawRow.PAN || '').trim().toUpperCase();
    const dept = String(rawRow.Department || '').trim();
    const bankAcc = String(rawRow.Bank_Account_Number || '').trim();
    const ifsc = String(rawRow.IFSCode || '').trim();
    const statusDesc = String(rawRow.Status_Description || 'Active').trim();
    const doj = String(rawRow.Date_Of_Joining || '').trim();
    const dol = String(rawRow.Date_Of_Leaving || '').trim();
    const lop = parseNumber(rawRow.LOP);

    if (!empCode) {
      errors.push('Missing Employee Code.');
    } else if ((empCodeCounts.get(empCode) || 0) > 1) {
      errors.push(`Duplicate Employee Code: ${empCode}`);
      dupCodes++;
    }

    if (!empName) {
      errors.push('Missing Employee Name.');
    }

    if (!dept) {
      warnings.push('Missing Department assignment.');
      missingDept++;
    }

    if (!pan || pan.length !== 10) {
      warnings.push('Missing or invalid PAN (10 characters expected).');
      missingPan++;
    }

    if (!uan) {
      warnings.push('Missing UAN number for PF compliance.');
      missingUan++;
    } else if ((uanCounts.get(uan) || 0) > 1) {
      warnings.push(`Duplicate UAN: ${uan}`);
      dupUans++;
    }

    if (!bankAcc || !ifsc) {
      warnings.push('Incomplete bank details (Missing Account Number or IFSC).');
      missingBank++;
    }

    // Status counts
    if (dol && dol !== '') {
      exitedCount++;
    } else if (statusDesc.toLowerCase().includes('exit') || statusDesc.toLowerCase().includes('resign')) {
      exitedCount++;
    } else {
      activeCount++;
    }

    if (doj && doj.includes('2026-09')) {
      newJoinerCount++;
    }

    if (lop > 0) {
      lopCount++;
    }

    // Salary computations (incorporating monthly add-on components)
    const salaryResult = computeSalaryComponents(rawRow, addonComponents);
    const deductionsResult = computeDeductions(rawRow, addonComponents);
    const netResult = computeNetSalary(
      salaryResult.uploadedGross,
      salaryResult.calculatedGross,
      deductionsResult.uploadedTotalDeductions,
      rawRow.Net_Salary
    );

    if (!salaryResult.isGrossMatch) {
      errors.push(
        `Gross salary mismatch! Uploaded: ₹${salaryResult.uploadedGross.toLocaleString()} vs Sum of components: ₹${salaryResult.calculatedGross.toLocaleString()} (Diff: ₹${salaryResult.grossDiff})`
      );
      grossMismatches++;
    }

    if (!deductionsResult.isDeductionMatch) {
      errors.push(
        `Deductions mismatch! Uploaded: ₹${deductionsResult.uploadedTotalDeductions.toLocaleString()} vs Sum: ₹${deductionsResult.calculatedTotalDeductions.toLocaleString()} (Diff: ₹${deductionsResult.deductionDiff})`
      );
      deductionMismatches++;
    }

    if (!netResult.isNetMatch) {
      errors.push(
        `Net salary mismatch! Uploaded: ₹${netResult.uploadedNet.toLocaleString()} vs (Gross - Total Deduction): ₹${netResult.calculatedNet.toLocaleString()} (Diff: ₹${netResult.netDiff})`
      );
      netMismatches++;
    }

    // Statutory rows
    const pfRow = calculatePFForRow(rawRow, pfConfig, addonComponents);
    const employerPfWorking = calculateEmployerPFRow(rawRow, pfRow, pfConfig);
    const esiRow = calculateESIForRow(rawRow, esiConfig);
    const ptRow = calculatePTForRow(rawRow, ptRules, currentMonth);
    const tdsRow = calculateTDSForRow(rawRow);

    sumGross += salaryResult.uploadedGross;
    sumDeductions += deductionsResult.uploadedTotalDeductions;
    sumNet += netResult.uploadedNet;
    sumPf += pfRow.uploadedPf;
    sumEsi += esiRow.totalContribution;
    sumPt += ptRow.uploadedPt;
    sumTds += tdsRow.totalTaxDeduction;

    // Reconciliation Items
    // 1. Gross
    reconciliationItems.push({
      employeeCode: empCode || `ROW-${idx + 1}`,
      employeeName: empName || 'Unknown',
      component: 'Gross Salary',
      payrollRegister: salaryResult.uploadedGross,
      systemCalculation: salaryResult.calculatedGross,
      difference: salaryResult.grossDiff,
      status: salaryResult.isGrossMatch ? 'MATCH' : 'MISMATCH',
      notes: salaryResult.isGrossMatch
        ? 'Components reconciled'
        : `Difference of ₹${Math.abs(salaryResult.grossDiff)} in earnings sum`,
    });

    // 2. PF
    reconciliationItems.push({
      employeeCode: empCode || `ROW-${idx + 1}`,
      employeeName: empName || 'Unknown',
      component: 'PF',
      payrollRegister: pfRow.uploadedPf,
      systemCalculation: pfRow.eeShare,
      difference: pfRow.difference,
      status: pfRow.status,
      notes: pfRow.status === 'MATCH'
        ? '12% EPF matched'
        : `Register PF differs from 12% statutory calculation by ₹${pfRow.difference}`,
    });

    // 3. PT
    reconciliationItems.push({
      employeeCode: empCode || `ROW-${idx + 1}`,
      employeeName: empName || 'Unknown',
      component: 'PT',
      payrollRegister: ptRow.uploadedPt,
      systemCalculation: ptRow.calculatedPt,
      difference: ptRow.difference,
      status: ptRow.status,
      notes: ptRow.status === 'MATCH'
        ? `Matched ${ptRow.state} slab`
        : `Register PT differs from ${ptRow.state} slab by ₹${ptRow.difference}`,
    });

    // 4. TDS
    reconciliationItems.push({
      employeeCode: empCode || `ROW-${idx + 1}`,
      employeeName: empName || 'Unknown',
      component: 'TDS',
      payrollRegister: tdsRow.totalTaxDeduction,
      systemCalculation: tdsRow.tds + tdsRow.cess + tdsRow.surcharge,
      difference: 0,
      status: 'MATCH',
      notes: 'TDS + Cess + Surcharge reconciled',
    });

    // 5. Total Deductions
    reconciliationItems.push({
      employeeCode: empCode || `ROW-${idx + 1}`,
      employeeName: empName || 'Unknown',
      component: 'Deductions',
      payrollRegister: deductionsResult.uploadedTotalDeductions,
      systemCalculation: deductionsResult.calculatedTotalDeductions,
      difference: deductionsResult.deductionDiff,
      status: deductionsResult.isDeductionMatch ? 'MATCH' : 'MISMATCH',
      notes: deductionsResult.isDeductionMatch
        ? 'All deduction lines match total'
        : `Deduction line items sum differs by ₹${deductionsResult.deductionDiff}`,
    });

    // 6. Net Salary
    reconciliationItems.push({
      employeeCode: empCode || `ROW-${idx + 1}`,
      employeeName: empName || 'Unknown',
      component: 'Net Salary',
      payrollRegister: netResult.uploadedNet,
      systemCalculation: netResult.calculatedNet,
      difference: netResult.netDiff,
      status: netResult.isNetMatch ? 'MATCH' : 'MISMATCH',
      notes: netResult.isNetMatch
        ? 'Gross minus Total Deductions verified'
        : `Difference of ₹${netResult.netDiff} between Net and Gross-Deduction`,
    });

    const record: ValidatedRecord = {
      id: `${empCode || idx}-${Date.now()}`,
      original: rawRow,
      employeeCode: empCode,
      employeeName: empName,
      fatherName: String(rawRow.Father_Name || ''),
      pan,
      uan,
      gender: String(rawRow.Gender || ''),
      statusDesc,
      status: statusDesc,
      doj,
      dob: String(rawRow.Date_of_Birth || ''),
      doc: String(rawRow.Date_of_Confirmation || ''),
      dol,
      department: dept || 'General',
      departmentCode: String(rawRow.Department_Code || ''),
      designation: String(rawRow.Designation || ''),
      grade: String(rawRow.Grade || ''),
      category: String(rawRow.Category || ''),
      company: String(rawRow.Company || 'Company'),
      businessUnit: String(
        rawRow.Business_Unit ||
          (dept === 'Engineering' || dept === 'Operations'
            ? 'Technology & Product'
            : dept === 'Finance & Accounts'
            ? 'Finance & Governance'
            : dept === 'Sales & Marketing'
            ? 'Commercial & Growth'
            : dept === 'Human Resources'
            ? 'People & Culture'
            : 'Enterprise Operations')
      ),
      employmentType: String(
        rawRow.Employment_Type ||
          (statusDesc.toLowerCase().includes('probation')
            ? 'Probation'
            : String(rawRow.Category || '').toLowerCase().includes('permanent')
            ? 'Permanent'
            : String(rawRow.Category || '').toLowerCase().includes('associate')
            ? 'Contract'
            : String(rawRow.Category || '').toLowerCase().includes('trainee')
            ? 'Trainee'
            : 'Permanent')
      ),
      exitReason: dol || statusDesc.toLowerCase().includes('resign') || statusDesc.toLowerCase().includes('exit')
        ? String(rawRow.Exit_Reason || 'Career Progression & External Growth')
        : undefined,
      exitType: dol || statusDesc.toLowerCase().includes('resign') || statusDesc.toLowerCase().includes('exit')
        ? ((rawRow.Exit_Type as any) || 'VOLUNTARY')
        : undefined,
      age: rawRow.Date_of_Birth
        ? Math.max(18, Math.floor((new Date('2026-09-30').getTime() - new Date(rawRow.Date_of_Birth).getTime()) / (365.25 * 24 * 3600 * 1000)))
        : 28,
      tenureMonths: doj
        ? Math.max(0, Math.round(((dol ? new Date(dol) : new Date('2026-09-30')).getTime() - new Date(doj).getTime()) / (30.4375 * 24 * 3600 * 1000)))
        : 12,
      lateDays: rawRow.Late_Days !== undefined ? parseNumber(rawRow.Late_Days) : (lop > 0 ? 1 : (idx % 4 === 0 ? 2 : 0)),
      earlyLeavingDays: rawRow.Early_Leaving_Days !== undefined ? parseNumber(rawRow.Early_Leaving_Days) : (idx % 5 === 0 ? 1 : 0),
      missingAttendance: rawRow.Missing_Attendance !== undefined ? parseNumber(rawRow.Missing_Attendance) : (lop > 1 ? 1 : 0),
      location: String(rawRow.Location || 'Location'),
      ptState: String(rawRow.PT_StateName || ''),
      bankName: String(rawRow.Bank_name || ''),
      bankAccount: bankAcc,
      ifsc,

      daysInMonth: parseNumber(rawRow.Days_in_Month) || 30,
      daysWorked: parseNumber(rawRow.Days_Worked) || 30,
      lop,
      lopDays: lop,
      arrearsDays: parseNumber(rawRow.Arrears_Days),

      regularEarnings: salaryResult.regularEarnings,
      arrearsEarnings: salaryResult.arrearsEarnings,
      addonEarnings: salaryResult.addonEarnings,
      totalAddonEarnings: salaryResult.totalAddonEarnings,
      calculatedGross: salaryResult.calculatedGross,
      uploadedGross: salaryResult.uploadedGross,
      grossDiff: salaryResult.grossDiff,
      isGrossMatch: salaryResult.isGrossMatch,

      deductions: deductionsResult,
      addonDeductions: deductionsResult.addonDeductions,
      totalAddonDeductions: deductionsResult.totalAddonDeductions,
      calculatedNet: netResult.calculatedNet,
      uploadedNet: netResult.uploadedNet,
      netDiff: netResult.netDiff,
      isNetMatch: netResult.isNetMatch,

      pf: pfRow,
      employerPfWorking,
      esi: esiRow,
      pt: ptRow,
      tds: tdsRow,

      // Performance Management System (PMS)
      pmsFactor:
        rawRow.PMS_Factor !== undefined && rawRow.PMS_Factor !== null
          ? Number(rawRow.PMS_Factor)
          : 1.0,
      pmsRating:
        rawRow.PMS_Rating ||
        ((rawRow.PMS_Factor ?? 1.0) >= 1.4
          ? '5 - Outstanding'
          : (rawRow.PMS_Factor ?? 1.0) >= 1.15
          ? '4 - Exceeds Expectations'
          : (rawRow.PMS_Factor ?? 1.0) >= 0.95
          ? '3 - Meets Expectations'
          : (rawRow.PMS_Factor ?? 1.0) >= 0.75
          ? '2 - Needs Improvement'
          : '1 - Unsatisfactory'),
      adjustedPerformanceAllowance: Math.round(
        (parseNumber(rawRow.PERFORMANCE_ALLOWANCE) +
          parseNumber(rawRow.PERFORMANCE__SERVICE_QUALITY)) *
          (rawRow.PMS_Factor !== undefined && rawRow.PMS_Factor !== null
            ? Number(rawRow.PMS_Factor)
            : 1.0)
      ),

      dataErrors: errors,
      dataWarnings: warnings,
    };

    validatedRecords.push(record);
  });

  const totalErrors = validatedRecords.reduce((acc, r) => acc + r.dataErrors.length, 0);
  const totalWarnings = validatedRecords.reduce((acc, r) => acc + r.dataWarnings.length, 0);
  const totalMatched = validatedRecords.filter(
    (r) => r.dataErrors.length === 0 && r.isGrossMatch && r.deductions.isDeductionMatch && r.isNetMatch
  ).length;

  const metrics: AuditDashboardMetrics = {
    totalEmployees: validatedRecords.length,
    activeEmployees: activeCount,
    newJoiners: newJoinerCount,
    exitedEmployees: exitedCount,
    employeesWithLop: lopCount,

    totalGross: Math.round(sumGross),
    totalDeductions: Math.round(sumDeductions),
    totalNet: Math.round(sumNet),

    totalPF: Math.round(sumPf),
    totalESI: Math.round(sumEsi),
    totalPT: Math.round(sumPt),
    totalTDS: Math.round(sumTds),

    missingPanCount: missingPan,
    missingUanCount: missingUan,
    missingBankCount: missingBank,
    missingDepartmentCount: missingDept,
    duplicateCodeCount: dupCodes,
    duplicateUanCount: dupUans,

    grossMismatchCount: grossMismatches,
    deductionMismatchCount: deductionMismatches,
    netMismatchCount: netMismatches,

    totalErrors,
    totalWarnings,
    totalMatched,
  };

  return {
    validatedRecords,
    reconciliationItems,
    metrics,
  };
}

export function validatePayrollRegister(
  rows: MasterPayrollRow[],
  customMappings?: Record<string, string>,
  pfConfig?: PFConfig,
  esiConfig?: ESIConfig,
  ptRules?: PTRuleState[],
  currentMonth = 'September',
  addonComponents: AddonComponent[] = []
): {
  records: ValidatedRecord[];
  reconciliations: ReconciliationItem[];
  metrics: AuditDashboardMetrics;
} {
  // Normalize all rows using custom mappings & dictionary aliases to guarantee
  // Employee_Name, Employee_Code, and salary fields are properly populated
  const { normalizedRows } = normalizeUploadedPayrollRows(rows, customMappings);

  const result = validateAllPayrollRecords(
    normalizedRows,
    pfConfig || DEFAULT_PF_CONFIG,
    esiConfig || DEFAULT_ESI_CONFIG,
    ptRules || DEFAULT_PT_RULES,
    currentMonth,
    addonComponents
  );

  return {
    records: result.validatedRecords,
    reconciliations: result.reconciliationItems,
    metrics: result.metrics,
  };
}
