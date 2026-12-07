import React, { useState, useMemo, useEffect } from 'react';
import {
  Calculator,
  Shield,
  Heart,
  Home,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Info,
  DollarSign,
  UserCheck,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Save,
  HelpCircle,
  Percent,
  Check,
  Building,
  Briefcase,
  AlertCircle,
  Sliders,
  Award,
} from 'lucide-react';
import { ValidatedRecord } from '../../types/payroll';
import {
  computeCompleteAnnualTax,
  DEFAULT_NEW_REGIME_CONFIG_2026_27,
  DEFAULT_OLD_REGIME_CONFIG,
  TDSRegimeConfig,
} from '../../services/tdsCalculationService';
import { getEmployeeTaxProfile, setEmployeeTaxProfile } from '../../utils/tdsEngine';

interface TDSTaxEstimatorProps {
  records: ValidatedRecord[];
  onApplyProfile?: (empCode: string, updatedRecord: any) => void;
  initialSelectedEmpCode?: string;
}

interface DeclarationState {
  section80C: number;
  section80D_self: number;
  section80D_parents: number;
  isSelfSeniorCitizen: boolean;
  isParentsSeniorCitizen: boolean;
  section80CCD1B_nps: number;
  section24b_homeLoan: number;
  hraExemption: number;
  section80E_eduLoan: number;
  otherExemptions: number;
}

const DEFAULT_DECLARATIONS: DeclarationState = {
  section80C: 150000,
  section80D_self: 25000,
  section80D_parents: 25000,
  isSelfSeniorCitizen: false,
  isParentsSeniorCitizen: false,
  section80CCD1B_nps: 50000,
  section24b_homeLoan: 0,
  hraExemption: 0,
  section80E_eduLoan: 0,
  otherExemptions: 0,
};

export const TDSTaxEstimator: React.FC<TDSTaxEstimatorProps> = ({
  records,
  onApplyProfile,
  initialSelectedEmpCode,
}) => {
  // Select employee from records or custom simulation
  const [selectedEmpCode, setSelectedEmpCode] = useState<string>(
    initialSelectedEmpCode || (records[0]?.employeeCode ?? '')
  );

  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [customGrossMonthly, setCustomGrossMonthly] = useState<number>(100000);
  const [customBasicMonthly, setCustomBasicMonthly] = useState<number>(50000);
  const [customPfMonthly, setCustomPfMonthly] = useState<number>(1800);
  const [customPtMonthly, setCustomPtMonthly] = useState<number>(200);

  // Active regime toggle ('NEW' or 'OLD' or 'SIDE_BY_SIDE')
  const [selectedRegime, setSelectedRegime] = useState<'NEW' | 'OLD'>('OLD');
  const [showDetailedSlabs, setShowDetailedSlabs] = useState<boolean>(true);
  const [showSaveToast, setShowSaveToast] = useState<boolean>(false);

  // Current selected employee record
  const currentRecord = useMemo(() => {
    return records.find((r) => r.employeeCode === selectedEmpCode) || records[0];
  }, [records, selectedEmpCode]);

  // Read saved profile for the employee if available
  const existingSavedProfile = useMemo(() => {
    if (!currentRecord) return null;
    return getEmployeeTaxProfile(currentRecord.employeeCode);
  }, [currentRecord]);

  // Baseline Declarations (what was originally in the payroll record / profile)
  const baselineDeclarations = useMemo<DeclarationState>(() => {
    if (existingSavedProfile) {
      return {
        section80C: existingSavedProfile.declared80C || 0,
        section80D_self: Math.min(25000, existingSavedProfile.declared80D || 0),
        section80D_parents: Math.max(0, (existingSavedProfile.declared80D || 0) - 25000),
        isSelfSeniorCitizen: false,
        isParentsSeniorCitizen: false,
        section80CCD1B_nps: existingSavedProfile.declaredNps80CCD1B || 0,
        section24b_homeLoan: 0,
        hraExemption: existingSavedProfile.declaredHraExemption || 0,
        section80E_eduLoan: 0,
        otherExemptions: existingSavedProfile.declaredOtherExemptions || 0,
      };
    }
    // Default reasonable baseline if none stored
    return {
      section80C: 50000,
      section80D_self: 15000,
      section80D_parents: 0,
      isSelfSeniorCitizen: false,
      isParentsSeniorCitizen: false,
      section80CCD1B_nps: 0,
      section24b_homeLoan: 0,
      hraExemption: 0,
      section80E_eduLoan: 0,
      otherExemptions: 0,
    };
  }, [existingSavedProfile]);

  // Interactive Declarations State (user adjustable)
  const [declarations, setDeclarations] = useState<DeclarationState>(baselineDeclarations);

  // Sync declarations when selected employee changes
  useEffect(() => {
    setDeclarations(baselineDeclarations);
  }, [selectedEmpCode, baselineDeclarations]);

  // Effective Monthly Gross & Deductions
  const monthlyGross = isCustomMode
    ? customGrossMonthly
    : (currentRecord?.calculatedGross || currentRecord?.tds?.grossSalary || 80000);

  const monthlyBasic = isCustomMode
    ? customBasicMonthly
    : (currentRecord?.regularEarnings?.basic || monthlyGross * 0.5);

  const monthlyPf = isCustomMode
    ? customPfMonthly
    : (currentRecord?.deductions?.pf || Math.min(1800, monthlyBasic * 0.12));

  const monthlyPt = isCustomMode
    ? customPtMonthly
    : (currentRecord?.deductions?.pt || 200);

  const monthlyOtherDeductions = isCustomMode
    ? 0
    : ((currentRecord?.deductions?.otherDeduction || 0) + (currentRecord?.deductions?.cmd || 0));

  const annualGross = monthlyGross * 12;

  // Calculate Eligible Deductions under Old Regime
  const eligibleDeductionsOldRegime = useMemo(() => {
    // 80C capped at ₹1,50,000
    const eligible80C = Math.min(150000, Math.max(0, declarations.section80C));

    // 80D: Self limit (25k regular, 50k senior) + Parents limit (25k regular, 50k senior)
    const selfMax = declarations.isSelfSeniorCitizen ? 50000 : 25000;
    const parentsMax = declarations.isParentsSeniorCitizen ? 50000 : 25000;
    const eligible80D_self = Math.min(selfMax, Math.max(0, declarations.section80D_self));
    const eligible80D_parents = Math.min(parentsMax, Math.max(0, declarations.section80D_parents));
    const eligible80D = eligible80D_self + eligible80D_parents;

    // 80CCD(1B) capped at ₹50,000
    const eligibleNPS = Math.min(50000, Math.max(0, declarations.section80CCD1B_nps));

    // Section 24(b) Home loan interest capped at ₹2,00,000
    const eligible24b = Math.min(200000, Math.max(0, declarations.section24b_homeLoan));

    // HRA Exemption (cannot exceed annual HRA or 50% of Basic)
    const annualBasic = monthlyBasic * 12;
    const hraCap = annualBasic * 0.5;
    const eligibleHra = Math.min(hraCap, Math.max(0, declarations.hraExemption));

    // 80E (no upper limit)
    const eligible80E = Math.max(0, declarations.section80E_eduLoan);

    // Other exemptions
    const eligibleOther = Math.max(0, declarations.otherExemptions);

    // Standard deduction for Old Regime
    const stdDeduction = DEFAULT_OLD_REGIME_CONFIG.standardDeduction; // ₹50,000

    const totalChapterVIA =
      eligible80C + eligible80D + eligibleNPS + eligible24b + eligibleHra + eligible80E + eligibleOther;

    const grandTotalDeductions = totalChapterVIA + stdDeduction;

    return {
      eligible80C,
      eligible80D_self,
      eligible80D_parents,
      eligible80D,
      eligibleNPS,
      eligible24b,
      eligibleHra,
      eligible80E,
      eligibleOther,
      stdDeduction,
      totalChapterVIA,
      grandTotalDeductions,
    };
  }, [declarations, monthlyBasic]);

  // Baseline Calculation (Before Adjustments)
  const baselineCalculationOld = useMemo(() => {
    const stdDed = DEFAULT_OLD_REGIME_CONFIG.standardDeduction;
    const base80C = Math.min(150000, baselineDeclarations.section80C);
    const base80D = Math.min(50000, baselineDeclarations.section80D_self + baselineDeclarations.section80D_parents);
    const baseNps = Math.min(50000, baselineDeclarations.section80CCD1B_nps);
    const baseHra = Math.min(monthlyBasic * 12 * 0.5, baselineDeclarations.hraExemption);
    const totalDeds = stdDed + base80C + base80D + baseNps + baseHra;

    const taxableIncome = Math.max(0, annualGross - totalDeds);
    const taxRes = computeCompleteAnnualTax(taxableIncome, DEFAULT_OLD_REGIME_CONFIG);
    const monthlyTds = Math.round(taxRes.totalTax / 12);
    const monthlyNetTakeHome = Math.max(0, monthlyGross - monthlyTds - monthlyPf - monthlyPt - monthlyOtherDeductions);
    const annualNetTakeHome = monthlyNetTakeHome * 12;

    return {
      taxableIncome,
      totalTax: taxRes.totalTax,
      monthlyTds,
      monthlyNetTakeHome,
      annualNetTakeHome,
    };
  }, [annualGross, baselineDeclarations, monthlyGross, monthlyBasic, monthlyPf, monthlyPt, monthlyOtherDeductions]);

  // 1. Old Regime Calculation with ADJUSTED Declarations
  const oldRegimeResult = useMemo(() => {
    const taxableIncome = Math.max(0, annualGross - eligibleDeductionsOldRegime.grandTotalDeductions);
    const taxRes = computeCompleteAnnualTax(taxableIncome, DEFAULT_OLD_REGIME_CONFIG);
    const monthlyTds = Math.round(taxRes.totalTax / 12);
    const monthlyNetTakeHome = Math.max(0, monthlyGross - monthlyTds - monthlyPf - monthlyPt - monthlyOtherDeductions);
    const annualNetTakeHome = monthlyNetTakeHome * 12;

    return {
      annualGross,
      standardDeduction: eligibleDeductionsOldRegime.stdDeduction,
      chapterVIADeductions: eligibleDeductionsOldRegime.totalChapterVIA,
      totalDeductions: eligibleDeductionsOldRegime.grandTotalDeductions,
      taxableIncome,
      baseTax: taxRes.baseTax,
      rebate87A: taxRes.rebate87A,
      marginalRelief: taxRes.marginalRelief,
      cess: taxRes.cess,
      totalAnnualTax: taxRes.totalTax,
      monthlyTds,
      monthlyNetTakeHome,
      annualNetTakeHome,
      effectiveTaxRate: annualGross > 0 ? (taxRes.totalTax / annualGross) * 100 : 0,
    };
  }, [annualGross, eligibleDeductionsOldRegime, monthlyGross, monthlyPf, monthlyPt, monthlyOtherDeductions]);

  // 2. New Regime (Section 115BAC) Calculation
  const newRegimeResult = useMemo(() => {
    const stdDeduction = DEFAULT_NEW_REGIME_CONFIG_2026_27.standardDeduction; // ₹75,000
    // Under New Regime, no 80C, 80D, 24b, HRA allowed
    const taxableIncome = Math.max(0, annualGross - stdDeduction);
    const taxRes = computeCompleteAnnualTax(taxableIncome, DEFAULT_NEW_REGIME_CONFIG_2026_27);
    const monthlyTds = Math.round(taxRes.totalTax / 12);
    const monthlyNetTakeHome = Math.max(0, monthlyGross - monthlyTds - monthlyPf - monthlyPt - monthlyOtherDeductions);
    const annualNetTakeHome = monthlyNetTakeHome * 12;

    return {
      annualGross,
      standardDeduction: stdDeduction,
      chapterVIADeductions: 0,
      totalDeductions: stdDeduction,
      taxableIncome,
      baseTax: taxRes.baseTax,
      rebate87A: taxRes.rebate87A,
      marginalRelief: taxRes.marginalRelief,
      cess: taxRes.cess,
      totalAnnualTax: taxRes.totalTax,
      monthlyTds,
      monthlyNetTakeHome,
      annualNetTakeHome,
      effectiveTaxRate: annualGross > 0 ? (taxRes.totalTax / annualGross) * 100 : 0,
    };
  }, [annualGross, monthlyGross, monthlyPf, monthlyPt, monthlyOtherDeductions]);

  // Active regime in focus
  const activeResult = selectedRegime === 'OLD' ? oldRegimeResult : newRegimeResult;

  // Impact vs Baseline
  const monthlyTakeHomeDiff = activeResult.monthlyNetTakeHome - baselineCalculationOld.monthlyNetTakeHome;
  const annualTaxSavings = baselineCalculationOld.totalTax - activeResult.totalAnnualTax;

  // Comparison between Old & New
  const regimeDiffTax = oldRegimeResult.totalAnnualTax - newRegimeResult.totalAnnualTax; // <0 means Old is cheaper
  const recommendedRegime: 'OLD' | 'NEW' = regimeDiffTax <= 0 ? 'OLD' : 'NEW';
  const recommendedSavings = Math.abs(regimeDiffTax);

  // Quick Preset Handlers
  const handleApplyPreset = (preset: 'minimal' | 'standard80c' | 'optimizer' | 'homeowner' | 'reset') => {
    switch (preset) {
      case 'minimal':
        setDeclarations({
          section80C: 0,
          section80D_self: 0,
          section80D_parents: 0,
          isSelfSeniorCitizen: false,
          isParentsSeniorCitizen: false,
          section80CCD1B_nps: 0,
          section24b_homeLoan: 0,
          hraExemption: 0,
          section80E_eduLoan: 0,
          otherExemptions: 0,
        });
        break;
      case 'standard80c':
        setDeclarations({
          ...declarations,
          section80C: 150000,
          section80D_self: 25000,
          section80D_parents: 0,
          section80CCD1B_nps: 0,
          section24b_homeLoan: 0,
        });
        break;
      case 'optimizer':
        setDeclarations({
          ...declarations,
          section80C: 150000,
          section80D_self: 25000,
          section80D_parents: 25000,
          section80CCD1B_nps: 50000,
          section24b_homeLoan: 0,
        });
        break;
      case 'homeowner':
        setDeclarations({
          ...declarations,
          section80C: 150000,
          section80D_self: 25000,
          section80D_parents: 25000,
          section80CCD1B_nps: 50000,
          section24b_homeLoan: 200000,
          hraExemption: 0,
        });
        break;
      case 'reset':
        setDeclarations(baselineDeclarations);
        break;
    }
  };

  // Save to Employee Profile
  const handleSaveToProfile = () => {
    if (!currentRecord) return;
    const total80D = declarations.section80D_self + declarations.section80D_parents;
    setEmployeeTaxProfile(currentRecord.employeeCode, {
      selectedRegime,
      declared80C: declarations.section80C,
      declared80D: total80D,
      declaredHraExemption: declarations.hraExemption,
      declaredNps80CCD1B: declarations.section80CCD1B_nps,
      declaredOtherExemptions: declarations.otherExemptions + declarations.section80E_eduLoan,
    });

    if (onApplyProfile) {
      onApplyProfile(currentRecord.employeeCode, {
        selectedRegime,
        declarations,
        calculatedTds: activeResult.monthlyTds,
      });
    }

    setShowSaveToast(true);
    setTimeout(() => setShowSaveToast(false), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner & Mode Selector */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
        {/* Background glow decoration */}
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-48 -bottom-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
                <Calculator className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-xl font-bold tracking-tight text-white">
                    Interactive Tax Liability Estimator
                  </h2>
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Real-time Sec 192 Engine
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Adjust investment declarations (80C, 80D, NPS, Home Loan) to dynamically project tax liability and net take-home salary.
                </p>
              </div>
            </div>
          </div>

          {/* Employee Picker / Custom Simulation Mode */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-1.5 flex items-center border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setIsCustomMode(false)}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  !isCustomMode
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Select Employee
              </button>
              <button
                type="button"
                onClick={() => setIsCustomMode(true)}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  isCustomMode
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Custom Salary Simulation
              </button>
            </div>

            {!isCustomMode && records.length > 0 && (
              <div className="relative min-w-[260px]">
                <select
                  value={selectedEmpCode}
                  onChange={(e) => setSelectedEmpCode(e.target.value)}
                  className="w-full bg-slate-800/90 text-white text-xs border border-slate-700 rounded-xl px-3 py-2.5 appearance-none focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 pr-8"
                >
                  {records.map((r) => (
                    <option key={r.employeeCode} value={r.employeeCode}>
                      {r.employeeName} ({r.employeeCode}) - ₹{r.grossSalary?.toLocaleString()}/mo
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-3 pointer-events-none" />
              </div>
            )}
          </div>
        </div>

        {/* Selected Employee Snapshot Bar */}
        {!isCustomMode && currentRecord && (
          <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Employee Name</span>
              <span className="font-bold text-white text-sm">{currentRecord.employeeName}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Employee Code / PAN</span>
              <span className="font-mono text-slate-200">
                {currentRecord.employeeCode} • {currentRecord.pan || 'PAN Missing'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Department / Designation</span>
              <span className="text-slate-200 truncate block">
                {currentRecord.department} • {currentRecord.designation || 'Staff'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Current Monthly Gross</span>
              <span className="font-bold text-emerald-400 font-mono">
                ₹{monthlyGross.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Projected Annual Gross</span>
              <span className="font-bold text-white font-mono">
                ₹{annualGross.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        {/* Custom Input Controls if Custom Mode */}
        {isCustomMode && (
          <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="text-slate-300 block mb-1">Monthly Gross (₹)</label>
              <input
                type="number"
                value={customGrossMonthly}
                onChange={(e) => setCustomGrossMonthly(Math.max(0, Number(e.target.value)))}
                className="w-full bg-slate-800 text-white font-mono text-sm px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:border-indigo-400"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Annual: ₹{(customGrossMonthly * 12).toLocaleString()}
              </span>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Monthly Basic Pay (₹)</label>
              <input
                type="number"
                value={customBasicMonthly}
                onChange={(e) => setCustomBasicMonthly(Math.max(0, Number(e.target.value)))}
                className="w-full bg-slate-800 text-white font-mono text-sm px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:border-indigo-400"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">Used for HRA & PF limits</span>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Monthly PF Deduction (₹)</label>
              <input
                type="number"
                value={customPfMonthly}
                onChange={(e) => setCustomPfMonthly(Math.max(0, Number(e.target.value)))}
                className="w-full bg-slate-800 text-white font-mono text-sm px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:border-indigo-400"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">Employee PF contribution</span>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Monthly PT Deduction (₹)</label>
              <input
                type="number"
                value={customPtMonthly}
                onChange={(e) => setCustomPtMonthly(Math.max(0, Number(e.target.value)))}
                className="w-full bg-slate-800 text-white font-mono text-sm px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:border-indigo-400"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">Professional Tax</span>
            </div>
          </div>
        )}
      </div>

      {/* KPI Comparison Dashboard: Net Take-Home Impact */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Estimated Net Take-Home Pay */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Net Take-Home Salary
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              {selectedRegime === 'OLD' ? 'Old Regime' : 'New Regime'}
            </span>
          </div>

          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-3xl font-black text-slate-900 font-mono">
              ₹{activeResult.monthlyNetTakeHome.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">/ month</span>
          </div>

          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>Annual Net Take-Home:</span>
            <span className="font-bold font-mono text-slate-800">
              ₹{activeResult.annualNetTakeHome.toLocaleString()}
            </span>
          </div>

          {/* Delta comparison badge */}
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Impact vs Baseline:</span>
            {monthlyTakeHomeDiff > 0 ? (
              <span className="text-emerald-700 font-bold flex items-center bg-emerald-50 px-2 py-0.5 rounded-md">
                <TrendingUp className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                +₹{monthlyTakeHomeDiff.toLocaleString()}/mo
              </span>
            ) : monthlyTakeHomeDiff < 0 ? (
              <span className="text-rose-700 font-bold flex items-center bg-rose-50 px-2 py-0.5 rounded-md">
                <TrendingDown className="w-3.5 h-3.5 mr-1 text-rose-600" />
                -₹{Math.abs(monthlyTakeHomeDiff).toLocaleString()}/mo
              </span>
            ) : (
              <span className="text-slate-500 font-medium">Unchanged</span>
            )}
          </div>
        </div>

        {/* Card 2: Projected TDS Withholding */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Monthly TDS Deducted
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              Sec 192
            </span>
          </div>

          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-3xl font-black text-slate-900 font-mono">
              ₹{activeResult.monthlyTds.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">/ month</span>
          </div>

          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>Total Annual Tax (incl. 4% cess):</span>
            <span className="font-bold font-mono text-slate-800">
              ₹{activeResult.totalAnnualTax.toLocaleString()}
            </span>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Effective Tax Rate:</span>
            <span className="font-bold text-indigo-700 font-mono">
              {activeResult.effectiveTaxRate.toFixed(1)}% of Gross
            </span>
          </div>
        </div>

        {/* Card 3: Regime Recommendation & Tax Savings */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Smart Tax Recommendation
            </span>
            <span className="flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              <Sparkles className="w-3 h-3 mr-1" /> Best Value
            </span>
          </div>

          <div className="mt-3">
            <div className="flex items-center space-x-2">
              <span
                className={`text-lg font-black px-2.5 py-0.5 rounded-lg ${
                  recommendedRegime === 'OLD'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-emerald-100 text-emerald-900'
                }`}
              >
                {recommendedRegime === 'OLD' ? 'Old Tax Regime' : 'New Tax Regime (115BAC)'}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5">
              {recommendedSavings === 0 ? (
                'Both regimes yield identical tax liability for this income & declaration bracket.'
              ) : (
                <>
                  Saves{' '}
                  <strong className="text-emerald-700 font-mono">
                    ₹{recommendedSavings.toLocaleString()}
                  </strong>{' '}
                  annually compared to {recommendedRegime === 'OLD' ? 'New Regime' : 'Old Regime'}!
                </>
              )}
            </p>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Annual Tax Savings:</span>
            <span className="font-bold text-emerald-700 font-mono">
              ₹{annualTaxSavings > 0 ? annualTaxSavings.toLocaleString() : 0}
            </span>
          </div>
        </div>
      </div>

      {/* Main Interactive Grid: Declaration Adjusters (Left) & Live Tax Breakdown (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Declarations & Presets (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            {/* Heading & Presets */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center">
                  <Sliders className="w-4 h-4 mr-2 text-indigo-600" />
                  Adjust Investment Declarations & Exemptions
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Move sliders or type exact values to simulate take-home salary variations.
                </p>
              </div>

              {/* Reset to baseline button */}
              <button
                type="button"
                onClick={() => handleApplyPreset('reset')}
                className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg transition"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1" />
                Reset
              </button>
            </div>

            {/* Quick Strategy Presets */}
            <div className="py-3 border-b border-slate-100">
              <span className="text-[11px] font-semibold text-slate-400 block mb-2">
                Quick Investment Presets:
              </span>
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleApplyPreset('minimal')}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-medium transition"
                >
                  Zero Investments
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('standard80c')}
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-medium transition"
                >
                  Max 80C (₹1.5L)
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('optimizer')}
                  className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-semibold transition"
                >
                  Optimizer (80C + 80D + NPS = ₹2.5L)
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('homeowner')}
                  className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 font-semibold transition"
                >
                  Homeowner (₹4.5L Shield)
                </button>
              </div>
            </div>

            {/* Declaration Input Groups */}
            <div className="space-y-5 pt-4">
              {/* Section 80C */}
              <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-200/80">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                      80C
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-800">
                        Section 80C Investments
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        EPF, PPF, ELSS, LIC, Tuition Fees, Sukanya Samriddhi
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center space-x-1">
                      <span className="text-xs font-bold text-slate-500">₹</span>
                      <input
                        type="number"
                        min="0"
                        max="250000"
                        step="5000"
                        value={declarations.section80C}
                        onChange={(e) =>
                          setDeclarations({
                            ...declarations,
                            section80C: Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-24 text-right font-mono font-bold text-xs bg-white border border-slate-300 rounded px-1.5 py-1 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400">Max limit: ₹1,50,000</span>
                  </div>
                </div>

                <input
                  type="range"
                  min="0"
                  max="150000"
                  step="5000"
                  value={Math.min(150000, declarations.section80C)}
                  onChange={(e) =>
                    setDeclarations({ ...declarations, section80C: Number(e.target.value) })
                  }
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />

                <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-mono">
                  <span>₹0</span>
                  <span>₹75,000</span>
                  <span>₹1,50,000 (Max)</span>
                </div>

                {declarations.section80C > 150000 && (
                  <div className="mt-1.5 text-[10px] text-amber-700 bg-amber-50 p-1.5 rounded flex items-center">
                    <Info className="w-3 h-3 mr-1 shrink-0" />
                    Declared amount exceeds ₹1,50,000. Statutory tax deduction is capped at ₹1,50,000.
                  </div>
                )}
              </div>

              {/* Section 80D Mediclaim */}
              <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-200/80">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-xs">
                      80D
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-800">
                        Section 80D (Health Insurance / Mediclaim)
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        Medical insurance for self, spouse, kids & parents
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-indigo-700">
                      ₹{eligibleDeductionsOldRegime.eligible80D.toLocaleString()} Eligible
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  {/* Self & Family */}
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-slate-600 font-medium">Self & Family</span>
                      <div className="flex items-center space-x-1">
                        <span className="text-slate-400">₹</span>
                        <input
                          type="number"
                          min="0"
                          max="50000"
                          step="1000"
                          value={declarations.section80D_self}
                          onChange={(e) =>
                            setDeclarations({
                              ...declarations,
                              section80D_self: Math.max(0, Number(e.target.value)),
                            })
                          }
                          className="w-18 text-right font-mono font-semibold text-xs border border-slate-200 rounded px-1 py-0.5"
                        />
                      </div>
                    </div>
                    <label className="flex items-center space-x-1.5 text-[11px] text-slate-500 mt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={declarations.isSelfSeniorCitizen}
                        onChange={(e) =>
                          setDeclarations({
                            ...declarations,
                            isSelfSeniorCitizen: e.target.checked,
                          })
                        }
                        className="rounded text-indigo-600 focus:ring-0"
                      />
                      <span>Self/Spouse is Senior Citizen (Cap ₹50k)</span>
                    </label>
                  </div>

                  {/* Parents */}
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-slate-600 font-medium">Parents</span>
                      <div className="flex items-center space-x-1">
                        <span className="text-slate-400">₹</span>
                        <input
                          type="number"
                          min="0"
                          max="50000"
                          step="1000"
                          value={declarations.section80D_parents}
                          onChange={(e) =>
                            setDeclarations({
                              ...declarations,
                              section80D_parents: Math.max(0, Number(e.target.value)),
                            })
                          }
                          className="w-18 text-right font-mono font-semibold text-xs border border-slate-200 rounded px-1 py-0.5"
                        />
                      </div>
                    </div>
                    <label className="flex items-center space-x-1.5 text-[11px] text-slate-500 mt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={declarations.isParentsSeniorCitizen}
                        onChange={(e) =>
                          setDeclarations({
                            ...declarations,
                            isParentsSeniorCitizen: e.target.checked,
                          })
                        }
                        className="rounded text-indigo-600 focus:ring-0"
                      />
                      <span>Parents are Senior Citizens (Cap ₹50k)</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Section 80CCD(1B) NPS & Section 24(b) Home Loan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 80CCD(1B) */}
                <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-200/80">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-800">
                      80CCD(1B) Voluntary NPS
                    </span>
                    <span className="text-[10px] text-slate-400">Cap: ₹50,000</span>
                  </div>
                  <div className="flex items-center space-x-1 mb-2">
                    <span className="text-xs font-bold text-slate-500">₹</span>
                    <input
                      type="number"
                      min="0"
                      max="50000"
                      step="5000"
                      value={declarations.section80CCD1B_nps}
                      onChange={(e) =>
                        setDeclarations({
                          ...declarations,
                          section80CCD1B_nps: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full font-mono font-bold text-xs bg-white border border-slate-300 rounded px-2 py-1"
                    />
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="50000"
                    step="5000"
                    value={declarations.section80CCD1B_nps}
                    onChange={(e) =>
                      setDeclarations({
                        ...declarations,
                        section80CCD1B_nps: Number(e.target.value),
                      })
                    }
                    className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-emerald-600"
                  />
                  <span className="text-[10px] text-slate-500 block mt-1">
                    Over & above 80C limit
                  </span>
                </div>

                {/* Section 24(b) Home Loan Interest */}
                <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-200/80">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-800">
                      Sec 24(b) Home Loan Interest
                    </span>
                    <span className="text-[10px] text-slate-400">Cap: ₹2,00,000</span>
                  </div>
                  <div className="flex items-center space-x-1 mb-2">
                    <span className="text-xs font-bold text-slate-500">₹</span>
                    <input
                      type="number"
                      min="0"
                      max="200000"
                      step="10000"
                      value={declarations.section24b_homeLoan}
                      onChange={(e) =>
                        setDeclarations({
                          ...declarations,
                          section24b_homeLoan: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full font-mono font-bold text-xs bg-white border border-slate-300 rounded px-2 py-1"
                    />
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="200000"
                    step="10000"
                    value={declarations.section24b_homeLoan}
                    onChange={(e) =>
                      setDeclarations({
                        ...declarations,
                        section24b_homeLoan: Number(e.target.value),
                      })
                    }
                    className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-amber-600"
                  />
                  <span className="text-[10px] text-slate-500 block mt-1">
                    Self-occupied property interest
                  </span>
                </div>
              </div>

              {/* HRA Exemption & Other Exemptions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-200/80">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-800">
                      HRA Exemption (Sec 10(13A))
                    </span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className="text-xs font-bold text-slate-500">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="5000"
                      value={declarations.hraExemption}
                      onChange={(e) =>
                        setDeclarations({
                          ...declarations,
                          hraExemption: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full font-mono font-bold text-xs bg-white border border-slate-300 rounded px-2 py-1"
                      placeholder="e.g. 120000"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 block mt-1">
                    Annual rent paid less 10% basic
                  </span>
                </div>

                <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-200/80">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-800">
                      Other Exemptions (80E / 80G)
                    </span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className="text-xs font-bold text-slate-500">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="5000"
                      value={declarations.section80E_eduLoan + declarations.otherExemptions}
                      onChange={(e) =>
                        setDeclarations({
                          ...declarations,
                          section80E_eduLoan: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full font-mono font-bold text-xs bg-white border border-slate-300 rounded px-2 py-1"
                      placeholder="e.g. 20000"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 block mt-1">
                    Education loan interest & donations
                  </span>
                </div>
              </div>
            </div>

            {/* Total Deductions Summary Bar */}
            <div className="mt-5 p-4 rounded-xl bg-indigo-50/70 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-indigo-950 block">
                  Total Eligible Deductions (Old Regime)
                </span>
                <span className="text-slate-600 text-[11px]">
                  Standard Deduction (₹50,000) + Chapter VI-A (₹
                  {eligibleDeductionsOldRegime.totalChapterVIA.toLocaleString()})
                </span>
              </div>
              <div className="text-right">
                <span className="text-base font-extrabold text-indigo-800 font-mono">
                  ₹{eligibleDeductionsOldRegime.grandTotalDeductions.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-500 block">Total tax relief claimed</span>
              </div>
            </div>

            {/* Action Buttons: Apply to Employee Profile */}
            {!isCustomMode && currentRecord && (
              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                <div className="text-xs text-slate-500">
                  Save declarations to update {currentRecord.employeeName}'s payroll register.
                </div>
                <button
                  type="button"
                  onClick={handleSaveToProfile}
                  className="inline-flex items-center px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition active:scale-95"
                >
                  <Save className="w-4 h-4 mr-1.5" />
                  Save to Employee Profile
                </button>
              </div>
            )}

            {/* Success Toast Banner */}
            {showSaveToast && (
              <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center text-xs text-emerald-800 font-medium">
                <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-600 shrink-0" />
                Employee tax profile updated successfully! Changes will reflect in Form 24Q and payroll.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Comparative Side-by-Side Tax Breakdown & Take-Home Visualizer (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Regime Switcher Pill */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800">Compare Tax Regimes</span>
              <div className="bg-slate-100 p-1 rounded-xl flex items-center text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedRegime('OLD')}
                  className={`px-3 py-1 rounded-lg font-bold transition ${
                    selectedRegime === 'OLD'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Old Regime
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRegime('NEW')}
                  className={`px-3 py-1 rounded-lg font-bold transition ${
                    selectedRegime === 'NEW'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  New Regime (115BAC)
                </button>
              </div>
            </div>

            {/* Monthly Take-Home Comparison Visualizer */}
            <div className="mt-4 space-y-4">
              {/* Old Regime Row */}
              <div
                className={`p-3.5 rounded-xl border transition ${
                  selectedRegime === 'OLD'
                    ? 'border-indigo-400 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-slate-800">Old Tax Regime</span>
                    {recommendedRegime === 'OLD' && (
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.2 rounded">
                        RECOMMENDED
                      </span>
                    )}
                  </div>
                  <span className="font-bold font-mono text-slate-900 text-sm">
                    ₹{oldRegimeResult.monthlyNetTakeHome.toLocaleString()} / mo
                  </span>
                </div>

                <div className="mt-2 text-[11px] text-slate-500 flex justify-between">
                  <span>Annual Tax: ₹{oldRegimeResult.totalAnnualTax.toLocaleString()}</span>
                  <span>Monthly TDS: ₹{oldRegimeResult.monthlyTds.toLocaleString()}</span>
                </div>

                {/* Progress bar showing Take-Home portion of Gross */}
                <div className="w-full bg-slate-200 h-2 rounded-full mt-2 overflow-hidden flex">
                  <div
                    className="bg-emerald-500 h-full"
                    style={{
                      width: `${Math.min(
                        100,
                        (oldRegimeResult.monthlyNetTakeHome / monthlyGross) * 100
                      )}%`,
                    }}
                    title="Take-Home Pay"
                  />
                  <div
                    className="bg-rose-500 h-full"
                    style={{
                      width: `${Math.min(100, (oldRegimeResult.monthlyTds / monthlyGross) * 100)}%`,
                    }}
                    title="TDS Tax"
                  />
                  <div
                    className="bg-slate-400 h-full"
                    style={{
                      width: `${Math.min(
                        100,
                        ((monthlyPf + monthlyPt + monthlyOtherDeductions) / monthlyGross) * 100
                      )}%`,
                    }}
                    title="PF & Other Deductions"
                  />
                </div>
              </div>

              {/* New Regime Row */}
              <div
                className={`p-3.5 rounded-xl border transition ${
                  selectedRegime === 'NEW'
                    ? 'border-indigo-400 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-slate-800">New Tax Regime (115BAC)</span>
                    {recommendedRegime === 'NEW' && (
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.2 rounded">
                        RECOMMENDED
                      </span>
                    )}
                  </div>
                  <span className="font-bold font-mono text-slate-900 text-sm">
                    ₹{newRegimeResult.monthlyNetTakeHome.toLocaleString()} / mo
                  </span>
                </div>

                <div className="mt-2 text-[11px] text-slate-500 flex justify-between">
                  <span>Annual Tax: ₹{newRegimeResult.totalAnnualTax.toLocaleString()}</span>
                  <span>Monthly TDS: ₹{newRegimeResult.monthlyTds.toLocaleString()}</span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-200 h-2 rounded-full mt-2 overflow-hidden flex">
                  <div
                    className="bg-emerald-500 h-full"
                    style={{
                      width: `${Math.min(
                        100,
                        (newRegimeResult.monthlyNetTakeHome / monthlyGross) * 100
                      )}%`,
                    }}
                    title="Take-Home Pay"
                  />
                  <div
                    className="bg-rose-500 h-full"
                    style={{
                      width: `${Math.min(100, (newRegimeResult.monthlyTds / monthlyGross) * 100)}%`,
                    }}
                    title="TDS Tax"
                  />
                  <div
                    className="bg-slate-400 h-full"
                    style={{
                      width: `${Math.min(
                        100,
                        ((monthlyPf + monthlyPt + monthlyOtherDeductions) / monthlyGross) * 100
                      )}%`,
                    }}
                    title="PF & Other Deductions"
                  />
                </div>
              </div>

              {/* Bar Legend */}
              <div className="flex items-center justify-center space-x-4 text-[10px] text-slate-500 pt-1">
                <span className="flex items-center">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mr-1.5" />
                  Take-Home Pay
                </span>
                <span className="flex items-center">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 mr-1.5" />
                  TDS Withholding
                </span>
                <span className="flex items-center">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400 mr-1.5" />
                  PF & PT
                </span>
              </div>
            </div>
          </div>

          {/* Detailed Tax Computation Step-by-Step Table */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800">
                Detailed Tax Calculation Sheet ({selectedRegime === 'OLD' ? 'Old' : 'New'} Regime)
              </span>
              <button
                type="button"
                onClick={() => setShowDetailedSlabs(!showDetailedSlabs)}
                className="text-slate-400 hover:text-slate-600"
              >
                {showDetailedSlabs ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {showDetailedSlabs && (
              <div className="mt-3 space-y-2.5 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Annual Gross Salary:</span>
                  <span className="font-mono font-bold text-slate-900">
                    ₹{activeResult.annualGross.toLocaleString()}
                  </span>
                </div>

                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Less: Standard Deduction:</span>
                  <span className="font-mono text-emerald-700 font-semibold">
                    -₹{activeResult.standardDeduction.toLocaleString()}
                  </span>
                </div>

                {selectedRegime === 'OLD' && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">Less: Chapter VI-A Deductions:</span>
                    <span className="font-mono text-emerald-700 font-semibold">
                      -₹{activeResult.chapterVIADeductions.toLocaleString()}
                    </span>
                  </div>
                )}

                <div className="flex justify-between py-1.5 border-b border-slate-100 bg-slate-50 px-2 rounded-lg font-bold text-slate-900">
                  <span>Net Taxable Income:</span>
                  <span className="font-mono">₹{activeResult.taxableIncome.toLocaleString()}</span>
                </div>

                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Base Income Tax on Slabs:</span>
                  <span className="font-mono font-semibold text-slate-800">
                    ₹{activeResult.baseTax.toLocaleString()}
                  </span>
                </div>

                {activeResult.rebate87A > 0 && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100 text-emerald-700">
                    <span>Less: Section 87A Rebate:</span>
                    <span className="font-mono font-semibold">
                      -₹{activeResult.rebate87A.toLocaleString()}
                    </span>
                  </div>
                )}

                {activeResult.marginalRelief > 0 && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100 text-emerald-700">
                    <span>Less: 87A Marginal Relief:</span>
                    <span className="font-mono font-semibold">
                      -₹{activeResult.marginalRelief.toLocaleString()}
                    </span>
                  </div>
                )}

                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Health & Education Cess (4%):</span>
                  <span className="font-mono text-slate-800">
                    ₹{activeResult.cess.toLocaleString()}
                  </span>
                </div>

                <div className="flex justify-between py-2.5 bg-indigo-50/80 px-2.5 rounded-xl font-bold text-indigo-950">
                  <span>Total Annual TDS Liability:</span>
                  <span className="font-mono text-sm">
                    ₹{activeResult.totalAnnualTax.toLocaleString()}
                  </span>
                </div>

                {/* Monthly Dissection */}
                <div className="pt-2 text-[11px] text-slate-500 space-y-1">
                  <div className="flex justify-between">
                    <span>Gross Monthly Payout:</span>
                    <span className="font-mono text-slate-700">₹{monthlyGross.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Monthly TDS Withholding:</span>
                    <span className="font-mono text-rose-600 font-semibold">
                      -₹{activeResult.monthlyTds.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Monthly EPF Share:</span>
                    <span className="font-mono text-slate-700">-₹{monthlyPf.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Monthly PT & Others:</span>
                    <span className="font-mono text-slate-700">
                      -₹{(monthlyPt + monthlyOtherDeductions).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200 font-bold text-emerald-800 text-xs">
                    <span>Net Monthly Take-Home Pay:</span>
                    <span className="font-mono text-sm">
                      ₹{activeResult.monthlyNetTakeHome.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
