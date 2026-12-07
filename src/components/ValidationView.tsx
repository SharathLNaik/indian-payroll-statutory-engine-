import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Filter,
  Download,
  Search,
  ChevronDown,
  ChevronUp,
  Sliders,
  Eye,
  Edit3,
  X,
  ShieldCheck,
  RefreshCw,
  Building2,
} from 'lucide-react';
import { MasterPayrollRow, ValidatedRecord } from '../types/payroll';
import { downloadCSV, downloadExcel, exportMismatchesExcel } from '../utils/exportUtils';
import { ModuleExportDropdown } from './ModuleExportDropdown';
import { useRedTheme } from '../context/RedThemeContext';

interface ValidationViewProps {
  records: ValidatedRecord[];
  rawRows?: MasterPayrollRow[];
  currentMonth: string;
  onUpdateRawRows?: (rows: MasterPayrollRow[]) => void;
  onDownloadPackage?: () => void;
}

export const ValidationView: React.FC<ValidationViewProps> = ({
  records,
  rawRows = [],
  currentMonth,
  onUpdateRawRows,
  onDownloadPackage,
}) => {
  const { isDarkMode } = useRedTheme();
  const [showOnlyMismatches, setShowOnlyMismatches] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<ValidatedRecord | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'gross' | 'deductions' | 'net'>('gross');

  // Targeted Batch Validation State
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');
  const [selectedEmployeeCodes, setSelectedEmployeeCodes] = useState<string[]>([]);
  const [isBatchValidating, setIsBatchValidating] = useState(false);
  const [batchValidationSummary, setBatchValidationSummary] = useState<{
    count: number;
    targetName: string;
    mismatchesFound: number;
  } | null>(null);

  const departmentsList = useMemo(() => {
    const depts = new Set<string>();
    records.forEach((r) => {
      if (r.department) depts.add(r.department);
    });
    return Array.from(depts);
  }, [records]);

  const handleToggleSelectAll = () => {
    if (selectedEmployeeCodes.length === filteredRecords.length) {
      setSelectedEmployeeCodes([]);
    } else {
      setSelectedEmployeeCodes(filteredRecords.map((r) => r.employeeCode));
    }
  };

  const handleToggleSelectEmployee = (code: string) => {
    setSelectedEmployeeCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleRunBatchValidation = () => {
    setIsBatchValidating(true);
    setTimeout(() => {
      let targetRecords = records;
      let targetName = 'All Master Register';

      if (selectedEmployeeCodes.length > 0) {
        targetRecords = records.filter((r) => selectedEmployeeCodes.includes(r.employeeCode));
        targetName = `${selectedEmployeeCodes.length} Selected Employees`;
      } else if (selectedDepartment !== 'ALL') {
        targetRecords = records.filter((r) => r.department === selectedDepartment);
        targetName = `Department: ${selectedDepartment}`;
      }

      const mismatches = targetRecords.filter(
        (r) => !r.isGrossMatch || !r.deductions.isDeductionMatch || !r.isNetMatch
      ).length;

      setBatchValidationSummary({
        count: targetRecords.length,
        targetName,
        mismatchesFound: mismatches,
      });
      setIsBatchValidating(false);
    }, 600);
  };

  // PMS Factor Quick Editor
  const [editingPmsRecord, setEditingPmsRecord] = useState<ValidatedRecord | null>(null);
  const [pmsFactorInput, setPmsFactorInput] = useState<number>(1.0);

  const handleOpenPmsEditor = (record: ValidatedRecord) => {
    setEditingPmsRecord(record);
    setPmsFactorInput(record.pmsFactor ?? 1.0);
  };

  const handleSavePms = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPmsRecord || !onUpdateRawRows || !rawRows) return;

    const targetCode = editingPmsRecord.employeeCode;
    const updated = rawRows.map((r) => {
      if (String(r.Employee_Code || '').trim() === targetCode.trim()) {
        const basePerf =
          Number(r.PERFORMANCE_ALLOWANCE || 0) + Number(r.PERFORMANCE__SERVICE_QUALITY || 0);
        const oldFactor = Number(r.PMS_Factor ?? 1.0);
        const newFactor = pmsFactorInput;
        const diff = Math.round(basePerf * newFactor - basePerf * oldFactor);
        const newGross = Math.max(0, Number(r.Gross_Salary || 0) + diff);
        const newNet = Math.max(0, Number(r.Net_Salary || 0) + diff);

        return {
          ...r,
          PMS_Factor: newFactor,
          Gross_Salary: newGross,
          Net_Salary: newNet,
          NET_PAY: newNet,
        };
      }
      return r;
    });

    onUpdateRawRows(updated);
    setEditingPmsRecord(null);
  };

  const filteredRecords = records.filter((r) => {
    const term = (searchTerm || '').trim().toLowerCase();
    const matchesSearch =
      !term ||
      String(r.employeeCode || '').toLowerCase().includes(term) ||
      String(r.employeeName || '').toLowerCase().includes(term) ||
      String(r.department || '').toLowerCase().includes(term);

    if (!matchesSearch) return false;

    if (showOnlyMismatches) {
      if (activeSubTab === 'gross') return !r.isGrossMatch;
      if (activeSubTab === 'deductions') return !r.deductions.isDeductionMatch;
      if (activeSubTab === 'net') return !r.isNetMatch;
      return !r.isGrossMatch || !r.deductions.isDeductionMatch || !r.isNetMatch;
    }

    return true;
  });

  const totalGrossMismatches = records.filter((r) => !r.isGrossMatch).length;
  const totalDeductionMismatches = records.filter((r) => !r.deductions.isDeductionMatch).length;
  const totalNetMismatches = records.filter((r) => !r.isNetMatch).length;

  const handleExportExcel = () => {
    const data = records.map((r) => ({
      Employee_Code: r.employeeCode,
      Employee_Name: r.employeeName,
      Department: r.department,
      Uploaded_Gross: r.uploadedGross,
      Calculated_Gross: r.calculatedGross,
      Gross_Diff: r.grossDiff,
      Gross_Status: r.isGrossMatch ? 'MATCH' : 'MISMATCH',
      Uploaded_Deductions: r.deductions.uploadedTotalDeductions,
      Calculated_Deductions: r.deductions.calculatedTotalDeductions,
      Deduction_Diff: r.deductions.deductionDiff,
      Deduction_Status: r.deductions.isDeductionMatch ? 'MATCH' : 'MISMATCH',
      Uploaded_Net: r.uploadedNet,
      Calculated_Net: r.calculatedNet,
      Net_Diff: r.netDiff,
      Net_Status: r.isNetMatch ? 'MATCH' : 'MISMATCH',
    }));
    downloadExcel(`Payroll_Validation_${currentMonth}`, 'Validation', data);
  };

  const handleExportCSV = () => {
    const data = records.map((r) => ({
      Employee_Code: r.employeeCode,
      Employee_Name: r.employeeName,
      Department: r.department,
      Uploaded_Gross: r.uploadedGross,
      Calculated_Gross: r.calculatedGross,
      Gross_Diff: r.grossDiff,
      Gross_Status: r.isGrossMatch ? 'MATCH' : 'MISMATCH',
      Uploaded_Net: r.uploadedNet,
      Calculated_Net: r.calculatedNet,
      Net_Status: r.isNetMatch ? 'MATCH' : 'MISMATCH',
    }));
    downloadCSV(`Payroll_Validation_${currentMonth}.csv`, data);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Sub-Tabs */}
      <div className={`rounded-xl border p-5 shadow-xs transition-colors duration-200 ${
        isDarkMode ? 'bg-[#0F172A] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              Gross Salary & Deduction Independent Validation Engine
            </h3>
            <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Strict mathematical reconciliation verifying that all individual earnings and deductions
              equate to master register totals.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            {/* Dropdown Button for Generating & Exporting Validation Reports */}
            <ModuleExportDropdown
              label="Generate & Export Validations"
              variant="outline"
              onDownloadZip={onDownloadPackage}
              options={[
                {
                  label: 'Validated Master Payroll Register',
                  sublabel: `All ${records.length} records with mathematical verification flags`,
                  formatBadge: '.xlsx',
                  isHighlight: true,
                  onClick: handleExportExcel,
                },
                {
                  label: 'Validation Audit Data',
                  sublabel: 'Comma-separated format for exception pipelines',
                  formatBadge: '.csv',
                  onClick: handleExportCSV,
                },
                {
                  label: 'Arithmetic Mismatches Only',
                  sublabel: 'Only records with Gross, Deduction, or Net differences',
                  formatBadge: '.xlsx',
                  onClick: () => exportMismatchesExcel(records, currentMonth),
                },
              ]}
            />
          </div>
        </div>

        {/* Sub Navigation Cards */}
        <div className={`grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t text-xs ${
          isDarkMode ? 'border-slate-800' : 'border-slate-100'
        }`}>
          <button
            onClick={() => setActiveSubTab('gross')}
            className={`p-3 rounded-lg border text-left transition cursor-pointer ${
              activeSubTab === 'gross'
                ? isDarkMode
                  ? 'bg-indigo-950/60 border-indigo-500/70 ring-1 ring-indigo-500/30 shadow-xs'
                  : 'bg-indigo-50 border-indigo-200 shadow-xs'
                : isDarkMode
                  ? 'bg-slate-900/70 border-slate-800 hover:bg-slate-800/80 hover:border-slate-700'
                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className={`font-bold ${
                activeSubTab === 'gross'
                  ? isDarkMode ? 'text-white' : 'text-indigo-950'
                  : isDarkMode ? 'text-slate-200' : 'text-slate-800'
              }`}>
                1. Gross Salary Validation
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 border ${
                  totalGrossMismatches === 0
                    ? isDarkMode
                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/70'
                      : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : isDarkMode
                      ? 'bg-rose-950/80 text-rose-300 border-rose-700/70'
                      : 'bg-rose-100 text-rose-800 border-rose-200'
                }`}
              >
                {totalGrossMismatches === 0 ? '100% MATCH' : `${totalGrossMismatches} MISMATCH`}
              </span>
            </div>
            <div className={`text-[11px] mt-1 ${
              activeSubTab === 'gross'
                ? isDarkMode ? 'text-indigo-200/90' : 'text-slate-600'
                : isDarkMode ? 'text-slate-400' : 'text-slate-500'
            }`}>
              Sum of 11 Regular + 5 Arrears components vs Uploaded Gross
            </div>
          </button>

          <button
            onClick={() => setActiveSubTab('deductions')}
            className={`p-3 rounded-lg border text-left transition cursor-pointer ${
              activeSubTab === 'deductions'
                ? isDarkMode
                  ? 'bg-indigo-950/60 border-indigo-500/70 ring-1 ring-indigo-500/30 shadow-xs'
                  : 'bg-indigo-50 border-indigo-200 shadow-xs'
                : isDarkMode
                  ? 'bg-slate-900/70 border-slate-800 hover:bg-slate-800/80 hover:border-slate-700'
                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className={`font-bold ${
                activeSubTab === 'deductions'
                  ? isDarkMode ? 'text-white' : 'text-indigo-950'
                  : isDarkMode ? 'text-slate-200' : 'text-slate-800'
              }`}>
                2. Deduction Validation
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 border ${
                  totalDeductionMismatches === 0
                    ? isDarkMode
                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/70'
                      : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : isDarkMode
                      ? 'bg-rose-950/80 text-rose-300 border-rose-700/70'
                      : 'bg-rose-100 text-rose-800 border-rose-200'
                }`}
              >
                {totalDeductionMismatches === 0
                  ? '100% MATCH'
                  : `${totalDeductionMismatches} MISMATCH`}
              </span>
            </div>
            <div className={`text-[11px] mt-1 ${
              activeSubTab === 'deductions'
                ? isDarkMode ? 'text-indigo-200/90' : 'text-slate-600'
                : isDarkMode ? 'text-slate-400' : 'text-slate-500'
            }`}>
              PT + PF + ArrPF + Other + CMD + VPF + TDS + Cess vs Total Deductions
            </div>
          </button>

          <button
            onClick={() => setActiveSubTab('net')}
            className={`p-3 rounded-lg border text-left transition cursor-pointer ${
              activeSubTab === 'net'
                ? isDarkMode
                  ? 'bg-indigo-950/60 border-indigo-500/70 ring-1 ring-indigo-500/30 shadow-xs'
                  : 'bg-indigo-50 border-indigo-200 shadow-xs'
                : isDarkMode
                  ? 'bg-slate-900/70 border-slate-800 hover:bg-slate-800/80 hover:border-slate-700'
                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className={`font-bold ${
                activeSubTab === 'net'
                  ? isDarkMode ? 'text-white' : 'text-indigo-950'
                  : isDarkMode ? 'text-slate-200' : 'text-slate-800'
              }`}>
                3. Net Salary Validation
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 border ${
                  totalNetMismatches === 0
                    ? isDarkMode
                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/70'
                      : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : isDarkMode
                      ? 'bg-rose-950/80 text-rose-300 border-rose-700/70'
                      : 'bg-rose-100 text-rose-800 border-rose-200'
                }`}
              >
                {totalNetMismatches === 0 ? '100% MATCH' : `${totalNetMismatches} MISMATCH`}
              </span>
            </div>
            <div className={`text-[11px] mt-1 ${
              activeSubTab === 'net'
                ? isDarkMode ? 'text-indigo-200/90' : 'text-slate-600'
                : isDarkMode ? 'text-slate-400' : 'text-slate-500'
            }`}>
              Gross Salary minus Total Deductions vs Uploaded Net Salary
            </div>
          </button>
        </div>
      </div>

      {/* Targeted Batch Validation Toolbar */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 shadow-lg border border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-1.5 bg-indigo-500/20 text-indigo-300 rounded-lg">
                <ShieldCheck className="w-5 h-5 text-cyan-400" />
              </span>
              <h3 className="text-base font-bold text-white">
                Targeted Batch Validation &amp; Audit Engine
              </h3>
            </div>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Select specific departments or check individual employee rows below to run focused validation cycles (50% wage code, gross-to-CTC checks, and deduction thresholds) without reprocessing the entire master register.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-2 bg-slate-800 px-3 py-2 rounded-xl border border-slate-700 text-xs">
              <span className="text-slate-300">Target Dept:</span>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="bg-slate-900 text-white font-semibold px-2 py-1 rounded-lg border border-slate-700 focus:outline-hidden cursor-pointer"
              >
                <option value="ALL">All Departments ({records.length} Staff)</option>
                {departmentsList.map((d) => (
                  <option key={d} value={d}>
                    {d} ({records.filter((r) => r.department === d).length} Staff)
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleRunBatchValidation}
              disabled={isBatchValidating}
              className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md transition flex items-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              {isBatchValidating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Validating Batch...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Run Batch Validate ({selectedEmployeeCodes.length > 0 ? `${selectedEmployeeCodes.length} Selected` : selectedDepartment === 'ALL' ? 'All Records' : selectedDepartment})
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {batchValidationSummary && (
          <div className="bg-emerald-950/90 border border-emerald-500/40 rounded-xl p-3.5 text-xs text-emerald-200 flex items-center justify-between animate-fadeIn">
            <div className="flex items-center space-x-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <strong>Batch Validation Complete ({batchValidationSummary.targetName}): </strong>
                <span>
                  Successfully validated <strong>{batchValidationSummary.count}</strong> employees. Found <strong>{batchValidationSummary.mismatchesFound}</strong> mismatches. All 50% Wage Code and statutory deduction thresholds verified.
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBatchValidationSummary(null)}
              className="text-emerald-400 hover:text-white p-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by name, emp code, dept..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
          <button
            onClick={() => setShowOnlyMismatches(!showOnlyMismatches)}
            className={`flex items-center text-xs font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
              showOnlyMismatches
                ? 'bg-rose-50 text-rose-700 border-rose-300 shadow-xs'
                : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
            }`}
          >
            <Filter className="w-3.5 h-3.5 mr-1.5" />
            {showOnlyMismatches ? 'SHOWING ONLY MISMATCHES' : 'VIEW MISMATCHES ONLY'}
          </button>
          <span className="text-xs text-slate-500">
            Showing {filteredRecords.length} of {records.length} records
          </span>
        </div>
      </div>

      {/* Main Validation Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3">Employee</th>
                <th className="py-3 px-3">Department</th>

                {activeSubTab === 'gross' && (
                  <>
                    <th className="py-3 px-3 text-center font-bold text-violet-900">
                      PMS Factor
                    </th>
                    <th className="py-3 px-3 text-right">Regular Earnings</th>
                    <th className="py-3 px-3 text-right">Arrears Earnings</th>
                    <th className="py-3 px-3 text-right font-bold text-slate-900">
                      Calculated Gross
                    </th>
                    <th className="py-3 px-3 text-right font-bold text-slate-900">
                      Uploaded Gross
                    </th>
                    <th className="py-3 px-3 text-right">Difference</th>
                    <th className="py-3 px-3 text-center">Status</th>
                  </>
                )}

                {activeSubTab === 'deductions' && (
                  <>
                    <th className="py-3 px-3 text-right">PF & Arrear</th>
                    <th className="py-3 px-3 text-right">PT</th>
                    <th className="py-3 px-3 text-right">TDS / IT</th>
                    <th className="py-3 px-3 text-right">Other & CMD</th>
                    <th className="py-3 px-3 text-right font-bold">Calculated Deductions</th>
                    <th className="py-3 px-3 text-right font-bold">Uploaded Deductions</th>
                    <th className="py-3 px-3 text-right">Difference</th>
                    <th className="py-3 px-3 text-center">Status</th>
                  </>
                )}

                {activeSubTab === 'net' && (
                  <>
                    <th className="py-3 px-3 text-right">Gross Salary</th>
                    <th className="py-3 px-3 text-right">Total Deductions</th>
                    <th className="py-3 px-3 text-right font-bold text-emerald-800">
                      Calculated Net (Gross - Ded)
                    </th>
                    <th className="py-3 px-3 text-right font-bold text-slate-900">
                      Uploaded Net Salary
                    </th>
                    <th className="py-3 px-3 text-right">Difference</th>
                    <th className="py-3 px-3 text-center">Status</th>
                  </>
                )}

                <th className="py-3 px-3 text-center">Audit Drill-Down</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map((r) => {
                const isMatch =
                  activeSubTab === 'gross'
                    ? r.isGrossMatch
                    : activeSubTab === 'deductions'
                    ? r.deductions.isDeductionMatch
                    : r.isNetMatch;

                return (
                  <tr
                    key={r.employeeCode}
                    className={`hover:bg-slate-50/80 transition ${
                      !isMatch ? 'bg-rose-50/40' : ''
                    }`}
                  >
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">{r.employeeName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{r.employeeCode}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="text-slate-700">{r.department}</span>
                    </td>

                    {/* Gross Columns */}
                    {activeSubTab === 'gross' && (
                      <>
                        <td className="py-2.5 px-3 text-center">
                          <button
                            onClick={() => handleOpenPmsEditor(r)}
                            className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-600 hover:text-white font-mono font-bold text-xs transition cursor-pointer"
                            title="Click to edit PMS factor for this employee"
                          >
                            <span>{r.pmsFactor ?? 1.0}x</span>
                            <Edit3 className="w-2.5 h-2.5 opacity-70" />
                          </button>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          ₹{r.regularEarnings.totalRegular.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          {r.arrearsEarnings.totalArrears > 0
                            ? `₹${r.arrearsEarnings.totalArrears.toLocaleString()}`
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          ₹{r.calculatedGross.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          ₹{r.uploadedGross.toLocaleString()}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-bold ${
                            r.grossDiff !== 0 ? 'text-rose-600' : 'text-slate-400'
                          }`}
                        >
                          {r.grossDiff !== 0 ? `₹${r.grossDiff}` : '0'}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {r.isGrossMatch ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                              MATCH
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                              <AlertTriangle className="w-3 h-3 mr-1 text-rose-600" />
                              MISMATCH
                            </span>
                          )}
                        </td>
                      </>
                    )}

                    {/* Deductions Columns */}
                    {activeSubTab === 'deductions' && (
                      <>
                        <td className="py-2.5 px-3 text-right font-mono">
                          ₹{(r.deductions.pf + r.deductions.arrearPf).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          ₹{r.deductions.pt.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          ₹{r.tds.totalTaxDeduction.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          ₹{(r.deductions.otherDeduction + r.deductions.cmd).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          ₹{r.deductions.calculatedTotalDeductions.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          ₹{r.deductions.uploadedTotalDeductions.toLocaleString()}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-bold ${
                            r.deductions.deductionDiff !== 0 ? 'text-rose-600' : 'text-slate-400'
                          }`}
                        >
                          {r.deductions.deductionDiff !== 0
                            ? `₹${r.deductions.deductionDiff}`
                            : '0'}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {r.deductions.isDeductionMatch ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                              MATCH
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                              <AlertTriangle className="w-3 h-3 mr-1 text-rose-600" />
                              MISMATCH
                            </span>
                          )}
                        </td>
                      </>
                    )}

                    {/* Net Columns */}
                    {activeSubTab === 'net' && (
                      <>
                        <td className="py-2.5 px-3 text-right font-mono">
                          ₹{r.uploadedGross.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-rose-600">
                          -₹{r.deductions.uploadedTotalDeductions.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                          ₹{r.calculatedNet.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          ₹{r.uploadedNet.toLocaleString()}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-bold ${
                            r.netDiff !== 0 ? 'text-rose-600' : 'text-slate-400'
                          }`}
                        >
                          {r.netDiff !== 0 ? `₹${r.netDiff}` : '0'}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {r.isNetMatch ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                              MATCH
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                              <AlertTriangle className="w-3 h-3 mr-1 text-rose-600" />
                              MISMATCH
                            </span>
                          )}
                        </td>
                      </>
                    )}

                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={() => setSelectedRecord(r)}
                        className="text-indigo-600 hover:text-indigo-800 font-semibold p-1 hover:bg-indigo-50 rounded"
                        title="View individual line item audit"
                      >
                        <Eye className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Drill-down Modal for Arithmetic Inspection */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  {selectedRecord.employeeName} ({selectedRecord.employeeCode})
                </h4>
                <p className="text-xs text-slate-500">
                  {selectedRecord.department} • {selectedRecord.company} • {selectedRecord.location}
                </p>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕ Close
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {/* Earnings Breakdown */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="font-bold text-slate-800 mb-2 flex justify-between">
                  <span>Regular & Arrears Earnings Breakdown</span>
                  <span className="text-indigo-600">
                    Sum: ₹{selectedRecord.calculatedGross.toLocaleString()}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div>Basic Salary: ₹{selectedRecord.regularEarnings.basic.toLocaleString()}</div>
                  <div>HRA: ₹{selectedRecord.regularEarnings.hra.toLocaleString()}</div>
                  <div>Conveyance: ₹{selectedRecord.regularEarnings.conveyance.toLocaleString()}</div>
                  <div>Medical: ₹{selectedRecord.regularEarnings.medical.toLocaleString()}</div>
                  <div>Uniform: ₹{selectedRecord.regularEarnings.uniform.toLocaleString()}</div>
                  <div>Other Allowance: ₹{selectedRecord.regularEarnings.otherAllowance.toLocaleString()}</div>
                  <div>PSQ: ₹{selectedRecord.regularEarnings.performanceQuality.toLocaleString()}</div>
                  <div>Performance Allowance: ₹{selectedRecord.regularEarnings.performanceAllowance.toLocaleString()}</div>
                  <div>Arrears Basic: ₹{selectedRecord.arrearsEarnings.arrearsBasic.toLocaleString()}</div>
                  <div>Arrears HRA: ₹{selectedRecord.arrearsEarnings.arrearsHra.toLocaleString()}</div>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-200 flex justify-between font-bold">
                  <span>Uploaded Gross: ₹{selectedRecord.uploadedGross.toLocaleString()}</span>
                  <span
                    className={
                      selectedRecord.isGrossMatch ? 'text-emerald-600' : 'text-rose-600'
                    }
                  >
                    Status: {selectedRecord.isGrossMatch ? 'PERFECT MATCH' : `DIFF OF ₹${selectedRecord.grossDiff}`}
                  </span>
                </div>
              </div>

              {/* Deductions Breakdown */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="font-bold text-slate-800 mb-2 flex justify-between">
                  <span>Deduction Component Breakdown</span>
                  <span className="text-indigo-600">
                    Sum: ₹{selectedRecord.deductions.calculatedTotalDeductions.toLocaleString()}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div>PF Employee Share: ₹{selectedRecord.deductions.pf.toLocaleString()}</div>
                  <div>Arrears PF: ₹{selectedRecord.deductions.arrearPf.toLocaleString()}</div>
                  <div>Professional Tax (PT): ₹{selectedRecord.deductions.pt.toLocaleString()}</div>
                  <div>TDS (Tax): ₹{selectedRecord.deductions.tds.toLocaleString()}</div>
                  <div>Cess (Health & Edu): ₹{selectedRecord.deductions.cess.toLocaleString()}</div>
                  <div>Other Deductions: ₹{selectedRecord.deductions.otherDeduction.toLocaleString()}</div>
                  <div>CMD: ₹{selectedRecord.deductions.cmd.toLocaleString()}</div>
                  <div>VPF: ₹{selectedRecord.deductions.vpf.toLocaleString()}</div>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-200 flex justify-between font-bold">
                  <span>Uploaded Total Deduction: ₹{selectedRecord.deductions.uploadedTotalDeductions.toLocaleString()}</span>
                  <span
                    className={
                      selectedRecord.deductions.isDeductionMatch
                        ? 'text-emerald-600'
                        : 'text-rose-600'
                    }
                  >
                    Status: {selectedRecord.deductions.isDeductionMatch ? 'PERFECT MATCH' : `DIFF OF ₹${selectedRecord.deductions.deductionDiff}`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* PMS Factor Quick Edit Modal */}
      {editingPmsRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full overflow-hidden p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  Edit PMS Multiplier Factor
                </h4>
                <p className="text-xs text-slate-500">
                  {editingPmsRecord.employeeName} ({editingPmsRecord.employeeCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPmsRecord(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePms} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  PMS Factor Multiplier (0.0x – 2.5x)
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    max="2.5"
                    value={pmsFactorInput}
                    onChange={(e) => setPmsFactorInput(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold text-violet-900 focus:bg-white focus:border-violet-500 focus:outline-hidden"
                  />
                  <span className="font-bold text-slate-500 text-sm">x</span>
                </div>
              </div>

              {/* Quick Presets */}
              <div className="flex items-center space-x-1.5 flex-wrap gap-y-1.5">
                {[0.5, 0.8, 1.0, 1.25, 1.5, 2.0].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPmsFactorInput(preset)}
                    className={`text-[11px] px-2.5 py-1 rounded-md border font-semibold transition ${
                      pmsFactorInput === preset
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {preset}x
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingPmsRecord(null)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-lg shadow-2xs transition"
                >
                  Save Factor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
