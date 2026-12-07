import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Download,
  FileSpreadsheet,
  ArrowUpDown,
  Filter,
  Users,
  Info,
} from 'lucide-react';
import { ValidatedRecord } from '../../types/payroll';
import { downloadCSV, downloadExcel } from '../../utils/exportUtils';

interface DrillDownModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  formula?: string;
  records: ValidatedRecord[];
}

export const DrillDownModal: React.FC<DrillDownModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  formula,
  records,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<'name' | 'code' | 'gross' | 'net' | 'daysWorked' | 'lop'>('name');
  const [sortAsc, setSortAsc] = useState(true);

  const filteredRecords = useMemo(() => {
    let result = records;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(
        (r) =>
          r.employeeName.toLowerCase().includes(q) ||
          r.employeeCode.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q) ||
          r.designation.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q) ||
          r.company.toLowerCase().includes(q)
      );
    }

    result = [...result].sort((a, b) => {
      let va: any = a.employeeName;
      let vb: any = b.employeeName;

      if (sortField === 'code') {
        va = a.employeeCode;
        vb = b.employeeCode;
      } else if (sortField === 'gross') {
        va = a.calculatedGross;
        vb = b.calculatedGross;
      } else if (sortField === 'net') {
        va = a.calculatedNet;
        vb = b.calculatedNet;
      } else if (sortField === 'daysWorked') {
        va = a.daysWorked;
        vb = b.daysWorked;
      } else if (sortField === 'lop') {
        va = a.lop;
        vb = b.lop;
      }

      if (va < vb) return sortAsc ? -1 : 1;
      if (va > vb) return sortAsc ? 1 : -1;
      return 0;
    });

    return result;
  }, [records, searchTerm, sortField, sortAsc]);

  if (!isOpen) return null;

  const handleExportExcel = () => {
    const exportRows = filteredRecords.map((r) => ({
      Employee_Code: r.employeeCode,
      Employee_Name: r.employeeName,
      Department: r.department,
      Designation: r.designation,
      Grade: r.grade,
      Company: r.company,
      Location: r.location,
      Employment_Type: r.employmentType || 'Permanent',
      Status: r.statusDesc,
      Date_of_Joining: r.doj,
      Date_of_Leaving: r.dol || '',
      Exit_Reason: r.exitReason || '',
      Days_in_Month: r.daysInMonth,
      Days_Worked: r.daysWorked,
      LOP: r.lop,
      Basic_Salary: r.regularEarnings.basic,
      HRA: r.regularEarnings.hra,
      Gross_Salary: r.calculatedGross,
      PF_Deduction: r.deductions.pf,
      PT_Deduction: r.deductions.pt,
      TDS_Deduction: r.tds.totalTaxDeduction,
      Total_Deduction: r.deductions.calculatedTotalDeductions,
      Net_Salary: r.calculatedNet,
    }));
    downloadExcel(`Drilldown_${title.replace(/[^a-zA-Z0-9]/g, '_')}`, 'Drilldown Records', exportRows);
  };

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                Data Drill-Down
              </span>
              <span className="text-xs text-slate-400">
                {records.length} Employee{records.length === 1 ? '' : 's'} Matched
              </span>
            </div>
            <h2 className="text-lg font-bold tracking-tight text-white mt-1">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-slate-300 mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formula Box if provided */}
        {formula && (
          <div className="bg-indigo-50/70 border-b border-indigo-100 px-6 py-2.5 flex items-start space-x-2.5 text-xs text-indigo-950">
            <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-indigo-900">KPI Calculation Formula: </span>
              <code className="font-mono text-[11px] bg-white px-2 py-0.5 rounded-md border border-indigo-200 font-medium">
                {formula}
              </code>
            </div>
          </div>
        )}

        {/* Toolbar */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by employee name, code, department, location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleExportExcel}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Excel ({filteredRecords.length})</span>
            </button>
          </div>
        </div>

        {/* Records Table */}
        <div className="flex-1 overflow-auto p-4">
          {filteredRecords.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-xs">
              No employees matched the drill-down criteria or search query.
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider text-[11px] border-b border-slate-200">
                  <tr>
                    <th
                      className="px-3 py-2.5 cursor-pointer hover:bg-slate-200 transition"
                      onClick={() => handleSort('code')}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Code</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      </div>
                    </th>
                    <th
                      className="px-3 py-2.5 cursor-pointer hover:bg-slate-200 transition"
                      onClick={() => handleSort('name')}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Employee Name</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      </div>
                    </th>
                    <th className="px-3 py-2.5">Department / Role</th>
                    <th className="px-3 py-2.5">Location</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th
                      className="px-3 py-2.5 text-right cursor-pointer hover:bg-slate-200 transition"
                      onClick={() => handleSort('daysWorked')}
                    >
                      <div className="flex items-center justify-end space-x-1">
                        <span>Days / LOP</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      </div>
                    </th>
                    <th
                      className="px-3 py-2.5 text-right cursor-pointer hover:bg-slate-200 transition"
                      onClick={() => handleSort('gross')}
                    >
                      <div className="flex items-center justify-end space-x-1">
                        <span>Gross Salary</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      </div>
                    </th>
                    <th
                      className="px-3 py-2.5 text-right cursor-pointer hover:bg-slate-200 transition"
                      onClick={() => handleSort('net')}
                    >
                      <div className="flex items-center justify-end space-x-1">
                        <span>Net Salary</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      </div>
                    </th>
                    <th className="px-3 py-2.5 text-right">CTC (Total)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {filteredRecords.map((r, i) => {
                    const isExited = !!(r.dol || r.statusDesc?.toLowerCase().includes('resign'));
                    const isProbation = r.statusDesc?.toLowerCase().includes('probation');
                    const ctc = r.calculatedGross + (r.employerPfWorking?.totalEmployerCost || Math.round(Math.min(r.regularEarnings.basic, 25000) * 0.12)) + Math.round(r.calculatedGross * 0.0481);

                    return (
                      <tr key={r.id || `${r.employeeCode}-${i}`} className="hover:bg-slate-50 transition">
                        <td className="px-3 py-2.5 font-mono text-[11px] font-semibold text-slate-900">
                          {r.employeeCode}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-900">{r.employeeName}</div>
                          <div className="text-[10px] text-slate-500">{r.company}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="text-slate-900">{r.department}</div>
                          <div className="text-[10px] text-slate-500">{r.designation} · {r.grade}</div>
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">
                          {r.location}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              isExited
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : isProbation
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            {r.statusDesc || 'Active'}
                          </span>
                          {isExited && r.exitReason && (
                            <div className="text-[9px] text-slate-500 mt-0.5 truncate max-w-[130px]" title={r.exitReason}>
                              {r.exitReason}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-[11px]">
                          <span className="text-slate-900">{r.daysWorked}d</span>
                          {r.lop > 0 && (
                            <span className="text-rose-600 font-bold ml-1">({r.lop} LOP)</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-900 font-semibold tabular-nums">
                          ₹{r.calculatedGross.toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-emerald-700 font-semibold tabular-nums">
                          ₹{r.calculatedNet.toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-indigo-700 font-semibold tabular-nums">
                          ₹{ctc.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div>
            Showing {filteredRecords.length} of {records.length} employee records
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-semibold transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
