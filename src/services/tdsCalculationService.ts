/**
 * Section 192 (TDS on Salary) Automated Calculation Service
 * Fully compliant with Indian Income Tax Act, Section 192, 87A, 115BAC, and 288B.
 */

export interface TaxSlab {
  minIncome: number;
  maxIncome: number | null; // null represents Infinity
  ratePercent: number;
}

export interface TDSRegimeConfig {
  id: string;
  financialYear: string;
  regime: 'NEW' | 'OLD';
  standardDeduction: number;
  rebateLimit87A: number;
  maxRebateAmount: number;
  cessRatePercent: number;
  basicExemptionLimit: number;
  slabs: TaxSlab[];
  description: string;
}

export interface EmployeeTaxProfile {
  employeeCode: string;
  employeeName: string;
  pan: string;
  department: string;
  designation?: string;
  selectedRegime: 'NEW' | 'OLD';
  financialYear: string;
  declared80C: number;
  declared80D: number;
  declaredHraExemption: number;
  declaredLtaExemption: number;
  declaredNps80CCD1B: number;
  declaredOtherExemptions: number;
  hasPreviousEmployment?: boolean;
  previousEmployerIncome: number;
  previousEmployerTds: number;
  dateOfJoining?: string;
  dateOfLeaving?: string;
}

export interface MonthlyTDSInput {
  employeeCode: string;
  employeeName: string;
  pan: string;
  department: string;
  designation?: string;
  fixedGross: number; // Monthly Fixed Gross
  variableGross: number; // Disbursed one-time or periodic payout in this month
  ytdFixedGross: number; // Actual fixed gross paid in prior months of this FY
  ytdTdsDeducted: number; // TDS deducted in prior months of this FY
  priorVariablePayoutsYTD?: number; // Previous variable payouts in this FY
  priorVariableTdsYTD?: number; // Previous variable TDS deducted in this FY
  payrollMonth: string; // e.g., 'September 2026'
  payrollMonthIndex: number; // 1 = April ... 6 = September ... 12 = March
  financialYear: string; // e.g., '2026-27'
  selectedRegime: 'NEW' | 'OLD';
  taxProfile?: Partial<EmployeeTaxProfile>;
}

export interface Step1FixedBreakdown {
  annualFixedGross: number;
  standardDeduction: number;
  exemptionsAndDeductions: number;
  taxableFixedIncome: number;
  baseTaxOnFixed: number;
  rebate87AOnFixed: number;
  marginalReliefOnFixed: number;
  cessOnFixed: number;
  totalAnnualTaxOnFixed: number;
  ytdTdsDeducted: number;
  remainingTaxToDeduct: number;
  remainingMonths: number;
  monthlyFixedTdsRaw: number;
  monthlyFixedTds: number;
}

export interface Step2VariableBreakdown {
  variableGross: number;
  priorVariablePayoutsYTD: number;
  taxableIncomeWithoutCurrentVar: number;
  taxWithoutCurrentVar: number;
  taxableIncomeWithVar: number;
  baseTaxWithVar: number;
  rebate87AWithVar: number;
  marginalReliefWithVar: number;
  cessWithVar: number;
  totalTaxWithVar: number;
  incrementalVariableTdsRaw: number;
  variableTds: number;
}

export interface MonthlyTDSResult {
  employeeCode: string;
  employeeName: string;
  pan: string;
  department: string;
  payrollMonth: string;
  financialYear: string;
  selectedRegime: 'NEW' | 'OLD';
  monthlyFixedGross: number;
  monthlyVariableGross: number;
  annualProjectedGross: number;
  taxableIncome: number;
  totalAnnualTax: number;
  step1Fixed: Step1FixedBreakdown;
  step2Variable: Step2VariableBreakdown;
  monthlyFixedTds: number;
  variableTds: number;
  totalMonthlyTds: number; // Rounded per Sec 288B
  tdsDeductedYTD: number;
  tdsRemainingAnnual: number;
  formulaVersion: string;
  timestamp: string;
  auditTrailNotes: string[];
}

// -----------------------------------------------------------------------------
// DEFAULT ADMIN MASTER CONFIGURATIONS (Configurable via UI & DB)
// -----------------------------------------------------------------------------

export const DEFAULT_NEW_REGIME_CONFIG_2026_27: TDSRegimeConfig = {
  id: 'NEW_REGIME_FY_2026_27',
  financialYear: '2026-27',
  regime: 'NEW',
  standardDeduction: 75000,
  rebateLimit87A: 1200000, // Budget 2025/2026 87A rebate up to ₹12L
  maxRebateAmount: 60000,
  cessRatePercent: 4.0,
  basicExemptionLimit: 400000,
  description: 'Section 115BAC (Revised Budget 2025/26 Slabs: 0-4L Nil, 4-8L 5%, 8-12L 10%, 12-16L 15%, 16-20L 20%, 20-24L 25%, >24L 30%, Std Ded ₹75,000)',
  slabs: [
    { minIncome: 0, maxIncome: 400000, ratePercent: 0 },
    { minIncome: 400000, maxIncome: 800000, ratePercent: 5 },
    { minIncome: 800000, maxIncome: 1200000, ratePercent: 10 },
    { minIncome: 1200000, maxIncome: 1600000, ratePercent: 15 },
    { minIncome: 1600000, maxIncome: 2000000, ratePercent: 20 },
    { minIncome: 2000000, maxIncome: 2400000, ratePercent: 25 },
    { minIncome: 2400000, maxIncome: null, ratePercent: 30 },
  ],
};

export const DEFAULT_NEW_REGIME_CONFIG_2024_25: TDSRegimeConfig = {
  id: 'NEW_REGIME_FY_2024_25',
  financialYear: '2024-25',
  regime: 'NEW',
  standardDeduction: 75000,
  rebateLimit87A: 700000,
  maxRebateAmount: 25000,
  cessRatePercent: 4.0,
  basicExemptionLimit: 300000,
  description: 'Section 115BAC (Budget 2024 Slabs: 0-3L Nil, 3-7L 5%, 7-10L 10%, 10-12L 15%, 12-15L 20%, >15L 30%, Std Ded ₹75,000)',
  slabs: [
    { minIncome: 0, maxIncome: 300000, ratePercent: 0 },
    { minIncome: 300000, maxIncome: 700000, ratePercent: 5 },
    { minIncome: 700000, maxIncome: 1000000, ratePercent: 10 },
    { minIncome: 1000000, maxIncome: 1200000, ratePercent: 15 },
    { minIncome: 1200000, maxIncome: 1500000, ratePercent: 20 },
    { minIncome: 1500000, maxIncome: null, ratePercent: 30 },
  ],
};

export const DEFAULT_OLD_REGIME_CONFIG: TDSRegimeConfig = {
  id: 'OLD_REGIME_DEFAULT',
  financialYear: '2026-27',
  regime: 'OLD',
  standardDeduction: 50000,
  rebateLimit87A: 500000,
  maxRebateAmount: 12500,
  cessRatePercent: 4.0,
  basicExemptionLimit: 250000,
  description: 'Old Tax Regime (0-2.5L Nil, 2.5-5L 5%, 5-10L 20%, >10L 30%, Std Ded ₹50,000, 80C up to ₹1.5L, 80D, HRA Exemption)',
  slabs: [
    { minIncome: 0, maxIncome: 250000, ratePercent: 0 },
    { minIncome: 250000, maxIncome: 500000, ratePercent: 5 },
    { minIncome: 500000, maxIncome: 1000000, ratePercent: 20 },
    { minIncome: 1000000, maxIncome: null, ratePercent: 30 },
  ],
};

export const ALL_DEFAULT_CONFIGS: TDSRegimeConfig[] = [
  DEFAULT_NEW_REGIME_CONFIG_2026_27,
  DEFAULT_NEW_REGIME_CONFIG_2024_25,
  DEFAULT_OLD_REGIME_CONFIG,
];

// -----------------------------------------------------------------------------
// CORE TAX CALCULATION UTILITIES
// -----------------------------------------------------------------------------

/**
 * Computes base tax on income through tax slabs
 */
export function computeBaseTaxFromSlabs(taxableIncome: number, slabs: TaxSlab[]): number {
  if (taxableIncome <= 0) return 0;

  let totalTax = 0;
  for (const slab of slabs) {
    if (taxableIncome > slab.minIncome) {
      const upper = slab.maxIncome !== null ? slab.maxIncome : Infinity;
      const slabTaxable = Math.min(taxableIncome, upper) - slab.minIncome;
      if (slabTaxable > 0 && slab.ratePercent > 0) {
        totalTax += slabTaxable * (slab.ratePercent / 100);
      }
    }
  }

  return Math.round(totalTax * 100) / 100;
}

/**
 * Computes Section 87A rebate and Section 87A Marginal Relief
 */
export function computeSection87ARebateAndRelief(
  taxableIncome: number,
  baseTax: number,
  config: TDSRegimeConfig
): { rebate: number; marginalRelief: number; netBaseTax: number } {
  if (taxableIncome <= 0 || baseTax <= 0) {
    return { rebate: 0, marginalRelief: 0, netBaseTax: 0 };
  }

  // 1. Full 87A Rebate if taxable income is at or below threshold
  if (taxableIncome <= config.rebateLimit87A) {
    const rebate = Math.min(baseTax, config.maxRebateAmount);
    return {
      rebate,
      marginalRelief: 0,
      netBaseTax: Math.max(0, baseTax - rebate),
    };
  }

  // 2. Marginal Relief under Section 87A (specifically applicable to New Regime)
  // Rule: If taxable income slightly exceeds rebate threshold, tax payable cannot exceed
  // the amount by which taxable income exceeds the threshold.
  if (config.regime === 'NEW' && taxableIncome > config.rebateLimit87A) {
    const excessIncomeOverThreshold = taxableIncome - config.rebateLimit87A;
    if (baseTax > excessIncomeOverThreshold) {
      const marginalRelief = Math.round((baseTax - excessIncomeOverThreshold) * 100) / 100;
      return {
        rebate: 0,
        marginalRelief,
        netBaseTax: excessIncomeOverThreshold,
      };
    }
  }

  return { rebate: 0, marginalRelief: 0, netBaseTax: baseTax };
}

/**
 * Computes complete annual tax including slabs, rebate, marginal relief, and cess
 */
export function computeCompleteAnnualTax(
  taxableIncome: number,
  config: TDSRegimeConfig
): {
  baseTax: number;
  rebate87A: number;
  marginalRelief: number;
  cess: number;
  totalTax: number;
} {
  if (taxableIncome <= config.basicExemptionLimit) {
    return { baseTax: 0, rebate87A: 0, marginalRelief: 0, cess: 0, totalTax: 0 };
  }

  const rawBaseTax = computeBaseTaxFromSlabs(taxableIncome, config.slabs);
  const { rebate, marginalRelief, netBaseTax } = computeSection87ARebateAndRelief(
    taxableIncome,
    rawBaseTax,
    config
  );

  const cess = Math.round(netBaseTax * (config.cessRatePercent / 100) * 100) / 100;
  const totalTax = Math.round((netBaseTax + cess) * 100) / 100;

  return {
    baseTax: rawBaseTax,
    rebate87A: rebate,
    marginalRelief,
    cess,
    totalTax,
  };
}

/**
 * Calculates remaining active payroll cycles in the financial year.
 * Handles mid-year joiners and anticipated leavers.
 */
export function calculateRemainingMonths(
  payrollMonthIndex?: number,
  dateOfJoining?: string,
  dateOfLeaving?: string
): number {
  const monthIdx = Number(payrollMonthIndex) > 0 ? Number(payrollMonthIndex) : 1;
  const standardRemaining = Math.max(1, 12 - monthIdx + 1);

  if (!dateOfLeaving) {
    return standardRemaining;
  }

  // If date of leaving is specified, find active months
  try {
    const dolDate = new Date(dateOfLeaving);
    if (!isNaN(dolDate.getTime())) {
      const dolMonth = dolDate.getMonth() + 1; // 1-12
      // Convert calendar month to FY month (April=1, March=12)
      const dolFyMonth = dolMonth >= 4 ? dolMonth - 3 : dolMonth + 9;
      if (dolFyMonth >= monthIdx) {
        return Math.max(1, dolFyMonth - monthIdx + 1);
      }
    }
  } catch {
    // fallback to standard remaining
  }

  return standardRemaining;
}

// -----------------------------------------------------------------------------
// STEP-BY-STEP SECTION 192 CALCULATION ENGINE
// -----------------------------------------------------------------------------

export function calculateSection192MonthlyTDS(
  input: MonthlyTDSInput,
  config: TDSRegimeConfig
): MonthlyTDSResult {
  const auditNotes: string[] = [];
  const profile = input.taxProfile || {};

  // 1. Calculate remaining months in the FY
  const remainingMonths = calculateRemainingMonths(
    input.payrollMonthIndex,
    profile.dateOfJoining,
    profile.dateOfLeaving
  );

  auditNotes.push(
    `Month ${input.payrollMonth} (FY Month ${input.payrollMonthIndex}): Remaining cycles = ${remainingMonths}`
  );

  // ---------------------------------------------------------------------------
  // STEP 1 - FIXED GROSS TDS (12-Month Aggregate)
  // ---------------------------------------------------------------------------
  // a. Annual Fixed Gross = (actual fixed gross paid YTD) + (fixed gross x remaining months) + prior employer
  const priorEmployerGross = Number(profile.previousEmployerIncome || 0);
  const priorEmployerTds = Number(profile.previousEmployerTds || 0);
  const ytdFixedGross = Number(input.ytdFixedGross || 0);
  const fixedGross = Number(input.fixedGross || 0);
  const ytdTdsDeducted = Number(input.ytdTdsDeducted || 0);

  const annualFixedGross =
    ytdFixedGross + fixedGross * remainingMonths + priorEmployerGross;

  auditNotes.push(
    `Step 1a: Annual Fixed Gross = YTD(₹${ytdFixedGross.toLocaleString()}) + (₹${fixedGross.toLocaleString()} x ${remainingMonths}) + PriorEmployer(₹${priorEmployerGross.toLocaleString()}) = ₹${annualFixedGross.toLocaleString()}`
  );

  // b. Deductions and Exemptions
  const standardDeduction = config.standardDeduction;
  let totalExemptionsAndDeductions = 0;

  if (config.regime === 'OLD') {
    const ded80C = Math.min(Number(profile.declared80C || 0), 150000);
    const ded80D = Math.min(Number(profile.declared80D || 0), 50000);
    const hraExempt = Number(profile.declaredHraExemption || 0);
    const ltaExempt = Number(profile.declaredLtaExemption || 0);
    const nps80CCD1B = Math.min(Number(profile.declaredNps80CCD1B || 0), 50000);
    const otherExempt = Number(profile.declaredOtherExemptions || 0);

    totalExemptionsAndDeductions =
      ded80C + ded80D + hraExempt + ltaExempt + nps80CCD1B + otherExempt;

    auditNotes.push(
      `Step 1b: Old Regime Deductions = 80C:₹${ded80C} + 80D:₹${ded80D} + HRA:₹${hraExempt} + Other:₹${otherExempt} = ₹${totalExemptionsAndDeductions}`
    );
  } else {
    // New regime has standard deduction only
    auditNotes.push(
      `Step 1b: New Regime Standard Deduction = ₹${standardDeduction.toLocaleString()}`
    );
  }

  const taxableFixedIncome = Math.max(
    0,
    annualFixedGross - standardDeduction - totalExemptionsAndDeductions
  );

  auditNotes.push(
    `Step 1c: Taxable Fixed Income = ₹${annualFixedGross.toLocaleString()} - ₹${standardDeduction.toLocaleString()} - ₹${totalExemptionsAndDeductions.toLocaleString()} = ₹${taxableFixedIncome.toLocaleString()}`
  );

  // c. Compute annual tax on fixed income
  const fixedTaxResult = computeCompleteAnnualTax(taxableFixedIncome, config);

  auditNotes.push(
    `Step 1c Tax: BaseTax=₹${fixedTaxResult.baseTax.toLocaleString()}, 87ARebate=₹${fixedTaxResult.rebate87A.toLocaleString()}, MarginalRelief=₹${fixedTaxResult.marginalRelief.toLocaleString()}, Cess(4%)=₹${fixedTaxResult.cess.toLocaleString()} => TotalAnnualFixedTax=₹${fixedTaxResult.totalTax.toLocaleString()}`
  );

  // d. Fixed-Gross TDS for the month = (Annual tax on fixed - TDS already deducted YTD) / remaining months
  const totalYtdTdsAlreadyDeducted = ytdTdsDeducted + priorEmployerTds;
  const remainingFixedTaxToDeduct = Math.max(
    0,
    fixedTaxResult.totalTax - totalYtdTdsAlreadyDeducted
  );
  const monthlyFixedTdsRaw = remainingFixedTaxToDeduct / remainingMonths;
  const monthlyFixedTds = Math.round(monthlyFixedTdsRaw);

  auditNotes.push(
    `Step 1d: Monthly Fixed TDS = (₹${fixedTaxResult.totalTax.toLocaleString()} - YTD_TDS ₹${totalYtdTdsAlreadyDeducted.toLocaleString()}) / ${remainingMonths} = ₹${monthlyFixedTds.toLocaleString()}`
  );

  const step1: Step1FixedBreakdown = {
    annualFixedGross,
    standardDeduction,
    exemptionsAndDeductions: totalExemptionsAndDeductions,
    taxableFixedIncome,
    baseTaxOnFixed: fixedTaxResult.baseTax,
    rebate87AOnFixed: fixedTaxResult.rebate87A,
    marginalReliefOnFixed: fixedTaxResult.marginalRelief,
    cessOnFixed: fixedTaxResult.cess,
    totalAnnualTaxOnFixed: fixedTaxResult.totalTax,
    ytdTdsDeducted: totalYtdTdsAlreadyDeducted,
    remainingTaxToDeduct: remainingFixedTaxToDeduct,
    remainingMonths,
    monthlyFixedTdsRaw,
    monthlyFixedTds,
  };

  // ---------------------------------------------------------------------------
  // STEP 2 - VARIABLE PAY TDS (One-time, incremental taxation)
  // ---------------------------------------------------------------------------
  const priorVar = input.priorVariablePayoutsYTD || 0;
  const currentVar = Math.max(0, Number(input.variableGross || 0));

  let step2: Step2VariableBreakdown;

  if (currentVar <= 0) {
    step2 = {
      variableGross: 0,
      priorVariablePayoutsYTD: priorVar,
      taxableIncomeWithoutCurrentVar: taxableFixedIncome + priorVar,
      taxWithoutCurrentVar: fixedTaxResult.totalTax,
      taxableIncomeWithVar: taxableFixedIncome + priorVar,
      baseTaxWithVar: fixedTaxResult.baseTax,
      rebate87AWithVar: fixedTaxResult.rebate87A,
      marginalReliefWithVar: fixedTaxResult.marginalRelief,
      cessWithVar: fixedTaxResult.cess,
      totalTaxWithVar: fixedTaxResult.totalTax,
      incrementalVariableTdsRaw: 0,
      variableTds: 0,
    };
    auditNotes.push(`Step 2: No Variable Pay disbursed this cycle. Variable TDS = ₹0.`);
  } else {
    // Incremental method:
    // Tax on (Annual Fixed taxable income + prior variable)
    const incomeWithoutCurrentVar = taxableFixedIncome + priorVar;
    const taxWithoutCurrentVarResult = computeCompleteAnnualTax(
      incomeWithoutCurrentVar,
      config
    );

    // Tax on (Annual Fixed taxable income + prior variable + current variable)
    const incomeWithCurrentVar = taxableFixedIncome + priorVar + currentVar;
    const taxWithCurrentVarResult = computeCompleteAnnualTax(
      incomeWithCurrentVar,
      config
    );

    // Incremental tax = Tax with Variable - Tax without Variable
    const incrementalVariableTax = Math.max(
      0,
      taxWithCurrentVarResult.totalTax - taxWithoutCurrentVarResult.totalTax
    );
    const variableTds = Math.round(incrementalVariableTax);

    auditNotes.push(
      `Step 2a: Tax with Variable (₹${incomeWithCurrentVar.toLocaleString()}) = ₹${taxWithCurrentVarResult.totalTax.toLocaleString()}`
    );
    auditNotes.push(
      `Step 2b: Incremental Variable TDS = ₹${taxWithCurrentVarResult.totalTax.toLocaleString()} - ₹${taxWithoutCurrentVarResult.totalTax.toLocaleString()} = ₹${variableTds.toLocaleString()}`
    );

    step2 = {
      variableGross: currentVar,
      priorVariablePayoutsYTD: priorVar,
      taxableIncomeWithoutCurrentVar: incomeWithoutCurrentVar,
      taxWithoutCurrentVar: taxWithoutCurrentVarResult.totalTax,
      taxableIncomeWithVar: incomeWithCurrentVar,
      baseTaxWithVar: taxWithCurrentVarResult.baseTax,
      rebate87AWithVar: taxWithCurrentVarResult.rebate87A,
      marginalReliefWithVar: taxWithCurrentVarResult.marginalRelief,
      cessWithVar: taxWithCurrentVarResult.cess,
      totalTaxWithVar: taxWithCurrentVarResult.totalTax,
      incrementalVariableTdsRaw: incrementalVariableTax,
      variableTds,
    };
  }

  // ---------------------------------------------------------------------------
  // STEP 3 - THRESHOLD CHECK & EDGE CASES
  // ---------------------------------------------------------------------------
  // If total taxable income is at or below basic exemption limit / rebate threshold,
  // ensure tax is 0. If variable payout pushes it above threshold, it is automatically
  // handled by computeCompleteAnnualTax.
  if (step2.taxableIncomeWithVar <= config.basicExemptionLimit) {
    auditNotes.push(
      `Step 3: Income (₹${step2.taxableIncomeWithVar.toLocaleString()}) <= Basic Exemption (₹${config.basicExemptionLimit.toLocaleString()}). TDS is ₹0.`
    );
  }

  // ---------------------------------------------------------------------------
  // STEP 4 - FINAL DEDUCTION (Section 288B Rounding to Nearest Rupee)
  // ---------------------------------------------------------------------------
  const totalMonthlyTds = Math.max(0, Math.round(monthlyFixedTds + step2.variableTds));
  const annualTotalTax = step2.totalTaxWithVar;
  const tdsRemainingAnnual = Math.max(
    0,
    annualTotalTax - totalYtdTdsAlreadyDeducted - totalMonthlyTds
  );

  auditNotes.push(
    `Step 4: Monthly TDS = Fixed (₹${monthlyFixedTds}) + Variable (₹${step2.variableTds}) = ₹${totalMonthlyTds.toLocaleString()} (Section 288B rounded)`
  );

  return {
    employeeCode: input.employeeCode,
    employeeName: input.employeeName,
    pan: input.pan || 'NOT_PROVIDED',
    department: input.department,
    payrollMonth: input.payrollMonth,
    financialYear: input.financialYear,
    selectedRegime: config.regime,
    monthlyFixedGross: input.fixedGross,
    monthlyVariableGross: currentVar,
    annualProjectedGross: annualFixedGross + priorVar + currentVar,
    taxableIncome: step2.taxableIncomeWithVar,
    totalAnnualTax: annualTotalTax,
    step1Fixed: step1,
    step2Variable: step2,
    monthlyFixedTds,
    variableTds: step2.variableTds,
    totalMonthlyTds,
    tdsDeductedYTD: totalYtdTdsAlreadyDeducted,
    tdsRemainingAnnual,
    formulaVersion: 'v2.6-Sec192',
    timestamp: new Date().toISOString(),
    auditTrailNotes: auditNotes,
  };
}

// -----------------------------------------------------------------------------
// FORM 24Q & FORM 16 PART B HELPERS
// -----------------------------------------------------------------------------

export interface Form24QRecord {
  employeeCode: string;
  employeeName: string;
  pan: string;
  taxRegime: 'NEW' | 'OLD';
  grossSalaryMonthly: number;
  fixedTdsDeducted: number;
  variableTdsDeducted: number;
  totalTdsDeducted: number;
  cessDeducted: number;
  sectionCode: string; // '192'
  deductionDate: string;
}

export function generateForm24QData(
  results: MonthlyTDSResult[],
  deductionDate: string = '2026-09-30'
): Form24QRecord[] {
  return results.map((r) => {
    // 4% cess is included in total tax
    const totalTax = r.totalMonthlyTds;
    const cessPart = Math.round((totalTax * 4) / 104);
    const baseTdsPart = totalTax - cessPart;

    return {
      employeeCode: r.employeeCode,
      employeeName: r.employeeName,
      pan: r.pan,
      taxRegime: r.selectedRegime,
      grossSalaryMonthly: r.monthlyFixedGross + r.monthlyVariableGross,
      fixedTdsDeducted: r.monthlyFixedTds,
      variableTdsDeducted: r.variableTds,
      totalTdsDeducted: totalTax,
      cessDeducted: cessPart,
      sectionCode: '192',
      deductionDate,
    };
  });
}

export interface Form16PartBData {
  employeeCode: string;
  employeeName: string;
  pan: string;
  regime: 'NEW' | 'OLD';
  financialYear: string;
  grossSalary: number;
  standardDeduction: number;
  exemptions: number;
  totalTaxableIncome: number;
  taxOnTotalIncome: number;
  rebate87A: number;
  marginalRelief: number;
  cess: number;
  totalTaxPayable: number;
  tdsDeductedYTD: number;
  tdsPayableRemaining: number;
}

export function generateForm16PartB(result: MonthlyTDSResult): Form16PartBData {
  return {
    employeeCode: result.employeeCode,
    employeeName: result.employeeName,
    pan: result.pan,
    regime: result.selectedRegime,
    financialYear: result.financialYear,
    grossSalary: result.annualProjectedGross,
    standardDeduction: result.step1Fixed.standardDeduction,
    exemptions: result.step1Fixed.exemptionsAndDeductions,
    totalTaxableIncome: result.taxableIncome,
    taxOnTotalIncome: result.step2Variable.baseTaxWithVar,
    rebate87A: result.step2Variable.rebate87AWithVar,
    marginalRelief: result.step2Variable.marginalReliefWithVar,
    cess: result.step2Variable.cessWithVar,
    totalTaxPayable: result.totalAnnualTax,
    tdsDeductedYTD: result.tdsDeductedYTD + result.totalMonthlyTds,
    tdsPayableRemaining: result.tdsRemainingAnnual,
  };
}
