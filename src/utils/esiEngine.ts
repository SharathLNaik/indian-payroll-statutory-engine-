import { ESIConfig, MasterPayrollRow, StatutoryESIRow } from '../types/payroll';
import { parseNumber } from './salaryEngine';

export const DEFAULT_ESI_CONFIG: ESIConfig = {
  grossThreshold: 21000,
  eeRate: 0.75,
  erRate: 3.25,
  ipNumberColumn: 'ESIC_No',
};

export function calculateESIForRow(row: MasterPayrollRow, config: ESIConfig): StatutoryESIRow {
  const grossSalary = parseNumber(row.Gross_Salary);
  const daysWorked = parseNumber(row.Days_Worked);
  const isEligible = grossSalary > 0 && grossSalary <= config.grossThreshold;

  // If IP Number column exists in row (or custom mapped)
  const rawIp = row[config.ipNumberColumn] || row['IP_No'] || row['ESIC_Number'] || '';
  const ipNumber = String(rawIp || '').trim();

  let eeContribution = 0;
  let erContribution = 0;
  let totalContribution = 0;
  let exceptionNotice: string | undefined = undefined;

  if (isEligible) {
    // Round to next higher rupee as per ESIC rule
    eeContribution = Math.ceil((grossSalary * config.eeRate) / 100);
    erContribution = Math.ceil((grossSalary * config.erRate) / 100);
    totalContribution = eeContribution + erContribution;

    if (!ipNumber) {
      exceptionNotice = 'Eligible for ESI (Gross ≤ ₹21,000), but ESIC/IP Number is missing in register.';
    }
  } else {
    // If not eligible by gross, check if register has an unexpected ESI deduction
    const anyEsiDed = parseNumber(row['ESI_ded'] || row['esi_ded'] || 0);
    if (anyEsiDed > 0) {
      exceptionNotice = `Gross (₹${grossSalary.toLocaleString()}) exceeds statutory ₹21k limit, but ESI deduction (₹${anyEsiDed}) was present.`;
    }
  }

  return {
    employeeCode: String(row.Employee_Code || ''),
    employeeName: String(row.Employee_Name || ''),
    department: String(row.Department || 'General'),
    location: String(row.Location || 'Headquarters'),
    state: String(row.PT_StateName || ''),
    daysWorked,
    grossSalary,
    esiWages: isEligible ? grossSalary : 0,
    isEligible,
    eeContribution,
    erContribution,
    totalContribution,
    ipNumber,
    exceptionNotice,
  };
}

export interface ESISummary {
  totalEmployees: number;
  eligibleEmployees: number;
  totalEsiWages: number;
  totalEeContribution: number;
  totalErContribution: number;
  totalContribution: number;
  exceptionsCount: number;
}

export function computeESISummary(rows: StatutoryESIRow[]): ESISummary {
  let eligibleEmployees = 0;
  let totalEsiWages = 0;
  let totalEeContribution = 0;
  let totalErContribution = 0;
  let exceptionsCount = 0;

  rows.forEach((r) => {
    if (r.exceptionNotice) exceptionsCount++;
    if (r.isEligible) {
      eligibleEmployees++;
      totalEsiWages += r.esiWages;
      totalEeContribution += r.eeContribution;
      totalErContribution += r.erContribution;
    }
  });

  return {
    totalEmployees: rows.length,
    eligibleEmployees,
    totalEsiWages: Math.round(totalEsiWages),
    totalEeContribution: Math.round(totalEeContribution),
    totalErContribution: Math.round(totalErContribution),
    totalContribution: Math.round(totalEeContribution + totalErContribution),
    exceptionsCount,
  };
}
