import { MasterPayrollRow, MonthlyRecordStore } from '../types/payroll';
import { FINANCIAL_YEARS } from './storage';
import { SAMPLE_PAYROLL_REGISTER } from '../data/samplePayrollData';

export interface ArchivedMonthRecord {
  monthYear: string;
  fiscalYear: string;
  headcount: number;
  grossSalary: number;
  netPayout: number;
  totalEPF: number;
  totalESIC: number;
  totalPT: number;
  totalTDS: number;
  status: 'FROZEN' | 'AUDITED' | 'DISBURSED' | 'DRAFT';
  disbursedDate: string;
  approvedBy: string;
  recordsCount: number;
  records: MasterPayrollRow[];
  hash: string;
  notes?: string;
}

export interface FiscalYearArchiveData {
  fiscalYear: string;
  period: string;
  months: ArchivedMonthRecord[];
  annualTotals: {
    averageHeadcount: number;
    totalGross: number;
    totalNet: number;
    totalEPF: number;
    totalESIC: number;
    totalPT: number;
    totalTDS: number;
    monthsClosed: number;
  };
}

export interface FiveYearPayrollDatabase {
  schemaVersion: string;
  databaseName: string;
  organization: string;
  lastSynced: string;
  fiscalYears: Record<string, FiscalYearArchiveData>;
}

const DB_STORAGE_KEY = 'payroll_5year_json_db_v2';

// Generates a mock cryptographic hash for audit integrity
function generateHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return 'SHA256:' + Math.abs(hash).toString(16).padStart(8, '0').toUpperCase() + '9B4F';
}

// Generate realistic historical monthly records scaled by year multiplier
function generateHistoricalMonthsForFY(
  fyLabel: string,
  months: string[],
  scaleFactor: number,
  baseRows: MasterPayrollRow[]
): ArchivedMonthRecord[] {
  const isCurrentFY = fyLabel === 'FY 2026-27';

  return months.map((monthYear, idx) => {
    // For current FY, only months up to September are closed/audited; rest are draft or upcoming
    let status: 'FROZEN' | 'AUDITED' | 'DISBURSED' | 'DRAFT' = 'FROZEN';
    if (isCurrentFY) {
      if (idx < 5) status = 'DISBURSED';
      else if (idx === 5) status = 'AUDITED'; // September 2026
      else status = 'DRAFT';
    } else {
      status = 'FROZEN';
    }

    // Scale employee records to simulate historical company growth
    const count = Math.max(20, Math.round(baseRows.length * scaleFactor));
    const recordsSubset: MasterPayrollRow[] = baseRows.slice(0, count).map((row, rIdx) => {
      const basic = Math.round(Number(row.BASIC_SALARY || 25000) * scaleFactor);
      const hra = Math.round(Number(row.HOUSE_RENT_ALLOWANCE || 12500) * scaleFactor);
      const special = Math.round(Number(row.SPECIAL_ALLOWANCE || 10000) * scaleFactor);
      const gross = basic + hra + special;
      
      // Calculate realistic statutory values
      const pfCeiling = scaleFactor >= 1.0 ? 25000 : 15000;
      const pfWage = Math.min(basic, pfCeiling);
      const pfDed = Math.round(pfWage * 0.12);
      const esiDed = gross <= 21000 ? Math.round(gross * 0.0075) : 0;
      const ptDed = gross > 15000 ? 200 : 0;
      const tdsDed = gross > 50000 ? Math.round(gross * 0.06) : 0;
      const netPay = gross - (pfDed + esiDed + ptDed + tdsDed);

      return {
        ...row,
        S_No: rIdx + 1,
        BASIC_SALARY: basic,
        HOUSE_RENT_ALLOWANCE: hra,
        SPECIAL_ALLOWANCE: special,
        Gross_Salary: gross,
        PF_ded: pfDed,
        ESI_ded: esiDed,
        PT_ded: ptDed,
        TDS_ded: tdsDed,
        Net_Salary: netPay,
      };
    });

    const totalGross = recordsSubset.reduce((sum, r) => sum + Number(r.Gross_Salary || 0), 0);
    const totalNet = recordsSubset.reduce((sum, r) => sum + Number(r.Net_Salary || 0), 0);
    const totalEPF = recordsSubset.reduce((sum, r) => sum + Number(r.PF_ded || 0) * 2, 0); // EE + ER
    const totalESIC = recordsSubset.reduce((sum, r) => sum + Math.round(Number(r.ESI_ded || 0) * 5.33), 0);
    const totalPT = recordsSubset.reduce((sum, r) => sum + Number(r.PT_ded || 0), 0);
    const totalTDS = recordsSubset.reduce((sum, r) => sum + Number(r.TDS_ded || 0), 0);

    const disbursedDay = 28 + (idx % 3);
    const mName = monthYear.split(' ')[0];
    const yr = monthYear.split(' ')[1];

    return {
      monthYear,
      fiscalYear: fyLabel,
      headcount: recordsSubset.length,
      grossSalary: totalGross,
      netPayout: totalNet,
      totalEPF,
      totalESIC,
      totalPT,
      totalTDS,
      status,
      disbursedDate: `${disbursedDay} ${mName} ${yr}`,
      approvedBy: idx % 2 === 0 ? 'Rajeshwari Iyer (MD & CEO)' : 'Siddharth Mehra (CFO)',
      recordsCount: recordsSubset.length,
      records: recordsSubset,
      hash: generateHash(`${monthYear}-${totalGross}-${recordsSubset.length}`),
      notes: `Reconciled statutory register for ${monthYear}. All EPFO/ESIC challans banked.`,
    };
  });
}

// Generate the initial multi-year archive database
function buildInitialDatabase(): FiveYearPayrollDatabase {
  const baseRows = SAMPLE_PAYROLL_REGISTER.length > 0 ? SAMPLE_PAYROLL_REGISTER : [];
  
  // Historical scaling multipliers across the 5 years
  const fyScales: Record<string, number> = {
    'FY 2026-27': 1.0,   // ~150 employees (Current)
    'FY 2025-26': 0.92,  // ~138 employees
    'FY 2024-25': 0.84,  // ~126 employees
    'FY 2023-24': 0.76,  // ~114 employees
    'FY 2022-23': 0.68,  // ~102 employees
    'FY 2021-22': 0.60,  // ~90 employees
  };

  const fiscalYears: Record<string, FiscalYearArchiveData> = {};

  FINANCIAL_YEARS.forEach((fy) => {
    const scale = fyScales[fy.label] ?? 0.8;
    const months = generateHistoricalMonthsForFY(fy.label, fy.months, scale, baseRows);
    
    const closedMonths = months.filter((m) => m.status === 'FROZEN' || m.status === 'DISBURSED' || m.status === 'AUDITED');
    const totalGross = closedMonths.reduce((s, m) => s + m.grossSalary, 0);
    const totalNet = closedMonths.reduce((s, m) => s + m.netPayout, 0);
    const totalEPF = closedMonths.reduce((s, m) => s + m.totalEPF, 0);
    const totalESIC = closedMonths.reduce((s, m) => s + m.totalESIC, 0);
    const totalPT = closedMonths.reduce((s, m) => s + m.totalPT, 0);
    const totalTDS = closedMonths.reduce((s, m) => s + m.totalTDS, 0);
    const avgHeadcount = closedMonths.length > 0 
      ? Math.round(closedMonths.reduce((s, m) => s + m.headcount, 0) / closedMonths.length) 
      : 0;

    const startYear = fy.label.split(' ')[1].split('-')[0];
    const endYear = '20' + fy.label.split('-')[1];

    fiscalYears[fy.label] = {
      fiscalYear: fy.label,
      period: `01 April ${startYear} – 31 March ${endYear}`,
      months,
      annualTotals: {
        averageHeadcount: avgHeadcount,
        totalGross,
        totalNet,
        totalEPF,
        totalESIC,
        totalPT,
        totalTDS,
        monthsClosed: closedMonths.length,
      },
    };
  });

  return {
    schemaVersion: '2.4-JSON-DB',
    databaseName: 'NexGen Corporate 5-Year Payroll Archive Database',
    organization: 'NexGen Technologies & Digital Services Ltd.',
    lastSynced: new Date().toISOString(),
    fiscalYears,
  };
}

/**
 * Retrieve the active 5-Year Payroll Database from storage (or initialize and seed)
 */
export function getFiveYearPayrollDatabase(): FiveYearPayrollDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.fiscalYears && Object.keys(parsed.fiscalYears).length >= 5) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Error reading 5-year payroll database from localStorage', err);
  }

  // Fallback & seed
  const initial = buildInitialDatabase();
  saveFiveYearPayrollDatabase(initial);
  return initial;
}

/**
 * Persist the 5-Year Payroll Database to storage
 */
export function saveFiveYearPayrollDatabase(db: FiveYearPayrollDatabase): void {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.error('Failed to save 5-Year payroll database to localStorage', err);
  }
}

/**
 * Archive or update a specific month's payroll record
 */
export function archiveMonthRegister(
  monthYear: string,
  fiscalYear: string,
  records: MasterPayrollRow[],
  approvedBy: string = 'Board of Directors',
  status: 'FROZEN' | 'AUDITED' | 'DISBURSED' | 'DRAFT' = 'FROZEN'
): FiveYearPayrollDatabase {
  const db = getFiveYearPayrollDatabase();
  if (!db.fiscalYears[fiscalYear]) {
    return db;
  }

  const totalGross = records.reduce((s, r) => s + Number(r.Gross_Salary || 0), 0);
  const totalNet = records.reduce((s, r) => s + Number(r.Net_Salary || 0), 0);
  const totalEPF = records.reduce((s, r) => s + Number(r.PF_ded || 0) * 2, 0);
  const totalESIC = records.reduce((s, r) => s + Math.round(Number(r.ESI_ded || 0) * 5.33), 0);
  const totalPT = records.reduce((s, r) => s + Number(r.PT_ded || 0), 0);
  const totalTDS = records.reduce((s, r) => s + Number(r.TDS_ded || 0), 0);

  const monthIdx = db.fiscalYears[fiscalYear].months.findIndex((m) => m.monthYear === monthYear);
  const updatedMonth: ArchivedMonthRecord = {
    monthYear,
    fiscalYear,
    headcount: records.length,
    grossSalary: totalGross,
    netPayout: totalNet,
    totalEPF,
    totalESIC,
    totalPT,
    totalTDS,
    status,
    disbursedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    approvedBy,
    recordsCount: records.length,
    records,
    hash: generateHash(`${monthYear}-${totalGross}-${records.length}-${Date.now()}`),
    notes: `Audited and stored into JSON database on ${new Date().toLocaleString()}`,
  };

  if (monthIdx >= 0) {
    db.fiscalYears[fiscalYear].months[monthIdx] = updatedMonth;
  } else {
    db.fiscalYears[fiscalYear].months.push(updatedMonth);
  }

  // Recompute annual totals
  const closedMonths = db.fiscalYears[fiscalYear].months.filter((m) => m.status !== 'DRAFT');
  db.fiscalYears[fiscalYear].annualTotals = {
    averageHeadcount: closedMonths.length > 0 ? Math.round(closedMonths.reduce((s, m) => s + m.headcount, 0) / closedMonths.length) : 0,
    totalGross: closedMonths.reduce((s, m) => s + m.grossSalary, 0),
    totalNet: closedMonths.reduce((s, m) => s + m.netPayout, 0),
    totalEPF: closedMonths.reduce((s, m) => s + m.totalEPF, 0),
    totalESIC: closedMonths.reduce((s, m) => s + m.totalESIC, 0),
    totalPT: closedMonths.reduce((s, m) => s + m.totalPT, 0),
    totalTDS: closedMonths.reduce((s, m) => s + m.totalTDS, 0),
    monthsClosed: closedMonths.length,
  };

  db.lastSynced = new Date().toISOString();
  saveFiveYearPayrollDatabase(db);
  return db;
}

/**
 * 1-Click Export entire 5-Year Database as JSON file
 */
export function exportEntireDatabaseJSON(): void {
  const db = getFiveYearPayrollDatabase();
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(db, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `nexgen_5year_payroll_database_${Date.now()}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

/**
 * 1-Click Export a single Fiscal Year Archive as JSON file
 */
export function exportFiscalYearJSON(fiscalYear: string): void {
  const db = getFiveYearPayrollDatabase();
  const fyData = db.fiscalYears[fiscalYear];
  if (!fyData) return;

  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(fyData, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `payroll_archive_${fiscalYear.replace(/\s+/g, '_')}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

/**
 * Import a full 5-Year Database or single FY JSON
 */
export function importDatabaseFromJSON(jsonString: string): { success: boolean; message: string; count?: number } {
  try {
    const parsed = JSON.parse(jsonString);
    if (parsed.fiscalYears && typeof parsed.fiscalYears === 'object') {
      saveFiveYearPayrollDatabase(parsed);
      return {
        success: true,
        message: `Successfully imported 5-Year Database with ${Object.keys(parsed.fiscalYears).length} fiscal years.`,
        count: Object.keys(parsed.fiscalYears).length,
      };
    } else if (parsed.fiscalYear && Array.isArray(parsed.months)) {
      // Single FY imported
      const db = getFiveYearPayrollDatabase();
      db.fiscalYears[parsed.fiscalYear] = parsed;
      db.lastSynced = new Date().toISOString();
      saveFiveYearPayrollDatabase(db);
      return {
        success: true,
        message: `Successfully updated ${parsed.fiscalYear} archive with ${parsed.months.length} monthly registers.`,
        count: 1,
      };
    } else {
      return {
        success: false,
        message: 'Invalid JSON schema. Expected 5-year payroll archive structure.',
      };
    }
  } catch (err) {
    return {
      success: false,
      message: 'Failed to parse JSON file: ' + (err instanceof Error ? err.message : String(err)),
    };
  }
}
