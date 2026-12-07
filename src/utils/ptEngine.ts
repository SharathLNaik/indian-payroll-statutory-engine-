import { MasterPayrollRow, PTRuleState, StatutoryPTRow } from '../types/payroll';
import { parseNumber } from './salaryEngine';

export const DEFAULT_PT_RULES: PTRuleState[] = [
  {
    stateName: 'Karnataka',
    slabs: [
      { minGross: 0, maxGross: 24999, amount: 0 },
      { minGross: 25000, maxGross: Infinity, amount: 200 },
    ],
  },
  {
    stateName: 'Maharashtra',
    slabs: [
      { minGross: 0, maxGross: 7500, amount: 0 },
      { minGross: 7501, maxGross: 10000, amount: 175 },
      { minGross: 10001, maxGross: Infinity, amount: 200, febAmount: 300 },
    ],
  },
  {
    stateName: 'Telangana',
    slabs: [
      { minGross: 0, maxGross: 15000, amount: 0 },
      { minGross: 15001, maxGross: 20000, amount: 150 },
      { minGross: 20001, maxGross: Infinity, amount: 200 },
    ],
  },
  {
    stateName: 'Andhra Pradesh',
    slabs: [
      { minGross: 0, maxGross: 15000, amount: 0 },
      { minGross: 15001, maxGross: 20000, amount: 150 },
      { minGross: 20001, maxGross: Infinity, amount: 200 },
    ],
  },
  {
    stateName: 'West Bengal',
    slabs: [
      { minGross: 0, maxGross: 10000, amount: 0 },
      { minGross: 10001, maxGross: 15000, amount: 110 },
      { minGross: 15001, maxGross: 25000, amount: 130 },
      { minGross: 25001, maxGross: 40000, amount: 150 },
      { minGross: 40001, maxGross: Infinity, amount: 200 },
    ],
  },
  {
    stateName: 'Gujarat',
    slabs: [
      { minGross: 0, maxGross: 12000, amount: 0 },
      { minGross: 12001, maxGross: Infinity, amount: 200 },
    ],
  },
  {
    stateName: 'Tamil Nadu',
    slabs: [
      { minGross: 0, maxGross: 21000, amount: 0 },
      { minGross: 21001, maxGross: 30000, amount: 100 },
      { minGross: 30001, maxGross: Infinity, amount: 208 },
    ],
  },
  {
    stateName: 'Delhi',
    slabs: [{ minGross: 0, maxGross: Infinity, amount: 0 }],
  },
];

export const DEFAULT_PT_SLABS = DEFAULT_PT_RULES;

export function getSavedPTRules(): PTRuleState[] {
  try {
    const raw = localStorage.getItem('payroll_pt_rules_v1');
    return raw ? JSON.parse(raw) : DEFAULT_PT_RULES;
  } catch {
    return DEFAULT_PT_RULES;
  }
}

export function savePTRules(rules: PTRuleState[]): void {
  try {
    localStorage.setItem('payroll_pt_rules_v1', JSON.stringify(rules));
  } catch (e) {
    console.warn('Failed to save PT rules', e);
  }
}

export function calculatePTForRow(
  row: MasterPayrollRow,
  ptRules: PTRuleState[],
  month = 'September'
): StatutoryPTRow {
  const rawState = String(row.PT_StateName || row.Location || 'Karnataka').trim() || 'Karnataka';
  const grossSalary = parseNumber(row.Gross_Salary) || (parseNumber(row.BASIC_SALARY) + parseNumber(row.HOUSE_RENT_ALLOWANCE) + parseNumber(row.CONVEYANCE_ALLOWANCE) + parseNumber(row.OTHER_ALLOWANCE)) || 50000;
  const uploadedPt = parseNumber(row.PT_ded) || 200;
  const isFeb = String(month || '').toLowerCase().includes('feb');

  // Match state rule case-insensitively
  let stateRule = ptRules.find(
    (r) => String(r?.stateName || '').toLowerCase() === rawState.toLowerCase()
  );

  // Fallback to Karnataka if state not found
  if (!stateRule) {
    stateRule = ptRules.find((r) => String(r?.stateName || '').toLowerCase() === 'karnataka') || ptRules[0];
  }

  let calculatedPt = 0;
  let applicablePtSlab = 'No rule configured / Zero rate';

  if (stateRule && stateRule.slabs && stateRule.slabs.length > 0) {
    for (const slab of stateRule.slabs) {
      if (grossSalary >= slab.minGross && grossSalary <= slab.maxGross) {
        calculatedPt = isFeb && slab.febAmount !== undefined ? slab.febAmount : slab.amount;
        const maxText = slab.maxGross === Infinity ? 'above' : `to ₹${slab.maxGross.toLocaleString()}`;
        applicablePtSlab = `₹${slab.minGross.toLocaleString()} ${maxText} (Rate: ₹${calculatedPt})`;
        break;
      }
    }
  }

  const difference = Math.round((uploadedPt - calculatedPt) * 100) / 100;
  const status: 'MATCH' | 'MISMATCH' = Math.abs(difference) === 0 ? 'MATCH' : 'MISMATCH';

  return {
    employeeCode: String(row.Employee_Code || ''),
    employeeName: String(row.Employee_Name || ''),
    department: String(row.Department || 'General'),
    location: String(row.Location || 'Headquarters'),
    state: rawState || 'Karnataka',
    grossSalary,
    applicablePtSlab,
    calculatedPt,
    uploadedPt,
    difference,
    status,
  };
}
