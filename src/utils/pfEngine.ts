import { AddonComponent, EmployerPFWorkingRow, MasterPayrollRow, PFConfig, StatutoryPFRow } from '../types/payroll';
import { parseNumber } from './salaryEngine';

export const DEFAULT_PF_CONFIG: PFConfig = {
  statutoryWageCeiling: 25000, // Enhanced from 15,000 to 25,000 as per New Labour Code (Code on Social Security)
  applyWageCeiling: true,
  eeRate: 12,
  erEpsRate: 8.33,
  erEpfRate: 3.67,
  adminRate: 0.5,
  edliRate: 0.5,
  edliCeiling: 25000,
  ecrDelimiter: '#~#',
};

export function calculatePFForRow(
  row: MasterPayrollRow,
  config: PFConfig,
  addonComponents: AddonComponent[] = []
): StatutoryPFRow {
  const basic = parseNumber(row.BASIC_SALARY);
  const arrBasic = parseNumber(row.ARREARS_BASIC_SALARY);
  const grossSalary = parseNumber(row.Gross_Salary);
  const daysWorked = parseNumber(row.Days_Worked);
  const lop = parseNumber(row.LOP); // Non-Contributory Period (NCP Days)
  const uploadedPf = parseNumber(row.PF_ded);
  const arrearPf = parseNumber(row.ArrPf_Ded);
  const vpf = parseNumber(row.VPF_ded);

  let addonEpfEarnings = 0;
  addonComponents
    .filter((a) => a.isActive && a.type === 'EARNING' && a.affectsEpfWages)
    .forEach((addon) => {
      const rowDept = String(row.Department || row.department || row.DEPT || '').trim();
      const matchesScope =
        !addon.scope ||
        addon.scope === 'ALL' ||
        (addon.scope === 'DEPARTMENT' &&
          rowDept.toLowerCase() === String(addon.department || '').trim().toLowerCase());
      const fallbackDefault = matchesScope && addon.defaultAmount ? addon.defaultAmount : 0;
      const val = row[addon.columnKey] ?? fallbackDefault;
      addonEpfEarnings += parseNumber(val);
    });

  const totalBasicWages = basic + arrBasic + addonEpfEarnings;

  // EPF Wages: Basic salary subject to ceiling if enabled
  const epfWages = config.applyWageCeiling
    ? Math.min(totalBasicWages, config.statutoryWageCeiling)
    : totalBasicWages;

  // EPS Wages: Capped at statutory wage ceiling (25,000)
  const epsWages = Math.min(totalBasicWages, config.statutoryWageCeiling);

  // EDLI Wages: Capped at EDLI ceiling (25,000)
  const edliWages = Math.min(totalBasicWages, config.edliCeiling);

  // Employee Share = 12% of EPF wages (rounded, max ₹3,000 under ₹25,000 ceiling)
  const eeShare = Math.round((epfWages * config.eeRate) / 100);

  // Employer EPS Share = 8.33% of EPS wages (capped at ₹2,083 under ₹25,000 ceiling)
  const erEpsShare = Math.min(
    Math.round((epsWages * config.erEpsRate) / 100),
    Math.round((config.statutoryWageCeiling * config.erEpsRate) / 100)
  );

  // Employer EPF Share = Total ER share (12%) - EPS Share
  const totalErShare = Math.round((epfWages * config.eeRate) / 100);
  const erEpfShare = Math.max(0, totalErShare - erEpsShare);

  const totalPfDeposit = eeShare + erEpsShare + erEpfShare + vpf + arrearPf;
  const difference = Math.round((uploadedPf - eeShare) * 100) / 100;
  const status: 'MATCH' | 'MISMATCH' = Math.abs(difference) <= 2 ? 'MATCH' : 'MISMATCH';

  return {
    employeeCode: String(row.Employee_Code || ''),
    employeeName: String(row.Employee_Name || ''),
    uan: String(row.UAN_No || ''),
    department: String(row.Department || 'General'),
    location: String(row.Location || 'Headquarters'),
    doj: String(row.Date_Of_Joining || ''),
    daysWorked,
    ncpDays: lop,
    grossSalary,
    epfWages,
    epsWages,
    edliWages,
    eeShare,
    erEpsShare,
    erEpfShare,
    vpf,
    arrearPf,
    totalPfDeposit,
    uploadedPf,
    difference,
    status,
  };
}

export function calculateEmployerPFRow(
  row: MasterPayrollRow,
  pfRow: StatutoryPFRow,
  config: PFConfig
): EmployerPFWorkingRow {
  // Employee Share = 12% Account 01 EE
  const eeShare = pfRow.eeShare;
  // Employer EPS Share = 8.33% Account 10 (capped at ₹1,250 if statutory ceiling applies)
  const erEpsShare = pfRow.erEpsShare;
  // Employer EPF Share = 3.67% Account 01 ER
  const erEpfShare = pfRow.erEpfShare;
  // EDLI Contribution = 0.50% on EDLI Wages (Account 21)
  const edliContribution = Math.round(((pfRow.edliWages * config.edliRate) / 100) * 100) / 100;
  // Admin charges = 0.50% on EPF Wages (Account 02)
  const adminCharges = Math.round(((pfRow.epfWages * config.adminRate) / 100) * 100) / 100;

  // Total Employer Cost = ER EPS (8.33%) + ER EPF (3.67%) + EDLI (0.50%) + Admin (0.50%)
  const totalEmployerCost = Math.round((erEpsShare + erEpfShare + edliContribution + adminCharges) * 100) / 100;
  // Total Remittance to EPFO = EE Share (12%) + Total Employer Cost
  const totalRemittance = Math.round((eeShare + totalEmployerCost) * 100) / 100;

  return {
    employeeCode: String(row.Employee_Code || pfRow.employeeCode),
    employeeName: String(row.Employee_Name || pfRow.employeeName),
    uan: String(row.UAN_No || pfRow.uan),
    company: String(row.Company || 'Default Entity'),
    department: String(row.Department || pfRow.department),
    grossSalary: pfRow.grossSalary,
    epfWages: pfRow.epfWages,
    epsWages: pfRow.epsWages,
    edliWages: pfRow.edliWages,
    eeShare,
    erEpsShare,
    erEpfShare,
    edliContribution,
    adminCharges,
    totalEmployerCost,
    totalRemittance,
  };
}

export interface PFChallanWorking {
  totalEmployees: number;
  totalGrossWages: number;
  totalEpfWages: number;
  totalEpsWages: number;
  totalEdliWages: number;
  account01EE: number; // EE Share (12%)
  account01ER: number; // ER EPF Share (3.67%)
  account01Total: number;
  account02Admin: number; // Admin charges (0.50%, min 500)
  account10EPS: number; // EPS Share (8.33%)
  account21EDLI: number; // EDLI (0.50%)
  account22EDLIAdmin: number; // EDLI Admin (0%)
  totalChallanAmount: number;
}

export function computePFChallanWorking(
  rows: StatutoryPFRow[],
  config: PFConfig
): PFChallanWorking {
  let totalGrossWages = 0;
  let totalEpfWages = 0;
  let totalEpsWages = 0;
  let totalEdliWages = 0;
  let account01EE = 0;
  let account01ER = 0;
  let account10EPS = 0;

  rows.forEach((r) => {
    totalGrossWages += r.grossSalary;
    totalEpfWages += r.epfWages;
    totalEpsWages += r.epsWages;
    totalEdliWages += r.edliWages;
    account01EE += r.eeShare + r.vpf + r.arrearPf;
    account01ER += r.erEpfShare;
    account10EPS += r.erEpsShare;
  });

  const account01Total = account01EE + account01ER;

  // EPF Admin charges: 0.50% on EPF wages, statutory minimum ₹500 (or ₹75 for non-functional)
  const rawAdmin = (totalEpfWages * config.adminRate) / 100;
  const account02Admin = rows.length > 0 ? Math.max(500, Math.round(rawAdmin)) : 0;

  // EDLI charges: 0.50% on EDLI wages, statutory minimum ₹200
  const rawEdli = (totalEdliWages * config.edliRate) / 100;
  const account21EDLI = rows.length > 0 ? Math.max(200, Math.round(rawEdli)) : 0;

  const account22EDLIAdmin = 0; // EPFO waived admin charges for EDLI

  const totalChallanAmount =
    account01Total + account02Admin + account10EPS + account21EDLI + account22EDLIAdmin;

  return {
    totalEmployees: rows.length,
    totalGrossWages: Math.round(totalGrossWages),
    totalEpfWages: Math.round(totalEpfWages),
    totalEpsWages: Math.round(totalEpsWages),
    totalEdliWages: Math.round(totalEdliWages),
    account01EE: Math.round(account01EE),
    account01ER: Math.round(account01ER),
    account01Total: Math.round(account01Total),
    account02Admin: Math.round(account02Admin),
    account10EPS: Math.round(account10EPS),
    account21EDLI: Math.round(account21EDLI),
    account22EDLIAdmin,
    totalChallanAmount: Math.round(totalChallanAmount),
  };
}

/**
 * Generates the official EPFO Electronic Challan Return (ECR) text file content.
 * Standard format:
 * UAN#~#Member Name#~#Gross Wages#~#EPF Wages#~#EPS Wages#~#EDLI Wages#~#EE Share#~#EPS Share#~#ER EPF Share#~#NCP Days#~#Refund of Advances
 */
export function generateECRText(rows: StatutoryPFRow[], delimiter = '#~#'): string {
  const lines = rows
    .filter((r) => r.uan && String(r.uan).trim().length > 0)
    .map((r) => {
      const uan = String(r.uan).trim();
      const name = String(r.employeeName || '').trim();
      const gross = Math.round(r.grossSalary);
      const epf = Math.round(r.epfWages);
      const eps = Math.round(r.epsWages);
      const edli = Math.round(r.edliWages);
      const ee = Math.round(r.eeShare + r.vpf + r.arrearPf);
      const epsShare = Math.round(r.erEpsShare);
      const erEpf = Math.round(r.erEpfShare);
      const ncp = r.ncpDays;
      const refund = 0;

      return [uan, name, gross, epf, eps, edli, ee, epsShare, erEpf, ncp, refund].join(
        delimiter
      );
    });

  return lines.join('\r\n');
}

export interface EmployerPFSummary {
  totalEmployees: number;
  totalGross: number;
  totalEpfWages: number;
  totalEpsWages: number;
  totalEdliWages: number;
  totalEeShare: number;
  totalErEps: number;
  totalErEpf: number;
  totalEdli: number;
  totalAdmin: number;
  totalEmployerCost: number;
  grandTotalRemittance: number;
}

export function computeEmployerPFSummary(rows: EmployerPFWorkingRow[]): EmployerPFSummary {
  let totalGross = 0;
  let totalEpfWages = 0;
  let totalEpsWages = 0;
  let totalEdliWages = 0;
  let totalEeShare = 0;
  let totalErEps = 0;
  let totalErEpf = 0;
  let totalEdli = 0;
  let totalAdmin = 0;
  let totalEmployerCost = 0;
  let grandTotalRemittance = 0;

  rows.forEach((r) => {
    totalGross += r.grossSalary;
    totalEpfWages += r.epfWages;
    totalEpsWages += r.epsWages;
    totalEdliWages += r.edliWages;
    totalEeShare += r.eeShare;
    totalErEps += r.erEpsShare;
    totalErEpf += r.erEpfShare;
    totalEdli += r.edliContribution;
    totalAdmin += r.adminCharges;
    totalEmployerCost += r.totalEmployerCost;
    grandTotalRemittance += r.totalRemittance;
  });

  return {
    totalEmployees: rows.length,
    totalGross: Math.round(totalGross * 100) / 100,
    totalEpfWages: Math.round(totalEpfWages * 100) / 100,
    totalEpsWages: Math.round(totalEpsWages * 100) / 100,
    totalEdliWages: Math.round(totalEdliWages * 100) / 100,
    totalEeShare: Math.round(totalEeShare * 100) / 100,
    totalErEps: Math.round(totalErEps * 100) / 100,
    totalErEpf: Math.round(totalErEpf * 100) / 100,
    totalEdli: Math.round(totalEdli * 100) / 100,
    totalAdmin: Math.round(totalAdmin * 100) / 100,
    totalEmployerCost: Math.round(totalEmployerCost * 100) / 100,
    grandTotalRemittance: Math.round(grandTotalRemittance * 100) / 100,
  };
}
