import { MasterPayrollRow, StatutoryTDSRow } from '../types/payroll';
import { parseNumber } from './salaryEngine';
import {
  calculateSection192MonthlyTDS,
  DEFAULT_NEW_REGIME_CONFIG_2026_27,
  DEFAULT_OLD_REGIME_CONFIG,
  MonthlyTDSInput,
  MonthlyTDSResult,
  TDSRegimeConfig,
  EmployeeTaxProfile,
} from '../services/tdsCalculationService';
export * from './tdsBackendService';

const MONTH_INDEX_MAP: Record<string, number> = {
  april: 1,
  may: 2,
  june: 3,
  july: 4,
  august: 5,
  september: 6,
  october: 7,
  november: 8,
  december: 9,
  january: 10,
  february: 11,
  march: 12,
};

export function getFYMonthIndex(monthStr?: string): number {
  if (!monthStr) return 6; // Default to September
  const cleaned = monthStr.toLowerCase().trim();
  for (const [name, idx] of Object.entries(MONTH_INDEX_MAP)) {
    if (cleaned.includes(name)) return idx;
  }
  return 6;
}

// In-memory or local store for employee profiles & overrides
const employeeTaxProfilesStore = new Map<string, Partial<EmployeeTaxProfile> & { variableGrossOverride?: number }>();

export interface TDSAdminSettings {
  financialYear: string;
  newRegime: TDSRegimeConfig;
  oldRegime: TDSRegimeConfig;
  standardDeductionAmounts: {
    newRegime: number;
    oldRegime: number;
  };
  exemptionLimits: {
    section80C: number;
    section80D: number;
    section80CCD1B: number;
    seniorCitizenBasicExemption: number;
    superSeniorCitizenBasicExemption: number;
  };
  missingPanRatePercent: number;
  rebate87ALimits: {
    newRegimeThreshold: number;
    newRegimeMaxRebate: number;
    oldRegimeThreshold: number;
    oldRegimeMaxRebate: number;
  };
  lastUpdated: string;
}

export const DEFAULT_TDS_ADMIN_SETTINGS: TDSAdminSettings = {
  financialYear: '2026-27',
  newRegime: DEFAULT_NEW_REGIME_CONFIG_2026_27,
  oldRegime: DEFAULT_OLD_REGIME_CONFIG,
  standardDeductionAmounts: {
    newRegime: 75000,
    oldRegime: 50000,
  },
  exemptionLimits: {
    section80C: 150000,
    section80D: 25000,
    section80CCD1B: 50000,
    seniorCitizenBasicExemption: 300000,
    superSeniorCitizenBasicExemption: 500000,
  },
  missingPanRatePercent: 20,
  rebate87ALimits: {
    newRegimeThreshold: 700000,
    newRegimeMaxRebate: 25000,
    oldRegimeThreshold: 500000,
    oldRegimeMaxRebate: 12500,
  },
  lastUpdated: '2026-04-01T00:00:00.000Z',
};

const TDS_ADMIN_SETTINGS_KEY = 'payroll_tds_admin_settings_v1';

export function getTDSAdminSettings(): TDSAdminSettings {
  if (typeof window === 'undefined') return DEFAULT_TDS_ADMIN_SETTINGS;
  try {
    const raw = localStorage.getItem(TDS_ADMIN_SETTINGS_KEY);
    if (!raw) return DEFAULT_TDS_ADMIN_SETTINGS;
    return JSON.parse(raw);
  } catch {
    return DEFAULT_TDS_ADMIN_SETTINGS;
  }
}

export function saveTDSAdminSettings(settings: TDSAdminSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TDS_ADMIN_SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save TDS admin settings to storage:', err);
  }
}

export function updateTDSAdminRegimeConfig(
  regime: 'NEW' | 'OLD',
  config: TDSRegimeConfig
): TDSAdminSettings {
  const current = getTDSAdminSettings();
  const updated: TDSAdminSettings = {
    ...current,
    [regime === 'NEW' ? 'newRegime' : 'oldRegime']: config,
    standardDeductionAmounts: {
      ...current.standardDeductionAmounts,
      [regime === 'NEW' ? 'newRegime' : 'oldRegime']: config.standardDeduction,
    },
    lastUpdated: new Date().toISOString(),
  };
  saveTDSAdminSettings(updated);
  return updated;
}

export function resetTDSAdminSettings(): TDSAdminSettings {
  saveTDSAdminSettings(DEFAULT_TDS_ADMIN_SETTINGS);
  return DEFAULT_TDS_ADMIN_SETTINGS;
}

export function setEmployeeTaxProfile(
  empCode: string,
  profile: Partial<EmployeeTaxProfile> & { variableGrossOverride?: number }
) {
  const existing = employeeTaxProfilesStore.get(empCode) || {};
  employeeTaxProfilesStore.set(empCode, { ...existing, ...profile });
}

export function getEmployeeTaxProfile(empCode: string): (Partial<EmployeeTaxProfile> & { variableGrossOverride?: number }) | undefined {
  return employeeTaxProfilesStore.get(empCode);
}

export function getAllEmployeeTaxProfiles(): Map<string, Partial<EmployeeTaxProfile> & { variableGrossOverride?: number }> {
  return employeeTaxProfilesStore;
}

export function calculateTDSForRow(
  row: MasterPayrollRow,
  customConfig?: TDSRegimeConfig,
  explicitProfile?: Partial<EmployeeTaxProfile> & { variableGrossOverride?: number }
): StatutoryTDSRow {
  const empCode = String(row.Employee_Code || '');
  const empName = String(row.Employee_Name || '');
  const pan = String(row.PAN || 'NOT_PROVIDED');
  const department = String(row.Department || 'General');
  const company = String(row.Company || 'Default Entity');

  const totalGrossUploaded = parseNumber(row.Gross_Salary);
  const uploadedTds = parseNumber(row.TDS_ded);
  const uploadedCess = parseNumber(row.Cess_ded);
  const uploadedSurcharge = parseNumber(row.Surcharge_ded);
  const uploadedIt = parseNumber(row.IT_ded);

  // Identify Variable components from register
  const perfAllowance = parseNumber(row.PERFORMANCE_ALLOWANCE);
  const perfQuality = parseNumber(row.PERFORMANCE__SERVICE_QUALITY);
  const overtime = parseNumber(row.OVER_TIME_PAY);

  const storedProfile = employeeTaxProfilesStore.get(empCode) || {};
  const effectiveProfile = { ...storedProfile, ...(explicitProfile || {}) };

  // Determine variable gross (either from custom override or register columns)
  let variableGross = 0;
  if (effectiveProfile.variableGrossOverride !== undefined && effectiveProfile.variableGrossOverride >= 0) {
    variableGross = effectiveProfile.variableGrossOverride;
  } else {
    variableGross = perfAllowance + perfQuality + overtime;
  }

  // Fixed gross is remaining gross or full gross if variable is 0
  let fixedGross = Math.max(0, totalGrossUploaded - (perfAllowance + perfQuality + overtime));
  if (fixedGross === 0 && totalGrossUploaded > 0) {
    fixedGross = totalGrossUploaded;
  }

  const monthName = String(row.Month || 'September');
  const monthIdx = getFYMonthIndex(monthName);
  const fyYear = row.Year ? `${row.Year}-${String(Number(row.Year) + 1).slice(-2)}` : '2026-27';

  // Determine regime
  const selectedRegime: 'NEW' | 'OLD' =
    effectiveProfile.selectedRegime ||
    (String((row as any).Tax_Regime || '').toUpperCase() === 'OLD' ? 'OLD' : 'NEW');

  // Choose config based on regime
  const adminSettings = getTDSAdminSettings();
  const activeConfig =
    customConfig ||
    (selectedRegime === 'OLD' ? adminSettings.oldRegime : adminSettings.newRegime);

  // YTD estimates based on elapsed FY months
  const elapsedMonths = Math.max(0, monthIdx - 1);
  const ytdFixedGross = fixedGross * elapsedMonths;
  const ytdTdsDeducted = (uploadedTds + uploadedCess) * elapsedMonths;

  const calculationInput: MonthlyTDSInput = {
    employeeCode: empCode,
    employeeName: empName,
    pan,
    department,
    designation: String(row.Designation || ''),
    fixedGross,
    variableGross,
    ytdFixedGross,
    ytdTdsDeducted,
    payrollMonth: `${monthName} ${row.Year || 2026}`,
    payrollMonthIndex: monthIdx,
    financialYear: fyYear,
    selectedRegime,
    taxProfile: {
      employeeCode: empCode,
      employeeName: empName,
      pan,
      department,
      selectedRegime,
      financialYear: fyYear,
      declared80C: effectiveProfile.declared80C || 0,
      declared80D: effectiveProfile.declared80D || 0,
      declaredHraExemption: effectiveProfile.declaredHraExemption || 0,
      declaredLtaExemption: effectiveProfile.declaredLtaExemption || 0,
      declaredNps80CCD1B: effectiveProfile.declaredNps80CCD1B || 0,
      declaredOtherExemptions: effectiveProfile.declaredOtherExemptions || 0,
      previousEmployerIncome: effectiveProfile.previousEmployerIncome || 0,
      previousEmployerTds: effectiveProfile.previousEmployerTds || 0,
      dateOfJoining: String(row.Date_Of_Joining || ''),
      dateOfLeaving: String(row.Date_Of_Leaving || ''),
    },
  };

  const calcResult: MonthlyTDSResult = calculateSection192MonthlyTDS(
    calculationInput,
    activeConfig
  );

  // Break down cess (4%) and base TDS
  const totalTaxDeduction = calcResult.totalMonthlyTds;
  const cess = Math.round((totalTaxDeduction * 4) / 104);
  const tds = totalTaxDeduction - cess;

  return {
    employeeCode: empCode,
    employeeName: empName,
    pan,
    department,
    company,
    grossSalary: fixedGross + variableGross,
    fixedGross,
    variableGross,
    fixedTds: calcResult.monthlyFixedTds,
    variableTds: calcResult.variableTds,
    tds,
    cess,
    surcharge: 0,
    it: totalTaxDeduction,
    totalTaxDeduction,
    annualizedGrossEst: calcResult.annualProjectedGross,
    annualizedTaxEst: calcResult.totalAnnualTax,
    taxableIncome: calcResult.taxableIncome,
    selectedRegime,
    ytdTdsDeducted: calcResult.tdsDeductedYTD,
    remainingTds: calcResult.tdsRemainingAnnual,
    remainingMonths: calcResult.step1Fixed.remainingMonths,
    step1Breakdown: calcResult.step1Fixed,
    step2Breakdown: calcResult.step2Variable,
    auditTrailNotes: calcResult.auditTrailNotes,
  };
}

export interface TDSSummary {
  totalEmployees: number;
  taxableEmployees: number;
  totalGrossSalary: number;
  totalFixedGross: number;
  totalVariableGross: number;
  totalFixedTds: number;
  totalVariableTds: number;
  totalBaseTds: number;
  totalCess: number;
  totalSurcharge: number;
  totalTaxDeducted: number;
  missingPanCount: number;
  newRegimeCount: number;
  oldRegimeCount: number;
}

export function computeTDSSummary(rows: StatutoryTDSRow[]): TDSSummary {
  let taxableEmployees = 0;
  let totalGrossSalary = 0;
  let totalFixedGross = 0;
  let totalVariableGross = 0;
  let totalFixedTds = 0;
  let totalVariableTds = 0;
  let totalBaseTds = 0;
  let totalCess = 0;
  let totalSurcharge = 0;
  let totalTaxDeducted = 0;
  let missingPanCount = 0;
  let newRegimeCount = 0;
  let oldRegimeCount = 0;

  rows.forEach((r) => {
    totalGrossSalary += r.grossSalary;
    totalFixedGross += r.fixedGross || r.grossSalary;
    totalVariableGross += r.variableGross || 0;
    totalFixedTds += r.fixedTds || 0;
    totalVariableTds += r.variableTds || 0;
    totalBaseTds += r.tds;
    totalCess += r.cess;
    totalSurcharge += r.surcharge;
    totalTaxDeducted += r.totalTaxDeduction;

    if (r.totalTaxDeduction > 0) {
      taxableEmployees++;
    }
    if (!r.pan || r.pan === 'NOT_PROVIDED' || r.pan.length !== 10) {
      missingPanCount++;
    }
    if (r.selectedRegime === 'OLD') {
      oldRegimeCount++;
    } else {
      newRegimeCount++;
    }
  });

  return {
    totalEmployees: rows.length,
    taxableEmployees,
    totalGrossSalary: Math.round(totalGrossSalary),
    totalFixedGross: Math.round(totalFixedGross),
    totalVariableGross: Math.round(totalVariableGross),
    totalFixedTds: Math.round(totalFixedTds),
    totalVariableTds: Math.round(totalVariableTds),
    totalBaseTds: Math.round(totalBaseTds),
    totalCess: Math.round(totalCess),
    totalSurcharge: Math.round(totalSurcharge),
    totalTaxDeducted: Math.round(totalTaxDeducted),
    missingPanCount,
    newRegimeCount,
    oldRegimeCount,
  };
}
