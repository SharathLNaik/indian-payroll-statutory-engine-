import React, { useState, useMemo } from 'react';
import {
  Archive,
  Calendar,
  Download,
  Upload,
  Search,
  CheckCircle2,
  Clock,
  Lock,
  FileText,
  TrendingUp,
  Users,
  DollarSign,
  ShieldCheck,
  ChevronRight,
  Eye,
  RefreshCw,
  Sparkles,
  AlertCircle,
  FileSpreadsheet,
  Layers,
  ArrowRight,
  Database,
  Building2,
  X,
} from 'lucide-react';
import {
  ArchivedMonthRecord,
  FiscalYearArchiveData,
  FiveYearPayrollDatabase,
  getFiveYearPayrollDatabase,
  archiveMonthRegister,
  exportEntireDatabaseJSON,
  exportFiscalYearJSON,
  importDatabaseFromJSON,
} from '../utils/payrollArchiveDatabase';
import { MasterPayrollRow } from '../types/payroll';

interface PayrollArchiveModuleProps {
  currentMonth: string;
  activeRecords: MasterPayrollRow[];
  onLoadMonthToWorkspace: (monthYear: string, records: MasterPayrollRow[]) => void;
  activeRole?: string;
}

export const PayrollArchiveModule: React.FC<PayrollArchiveModuleProps> = ({
  currentMonth,
  activeRecords,
  onLoadMonthToWorkspace,
  activeRole = 'ADMINISTRATOR',
}) => {
  const [db, setDb] = useState<FiveYearPayrollDatabase>(() => getFiveYearPayrollDatabase());
  const [selectedFY, setSelectedFY] = useState<string>('FY 2026-27');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectingMonth, setInspectingMonth] = useState<ArchivedMonthRecord | null>(null);
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isArchivingCurrent, setIsArchivingCurrent] = useState(false);

  // Available Fiscal Years
  const fyList = useMemo(() => Object.keys(db.fiscalYears), [db]);

  // Selected FY Archive Data
  const currentArchive: FiscalYearArchiveData = useMemo(() => {
    return (
      db.fiscalYears[selectedFY] || {
        fiscalYear: selectedFY,
        period: '',
        months: [],
        annualTotals: {
          averageHeadcount: 0,
          totalGross: 0,
          totalNet: 0,
          totalEPF: 0,
          totalESIC: 0,
          totalPT: 0,
          totalTDS: 0,
          monthsClosed: 0,
        },
      }
    );
  }, [db, selectedFY]);

  // 5-Year Cumulative Metrics
  const cumulative5Year = useMemo(() => {
    let totalGross = 0;
    let totalNet = 0;
    let totalEPF = 0;
    let totalTDS = 0;
    let totalMonths = 0;

    (Object.values(db.fiscalYears) as FiscalYearArchiveData[]).forEach((fy) => {
      totalGross += fy.annualTotals.totalGross;
      totalNet += fy.annualTotals.totalNet;
      totalEPF += fy.annualTotals.totalEPF;
      totalTDS += fy.annualTotals.totalTDS;
      totalMonths += fy.annualTotals.monthsClosed;
    });

    return {
      totalGross,
      totalNet,
      totalEPF,
      totalTDS,
      totalMonths,
    };
  }, [db]);

  // Filtered Months
  const filteredMonths = useMemo(() => {
    return currentArchive.months.filter((m) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        m.monthYear.toLowerCase().includes(q) ||
        m.status.toLowerCase().includes(q) ||
        m.approvedBy.toLowerCase().includes(q) ||
        m.records.some((r) =>
          String(r.Employee_Name || '').toLowerCase().includes(q) ||
          String(r.Employee_Code || '').toLowerCase().includes(q)
        )
      );
    });
  }, [currentArchive, searchQuery]);

  // Handle Archive Current Active Month
  const handleArchiveCurrentMonth = () => {
    if (!activeRecords || activeRecords.length === 0) {
      alert('No active payroll records found in current workspace to archive.');
      return;
    }
    setIsArchivingCurrent(true);
    setTimeout(() => {
      const updated = archiveMonthRegister(
        currentMonth,
        selectedFY,
        activeRecords,
        'Executive HR Director',
        'AUDITED'
      );
      setDb(updated);
      setIsArchivingCurrent(false);
      setImportStatus({
        type: 'success',
        message: `Successfully archived ${currentMonth} (${activeRecords.length} records) into JSON database!`,
      });
      setTimeout(() => setImportStatus(null), 4000);
    }, 400);
  };

  // Handle Import JSON Database File
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = importDatabaseFromJSON(content);
      if (res.success) {
        setDb(getFiveYearPayrollDatabase());
        setImportStatus({ type: 'success', message: res.message });
      } else {
        setImportStatus({ type: 'error', message: res.message });
      }
      setTimeout(() => setImportStatus(null), 5000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Title */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-indigo-900/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex items-center space-x-2.5 mb-2">
              <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center space-x-1">
                <Database className="w-3.5 h-3.5 mr-1" />
                <span>Structured JSON Database v2.4</span>
              </span>
              <span className="text-slate-400 text-xs">· 5-Year Historical Repository</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white">
              5-Year Corporate Payroll Archive
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Toggle between historical fiscal years, retrieve archived monthly salary registers, audit statutory EPFO/ESIC challans, and maintain immutable cryptographic JSON database records.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleArchiveCurrentMonth}
              disabled={isArchivingCurrent}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition shadow-md flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
            >
              <Archive className="w-4 h-4" />
              <span>{isArchivingCurrent ? 'Archiving...' : `Commit ${currentMonth}`}</span>
            </button>

            <button
              type="button"
              onClick={exportEntireDatabaseJSON}
              className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl border border-slate-700 transition shadow-md flex items-center space-x-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4 text-cyan-400" />
              <span>Export 5-Yr JSON</span>
            </button>

            <label className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition shadow-md flex items-center space-x-1.5 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Import Backup</span>
              <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* 5-Year Macro Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-800/80 text-xs">
          <div>
            <span className="text-slate-400 text-[11px] block">5-Yr Total Salary Disbursed</span>
            <strong className="text-white text-base font-extrabold font-mono mt-0.5 block">
              ₹{(cumulative5Year.totalGross / 10000000).toFixed(2)} Cr
            </strong>
            <span className="text-[10px] text-cyan-400">{cumulative5Year.totalMonths} Closed Months</span>
          </div>

          <div>
            <span className="text-slate-400 text-[11px] block">5-Yr Net Payouts (Bank NEFT)</span>
            <strong className="text-emerald-400 text-base font-extrabold font-mono mt-0.5 block">
              ₹{(cumulative5Year.totalNet / 10000000).toFixed(2)} Cr
            </strong>
            <span className="text-[10px] text-slate-400">Direct Bank Remittance</span>
          </div>

          <div>
            <span className="text-slate-400 text-[11px] block">5-Yr EPFO Remittance</span>
            <strong className="text-amber-400 text-base font-extrabold font-mono mt-0.5 block">
              ₹{(cumulative5Year.totalEPF / 100000).toFixed(1)} Lakhs
            </strong>
            <span className="text-[10px] text-slate-400">EE + ER Contributions</span>
          </div>

          <div>
            <span className="text-slate-400 text-[11px] block">5-Yr TDS Withholding</span>
            <strong className="text-indigo-300 text-base font-extrabold font-mono mt-0.5 block">
              ₹{(cumulative5Year.totalTDS / 100000).toFixed(1)} Lakhs
            </strong>
            <span className="text-[10px] text-slate-400">Income Tax Department</span>
          </div>
        </div>
      </div>

      {/* Notification Banner */}
      {importStatus && (
        <div
          className={`p-3.5 rounded-2xl flex items-center space-x-2 text-xs font-medium border animate-fadeIn ${
            importStatus.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {importStatus.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{importStatus.message}</span>
        </div>
      )}

      {/* 1. FISCAL YEAR TOGGLE BAR */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs">
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            <span>Select Historical Fiscal Year:</span>
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            Active Period: <strong>{currentArchive.period}</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          {fyList.map((fyKey) => {
            const isSelected = selectedFY === fyKey;
            const fyData = db.fiscalYears[fyKey];
            const isCurrent = fyKey === 'FY 2026-27';

            return (
              <button
                key={fyKey}
                type="button"
                onClick={() => setSelectedFY(fyKey)}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer relative ${
                  isSelected
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-md'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs">{fyKey}</span>
                  {isCurrent && (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded-sm ${
                        isSelected ? 'bg-indigo-800 text-white' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      CURRENT
                    </span>
                  )}
                </div>
                <div className={`text-[10px] mt-1 ${isSelected ? 'text-indigo-100' : 'text-slate-500'}`}>
                  {fyData?.annualTotals.monthsClosed || 12} / 12 Months
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. SELECTED FY METRICS CARD */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <span>{selectedFY} Annual Overview</span>
              <span className="text-xs font-normal text-slate-500">({currentArchive.period})</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Consolidated financial register for all 12 monthly pay cycles of {selectedFY}.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => exportFiscalYearJSON(selectedFY)}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-200 transition flex items-center space-x-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-indigo-600" />
              <span>Download {selectedFY} JSON</span>
            </button>
          </div>
        </div>

        {/* Financial Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-slate-500 block text-[11px]">Total Gross Salary</span>
            <strong className="text-slate-900 font-extrabold text-sm font-mono mt-0.5 block">
              ₹{(currentArchive.annualTotals.totalGross / 100000).toFixed(2)} Lakhs
            </strong>
            <span className="text-[10px] text-slate-400">CTC Outflow</span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-slate-500 block text-[11px]">Total Net Disbursed</span>
            <strong className="text-emerald-700 font-extrabold text-sm font-mono mt-0.5 block">
              ₹{(currentArchive.annualTotals.totalNet / 100000).toFixed(2)} Lakhs
            </strong>
            <span className="text-[10px] text-slate-400">Employee Accounts</span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-slate-500 block text-[11px]">EPFO Remittance</span>
            <strong className="text-indigo-700 font-extrabold text-sm font-mono mt-0.5 block">
              ₹{(currentArchive.annualTotals.totalEPF / 100000).toFixed(2)} Lakhs
            </strong>
            <span className="text-[10px] text-slate-400">EE + ER Provident</span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-slate-500 block text-[11px]">Income Tax TDS</span>
            <strong className="text-purple-700 font-extrabold text-sm font-mono mt-0.5 block">
              ₹{(currentArchive.annualTotals.totalTDS / 100000).toFixed(2)} Lakhs
            </strong>
            <span className="text-[10px] text-slate-400">Form 24Q Withholding</span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-slate-500 block text-[11px]">Average Headcount</span>
            <strong className="text-slate-900 font-extrabold text-sm font-mono mt-0.5 block">
              {currentArchive.annualTotals.averageHeadcount} Active
            </strong>
            <span className="text-[10px] text-emerald-600 font-semibold">100% Statutory Clear</span>
          </div>
        </div>
      </div>

      {/* 3. MONTHLY PAYROLL REGISTERS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">
              12 Monthly Registers for {selectedFY}
            </h3>
            <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {filteredMonths.length} Registers
            </span>
          </div>

          {/* Search Bar */}
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search month, approver or status..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Registers Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Pay Cycle</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">Headcount</th>
                <th className="py-3 px-4 text-right">Gross Salary</th>
                <th className="py-3 px-4 text-right">Net Payout</th>
                <th className="py-3 px-3 text-right">EPF (12%+12%)</th>
                <th className="py-3 px-3 text-right">TDS (Sec 192)</th>
                <th className="py-3 px-4">Audit Approval</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredMonths.map((m) => {
                const isCurrentMonth = m.monthYear === currentMonth;

                return (
                  <tr
                    key={m.monthYear}
                    className={`hover:bg-slate-50/80 transition ${
                      isCurrentMonth ? 'bg-indigo-50/40' : ''
                    }`}
                  >
                    {/* Month Name */}
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <div>
                          <strong className="text-slate-900 font-bold block">{m.monthYear}</strong>
                          <span className="text-[10px] text-slate-400 font-mono">{m.hash.slice(0, 16)}...</span>
                        </div>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          m.status === 'FROZEN'
                            ? 'bg-slate-100 text-slate-700 border border-slate-200'
                            : m.status === 'DISBURSED'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : m.status === 'AUDITED'
                            ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>

                    {/* Headcount */}
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-700">
                      {m.headcount}
                    </td>

                    {/* Gross */}
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      ₹{m.grossSalary.toLocaleString('en-IN')}
                    </td>

                    {/* Net */}
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                      ₹{m.netPayout.toLocaleString('en-IN')}
                    </td>

                    {/* EPF */}
                    <td className="py-3 px-3 text-right font-mono text-slate-600">
                      ₹{m.totalEPF.toLocaleString('en-IN')}
                    </td>

                    {/* TDS */}
                    <td className="py-3 px-3 text-right font-mono text-slate-600">
                      ₹{m.totalTDS.toLocaleString('en-IN')}
                    </td>

                    {/* Approved By */}
                    <td className="py-3 px-4">
                      <div className="text-[11px] text-slate-700 font-semibold truncate max-w-[140px]">
                        {m.approvedBy}
                      </div>
                      <span className="text-[10px] text-slate-400 block">{m.disbursedDate}</span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setInspectingMonth(m)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-800 transition cursor-pointer"
                          title="Inspect Employee Records"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onLoadMonthToWorkspace(m.monthYear, m.records);
                            alert(`Loaded ${m.monthYear} (${m.records.length} records) into active workspace!`);
                          }}
                          className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] transition cursor-pointer flex items-center space-x-1"
                          title="Load into Active Payroll Workspace"
                        >
                          <span>Load</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. MODAL: INSPECT MONTHLY REGISTER DETAIL */}
      {inspectingMonth && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 max-h-[85vh] flex flex-col text-xs text-slate-700">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <Archive className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Archived Register: {inspectingMonth.monthYear}
                  </h3>
                  <span className="text-[11px] text-slate-500 font-mono">
                    Audit Signature: {inspectingMonth.hash}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectingMonth(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Metrics Bar inside Modal */}
            <div className="grid grid-cols-4 gap-3 py-3 border-b border-slate-100 text-xs">
              <div>
                <span className="text-slate-400 text-[10px] block">Headcount</span>
                <strong className="text-slate-900 font-bold text-sm font-mono">{inspectingMonth.headcount}</strong>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Gross Salary</span>
                <strong className="text-slate-900 font-bold text-sm font-mono">₹{inspectingMonth.grossSalary.toLocaleString('en-IN')}</strong>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Net Payout</span>
                <strong className="text-emerald-700 font-bold text-sm font-mono">₹{inspectingMonth.netPayout.toLocaleString('en-IN')}</strong>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Approved By</span>
                <strong className="text-slate-700 font-bold text-xs truncate block">{inspectingMonth.approvedBy}</strong>
              </div>
            </div>

            {/* Records Table */}
            <div className="overflow-y-auto flex-1 my-3 border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider sticky top-0 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Emp Code</th>
                    <th className="py-2.5 px-3">Employee Name</th>
                    <th className="py-2.5 px-3">Department</th>
                    <th className="py-2.5 px-3 text-right">Basic</th>
                    <th className="py-2.5 px-3 text-right">Gross Salary</th>
                    <th className="py-2.5 px-3 text-right">PF Ded</th>
                    <th className="py-2.5 px-3 text-right">Net Salary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {inspectingMonth.records.slice(0, 50).map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono font-bold text-slate-700">{r.Employee_Code}</td>
                      <td className="py-2 px-3 text-slate-900 font-semibold">{r.Employee_Name}</td>
                      <td className="py-2 px-3 text-slate-500">{r.Department || 'Engineering'}</td>
                      <td className="py-2 px-3 text-right font-mono">₹{Number(r.BASIC_SALARY || 0).toLocaleString('en-IN')}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">₹{Number(r.Gross_Salary || 0).toLocaleString('en-IN')}</td>
                      <td className="py-2 px-3 text-right font-mono text-slate-600">₹{Number(r.PF_ded || 0).toLocaleString('en-IN')}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">₹{Number(r.Net_Salary || 0).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <span className="text-[11px] text-slate-400">
                Displaying first {Math.min(50, inspectingMonth.records.length)} of {inspectingMonth.records.length} archived records
              </span>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setInspectingMonth(null)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLoadMonthToWorkspace(inspectingMonth.monthYear, inspectingMonth.records);
                    setInspectingMonth(null);
                    alert(`Loaded ${inspectingMonth.monthYear} into active workspace!`);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-1.5 rounded-lg transition cursor-pointer flex items-center space-x-1"
                >
                  <span>Load into Active Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
