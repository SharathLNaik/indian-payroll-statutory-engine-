import React, { useState, useRef, useEffect } from 'react';
import {
  DownloadCloud,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  Shield,
  HeartPulse,
  Landmark,
  Receipt,
  Building2,
  Users,
  Scale,
  AlertTriangle,
  Sparkles,
  Layers,
} from 'lucide-react';
import {
  AuditDashboardMetrics,
  ReconciliationItem,
  ValidatedRecord,
} from '../types/payroll';
import {
  downloadCompletePayrollPackageZip,
  downloadSeparateEntityPackagesZip,
  downloadCSV,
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
import { downloadPayrollRegisterTemplate } from '../utils/templateGenerator';

export interface ReportsDropdownProps {
  records: ValidatedRecord[];
  reconciliations: ReconciliationItem[];
  metrics: AuditDashboardMetrics;
  deptSummary?: Record<string, any>[];
  currentMonth: string;
  hasUploaded: boolean;
  onGenerateAll?: () => void;
  variant?: 'header' | 'emerald' | 'indigo' | 'outline' | 'compact';
  label?: string;
  align?: 'left' | 'right';
  className?: string;
}

export const ReportsDropdown: React.FC<ReportsDropdownProps> = ({
  records,
  reconciliations,
  metrics,
  deptSummary = [],
  currentMonth,
  hasUploaded,
  onGenerateAll,
  variant = 'indigo',
  label = 'Generate & Export Reports',
  align = 'right',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleAction = (action: () => void | Promise<void>) => {
    setIsOpen(false);
    action();
  };

  const handleDownloadZip = async () => {
    if (!hasUploaded || records.length === 0) return;
    try {
      setIsExportingZip(true);
      await downloadCompletePayrollPackageZip(
        currentMonth,
        records,
        reconciliations,
        metrics,
        deptSummary
      );
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleDownloadEntityZip = async () => {
    if (!hasUploaded || records.length === 0) return;
    try {
      setIsExportingZip(true);
      await downloadSeparateEntityPackagesZip(
        currentMonth,
        records,
        reconciliations,
        metrics,
        deptSummary
      );
    } finally {
      setIsExportingZip(false);
    }
  };

  // Button styles based on variant
  const getButtonStyles = () => {
    switch (variant) {
      case 'header':
        return 'bg-slate-800 hover:bg-slate-700 text-indigo-200 border border-slate-700 hover:border-indigo-500/50 shadow-sm';
      case 'emerald':
        return 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm active:scale-95';
      case 'outline':
        return 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-slate-300 shadow-xs';
      case 'compact':
        return 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 py-1.5 px-2.5 text-xs';
      case 'indigo':
      default:
        return 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm active:scale-95';
    }
  };

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        disabled={!hasUploaded && variant !== 'header'}
        className={`inline-flex items-center justify-between gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-50 disabled:cursor-not-allowed ${getButtonStyles()}`}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <DownloadCloud className="w-4 h-4 shrink-0 text-current" />
        <span>{label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 text-current opacity-80 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          className={`absolute z-50 mt-2 w-84 sm:w-96 rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-150 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-900 to-indigo-950 p-3.5 text-white flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <div>
                <div className="font-bold text-xs tracking-tight text-white">
                  Report Generation Hub
                </div>
                <div className="text-[10px] text-slate-300">
                  {currentMonth} • {records.length} Employees Loaded
                </div>
              </div>
            </div>
            <span className="text-[10px] font-semibold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 px-2 py-0.5 rounded-full">
              Single-Click
            </span>
          </div>

          <div className="max-h-[72vh] overflow-y-auto p-2 divide-y divide-slate-100 text-xs">
            {/* 1. Quick Master Actions */}
            <div className="py-1.5 space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Full Package & Generation
              </div>

              {onGenerateAll && (
                <button
                  onClick={() => handleAction(onGenerateAll)}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left hover:bg-indigo-50 text-indigo-900 transition group"
                >
                  <div className="flex items-center space-x-2.5">
                    <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition">
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-bold text-xs">Generate All Reports</div>
                      <div className="text-[10px] text-slate-500">
                        Derive PF, ESI, PT, TDS, and reconciliations
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.5 rounded">
                    1-Click
                  </span>
                </button>
              )}

              <button
                onClick={() => handleAction(handleDownloadZip)}
                disabled={!hasUploaded || isExportingZip}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left hover:bg-emerald-50 text-emerald-950 transition group"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition">
                    <DownloadCloud className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-emerald-900">
                      Download Complete Package (ZIP)
                    </div>
                    <div className="text-[10px] text-slate-500">
                      All 11 Excel, CSV & ECR files consolidated in one archive
                    </div>
                  </div>
                </div>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">
                  Consolidated ZIP
                </span>
              </button>

              <button
                onClick={() => handleAction(handleDownloadEntityZip)}
                disabled={!hasUploaded || isExportingZip}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left hover:bg-indigo-50 text-indigo-950 transition group"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition">
                    <Building2 className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-indigo-900">
                      Multi-Entity Reports ZIP (Separate Entity Folders)
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Separate folders with all 11 reports per company entity
                    </div>
                  </div>
                </div>
                <span className="text-[10px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.5 rounded">
                  2 Entities ZIP
                </span>
              </button>
            </div>

            {/* 2. EPFO Statutory Reports */}
            <div className="py-1.5 space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center">
                <Shield className="w-3 h-3 mr-1 text-indigo-600" /> EPFO Statutory Returns
              </div>

              <button
                onClick={() => handleAction(() => exportPFECR(records, currentMonth))}
                disabled={!hasUploaded}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 text-slate-800 transition"
              >
                <div className="flex items-center space-x-2">
                  <FileText className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="font-semibold text-xs">EPFO Unified Portal ECR File</span>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  #~# .txt
                </span>
              </button>

              <button
                onClick={() => handleAction(() => exportPFExcel(records, currentMonth))}
                disabled={!hasUploaded}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 text-slate-800 transition"
              >
                <div className="flex items-center space-x-2">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="font-semibold text-xs">PF Monthly Statutory Schedule</span>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  .xlsx
                </span>
              </button>

              <button
                onClick={() => handleAction(() => exportEmployerPFWorkingExcel(records, currentMonth))}
                disabled={!hasUploaded}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 text-slate-800 transition"
              >
                <div className="flex items-center space-x-2">
                  <Building2 className="w-3.5 h-3.5 text-amber-600" />
                  <div>
                    <span className="font-semibold text-xs text-slate-900">Employer PF Working File</span>
                    <span className="block text-[10px] text-slate-500">A/c 01 (3.67%), A/c 10 (8.33%), EDLI & Admin</span>
                  </div>
                </div>
                <span className="text-[10px] font-mono bg-amber-50 text-amber-800 font-bold px-1.5 py-0.5 rounded">
                  .xlsx
                </span>
              </button>

              <button
                onClick={() => handleAction(() => exportPFChallan(records, currentMonth))}
                disabled={!hasUploaded}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 text-slate-800 transition"
              >
                <div className="flex items-center space-x-2">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-500" />
                  <span className="font-semibold text-xs">PF Challan Working (A/c 01, 02, 10, 21)</span>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  .xlsx
                </span>
              </button>
            </div>

            {/* 3. ESIC & PT Statutory Reports */}
            <div className="py-1.5 space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center">
                <HeartPulse className="w-3 h-3 mr-1 text-rose-500" /> ESIC & Professional Tax (PT)
              </div>

              <button
                onClick={() => handleAction(() => exportESIExcel(records, currentMonth))}
                disabled={!hasUploaded}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 text-slate-800 transition"
              >
                <div className="flex items-center space-x-2">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-rose-600" />
                  <span className="font-semibold text-xs">ESIC Monthly Statutory Schedule</span>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  .xlsx
                </span>
              </button>

              <button
                onClick={() => handleAction(() => exportPTExcel(records, currentMonth))}
                disabled={!hasUploaded}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 text-slate-800 transition"
              >
                <div className="flex items-center space-x-2">
                  <Landmark className="w-3.5 h-3.5 text-amber-600" />
                  <span className="font-semibold text-xs">State Professional Tax (PT) Schedule</span>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  .xlsx
                </span>
              </button>
            </div>

            {/* 4. TDS Income Tax */}
            <div className="py-1.5 space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center">
                <Receipt className="w-3 h-3 mr-1 text-cyan-600" /> Income Tax TDS & Sec 206AA
              </div>

              <button
                onClick={() => handleAction(() => exportTDSExcel(records, currentMonth))}
                disabled={!hasUploaded}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 text-slate-800 transition"
              >
                <div className="flex items-center space-x-2">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-600" />
                  <span className="font-semibold text-xs">TDS Monthly Schedule & Form 24Q</span>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  .xlsx
                </span>
              </button>

              <button
                onClick={() => handleAction(() => exportTDS206AAAudit(records, currentMonth))}
                disabled={!hasUploaded}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 text-slate-800 transition"
              >
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                  <span className="font-semibold text-xs">Section 206AA Non-PAN Audit List</span>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  .xlsx
                </span>
              </button>
            </div>

            {/* 5. Department & Employee Dossiers */}
            <div className="py-1.5 space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center">
                <Building2 className="w-3 h-3 mr-1 text-slate-600" /> Cost Centers & Employees
              </div>

              <button
                onClick={() => handleAction(() => exportDepartmentExcel(deptSummary, currentMonth))}
                disabled={!hasUploaded}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 text-slate-800 transition"
              >
                <div className="flex items-center space-x-2">
                  <Building2 className="w-3.5 h-3.5 text-slate-600" />
                  <span className="font-semibold text-xs">Department Cost Center Summary</span>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  .xlsx
                </span>
              </button>

              <button
                onClick={() => handleAction(() => exportEmployeeMasterExcel(records, currentMonth))}
                disabled={!hasUploaded}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 text-slate-800 transition"
              >
                <div className="flex items-center space-x-2">
                  <Users className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="font-semibold text-xs">Employee 360° Master Salary Dossier</span>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  .xlsx
                </span>
              </button>
            </div>

            {/* 6. Reconciliation & Audit */}
            <div className="py-1.5 space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center">
                <Scale className="w-3 h-3 mr-1 text-indigo-600" /> Reconciliations & Variance
              </div>

              <button
                onClick={() => handleAction(() => exportReconciliationExcel(reconciliations, currentMonth))}
                disabled={!hasUploaded}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 text-slate-800 transition"
              >
                <div className="flex items-center space-x-2">
                  <Scale className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="font-semibold text-xs">Master Line-by-Line Reconciliation</span>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  .xlsx
                </span>
              </button>

              <button
                onClick={() => handleAction(() => exportMismatchesExcel(records, currentMonth))}
                disabled={!hasUploaded}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 text-slate-800 transition"
              >
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                  <span className="font-semibold text-xs">Arithmetic Mismatches Only</span>
                </div>
                <span className="text-[10px] font-mono bg-rose-50 text-rose-700 font-bold px-1.5 py-0.5 rounded">
                  Audit
                </span>
              </button>
            </div>

            {/* 7. Template Downloads */}
            <div className="py-1.5">
              <button
                onClick={() => handleAction(downloadPayrollRegisterTemplate)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50 text-slate-700 transition"
              >
                <div className="flex items-center space-x-2">
                  <Layers className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="font-semibold text-xs">Blank Master Register Template</span>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  .xlsx
                </span>
              </button>
            </div>
          </div>

          {/* Footer note */}
          <div className="p-2.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500 text-center">
            All files derived strictly from your master register input
          </div>
        </div>
      )}
    </div>
  );
};
