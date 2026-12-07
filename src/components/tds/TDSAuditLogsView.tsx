import React, { useState, useEffect } from 'react';
import {
  FileText,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  ShieldAlert,
} from 'lucide-react';
import { StatutoryTDSRow } from '../../types/payroll';

interface AuditItem {
  id: string;
  employeeCode: string;
  employeeName?: string;
  payrollMonth: string;
  financialYear: string;
  formulaVersion: string;
  monthlyFixedTds: number;
  variableTds: number;
  totalMonthlyTds: number;
  triggeredBy: string;
  timestamp: string;
  details?: any;
}

interface TDSAuditLogsViewProps {
  records: StatutoryTDSRow[];
}

export const TDSAuditLogsView: React.FC<TDSAuditLogsViewProps> = ({ records }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Generate audit entries from current payroll records + mock previous revisions
  const auditEntries: AuditItem[] = records.map((r, i) => ({
    id: `AUDIT_${r.employeeCode}_${i + 1}`,
    employeeCode: r.employeeCode,
    employeeName: r.employeeName,
    payrollMonth: 'September 2026',
    financialYear: '2026-27',
    formulaVersion: 'v2.6-Sec192',
    monthlyFixedTds: r.fixedTds || 0,
    variableTds: r.variableTds || 0,
    totalMonthlyTds: r.totalTaxDeduction || 0,
    triggeredBy: (r.variableTds || 0) > 0 ? 'VARIABLE_PAYOUT_DISBURSED' : 'PAYROLL_RUN_AUTOMATED',
    timestamp: new Date(Date.now() - i * 180000).toISOString(),
    details: {
      fixedGross: r.fixedGross,
      variableGross: r.variableGross,
      annualGrossEst: r.annualizedGrossEst,
      taxableIncome: r.taxableIncome,
      annualTaxEst: r.annualizedTaxEst,
      regime: r.selectedRegime,
      remainingMonths: r.remainingMonths,
      notes: r.auditTrailNotes,
    },
  }));

  const filtered = auditEntries.filter((item) => {
    const term = searchTerm.toLowerCase();
    const matchSearch =
      !term ||
      item.employeeCode.toLowerCase().includes(term) ||
      (item.employeeName || '').toLowerCase().includes(term) ||
      item.triggeredBy.toLowerCase().includes(term);

    if (!matchSearch) return false;
    if (selectedFilter === 'VARIABLE' && item.variableTds === 0) return false;
    if (selectedFilter === 'FIXED' && item.monthlyFixedTds === 0) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Top Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search employee code, name, action..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <span className="text-slate-500 font-medium">Filter Logs:</span>
          {['ALL', 'VARIABLE', 'FIXED'].map((filter) => (
            <button
              key={filter}
              onClick={() => setSelectedFilter(filter)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                selectedFilter === filter
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {filter === 'ALL' ? 'All Entries' : filter === 'VARIABLE' ? 'Variable Pay Only' : 'Fixed TDS Only'}
            </button>
          ))}
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
            <tr>
              <th className="py-3 px-3 w-8"></th>
              <th className="py-3 px-3">Timestamp</th>
              <th className="py-3 px-3">Employee</th>
              <th className="py-3 px-3">Trigger Reason</th>
              <th className="py-3 px-3 text-right">Fixed TDS</th>
              <th className="py-3 px-3 text-right">Variable TDS</th>
              <th className="py-3 px-3 text-right font-extrabold text-indigo-700">Total Deduction</th>
              <th className="py-3 px-3 text-center">Version</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
            {filtered.map((log) => {
              const isExpanded = expandedId === log.id;
              return (
                <React.Fragment key={log.id}>
                  <tr
                    onClick={() => setExpandedId(isExpanded ? null : log.id)}
                    className="hover:bg-slate-50 cursor-pointer transition"
                  >
                    <td className="py-2.5 px-3 text-slate-400">
                      {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </td>
                    <td className="py-2.5 px-3 font-sans text-slate-500">
                      <div className="font-semibold text-slate-700">{new Date(log.timestamp).toLocaleTimeString()}</div>
                      <div className="text-[10px] text-slate-400">{new Date(log.timestamp).toLocaleDateString()}</div>
                    </td>
                    <td className="py-2.5 px-3 font-sans">
                      <div className="font-bold text-slate-900">{log.employeeName}</div>
                      <div className="text-slate-500 font-mono text-[10px]">{log.employeeCode}</div>
                    </td>
                    <td className="py-2.5 px-3 font-sans">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          log.triggeredBy.includes('VARIABLE')
                            ? 'bg-amber-100 text-amber-900 border border-amber-200'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {log.triggeredBy}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-800">
                      ₹{log.monthlyFixedTds.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-amber-700">
                      {log.variableTds > 0 ? `₹${log.variableTds.toLocaleString()}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-extrabold text-indigo-700">
                      ₹{log.totalMonthlyTds.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-center font-sans text-[10px] text-slate-500">
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded">{log.formulaVersion}</span>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-slate-50 font-sans">
                      <td colSpan={8} className="p-4 border-y border-slate-200">
                        <div className="bg-white p-4 rounded-xl border border-slate-200 text-xs space-y-3">
                          <h5 className="font-bold text-slate-900 flex items-center">
                            <Clock className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
                            Calculation Breakdown Snapshot
                          </h5>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
                            <div>
                              <span className="text-slate-500 block">Monthly Fixed Gross:</span>
                              <span className="font-mono font-bold">₹{(log.details?.fixedGross || 0).toLocaleString()}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Disbursed Variable Gross:</span>
                              <span className="font-mono font-bold text-amber-700">₹{(log.details?.variableGross || 0).toLocaleString()}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Taxable Income:</span>
                              <span className="font-mono font-bold">₹{(log.details?.taxableIncome || 0).toLocaleString()}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Tax Regime:</span>
                              <span className="font-bold text-slate-800">{log.details?.regime || 'NEW'}</span>
                            </div>
                          </div>

                          {log.details?.notes && (
                            <div className="bg-slate-900 text-slate-300 p-3 rounded-lg font-mono text-[10px] space-y-0.5">
                              {log.details.notes.map((n: string, i: number) => (
                                <div key={i}>{n}</div>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
