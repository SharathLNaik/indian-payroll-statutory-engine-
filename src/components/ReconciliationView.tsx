import React, { useState } from 'react';
import {
  Scale,
  Download,
  Filter,
  Search,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  RotateCcw,
} from 'lucide-react';
import { ReconciliationItem } from '../types/payroll';
import { downloadCSV, downloadExcel } from '../utils/exportUtils';
import { ModuleExportDropdown } from './ModuleExportDropdown';
import { useRedTheme } from '../context/RedThemeContext';

interface ReconciliationViewProps {
  reconciliations: ReconciliationItem[];
  currentMonth: string;
  onDownloadPackage?: () => void;
}

export const ReconciliationView: React.FC<ReconciliationViewProps> = ({
  reconciliations,
  currentMonth,
  onDownloadPackage,
}) => {
  const { isDarkMode } = useRedTheme();
  const [showOnlyMismatches, setShowOnlyMismatches] = useState(false);
  const [selectedComponent, setSelectedComponent] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const componentsList = ['ALL', 'Gross Salary', 'PF Deduction', 'PT Deduction', 'TDS / IT Deduction', 'Net Salary'];

  const filteredItems = reconciliations.filter((item) => {
    if (showOnlyMismatches && item.status !== 'MISMATCH') return false;
    if (selectedComponent !== 'ALL' && item.component !== selectedComponent) return false;

    const term = (searchTerm || '').trim().toLowerCase();
    if (!term) return true;
    return (
      String(item.employeeCode || '').toLowerCase().includes(term) ||
      String(item.employeeName || '').toLowerCase().includes(term) ||
      String(item.component || '').toLowerCase().includes(term) ||
      (Boolean(item.notes) && String(item.notes).toLowerCase().includes(term))
    );
  });

  const totalMismatches = reconciliations.filter((r) => r.status === 'MISMATCH').length;
  const totalMatches = reconciliations.filter((r) => r.status === 'MATCH').length;

  const handleExportExcel = () => {
    const data = reconciliations.map((item) => ({
      Employee_Code: item.employeeCode,
      Employee_Name: item.employeeName,
      Component: item.component,
      Payroll_Register: item.payrollRegister,
      System_Calculation: item.systemCalculation,
      Difference: item.difference,
      Status: item.status,
      Notes: item.notes || '',
    }));
    downloadExcel(`Master_Reconciliation_${currentMonth}`, 'Reconciliation', data);
  };

  const handleExportCSV = () => {
    const data = reconciliations.map((item) => ({
      Employee_Code: item.employeeCode,
      Employee_Name: item.employeeName,
      Component: item.component,
      Payroll_Register: item.payrollRegister,
      System_Calculation: item.systemCalculation,
      Difference: item.difference,
      Status: item.status,
    }));
    downloadCSV(`Master_Reconciliation_${currentMonth}.csv`, data);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className={`${isDarkMode ? 'bg-[#0F172A] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'} rounded-xl border p-5 shadow-xs transition-colors duration-200`}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
              isDarkMode
                ? 'bg-indigo-950/60 border-indigo-800/60 text-indigo-400'
                : 'bg-indigo-50 border-indigo-100 text-indigo-600'
            }`}>
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Master Payroll &amp; Statutory Reconciliation Engine
              </h3>
              <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Exhaustive line-by-line audit comparing the raw input register against statutory and arithmetic computations.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* Dropdown Button for Generating & Exporting Reconciliation Reports */}
            <ModuleExportDropdown
              label="Generate & Export Reconciliations"
              variant="emerald"
              onDownloadZip={onDownloadPackage}
              options={[
                {
                  label: 'Master Line-by-Line Reconciliation',
                  sublabel: `All ${reconciliations.length} audit lines across Gross, PF, PT, TDS & Net salary`,
                  formatBadge: '.xlsx',
                  isHighlight: true,
                  onClick: handleExportExcel,
                },
                {
                  label: 'Reconciliation Audit Data',
                  sublabel: 'Standard CSV format for financial audit logs',
                  formatBadge: '.csv',
                  onClick: handleExportCSV,
                },
                {
                  label: 'Variance & Mismatches Only',
                  sublabel: 'Audit exception report highlighting only unbalanced differences',
                  formatBadge: '.xlsx',
                  onClick: () => {
                    const mismatches = reconciliations.filter((item) => item.status === 'MISMATCH');
                    const data = mismatches.map((item) => ({
                      Employee_Code: item.employeeCode,
                      Employee_Name: item.employeeName,
                      Component: item.component,
                      Payroll_Register: item.payrollRegister,
                      System_Calculation: item.systemCalculation,
                      Difference: item.difference,
                      Status: item.status,
                      Notes: item.notes || '',
                    }));
                    downloadExcel(`Reconciliation_Mismatches_${currentMonth}`, 'Mismatches', data.length ? data : [{ Remarks: 'Zero mismatches found' }]);
                  },
                },
                {
                  label: `Current Filtered View (${filteredItems.length} items)`,
                  sublabel: 'Export records matching active filter and search terms',
                  formatBadge: '.xlsx',
                  onClick: () => {
                    const data = filteredItems.map((item) => ({
                      Employee_Code: item.employeeCode,
                      Employee_Name: item.employeeName,
                      Component: item.component,
                      Payroll_Register: item.payrollRegister,
                      System_Calculation: item.systemCalculation,
                      Difference: item.difference,
                      Status: item.status,
                      Notes: item.notes || '',
                    }));
                    downloadExcel(`Filtered_Reconciliation_${currentMonth}`, 'Reconciliation', data);
                  },
                },
              ]}
            />
          </div>
        </div>

        {/* Highlight Scorecard */}
        <div className={`grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t text-xs ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
          <div className={`${isDarkMode ? 'bg-slate-900/80 border-slate-700/80 text-slate-200' : 'bg-slate-50 border-slate-200'} border p-3 rounded-lg flex items-center justify-between`}>
            <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-600'} font-medium`}>Total Audit Points:</span>
            <span className={`font-bold font-mono text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{reconciliations.length}</span>
          </div>

          <div className={`${isDarkMode ? 'bg-emerald-950/40 border-emerald-800/70 text-emerald-300' : 'bg-emerald-50/60 border-emerald-200 text-emerald-800'} border p-3 rounded-lg flex items-center justify-between`}>
            <span className="font-medium flex items-center">
              <CheckCircle2 className={`w-3.5 h-3.5 mr-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
              100% Balanced Matches:
            </span>
            <span className={`font-bold font-mono text-sm ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>{totalMatches}</span>
          </div>

          <div
            className={`border p-3 rounded-lg flex items-center justify-between ${
              totalMismatches > 0
                ? isDarkMode
                  ? 'bg-rose-950/40 border-rose-800/70 text-rose-300'
                  : 'bg-rose-50/70 border-rose-200 text-rose-900'
                : isDarkMode
                  ? 'bg-slate-900/80 border-slate-700/80 text-slate-400'
                  : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}
          >
            <span className="font-medium flex items-center">
              <AlertTriangle className={`w-3.5 h-3.5 mr-1 ${isDarkMode ? 'text-rose-400' : 'text-rose-600'}`} />
              Variance Mismatches:
            </span>
            <span className={`font-bold font-mono text-sm ${isDarkMode ? 'text-rose-300' : 'text-rose-900'}`}>{totalMismatches}</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className={`${isDarkMode ? 'bg-[#0F172A] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'} rounded-xl border p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 transition-colors duration-200`}>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search code, name, component..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full text-xs pl-9 pr-3 py-2 border rounded-lg focus:outline-none ${
              isDarkMode
                ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500 focus:border-indigo-400'
                : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-indigo-500'
            }`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end text-xs">
          {/* Component selector */}
          <select
            value={selectedComponent}
            onChange={(e) => setSelectedComponent(e.target.value)}
            className={`border rounded-lg px-2.5 py-1.5 font-medium cursor-pointer ${
              isDarkMode
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}
          >
            {componentsList.map((c) => (
              <option key={c} value={c} className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>
                {c === 'ALL' ? 'All Components' : c}
              </option>
            ))}
          </select>

          {/* SHOW ONLY MISMATCHES TOGGLE (Requirement 14) */}
          <button
            onClick={() => setShowOnlyMismatches(!showOnlyMismatches)}
            className={`flex items-center font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
              showOnlyMismatches
                ? 'bg-rose-600 text-white border-rose-700 shadow-xs'
                : isDarkMode
                  ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
            }`}
          >
            <Filter className="w-3.5 h-3.5 mr-1.5" />
            {showOnlyMismatches ? 'SHOWING ONLY MISMATCHES' : 'SHOW ONLY MISMATCHES'}
          </button>
        </div>
      </div>

      {/* Main Reconciliation Table */}
      <div className={`${isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200'} rounded-xl border shadow-xs overflow-hidden transition-colors duration-200`}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className={`${isDarkMode ? 'bg-slate-900/90 text-slate-300 border-slate-800' : 'bg-slate-50 text-slate-700 border-slate-200'} font-semibold border-b`}>
              <tr>
                <th className="py-3 px-3">Employee Code</th>
                <th className="py-3 px-3">Employee Name</th>
                <th className="py-3 px-3">Audited Component</th>
                <th className={`py-3 px-3 text-right font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                  Payroll Register
                </th>
                <th className={`py-3 px-3 text-right font-bold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-700'}`}>
                  System Calculation
                </th>
                <th className="py-3 px-3 text-right font-bold">Difference</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3">Audit Finding / Analysis</th>
              </tr>
            </thead>
            <tbody className={`divide-y font-mono text-[11px] ${isDarkMode ? 'divide-slate-800 text-slate-300' : 'divide-slate-100 text-slate-700'}`}>
              {filteredItems.map((item, idx) => {
                const isMismatch = item.status === 'MISMATCH';
                return (
                  <tr
                    key={`${item.employeeCode}_${item.component}_${idx}`}
                    className={`transition ${
                      isMismatch
                        ? isDarkMode
                          ? 'bg-rose-950/30 hover:bg-rose-900/40'
                          : 'bg-rose-50/40 hover:bg-rose-50/70'
                        : isDarkMode
                          ? 'hover:bg-slate-800/50'
                          : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className={`py-2.5 px-3 font-bold font-mono ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {item.employeeCode}
                    </td>
                    <td className={`py-2.5 px-3 font-sans font-medium ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                      {item.employeeName}
                    </td>
                    <td className="py-2.5 px-3 font-sans">
                      <span className={`font-semibold px-2 py-0.5 rounded ${isDarkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'}`}>
                        {item.component}
                      </span>
                    </td>
                    <td className={`py-2.5 px-3 text-right font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                      ₹{item.payrollRegister.toLocaleString()}
                    </td>
                    <td className={`py-2.5 px-3 text-right font-bold ${isDarkMode ? 'text-indigo-400' : 'text-indigo-700'}`}>
                      ₹{item.systemCalculation.toLocaleString()}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-bold ${
                        item.difference !== 0 ? (isDarkMode ? 'text-rose-400' : 'text-rose-600') : (isDarkMode ? 'text-slate-500' : 'text-slate-400')
                      }`}
                    >
                      {item.difference !== 0 ? `₹${item.difference}` : '0'}
                    </td>
                    <td className="py-2.5 px-3 text-center font-sans">
                      {item.status === 'MATCH' ? (
                        <span className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isDarkMode ? 'text-emerald-300 bg-emerald-950/70 border border-emerald-800/60' : 'text-emerald-800 bg-emerald-100'
                        }`}>
                          <CheckCircle2 className={`w-3 h-3 mr-0.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                          Match
                        </span>
                      ) : (
                        <span className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isDarkMode ? 'text-rose-300 bg-rose-950/70 border border-rose-800/60' : 'text-rose-800 bg-rose-100'
                        }`}>
                          <AlertTriangle className={`w-3 h-3 mr-0.5 ${isDarkMode ? 'text-rose-400' : 'text-rose-600'}`} />
                          Mismatch
                        </span>
                      )}
                    </td>
                    <td className={`py-2.5 px-3 font-sans text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      {item.notes ? (
                        <span className={isMismatch ? (isDarkMode ? 'text-rose-300 font-medium' : 'text-rose-700 font-medium') : ''}>
                          {item.notes}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
