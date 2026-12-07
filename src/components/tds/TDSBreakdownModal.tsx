import React from 'react';
import {
  X,
  Calculator,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Layers,
  ArrowRight,
  Info,
} from 'lucide-react';
import { StatutoryTDSRow } from '../../types/payroll';

interface TDSBreakdownModalProps {
  row: StatutoryTDSRow | null;
  onClose: () => void;
  onEditProfile?: (row: StatutoryTDSRow) => void;
}

export const TDSBreakdownModal: React.FC<TDSBreakdownModalProps> = ({
  row,
  onClose,
  onEditProfile,
}) => {
  if (!row) return null;

  const s1 = row.step1Breakdown || {};
  const s2 = row.step2Breakdown || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-bold text-white">Section 192 Automated TDS Breakdown</h3>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 border border-indigo-400/20">
                  Formula v2.6-Sec192
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {row.employeeName} ({row.employeeCode}) • PAN: {row.pan} • {row.department}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-white/10 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Selected Regime:</span>
              <span
                className={`font-bold inline-block mt-0.5 px-2 py-0.5 rounded text-[11px] ${
                  row.selectedRegime === 'OLD'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}
              >
                {row.selectedRegime === 'OLD' ? 'Old Tax Regime' : 'New Regime (Sec 115BAC)'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Monthly Fixed Gross:</span>
              <span className="font-mono font-bold text-white text-sm">
                ₹{(row.fixedGross || 0).toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Variable Pay Disbursed:</span>
              <span className="font-mono font-bold text-amber-300 text-sm">
                ₹{(row.variableGross || 0).toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Remaining FY Cycles:</span>
              <span className="font-mono font-bold text-indigo-200 text-sm">
                {row.remainingMonths || s1.remainingMonths || 7} months
              </span>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* 4-Step Visual Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* STEP 1 CARD: Fixed Gross TDS */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 rounded-md bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                    1
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Step 1: Fixed-Gross TDS (12-Month Aggregate)
                  </h4>
                </div>
                <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                  ₹{(row.fixedTds || 0).toLocaleString()}/month
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Actual Fixed Gross Paid YTD:</span>
                  <span className="font-mono font-semibold text-slate-900">
                    ₹{(s1.annualFixedGross ? s1.annualFixedGross - (row.fixedGross * (s1.remainingMonths || 1)) : 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Projected Remaining ({s1.remainingMonths || 1} mos @ ₹{(row.fixedGross || 0).toLocaleString()}):</span>
                  <span className="font-mono font-semibold text-slate-900">
                    ₹{((row.fixedGross || 0) * (s1.remainingMonths || 1)).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-slate-800 pt-1 border-t border-slate-200">
                  <span>Annual Projected Fixed Gross:</span>
                  <span className="font-mono">₹{(s1.annualFixedGross || row.annualizedGrossEst).toLocaleString()}</span>
                </div>

                <div className="flex justify-between text-slate-600 pt-1">
                  <span>Standard Deduction:</span>
                  <span className="font-mono text-emerald-700">
                    -₹{(s1.standardDeduction || 75000).toLocaleString()}
                  </span>
                </div>

                {row.selectedRegime === 'OLD' && (
                  <div className="flex justify-between text-slate-600">
                    <span>Chapter VI-A Deductions & Exemptions:</span>
                    <span className="font-mono text-emerald-700">
                      -₹{(s1.exemptionsAndDeductions || 0).toLocaleString()}
                    </span>
                  </div>
                )}

                <div className="flex justify-between font-bold text-indigo-900 bg-indigo-50/60 p-2 rounded-lg border border-indigo-100">
                  <span>Taxable Fixed Income:</span>
                  <span className="font-mono">₹{(s1.taxableFixedIncome || 0).toLocaleString()}</span>
                </div>

                <div className="flex justify-between text-slate-600 pt-1">
                  <span>Base Tax on Fixed:</span>
                  <span className="font-mono">₹{(s1.baseTaxOnFixed || 0).toLocaleString()}</span>
                </div>
                {s1.rebate87AOnFixed > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Section 87A Rebate:</span>
                    <span className="font-mono">-₹{(s1.rebate87AOnFixed || 0).toLocaleString()}</span>
                  </div>
                )}
                {s1.marginalReliefOnFixed > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Section 87A Marginal Relief:</span>
                    <span className="font-mono">-₹{(s1.marginalReliefOnFixed || 0).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Health & Education Cess (4%):</span>
                  <span className="font-mono">₹{(s1.cessOnFixed || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                  <span>Total Annual Tax on Fixed:</span>
                  <span className="font-mono">₹{(s1.totalAnnualTaxOnFixed || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Less: TDS Already Deducted YTD:</span>
                  <span className="font-mono text-rose-600">
                    -₹{(s1.ytdTdsDeducted || row.ytdTdsDeducted || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-slate-800">
                  <span>Net Remaining Fixed Tax:</span>
                  <span className="font-mono">₹{(s1.remainingTaxToDeduct || 0).toLocaleString()}</span>
                </div>
              </div>

              <div className="p-3 bg-white rounded-lg border border-slate-200 text-[11px] text-slate-600 font-mono">
                Formula: (₹{(s1.totalAnnualTaxOnFixed || 0).toLocaleString()} - ₹{(s1.ytdTdsDeducted || 0).toLocaleString()}) / {s1.remainingMonths || 1} mos = <strong className="text-indigo-700">₹{(row.fixedTds || 0).toLocaleString()}/mo</strong>
              </div>
            </div>

            {/* STEP 2 CARD: Variable Pay TDS */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 rounded-md bg-amber-600 text-white flex items-center justify-center text-xs font-bold">
                    2
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Step 2: Variable-Pay TDS (Incremental Method)
                  </h4>
                </div>
                <span className="text-xs font-mono font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  ₹{(row.variableTds || 0).toLocaleString()} one-time
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Variable Pay Disbursed This Cycle:</span>
                  <span className="font-mono font-bold text-amber-700">
                    ₹{(row.variableGross || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Prior Variable Disbursed YTD:</span>
                  <span className="font-mono text-slate-700">
                    ₹{(s2.priorVariablePayoutsYTD || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 pt-1 border-t border-slate-200">
                  <span>Taxable Income without Current Var:</span>
                  <span className="font-mono">₹{(s2.taxableIncomeWithoutCurrentVar || s1.taxableFixedIncome || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tax without Current Variable:</span>
                  <span className="font-mono">₹{(s2.taxWithoutCurrentVar || s1.totalAnnualTaxOnFixed || 0).toLocaleString()}</span>
                </div>

                <div className="flex justify-between font-bold text-amber-900 bg-amber-50/60 p-2 rounded-lg border border-amber-100 mt-2">
                  <span>Total Taxable Income (Fixed + Variable):</span>
                  <span className="font-mono">₹{(s2.taxableIncomeWithVar || 0).toLocaleString()}</span>
                </div>

                <div className="flex justify-between text-slate-600 pt-1">
                  <span>Base Tax on Combined Income:</span>
                  <span className="font-mono">₹{(s2.baseTaxWithVar || 0).toLocaleString()}</span>
                </div>
                {s2.rebate87AWithVar > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Rebate 87A on Combined Income:</span>
                    <span className="font-mono">-₹{(s2.rebate87AWithVar || 0).toLocaleString()}</span>
                  </div>
                )}
                {s2.marginalReliefWithVar > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Marginal Relief on Combined:</span>
                    <span className="font-mono">-₹{(s2.marginalReliefWithVar || 0).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Health & Education Cess (4%):</span>
                  <span className="font-mono">₹{(s2.cessWithVar || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                  <span>Total Annual Tax with Variable:</span>
                  <span className="font-mono">₹{(s2.totalTaxWithVar || 0).toLocaleString()}</span>
                </div>
              </div>

              <div className="p-3 bg-white rounded-lg border border-slate-200 text-[11px] text-slate-600 font-mono">
                Incremental Tax: ₹{(s2.totalTaxWithVar || 0).toLocaleString()} - ₹{(s2.taxWithoutCurrentVar || 0).toLocaleString()} = <strong className="text-amber-800">₹{(row.variableTds || 0).toLocaleString()}</strong>
                <div className="text-[10px] text-slate-500 mt-1 font-sans">
                  Taxed at marginal slab rate in the disbursement month without altering subsequent monthly installments.
                </div>
              </div>
            </div>
          </div>

          {/* STEP 3 & 4 CONSOLIDATION */}
          <div className="bg-gradient-to-r from-indigo-50 via-slate-50 to-emerald-50 rounded-xl border border-indigo-100 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2 text-indigo-900 font-bold text-sm">
                  <ShieldCheck className="w-5 h-5 text-indigo-600" />
                  <span>Step 4: Final Section 288B Rounded Monthly Deduction</span>
                </div>
                <p className="text-xs text-slate-600">
                  Monthly TDS = Fixed TDS (₹{(row.fixedTds || 0).toLocaleString()}) + Variable TDS (₹{(row.variableTds || 0).toLocaleString()}) rounded to nearest ₹1.
                </p>
              </div>
              <div className="text-right sm:border-l sm:border-slate-200 sm:pl-6">
                <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                  Total Deduction This Cycle
                </div>
                <div className="text-2xl font-black text-indigo-700 font-mono mt-0.5">
                  ₹{(row.totalTaxDeduction || 0).toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Section 288B compliant
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Audit Trail Notes */}
          {row.auditTrailNotes && row.auditTrailNotes.length > 0 && (
            <div className="bg-slate-900 text-slate-200 rounded-xl p-4 font-mono text-[11px] space-y-1">
              <div className="text-xs text-indigo-400 font-bold mb-2 flex items-center">
                <Info className="w-3.5 h-3.5 mr-1.5" />
                Computation Engine Execution Log
              </div>
              {row.auditTrailNotes.map((note, idx) => (
                <div key={idx} className="text-slate-300">
                  <span className="text-slate-500 select-none mr-2">[{idx + 1}]</span>
                  {note}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50 border-t border-slate-200 p-4 px-6 flex items-center justify-between">
          <button
            onClick={() => onEditProfile && onEditProfile(row)}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center"
          >
            Adjust Variable Pay / Tax Declarations
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition"
          >
            Close Breakdown
          </button>
        </div>
      </div>
    </div>
  );
};
