import { MasterPayrollRow, ValidatedRecord } from '../types/payroll';
import { BiometricPunchRecord, RosterType } from '../types/rosterBiometric';
import { EmployeeProfile, EmployeeTaxDeclaration, TaxRegime } from '../types/auth';

/**
 * Converts a number to Indian Rupee Words format
 * e.g., 81240 => "Rupees Eighty-One Thousand Two Hundred and Forty Only"
 */
export function numberToIndianWords(num: number): string {
  if (num === 0) return 'Rupees Zero Only';

  const singleDigits = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const teens = [
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ];

  function convertBelowThousand(n: number): string {
    let str = '';
    if (n >= 100) {
      str += singleDigits[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }
    if (n >= 20) {
      str += tens[Math.floor(n / 10)] + ' ';
      n %= 10;
    } else if (n >= 10) {
      str += teens[n - 10] + ' ';
      return str.trim();
    }
    if (n > 0) {
      str += singleDigits[n] + ' ';
    }
    return str.trim();
  }

  let crore = Math.floor(num / 10000000);
  num %= 10000000;
  let lakh = Math.floor(num / 100000);
  num %= 100000;
  let thousand = Math.floor(num / 1000);
  num %= 1000;
  let remainder = Math.floor(num);

  let result = '';
  if (crore > 0) result += convertBelowThousand(crore) + ' Crore ';
  if (lakh > 0) result += convertBelowThousand(lakh) + ' Lakh ';
  if (thousand > 0) result += convertBelowThousand(thousand) + ' Thousand ';
  if (remainder > 0) result += convertBelowThousand(remainder) + ' ';

  return `Rupees ${result.trim()} Only`;
}

/**
 * Normalizes an employee code (handles EMP1001 <-> EMP001)
 */
export function normalizeEmpCode(code: string): string {
  if (!code) return '';
  const clean = code.trim().toUpperCase();
  if (clean.startsWith('EMP100')) {
    return 'EMP00' + clean.substring(6);
  }
  if (clean.startsWith('EMP10')) {
    return 'EMP0' + clean.substring(5);
  }
  return clean;
}

/**
 * Match a roster assignment for an employee
 */
export function getEmployeeRosterType(empCode: string): RosterType {
  const norm = normalizeEmpCode(empCode);
  const backEndCodes = ['EMP002', 'EMP004', 'EMP007', 'EMP009', 'EMP011'];
  if (backEndCodes.includes(norm)) {
    return 'BACK_END';
  }
  return 'FRONT_END';
}

/**
 * Creates an EmployeeProfile from a MasterPayrollRow
 */
export function createProfileFromPayrollRow(row: MasterPayrollRow): EmployeeProfile {
  const code = String(row?.Employee_Code || '');
  const rosterType = getEmployeeRosterType(code);

  const empName = String(row?.Employee_Name || 'Employee');
  const email = `${empName.toLowerCase().replace(/\s+/g, '.')}@nexgen-tech.in`;

  return {
    employeeCode: code,
    name: empName,
    email,
    department: row?.Department || 'Operations',
    designation: row?.Designation || 'Associate',
    avatar: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`,
    rosterType,
    pan: row?.PAN || '',
    uan: row?.UAN_No || '',
    bankAccount: row?.Bank_Account_Number || '',
    bankName: row?.Bank_name || '',
    ifsc: row?.IFSCode || '',
    doj: row?.Date_Of_Joining || '2022-06-01',
    dob: row?.Date_of_Birth || '1993-05-15',
    fatherName: row?.Father_Name || 'Guardian',
    grossSalary: Number(row?.Gross_Salary) || 0,
    basicSalary: Number(row?.BASIC_SALARY) || 0,
    netSalary: Number(row?.Net_Salary) || 0,
    location: row?.Location || 'Bengaluru HQ',
    company: row?.Company || 'NexGen Technologies India Pvt Ltd',
    grade: row?.Grade || 'L3 - Senior Professional',
    reportingManager: row?.Reporting_Manager || 'Vikram Malhotra (Director)',
    employmentStatus: row?.Status_Description || 'Confirmed / Full-Time',
    gender: row?.Gender || (empName.toLowerCase().includes('priya') || empName.toLowerCase().includes('sneha') || empName.toLowerCase().includes('ananya') ? 'Female' : 'Male'),
    phone: '+91 98765 ' + (String(row?.Employee_Code || '').replace(/\D/g, '').padEnd(5, '43210').slice(-5)),
    esicNo: (row as any)?.ESIC_No || (Number(row?.Gross_Salary || 0) <= 21000 ? '31009827360010999' : 'Exempt (> ₹21,000)'),
    ptState: (row as any)?.State || 'Karnataka',
  };
}

export interface TaxCalculationResult {
  regime: TaxRegime;
  annualGross: number;
  standardDeduction: number;
  hraExemption: number;
  section80C: number;
  section80D: number;
  section80CCD_NPS: number;
  totalExemptionsAndDeductions: number;
  taxableIncome: number;
  baseTax: number;
  rebate87A: number;
  taxAfterRebate: number;
  cess: number;
  totalAnnualTax: number;
  monthlyTdsEst: number;
  effectiveTaxRate: number;
  marginalRelief: number;
}

/**
 * Computes Tax under New Tax Regime (Section 115BAC) for FY 2026-27
 */
export function computeNewTaxRegime(annualGross: number): TaxCalculationResult {
  const standardDeduction = 75000;
  const taxableIncome = Math.max(0, annualGross - standardDeduction);

  let baseTax = 0;
  if (taxableIncome <= 300000) {
    baseTax = 0;
  } else if (taxableIncome <= 700000) {
    baseTax = (taxableIncome - 300000) * 0.05;
  } else if (taxableIncome <= 1000000) {
    baseTax = 400000 * 0.05 + (taxableIncome - 700000) * 0.1;
  } else if (taxableIncome <= 1200000) {
    baseTax = 400000 * 0.05 + 300000 * 0.1 + (taxableIncome - 1000000) * 0.15;
  } else if (taxableIncome <= 1500000) {
    baseTax =
      400000 * 0.05 +
      300000 * 0.1 +
      200000 * 0.15 +
      (taxableIncome - 1200000) * 0.2;
  } else {
    baseTax =
      400000 * 0.05 +
      300000 * 0.1 +
      200000 * 0.15 +
      300000 * 0.2 +
      (taxableIncome - 1500000) * 0.3;
  }

  // Rebate under section 87A for New Regime (up to 7 Lakhs taxable income, tax is 0)
  let rebate87A = 0;
  let taxAfterRebate = baseTax;
  if (taxableIncome <= 700000) {
    rebate87A = baseTax;
    taxAfterRebate = 0;
  }

  const cess = Math.round(taxAfterRebate * 0.04);
  const totalAnnualTax = taxAfterRebate + cess;
  const monthlyTdsEst = Math.round(totalAnnualTax / 12);
  const effectiveTaxRate = annualGross > 0 ? (totalAnnualTax / annualGross) * 100 : 0;

  return {
    regime: 'NEW_REGIME',
    annualGross,
    standardDeduction,
    hraExemption: 0,
    section80C: 0,
    section80D: 0,
    section80CCD_NPS: 0,
    totalExemptionsAndDeductions: standardDeduction,
    taxableIncome,
    baseTax: Math.round(baseTax),
    rebate87A: Math.round(rebate87A),
    taxAfterRebate: Math.round(taxAfterRebate),
    cess,
    totalAnnualTax,
    monthlyTdsEst,
    effectiveTaxRate: Math.round(effectiveTaxRate * 10) / 10,
    marginalRelief: 0,
  };
}

/**
 * Computes Tax under Old Tax Regime with Chapter VI-A deductions
 */
export function computeOldTaxRegime(
  annualGross: number,
  declaration: Partial<EmployeeTaxDeclaration> = {}
): TaxCalculationResult {
  const standardDeduction = 50000;
  const sec80C = Math.min(150000, (declaration.sec80C_PF || 0) + (declaration.sec80C_Other || 0));
  const sec80D = Math.min(25000, declaration.sec80D_Health || 0);
  const sec80CCD_NPS = Math.min(50000, declaration.sec80CCD_NPS || 0);
  const hraExemption = Math.min(
    annualGross * 0.4,
    Math.max(0, (declaration.hraRentPaidAnnual || 0) - annualGross * 0.1)
  );

  const totalExemptionsAndDeductions =
    standardDeduction + sec80C + sec80D + sec80CCD_NPS + hraExemption;
  const taxableIncome = Math.max(0, annualGross - totalExemptionsAndDeductions);

  let baseTax = 0;
  if (taxableIncome <= 250000) {
    baseTax = 0;
  } else if (taxableIncome <= 500000) {
    baseTax = (taxableIncome - 250000) * 0.05;
  } else if (taxableIncome <= 1000000) {
    baseTax = 250000 * 0.05 + (taxableIncome - 500000) * 0.2;
  } else {
    baseTax = 250000 * 0.05 + 500000 * 0.2 + (taxableIncome - 1000000) * 0.3;
  }

  // Rebate under section 87A for Old Regime (up to 5 Lakhs taxable income, tax is 0)
  let rebate87A = 0;
  let taxAfterRebate = baseTax;
  if (taxableIncome <= 500000) {
    rebate87A = baseTax;
    taxAfterRebate = 0;
  }

  const cess = Math.round(taxAfterRebate * 0.04);
  const totalAnnualTax = taxAfterRebate + cess;
  const monthlyTdsEst = Math.round(totalAnnualTax / 12);
  const effectiveTaxRate = annualGross > 0 ? (totalAnnualTax / annualGross) * 100 : 0;

  return {
    regime: 'OLD_REGIME',
    annualGross,
    standardDeduction,
    hraExemption: Math.round(hraExemption),
    section80C: sec80C,
    section80D: sec80D,
    section80CCD_NPS: sec80CCD_NPS,
    totalExemptionsAndDeductions: Math.round(totalExemptionsAndDeductions),
    taxableIncome,
    baseTax: Math.round(baseTax),
    rebate87A: Math.round(rebate87A),
    taxAfterRebate: Math.round(taxAfterRebate),
    cess,
    totalAnnualTax,
    monthlyTdsEst,
    effectiveTaxRate: Math.round(effectiveTaxRate * 10) / 10,
    marginalRelief: 0,
  };
}

/**
 * Generates monthly biometric punch records for an employee for September 2026
 */
export function generateMonthlyAttendanceLogs(
  empCode: string,
  empName: string,
  rosterType: RosterType
): BiometricPunchRecord[] {
  const records: BiometricPunchRecord[] = [];
  const daysInMonth = 30; // September has 30 days
  let graceCount = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const dayStr = day < 10 ? `0${day}` : `${day}`;
    const date = `2026-09-${dayStr}`;

    // Day of week calculation for September 2026 (Sept 1, 2026 was Tuesday)
    // Day index: (1 + day - 1) % 7 -> Tuesday is index 2
    const d = new Date(2026, 8, day);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayOfWeek = dayNames[d.getDay()];

    const isSunday = dayOfWeek === 'Sun';
    const isSaturday = dayOfWeek === 'Sat';

    if (isSunday) {
      records.push({
        id: `PUNCH-${empCode}-${day}`,
        employeeCode: empCode,
        employeeName: empName,
        date,
        dayOfWeek,
        punchIn: '--:--',
        punchOut: '--:--',
        rosterType,
        totalDurationHours: 0,
        lunchBreakHours: 0,
        netWorkingHours: 0,
        status: 'ON_TIME',
        isWithinWindow: true,
        remarks: 'Weekly Off (Sunday)',
      });
      continue;
    }

    if (isSaturday) {
      // In Back-End, if 48h met -> Saturday Week-off without LOP
      if (rosterType === 'BACK_END') {
        records.push({
          id: `PUNCH-${empCode}-${day}`,
          employeeCode: empCode,
          employeeName: empName,
          date,
          dayOfWeek,
          punchIn: '--:--',
          punchOut: '--:--',
          rosterType,
          totalDurationHours: 0,
          lunchBreakHours: 0,
          netWorkingHours: 0,
          status: 'FLEXI_MET',
          isWithinWindow: true,
          remarks: 'Saturday Week-Off (Earned via 48h Mon-Fri work completion)',
        });
      } else {
        records.push({
          id: `PUNCH-${empCode}-${day}`,
          employeeCode: empCode,
          employeeName: empName,
          date,
          dayOfWeek,
          punchIn: '09:30',
          punchOut: '14:00',
          rosterType,
          totalDurationHours: 4.5,
          lunchBreakHours: 0.5,
          netWorkingHours: 4.0,
          status: 'ON_TIME',
          isWithinWindow: true,
          remarks: 'Half-Day Saturday Shift',
        });
      }
      continue;
    }

    // Weekdays (Mon - Fri)
    if (rosterType === 'FRONT_END') {
      // Fixed 09:30 - 18:30 with 15 mins grace (6 instances max)
      // Days 8 and 15 simulate grace used
      let inTime = '09:26';
      let outTime = '18:34';
      let status: 'ON_TIME' | 'GRACE_USED' | 'LATE' = 'ON_TIME';
      let remarks = 'Punched on schedule. Within window.';

      if (day === 8 || day === 15) {
        graceCount++;
        inTime = day === 8 ? '09:38' : '09:42';
        status = 'GRACE_USED';
        remarks = `Grace Instance ${graceCount} of 6 Used (Arrival by ${inTime}, permitted up to 09:45 AM).`;
      } else if (day === 22) {
        inTime = '09:22';
        outTime = '18:38';
      }

      records.push({
        id: `PUNCH-${empCode}-${day}`,
        employeeCode: empCode,
        employeeName: empName,
        date,
        dayOfWeek,
        punchIn: inTime,
        punchOut: outTime,
        rosterType,
        totalDurationHours: 9.1,
        lunchBreakHours: 1.0,
        netWorkingHours: 8.1,
        status,
        isWithinWindow: true,
        remarks,
      });
    } else {
      // Back-End: Flexible window between 08:00 and 20:00, 9 hrs daily incl lunch
      let inTime = '08:30';
      let outTime = '18:30';
      let netHours = 9.0;
      let totalDuration = 10.0;

      if (day % 3 === 0) {
        inTime = '08:15';
        outTime = '18:45';
        totalDuration = 10.5;
        netHours = 9.5;
      } else if (day % 2 === 0) {
        inTime = '08:45';
        outTime = '19:15';
        totalDuration = 10.5;
        netHours = 9.5;
      }

      records.push({
        id: `PUNCH-${empCode}-${day}`,
        employeeCode: empCode,
        employeeName: empName,
        date,
        dayOfWeek,
        punchIn: inTime,
        punchOut: outTime,
        rosterType,
        totalDurationHours: totalDuration,
        lunchBreakHours: 1.0,
        netWorkingHours: netHours,
        status: 'FLEXI_MET',
        isWithinWindow: true,
        remarks: 'Flexible window 8am-8pm fulfilled. 9h daily threshold achieved.',
      });
    }
  }

  return records;
}
