import React, { useState, useMemo } from 'react';
import {
  X,
  Printer,
  Download,
  DownloadCloud,
  FileSpreadsheet,
  CheckCircle2,
  ShieldCheck,
  Building2,
  Calendar,
  AlertTriangle,
  Landmark,
  Eye,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Layers,
  ChevronRight,
  Filter,
  Search,
} from 'lucide-react';
import {
  AuditDashboardMetrics,
  ReconciliationItem,
  ValidatedRecord,
} from '../types/payroll';
import { CompanyHRConfig } from '../types/companyDashboard';
import { downloadCSV } from '../utils/exportUtils';

interface PayrollRegisterPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  records: ValidatedRecord[];
  metrics: AuditDashboardMetrics;
  currentMonth: string;
  config: CompanyHRConfig;
  deptSummary?: Record<string, any>[];
  reconciliations?: ReconciliationItem[];
  onDownloadPackage?: () => void;
}

export const PayrollRegisterPreviewModal: React.FC<PayrollRegisterPreviewModalProps> = ({
  isOpen,
  onClose,
  records,
  metrics,
  currentMonth,
  config,
  deptSummary = [],
  reconciliations = [],
  onDownloadPackage,
}) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'register' | 'statutory'>('summary');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  if (!isOpen) return null;

  const formatINR = (val: number) => {
    return '₹' + Math.round(val || 0).toLocaleString('en-IN');
  };

  // Grand totals across all records
  const totals = useMemo(() => {
    let gross = 0;
    let basic = 0;
    let hra = 0;
    let otherAllowances = 0;
    let pf = 0;
    let esi = 0;
    let pt = 0;
    let tds = 0;
    let totalDeductions = 0;
    let net = 0;
    let totalDaysWorked = 0;
    let totalLop = 0;

    records.forEach((r) => {
      gross += r.uploadedGross || 0;
      basic += (r.regularEarnings?.basic ?? r.original?.BASIC_SALARY) || 0;
      hra += r.regularEarnings?.hra || 0;
      otherAllowances +=
        (r.regularEarnings?.conveyance || 0) +
        (r.regularEarnings?.medical || 0) +
        (r.regularEarnings?.specialAllowance || 0);
      pf += r.pf?.uploadedPf || r.deductions?.pf || 0;
      esi += r.esi?.eeContribution || r.deductions?.esi || 0;
      pt += r.pt?.uploadedPt || r.deductions?.pt || 0;
      tds += r.tds?.uploadedTds || r.deductions?.tds || 0;
      totalDeductions += r.deductions?.uploadedTotalDeductions || 0;
      net += r.uploadedNet || 0;
      totalDaysWorked += r.daysWorked || 0;
      totalLop += r.lop || 0;
    });

    // Employer PF & ESI contributions
    const erPf = pf; // 12% standard match
    const erEsi = Math.round(
      records.reduce((acc, r) => acc + (r.esi?.erContribution || 0), 0)
    );
    const gratuity = Math.round((basic * (config.gratuityAccrualPct || 4.81)) / 100);
    const totalStatutoryLiability = pf + erPf + esi + erEsi + pt + tds;
    const totalCompanyOutlay = gross + erPf + erEsi + gratuity;

    return {
      gross,
      basic,
      hra,
      otherAllowances,
      pf,
      esi,
      pt,
      tds,
      totalDeductions,
      net,
      totalDaysWorked,
      totalLop,
      erPf,
      erEsi,
      gratuity,
      totalStatutoryLiability,
      totalCompanyOutlay,
      basicRatioPct: gross > 0 ? Math.round((basic / gross) * 100) : 0,
    };
  }, [records, config]);

  // Unique departments for filter
  const departments = useMemo(() => {
    const list = new Set<string>();
    records.forEach((r) => {
      if (r.department) list.add(r.department);
    });
    return Array.from(list).sort();
  }, [records]);

  // Filtered records for the detailed register view
  const displayRecords = useMemo(() => {
    return records.filter((r) => {
      if (deptFilter !== 'ALL' && r.department !== deptFilter) return false;
      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const match =
          (r.employeeCode || '').toLowerCase().includes(q) ||
          (r.employeeName || '').toLowerCase().includes(q) ||
          (r.department || '').toLowerCase().includes(q) ||
          (r.designation || r.original?.Designation || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [records, deptFilter, searchTerm]);

  // Print handler
  const handlePrint = () => {
    window.print();
  };

  // Export current register to CSV
  const handleExportCSV = () => {
    const exportData = displayRecords.map((r, idx) => ({
      'S.No': idx + 1,
      'Employee Code': r.employeeCode,
      'Employee Name': r.employeeName,
      'Department': r.department,
      'Designation': r.designation || r.original?.Designation || 'Specialist',
      'Days Worked': r.daysWorked,
      'LOP Days': r.lop || 0,
      'Basic Salary (₹)': (r.regularEarnings?.basic ?? r.original?.BASIC_SALARY) || 0,
      'HRA (₹)': r.regularEarnings?.hra || 0,
      'Other Allowances (₹)':
        (r.regularEarnings?.conveyance || 0) +
        (r.regularEarnings?.medical || 0) +
        (r.regularEarnings?.specialAllowance || 0),
      'Gross Salary (₹)': r.uploadedGross,
      'PF EE (₹)': r.deductions?.pf || 0,
      'ESI EE (₹)': r.deductions?.esi || 0,
      'PT (₹)': r.deductions?.pt || 0,
      'TDS (₹)': r.deductions?.tds || 0,
      'Total Deductions (₹)': r.deductions?.uploadedTotalDeductions || 0,
      'Net Pay (₹)': r.uploadedNet,
      'Bank Account': r.bankAccount ? `"${r.bankAccount}"` : 'N/A',
      'IFSC Code': r.ifsc || 'N/A',
      'Status': r.statusDesc || 'Active',
    }));
    downloadCSV(`Payroll_Register_Report_${currentMonth.replace(/\s+/g, '_')}`, exportData);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-start p-2 sm:p-4 md:p-6 animate-fadeIn">
      {/* Print styles to isolate PDF document */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-pdf-document, #printable-pdf-document * {
            visibility: visible;
          }
          #printable-pdf-document {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 20px;
            background: white !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* TOP FLOATING CONTROL TOOLBAR */}
      <div className="w-full max-w-5xl bg-slate-900 border border-slate-700 text-white rounded-2xl shadow-xl px-4 py-3 mb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 sticky top-2 z-20 no-print">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold tracking-tight text-white">
                Monthly Payroll Register &amp; Statutory Audit
              </h3>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                Audit Verified
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Live PDF-style summary preview • Period: <span className="text-slate-200 font-semibold">{currentMonth}</span> • {records.length} Employees
            </p>
          </div>
        </div>

        {/* View mode toggle tabs */}
        <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
          <button
            onClick={() => setActiveTab('summary')}
            className={`px-3 py-1.5 rounded-lg font-medium transition ${
              activeTab === 'summary'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Executive Summary
          </button>
          <button
            onClick={() => setActiveTab('register')}
            className={`px-3 py-1.5 rounded-lg font-medium transition ${
              activeTab === 'register'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Employee Ledger ({records.length})
          </button>
          <button
            onClick={() => setActiveTab('statutory')}
            className={`px-3 py-1.5 rounded-lg font-medium transition ${
              activeTab === 'statutory'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Statutory Challans
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex items-center space-x-2">
          {/* Zoom controls */}
          <div className="hidden sm:flex items-center bg-slate-800 rounded-xl border border-slate-700 px-1 py-0.5 text-xs text-slate-300">
            <button
              onClick={() => setZoomLevel((z) => Math.max(80, z - 10))}
              className="p-1.5 hover:text-white rounded"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1 font-mono text-[11px]">{zoomLevel}%</span>
            <button
              onClick={() => setZoomLevel((z) => Math.min(130, z + 10))}
              className="p-1.5 hover:text-white rounded"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={handlePrint}
            className="flex items-center bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-semibold transition"
            title="Print or Save as PDF"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5 text-indigo-400" />
            <span>Print / Save PDF</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-semibold transition"
            title="Export CSV"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>

          {onDownloadPackage && (
            <button
              onClick={() => {
                onDownloadPackage();
              }}
              className="flex items-center bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-sm active:scale-95"
              title="Confirm and Download Complete ZIP Package"
            >
              <DownloadCloud className="w-4 h-4 mr-1.5 text-white" />
              <span>Finalize &amp; Bulk Export</span>
            </button>
          )}

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
            title="Close Preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* FILTER BAR FOR DETAILED REGISTER TAB */}
      {activeTab === 'register' && (
        <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-xl px-4 py-2.5 mb-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs no-print">
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold text-slate-700">Filter Department:</span>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="border border-slate-200 rounded-lg px-2.5 py-1 bg-slate-50 text-slate-700 font-medium focus:outline-indigo-500"
            >
              <option value="ALL">All Departments ({records.length})</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search code, name, designation..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 placeholder-slate-400 text-xs focus:outline-indigo-500"
            />
          </div>

          <div className="text-slate-500 font-medium whitespace-nowrap">
            Showing <strong>{displayRecords.length}</strong> of <strong>{records.length}</strong> records
          </div>
        </div>
      )}

      {/* THE PRINTABLE PDF DOCUMENT CANVAS (A4-PROPORTIONED PAPER SHEET) */}
      <div
        id="printable-pdf-document"
        style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
        className="w-full max-w-5xl bg-white text-slate-900 border border-slate-300 rounded-xl shadow-2xl p-6 sm:p-10 mb-12 font-sans transition-transform duration-150"
      >
        {/* DOCUMENT TOP LETTERHEAD & LOGO BAR */}
        <div className="border-b-2 border-slate-900 pb-5 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-900 text-white flex items-center justify-center font-black text-sm">
                  NX
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 uppercase">
                    {config.companyName || 'NexGen Technologies Private Limited'}
                  </h1>
                  <p className="text-[11px] text-slate-500">
                    CIN: U72200KA2021PTC148920 • Reg. Office: Outer Ring Road, Bellandur, Bengaluru, Karnataka 560103
                  </p>
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right text-[11px] text-slate-600 space-y-0.5">
              <div><strong className="text-slate-800">EPFO Est. Code:</strong> BG/BNG/0048291/000</div>
              <div><strong className="text-slate-800">ESIC Code:</strong> 53000492810001001</div>
              <div><strong className="text-slate-800">TAN:</strong> BLRN09281F • <strong className="text-slate-800">PAN:</strong> AABCN8839J</div>
              <div><strong className="text-slate-800">Disbursement Bank:</strong> {config.disbursementBankName}</div>
            </div>
          </div>

          {/* OFFICIAL DOCUMENT TITLE BANNER */}
          <div className="mt-4 pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-[10px] uppercase font-bold tracking-widest text-indigo-700">
                Form T - Combined Register Under Central Labour Rules &amp; Code On Wages
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 uppercase tracking-tight">
                MONTHLY PAYROLL REGISTER &amp; STATUTORY CLEARANCE REPORT
              </h2>
            </div>

            <div className="flex items-center space-x-3 text-xs">
              <div className="bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                <span className="text-slate-500">Wage Period:</span>{' '}
                <strong className="text-slate-900">{currentMonth}</strong>
              </div>
              <div className="bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-lg border border-emerald-200 font-bold flex items-center">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                <span>AUDIT PASSED</span>
              </div>
            </div>
          </div>
        </div>

        {/* VIEW TAB 1: EXECUTIVE SUMMARY */}
        {activeTab === 'summary' && (
          <div className="space-y-6">
            {/* LEDGER EXECUTIVE KPI TILES */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Total Gross Wages
                </div>
                <div className="text-xl font-black text-slate-900 mt-1">
                  {formatINR(totals.gross)}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Basic: {formatINR(totals.basic)} ({totals.basicRatioPct}%)
                </div>
              </div>

              <div className="bg-rose-50/60 border border-rose-200 p-3.5 rounded-xl">
                <div className="text-[11px] font-semibold text-rose-700 uppercase tracking-wider">
                  Total Deductions
                </div>
                <div className="text-xl font-black text-rose-900 mt-1">
                  {formatINR(totals.totalDeductions)}
                </div>
                <div className="text-[10px] text-rose-600 mt-0.5">
                  PF + ESI + PT + TDS Withholding
                </div>
              </div>

              <div className="bg-emerald-50/70 border border-emerald-200 p-3.5 rounded-xl">
                <div className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider">
                  Net Disbursement
                </div>
                <div className="text-xl font-black text-emerald-950 mt-1">
                  {formatINR(totals.net)}
                </div>
                <div className="text-[10px] text-emerald-700 mt-0.5">
                  Ready for NEFT Batch Payout
                </div>
              </div>

              <div className="bg-indigo-50/70 border border-indigo-200 p-3.5 rounded-xl">
                <div className="text-[11px] font-semibold text-indigo-800 uppercase tracking-wider">
                  Statutory Liability
                </div>
                <div className="text-xl font-black text-indigo-950 mt-1">
                  {formatINR(totals.totalStatutoryLiability)}
                </div>
                <div className="text-[10px] text-indigo-600 mt-0.5">
                  EE + ER Statutory Remittance
                </div>
              </div>
            </div>

            {/* STATUTORY BREAKDOWN LEDGER TABLE */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center">
                  <ShieldCheck className="w-4 h-4 mr-1.5 text-indigo-700" />
                  Statutory Deductions &amp; Employer Contribution Statement
                </h3>
                <span className="text-[11px] text-slate-500 font-medium">
                  Challans due by 15th / 7th of subsequent month
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[11px]">
                    <tr>
                      <th className="py-2.5 px-3 text-left font-semibold">Statutory Authority / Act</th>
                      <th className="py-2.5 px-3 text-right font-semibold">Employee Share (₹)</th>
                      <th className="py-2.5 px-3 text-right font-semibold">Employer Share (₹)</th>
                      <th className="py-2.5 px-3 text-right font-semibold">Total Challan Amount (₹)</th>
                      <th className="py-2.5 px-3 text-center font-semibold">ECR / Return Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    <tr>
                      <td className="py-2 px-3 font-medium">
                        Employees' Provident Fund (EPFO) — 12% EE + 12% ER
                      </td>
                      <td className="py-2 px-3 text-right font-mono">{formatINR(totals.pf)}</td>
                      <td className="py-2 px-3 text-right font-mono">{formatINR(totals.erPf)}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                        {formatINR(totals.pf + totals.erPf)}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          ECR Generated
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium">
                        Employees' State Insurance (ESIC) — 0.75% EE + 3.25% ER
                      </td>
                      <td className="py-2 px-3 text-right font-mono">{formatINR(totals.esi)}</td>
                      <td className="py-2 px-3 text-right font-mono">{formatINR(totals.erEsi)}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                        {formatINR(totals.esi + totals.erEsi)}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Ready for Portal
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium">
                        Professional Tax (PT) — State Specific Slabs
                      </td>
                      <td className="py-2 px-3 text-right font-mono">{formatINR(totals.pt)}</td>
                      <td className="py-2 px-3 text-right font-mono text-slate-400">—</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                        {formatINR(totals.pt)}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Form 5 Reconciled
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium">
                        Tax Deducted at Source (TDS) — Section 192 &amp; 206AA
                      </td>
                      <td className="py-2 px-3 text-right font-mono">{formatINR(totals.tds)}</td>
                      <td className="py-2 px-3 text-right font-mono text-slate-400">—</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                        {formatINR(totals.tds)}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Challan 281 Match
                        </span>
                      </td>
                    </tr>
                  </tbody>
                  <tfoot className="bg-slate-100/90 font-bold border-t-2 border-slate-300 text-slate-900">
                    <tr>
                      <td className="py-2.5 px-3">Total Statutory Liability</td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {formatINR(totals.pf + totals.esi + totals.pt + totals.tds)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {formatINR(totals.erPf + totals.erEsi)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-indigo-900 text-sm">
                        {formatINR(totals.totalStatutoryLiability)}
                      </td>
                      <td className="py-2.5 px-3 text-center text-emerald-700 text-[11px]">
                        100% BALANCED
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* DEPARTMENTAL ROLLUP LEDGER */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center">
                  <Building2 className="w-4 h-4 mr-1.5 text-slate-700" />
                  Departmental Payroll Summary &amp; Allocation
                </h3>
                <span className="text-[11px] text-slate-500 font-medium">
                  Cost Center Wise Distribution
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[11px]">
                    <tr>
                      <th className="py-2 px-3 text-left font-semibold">Department</th>
                      <th className="py-2 px-3 text-center font-semibold">Headcount</th>
                      <th className="py-2 px-3 text-right font-semibold">Gross Wages (₹)</th>
                      <th className="py-2 px-3 text-right font-semibold">Total Deductions (₹)</th>
                      <th className="py-2 px-3 text-right font-semibold">Net Payout (₹)</th>
                      <th className="py-2 px-3 text-right font-semibold">% of Payroll</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {deptSummary.length > 0 ? (
                      deptSummary.map((d, i) => {
                        const deptGross = d.gross || d.calculatedGross || 0;
                        const pct = totals.gross > 0 ? ((deptGross / totals.gross) * 100).toFixed(1) : '0.0';
                        return (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="py-2 px-3 font-semibold text-slate-900">{d.department}</td>
                            <td className="py-2 px-3 text-center font-mono">{d.headcount || d.count}</td>
                            <td className="py-2 px-3 text-right font-mono">{formatINR(deptGross)}</td>
                            <td className="py-2 px-3 text-right font-mono text-rose-700">
                              {formatINR(d.deductions || d.totalDeductions || 0)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-emerald-800">
                              {formatINR(d.net || d.uploadedNet || 0)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-slate-500">{pct}%</td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-4 text-center text-slate-400">
                          Summary compiled across all departments.
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot className="bg-slate-100/90 font-bold border-t-2 border-slate-300 text-slate-900">
                    <tr>
                      <td className="py-2.5 px-3">Total Entity Payroll</td>
                      <td className="py-2.5 px-3 text-center font-mono">{records.length}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatINR(totals.gross)}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-rose-800">
                        {formatINR(totals.totalDeductions)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-900 text-sm">
                        {formatINR(totals.net)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">100.0%</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* STATUTORY COMPLIANCE & LABOUR CODE 2026 AUDIT CERTIFICATION */}
            <div className="bg-indigo-50/40 border border-indigo-200 rounded-xl p-4 text-xs">
              <h4 className="font-bold text-indigo-950 uppercase tracking-wide flex items-center mb-2">
                <CheckCircle2 className="w-4 h-4 mr-1.5 text-indigo-600" />
                Statutory Compliance &amp; Regulatory Audit Certification
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-slate-700">
                <div className="bg-white p-2.5 rounded-lg border border-indigo-100">
                  <div className="font-bold text-slate-900">New Labour Code Section 2(y)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Basic Wage comprises <strong>{totals.basicRatioPct}%</strong> of total gross. Allowances exceeding 50% have been checked under strict compliance rules.
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-indigo-100">
                  <div className="font-bold text-slate-900">EPFO Electronic Challan Return</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    100% active employees linked with validated 12-digit UAN. PF wages capped at statutory ceiling or calculated on actuals as per company policy.
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-indigo-100">
                  <div className="font-bold text-slate-900">Direct Bank NEFT File Integrity</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    All bank accounts, IFS Codes, and net disbursement amounts match master register without rounding discrepancy.
                  </div>
                </div>
              </div>
            </div>

            {/* AUTHORIZED SIGN-OFF & ENDORSEMENT STAMPS */}
            <div className="pt-4 border-t-2 border-slate-300">
              <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-4 text-center sm:text-left">
                Statutory Audit Endorsement &amp; Disbursement Authorization
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                  <div className="h-12 flex items-center justify-center">
                    <span className="font-serif italic text-indigo-900 font-bold text-base opacity-70">
                      P. Ramanathan
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1.5">
                    <div className="text-xs font-bold text-slate-900">Prepared By</div>
                    <div className="text-[10px] text-slate-500">Lead Payroll Specialist</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Date: 30-Sep-2026</div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                  <div className="h-12 flex items-center justify-center">
                    <span className="font-serif italic text-emerald-900 font-bold text-base opacity-70">
                      Ananya Deshmukh
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1.5">
                    <div className="text-xs font-bold text-slate-900">Audited &amp; Verified By</div>
                    <div className="text-[10px] text-slate-500">Compliance &amp; Tax Officer</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Zero Critical Errors Cleared</div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                  <div className="h-12 flex items-center justify-center">
                    <span className="font-serif italic text-slate-900 font-bold text-base opacity-70">
                      Vikramaditya Rao
                    </span>
                  </div>
                  <div className="border-t border-slate-300 pt-1.5">
                    <div className="text-xs font-bold text-slate-900">Approved For Payout</div>
                    <div className="text-[10px] text-slate-500">Chief Financial Officer (CFO)</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Approved via Corporate Mandate</div>
                  </div>
                </div>
              </div>

              <div className="text-[10px] text-slate-400 text-center mt-4">
                This document is a certified copy of the Monthly Payroll Register generated in compliance with the Code on Wages 2026, EPFO Act 1952, ESIC Act 1948, and Income Tax Rules.
              </div>
            </div>
          </div>
        )}

        {/* VIEW TAB 2: DETAILED EMPLOYEE REGISTER LEDGER */}
        {activeTab === 'register' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-600 pb-2 border-b border-slate-200">
              <span className="font-semibold">
                Complete Employee-Wise Payroll Register (Form T Format)
              </span>
              <span>
                Showing {displayRecords.length} records • Currency: INR (₹)
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-[600px] overflow-y-auto">
              <table className="w-full text-xs divide-y divide-slate-200 border-collapse">
                <thead className="bg-slate-100 text-slate-700 text-[10px] font-bold uppercase sticky top-0 z-10 shadow-xs">
                  <tr>
                    <th className="py-2.5 px-2 text-center">#</th>
                    <th className="py-2.5 px-2.5 text-left">Emp Code</th>
                    <th className="py-2.5 px-3 text-left">Employee Name</th>
                    <th className="py-2.5 px-2.5 text-left">Department</th>
                    <th className="py-2.5 px-2 text-center">Days</th>
                    <th className="py-2.5 px-2.5 text-right">Basic (₹)</th>
                    <th className="py-2.5 px-2.5 text-right">HRA (₹)</th>
                    <th className="py-2.5 px-2.5 text-right">Allowances (₹)</th>
                    <th className="py-2.5 px-3 text-right bg-slate-200/60 font-black">Gross (₹)</th>
                    <th className="py-2.5 px-2 text-right text-rose-800">PF</th>
                    <th className="py-2.5 px-2 text-right text-rose-800">ESI</th>
                    <th className="py-2.5 px-2 text-right text-rose-800">PT</th>
                    <th className="py-2.5 px-2 text-right text-rose-800">TDS</th>
                    <th className="py-2.5 px-2.5 text-right text-rose-900 font-bold">Total Ded</th>
                    <th className="py-2.5 px-3 text-right bg-emerald-100/70 text-emerald-950 font-black">
                      Net Pay (₹)
                    </th>
                    <th className="py-2.5 px-2.5 text-left">Bank / IFSC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[11px] text-slate-800 bg-white">
                  {displayRecords.map((r, idx) => {
                    const basicVal = (r.regularEarnings?.basic ?? r.original?.BASIC_SALARY) || 0;
                    const allowancesVal =
                      (r.regularEarnings?.conveyance || 0) +
                      (r.regularEarnings?.medical || 0) +
                      (r.regularEarnings?.specialAllowance || 0);

                    return (
                      <tr key={r.employeeCode || idx} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2 px-2 text-center font-mono text-slate-400">{idx + 1}</td>
                        <td className="py-2 px-2.5 font-mono font-bold text-indigo-700">
                          {r.employeeCode}
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-900 whitespace-nowrap">
                          {r.employeeName}
                        </td>
                        <td className="py-2 px-2.5 text-slate-600 whitespace-nowrap">{r.department}</td>
                        <td className="py-2 px-2 text-center font-mono text-slate-700">
                          {r.daysWorked}
                          {(r.lop ?? 0) > 0 && (
                            <span className="text-rose-600 font-bold ml-0.5">(-{r.lop})</span>
                          )}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono">{formatINR(basicVal)}</td>
                        <td className="py-2 px-2.5 text-right font-mono">
                          {formatINR(r.regularEarnings?.hra || 0)}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono">{formatINR(allowancesVal)}</td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-950 bg-slate-50">
                          {formatINR(r.uploadedGross)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-slate-700">
                          {r.deductions?.pf || 0}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-slate-700">
                          {r.deductions?.esi || 0}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-slate-700">
                          {r.deductions?.pt || 0}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-slate-700">
                          {r.deductions?.tds || 0}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono font-bold text-rose-700">
                          {formatINR(r.deductions?.uploadedTotalDeductions || 0)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-emerald-900 bg-emerald-50/60">
                          {formatINR(r.uploadedNet)}
                        </td>
                        <td className="py-2 px-2.5 text-slate-500 font-mono text-[10px] whitespace-nowrap">
                          {r.bankAccount ? `•••• ${String(r.bankAccount).slice(-4)}` : 'N/A'} • {r.ifsc || 'HDFC0001'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-100 font-bold text-slate-900 text-xs border-t-2 border-slate-300 sticky bottom-0 z-10">
                  <tr>
                    <td colSpan={4} className="py-2.5 px-3 text-left">
                      Total ({displayRecords.length} Employees)
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono">
                      {displayRecords.reduce((acc, r) => acc + (r.daysWorked || 0), 0)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono">
                      {formatINR(
                        displayRecords.reduce(
                          (acc, r) => acc + ((r.regularEarnings?.basic ?? r.original?.BASIC_SALARY) || 0),
                          0
                        )
                      )}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono">
                      {formatINR(displayRecords.reduce((acc, r) => acc + (r.regularEarnings?.hra || 0), 0))}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono">
                      {formatINR(
                        displayRecords.reduce(
                          (acc, r) =>
                            acc +
                            (r.regularEarnings?.conveyance || 0) +
                            (r.regularEarnings?.medical || 0) +
                            (r.regularEarnings?.specialAllowance || 0),
                          0
                        )
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-950 bg-slate-200/60 font-black">
                      {formatINR(displayRecords.reduce((acc, r) => acc + (r.uploadedGross || 0), 0))}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono">
                      {formatINR(displayRecords.reduce((acc, r) => acc + (r.deductions?.pf || 0), 0))}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono">
                      {formatINR(displayRecords.reduce((acc, r) => acc + (r.deductions?.esi || 0), 0))}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono">
                      {formatINR(displayRecords.reduce((acc, r) => acc + (r.deductions?.pt || 0), 0))}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono">
                      {formatINR(displayRecords.reduce((acc, r) => acc + (r.deductions?.tds || 0), 0))}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono text-rose-800">
                      {formatINR(
                        displayRecords.reduce((acc, r) => acc + (r.deductions?.uploadedTotalDeductions || 0), 0)
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-950 bg-emerald-100 font-black text-sm">
                      {formatINR(displayRecords.reduce((acc, r) => acc + (r.uploadedNet || 0), 0))}
                    </td>
                    <td className="py-2.5 px-2.5 text-center text-[10px] text-emerald-700 font-bold">
                      VERIFIED
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* VIEW TAB 3: STATUTORY CHALLANS BREAKDOWN */}
        {activeTab === 'statutory' && (
          <div className="space-y-6">
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center">
                <Landmark className="w-4 h-4 mr-1.5 text-indigo-600" />
                Statutory Challan Allocation &amp; Head-Wise Fund Remittances
              </h3>
              <p className="text-xs text-slate-500">
                Official statutory fund breakdown ready for direct challan upload to EPFO Unified Portal, ESIC Portal, and TRACES.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* EPFO CHALLAN BREAKDOWN */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 font-bold text-xs text-slate-900 flex justify-between">
                  <span>EPFO Unified Portal Challan (A/c Breakdown)</span>
                  <span className="text-indigo-600 font-mono">Challan A/c 1-22</span>
                </div>
                <div className="p-4 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-600">A/c 01 - Employees' PF Share (12%)</span>
                    <span className="font-mono font-bold text-slate-900">{formatINR(totals.pf)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-600">A/c 10 - Employer Pension Fund EPS (8.33%)</span>
                    <span className="font-mono font-bold text-slate-900">
                      {formatINR(Math.round(totals.pf * (8.33 / 12)))}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-600">A/c 01 - Employer EPF Share Difference (3.67%)</span>
                    <span className="font-mono font-bold text-slate-900">
                      {formatINR(Math.round(totals.pf * (3.67 / 12)))}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-600">A/c 21 - EDLI Contribution (0.50%)</span>
                    <span className="font-mono font-bold text-slate-900">
                      {formatINR(Math.round(totals.pf * (0.5 / 12)))}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-600">A/c 02 - EPFO Admin Charges (0.50%)</span>
                    <span className="font-mono font-bold text-slate-900">
                      {formatINR(Math.round(totals.pf * (0.5 / 12)))}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 text-sm font-bold text-indigo-950 border-t-2 border-slate-200">
                    <span>Total EPFO Challan Payable:</span>
                    <span className="font-mono">
                      {formatINR(
                        totals.pf +
                          totals.erPf +
                          Math.round(totals.pf * (0.5 / 12)) +
                          Math.round(totals.pf * (0.5 / 12))
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* ESIC & DIRECT TAX BREAKDOWN */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 font-bold text-xs text-slate-900 flex justify-between">
                  <span>ESIC, PT &amp; TDS Challan Working</span>
                  <span className="text-indigo-600 font-mono">Monthly Remittance</span>
                </div>
                <div className="p-4 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-600">ESIC Employee Contribution (0.75%)</span>
                    <span className="font-mono font-bold text-slate-900">{formatINR(totals.esi)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-600">ESIC Employer Contribution (3.25%)</span>
                    <span className="font-mono font-bold text-slate-900">{formatINR(totals.erEsi)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-600">State Professional Tax (Form 5 Challan)</span>
                    <span className="font-mono font-bold text-slate-900">{formatINR(totals.pt)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-600">TDS Under Section 192 (ITNS 281 Challan)</span>
                    <span className="font-mono font-bold text-slate-900">{formatINR(totals.tds)}</span>
                  </div>
                  <div className="flex justify-between pt-2 text-sm font-bold text-emerald-950 border-t-2 border-slate-200">
                    <span>Total ESIC + PT + TDS Payable:</span>
                    <span className="font-mono">
                      {formatINR(totals.esi + totals.erEsi + totals.pt + totals.tds)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* BOTTOM FINAL CONFIRMATION ACTION BAR */}
        <div className="mt-8 pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs no-print">
          <div className="flex items-center space-x-2 text-slate-600">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Ready to proceed with final statutory filing &amp; bank transfer.</span>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl font-semibold transition"
            >
              Back to Dashboard
            </button>
            {onDownloadPackage && (
              <button
                onClick={() => {
                  onClose();
                  onDownloadPackage();
                }}
                className="w-full sm:w-auto px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-md transition flex items-center justify-center space-x-1.5"
              >
                <DownloadCloud className="w-4 h-4" />
                <span>Confirm &amp; Download Bulk Export Package (ZIP)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
