import React, { useState } from 'react';
import {
  X,
  UserCheck,
  Building2,
  DollarSign,
  FileCheck,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { StatutoryTDSRow } from '../../types/payroll';
import { setEmployeeTaxProfile, getEmployeeTaxProfile } from '../../utils/tdsEngine';

interface TDSEmployeeProfileModalProps {
  row: StatutoryTDSRow | null;
  onClose: () => void;
  onProfileUpdated: () => void;
}

export const TDSEmployeeProfileModal: React.FC<TDSEmployeeProfileModalProps> = ({
  row,
  onClose,
  onProfileUpdated,
}) => {
  if (!row) return null;

  const existingProfile = getEmployeeTaxProfile(row.employeeCode) || {};

  const [selectedRegime, setSelectedRegime] = useState<'NEW' | 'OLD'>(
    existingProfile.selectedRegime || row.selectedRegime || 'NEW'
  );
  const [variableGross, setVariableGross] = useState<number>(
    existingProfile.variableGrossOverride !== undefined
      ? existingProfile.variableGrossOverride
      : row.variableGross || 0
  );
  const [declared80C, setDeclared80C] = useState<number>(existingProfile.declared80C || 0);
  const [declared80D, setDeclared80D] = useState<number>(existingProfile.declared80D || 0);
  const [declaredHra, setDeclaredHra] = useState<number>(existingProfile.declaredHraExemption || 0);
  const [declaredLta, setDeclaredLta] = useState<number>(existingProfile.declaredLtaExemption || 0);
  const [declaredNps, setDeclaredNps] = useState<number>(existingProfile.declaredNps80CCD1B || 0);
  const [priorIncome, setPriorIncome] = useState<number>(existingProfile.previousEmployerIncome || 0);
  const [priorTds, setPriorTds] = useState<number>(existingProfile.previousEmployerTds || 0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      setEmployeeTaxProfile(row.employeeCode, {
        selectedRegime,
        variableGrossOverride: Number(variableGross) || 0,
        declared80C: Number(declared80C) || 0,
        declared80D: Number(declared80D) || 0,
        declaredHraExemption: Number(declaredHra) || 0,
        declaredLtaExemption: Number(declaredLta) || 0,
        declaredNps80CCD1B: Number(declaredNps) || 0,
        previousEmployerIncome: Number(priorIncome) || 0,
        previousEmployerTds: Number(priorTds) || 0,
      });

      // Call backend API if running
      try {
        await fetch('/api/tds/recalculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            employeeCode: row.employeeCode,
            reason: 'EMPLOYEE_PROFILE_DECLARATION_UPDATE',
            updates: {
              selectedRegime,
              variableGross: Number(variableGross) || 0,
              taxProfile: {
                declared80C: Number(declared80C) || 0,
                declared80D: Number(declared80D) || 0,
                declaredHraExemption: Number(declaredHra) || 0,
                declaredLtaExemption: Number(declaredLta) || 0,
                declaredNps80CCD1B: Number(declaredNps) || 0,
                previousEmployerIncome: Number(priorIncome) || 0,
                previousEmployerTds: Number(priorTds) || 0,
              },
            },
            currentInput: {
              employeeCode: row.employeeCode,
              employeeName: row.employeeName,
              pan: row.pan,
              department: row.department,
              fixedGross: row.fixedGross,
              variableGross: row.variableGross,
              ytdFixedGross: row.step1Breakdown?.annualFixedGross
                ? row.step1Breakdown.annualFixedGross - row.fixedGross * (row.step1Breakdown.remainingMonths || 1)
                : 0,
              ytdTdsDeducted: row.ytdTdsDeducted,
              payrollMonth: 'September 2026',
              payrollMonthIndex: 6,
              financialYear: '2026-27',
              selectedRegime,
            },
          }),
        });
      } catch (e) {
        // Fallback gracefully to client state
      }

      onProfileUpdated();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-slate-900 text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-400/30 flex items-center justify-center text-indigo-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Employee Tax Profile & Declarations</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {row.employeeName} ({row.employeeCode}) • PAN: {row.pan}
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto text-xs">
          {/* 1. Tax Regime Selection */}
          <div className="space-y-2">
            <label className="font-bold text-slate-800 text-xs flex items-center">
              <span>Section 115BAC Tax Regime Choice</span>
              <span className="ml-2 text-[10px] font-normal text-slate-500">
                (Stored on Employee Record)
              </span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedRegime('NEW')}
                className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between ${
                  selectedRegime === 'NEW'
                    ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 ring-2 ring-indigo-600/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs">New Tax Regime (Default)</span>
                  {selectedRegime === 'NEW' && (
                    <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Budget 2025 revised slabs, ₹75,000 standard deduction, rebate up to ₹12L.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedRegime('OLD')}
                className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between ${
                  selectedRegime === 'OLD'
                    ? 'border-amber-600 bg-amber-50/70 text-amber-950 ring-2 ring-amber-600/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs">Old Tax Regime</span>
                  {selectedRegime === 'OLD' && (
                    <span className="w-2 h-2 rounded-full bg-amber-600"></span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  ₹50,000 standard deduction, HRA exemption, 80C, 80D, rebate up to ₹5L.
                </p>
              </button>
            </div>
          </div>

          {/* 2. Variable Pay Disbursed This Month */}
          <div className="bg-amber-50/60 rounded-xl border border-amber-200 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-bold text-amber-950 flex items-center">
                <DollarSign className="w-4 h-4 mr-1 text-amber-700" />
                Variable Pay Disbursed This Cycle (One-Time Bonus / Incentive)
              </label>
              <span className="text-[10px] text-amber-800 font-semibold bg-amber-100 px-2 py-0.5 rounded">
                Section 192 Step 2
              </span>
            </div>
            <p className="text-[11px] text-amber-800">
              Taxed incrementally in this month at the marginal slab rate without affecting subsequent monthly instalments.
            </p>
            <div className="relative mt-2">
              <span className="absolute left-3 top-2.5 font-bold text-slate-500">₹</span>
              <input
                type="number"
                min="0"
                step="1000"
                value={variableGross}
                onChange={(e) => setVariableGross(Number(e.target.value))}
                placeholder="e.g. 300000"
                className="w-full pl-8 pr-4 py-2 bg-white border border-amber-300 rounded-lg text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* 3. Old Regime Chapter VI-A Declarations */}
          {selectedRegime === 'OLD' && (
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <h4 className="font-bold text-slate-900 flex items-center">
                <FileCheck className="w-4 h-4 mr-1.5 text-indigo-600" />
                Chapter VI-A Investments & Exemptions (Old Regime)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Section 80C (Max ₹1,50,000):
                  </label>
                  <input
                    type="number"
                    value={declared80C}
                    onChange={(e) => setDeclared80C(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-lg font-mono text-xs"
                    placeholder="EPF, PPF, ELSS, Life Insurance"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Section 80D (Health Insurance):
                  </label>
                  <input
                    type="number"
                    value={declared80D}
                    onChange={(e) => setDeclared80D(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-lg font-mono text-xs"
                    placeholder="Self & Family (max ₹25k/₹50k)"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Section 10(13A) HRA Exemption:
                  </label>
                  <input
                    type="number"
                    value={declaredHra}
                    onChange={(e) => setDeclaredHra(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-lg font-mono text-xs"
                    placeholder="Rent receipts & declared HRA exemption"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Section 80CCD(1B) NPS (Max ₹50,000):
                  </label>
                  <input
                    type="number"
                    value={declaredNps}
                    onChange={(e) => setDeclaredNps(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-lg font-mono text-xs"
                    placeholder="National Pension Scheme"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 4. Mid-Year Joiner (Form 12B) Prior Employment */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900 flex items-center">
                <Building2 className="w-4 h-4 mr-1.5 text-indigo-600" />
                Mid-Year Joiner (Form 12B Prior Employment)
              </h4>
              <span className="text-[10px] text-slate-500">Optional</span>
            </div>
            <p className="text-[11px] text-slate-500">
              For employees who joined mid-year, enter income and tax already deducted by their previous employer in this FY.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  Previous Employer Gross (Form 12B):
                </label>
                <input
                  type="number"
                  value={priorIncome}
                  onChange={(e) => setPriorIncome(Number(e.target.value))}
                  className="w-full p-2 border border-slate-200 rounded-lg font-mono text-xs"
                  placeholder="₹ 0"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  Previous Employer TDS Deducted:
                </label>
                <input
                  type="number"
                  value={priorTds}
                  onChange={(e) => setPriorTds(Number(e.target.value))}
                  className="w-full p-2 border border-slate-200 rounded-lg font-mono text-xs"
                  placeholder="₹ 0"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 p-4 px-6 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-semibold text-xs hover:bg-slate-100 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSubmitting}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition flex items-center shadow-xs disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Recalculating...
              </>
            ) : (
              'Save & Recalculate TDS'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
