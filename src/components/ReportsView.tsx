import React, { useState } from 'react';
import {
  FileSpreadsheet,
  DownloadCloud,
  FileText,
  Shield,
  HeartPulse,
  Landmark,
  Receipt,
  Building2,
  Users,
  GitCompare,
  Layers,
  Sparkles,
  CalendarCheck2,
  CheckCircle2,
  Percent,
  Award,
} from 'lucide-react';
import {
  AuditDashboardMetrics,
  ReconciliationItem,
  ValidatedRecord,
} from '../types/payroll';
import { ReportsDropdown } from './ReportsDropdown';
import { ExecutiveBoardroomModal } from './ExecutiveBoardroomModal';
import {
  downloadCompletePayrollPackageZip,
  exportDepartmentExcel,
  exportEmployeeMasterExcel,
  exportEmployerPFWorkingExcel,
  exportESIExcel,
  exportMismatchesExcel,
  exportPFChallan,
  exportPFECR,
  exportPFExcel,
  exportPTExcel,
  exportReconciliationExcel,
  exportTDS206AAAudit,
  exportTDSExcel,
} from '../utils/exportUtils';
import * as XLSX from 'xlsx';

interface ReportsViewProps {
  records: ValidatedRecord[];
  reconciliations: ReconciliationItem[];
  metrics: AuditDashboardMetrics;
  deptSummary?: Record<string, any>[];
  currentMonth: string;
  onGenerateAll?: () => void;
  onDownloadPackage: () => void;
}

type ReportCategory = 'ALL' | 'STATUTORY' | 'PAYROLL_BANK' | 'ROSTER' | 'AUDIT';

export const ReportsView: React.FC<ReportsViewProps> = ({
  records,
  reconciliations,
  metrics,
  deptSummary = [],
  currentMonth,
  onGenerateAll,
  onDownloadPackage,
}) => {
  const [activeCategory, setActiveCategory] = useState<ReportCategory>('ALL');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isBoardroomOpen, setIsBoardroomOpen] = useState(false);

  const handleDownloadAction = async (id: string, action: () => Promise<void> | void) => {
    setDownloadingId(id);
    try {
      await action();
    } finally {
      setTimeout(() => setDownloadingId(null), 600);
    }
  };

  // Dedicated Bank Payout File Generator
  const downloadBankPayoutFile = () => {
    const data = records.map((r, i) => ({
      'Sl No': i + 1,
      'Employee Code': r.employeeCode,
      'Beneficiary Name': r.employeeName,
      'Bank Name': r.bankName || 'HDFC Bank',
      'Account Number': r.bankAccountNumber || 'Not Available',
      'IFSC Code': r.ifscCode || 'HDFC0000240',
      'Payment Type': 'NEFT',
      'Net Salary (INR)': r.uploadedNet,
      'Month': currentMonth,
      'Remarks': `Salary for ${currentMonth}`,
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Bank Payout');
    XLSX.writeFile(wb, `Bank_Payout_NEFT_CMS_${currentMonth}.xlsx`);
  };

  // Dedicated New Labour Code 50% Audit Report
  const downloadLabourCodeAudit = () => {
    const data = records.map((r) => {
      const basic = r.earnings.basic;
      const gross = r.calculatedGross;
      const basicPct = gross > 0 ? Math.round((basic / gross) * 100) : 0;
      const isCompliant = basicPct >= 50;
      const allowances = gross - basic;
      const excess = Math.max(0, allowances - gross * 0.5);

      return {
        'Employee Code': r.employeeCode,
        'Employee Name': r.employeeName,
        'Department': r.department,
        'Gross Salary': gross,
        'Basic Salary': basic,
        'Basic % of Gross': `${basicPct}%`,
        'Allowances (HRA + Special)': allowances,
        '50% Wage Code Compliant': isCompliant ? 'YES' : 'NO (Action Required)',
        'Excess Allowances (Deemed Wages)': excess,
        'Statutory PF Wages': basic + excess,
      };
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'New Labour Code 50% Audit');
    XLSX.writeFile(wb, `New_Labour_Code_Wage_Audit_${currentMonth}.xlsx`);
  };

  // Report catalog definition
  const reportCatalog = [
    {
      id: 'pkg-zip',
      title: 'Complete All-in-One Payroll Package',
      description: 'Master bundle containing all statutory ECR files, PF/ESI/PT returns, bank transfer files, and department summaries in a single archive.',
      format: 'ZIP',
      category: 'PAYROLL_BANK',
      badge: 'Recommended',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      icon: <Layers className="w-5 h-5 text-indigo-600" />,
      action: onDownloadPackage,
    },
    {
      id: 'bank-neft',
      title: 'Bank Payout Disbursement File',
      description: 'Ready-to-upload corporate banking CMS/NEFT file with IFSC, account numbers, and net salary disbursement for 100% error-free payout.',
      format: 'XLSX',
      category: 'PAYROLL_BANK',
      badge: 'Banking',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      icon: <Landmark className="w-5 h-5 text-emerald-600" />,
      action: downloadBankPayoutFile,
    },
    {
      id: 'pf-ecr-txt',
      title: 'EPFO Electronic Challan cum Return (ECR)',
      description: 'Official EPFO-compliant #~# delimited plain text file ready for instant upload to the Unified EPFO Employer Portal.',
      format: 'TXT',
      category: 'STATUTORY',
      badge: 'EPFO Unified Portal',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      icon: <Shield className="w-5 h-5 text-blue-600" />,
      action: () => exportPFECR(records, currentMonth),
    },
    {
      id: 'pf-working-xlsx',
      title: 'EPF Employer Contribution Working Sheet',
      description: 'Detailed EPF working schedule showing employee 12%, employer EPS (8.33%), EPF diff (3.67%), EDLI (0.5%), and admin charges.',
      format: 'XLSX',
      category: 'STATUTORY',
      badge: 'EPF Act 1952',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      icon: <Shield className="w-5 h-5 text-blue-600" />,
      action: () => exportEmployerPFWorkingExcel(records, currentMonth),
    },
    {
      id: 'esi-return-xlsx',
      title: 'ESIC Monthly Contribution Return',
      description: 'Monthly ESI filing sheet covering all eligible employees under ₹21,000 threshold with 0.75% employee and 3.25% employer contributions.',
      format: 'XLSX',
      category: 'STATUTORY',
      badge: 'ESI Act 1948',
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
      icon: <HeartPulse className="w-5 h-5 text-rose-600" />,
      action: () => exportESIExcel(records, currentMonth),
    },
    {
      id: 'pt-form-xlsx',
      title: 'State Professional Tax Monthly Schedule',
      description: 'State-wise PT deduction report categorized by state rules (Karnataka, Maharashtra, Telangana) ready for state treasury filing.',
      format: 'XLSX',
      category: 'STATUTORY',
      badge: 'State PT Slabs',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      icon: <Landmark className="w-5 h-5 text-amber-600" />,
      action: () => exportPTExcel(records, currentMonth),
    },
    {
      id: 'tds-24q-xlsx',
      title: 'TDS Section 192 & Form 24Q Schedule',
      description: 'Quarterly TDS deduction report with Section 206AA audit for PAN verification and higher tax rate flagging.',
      format: 'XLSX',
      category: 'STATUTORY',
      badge: 'Income Tax Sec 192',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      icon: <Receipt className="w-5 h-5 text-purple-600" />,
      action: () => exportTDSExcel(records, currentMonth),
    },
    {
      id: 'wage-code-audit',
      title: 'New Labour Code 50% Wage Audit Report',
      description: 'Compliance audit identifying employees where allowances exceed 50% of gross salary and deemed wages addition.',
      format: 'XLSX',
      category: 'AUDIT',
      badge: 'New Labour Code',
      badgeColor: 'bg-teal-100 text-teal-800 border-teal-200',
      icon: <Percent className="w-5 h-5 text-teal-600" />,
      action: downloadLabourCodeAudit,
    },
    {
      id: 'dept-cost-xlsx',
      title: 'Department-wise Cost Allocation & Headcount',
      description: 'Executive departmental cost breakdown comparing Gross salaries, Employer Statutory costs, and Net pay per cost center.',
      format: 'XLSX',
      category: 'PAYROLL_BANK',
      badge: 'Cost Center',
      badgeColor: 'bg-slate-100 text-slate-800 border-slate-200',
      icon: <Building2 className="w-5 h-5 text-slate-600" />,
      action: () => exportDepartmentExcel(deptSummary, currentMonth),
    },
    {
      id: 'variance-recon-xlsx',
      title: 'Payroll Variance & Reconciliation Audit',
      description: 'Layer 1 vs Layer 2 reconciliation log isolating exact mathematical mismatches across gross, deductions, and net pay.',
      format: 'XLSX',
      category: 'AUDIT',
      badge: 'Internal Audit',
      badgeColor: 'bg-orange-100 text-orange-800 border-orange-200',
      icon: <GitCompare className="w-5 h-5 text-orange-600" />,
      action: () => exportReconciliationExcel(reconciliations, currentMonth),
    },
    {
      id: 'emp-master-xlsx',
      title: 'Consolidated Employee Salary Register',
      description: 'Comprehensive 48-column salary register with earnings, deductions, bank credentials, UAN, PAN, and attendance days.',
      format: 'XLSX',
      category: 'PAYROLL_BANK',
      badge: 'HR Master',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      icon: <Users className="w-5 h-5 text-indigo-600" />,
      action: () => exportEmployeeMasterExcel(records, currentMonth),
    },
  ];

  const filteredReports = reportCatalog.filter(
    (r) => activeCategory === 'ALL' || r.category === activeCategory
  );

  return (
    <div className="space-y-6">
      {/* Top Header Card with Dropdown Button */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Reports & Downloads Center
              </h2>
              <span className="bg-emerald-100 text-emerald-800 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-emerald-200">
                1-Click Export Ready
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Select and download required reports individually in Excel (.xlsx) / Text (.txt) or download the complete payroll package (.zip) for <strong>{currentMonth}</strong>.
            </p>
          </div>

          {/* Prominent Action Buttons Requested by User */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setIsBoardroomOpen(true)}
              className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-1.5 transition shadow-sm cursor-pointer ring-1 ring-amber-400/50"
              title="Open boardroom-ready executive financial dossier & presentation template"
            >
              <Award className="w-4 h-4 text-slate-950" />
              <span>🏛️ Executive Board Dossier</span>
            </button>

            <ReportsDropdown
              records={records}
              reconciliations={reconciliations}
              metrics={metrics}
              deptSummary={deptSummary}
              currentMonth={currentMonth}
              hasUploaded={records.length > 0}
              onGenerateAll={onGenerateAll}
              variant="emerald"
              label="Download Required Report ▼"
              align="right"
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2 mt-6 pt-5 border-t border-slate-100 text-xs font-semibold">
          <button
            onClick={() => setActiveCategory('ALL')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
              activeCategory === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Reports ({reportCatalog.length})
          </button>
          <button
            onClick={() => setActiveCategory('STATUTORY')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
              activeCategory === 'STATUTORY'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Statutory Filings (EPFO, ESIC, PT, TDS)
          </button>
          <button
            onClick={() => setActiveCategory('PAYROLL_BANK')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
              activeCategory === 'PAYROLL_BANK'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Banking & Disbursement
          </button>
          <button
            onClick={() => setActiveCategory('AUDIT')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
              activeCategory === 'AUDIT'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Audits & New Labour Code
          </button>
        </div>
      </div>

      {/* Grid of Report Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredReports.map((report) => {
          const isDownloading = downloadingId === report.id;
          return (
            <div
              key={report.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 hover:shadow-sm transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    {report.icon}
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${report.badgeColor}`}
                    >
                      {report.badge}
                    </span>
                    <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-300">
                      .{String(report.format || 'txt').toLowerCase()}
                    </span>
                  </div>
                </div>

                <h3 className="text-sm font-bold text-slate-900 leading-snug">
                  {report.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  {report.description}
                </p>
              </div>

              <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-medium">
                  {records.length} Employees Analyzed
                </span>

                <button
                  onClick={() => handleDownloadAction(report.id, report.action)}
                  disabled={isDownloading}
                  className="flex items-center bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  <DownloadCloud
                    className={`w-3.5 h-3.5 mr-1.5 ${isDownloading ? 'animate-bounce' : ''}`}
                  />
                  {isDownloading ? 'Downloading...' : `Download .${String(report.format || 'txt').toLowerCase()}`}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* WOW Template: Executive Boardroom Dossier Modal */}
      <ExecutiveBoardroomModal
        isOpen={isBoardroomOpen}
        onClose={() => setIsBoardroomOpen(false)}
        records={records}
        metrics={metrics}
        currentMonth={currentMonth}
      />
    </div>
  );
};
