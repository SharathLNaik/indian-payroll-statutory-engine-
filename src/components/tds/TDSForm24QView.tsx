import React, { useState } from 'react';
import {
  FileText,
  Download,
  Award,
  Building2,
  CheckCircle2,
  Printer,
  ChevronDown,
} from 'lucide-react';
import { StatutoryTDSRow } from '../../types/payroll';
import { downloadCSV, downloadExcel } from '../../utils/exportUtils';

interface TDSForm24QViewProps {
  records: StatutoryTDSRow[];
  currentMonth: string;
}

export const TDSForm24QView: React.FC<TDSForm24QViewProps> = ({ records, currentMonth }) => {
  const [selectedEmpCode, setSelectedEmpCode] = useState<string>(
    records[0]?.employeeCode || 'EMP1001'
  );
  const [activeTab, setActiveTab] = useState<'24q' | 'form16'>('24q');

  const selectedRecord = records.find((r) => r.employeeCode === selectedEmpCode) || records[0];

  const handleExportForm24QExcel = () => {
    const data = records.map((r) => {
      const totalTax = r.totalTaxDeduction || 0;
      const cess = Math.round((totalTax * 4) / 104);
      const baseTds = totalTax - cess;
      return {
        Section: '192',
        Employee_Code: r.employeeCode,
        Employee_Name: r.employeeName,
        PAN: r.pan,
        Regime: r.selectedRegime,
        Monthly_Gross: r.grossSalary,
        Fixed_Gross: r.fixedGross,
        Variable_Gross: r.variableGross,
        Fixed_TDS: r.fixedTds,
        Variable_TDS: r.variableTds,
        Base_TDS: baseTds,
        Health_Edu_Cess_4Pct: cess,
        Total_TDS_Deposited: totalTax,
        Deduction_Date: '2026-09-30',
      };
    });
    downloadExcel(`Form24Q_Annexure_II_${currentMonth}`, 'Form24Q_Annexure_II', data);
  };

  return (
    <div className="space-y-6">
      {/* Sub tabs */}
      <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('24q')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === '24q'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Form 24Q Annexure II (Quarterly Schedule)
          </button>
          <button
            onClick={() => setActiveTab('form16')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'form16'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Form 16 Part B Certificate Generator
          </button>
        </div>

        {activeTab === '24q' && (
          <button
            onClick={handleExportForm24QExcel}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center shadow-xs"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export Form 24Q (.xlsx)
          </button>
        )}
      </div>

      {/* VIEW 1: Form 24Q Annexure II Schedule */}
      {activeTab === '24q' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Form 24Q Annexure II — Salary Details & Section 192 TDS Withheld
              </h4>
              <p className="text-xs text-slate-500">
                Statutory quarterly return file for TRACES e-filing with explicit Fixed vs. Variable TDS split.
              </p>
            </div>
            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
              Q2 FY 2026-27
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Sec</th>
                  <th className="py-2.5 px-3">Deductee</th>
                  <th className="py-2.5 px-3">PAN</th>
                  <th className="py-2.5 px-3">Regime</th>
                  <th className="py-2.5 px-3 text-right">Fixed Gross</th>
                  <th className="py-2.5 px-3 text-right">Variable Gross</th>
                  <th className="py-2.5 px-3 text-right text-indigo-900">Fixed TDS</th>
                  <th className="py-2.5 px-3 text-right text-amber-900">Variable TDS</th>
                  <th className="py-2.5 px-3 text-right font-extrabold text-indigo-700">Total TDS Deposited</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                {records.map((r) => (
                  <tr key={r.employeeCode} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-sans font-bold text-slate-600">192</td>
                    <td className="py-2.5 px-3 font-sans">
                      <div className="font-bold text-slate-900">{r.employeeName}</div>
                      <div className="text-slate-500 font-mono text-[10px]">{r.employeeCode}</div>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-800">{r.pan}</td>
                    <td className="py-2.5 px-3 font-sans">
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          r.selectedRegime === 'OLD' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        {r.selectedRegime}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-800">
                      ₹{(r.fixedGross || r.grossSalary).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right text-amber-700 font-semibold">
                      {(r.variableGross || 0) > 0 ? `₹${(r.variableGross || 0).toLocaleString()}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right text-indigo-900 font-semibold">
                      ₹{(r.fixedTds || 0).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right text-amber-800 font-semibold">
                      {(r.variableTds || 0) > 0 ? `₹${(r.variableTds || 0).toLocaleString()}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-extrabold text-indigo-700">
                      ₹{(r.totalTaxDeduction || 0).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: Form 16 Part B Certificate Generator */}
      {activeTab === 'form16' && selectedRecord && (
        <div className="space-y-4">
          <div className="flex items-center space-x-3 bg-white p-4 rounded-xl border border-slate-200">
            <span className="text-xs font-bold text-slate-700">Select Employee:</span>
            <select
              value={selectedEmpCode}
              onChange={(e) => setSelectedEmpCode(e.target.value)}
              className="text-xs p-2 border border-slate-300 rounded-lg font-semibold text-slate-800 bg-white"
            >
              {records.map((r) => (
                <option key={r.employeeCode} value={r.employeeCode}>
                  {r.employeeName} ({r.employeeCode}) — PAN: {r.pan}
                </option>
              ))}
            </select>
          </div>

          {/* Form 16 Certificate Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 max-w-3xl mx-auto space-y-6 text-xs text-slate-800">
            <div className="text-center border-b border-slate-200 pb-5">
              <div className="text-[11px] font-bold tracking-widest text-slate-400 uppercase">
                Income Tax Department • Government of India
              </div>
              <h3 className="text-lg font-black text-slate-900 mt-1">
                FORM NO. 16 (PART B)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Certificate under Section 203 of the Income-tax Act, 1961 for tax deducted at source from salary
              </p>
            </div>

            {/* Entity & Employee Details */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px]">Employer:</span>
                <span className="font-bold text-slate-900">{selectedRecord.company}</span>
                <span className="text-slate-500 block text-[10px] mt-2">Employee Name:</span>
                <span className="font-bold text-slate-900">{selectedRecord.employeeName}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Financial Year / Assessment Year:</span>
                <span className="font-bold text-slate-900">FY 2026-27 / AY 2027-28</span>
                <span className="text-slate-500 block text-[10px] mt-2">Employee PAN:</span>
                <span className="font-mono font-bold text-indigo-700">{selectedRecord.pan}</span>
              </div>
            </div>

            {/* Assessment Computations */}
            <div className="space-y-2 border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 font-bold p-3 text-slate-900">
                1. Gross Salary as per Provisions of Section 17(1)
              </div>
              <div className="p-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span>(a) Salary as per section 17(1) (Fixed + Disbursed Variable):</span>
                  <span className="font-mono font-bold">₹{(selectedRecord.annualizedGrossEst || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>(b) Less: Standard Deduction under section 16(ia):</span>
                  <span className="font-mono text-emerald-700">-₹{(selectedRecord.step1Breakdown?.standardDeduction || 75000).toLocaleString()}</span>
                </div>
                {selectedRecord.selectedRegime === 'OLD' && (
                  <div className="flex justify-between text-slate-600">
                    <span>(c) Less: Chapter VI-A Deductions & Section 10 Exemptions:</span>
                    <span className="font-mono text-emerald-700">-₹{(selectedRecord.step1Breakdown?.exemptionsAndDeductions || 0).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold bg-indigo-50/70 p-2 rounded text-indigo-950">
                  <span>2. Total Taxable Income:</span>
                  <span className="font-mono">₹{(selectedRecord.taxableIncome || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>3. Tax on Total Income:</span>
                  <span className="font-mono">₹{(selectedRecord.step2Breakdown?.baseTaxWithVar || selectedRecord.step1Breakdown?.baseTaxOnFixed || 0).toLocaleString()}</span>
                </div>
                {(selectedRecord.step2Breakdown?.rebate87AWithVar || 0) > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>4. Less: Section 87A Rebate:</span>
                    <span className="font-mono">-₹{(selectedRecord.step2Breakdown?.rebate87AWithVar || 0).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-700">
                  <span>5. Add: Health & Education Cess (4%):</span>
                  <span className="font-mono">₹{(selectedRecord.step2Breakdown?.cessWithVar || selectedRecord.step1Breakdown?.cessOnFixed || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-black text-sm pt-2 border-t border-slate-200 text-slate-900">
                  <span>6. Total Tax Payable for the Year:</span>
                  <span className="font-mono text-indigo-700">₹{(selectedRecord.annualizedTaxEst || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-bold bg-emerald-50 p-2 rounded">
                  <span>7. Tax Deducted at Source (TDS) Deposited YTD:</span>
                  <span className="font-mono">₹{(selectedRecord.totalTaxDeduction + selectedRecord.ytdTdsDeducted).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
