import {
  TDSBackendService,
  tdsBackendService,
  calculateSection192MonthlyTDS,
  calculateProgressiveSlabTax,
  calculateSection87ARebateAndRelief,
  calculateHealthAndEducationCess,
  roundPerSection288B,
  DEFAULT_NEW_REGIME_CONFIG_2026_27,
  DEFAULT_OLD_REGIME_CONFIG,
  MonthlyTDSInput,
} from '../utils/tdsBackendService';

export function runBackendServiceTests(): { total: number; passed: number; failed: number; results: any[] } {
  const results: any[] = [];
  let passed = 0;
  let failed = 0;

  function assert(name: string, condition: boolean, details: string, expected: any, actual: any) {
    if (condition) {
      passed++;
      results.push({ name, passed: true, details, expected, actual });
    } else {
      failed++;
      results.push({ name, passed: false, details, expected, actual });
    }
  }

  const service = new TDSBackendService();

  // Test 1: Benchmark Specification Test (Fixed Rs 15L + Variable Rs 3L New Regime)
  // Annual Fixed = 15L. Std Ded = 75k. Taxable Fixed = 14.25L.
  // Tax on 14.25L: 4-8L (20k) + 8-12L (40k) + 12-14.25L (33.75k) = 93.75k. Cess = 3.75k. Total Tax = 97.5k.
  // 12 months -> Fixed TDS = 97,500 / 12 = 8,125 / month.
  // Combined = 15L + 3L = 18L. Taxable = 17.25L.
  // Tax on 17.25L: 93.75k + (16-17.25L @ 20% = 25k) + (14.25-16L @ 15% = 26.25k) = 145k. Cess = 5.8k. Total = 150.8k.
  // Incremental Variable TDS = 150,800 - 97,500 = 53,300.
  // Total in payout month = 8,125 + 53,300 = 61,425.
  const t1Input: MonthlyTDSInput = {
    employeeCode: 'TEST_BENCHMARK',
    fixedGross: 125000, // 15L / 12
    variableGross: 300000,
    ytdFixedGross: 0,
    ytdTdsDeducted: 0,
    payrollMonth: 'April 2026',
    payrollMonthIndex: 1,
    financialYear: '2026-27',
    selectedRegime: 'NEW',
  };
  const r1 = service.calculateMonthlyTDS(t1Input);
  assert(
    'Test 1: Benchmark (Fixed ₹15L + Variable ₹3L New Regime)',
    r1.monthlyFixedTds === 8125 && r1.variableTds === 53300 && r1.totalMonthlyTds === 61425,
    `Fixed: ₹${r1.monthlyFixedTds}, Variable: ₹${r1.variableTds}, Total: ₹${r1.totalMonthlyTds}`,
    { monthlyFixedTds: 8125, variableTds: 53300, totalMonthlyTds: 61425 },
    { monthlyFixedTds: r1.monthlyFixedTds, variableTds: r1.variableTds, totalMonthlyTds: r1.totalMonthlyTds }
  );

  // Test 2: Section 87A Full Rebate (New Regime Taxable Income <= 12L)
  // Fixed Gross = 7L annual -> Taxable = 6.25L -> Rebate applies -> TDS = 0
  const t2Input: MonthlyTDSInput = {
    employeeCode: 'TEST_87A_REBATE',
    fixedGross: 58333.33,
    variableGross: 0,
    ytdFixedGross: 0,
    ytdTdsDeducted: 0,
    payrollMonth: 'April 2026',
    payrollMonthIndex: 1,
    financialYear: '2026-27',
    selectedRegime: 'NEW',
  };
  const r2 = service.calculateMonthlyTDS(t2Input);
  assert(
    'Test 2: Section 87A Full Rebate (Income <= ₹12L)',
    r2.totalMonthlyTds === 0 && r2.step1FixedBreakdown.rebate87AOnFixed > 0,
    `Taxable: ₹${r2.projectedTaxableIncome}, Total TDS: ₹${r2.totalMonthlyTds}`,
    0,
    r2.totalMonthlyTds
  );

  // Test 3: Section 87A Marginal Relief (New Regime Income Marginally Above 12L)
  // Taxable income = 12,10,000. Excess = 10,000. Tax on 12.1L before relief = 20k + 40k + 1.5k = 61.5k.
  // Marginal relief caps tax to excess income (10k) + 4% cess (400) = 10,400.
  const { marginalRelief, netTaxAfterRebate } = calculateSection87ARebateAndRelief(
    1210000,
    61500,
    1200000,
    60000,
    true
  );
  assert(
    'Test 3: Section 87A Marginal Relief Calculation',
    netTaxAfterRebate === 10000 && marginalRelief === 51500,
    `Excess Income: 10,000, Tax Capped To: ${netTaxAfterRebate}, Relief: ${marginalRelief}`,
    { netTaxAfterRebate: 10000, marginalRelief: 51500 },
    { netTaxAfterRebate, marginalRelief }
  );

  // Test 4: 4% Health & Education Cess
  const cess = calculateHealthAndEducationCess(100000, 4.0);
  assert(
    'Test 4: 4% Health & Education Cess',
    cess === 4000,
    `Cess on ₹1,00,000 = ₹${cess}`,
    4000,
    cess
  );

  // Test 5: Section 288B Rounding
  const round1 = roundPerSection288B(8124.6);
  const round2 = roundPerSection288B(8124.4);
  assert(
    'Test 5: Section 288B Rounding to Nearest Rupee',
    round1 === 8125 && round2 === 8124,
    `8124.6 -> ${round1}, 8124.4 -> ${round2}`,
    { round1: 8125, round2: 8124 },
    { round1, round2 }
  );

  // Test 6: Old Regime with Chapter VI-A Deductions
  // Gross = 12L, Std Ded = 50k, 80C = 1.5L, 80D = 25k, HRA = 1.2L.
  // Taxable = 12L - 50k - 1.5L - 25k - 1.2L = 8.55L.
  const t6Input: MonthlyTDSInput = {
    employeeCode: 'TEST_OLD_REGIME',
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
  const r6 = service.calculateMonthlyTDS(t6Input);
  assert(
    'Test 6: Old Regime with Chapter VI-A & HRA Exemption',
    r6.selectedRegime === 'OLD' && r6.projectedTaxableIncome === 855000 && r6.totalMonthlyTds > 0,
    `Taxable: ₹${r6.projectedTaxableIncome}, Monthly TDS: ₹${r6.totalMonthlyTds}`,
    855000,
    r6.projectedTaxableIncome
  );

  // Test 7: Tax Slab Management (Dynamic update of slabs)
  const configs = service.getAllConfigurations();
  assert(
    'Test 7: Tax Slab Master Configuration Retrieval',
    configs.length >= 3,
    `Total Configured Regimes: ${configs.length}`,
    true,
    configs.length >= 3
  );

  // Test 8: Mid-Year Joiner (Form 12B Prior Employer Gross & TDS)
  const t8Input: MonthlyTDSInput = {
    employeeCode: 'TEST_MID_YEAR',
    fixedGross: 100000,
    variableGross: 0,
    ytdFixedGross: 0,
    ytdTdsDeducted: 0,
    payrollMonth: 'July 2026', // Month 4 -> 9 remaining
    payrollMonthIndex: 4,
    financialYear: '2026-27',
    selectedRegime: 'NEW',
    taxProfile: {
      previousEmployerIncome: 300000,
      previousEmployerTds: 15000,
    },
  };
  const r8 = service.calculateMonthlyTDS(t8Input);
  assert(
    'Test 8: Mid-Year Joiner (Form 12B Amortization)',
    r8.remainingMonths === 9 && r8.step1FixedBreakdown.previousEmployerIncome === 300000,
    `Previous Employer Income: ₹${r8.step1FixedBreakdown.previousEmployerIncome}, Remaining Months: ${r8.remainingMonths}`,
    { previousEmployerIncome: 300000, remainingMonths: 9 },
    { previousEmployerIncome: r8.step1FixedBreakdown.previousEmployerIncome, remainingMonths: r8.remainingMonths }
  );

  // Test 9: Zero Floor Protection (No Negative TDS)
  const t9Input: MonthlyTDSInput = {
    employeeCode: 'TEST_ZERO_FLOOR',
    fixedGross: 50000,
    variableGross: 0,
    ytdFixedGross: 300000,
    ytdTdsDeducted: 50000, // High past deduction
    payrollMonth: 'October 2026',
    payrollMonthIndex: 7,
    financialYear: '2026-27',
    selectedRegime: 'NEW',
  };
  const r9 = service.calculateMonthlyTDS(t9Input);
  assert(
    'Test 9: Strict Zero Floor Protection (No Negative Monthly Deduction)',
    r9.totalMonthlyTds === 0,
    `Tax liability < YTD paid -> Monthly TDS floored at ₹${r9.totalMonthlyTds}`,
    0,
    r9.totalMonthlyTds
  );

  return { total: results.length, passed, failed, results };
}
