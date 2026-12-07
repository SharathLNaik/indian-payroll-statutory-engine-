import { MASTER_DATA_DICTIONARY, DataDictionaryField } from '../data/dataDictionary';
import { AddonComponent, ColumnMappingItem, MasterPayrollRow } from '../types/payroll';
import { parseNumber } from './salaryEngine';

const SAVED_MAPPINGS_KEY = 'payroll_column_mappings_v1';
const SAVED_ADDONS_KEY = 'payroll_addon_components_v1';

export function getSavedAddonComponents(monthYear?: string): AddonComponent[] {
  try {
    const raw = localStorage.getItem(SAVED_ADDONS_KEY);
    if (!raw) return [];
    const parsed: AddonComponent[] = JSON.parse(raw);
    if (!monthYear) return parsed;
    return parsed.filter((a) => !a.monthYear || a.monthYear === 'ALL' || a.monthYear === monthYear);
  } catch {
    return [];
  }
}

export function saveAddonComponents(addons: AddonComponent[]): void {
  try {
    localStorage.setItem(SAVED_ADDONS_KEY, JSON.stringify(addons));
  } catch (e) {
    console.warn('Failed to save addon components', e);
  }
}

export function getSavedColumnMappings(): Record<string, string> {
  try {
    const raw = localStorage.getItem(SAVED_MAPPINGS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveColumnMappings(mappings: Record<string, string>): void {
  try {
    localStorage.setItem(SAVED_MAPPINGS_KEY, JSON.stringify(mappings));
  } catch (e) {
    console.warn('Failed to save column mappings', e);
  }
}

export function normalizeHeader(str: string): string {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

export function stripParentheses(str: string): string {
  return String(str || '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .trim();
}

/**
 * Common alternative aliases for standard payroll fields across HRMS systems
 * (Adrenalin, greytHR, Zoho People, SAP, Darwinbox, Excel, CSV exports).
 */
export const EXTRA_ALIASES_BY_FIELD: Record<string, string[]> = {
  Gross_Salary: [
    'Gross Salary', 'Gross', 'Total Gross', 'Gross Pay', 'Total Earnings', 'GROSS',
    'Gross_Salary', 'GrossSalary', 'Gross Salary (Uploaded)', 'Monthly Gross',
    'Salary', 'Monthly Salary', 'Total Salary', 'Gross Total', 'Gross Wages',
    'Gross Amount', 'CTC', 'Monthly CTC', 'Annual CTC', 'Total Amount', 'Amount',
    'Earned Gross', 'Gross Earnings Total', 'Pay', 'Total Pay', 'Fixed Salary',
    'Stipend', 'Compensation', 'Earned Amount', 'Gross Remuneration'
  ],
  BASIC_SALARY: [
    'Basic Salary', 'Basic', 'Basic Pay', 'BASIC', 'Basic_Salary', 'BasicSalary',
    'Earned Basic', 'Basic Wages', 'Basic_Pay', 'Basic Amount', 'Base Salary',
    'Base Pay', 'Basic Earnings'
  ],
  HOUSE_RENT_ALLOWANCE: [
    'House Rent Allowance', 'HRA', 'House Rent', 'HouseRentAllowance',
    'House Rent Allowance (HRA)', 'Earned HRA', 'HRA Allowance', 'HRA Amount',
    'Rent Allowance'
  ],
  CONVEYANCE_ALLOWANCE: [
    'Conveyance Allowance', 'Conveyance', 'CA', 'Conveyance Allowance (CA)',
    'Transport Allowance', 'Travel Allowance', 'Conveyance_Allowance', 'Commute Allowance'
  ],
  MEDICAL_ALLOWANCE: [
    'Medical Allowance', 'Medical', 'MA', 'Medical Allowance (MA)', 'Medical_Allowance',
    'Health Allowance'
  ],
  UNIFORM: [
    'Uniform', 'Uniform Allowance', 'Uniform_Allowance', 'Attire Allowance', 'Dress Allowance'
  ],
  OTHER_ALLOWANCE: [
    'Other Allowance', 'Special Allowance', 'Other', 'Special', 'SA',
    'Other Allowance / Special Allowance', 'Special_Allowance', 'Other_Allowance',
    'Supplementary Allowance', 'Allowances', 'Total Allowances', 'Miscellaneous Allowance',
    'Variable Allowance', 'Flexi Allowance'
  ],
  PERFORMANCE__SERVICE_QUALITY: [
    'Performance Service Quality', 'Service Quality', 'PSQ', 'Quality Bonus',
    'performance__service_quality', 'Service Quality Bonus'
  ],
  OVER_TIME_PAY: [
    'Overtime Pay', 'Overtime', 'OT', 'OT Pay', 'OT Amount', 'Over Time',
    'Overtime Pay (OT)', 'over_time_pay'
  ],
  PERFORMANCE_ALLOWANCE: [
    'Performance Allowance', 'Performance Bonus', 'Perf Allowance', 'Incentive',
    'performance_allowance', 'Monthly Incentive'
  ],
  VQAP: [
    'VQAP', 'Variable Quality Allowance', 'VQAP (Variable Quality Allowance)',
    'Variable Quality Pay', 'vqap'
  ],
  TRAVEL_ALLOWANCE: [
    'Travel Allowance', 'Tour Allowance', 'Travel Reimbursement', 'travel_allowance',
    'Duty Travel Allowance'
  ],
  PF_ded: [
    'PF', 'EPF', 'PF Ded', 'PF Deduction', 'Provident Fund', 'PF Employee', 'PF_ded',
    'Employee PF', 'EPF Employee', 'PF Amount', 'EPF_ded', 'Provident Fund (PF) Employee Share',
    'EPF Deduction', 'EE PF', 'PF Contribution', 'PF_Employee', 'PF (EE)', 'PF_EE',
    'PF DEDUCTION', 'PF SHARE', 'PF_SHARE', 'PROVIDENT FUND (PF)', 'PROVIDENT_FUND',
    'PF CONT.', 'PF CONT', 'EPF (EE)', 'EPF_EE', 'EPF DED', 'EPF SHARE', 'EPFO',
    'EE_PF', 'EE PF SHARE', 'PF_EE_SHARE', 'EMP PF', 'EMP_PF', 'EMPLOYEE PF SHARE',
    'PROVIDENT FUND EMPLOYEE SHARE', 'PF DEDUCTED', 'EPF DEDUCTED', 'Provident_Fund',
    'PF_Contribution', 'PF_Ded', 'EPF_Ded', 'PF Contribution (EE)'
  ],
  PT_ded: [
    'PT', 'Professional Tax', 'Prof Tax', 'PT Ded', 'PT Deduction', 'PT_ded',
    'Prof Tax Ded', 'PT Amount', 'Professional Tax (PT)', 'Prof. Tax', 'P-Tax', 'PTax',
    'P TAX', 'P_TAX', 'PROF TAX', 'PROF_TAX', 'PROFESSIONAL_TAX', 'PT DEDUCTION',
    'PT_DEDUCTION', 'PT_AMOUNT', 'PROFESSIONAL TAX DEDUCTION', 'PROFESSIONAL TAX (PT) DEDUCTION',
    'P.TAX', 'PTAX DED', 'Prof_Tax', 'Professional_Tax', 'PT_Amount', 'PT_Ded'
  ],
  TDS_ded: [
    'TDS', 'Income Tax', 'Tax', 'IT', 'TDS Ded', 'TDS Deduction', 'TDS_ded',
    'IT Ded', 'TDS Amount', 'Tax Deducted', 'Tax Deducted at Source (TDS)',
    'Income Tax Ded', 'Withholding Tax', 'TDS IT', 'T.D.S', 'T.D.S.', 'TDS_DEDUCTION',
    'TDS_AMOUNT', 'INCOME_TAX', 'INCOME TAX DEDUCTION', 'IT_DEDUCTION', 'IT DEDUCTION',
    'IT_DED', 'TAX DEDUCTED AT SOURCE', 'MONTHLY TDS', 'MONTHLY TAX', 'TAX DEDUCTION',
    'TAX_DEDUCTION', 'WITHHOLDING', 'TDS ON SALARY', 'TDS_Ded', 'Income_Tax', 'IT_Ded'
  ],
  ESI_ded: [
    'ESI', 'ESIC', 'ESI Ded', 'ESI Deduction', 'ESI_ded', 'Employee ESI',
    'ESI Employee', 'ESIC Ded', 'ESI Amount', 'Employee State Insurance (ESI) Employee Share',
    'ESIC Employee', 'EE ESI', 'ESI Contribution', 'ESI (EE)', 'ESI_EE',
    'ESI_DEDUCTION', 'ESIC_DEDUCTION', 'ESI SHARE', 'ESI_SHARE', 'EMPLOYEE STATE INSURANCE',
    'EMPLOYEE STATE INSURANCE (ESI)', 'ESI CONT.', 'ESI_AMOUNT', 'ESIC AMOUNT', 'ESIC CONT',
    'ESI_Ded', 'ESIC_Ded', 'ESI_Contribution'
  ],
  Total_Deduction: [
    'Total Deduction', 'Total Deductions', 'Total Ded', 'Deductions', 'TOTAL DEDUCTION',
    'Total_Deduction', 'Total_Deductions', 'TotalDeductions', 'Total Ded.',
    'Total Deduction (Uploaded)', 'Total Recovery', 'Gross Deductions', 'Total Deduct'
  ],
  Net_Salary: [
    'Net Salary', 'Net', 'Net Pay', 'Take Home', 'Net Amount', 'NET SALARY',
    'Net_Salary', 'NetSalary', 'Net Salary (Take Home)', 'Take Home Pay',
    'Net Payable', 'Disbursal Amount', 'Net Wages', 'In Hand', 'In-Hand Salary',
    'In Hand Salary', 'Take-Home', 'Final Payout', 'Net Transfer', 'Credit Amount',
    'Bank Transfer Amount', 'Net Take Home'
  ],
  Employee_Code: [
    'Employee Code', 'Emp Code', 'EmpCode', 'Emp ID', 'EmpID', 'Employee ID',
    'Staff ID', 'Code', 'Emp No', 'Employee No', 'Staff Code', 'Worker ID', 'ID',
    'Personnel ID', 'Badge No', 'Emp_Code', 'EMPLOYEE_CODE'
  ],
  Employee_Name: [
    'Employee Name', 'Emp Name', 'EmpName', 'Name', 'Full Name', 'FullName',
    'Employee', 'Staff Name', 'Worker Name', 'Associate Name', 'Candidate Name',
    'EMP_NAME', 'EMPLOYEE_NAME', 'Staff', 'Personnel Name', 'Member Name'
  ],
  Department: [
    'Department', 'Dept', 'Division', 'Cost Center', 'Department Name',
    'Dept Name', 'Unit', 'Business Unit', 'Team'
  ],
  Designation: [
    'Designation', 'Role', 'Position', 'Job Title', 'Title', 'Designation Name',
    'Post', 'Job Role'
  ],
  PT_StateName: [
    'PT State Name', 'PT State', 'State', 'Work Location State', 'Location State',
    'State Name', 'PT_State'
  ],
  PAN: [
    'PAN', 'PAN No', 'PAN Number', 'PAN Card', 'Pan No', 'PAN_NO'
  ],
  UAN_No: [
    'UAN', 'UAN No', 'UAN Number', 'PF UAN', 'Universal Account Number', 'UAN_NO'
  ],
  Bank_Account_Number: [
    'Bank Account Number', 'Account Number', 'Account No', 'Bank A/c No',
    'A/C NO', 'Acc No', 'Bank Account', 'A/C Number'
  ],
  Bank_name: [
    'Bank Name', 'Bank', 'Bank_Name', 'Bank Title'
  ],
  IFSCode: [
    'IFSC', 'IFSC Code', 'IFS Code', 'IFSC_Code'
  ],
  Days_in_Month: [
    'Days in Month', 'Month Days', 'Total Days', 'Calendar Days', 'Month Total Days'
  ],
  Days_Worked: [
    'Days Worked', 'Paid Days', 'Present Days', 'Worked Days', 'Payable Days', 'Attendance Days'
  ],
  LOP: [
    'Loss of Pay', 'LOP Days', 'Absent Days', 'LOP', 'NCP Days', 'Unpaid Days'
  ],
};

/**
 * Recognizes uploaded columns and aligns them to Master columns.
 */
export function recognizeColumns(
  uploadedHeaders: string[],
  customMappings?: Record<string, string>,
  sampleRow?: Record<string, any>
): {
  mappingItems: ColumnMappingItem[];
  mappedCount: number;
  totalSystemFields: number;
  hasUnmappedRequired: boolean;
  headerToSystemKey: Record<string, keyof MasterPayrollRow & string>;
} {
  const savedMappings = customMappings && Object.keys(customMappings).length > 0
    ? customMappings
    : getSavedColumnMappings();

  const normalizedUploadedMap = new Map<string, string>();
  const strippedUploadedMap = new Map<string, string>();

  uploadedHeaders.forEach((header) => {
    const norm = normalizeHeader(header);
    normalizedUploadedMap.set(norm, header);
    const strippedNorm = normalizeHeader(stripParentheses(header));
    if (strippedNorm && !strippedUploadedMap.has(strippedNorm)) {
      strippedUploadedMap.set(strippedNorm, header);
    }
  });

  const headerToSystemKey: Record<string, keyof MasterPayrollRow & string> = {};
  const mappingItems: ColumnMappingItem[] = [];
  let mappedCount = 0;
  let hasUnmappedRequired = false;

  const usedUploadedHeaders = new Set<string>();

  MASTER_DATA_DICTIONARY.forEach((dictField) => {
    let matchedUploadedHeader: string | null = null;
    let matchStatus: 'MATCH' | 'MANUAL' | 'MISSING' = 'MISSING';

    // 1. Check saved custom mapping first
    const savedMappedHeader = savedMappings[dictField.key];
    if (savedMappedHeader && uploadedHeaders.includes(savedMappedHeader)) {
      matchedUploadedHeader = savedMappedHeader;
      matchStatus = 'MANUAL';
    } else {
      // 2. Check exact uploaded header matches
      const strippedDisplay = stripParentheses(dictField.displayName);
      const fieldExtraAliases = EXTRA_ALIASES_BY_FIELD[dictField.key] || [];

      // A. Exact case-sensitive match
      if (uploadedHeaders.includes(dictField.key)) {
        matchedUploadedHeader = dictField.key;
        matchStatus = 'MATCH';
      } else if (uploadedHeaders.includes(dictField.displayName)) {
        matchedUploadedHeader = dictField.displayName;
        matchStatus = 'MATCH';
      } else if (uploadedHeaders.includes(strippedDisplay)) {
        matchedUploadedHeader = strippedDisplay;
        matchStatus = 'MATCH';
      } else {
        // B. Normalized exact key or display name
        const normKey = normalizeHeader(dictField.key);
        const normDisplay = normalizeHeader(dictField.displayName);
        const normStrippedDisplay = normalizeHeader(strippedDisplay);

        if (normalizedUploadedMap.has(normKey)) {
          matchedUploadedHeader = normalizedUploadedMap.get(normKey)!;
          matchStatus = 'MATCH';
        } else if (normalizedUploadedMap.has(normDisplay)) {
          matchedUploadedHeader = normalizedUploadedMap.get(normDisplay)!;
          matchStatus = 'MATCH';
        } else if (normalizedUploadedMap.has(normStrippedDisplay)) {
          matchedUploadedHeader = normalizedUploadedMap.get(normStrippedDisplay)!;
          matchStatus = 'MATCH';
        } else if (strippedUploadedMap.has(normStrippedDisplay)) {
          matchedUploadedHeader = strippedUploadedMap.get(normStrippedDisplay)!;
          matchStatus = 'MATCH';
        } else {
          // C. Check all dictionary aliases
          for (const alias of dictField.aliases) {
            const normAlias = normalizeHeader(alias);
            if (normalizedUploadedMap.has(normAlias)) {
              matchedUploadedHeader = normalizedUploadedMap.get(normAlias)!;
              matchStatus = 'MATCH';
              break;
            } else if (strippedUploadedMap.has(normAlias)) {
              matchedUploadedHeader = strippedUploadedMap.get(normAlias)!;
              matchStatus = 'MATCH';
              break;
            }
          }

          // D. Check field-specific extra aliases
          if (!matchedUploadedHeader) {
            for (const extra of fieldExtraAliases) {
              const normExtra = normalizeHeader(extra);
              if (normalizedUploadedMap.has(normExtra)) {
                matchedUploadedHeader = normalizedUploadedMap.get(normExtra)!;
                matchStatus = 'MATCH';
                break;
              } else if (strippedUploadedMap.has(normExtra)) {
                matchedUploadedHeader = strippedUploadedMap.get(normExtra)!;
                matchStatus = 'MATCH';
                break;
              }
            }
          }
        }
      }
    }

    if (matchedUploadedHeader && !usedUploadedHeaders.has(matchedUploadedHeader)) {
      usedUploadedHeaders.add(matchedUploadedHeader);
      headerToSystemKey[matchedUploadedHeader] = dictField.key;
      mappedCount++;

      mappingItems.push({
        uploadedColumn: matchedUploadedHeader,
        systemField: dictField.displayName,
        systemFieldKey: dictField.key,
        status: matchStatus,
        isRequired: dictField.isRequired,
        sampleValue: sampleRow ? String(sampleRow[matchedUploadedHeader] ?? '') : undefined,
      });
    } else {
      if (dictField.isRequired) {
        hasUnmappedRequired = true;
      }
      mappingItems.push({
        uploadedColumn: '— Not Found —',
        systemField: dictField.displayName,
        systemFieldKey: dictField.key,
        status: 'MISSING',
        isRequired: dictField.isRequired,
      });
    }
  });

  return {
    mappingItems,
    mappedCount,
    totalSystemFields: MASTER_DATA_DICTIONARY.length,
    hasUnmappedRequired,
    headerToSystemKey,
  };
}

/**
 * Detects extra columns in the uploaded register that are not part of standard 48 columns
 * and auto-proposes them as monthly Add-on Components.
 */
export function detectAddonComponentsFromHeaders(
  uploadedHeaders: string[],
  mappedHeaders: Set<string>,
  sampleRows: Record<string, any>[] = []
): AddonComponent[] {
  const unmapped = uploadedHeaders.filter((h) => !mappedHeaders.has(h));
  const detected: AddonComponent[] = [];

  unmapped.forEach((header) => {
    // Check if column has non-empty values or numeric values in sample rows
    let hasNumericData = false;
    for (const row of sampleRows.slice(0, 10)) {
      const val = row[header];
      if (val !== undefined && val !== null && val !== '') {
        const num = parseNumber(val);
        if (num !== 0) {
          hasNumericData = true;
          break;
        }
      }
    }

    const lower = String(header || '').toLowerCase();
    // Skip obvious metadata fields
    if (
      lower.includes('remarks') ||
      lower.includes('comment') ||
      lower.includes('notes') ||
      lower.includes('address') ||
      lower.includes('phone') ||
      lower.includes('email') ||
      lower.includes('photo') ||
      lower.includes('signature')
    ) {
      return;
    }

    // Determine Earning vs Deduction
    const isDeduction =
      lower.includes('ded') ||
      lower.includes('recovery') ||
      lower.includes('loan') ||
      lower.includes('advance') ||
      lower.includes('penalty') ||
      lower.includes('fine') ||
      lower.includes('canteen') ||
      lower.includes('club') ||
      lower.includes('fund') ||
      lower.includes('damage') ||
      lower.includes('insurance');

    const cleanName = header
      .replace(/_/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .trim();

    detected.push({
      id: `addon_${normalizeHeader(header)}`,
      name: cleanName ? cleanName.charAt(0).toUpperCase() + cleanName.slice(1) : (header || 'Addon Component'),
      columnKey: header,
      type: isDeduction ? 'DEDUCTION' : 'EARNING',
      affectsGross: !isDeduction,
      affectsEpfWages: false,
      affectsEsiWages: false,
      isTaxable: true,
      isActive: true,
      description: `Auto-detected from uploaded column "${header}"${hasNumericData ? ' with numeric values' : ''}`,
    });
  });

  return detected;
}

/**
 * Normalizes an uploaded raw row into a canonical MasterPayrollRow.
 * Automatically aligns diverse column header conventions (e.g. "Employee Name", "Emp Name",
 * "Name", "Gross", "Basic", "Net Pay") to internal system keys while preserving original properties.
 */
export function normalizeUploadedPayrollRow(
  rawRow: Record<string, any>,
  customMappings?: Record<string, string>,
  rowIndex = 0
): MasterPayrollRow {
  if (!rawRow || typeof rawRow !== 'object') {
    return {
      Employee_Code: `EMP${1001 + rowIndex}`,
      Employee_Name: `Employee ${rowIndex + 1}`,
      Department: 'General',
      Designation: 'Associate',
      Gross_Salary: 0,
      Net_Salary: 0,
    } as MasterPayrollRow;
  }

  const savedMappings = customMappings && Object.keys(customMappings).length > 0
    ? customMappings
    : getSavedColumnMappings();

  // Create lookup maps for raw keys
  const rawKeys = Object.keys(rawRow);
  const normalizedKeyToRawKey = new Map<string, string>();
  const strippedNormalizedKeyToRawKey = new Map<string, string>();

  rawKeys.forEach((key) => {
    const norm = normalizeHeader(key);
    normalizedKeyToRawKey.set(norm, key);
    const strippedNorm = normalizeHeader(stripParentheses(key));
    if (strippedNorm && !strippedNormalizedKeyToRawKey.has(strippedNorm)) {
      strippedNormalizedKeyToRawKey.set(strippedNorm, key);
    }
  });

  const getRawVal = (possibleKeys: string[]): any => {
    // 1. Direct exact key match
    for (const key of possibleKeys) {
      if (rawRow[key] !== undefined && rawRow[key] !== null && String(rawRow[key]).trim() !== '') {
        return rawRow[key];
      }
    }
    // 2. Normalized key match
    for (const key of possibleKeys) {
      const norm = normalizeHeader(key);
      const matchedRaw = normalizedKeyToRawKey.get(norm);
      if (
        matchedRaw &&
        rawRow[matchedRaw] !== undefined &&
        rawRow[matchedRaw] !== null &&
        String(rawRow[matchedRaw]).trim() !== ''
      ) {
        return rawRow[matchedRaw];
      }
    }
    // 3. Stripped parentheses normalized match
    for (const key of possibleKeys) {
      const strippedNorm = normalizeHeader(stripParentheses(key));
      const matchedRaw = strippedNormalizedKeyToRawKey.get(strippedNorm) || normalizedKeyToRawKey.get(strippedNorm);
      if (
        matchedRaw &&
        rawRow[matchedRaw] !== undefined &&
        rawRow[matchedRaw] !== null &&
        String(rawRow[matchedRaw]).trim() !== ''
      ) {
        return rawRow[matchedRaw];
      }
    }
    // 4. Substring prefix match for longer keys
    for (const key of possibleKeys) {
      const norm = normalizeHeader(stripParentheses(key));
      if (norm.length >= 4) {
        for (const rawK of rawKeys) {
          const rawNorm = normalizeHeader(stripParentheses(rawK));
          if (rawNorm === norm || (rawNorm.startsWith(norm) && rawNorm.length <= norm.length + 8)) {
            if (rawRow[rawK] !== undefined && rawRow[rawK] !== null && String(rawRow[rawK]).trim() !== '') {
              return rawRow[rawK];
            }
          }
        }
      }
    }
    return undefined;
  };

  // Helper to resolve string field by system key
  const resolveField = (systemKey: keyof MasterPayrollRow & string, defaultVal: any, extraAliases: string[] = []): any => {
    // 1. Check custom saved mapping
    const customMappedHeader = savedMappings[systemKey];
    if (
      customMappedHeader &&
      rawRow[customMappedHeader] !== undefined &&
      rawRow[customMappedHeader] !== null &&
      String(rawRow[customMappedHeader]).trim() !== ''
    ) {
      return rawRow[customMappedHeader];
    }

    // 2. Look up in MASTER_DATA_DICTIONARY and standard alias registry
    const dictDef = MASTER_DATA_DICTIONARY.find((f) => f.key === systemKey);
    const candidateKeys = [
      systemKey,
      ...(dictDef
        ? [
            dictDef.displayName,
            stripParentheses(dictDef.displayName),
            ...dictDef.aliases,
          ]
        : []),
      ...(EXTRA_ALIASES_BY_FIELD[systemKey] || []),
      ...extraAliases,
    ];

    const val = getRawVal(candidateKeys);
    return val !== undefined ? val : defaultVal;
  };

  // Helper to resolve numeric field with robust multi-format currency parsing
  const resolveNumericField = (
    systemKey: keyof MasterPayrollRow & string,
    defaultVal = 0,
    extraAliases: string[] = []
  ): number => {
    const raw = resolveField(systemKey, undefined, extraAliases);
    if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
      return parseNumber(raw);
    }
    return defaultVal;
  };

  // 1. Employee Code
  let empCode = resolveField('Employee_Code', '', EXTRA_ALIASES_BY_FIELD.Employee_Code || []);
  if (!empCode || String(empCode).trim() === '') {
    empCode = `EMP${1001 + rowIndex}`;
  } else {
    empCode = String(empCode).trim();
  }

  // 2. Employee Name
  let empName = resolveField('Employee_Name', '', EXTRA_ALIASES_BY_FIELD.Employee_Name || []);
  if (!empName || String(empName).trim() === '') {
    // Fallback: search any string property that looks like a person's name
    for (const k of rawKeys) {
      const lower = k.toLowerCase();
      if (
        (lower.includes('name') || lower.includes('employee') || lower.includes('staff')) &&
        !lower.includes('father') &&
        !lower.includes('bank') &&
        !lower.includes('dept') &&
        !lower.includes('department') &&
        !lower.includes('company') &&
        !lower.includes('state')
      ) {
        const candidate = rawRow[k];
        if (candidate && typeof candidate === 'string' && candidate.trim() !== '') {
          empName = candidate.trim();
          break;
        }
      }
    }
  }
  if (!empName || String(empName).trim() === '') {
    empName = `Employee ${rowIndex + 1}`;
  } else {
    empName = String(empName).trim();
  }

  const dept = String(resolveField('Department', 'General', EXTRA_ALIASES_BY_FIELD.Department || [])).trim() || 'General';
  const designation = String(resolveField('Designation', 'Associate', EXTRA_ALIASES_BY_FIELD.Designation || [])).trim() || 'Associate';
  const company = String(resolveField('Company', 'NexGen Technologies', ['Entity', 'Organization', 'Employer', 'Company Name'])).trim() || 'NexGen Technologies';
  const location = String(resolveField('Location', 'Bangalore', ['City', 'Branch', 'Office', 'Work Location'])).trim() || 'Bangalore';
  const statusDesc = String(resolveField('Status_Description', 'Active', ['Status', 'Emp Status', 'Employment Status'])).trim() || 'Active';
  const ptState = String(resolveField('PT_StateName', 'Karnataka', EXTRA_ALIASES_BY_FIELD.PT_StateName || [])).trim() || 'Karnataka';

  // Earnings Components
  let basic = resolveNumericField('BASIC_SALARY', 0, EXTRA_ALIASES_BY_FIELD.BASIC_SALARY || []);
  let hra = resolveNumericField('HOUSE_RENT_ALLOWANCE', 0, EXTRA_ALIASES_BY_FIELD.HOUSE_RENT_ALLOWANCE || []);
  const conveyance = resolveNumericField('CONVEYANCE_ALLOWANCE', 0, EXTRA_ALIASES_BY_FIELD.CONVEYANCE_ALLOWANCE || []);
  const medical = resolveNumericField('MEDICAL_ALLOWANCE', 0, EXTRA_ALIASES_BY_FIELD.MEDICAL_ALLOWANCE || []);
  const uniform = resolveNumericField('UNIFORM', 0, EXTRA_ALIASES_BY_FIELD.UNIFORM || []);
  let other = resolveNumericField('OTHER_ALLOWANCE', 0, EXTRA_ALIASES_BY_FIELD.OTHER_ALLOWANCE || []);

  const perfQuality = resolveNumericField('PERFORMANCE__SERVICE_QUALITY', 0, EXTRA_ALIASES_BY_FIELD.PERFORMANCE__SERVICE_QUALITY || []);
  const overtime = resolveNumericField('OVER_TIME_PAY', 0, EXTRA_ALIASES_BY_FIELD.OVER_TIME_PAY || []);
  const perfAllowance = resolveNumericField('PERFORMANCE_ALLOWANCE', 0, EXTRA_ALIASES_BY_FIELD.PERFORMANCE_ALLOWANCE || []);
  const vqap = resolveNumericField('VQAP', 0, EXTRA_ALIASES_BY_FIELD.VQAP || []);
  const travel = resolveNumericField('TRAVEL_ALLOWANCE', 0, EXTRA_ALIASES_BY_FIELD.TRAVEL_ALLOWANCE || []);

  // Arrears
  const arrBasic = resolveNumericField('ARREARS_BASIC_SALARY', 0, ['Arrears Basic', 'Arr Basic', 'Arrear Basic']);
  const arrHra = resolveNumericField('ARREARS_HOUSE_RENT_ALLOWANCE', 0, ['Arrears HRA', 'Arr HRA', 'Arrear HRA']);
  const arrConveyance = resolveNumericField('ARREARS_CONVEYANCE_ALLOWANCE', 0, ['Arrears Conveyance', 'Arr Conveyance']);
  const arrMedical = resolveNumericField('ARREARS_MEDICAL_ALLOWANCE', 0, ['Arrears Medical', 'Arr Medical']);
  const arrUniform = resolveNumericField('ARREARS_UNIFORM', 0, ['Arrears Uniform', 'Arr Uniform']);

  // Gross Salary
  let gross = resolveNumericField('Gross_Salary', 0, EXTRA_ALIASES_BY_FIELD.Gross_Salary || []);

  // Deductions
  let pfDed = resolveNumericField('PF_ded', 0, EXTRA_ALIASES_BY_FIELD.PF_ded || []);
  let ptDed = resolveNumericField('PT_ded', 0, EXTRA_ALIASES_BY_FIELD.PT_ded || []);
  let tdsDed = resolveNumericField('TDS_ded', 0, EXTRA_ALIASES_BY_FIELD.TDS_ded || []);
  let esiDed = resolveNumericField('ESI_ded', 0, EXTRA_ALIASES_BY_FIELD.ESI_ded || []);
  const arrPf = resolveNumericField('ArrPf_Ded', 0, ['Arrears PF', 'Arr PF', 'Arrear PF']);
  const otherDed = resolveNumericField('OTHER_DEDUCTION', 0, ['Other Deduction', 'Other Ded', 'Misc Deduction']);
  const cmd = resolveNumericField('CMD', 0, ['CMD', 'Club Recovery', 'Damage Recovery']);
  const vpf = resolveNumericField('VPF_ded', 0, ['VPF', 'Voluntary PF']);
  const cess = resolveNumericField('Cess_ded', 0, ['Cess', 'Education Cess']);
  const surcharge = resolveNumericField('Surcharge_ded', 0, ['Surcharge']);
  const it = resolveNumericField('IT_ded', 0, ['IT', 'Income Tax Direct']);

  let totalDed = resolveNumericField('Total_Deduction', 0, EXTRA_ALIASES_BY_FIELD.Total_Deduction || []);
  let net = resolveNumericField('Net_Salary', 0, EXTRA_ALIASES_BY_FIELD.Net_Salary || []);

  // Smart Failsafe 1: If Gross was not recognized yet, search any unmapped numeric column containing salary/amount keywords
  if (gross === 0) {
    for (const k of rawKeys) {
      const kLow = k.toLowerCase();
      if (
        (kLow.includes('salary') ||
          kLow.includes('gross') ||
          kLow.includes('ctc') ||
          kLow.includes('pay') ||
          kLow.includes('amount') ||
          kLow.includes('wage') ||
          kLow.includes('stipend') ||
          kLow.includes('compensation') ||
          kLow.includes('earning')) &&
        !kLow.includes('ded') &&
        !kLow.includes('tax') &&
        !kLow.includes('net') &&
        !kLow.includes('basic') &&
        !kLow.includes('hra')
      ) {
        const parsed = parseNumber(rawRow[k]);
        if (parsed > gross) {
          gross = parsed;
        }
      }
    }
  }

  // Smart Failsafe 2: If Gross is still 0, sum up all available earnings
  const sumEarnings =
    basic +
    hra +
    conveyance +
    medical +
    uniform +
    other +
    perfQuality +
    overtime +
    perfAllowance +
    vqap +
    travel +
    arrBasic +
    arrHra +
    arrConveyance +
    arrMedical +
    arrUniform;

  if (gross === 0 && sumEarnings > 0) {
    gross = sumEarnings;
  }

  // Smart Failsafe 3: If Gross is still 0 but Net was provided
  if (gross === 0 && net > 0) {
    const knownDeds = totalDed || (pfDed + ptDed + tdsDed + esiDed + otherDed + vpf);
    gross = net + knownDeds;
  }

  // Smart Failsafe 4: If Gross was uploaded but Basic was not explicitly broken down
  // (Standard practice in simple dummy uploads with only Gross/Salary):
  if (gross > 0 && basic === 0) {
    // 50% Basic as per Indian Code on Wages statutory standard
    basic = Math.round(gross * 0.5);
    if (hra === 0) {
      hra = Math.round(basic * 0.4);
    }
    if (other === 0) {
      other = Math.max(0, gross - (basic + hra + conveyance + medical + uniform));
    }
  }

  // Smart Failsafe 5: Automatic Statutory Computation for Dummy Data / Registers without Explicit Deductions
  // If Gross > 0, calculate statutory deductions compliant with Indian Labour Code & tax rules:
  // 1. PF (EPF Employee Share): 12% of Basic wages (capped at statutory wage ceiling ₹25,000 -> max ₹3,000)
  if (pfDed === 0 && gross > 0) {
    const pfWage = Math.min(basic > 0 ? basic : Math.round(gross * 0.5), 25000);
    pfDed = Math.round(pfWage * 0.12);
  }

  // 2. PT (Professional Tax): Standard state slab (₹200/mo for gross >= ₹15,000, or slab based on state)
  if (ptDed === 0 && gross > 0) {
    const stateName = ptState.toLowerCase();
    if (stateName.includes('maharashtra')) {
      ptDed = gross > 10000 ? 200 : (gross > 7500 ? 175 : 0);
    } else if (stateName.includes('delhi')) {
      ptDed = 0;
    } else {
      ptDed = gross >= 15000 ? 200 : (gross >= 10000 ? 150 : 0);
    }
  }

  // 3. ESI: 0.75% for gross <= 21,000 (statutory limit)
  if (esiDed === 0 && gross > 0 && gross <= 21000) {
    esiDed = Math.ceil(gross * 0.0075);
  }

  // 4. TDS: Estimated monthly withholding if annual projected gross > 6L
  if (tdsDed === 0 && gross > 0) {
    const annualEst = gross * 12;
    if (annualEst > 1200000) {
      // Standard tax bracket
      tdsDed = Math.round((annualEst - 1200000) * 0.15 / 12);
    } else if (annualEst > 800000) {
      // Nominal standard TDS estimate
      tdsDed = Math.round(gross * 0.03);
    }
  }

  // Deductions balancing
  const sumDeds = pfDed + ptDed + tdsDed + esiDed + arrPf + otherDed + cmd + vpf + cess + surcharge + it;
  if (totalDed === 0 && sumDeds > 0) {
    totalDed = sumDeds;
  }

  // Net Salary balancing
  if (net === 0 && gross > 0) {
    net = Math.max(0, gross - totalDed);
  } else if (net > 0 && totalDed === 0 && gross > net) {
    totalDed = Math.max(0, gross - net);
  }

  const pan = String(resolveField('PAN', '', EXTRA_ALIASES_BY_FIELD.PAN || [])).trim().toUpperCase();
  const uan = String(resolveField('UAN_No', '', EXTRA_ALIASES_BY_FIELD.UAN_No || [])).trim();
  const bankName = String(resolveField('Bank_name', '', EXTRA_ALIASES_BY_FIELD.Bank_name || [])).trim();
  const bankAccount = String(resolveField('Bank_Account_Number', '', EXTRA_ALIASES_BY_FIELD.Bank_Account_Number || [])).trim();
  const ifsc = String(resolveField('IFSCode', '', EXTRA_ALIASES_BY_FIELD.IFSCode || [])).trim();

  const daysInMonth = resolveNumericField('Days_in_Month', 30, EXTRA_ALIASES_BY_FIELD.Days_in_Month || []) || 30;
  const daysWorked = resolveNumericField('Days_Worked', 30, EXTRA_ALIASES_BY_FIELD.Days_Worked || []) || 30;
  const lop = resolveNumericField('LOP', 0, EXTRA_ALIASES_BY_FIELD.LOP || []);
  const arrearsDays = resolveNumericField('Arrears_Days', 0, ['Arrears Days', 'Arr Days']);

  const doj = String(resolveField('Date_Of_Joining', '', ['Date of Joining', 'DOJ', 'Joining Date'])).trim();
  const dob = String(resolveField('Date_of_Birth', '', ['Date of Birth', 'DOB', 'Birth Date'])).trim();
  const fatherName = String(resolveField('Father_Name', '', ['Father Name', 'Fathername', 'Fathers Name', 'Guardian Name'])).trim();
  const month = String(resolveField('Month', 'September', ['Month', 'Payroll Month'])).trim();
  const year = resolveField('Year', 2026, ['Year', 'Payroll Year']);

  // Create complete normalized record containing both canonical fields and original properties
  const normalized: MasterPayrollRow = {
    ...rawRow,
    Month: month,
    Year: year,
    Employee_Code: empCode,
    Employee_Name: empName,
    Department: dept,
    Designation: designation,
    Company: company,
    Location: location,
    Status_Description: statusDesc,
    PT_StateName: ptState,
    BASIC_SALARY: basic,
    HOUSE_RENT_ALLOWANCE: hra,
    CONVEYANCE_ALLOWANCE: conveyance,
    MEDICAL_ALLOWANCE: medical,
    UNIFORM: uniform,
    OTHER_ALLOWANCE: other,
    PERFORMANCE__SERVICE_QUALITY: perfQuality,
    OVER_TIME_PAY: overtime,
    PERFORMANCE_ALLOWANCE: perfAllowance,
    VQAP: vqap,
    TRAVEL_ALLOWANCE: travel,
    ARREARS_BASIC_SALARY: arrBasic,
    ARREARS_HOUSE_RENT_ALLOWANCE: arrHra,
    ARREARS_CONVEYANCE_ALLOWANCE: arrConveyance,
    ARREARS_MEDICAL_ALLOWANCE: arrMedical,
    ARREARS_UNIFORM: arrUniform,
    Arrears_Days: arrearsDays,
    Gross_Salary: gross,
    PF_ded: pfDed,
    PT_ded: ptDed,
    TDS_ded: tdsDed,
    ESI_ded: esiDed,
    ArrPf_Ded: arrPf,
    OTHER_DEDUCTION: otherDed,
    CMD: cmd,
    VPF_ded: vpf,
    Cess_ded: cess,
    Surcharge_ded: surcharge,
    IT_ded: it,
    Total_Deduction: totalDed,
    Net_Salary: net,
    PAN: pan,
    UAN_No: uan,
    Bank_name: bankName,
    Bank_Account_Number: bankAccount,
    IFSCode: ifsc,
    Days_in_Month: daysInMonth,
    Days_Worked: daysWorked,
    LOP: lop,
    Date_Of_Joining: doj,
    Date_of_Birth: dob,
    Father_Name: fatherName,
  };

  return normalized;
}

/**
 * Normalizes an array of uploaded rows and gathers all present headers.
 */
export function normalizeUploadedPayrollRows(
  rawRows: Record<string, any>[],
  customMappings?: Record<string, string>
): {
  normalizedRows: MasterPayrollRow[];
  headers: string[];
} {
  if (!rawRows || rawRows.length === 0) {
    return { normalizedRows: [], headers: [] };
  }

  const normalizedRows = rawRows.map((row, idx) =>
    normalizeUploadedPayrollRow(row, customMappings, idx)
  );

  // Collect union of all keys
  const headerSet = new Set<string>();
  normalizedRows.forEach((r) => {
    Object.keys(r).forEach((k) => headerSet.add(k));
  });

  return {
    normalizedRows,
    headers: Array.from(headerSet),
  };
}
