/**
 * Unit Tests for Section 192 Automated Monthly TDS Calculation Engine
 * Covers:
 * 1. Prompt Example Test: Fixed Rs 15,00,000, Variable Rs 3,00,000, New Regime, Std Ded Rs 75,000, 4% Cess
 * 2. Below threshold (taxable income <= rebate limit -> TDS = 0)
 * 3. Above threshold without variable pay
 * 4. Variable payout crossing the threshold (pushes income above 87A rebate)
 * 5. Multiple variable payouts in the same year (incremental marginal rate check)
 * 6. Old Tax Regime with Chapter VI-A deductions (80C, 80D, HRA)
 * 7. Mid-year joiner (prorated months and Form 12B previous employer income)
 * 8. Marginal Relief near Section 87A rebate threshold
 * 9. Negative/zero TDS protection (no negative payroll deduction)
 */

import {
  calculateSection192MonthlyTDS,
  computeCompleteAnnualTax,
  DEFAULT_NEW_REGIME_CONFIG_2026_27,
  DEFAULT_OLD_REGIME_CONFIG,
  DEFAULT_NEW_REGIME_CONFIG_2024_25,
  MonthlyTDSInput,
  TDSRegimeConfig,
} from '../services/tdsCalculationService';

export interface TestResultItem {
  name: string;
  passed: boolean;
  expected: any;
  actual: any;
  details: string;
}

export function runAllTDSTests(customConfig?: TDSRegimeConfig): {
  total: number;
  passed: number;
  failed: number;
  results: TestResultItem[];
} {
  const configNew = customConfig || DEFAULT_NEW_REGIME_CONFIG_2026_27;
  const configOld = DEFAULT_OLD_REGIME_CONFIG;
  const results: TestResultItem[] = [];

  // ---------------------------------------------------------------------------
  // TEST 1: PROMPT ACCEPTANCE CRITERIA
  // Fixed annual gross Rs 15,00,000, variable Rs 3,00,000 paid in one month,
  // New regime, standard deduction Rs 75,000, 4% cess.
  // Expected: Fixed TDS = Rs 8,125/month; Variable TDS = Rs 53,300; TDS in payout month = Rs 61,425.
  // ---------------------------------------------------------------------------
  {
    const input: MonthlyTDSInput = {
      employeeCode: 'TEST_EMP_PROMPT',
      employeeName: 'Vikram Mehta',
      pan: 'ABCDE1234F',
      department: 'Engineering',
      fixedGross: 125000, // Rs 1,25,000 / month = Rs 15,00,000 annual
      variableGross: 300000, // Rs 3,00,000 one-time variable bonus
      ytdFixedGross: 0,
      ytdTdsDeducted: 0,
      payrollMonth: 'April 2026',
      payrollMonthIndex: 1, // April = 12 remaining months
      financialYear: '2026-27',
      selectedRegime: 'NEW',
    };

    const res = calculateSection192MonthlyTDS(input, configNew);
    const passed =
      res.monthlyFixedTds === 8125 &&
      res.variableTds === 53300 &&
      res.totalMonthlyTds === 61425;

    results.push({
      name: 'Test 1 (Prompt Acceptance Criteria): Fixed Rs 15L + Variable Rs 3L New Regime',
      passed,
      expected: { fixedTds: 8125, variableTds: 53300, totalTds: 61425 },
      actual: {
        fixedTds: res.monthlyFixedTds,
        variableTds: res.variableTds,
        totalTds: res.totalMonthlyTds,
      },
      details: `Fixed TDS: ₹${res.monthlyFixedTds}, Variable TDS: ₹${res.variableTds}, Payout Month TDS: ₹${res.totalMonthlyTds}`,
    });
  }

  // ---------------------------------------------------------------------------
  // TEST 2: BELOW THRESHOLD (TDS = 0)
  // Annual gross Rs 7,00,000, New Regime -> Taxable after std ded = 6,25,000 <= 12,00,000 rebate limit.
  // Expected: Fixed TDS = Rs 0, Variable TDS = Rs 0, Total = Rs 0.
  // ---------------------------------------------------------------------------
  {
    const input: MonthlyTDSInput = {
      employeeCode: 'TEST_BELOW_THRESHOLD',
      employeeName: 'Pooja Verma',
      pan: 'BCDEF2345G',
      department: 'Operations',
      fixedGross: 58333.33, // ~Rs 7L annual
      variableGross: 0,
      ytdFixedGross: 0,
      ytdTdsDeducted: 0,
      payrollMonth: 'April 2026',
      payrollMonthIndex: 1,
      financialYear: '2026-27',
      selectedRegime: 'NEW',
    };

    const res = calculateSection192MonthlyTDS(input, configNew);
    const passed = res.totalMonthlyTds === 0 && res.monthlyFixedTds === 0;

    results.push({
      name: 'Test 2: Below 87A Rebate Threshold (Taxable <= 12L)',
      passed,
      expected: { monthlyFixedTds: 0, totalMonthlyTds: 0 },
      actual: { monthlyFixedTds: res.monthlyFixedTds, totalMonthlyTds: res.totalMonthlyTds },
      details: `Taxable Income: ₹${res.taxableIncome.toLocaleString()}, 87A Rebate Applied, TDS = ₹0`,
    });
  }

  // ---------------------------------------------------------------------------
  // TEST 3: ABOVE THRESHOLD WITHOUT VARIABLE PAY
  // Fixed annual gross Rs 18,00,000 (Monthly Rs 1,50,000), New Regime.
  // Taxable = 18,00,000 - 75,000 = 17,25,000.
  // Base Tax = 1,45,000. Cess (4%) = 5,800. Total = 1,50,800.
  // Monthly Fixed TDS = 1,50,800 / 12 = Rs 12,567.
  // ---------------------------------------------------------------------------
  {
    const input: MonthlyTDSInput = {
      employeeCode: 'TEST_ABOVE_THRESHOLD_NO_VAR',
      employeeName: 'Rahul Sen',
      pan: 'CDEFG3456H',
      department: 'Sales',
      fixedGross: 150000, // Rs 18,00,000 annual
      variableGross: 0,
      ytdFixedGross: 0,
      ytdTdsDeducted: 0,
      payrollMonth: 'April 2026',
      payrollMonthIndex: 1,
      financialYear: '2026-27',
      selectedRegime: 'NEW',
    };

    const res = calculateSection192MonthlyTDS(input, configNew);
    const passed = res.monthlyFixedTds === 12567 && res.variableTds === 0;

    results.push({
      name: 'Test 3: Above Threshold Regular Fixed Salary (No Variable Pay)',
      passed,
      expected: { monthlyFixedTds: 12567, variableTds: 0 },
      actual: { monthlyFixedTds: res.monthlyFixedTds, variableTds: res.variableTds },
      details: `Annual Tax: ₹${res.totalAnnualTax.toLocaleString()}, Monthly Fixed TDS: ₹${res.monthlyFixedTds}`,
    });
  }

  // ---------------------------------------------------------------------------
  // TEST 4: VARIABLE PAYOUT CROSSING THE THRESHOLD
  // Fixed annual gross Rs 12,00,000 (Taxable = 11,25,000 <= 12L rebate limit -> Fixed TDS = 0).
  // In September, Variable Pay of Rs 3,00,000 is awarded.
  // Total taxable becomes 14,25,000 (> 12L).
  // Total tax with variable = Rs 97,500. Without variable = Rs 0.
  // Incremental Variable TDS = Rs 97,500.
  // ---------------------------------------------------------------------------
  {
    const input: MonthlyTDSInput = {
      employeeCode: 'TEST_CROSSING_THRESHOLD',
      employeeName: 'Ananya Roy',
      pan: 'DEFGH4567I',
      department: 'Marketing',
      fixedGross: 100000, // Rs 12,00,000 annual
      variableGross: 300000,
      ytdFixedGross: 500000,
      ytdTdsDeducted: 0,
      payrollMonth: 'September 2026',
      payrollMonthIndex: 6, // 7 remaining months
      financialYear: '2026-27',
      selectedRegime: 'NEW',
    };

    const res = calculateSection192MonthlyTDS(input, configNew);
    // Fixed taxable = 11,25,000 <= 12,00,000 rebate limit -> Tax on fixed is 0, so monthlyFixedTds = 0.
    // Total taxable with var = 14,25,000 -> Tax is 97,500. Incremental variable TDS = 97,500.
    const passed =
      res.step1Fixed.totalAnnualTaxOnFixed === 0 &&
      res.variableTds === 97500 &&
      res.totalMonthlyTds === 97500;

    results.push({
      name: 'Test 4: Variable Payout Crossing 87A Rebate Threshold',
      passed,
      expected: { fixedTds: 0, variableTds: 97500, totalTds: 97500 },
      actual: {
        fixedTds: res.monthlyFixedTds,
        variableTds: res.variableTds,
        totalTds: res.totalMonthlyTds,
      },
      details: `Fixed Tax = ₹0; Variable Payout pushes taxable income to ₹14.25L; Incremental Variable TDS = ₹${res.variableTds}`,
    });
  }

  // ---------------------------------------------------------------------------
  // TEST 5: MULTIPLE VARIABLE PAYOUTS IN THE SAME YEAR
  // Employee receives 1st variable pay of Rs 1,00,000 in Q1 (already accounted in priorVariablePayoutsYTD).
  // Receives 2nd variable pay of Rs 2,00,000 in September.
  // Incremental tax must compute on the layer from (Fixed + PriorVar) to (Fixed + PriorVar + CurrentVar).
  // ---------------------------------------------------------------------------
  {
    const input: MonthlyTDSInput = {
      employeeCode: 'TEST_MULTIPLE_VAR',
      employeeName: 'Sanjay Nair',
      pan: 'EFGHI5678J',
      department: 'Product',
      fixedGross: 125000, // Rs 15L annual, Taxable fixed = 14.25L
      variableGross: 200000, // Current variable
      priorVariablePayoutsYTD: 100000, // Prior variable already paid
      ytdFixedGross: 625000,
      ytdTdsDeducted: 40625, // 5 months of 8125
      payrollMonth: 'September 2026',
      payrollMonthIndex: 6,
      financialYear: '2026-27',
      selectedRegime: 'NEW',
    };

    const res = calculateSection192MonthlyTDS(input, configNew);
    // Tax without current var: 14.25L + 1.0L = 15.25L.
    // In 15.25L: 12L-15.25L has 3.25L @ 15% = 48,750 (with base 60,000 = 108,750 * 1.04 = 113,100).
    // Tax with current var: 14.25L + 1.0L + 2.0L = 17.25L.
    // In 17.25L: Tax = 150,800.
    // Difference = 150,800 - 113,100 = 37,700.
    const passed = res.variableTds === 37700 && res.monthlyFixedTds === 8125;

    results.push({
      name: 'Test 5: Multiple Variable Payouts (Incremental Marginal Rate)',
      passed,
      expected: { variableTds: 37700, monthlyFixedTds: 8125 },
      actual: { variableTds: res.variableTds, monthlyFixedTds: res.monthlyFixedTds },
      details: `Incremental tax on second bonus (₹2L) above prior bonus (₹1L) = ₹${res.variableTds}`,
    });
  }

  // ---------------------------------------------------------------------------
  // TEST 6: OLD TAX REGIME WITH CHAPTER VI-A (80C, 80D, HRA)
  // Annual gross Rs 12,00,000 (Monthly Rs 1,00,000).
  // Standard Ded = Rs 50,000.
  // 80C = Rs 1,50,000, 80D = Rs 25,000, HRA exemption = Rs 1,20,000.
  // Total deductions = 50,000 + 1,50,000 + 25,000 + 1,20,000 = Rs 3,45,000.
  // Taxable income = 12,00,000 - 3,45,000 = Rs 8,55,000.
  // Old Slabs: 0-2.5L: 0, 2.5-5L: 12,500, 5-8.55L: 3,55,000 * 20% = 71,000.
  // Base Tax = 83,500. Cess 4% = 3,340. Total = 86,840.
  // Monthly TDS = 86,840 / 12 = Rs 7,237.
  // ---------------------------------------------------------------------------
  {
    const input: MonthlyTDSInput = {
      employeeCode: 'TEST_OLD_REGIME',
      employeeName: 'Deepak Joshi',
      pan: 'FGHIJ6789K',
      department: 'Finance',
      fixedGross: 100000,
      variableGross: 0,
      ytdFixedGross: 0,
      ytdTdsDeducted: 0,
      payrollMonth: 'April 2026',
      payrollMonthIndex: 1,
      financialYear: '2026-27',
      selectedRegime: 'OLD',
      taxProfile: {
        declared80C: 150000,
        declared80D: 25000,
        declaredHraExemption: 120000,
      },
    };

    const res = calculateSection192MonthlyTDS(input, configOld);
    const passed = res.totalAnnualTax === 86840 && res.monthlyFixedTds === 7237;

    results.push({
      name: 'Test 6: Old Regime with 80C, 80D, and HRA Exemption',
      passed,
      expected: { totalAnnualTax: 86840, monthlyFixedTds: 7237 },
      actual: { totalAnnualTax: res.totalAnnualTax, monthlyFixedTds: res.monthlyFixedTds },
      details: `Taxable Income: ₹${res.taxableIncome.toLocaleString()}, Annual Tax: ₹${res.totalAnnualTax.toLocaleString()}, Monthly: ₹${res.monthlyFixedTds}`,
    });
  }

  // ---------------------------------------------------------------------------
  // TEST 7: MID-YEAR JOINER (Prorated remaining months & Form 12B)
  // Joined in July (Month index 4 -> 9 remaining months).
  // Monthly fixed = Rs 1,50,000. Prior employer income = Rs 4,50,000. Prior TDS = Rs 20,000.
  // Projected annual fixed = 0 + (1,50,000 * 9) + 4,50,000 = 18,00,000.
  // Taxable = 17,25,000. Total annual tax = 1,50,800.
  // Net tax remaining = 1,50,800 - 20,000 = 1,30,800.
  // Monthly TDS = 1,30,800 / 9 = Rs 14,533.
  // ---------------------------------------------------------------------------
  {
    const input: MonthlyTDSInput = {
      employeeCode: 'TEST_MIDYEAR_JOINER',
      employeeName: 'Kavita Chawla',
      pan: 'GHIJK7890L',
      department: 'HR',
      fixedGross: 150000,
      variableGross: 0,
      ytdFixedGross: 0,
      ytdTdsDeducted: 0,
      payrollMonth: 'July 2026',
      payrollMonthIndex: 4,
      financialYear: '2026-27',
      selectedRegime: 'NEW',
      taxProfile: {
        dateOfJoining: '2026-07-01',
        previousEmployerIncome: 450000,
        previousEmployerTds: 20000,
      },
    };

    const res = calculateSection192MonthlyTDS(input, configNew);
    const passed = res.step1Fixed.remainingMonths === 9 && res.monthlyFixedTds === 14533;

    results.push({
      name: 'Test 7: Mid-Year Joiner (Prorated 9 Months + Form 12B Prior Employer)',
      passed,
      expected: { remainingMonths: 9, monthlyFixedTds: 14533 },
      actual: { remainingMonths: res.step1Fixed.remainingMonths, monthlyFixedTds: res.monthlyFixedTds },
      details: `Remaining Months: ${res.step1Fixed.remainingMonths}, Deducted Prior Employer TDS: ₹20,000, Monthly TDS: ₹${res.monthlyFixedTds}`,
    });
  }

  // ---------------------------------------------------------------------------
  // TEST 8: MARGINAL RELIEF NEAR SECTION 87A REBATE THRESHOLD
  // New Regime: Taxable income slightly exceeds rebate limit of Rs 7,00,000 (using FY 24-25 config)
  // Taxable income = Rs 7,10,000 (Excess = Rs 10,000).
  // Slabs: 0-3L 0, 3-7L (4L @ 5%) = 20,000, 7-7.1L (10k @ 10%) = 1,000. Base tax = 21,000.
  // Base tax (21,000) > excess income (10,000). Marginal relief = 21,000 - 10,000 = 11,000.
  // Net base tax = 10,000. Cess (4%) = 400. Total tax = Rs 10,400.
  // ---------------------------------------------------------------------------
  {
    const config24 = DEFAULT_NEW_REGIME_CONFIG_2024_25;
    const taxRes = computeCompleteAnnualTax(710000, config24);
    const passed = taxRes.marginalRelief === 11000 && taxRes.totalTax === 10400;

    results.push({
      name: 'Test 8: Section 87A Marginal Relief Near Threshold',
      passed,
      expected: { marginalRelief: 11000, totalTax: 10400 },
      actual: { marginalRelief: taxRes.marginalRelief, totalTax: taxRes.totalTax },
      details: `Tax before relief: ₹${taxRes.baseTax}, Marginal Relief: ₹${taxRes.marginalRelief}, Tax capped to excess + 4% cess = ₹${taxRes.totalTax}`,
    });
  }

  // ---------------------------------------------------------------------------
  // TEST 9: ZERO OR NEGATIVE TAX PROTECTION
  // YTD TDS already deducted exceeds annual tax liability (e.g. salary dropped or high mid-year deduction).
  // TDS in payroll must NEVER be negative (refunds only issued by IT department on filing ITR).
  // ---------------------------------------------------------------------------
  {
    const input: MonthlyTDSInput = {
      employeeCode: 'TEST_NO_NEGATIVE_TDS',
      employeeName: 'Manoj Patel',
      pan: 'HIJKL8901M',
      department: 'Admin',
      fixedGross: 80000,
      variableGross: 0,
      ytdFixedGross: 600000,
      ytdTdsDeducted: 80000, // Excess already paid
      payrollMonth: 'January 2027',
      payrollMonthIndex: 10,
      financialYear: '2026-27',
      selectedRegime: 'NEW',
    };

    const res = calculateSection192MonthlyTDS(input, configNew);
    const passed = res.monthlyFixedTds === 0 && res.totalMonthlyTds === 0;

    results.push({
      name: 'Test 9: Negative/Zero TDS Floor Protection (No Payroll Refund)',
      passed,
      expected: { monthlyFixedTds: 0, totalMonthlyTds: 0 },
      actual: { monthlyFixedTds: res.monthlyFixedTds, totalMonthlyTds: res.totalMonthlyTds },
      details: `Annual Tax liability (₹${res.totalAnnualTax}) < YTD Deducted (₹80,000) -> Monthly TDS floored at ₹0`,
    });
  }

  const passedCount = results.filter((r) => r.passed).length;
  return {
    total: results.length,
    passed: passedCount,
    failed: results.length - passedCount,
    results,
  };
}
