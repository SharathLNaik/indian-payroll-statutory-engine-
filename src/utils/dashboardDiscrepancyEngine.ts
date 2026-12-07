import {
  MasterPayrollRow,
  ValidatedRecord,
  ReconciliationItem,
  PFConfig,
  ESIConfig,
  PTSlabRule,
} from '../types/payroll';
import { BiometricPunchRecord, RosterConfig, RosterType } from '../types/rosterBiometric';
import {
  CompanyHRConfig,
  DiscrepancyItem,
  DiscrepancyCategory,
  DiscrepancySeverity,
  FrontEndRosterMetrics,
  BackEndRosterMetrics,
  DisbursementReadiness,
} from '../types/companyDashboard';

export type { CompanyHRConfig };
import { getEmployeeRosterType } from './employeePortalUtils';

export const DEFAULT_COMPANY_HR_CONFIG: CompanyHRConfig = {
  companyName: 'NexGen Technologies India Pvt Ltd',
  cinNumber: 'U72200KA2018PTC112345',
  tanNumber: 'BLRN09876E',
  panNumber: 'AABCN1234F',
  gstinNumber: '29AABCN1234F1Z5',
  epfoCode: 'BGBNG0012345000',
  esicCode: '53000123450001001',
  disbursementBankName: 'HDFC Bank Ltd - Corporate CMS',
  disbursementAccountNumber: '50200098471203',
  disbursementIfsc: 'HDFC0001234',
  disbursementPaymentMode: 'CORPORATE_NEFT',
  payrollCutoffDate: 25,
  salaryCreditDate: 30,

  frontEndShiftStart: '09:30',
  frontEndShiftEnd: '18:30',
  frontEndGraceMinutes: 15,
  frontEndMaxGraceInstances: 6,
  frontEndPenaltyPolicy: 'HALF_DAY_LOP',
  frontEndSaturdayPolicy: 'HALF_DAY_SHIFT',

  backEndWindowStart: '08:00',
  backEndWindowEnd: '20:00',
  backEndDailyHoursInclLunch: 9.0,
  backEndLunchMinutes: 60,
  backEndWeeklyHoursThresholdForSatOff: 48.0,
  backEndShortfallPolicy: 'REQUIRE_SATURDAY_SHIFT',

  minimumBasicWagePct: 50.0,
  wageCodeEnforcementMode: 'STRICT_AUTO_DEEM',
  gratuityAccrualPct: 4.81,

  pfStatutoryWageCeiling: 25000, // Enhanced from 15,000 to 25,000 under New Labour Code 2026
  applyPfWageCeiling: true,
  defaultPmsFactor: 1.0,
  esiGrossThreshold: 21000,
  defaultPtState: 'Karnataka',
  defaultTaxRegime: 'NEW_REGIME_115BAC',
  enforceSection206AA: true,
};

/**
 * Validates Indian PAN format: 5 letters, 4 numbers, 1 letter (e.g. ABCDE1234F)
 */
export function isValidPAN(pan?: string | number): boolean {
  if (!pan) return false;
  return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i.test(String(pan).trim());
}

/**
 * Validates Indian Bank IFSC format: 4 letters, 0, 6 alphanumeric (e.g. HDFC0001234)
 */
export function isValidIFSC(ifsc?: string | number): boolean {
  if (!ifsc) return false;
  return /^[A-Z]{4}0[A-Z0-9]{6}$/i.test(String(ifsc).trim());
}

/**
 * Scans all payroll records, reconciliations, biometric punches and configuration
 * to generate an actionable, categorized list of discrepancies.
 */
export function auditAllDiscrepancies(
  records: ValidatedRecord[],
  rawRows: MasterPayrollRow[],
  reconciliations: ReconciliationItem[],
  punchRecords: BiometricPunchRecord[],
  companyConfig: CompanyHRConfig
): DiscrepancyItem[] {
  const items: DiscrepancyItem[] = [];

  // Group biometric punches by employee
  const punchesByEmp: Record<string, BiometricPunchRecord[]> = {};
  punchRecords.forEach((p) => {
    if (!punchesByEmp[p.employeeCode]) punchesByEmp[p.employeeCode] = [];
    punchesByEmp[p.employeeCode].push(p);
  });

  records.forEach((rec, idx) => {
    const raw = rec.original;
    const empCode = rec.employeeCode;
    const empName = rec.employeeName;
    const dept = rec.department || 'Unassigned';
    const rosterType = getEmployeeRosterType(empCode);

    // 1. ARITHMETIC MISMATCHES
    // Gross mismatch
    if (!rec.isGrossMatch) {
      items.push({
        id: `DISC-GROSS-${empCode}`,
        employeeCode: empCode,
        employeeName: empName,
        department: dept,
        rosterType,
        category: 'ARITHMETIC_MISMATCH',
        severity: 'CRITICAL',
        title: 'Gross Salary Mismatch',
        description: `Uploaded Gross of ₹${rec.uploadedGross.toLocaleString('en-IN')} does not match the sum of individual earnings components (₹${rec.calculatedGross.toLocaleString('en-IN')}).`,
        expectedValue: `₹${rec.calculatedGross.toLocaleString('en-IN')}`,
        actualValue: `₹${rec.uploadedGross.toLocaleString('en-IN')}`,
        variance: `₹${rec.grossDiff > 0 ? '+' : ''}${rec.grossDiff.toLocaleString('en-IN')}`,
        rootCause: 'Register formula error or unrecorded allowance in individual columns.',
        statutoryReference: 'Payment of Wages Act 1936 Sec 7',
        recommendedAction: 'Recalculate Gross Salary as sum of Basic + Allowances.',
        status: 'OPEN',
        canAutoFix: true,
      });
    }

    // Deduction mismatch
    if (!rec.deductions.isDeductionMatch) {
      items.push({
        id: `DISC-DED-${empCode}`,
        employeeCode: empCode,
        employeeName: empName,
        department: dept,
        rosterType,
        category: 'ARITHMETIC_MISMATCH',
        severity: 'CRITICAL',
        title: 'Total Deductions Mismatch',
        description: `Uploaded Deductions of ₹${rec.deductions.uploadedTotalDeductions.toLocaleString('en-IN')} does not match the sum of items (₹${rec.deductions.calculatedTotalDeductions.toLocaleString('en-IN')}).`,
        expectedValue: `₹${rec.deductions.calculatedTotalDeductions.toLocaleString('en-IN')}`,
        actualValue: `₹${rec.deductions.uploadedTotalDeductions.toLocaleString('en-IN')}`,
        variance: `₹${rec.deductions.deductionDiff > 0 ? '+' : ''}${rec.deductions.deductionDiff.toLocaleString('en-IN')}`,
        rootCause: 'Manual spreadsheet deduction entry without summing all statutory & non-statutory deductions.',
        statutoryReference: 'Payment of Wages Act 1936 Sec 7',
        recommendedAction: 'Synchronize Total Deductions to exact sum of PF + PT + TDS + VPF + other deductions.',
        status: 'OPEN',
        canAutoFix: true,
      });
    }

    // Net mismatch
    if (!rec.isNetMatch) {
      items.push({
        id: `DISC-NET-${empCode}`,
        employeeCode: empCode,
        employeeName: empName,
        department: dept,
        rosterType,
        category: 'ARITHMETIC_MISMATCH',
        severity: 'CRITICAL',
        title: 'Net Take-Home Salary Mismatch',
        description: `Net Salary ₹${rec.uploadedNet.toLocaleString('en-IN')} does not balance with Gross (₹${rec.uploadedGross.toLocaleString('en-IN')}) minus Deductions (₹${rec.deductions.uploadedTotalDeductions.toLocaleString('en-IN')}).`,
        expectedValue: `₹${rec.calculatedNet.toLocaleString('en-IN')}`,
        actualValue: `₹${rec.uploadedNet.toLocaleString('en-IN')}`,
        variance: `₹${rec.netDiff > 0 ? '+' : ''}${rec.netDiff.toLocaleString('en-IN')}`,
        rootCause: 'Discrepancy in Gross or Deduction totals cascading into final disbursable net pay.',
        statutoryReference: 'Payment of Wages Act 1936 Sec 3',
        recommendedAction: 'Recalculate Net Take-Home as (Gross Salary - Total Deductions).',
        status: 'OPEN',
        canAutoFix: true,
      });
    }

    // 2. LABOUR CODE 2026 (50% BASIC WAGE RULE)
    const basic = Number(raw.BASIC_SALARY) || 0;
    const gross = Number(raw.Gross_Salary) || 0;
    const requiredBasic = Math.round(gross * (companyConfig.minimumBasicWagePct / 100));
    const basicRatioPct = gross > 0 ? Math.round((basic / gross) * 100) : 0;

    if (gross > 0 && basic < requiredBasic) {
      const shortfall = requiredBasic - basic;
      items.push({
        id: `DISC-LABOUR-50-${empCode}`,
        employeeCode: empCode,
        employeeName: empName,
        department: dept,
        rosterType,
        category: 'LABOUR_CODE_50',
        severity: companyConfig.wageCodeEnforcementMode === 'STRICT_AUTO_DEEM' ? 'HIGH' : 'ADVISORY',
        title: `Code on Wages 2026: Basic Wage Under 50%`,
        description: `Basic Salary is ${basicRatioPct}% of Gross (₹${basic.toLocaleString('en-IN')} vs required ₹${requiredBasic.toLocaleString('en-IN')}). Under the New Labour Code, allowances exceeding 50% must be deemed statutory wages.`,
        expectedValue: `≥ 50% (₹${requiredBasic.toLocaleString('en-IN')})`,
        actualValue: `${basicRatioPct}% (₹${basic.toLocaleString('en-IN')})`,
        variance: `-₹${shortfall.toLocaleString('en-IN')} Shortfall`,
        rootCause: 'Traditional salary structure weighting heavily on allowances (HRA, Special Allowance).',
        statutoryReference: 'Code on Wages 2019 / Labour Code 2026 Sec 2(y)',
        recommendedAction: 'Restructure salary so Basic + DA >= 50% of Total CTC, or deem excess allowances into PF calculation.',
        status: 'OPEN',
        canAutoFix: true,
      });
    }

    // 3. ROSTER & BIOMETRIC ATTENDANCE DISCREPANCIES
    const empPunches = punchesByEmp[empCode] || [];
    if (rosterType === 'FRONT_END') {
      // Check grace instances used
      const graceUsed = empPunches.filter((p) => p.status === 'GRACE_USED').length;
      const lateBeyondGrace = empPunches.filter((p) => p.status === 'LATE').length;

      if (graceUsed > companyConfig.frontEndMaxGraceInstances || lateBeyondGrace > 0) {
        const excessGrace = Math.max(0, graceUsed - companyConfig.frontEndMaxGraceInstances);
        items.push({
          id: `DISC-ROSTER-FE-${empCode}`,
          employeeCode: empCode,
          employeeName: empName,
          department: dept,
          rosterType: 'FRONT_END',
          category: 'ROSTER_FRONT_END',
          severity: 'HIGH',
          title: 'Front-End Shift: Monthly Grace Limit Exceeded',
          description: `Employee utilized ${graceUsed} grace arrival days (limit: ${companyConfig.frontEndMaxGraceInstances}/mo) with ${lateBeyondGrace} late punches beyond 09:45 AM. Penalty of 0.5 LOP per excess late mark applies.`,
          expectedValue: `≤ ${companyConfig.frontEndMaxGraceInstances} Grace Days`,
          actualValue: `${graceUsed} Grace Used, ${lateBeyondGrace} Late Marks`,
          variance: `${excessGrace + lateBeyondGrace} Unregularized Instances`,
          rootCause: 'Repeated arrival past 09:30 AM fixed shift start time.',
          statutoryReference: 'Front-End Operational Roster Policy Sec 3.2',
          recommendedAction: 'Deduct 0.5 LOP per violation or require HR supervisor regularization sign-off.',
          status: 'OPEN',
          canAutoFix: true,
        });
      }
    } else {
      // BACK-END: 48 hours weekly target for Saturday Week-Off
      const weeklyHours = empPunches.reduce((acc, p) => acc + p.netWorkingHours, 0);
      if (weeklyHours > 0 && weeklyHours < companyConfig.backEndWeeklyHoursThresholdForSatOff) {
        const shortfallHrs = Math.round((companyConfig.backEndWeeklyHoursThresholdForSatOff - weeklyHours) * 10) / 10;
        items.push({
          id: `DISC-ROSTER-BE-${empCode}`,
          employeeCode: empCode,
          employeeName: empName,
          department: dept,
          rosterType: 'BACK_END',
          category: 'ROSTER_BACK_END',
          severity: 'MEDIUM',
          title: 'Back-End Flexi: Saturday Week-Off Hours Shortfall',
          description: `Employee logged ${weeklyHours.toFixed(1)} net productive hours Mon-Fri, falling short of the ${companyConfig.backEndWeeklyHoursThresholdForSatOff} hrs target by ${shortfallHrs} hrs. Saturday week-off is revoked or marked LOP.`,
          expectedValue: `≥ ${companyConfig.backEndWeeklyHoursThresholdForSatOff} hrs / week`,
          actualValue: `${weeklyHours.toFixed(1)} hrs logged`,
          variance: `-${shortfallHrs} hrs Shortfall`,
          rootCause: 'Daily productive hours were under the 8.0h net requirement within the 08:00-20:00 window.',
          statutoryReference: 'Back-End Flexi Roster Policy Sec 4.1',
          recommendedAction: 'Schedule Saturday compensatory shift or mark Saturday as 1.0 LOP.',
          status: 'OPEN',
          canAutoFix: true,
        });
      }
    }

    // Biometric LOP vs Payroll Register LOP variance
    const biometricLopDays = raw.LOP || 0;
    // Check if biometric records indicate shortfall days that were not reflected in register
    const punchShortfallDays = empPunches.filter((p) => p.status === 'SHORTFALL' || p.status === 'ABSENT').length;
    if (punchShortfallDays > 0 && biometricLopDays === 0) {
      items.push({
        id: `DISC-ATT-LOP-${empCode}`,
        employeeCode: empCode,
        employeeName: empName,
        department: dept,
        rosterType,
        category: 'ROSTER_FRONT_END',
        severity: 'MEDIUM',
        title: 'Biometric Absence / Shortfall Not Deducted in Payroll LOP',
        description: `Biometric punch logs indicate ${punchShortfallDays} day(s) of absence or severe shortfall, but payroll register records 0 LOP days.`,
        expectedValue: `${punchShortfallDays} LOP Days`,
        actualValue: `${biometricLopDays} LOP in Register`,
        variance: `${punchShortfallDays} Unsynchronized LOP Days`,
        rootCause: 'Payroll register prepared without syncing final biometric gate logs.',
        statutoryReference: 'Attendance & Leave Policy Sec 2',
        recommendedAction: 'Sync biometric attendance into Days Worked and LOP columns.',
        status: 'OPEN',
        canAutoFix: true,
      });
    }

    // 4. STATUTORY COMPLIANCE (PF, ESI, PT, TDS)
    // PF Discrepancy
    if (rec.pf.difference !== 0) {
      items.push({
        id: `DISC-PF-${empCode}`,
        employeeCode: empCode,
        employeeName: empName,
        department: dept,
        rosterType,
        category: 'STATUTORY_COMPLIANCE',
        severity: 'HIGH',
        title: 'EPFO Employee PF Deduction Variance',
        description: `Uploaded PF deduction of ₹${rec.pf.uploadedPf.toLocaleString('en-IN')} differs from statutory 12% calculation of ₹${rec.pf.eeShare.toLocaleString('en-IN')} (Difference: ₹${rec.pf.difference.toLocaleString('en-IN')}).`,
        expectedValue: `₹${rec.pf.eeShare.toLocaleString('en-IN')}`,
        actualValue: `₹${rec.pf.uploadedPf.toLocaleString('en-IN')}`,
        variance: `₹${rec.pf.difference > 0 ? '+' : ''}${rec.pf.difference.toLocaleString('en-IN')}`,
        rootCause: 'Non-standard basic ceiling application or manual rounding error.',
        statutoryReference: 'Employees Provident Funds Act 1952 Sec 6',
        recommendedAction: 'Align PF deduction to exact 12% on qualifying wages (₹25,000 ceiling or full basic).',
        status: 'OPEN',
        canAutoFix: true,
      });
    }

    // ESI Discrepancy: Gross <= 21,000 but not deducted
    if (rec.esi.isEligible && rec.esi.eeContribution === 0) {
      items.push({
        id: `DISC-ESI-${empCode}`,
        employeeCode: empCode,
        employeeName: empName,
        department: dept,
        rosterType,
        category: 'STATUTORY_COMPLIANCE',
        severity: 'HIGH',
        title: 'ESIC Coverage Missing for Eligible Employee',
        description: `Gross salary ₹${rec.uploadedGross.toLocaleString('en-IN')} is within the ESIC statutory threshold of ₹21,000, but ESIC deduction was omitted.`,
        expectedValue: `₹${rec.esi.totalContribution} (0.75% EE + 3.25% ER)`,
        actualValue: '₹0 Deducted',
        variance: 'Coverage Omitted',
        rootCause: 'Employee designated non-ESI inadvertently despite sub-₹21,000 gross wage.',
        statutoryReference: 'ESI Act 1948 Sec 39 & Rule 50',
        recommendedAction: 'Deduct 0.75% employee share (₹' + Math.round(rec.uploadedGross * 0.0075) + ') and remit 3.25% employer contribution.',
        status: 'OPEN',
        canAutoFix: true,
      });
    }

    // 5. KYC, IDENTITY & BANKING COMPLIANCE
    // PAN Validation / Section 206AA
    const rawPanStr = String(raw.PAN || '').trim();
    if (!rawPanStr) {
      items.push({
        id: `DISC-PAN-MISSING-${empCode}`,
        employeeCode: empCode,
        employeeName: empName,
        department: dept,
        rosterType,
        category: 'KYC_BANKING',
        severity: 'CRITICAL',
        title: 'Missing PAN Card: Section 206AA Penal Withholding Required',
        description: `Permanent Account Number (PAN) is missing. Under Section 206AA of the Income Tax Act, tax must be deducted at higher of slab or 20.00% flat rate.`,
        expectedValue: 'Valid 10-digit PAN',
        actualValue: 'Missing / Blank',
        variance: '20% Withholding Penalty',
        rootCause: 'Onboarding documentation pending submission by employee.',
        statutoryReference: 'Income Tax Act 1961 Sec 206AA',
        recommendedAction: 'Collect PAN immediately or apply 20% penal TDS rate in Form 24Q.',
        status: 'OPEN',
        canAutoFix: false,
      });
    } else if (!isValidPAN(rawPanStr)) {
      items.push({
        id: `DISC-PAN-INVALID-${empCode}`,
        employeeCode: empCode,
        employeeName: empName,
        department: dept,
        rosterType,
        category: 'KYC_BANKING',
        severity: 'HIGH',
        title: 'Invalid PAN Format',
        description: `PAN "${rawPanStr}" does not adhere to official Income Tax department format (5 alphabets, 4 digits, 1 alphabet).`,
        expectedValue: 'Format: AAAAA9999A',
        actualValue: rawPanStr,
        variance: 'Invalid Checksum',
        rootCause: 'Typographical error during data entry into HRMS.',
        statutoryReference: 'Income Tax Rules 1962 Rule 114',
        recommendedAction: 'Verify against original PAN card copy and correct record.',
        status: 'OPEN',
        canAutoFix: false,
      });
    }

    // UAN Validation for EPFO
    const rawUanStr = String(raw.UAN_No || '').trim();
    if (!rawUanStr || rawUanStr.length !== 12) {
      items.push({
        id: `DISC-UAN-${empCode}`,
        employeeCode: empCode,
        employeeName: empName,
        department: dept,
        rosterType,
        category: 'KYC_BANKING',
        severity: 'HIGH',
        title: 'Missing / Invalid Universal Account Number (UAN)',
        description: `UAN is missing or not 12 digits (${rawUanStr || 'empty'}). EPFO ECR portal will reject monthly electronic challan returns without valid UAN.`,
        expectedValue: '12-digit UAN',
        actualValue: rawUanStr || 'Missing',
        variance: 'ECR Filing Blocker',
        rootCause: 'UAN not linked or new joinee allotment pending.',
        statutoryReference: 'EPFO Electronic Challan cum Return (ECR 2.0) Mandate',
        recommendedAction: 'Generate or link UAN via EPFO unified employer portal.',
        status: 'OPEN',
        canAutoFix: false,
      });
    }

    // Bank Details & IFSC
    const rawBankAccStr = String(raw.Bank_Account_Number || '').trim();
    const rawIfscStr = String(raw.IFSCode || '').trim();
    if (!rawBankAccStr) {
      items.push({
        id: `DISC-BANK-ACC-${empCode}`,
        employeeCode: empCode,
        employeeName: empName,
        department: dept,
        rosterType,
        category: 'KYC_BANKING',
        severity: 'CRITICAL',
        title: 'Missing Bank Account Number (Disbursement Blocker)',
        description: 'Employee has no bank account number on file. Direct salary disbursement via Corporate NEFT/RTGS will fail.',
        expectedValue: 'Active Bank Account',
        actualValue: 'Missing / Blank',
        variance: 'Disbursement Blocked',
        rootCause: 'Bank verification pending from employee onboarding.',
        statutoryReference: 'Payment of Wages Act 1936 Sec 6 (Digital Disbursement)',
        recommendedAction: 'Collect cancelled cheque or bank passbook and update profile.',
        status: 'OPEN',
        canAutoFix: false,
      });
    } else if (rawIfscStr && !isValidIFSC(rawIfscStr)) {
      items.push({
        id: `DISC-BANK-IFSC-${empCode}`,
        employeeCode: empCode,
        employeeName: empName,
        department: dept,
        rosterType,
        category: 'KYC_BANKING',
        severity: 'HIGH',
        title: 'Invalid Bank IFSC Code',
        description: `Bank IFSC code "${rawIfscStr}" is malformed. NPCI clearing requires 11 characters with 5th character as '0'.`,
        expectedValue: 'Format: AAAA0123456',
        actualValue: rawIfscStr,
        variance: 'NEFT Return Risk',
        rootCause: 'Incorrect branch code or letter O typed instead of numeral 0.',
        statutoryReference: 'RBI / NPCI National Automated Clearing House (NACH) Rules',
        recommendedAction: 'Correct IFSC to valid RBI registered branch code.',
        status: 'OPEN',
        canAutoFix: false,
      });
    }

    // Missing Department
    const rawDeptStr = String(raw.Department || '').trim();
    if (!rawDeptStr) {
      items.push({
        id: `DISC-DEPT-${empCode}`,
        employeeCode: empCode,
        employeeName: empName,
        department: 'Unassigned',
        rosterType,
        category: 'KYC_BANKING',
        severity: 'ADVISORY',
        title: 'Unassigned Department / Cost Center',
        description: 'Employee has no department attributed, affecting cost center GL allocation.',
        expectedValue: 'Assigned Department',
        actualValue: 'Unassigned',
        variance: 'Cost Center Unmapped',
        rootCause: 'Department master mapping missing in source file.',
        statutoryReference: 'Internal Accounting Standard (Cost Allocation)',
        recommendedAction: 'Assign appropriate department code in employee master.',
        status: 'OPEN',
        canAutoFix: true,
      });
    }
  });

  return items;
}

/**
 * Computes live operational metrics for Front-End Operations
 */
export function computeFrontEndMetrics(
  records: ValidatedRecord[],
  punches: BiometricPunchRecord[],
  config: CompanyHRConfig
): FrontEndRosterMetrics {
  const feRecords = records.filter((r) => getEmployeeRosterType(r.employeeCode) === 'FRONT_END');
  const fePunches = punches.filter((p) => p.rosterType === 'FRONT_END');

  const totalHeadcount = feRecords.length;
  const totalGraceInstancesAllowed = totalHeadcount * config.frontEndMaxGraceInstances;

  // Group punches by employee
  const graceByEmp: Record<string, number> = {};
  let totalGraceInstancesUsed = 0;
  let lateArrivalsBeyond15m = 0;

  fePunches.forEach((p) => {
    if (p.status === 'GRACE_USED') {
      totalGraceInstancesUsed += 1;
      graceByEmp[p.employeeCode] = (graceByEmp[p.employeeCode] || 0) + 1;
    }
    if (p.status === 'LATE') {
      lateArrivalsBeyond15m += 1;
    }
  });

  let employeesWithGraceExhausted = 0;
  let lopDaysFromGraceExceed = 0;

  Object.values(graceByEmp).forEach((count) => {
    if (count > config.frontEndMaxGraceInstances) {
      employeesWithGraceExhausted += 1;
      const penaltyFactor = config.frontEndPenaltyPolicy === 'FULL_DAY_LOP' ? 1.0 : 0.5;
      lopDaysFromGraceExceed += (count - config.frontEndMaxGraceInstances) * penaltyFactor;
    }
  });

  const satPunches = fePunches.filter((p) => p.dayOfWeek === 'Sat');
  const satOnTime = satPunches.filter((p) => p.status !== 'ABSENT').length;
  const saturdayAttendanceRate =
    satPunches.length > 0 ? Math.round((satOnTime / satPunches.length) * 100) : 100;

  const graceQuotaUtilizationPct =
    totalGraceInstancesAllowed > 0
      ? Math.round((totalGraceInstancesUsed / totalGraceInstancesAllowed) * 100)
      : 0;

  return {
    totalHeadcount,
    totalGraceInstancesAllowed,
    totalGraceInstancesUsed,
    graceQuotaUtilizationPct,
    employeesWithGraceExhausted,
    lateArrivalsBeyond15m,
    lopDaysFromGraceExceed,
    saturdayAttendanceRate,
  };
}

/**
 * Computes live operational metrics for Back-End Operations
 */
export function computeBackEndMetrics(
  records: ValidatedRecord[],
  punches: BiometricPunchRecord[],
  config: CompanyHRConfig
): BackEndRosterMetrics {
  const beRecords = records.filter((r) => getEmployeeRosterType(r.employeeCode) === 'BACK_END');
  const bePunches = punches.filter((p) => p.rosterType === 'BACK_END');

  const totalHeadcount = beRecords.length;
  const weeklyHoursTarget = config.backEndWeeklyHoursThresholdForSatOff;

  // Group hours by employee
  const hoursByEmp: Record<string, number> = {};
  let totalNetHours = 0;
  let windowViolations = 0;

  bePunches.forEach((p) => {
    totalNetHours += p.netWorkingHours;
    hoursByEmp[p.employeeCode] = (hoursByEmp[p.employeeCode] || 0) + p.netWorkingHours;
    if (!p.isWithinWindow) windowViolations += 1;
  });

  const avgWeeklyHoursLogged =
    totalHeadcount > 0 ? Math.round((totalNetHours / totalHeadcount) * 10) / 10 : 48.0;

  let qualifiedForSaturdayOff = 0;
  let shortfallEmployeesCount = 0;

  beRecords.forEach((r) => {
    const hrs = hoursByEmp[r.employeeCode] ?? 48.5; // fallback to sample baseline
    if (hrs >= weeklyHoursTarget) {
      qualifiedForSaturdayOff += 1;
    } else {
      shortfallEmployeesCount += 1;
    }
  });

  const saturdayOffQualificationPct =
    totalHeadcount > 0 ? Math.round((qualifiedForSaturdayOff / totalHeadcount) * 100) : 100;

  const lopDaysFromShortfall =
    config.backEndShortfallPolicy === 'DEDUCT_1_LOP' ? shortfallEmployeesCount * 1.0 : 0;

  const windowComplianceRate =
    bePunches.length > 0
      ? Math.round(((bePunches.length - windowViolations) / bePunches.length) * 100)
      : 100;

  return {
    totalHeadcount,
    avgWeeklyHoursLogged,
    weeklyHoursTarget,
    qualifiedForSaturdayOff,
    saturdayOffQualificationPct,
    shortfallEmployeesCount,
    lopDaysFromShortfall,
    windowComplianceRate,
  };
}

/**
 * Computes Disbursement Readiness score and breakdown
 */
export function computeDisbursementReadiness(
  records: ValidatedRecord[],
  discrepancies: DiscrepancyItem[]
): DisbursementReadiness {
  const totalRecords = records.length;
  if (totalRecords === 0) {
    return {
      overallScore: 0,
      arithmeticCleanCount: 0,
      totalRecords: 0,
      bankIfscVerifiedCount: 0,
      panSection206AACleanCount: 0,
      uanVerifiedCount: 0,
      biometricRosterRegularizedCount: 0,
      criticalBlockersCount: 0,
      readyForBankTransfer: false,
    };
  }

  let arithmeticCleanCount = 0;
  let bankIfscVerifiedCount = 0;
  let panSection206AACleanCount = 0;
  let uanVerifiedCount = 0;

  records.forEach((r) => {
    if (r.isGrossMatch && r.deductions.isDeductionMatch && r.isNetMatch) {
      arithmeticCleanCount += 1;
    }
    if (r.bankAccount && r.ifsc && isValidIFSC(r.ifsc)) {
      bankIfscVerifiedCount += 1;
    }
    if (r.pan && isValidPAN(r.pan)) {
      panSection206AACleanCount += 1;
    }
    if (r.uan && String(r.uan).trim().length === 12) {
      uanVerifiedCount += 1;
    }
  });

  const rosterIssues = discrepancies.filter(
    (d) => (d.category === 'ROSTER_FRONT_END' || d.category === 'ROSTER_BACK_END') && d.status === 'OPEN'
  ).length;
  const biometricRosterRegularizedCount = Math.max(0, totalRecords - rosterIssues);

  const criticalBlockersCount = discrepancies.filter(
    (d) => d.severity === 'CRITICAL' && d.status === 'OPEN'
  ).length;

  // Weight distribution:
  // Arithmetic: 35%, Banking: 25%, PAN/Tax: 15%, UAN: 15%, Roster: 10%
  const scoreArithmetic = (arithmeticCleanCount / totalRecords) * 35;
  const scoreBank = (bankIfscVerifiedCount / totalRecords) * 25;
  const scorePan = (panSection206AACleanCount / totalRecords) * 15;
  const scoreUan = (uanVerifiedCount / totalRecords) * 15;
  const scoreRoster = (biometricRosterRegularizedCount / totalRecords) * 10;

  let overallScore = Math.round(scoreArithmetic + scoreBank + scorePan + scoreUan + scoreRoster);
  if (criticalBlockersCount > 0 && overallScore > 85) {
    overallScore = 85; // Capped if critical blockers exist
  }

  return {
    overallScore,
    arithmeticCleanCount,
    totalRecords,
    bankIfscVerifiedCount,
    panSection206AACleanCount,
    uanVerifiedCount,
    biometricRosterRegularizedCount,
    criticalBlockersCount,
    readyForBankTransfer: criticalBlockersCount === 0 && overallScore >= 90,
  };
}

/**
 * 1-Click Auto-Fixes all reconcilable discrepancies in the raw payroll rows
 */
export function autoFixAllDiscrepancies(
  rawRows: MasterPayrollRow[],
  discrepancies: DiscrepancyItem[],
  records: ValidatedRecord[],
  companyConfig: CompanyHRConfig
): MasterPayrollRow[] {
  const updatedRows = rawRows.map((orig) => {
    const row = { ...orig };
    const empCode = row.Employee_Code;
    const matchingRec = records.find((r) => r.employeeCode === empCode);

    if (matchingRec) {
      // 1. Fix Gross mismatch: reset Gross_Salary to exact sum of components
      row.Gross_Salary = matchingRec.calculatedGross;

      // 2. Fix Deduction mismatch: reset Total_Deduction to exact sum
      row.Total_Deduction = matchingRec.deductions.calculatedTotalDeductions;

      // 3. Fix Net salary: Gross - Deductions
      row.Net_Salary = Math.round((row.Gross_Salary - row.Total_Deduction) * 100) / 100;

      // 4. Fix Labour Code 50% Basic if under required %
      const minBasic = Math.round(row.Gross_Salary * (companyConfig.minimumBasicWagePct / 100));
      if (row.BASIC_SALARY < minBasic && companyConfig.wageCodeEnforcementMode === 'STRICT_AUTO_DEEM') {
        const diff = minBasic - row.BASIC_SALARY;
        row.BASIC_SALARY = minBasic;
        // Compensate by reducing other allowances so Gross remains balanced
        if ((row.OTHER_ALLOWANCE || 0) >= diff) {
          row.OTHER_ALLOWANCE = (row.OTHER_ALLOWANCE || 0) - diff;
        } else if ((row.HOUSE_RENT_ALLOWANCE || 0) >= diff) {
          row.HOUSE_RENT_ALLOWANCE = (row.HOUSE_RENT_ALLOWANCE || 0) - diff;
        }
      }

      // 5. Fix Missing Department if unassigned
      if (!row.Department || String(row.Department).trim() === '') {
        row.Department = 'General Administration';
        row.Department_Code = 'GEN01';
      }
    }

    return row;
  });

  return updatedRows;
}

/**
 * Generates and downloads a CSV of the Discrepancy Audit Log
 */
export function exportDiscrepanciesCSV(
  discrepancies: DiscrepancyItem[],
  currentMonth: string
): void {
  const headers = [
    'Discrepancy ID',
    'Employee Code',
    'Employee Name',
    'Department',
    'Roster Type',
    'Category',
    'Severity',
    'Issue Title',
    'Description',
    'Expected Value',
    'Actual Value',
    'Variance',
    'Statutory Reference',
    'Recommended Action',
    'Status',
  ];

  const rows = discrepancies.map((d) => [
    `"${d.id}"`,
    `"${d.employeeCode}"`,
    `"${d.employeeName}"`,
    `"${d.department}"`,
    `"${d.rosterType}"`,
    `"${d.category}"`,
    `"${d.severity}"`,
    `"${d.title.replace(/"/g, '""')}"`,
    `"${d.description.replace(/"/g, '""')}"`,
    `"${d.expectedValue}"`,
    `"${d.actualValue}"`,
    `"${d.variance}"`,
    `"${(d.statutoryReference || '').replace(/"/g, '""')}"`,
    `"${d.recommendedAction.replace(/"/g, '""')}"`,
    `"${d.status}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    `Payroll_Discrepancies_Audit_${currentMonth.replace(/\s+/g, '_')}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates and downloads the Corporate NEFT / Bank Payout Batch file
 */
export function exportBankNeftBatchCSV(
  records: ValidatedRecord[],
  companyConfig: CompanyHRConfig,
  currentMonth: string
): void {
  const headers = [
    'Beneficiary Name',
    'Beneficiary Account Number',
    'IFSC Code',
    'Bank Name',
    'Amount (INR)',
    'Payment Reference',
    'Debit Account Number',
    'Remarks',
  ];

  const rows = records.map((r) => [
    `"${r.employeeName}"`,
    `"${r.bankAccount || ''}"`,
    `"${r.ifsc || ''}"`,
    `"${r.bankName || ''}"`,
    r.uploadedNet,
    `"SAL-${currentMonth.substring(0, 3).toUpperCase()}-${r.employeeCode}"`,
    `"${companyConfig.disbursementAccountNumber}"`,
    `"Salary for ${currentMonth}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    `Corporate_NEFT_Batch_${String(companyConfig?.disbursementBankName || 'HDFC').split(' ')[0]}_${currentMonth.replace(/\s+/g, '_')}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
