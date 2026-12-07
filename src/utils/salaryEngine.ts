import {
  AddonComponent,
  ArrearsEarnings,
  MasterPayrollRow,
  RegularEarnings,
  ValidatedDeductions,
} from '../types/payroll';

export function parseNumber(val: any): number {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const str = String(val).trim();
  if (
    !str ||
    str === '-' ||
    str === '–' ||
    str === '—' ||
    str.toLowerCase() === 'na' ||
    str.toLowerCase() === 'n/a' ||
    str.toLowerCase() === 'nil' ||
    str.toLowerCase() === 'null' ||
    str.toLowerCase() === 'none'
  ) {
    return 0;
  }

  // Handle accounting parentheses negative e.g. (5,000) -> -5000
  let isNegative = false;
  let cleaned = str;
  if (cleaned.startsWith('(') && cleaned.endsWith(')')) {
    isNegative = true;
    cleaned = cleaned.slice(1, -1);
  }

  // Strip currency symbols (₹, $, €, £, ¥), INR, Rs., Rs, rupees, commas, spaces
  cleaned = cleaned
    .replace(/[₹$€£¥]/g, '')
    .replace(/\b(inr|rs\.?|rupees)\b/gi, '')
    .replace(/,/g, '')
    .trim();

  const parsed = parseFloat(cleaned);
  if (isNaN(parsed)) return 0;
  const result = isNegative ? -parsed : parsed;
  return Math.round(result * 100) / 100;
}


export function computeSalaryComponents(
  row: MasterPayrollRow,
  addonComponents: AddonComponent[] = []
): {
  regularEarnings: RegularEarnings;
  arrearsEarnings: ArrearsEarnings;
  addonEarnings: { id: string; name: string; amount: number }[];
  totalAddonEarnings: number;
  calculatedGross: number;
  uploadedGross: number;
  grossDiff: number;
  isGrossMatch: boolean;
} {
  const basic = parseNumber(row.BASIC_SALARY);
  const hra = parseNumber(row.HOUSE_RENT_ALLOWANCE);
  const conveyance = parseNumber(row.CONVEYANCE_ALLOWANCE);
  const medical = parseNumber(row.MEDICAL_ALLOWANCE);
  const uniform = parseNumber(row.UNIFORM);
  const otherAllowance = parseNumber(row.OTHER_ALLOWANCE);
  const performanceQuality = parseNumber(row.PERFORMANCE__SERVICE_QUALITY);
  const overtime = parseNumber(row.OVER_TIME_PAY);
  const performanceAllowance = parseNumber(row.PERFORMANCE_ALLOWANCE);
  const vqap = parseNumber(row.VQAP);
  const travelAllowance = parseNumber(row.TRAVEL_ALLOWANCE);

  const totalRegular = Math.round(
    (basic +
      hra +
      conveyance +
      medical +
      uniform +
      otherAllowance +
      performanceQuality +
      overtime +
      performanceAllowance +
      vqap +
      travelAllowance) * 100
  ) / 100;

  const regularEarnings: RegularEarnings = {
    basic,
    hra,
    conveyance,
    medical,
    uniform,
    otherAllowance,
    performanceQuality,
    overtime,
    performanceAllowance,
    vqap,
    travelAllowance,
    totalRegular,
  };

  const arrearsBasic = parseNumber(row.ARREARS_BASIC_SALARY);
  const arrearsHra = parseNumber(row.ARREARS_HOUSE_RENT_ALLOWANCE);
  const arrearsConveyance = parseNumber(row.ARREARS_CONVEYANCE_ALLOWANCE);
  const arrearsMedical = parseNumber(row.ARREARS_MEDICAL_ALLOWANCE);
  const arrearsUniform = parseNumber(row.ARREARS_UNIFORM);
  const arrearsDays = parseNumber(row.Arrears_Days);

  const totalArrears = Math.round(
    (arrearsBasic + arrearsHra + arrearsConveyance + arrearsMedical + arrearsUniform) * 100
  ) / 100;

  const arrearsEarnings: ArrearsEarnings = {
    arrearsBasic,
    arrearsHra,
    arrearsConveyance,
    arrearsMedical,
    arrearsUniform,
    arrearsDays,
    totalArrears,
  };

  // Compute Add-on Earnings
  const addonEarnings: { id: string; name: string; amount: number }[] = [];
  let totalAddonEarnings = 0;

  addonComponents
    .filter((a) => a.isActive && a.type === 'EARNING')
    .forEach((addon) => {
      // Find value from row using key or name variants
      const addonName = addon.name ? String(addon.name) : '';
      const rowDept = String(row.Department || row.department || row.DEPT || '').trim();
      const matchesScope =
        !addon.scope ||
        addon.scope === 'ALL' ||
        (addon.scope === 'DEPARTMENT' &&
          rowDept.toLowerCase() === String(addon.department || '').trim().toLowerCase());

      const fallbackDefault = matchesScope && addon.defaultAmount ? addon.defaultAmount : 0;

      const rawVal =
        row[addon.columnKey] ??
        (addonName ? row[addonName] : undefined) ??
        (addonName ? row[addonName.replace(/\s+/g, '_')] : undefined) ??
        (addonName ? row[addonName.toLowerCase()] : undefined) ??
        (addonName ? row[addonName.replace(/\s+/g, '_').toLowerCase()] : undefined) ??
        fallbackDefault;

      const amt = parseNumber(rawVal);
      if (amt !== 0 || row[addon.columnKey] !== undefined || fallbackDefault > 0) {
        addonEarnings.push({ id: addon.id, name: addon.name || 'Component', amount: amt });
        if (addon.affectsGross) {
          totalAddonEarnings += amt;
        }
      }
    });

  totalAddonEarnings = Math.round(totalAddonEarnings * 100) / 100;

  const calculatedGross = Math.round((totalRegular + totalArrears + totalAddonEarnings) * 100) / 100;
  const uploadedGross = parseNumber(row.Gross_Salary);
  const grossDiff = Math.round((uploadedGross - calculatedGross) * 100) / 100;
  const isGrossMatch = Math.abs(grossDiff) <= 1; // within 1 rupee for rounding

  return {
    regularEarnings,
    arrearsEarnings,
    addonEarnings,
    totalAddonEarnings,
    calculatedGross,
    uploadedGross,
    grossDiff,
    isGrossMatch,
  };
}

export function computeDeductions(
  row: MasterPayrollRow,
  addonComponents: AddonComponent[] = []
): ValidatedDeductions & {
  addonDeductions: { id: string; name: string; amount: number }[];
  totalAddonDeductions: number;
} {
  const pt = parseNumber(row.PT_ded);
  const pf = parseNumber(row.PF_ded);
  const arrearPf = parseNumber(row.ArrPf_Ded);
  const otherDeduction = parseNumber(row.OTHER_DEDUCTION);
  const cmd = parseNumber(row.CMD);
  const vpf = parseNumber(row.VPF_ded);
  const tds = parseNumber(row.TDS_ded);
  const cess = parseNumber(row.Cess_ded);
  const surcharge = parseNumber(row.Surcharge_ded);
  const it = parseNumber(row.IT_ded);

  // Compute Add-on Deductions
  const addonDeductions: { id: string; name: string; amount: number }[] = [];
  let totalAddonDeductions = 0;

  addonComponents
    .filter((a) => a.isActive && a.type === 'DEDUCTION')
    .forEach((addon) => {
      const addonName = addon.name ? String(addon.name) : '';
      const rowDept = String(row.Department || row.department || row.DEPT || '').trim();
      const matchesScope =
        !addon.scope ||
        addon.scope === 'ALL' ||
        (addon.scope === 'DEPARTMENT' &&
          rowDept.toLowerCase() === String(addon.department || '').trim().toLowerCase());

      const fallbackDefault = matchesScope && addon.defaultAmount ? addon.defaultAmount : 0;

      const rawVal =
        row[addon.columnKey] ??
        (addonName ? row[addonName] : undefined) ??
        (addonName ? row[addonName.replace(/\s+/g, '_')] : undefined) ??
        (addonName ? row[addonName.toLowerCase()] : undefined) ??
        (addonName ? row[addonName.replace(/\s+/g, '_').toLowerCase()] : undefined) ??
        fallbackDefault;

      const amt = parseNumber(rawVal);
      if (amt !== 0 || row[addon.columnKey] !== undefined || fallbackDefault > 0) {
        addonDeductions.push({ id: addon.id, name: addon.name || 'Component', amount: amt });
        totalAddonDeductions += amt;
      }
    });

  totalAddonDeductions = Math.round(totalAddonDeductions * 100) / 100;

  const standardDeductions =
    pt + pf + arrearPf + otherDeduction + cmd + vpf + tds + cess + surcharge + it;
  const calculatedTotalDeductions =
    Math.round((standardDeductions + totalAddonDeductions) * 100) / 100;

  const uploadedTotalDeductions = parseNumber(row.Total_Deduction);
  const deductionDiff = Math.round((uploadedTotalDeductions - calculatedTotalDeductions) * 100) / 100;
  const isDeductionMatch = Math.abs(deductionDiff) <= 1;

  return {
    pt,
    pf,
    arrearPf,
    otherDeduction,
    cmd,
    vpf,
    tds,
    cess,
    surcharge,
    it,
    addonDeductions,
    totalAddonDeductions,
    calculatedTotalDeductions,
    uploadedTotalDeductions,
    deductionDiff,
    isDeductionMatch,
  };
}

export function computeNetSalary(
  uploadedGross: number,
  calculatedGross: number,
  totalDeductions: number,
  uploadedNet: number
): {
  calculatedNet: number;
  uploadedNet: number;
  netDiff: number;
  isNetMatch: boolean;
} {
  const parsedUploadedNet = parseNumber(uploadedNet);
  // Net salary = Gross_Salary - Total_Deductions
  const calculatedNet = Math.round((uploadedGross - totalDeductions) * 100) / 100;
  const netDiff = Math.round((parsedUploadedNet - calculatedNet) * 100) / 100;
  const isNetMatch = Math.abs(netDiff) <= 1;

  return {
    calculatedNet,
    uploadedNet: parsedUploadedNet,
    netDiff,
    isNetMatch,
  };
}
