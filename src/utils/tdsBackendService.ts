/**
 * ============================================================================
 * TDS BACKEND SERVICE MODULE (Section 192 - Income Tax Act, 1961)
 * Location: /src/utils/tdsBackendService.ts
 * ============================================================================
 *
 * Provides end-to-end backend service capabilities for:
 *  1. Admin-Editable Tax Slab & Statutory Configuration Management (New vs. Old Regimes)
 *  2. Step 1: Fixed-Gross TDS (12-Month Annual Projection & Monthly Instalments)
 *  3. Step 2: Incremental Variable Pay TDS (One-time marginal rate taxation in payout month)
 *  4. Section 87A Tax Rebate & Marginal Relief Calculation (Budget 2025/2024 New & Old)
 *  5. Health & Education Cess (4%) Calculation
 *  6. Section 288B Rounding to the nearest Rupee
 *  7. Zero/Negative TDS Floor Protection (Prevents illegal payroll refunds)
 *  8. Form 12B Mid-Year Joiner Prior Employer Income & TDS Amortization
 *  9. Form 24Q (Annexure II) & Form 16 Part B Statutory Filings Data Generation
 * 10. Comprehensive In-Memory & Serialized Computation Audit Trails
 */

// ----------------------------------------------------------------------------
// 1. DATA STRUCTURES & INTERFACES
// ----------------------------------------------------------------------------

export interface TaxSlab {
  minIncome: number;
  maxIncome: number | null; // null = unlimited (above minIncome)
  ratePercent: number;
}

export interface TDSRegimeConfig {
  id: string;
  financialYear: string;
  regime: 'NEW' | 'OLD';
  name: string;
  description: string;
  standardDeduction: number;
  rebateLimit87A: number;
  maxRebateAmount87A: number;
  marginalReliefThreshold: number;
  cessRatePercent: number; // typically 4.0%
  basicExemptionLimit: number;
  slabs: TaxSlab[];
  surcharges?: Array<{ minIncome: number; maxIncome: number | null; ratePercent: number }>;
  updatedAt?: string;
}

export interface EmployeeTaxProfile {
  employeeCode: string;
  selectedRegime: 'NEW' | 'OLD';
  pan?: string;
  dateOfJoining?: string;
  dateOfLeaving?: string;

  // Old Regime Declarations & Exemptions
  declared80C?: number; // Max 1,50,000 (EPF, PPF, ELSS, Life Insurance)
  declared80D?: number; // Health insurance (Self 25k, Parents 25k/50k)
  declared80CCD1B?: number; // NPS additional (Max 50,000)
  declaredHraExemption?: number; // Section 10(13A) HRA exemption
  declaredLtaExemption?: number; // Section 10(5) LTA exemption
  otherDeductionsChapterVIA?: number; // 80E, 80G, etc.

  // Mid-Year Joiner (Form 12B) Prior Employer
  previousEmployerIncome?: number;
  previousEmployerTds?: number;

  // Variable Pay Disbursed / Simulated
  variableGrossOverride?: number;
}

export interface MonthlyTDSInput {
  employeeCode: string;
  employeeName?: string;
  pan?: string;
  department?: string;
  designation?: string;

  // Monthly Earnings
  fixedGross: number; // Monthly recurring fixed component
  variableGross: number; // One-time bonus, performance pay, or incentive this month

  // YTD History
  ytdFixedGross: number; // Actual fixed gross paid YTD before current month
  ytdVariableGross?: number; // Actual variable pay disbursed YTD before current month
  ytdTdsDeducted: number; // Actual TDS deducted YTD before current month

  // Payroll cycle parameters
  payrollMonth: string; // e.g., "September 2026"
  payrollMonthIndex: number; // 1 = April, 2 = May, ... 6 = Sept, ... 12 = March
  financialYear?: string; // e.g., "2026-27"
  totalWorkingDaysInMonth?: number;
  daysWorkedInMonth?: number;

  // Regime override (if not specified, reads from employee record)
  selectedRegime?: 'NEW' | 'OLD';

  // Tax Declarations
  taxProfile?: Partial<EmployeeTaxProfile>;
}

export interface Step1FixedBreakdown {
  actualFixedGrossPaidYTD: number;
  projectedRemainingFixedGross: number;
  previousEmployerIncome: number;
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
  monthlyFixedTdsUnrounded: number;
  monthlyFixedTds: number;
}

export interface Step2VariableBreakdown {
  variableGrossThisMonth: number;
  priorVariablePayoutsYTD: number;
  taxableIncomeWithoutCurrentVar: number;
  taxWithoutCurrentVar: number;
  taxableIncomeWithVar: number;
  baseTaxWithVar: number;
  rebate87AWithVar: number;
  marginalReliefWithVar: number;
  cessWithVar: number;
  totalTaxWithVar: number;
  incrementalVariableTdsUnrounded: number;
  incrementalVariableTds: number;
}

export interface MonthlyTDSResult {
  employeeCode: string;
  payrollMonth: string;
  financialYear: string;
  selectedRegime: 'NEW' | 'OLD';

  // Gross Summary
  monthlyFixedGross: number;
  monthlyVariableGross: number;
  totalMonthlyGross: number;

  // Step 1: Fixed Component
  monthlyFixedTds: number;

  // Step 2: Variable Component
  variableTds: number;

  // Final Total (Section 288B Rounded)
  totalMonthlyTds: number;

  // Annual Totals & Projection
  projectedAnnualGross: number;
  projectedTaxableIncome: number;
  projectedAnnualTotalTax: number;
  cumulativeTdsPaidThroughThisMonth: number;
  projectedRemainingTdsForFY: number;
  remainingMonths: number;

  // Audit and Transparency
  step1FixedBreakdown: Step1FixedBreakdown;
  step2VariableBreakdown: Step2VariableBreakdown;
  auditTrailNotes: string[];
  formulaVersion: string;
  timestamp: string;
}

export interface TDSCalculationAuditLog {
  id: string;
  employeeCode: string;
  payrollMonth: string;
  financialYear: string;
  formulaVersion: string;
  monthlyFixedTds: number;
  variableTds: number;
  totalMonthlyTds: number;
  triggeredBy: string;
  timestamp: string;
  inputs: any;
  resultSummary: any;
}

// ----------------------------------------------------------------------------
// 2. STATUTORY DEFAULT CONFIGURATIONS (Master Slabs)
// ----------------------------------------------------------------------------

/**
 * Budget 2025 Revised New Tax Regime (Section 115BAC) for FY 2025-26 & 2026-27
 * Slabs:
 *   0 - 4,00,000: 0%
 *   4,00,001 - 8,00,000: 5%
 *   8,00,001 - 12,00,000: 10%
 *   12,00,001 - 16,00,000: 15%
 *   16,00,001 - 20,00,000: 20%
 *   20,00,001 - 24,00,000: 25%
 *   Above 24,00,000: 30%
 * Standard deduction: ₹75,000
 * Section 87A Rebate: Income up to ₹12,00,000 -> Nil Tax (Max rebate ₹60,000)
 * Cess: 4%
 */
export const DEFAULT_NEW_REGIME_CONFIG_2026_27: TDSRegimeConfig = {
  id: 'NEW_REGIME_2026_27',
  financialYear: '2026-27',
  regime: 'NEW',
  name: 'New Tax Regime (Section 115BAC) - Budget 2025/2026',
  description: 'Statutory default under Finance Act 2025. Standard deduction ₹75,000; 87A rebate up to ₹12,00,000.',
  standardDeduction: 75000,
  rebateLimit87A: 1200000,
  maxRebateAmount87A: 60000,
  marginalReliefThreshold: 1200000,
  cessRatePercent: 4.0,
  basicExemptionLimit: 400000,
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

/**
 * Budget 2024 New Tax Regime for FY 2024-25
 * Standard deduction: ₹75,000; 87A rebate up to ₹7,00,000 (max rebate ₹25,000)
 */
export const DEFAULT_NEW_REGIME_CONFIG_2024_25: TDSRegimeConfig = {
  id: 'NEW_REGIME_2024_25',
  financialYear: '2024-25',
  regime: 'NEW',
  name: 'New Tax Regime (Section 115BAC) - FY 2024-25',
  description: 'Standard deduction ₹75,000; 87A rebate up to ₹7,00,000.',
  standardDeduction: 75000,
  rebateLimit87A: 700000,
  maxRebateAmount87A: 25000,
  marginalReliefThreshold: 700000,
  cessRatePercent: 4.0,
  basicExemptionLimit: 300000,
  slabs: [
    { minIncome: 0, maxIncome: 300000, ratePercent: 0 },
    { minIncome: 300000, maxIncome: 700000, ratePercent: 5 },
    { minIncome: 700000, maxIncome: 1000000, ratePercent: 10 },
    { minIncome: 1000000, maxIncome: 1200000, ratePercent: 15 },
    { minIncome: 1200000, maxIncome: 1500000, ratePercent: 20 },
    { minIncome: 1500000, maxIncome: null, ratePercent: 30 },
  ],
};

/**
 * Old Tax Regime (With Chapter VI-A deductions, HRA, 80C, 80D)
 * Standard deduction: ₹50,000
 * Section 87A Rebate: Income up to ₹5,00,000 -> Nil Tax (Max rebate ₹12,500)
 * Cess: 4%
 */
export const DEFAULT_OLD_REGIME_CONFIG: TDSRegimeConfig = {
  id: 'OLD_REGIME_DEFAULT',
  financialYear: '2026-27',
  regime: 'OLD',
  name: 'Old Tax Regime (With Exemptions & Chapter VI-A)',
  description: 'Standard deduction ₹50,000; includes Section 80C, 80D, 80CCD(1B), and HRA exemptions; 87A rebate up to ₹5,00,000.',
  standardDeduction: 50000,
  rebateLimit87A: 500000,
  maxRebateAmount87A: 12500,
  marginalReliefThreshold: 500000,
  cessRatePercent: 4.0,
  basicExemptionLimit: 250000,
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

// ----------------------------------------------------------------------------
// 3. STATUTORY CALCULATION ENGINE FUNCTIONS
// ----------------------------------------------------------------------------

/**
 * Calculates progressive base slab tax on taxable income.
 */
export function calculateProgressiveSlabTax(taxableIncome: number, slabs: TaxSlab[]): number {
  if (taxableIncome <= 0) return 0;

  let totalTax = 0;
  for (const slab of slabs) {
    if (taxableIncome <= slab.minIncome) {
      continue;
    }

    const slabTop = slab.maxIncome !== null ? slab.maxIncome : taxableIncome;
    const taxableInSlab = Math.min(taxableIncome, slabTop) - slab.minIncome;

    if (taxableInSlab > 0 && slab.ratePercent > 0) {
      totalTax += (taxableInSlab * slab.ratePercent) / 100;
    }
  }

  return Math.max(0, totalTax);
}

/**
 * Calculates Section 87A tax rebate and marginal relief.
 *
 * Statutory Rule:
 * 1. If taxable income <= rebateLimit, rebate = min(baseTax, maxRebate). Net tax becomes 0.
 * 2. If taxable income marginally exceeds rebateLimit, marginal relief ensures that
 *    tax payable does not exceed (taxableIncome - rebateLimit).
 */
export function calculateSection87ARebateAndRelief(
  taxableIncome: number,
  baseTax: number,
  rebateLimit: number,
  maxRebate: number,
  isNewRegime: boolean = true
): { rebate87A: number; marginalRelief: number; netTaxAfterRebate: number } {
  if (taxableIncome <= 0 || baseTax <= 0) {
    return { rebate87A: 0, marginalRelief: 0, netTaxAfterRebate: 0 };
  }

  // Full Section 87A Rebate when income <= threshold
  if (taxableIncome <= rebateLimit) {
    const rebate = Math.min(baseTax, maxRebate);
    return {
      rebate87A: rebate,
      marginalRelief: 0,
      netTaxAfterRebate: Math.max(0, baseTax - rebate),
    };
  }

  // Marginal relief check for income slightly above the threshold
  if (isNewRegime && taxableIncome > rebateLimit) {
    const excessIncome = taxableIncome - rebateLimit;
    if (baseTax > excessIncome) {
      const marginalRelief = baseTax - excessIncome;
      return {
        rebate87A: 0,
        marginalRelief,
        netTaxAfterRebate: excessIncome,
      };
    }
  }

  return { rebate87A: 0, marginalRelief: 0, netTaxAfterRebate: baseTax };
}

/**
 * Calculates 4% Health & Education Cess on net tax after rebate.
 */
export function calculateHealthAndEducationCess(
  netTaxAfterRebate: number,
  cessRatePercent: number = 4.0
): number {
  if (netTaxAfterRebate <= 0) return 0;
  return (netTaxAfterRebate * cessRatePercent) / 100;
}

/**
 * Computes complete tax liability on an annual taxable income.
 */
export function computeAnnualTaxLiability(
  taxableIncome: number,
  config: TDSRegimeConfig
): {
  taxableIncome: number;
  baseTax: number;
  rebate87A: number;
  marginalRelief: number;
  cess: number;
  totalTax: number;
} {
  if (taxableIncome <= config.basicExemptionLimit) {
    return {
      taxableIncome,
      baseTax: 0,
      rebate87A: 0,
      marginalRelief: 0,
      cess: 0,
      totalTax: 0,
    };
  }

  const baseTax = calculateProgressiveSlabTax(taxableIncome, config.slabs);
  const isNew = config.regime === 'NEW';
  const { rebate87A, marginalRelief, netTaxAfterRebate } = calculateSection87ARebateAndRelief(
    taxableIncome,
    baseTax,
    config.rebateLimit87A,
    config.maxRebateAmount87A,
    isNew
  );
  const cess = calculateHealthAndEducationCess(netTaxAfterRebate, config.cessRatePercent);
  const totalTax = netTaxAfterRebate + cess;

  return {
    taxableIncome,
    baseTax,
    rebate87A,
    marginalRelief,
    cess,
    totalTax,
  };
}

/**
 * Rounds a monetary amount to the nearest whole rupee as prescribed by Section 288B of the Income Tax Act.
 */
export function roundPerSection288B(amount: number): number {
  return Math.round(amount);
}

// ----------------------------------------------------------------------------
// 4. BACKEND SERVICE CLASS
// ----------------------------------------------------------------------------

export class TDSBackendService {
  private configs: Map<string, TDSRegimeConfig>;
  private employeeProfiles: Map<string, EmployeeTaxProfile>;
  private auditLogs: TDSCalculationAuditLog[];

  constructor() {
    this.configs = new Map();
    ALL_DEFAULT_CONFIGS.forEach((c) => this.configs.set(c.id, JSON.parse(JSON.stringify(c))));
    this.employeeProfiles = new Map();
    this.auditLogs = [];
  }

  // --------------------------------------------------------------------------
  // TAX SLAB & CONFIGURATION MANAGEMENT
  // --------------------------------------------------------------------------

  /**
   * Retrieves all registered tax regime configurations.
   */
  public getAllConfigurations(): TDSRegimeConfig[] {
    return Array.from(this.configs.values());
  }

  /**
   * Retrieves a specific configuration by ID, or looks up by regime and FY.
   */
  public getConfiguration(idOrRegime: string, financialYear?: string): TDSRegimeConfig {
    if (this.configs.has(idOrRegime)) {
      return this.configs.get(idOrRegime)!;
    }

    const reg = idOrRegime.toUpperCase() === 'OLD' ? 'OLD' : 'NEW';
    const fy = financialYear || '2026-27';

    for (const cfg of this.configs.values()) {
      if (cfg.regime === reg && (!financialYear || cfg.financialYear === fy)) {
        return cfg;
      }
    }

    return reg === 'OLD' ? DEFAULT_OLD_REGIME_CONFIG : DEFAULT_NEW_REGIME_CONFIG_2026_27;
  }

  /**
   * Updates an existing tax configuration or registers a new one.
   */
  public updateConfiguration(config: TDSRegimeConfig): TDSRegimeConfig {
    const updated = {
      ...config,
      updatedAt: new Date().toISOString(),
    };
    this.configs.set(config.id, updated);
    return updated;
  }

  /**
   * Adds a new slab to a configuration.
   */
  public addSlabToConfiguration(configId: string, slab: TaxSlab): TDSRegimeConfig {
    const cfg = this.getConfiguration(configId);
    cfg.slabs.push(slab);
    cfg.slabs.sort((a, b) => a.minIncome - b.minIncome);
    return this.updateConfiguration(cfg);
  }

  /**
   * Removes a slab from a configuration by index.
   */
  public removeSlabFromConfiguration(configId: string, slabIndex: number): TDSRegimeConfig {
    const cfg = this.getConfiguration(configId);
    if (cfg.slabs.length > 1 && slabIndex >= 0 && slabIndex < cfg.slabs.length) {
      cfg.slabs.splice(slabIndex, 1);
      return this.updateConfiguration(cfg);
    }
    return cfg;
  }

  /**
   * Resets all configurations back to official statutory defaults.
   */
  public resetToStatutoryDefaults(): void {
    this.configs.clear();
    ALL_DEFAULT_CONFIGS.forEach((c) => this.configs.set(c.id, JSON.parse(JSON.stringify(c))));
  }

  // --------------------------------------------------------------------------
  // EMPLOYEE TAX PROFILE MANAGEMENT
  // --------------------------------------------------------------------------

  public setEmployeeProfile(empCode: string, profile: Partial<EmployeeTaxProfile>): EmployeeTaxProfile {
    const existing = this.employeeProfiles.get(empCode) || {
      employeeCode: empCode,
      selectedRegime: 'NEW',
    };
    const updated: EmployeeTaxProfile = {
      ...existing,
      ...profile,
      employeeCode: empCode,
    };
    this.employeeProfiles.set(empCode, updated);
    return updated;
  }

  public getEmployeeProfile(empCode: string): EmployeeTaxProfile | undefined {
    return this.employeeProfiles.get(empCode);
  }

  public getAllEmployeeProfiles(): Map<string, EmployeeTaxProfile> {
    return this.employeeProfiles;
  }

  // --------------------------------------------------------------------------
  // SECTION 192 MONTHLY TDS CALCULATION ENGINE
  // --------------------------------------------------------------------------

  /**
   * Computes monthly TDS for an employee per Section 192:
   * Monthly TDS = Fixed-Gross TDS (monthly instalment) + Variable-Pay TDS (one-time)
   */
  public calculateMonthlyTDS(input: MonthlyTDSInput, customConfig?: TDSRegimeConfig): MonthlyTDSResult {
    const notes: string[] = [];
    const timestamp = new Date().toISOString();

    // 1. Resolve Profile & Regime
    const storedProfile = this.employeeProfiles.get(input.employeeCode);
    const profile: Partial<EmployeeTaxProfile> = {
      ...(storedProfile || {}),
      ...(input.taxProfile || {}),
    };

    const selectedRegime: 'NEW' | 'OLD' =
      input.selectedRegime ||
      profile.selectedRegime ||
      'NEW';

    const fy = input.financialYear || '2026-27';
    const config = customConfig || this.getConfiguration(selectedRegime, fy);

    // 2. Remaining Months in Financial Year
    // April = Month 1 -> 12 remaining; Sept = Month 6 -> 7 remaining; March = Month 12 -> 1 remaining
    const remainingMonths = Math.max(1, 12 - input.payrollMonthIndex + 1);

    // 3. STEP 1: FIXED-GROSS TDS (12-MONTH AGGREGATE)
    // a. Annual Fixed Gross Projection
    const actualFixedPaidYTD = Math.max(0, input.ytdFixedGross || 0);
    const projectedRemainingFixed = input.fixedGross * remainingMonths;
    const previousEmployerIncome = profile.previousEmployerIncome || 0;
    const previousEmployerTds = profile.previousEmployerTds || 0;

    const annualFixedGross = actualFixedPaidYTD + projectedRemainingFixed + previousEmployerIncome;

    // b. Deduct Standard Deduction & Chapter VI-A / Exemptions
    const standardDeduction = config.standardDeduction;
    let exemptionsAndDeductions = 0;

    if (selectedRegime === 'OLD') {
      const dec80C = Math.min(150000, profile.declared80C || 0);
      const dec80D = profile.declared80D || 0;
      const decNps = Math.min(50000, profile.declared80CCD1B || 0);
      const decHra = profile.declaredHraExemption || 0;
      const decLta = profile.declaredLtaExemption || 0;
      const other = profile.otherDeductionsChapterVIA || 0;

      exemptionsAndDeductions = dec80C + dec80D + decNps + decHra + decLta + other;
    }

    const taxableFixedIncome = Math.max(0, annualFixedGross - standardDeduction - exemptionsAndDeductions);

    // c. Progressive Slab Tax on Fixed
    const fixedTaxLiability = computeAnnualTaxLiability(taxableFixedIncome, config);

    // d. YTD Deducted & Remaining Fixed Tax Amortization
    const ytdTdsTotal = Math.max(0, (input.ytdTdsDeducted || 0) + previousEmployerTds);
    const remainingFixedTaxToDeduct = Math.max(0, fixedTaxLiability.totalTax - ytdTdsTotal);
    const monthlyFixedTdsUnrounded = remainingFixedTaxToDeduct / remainingMonths;
    const monthlyFixedTds = roundPerSection288B(monthlyFixedTdsUnrounded);

    notes.push(
      `Step 1 (Fixed Gross): Annual Fixed ₹${annualFixedGross.toLocaleString()} - Std Ded ₹${standardDeduction.toLocaleString()} = Taxable Fixed ₹${taxableFixedIncome.toLocaleString()}.`
    );
    notes.push(
      `Fixed Tax Liability: ₹${fixedTaxLiability.totalTax.toLocaleString()} (Base: ₹${fixedTaxLiability.baseTax.toLocaleString()}, Cess: ₹${fixedTaxLiability.cess.toLocaleString()}). Less YTD TDS ₹${ytdTdsTotal.toLocaleString()} => Remaining ₹${remainingFixedTaxToDeduct.toLocaleString()} across ${remainingMonths} months => ₹${monthlyFixedTds.toLocaleString()}/mo.`
    );

    // 4. STEP 2: VARIABLE-PAY TDS (INCREMENTAL MARGINAL METHOD)
    let incrementalVariableTdsUnrounded = 0;
    let incrementalVariableTds = 0;
    let variableTaxWithVar = fixedTaxLiability;
    let taxableIncomeWithVar = taxableFixedIncome;
    let taxableIncomeWithoutCurrentVar = taxableFixedIncome;
    let taxWithoutCurrentVar = fixedTaxLiability.totalTax;

    const currentVariableGross = Math.max(0, input.variableGross || 0);
    const priorVariablePayoutsYTD = Math.max(0, input.ytdVariableGross || 0);

    if (currentVariableGross > 0) {
      taxableIncomeWithoutCurrentVar = taxableFixedIncome + priorVariablePayoutsYTD;
      const liabilityWithoutCurrentVar = computeAnnualTaxLiability(taxableIncomeWithoutCurrentVar, config);
      taxWithoutCurrentVar = liabilityWithoutCurrentVar.totalTax;

      taxableIncomeWithVar = taxableFixedIncome + priorVariablePayoutsYTD + currentVariableGross;
      variableTaxWithVar = computeAnnualTaxLiability(taxableIncomeWithVar, config);

      incrementalVariableTdsUnrounded = Math.max(0, variableTaxWithVar.totalTax - taxWithoutCurrentVar);
      incrementalVariableTds = roundPerSection288B(incrementalVariableTdsUnrounded);

      notes.push(
        `Step 2 (Incremental Variable Pay): Current Bonus ₹${currentVariableGross.toLocaleString()} pushed total taxable from ₹${taxableIncomeWithoutCurrentVar.toLocaleString()} to ₹${taxableIncomeWithVar.toLocaleString()}.`
      );
      notes.push(
        `Tax on Combined (₹${variableTaxWithVar.totalTax.toLocaleString()}) - Tax on Base (₹${taxWithoutCurrentVar.toLocaleString()}) = Incremental Variable TDS ₹${incrementalVariableTds.toLocaleString()} (taxed at marginal rate in payout month).`
      );
    } else {
      notes.push(`Step 2 (Variable Pay): No variable payout disbursed in this cycle. Variable TDS = ₹0.`);
    }

    // 5. STEP 3 & 4: CONSOLIDATION, SECTION 288B ROUNDING & ZERO-FLOOR
    const unroundedTotalMonthlyTds = monthlyFixedTdsUnrounded + incrementalVariableTdsUnrounded;
    const roundedTotalMonthlyTds = roundPerSection288B(monthlyFixedTds + incrementalVariableTds);
    const finalMonthlyTds = Math.max(0, roundedTotalMonthlyTds);

    notes.push(
      `Step 4 (Final Monthly Deduction): Fixed TDS ₹${monthlyFixedTds.toLocaleString()} + Variable TDS ₹${incrementalVariableTds.toLocaleString()} = ₹${finalMonthlyTds.toLocaleString()} (Sec 288B rounded, strictly floored at ₹0).`
    );

    // Build Breakdown Objects
    const step1Breakdown: Step1FixedBreakdown = {
      actualFixedGrossPaidYTD: actualFixedPaidYTD,
      projectedRemainingFixedGross: projectedRemainingFixed,
      previousEmployerIncome,
      annualFixedGross,
      standardDeduction,
      exemptionsAndDeductions,
      taxableFixedIncome,
      baseTaxOnFixed: fixedTaxLiability.baseTax,
      rebate87AOnFixed: fixedTaxLiability.rebate87A,
      marginalReliefOnFixed: fixedTaxLiability.marginalRelief,
      cessOnFixed: fixedTaxLiability.cess,
      totalAnnualTaxOnFixed: fixedTaxLiability.totalTax,
      ytdTdsDeducted: ytdTdsTotal,
      remainingTaxToDeduct: remainingFixedTaxToDeduct,
      remainingMonths,
      monthlyFixedTdsUnrounded,
      monthlyFixedTds,
    };

    const step2Breakdown: Step2VariableBreakdown = {
      variableGrossThisMonth: currentVariableGross,
      priorVariablePayoutsYTD,
      taxableIncomeWithoutCurrentVar,
      taxWithoutCurrentVar,
      taxableIncomeWithVar,
      baseTaxWithVar: variableTaxWithVar.baseTax,
      rebate87AWithVar: variableTaxWithVar.rebate87A,
      marginalReliefWithVar: variableTaxWithVar.marginalRelief,
      cessWithVar: variableTaxWithVar.cess,
      totalTaxWithVar: variableTaxWithVar.totalTax,
      incrementalVariableTdsUnrounded,
      incrementalVariableTds,
    };

    const result: MonthlyTDSResult = {
      employeeCode: input.employeeCode,
      payrollMonth: input.payrollMonth,
      financialYear: fy,
      selectedRegime,
      monthlyFixedGross: input.fixedGross,
      monthlyVariableGross: currentVariableGross,
      totalMonthlyGross: input.fixedGross + currentVariableGross,
      monthlyFixedTds,
      variableTds: incrementalVariableTds,
      totalMonthlyTds: finalMonthlyTds,
      projectedAnnualGross: annualFixedGross + priorVariablePayoutsYTD + currentVariableGross,
      projectedTaxableIncome: taxableIncomeWithVar,
      projectedAnnualTotalTax: variableTaxWithVar.totalTax,
      cumulativeTdsPaidThroughThisMonth: ytdTdsTotal + finalMonthlyTds,
      projectedRemainingTdsForFY: Math.max(0, variableTaxWithVar.totalTax - (ytdTdsTotal + finalMonthlyTds)),
      remainingMonths,
      step1FixedBreakdown: step1Breakdown,
      step2VariableBreakdown: step2Breakdown,
      auditTrailNotes: notes,
      formulaVersion: 'v2.6-Sec192',
      timestamp,
    };

    // Log to Audit Trail
    this.logCalculationAudit(input, result);

    return result;
  }

  /**
   * Batch calculates Section 192 TDS for an array of employees.
   */
  public calculateBatchTDS(inputs: MonthlyTDSInput[], customConfig?: TDSRegimeConfig): MonthlyTDSResult[] {
    return inputs.map((input) => this.calculateMonthlyTDS(input, customConfig));
  }

  // --------------------------------------------------------------------------
  // AUDIT LOG MANAGEMENT
  // --------------------------------------------------------------------------

  private logCalculationAudit(input: MonthlyTDSInput, result: MonthlyTDSResult): void {
    const entry: TDSCalculationAuditLog = {
      id: `AUDIT_${result.employeeCode}_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      employeeCode: result.employeeCode,
      payrollMonth: result.payrollMonth,
      financialYear: result.financialYear,
      formulaVersion: result.formulaVersion,
      monthlyFixedTds: result.monthlyFixedTds,
      variableTds: result.variableTds,
      totalMonthlyTds: result.totalMonthlyTds,
      triggeredBy: result.variableTds > 0 ? 'VARIABLE_PAYOUT_INCREMENT' : 'PAYROLL_RUN_AUTOMATED',
      timestamp: result.timestamp,
      inputs: {
        fixedGross: input.fixedGross,
        variableGross: input.variableGross,
        regime: result.selectedRegime,
        remainingMonths: result.remainingMonths,
      },
      resultSummary: {
        taxableIncome: result.projectedTaxableIncome,
        annualTax: result.projectedAnnualTotalTax,
        fixedTds: result.monthlyFixedTds,
        variableTds: result.variableTds,
        totalMonthlyTds: result.totalMonthlyTds,
      },
    };

    this.auditLogs.unshift(entry);
    if (this.auditLogs.length > 500) {
      this.auditLogs.pop();
    }
  }

  public getAuditLogs(filter?: { employeeCode?: string; regime?: string }): TDSCalculationAuditLog[] {
    if (!filter) return this.auditLogs;
    return this.auditLogs.filter((l) => {
      if (filter.employeeCode && l.employeeCode !== filter.employeeCode) return false;
      if (filter.regime && l.inputs?.regime !== filter.regime) return false;
      return true;
    });
  }

  // --------------------------------------------------------------------------
  // STATUTORY FILINGS: FORM 24Q & FORM 16
  // --------------------------------------------------------------------------

  public generateForm24QSchedule(results: MonthlyTDSResult[]): any[] {
    return results.map((r, i) => {
      const cess = Math.round((r.totalMonthlyTds * 4) / 104);
      const baseTax = r.totalMonthlyTds - cess;
      return {
        SlNo: i + 1,
        Section: '192',
        EmployeeCode: r.employeeCode,
        FinancialYear: r.financialYear,
        PayrollMonth: r.payrollMonth,
        TaxRegime: r.selectedRegime,
        MonthlyFixedGross: r.monthlyFixedGross,
        MonthlyVariableGross: r.monthlyVariableGross,
        TotalGrossPaid: r.totalMonthlyGross,
        FixedTdsDeducted: r.monthlyFixedTds,
        VariableTdsDeducted: r.variableTds,
        IncomeTaxDeducted: baseTax,
        HealthEducationCess: cess,
        TotalTaxDeducted: r.totalMonthlyTds,
        TotalTaxDeposited: r.totalMonthlyTds,
        DeductionDate: new Date().toISOString().split('T')[0],
      };
    });
  }

  public generateForm16PartBSummary(result: MonthlyTDSResult): any {
    const s1 = result.step1FixedBreakdown;
    const s2 = result.step2VariableBreakdown;
    return {
      certificateNumber: `F16_${result.employeeCode}_${result.financialYear}`,
      employeeCode: result.employeeCode,
      financialYear: result.financialYear,
      regime: result.selectedRegime,
      grossSalarySection17_1: result.projectedAnnualGross,
      standardDeduction16_ia: s1.standardDeduction,
      chapterVIADeductions: s1.exemptionsAndDeductions,
      totalTaxableIncome: result.projectedTaxableIncome,
      taxOnTotalIncome: s2.baseTaxWithVar || s1.baseTaxOnFixed,
      rebateSection87A: s2.rebate87AWithVar || s1.rebate87AOnFixed,
      marginalRelief: s2.marginalReliefWithVar || s1.marginalReliefOnFixed,
      healthAndEducationCess: s2.cessWithVar || s1.cessOnFixed,
      netTaxLiability: result.projectedAnnualTotalTax,
      totalTdsDepositedYTD: result.cumulativeTdsPaidThroughThisMonth,
      balanceTaxPayableOrRefund: result.projectedRemainingTdsForFY,
    };
  }
}

// ----------------------------------------------------------------------------
// 5. SINGLETON INSTANCE & CONVENIENCE EXPORTS
// ----------------------------------------------------------------------------

export const tdsBackendService = new TDSBackendService();

export function calculateSection192MonthlyTDS(
  input: MonthlyTDSInput,
  customConfig?: TDSRegimeConfig
): MonthlyTDSResult {
  return tdsBackendService.calculateMonthlyTDS(input, customConfig);
}
