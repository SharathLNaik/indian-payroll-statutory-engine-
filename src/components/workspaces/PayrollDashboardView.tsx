import React, { useMemo, useState } from 'react';
import {
  Activity,
  Cpu,
  Landmark,
  DownloadCloud,
  DollarSign,
  CheckCircle2,
  Clock,
  Layers,
  ShieldCheck,
  AlertOctagon,
  AlertTriangle,
  SlidersHorizontal,
  ArrowUpRight,
} from 'lucide-react';
import {
  AuditDashboardMetrics,
  MasterPayrollRow,
  ReconciliationItem,
  ValidatedRecord,
} from '../../types/payroll';
import { BiometricPunchRecord } from '../../types/rosterBiometric';
import { CompanyHRConfig } from '../../types/companyDashboard';
import { PayrollProcessTracker } from '../PayrollProcessTracker';
import { PayrollProcessingWizard } from '../PayrollProcessingWizard';
import { DiscrepancyActionCenter } from '../DiscrepancyActionCenter';
import { QuickActionsFloatingMenu } from '../QuickActionsFloatingMenu';
import {
  DEFAULT_COMPANY_HR_CONFIG,
  auditAllDiscrepancies,
  autoFixAllDiscrepancies,
  computeDisbursementReadiness,
  exportBankNeftBatchCSV,
} from '../../utils/dashboardDiscrepancyEngine';
import { getEmployeeRosterType } from '../../utils/employeePortalUtils';
import { useRedTheme } from '../../context/RedThemeContext';
import { ActiveTabId } from '../NavigationTabs';

interface PayrollDashboardViewProps {
  metrics: AuditDashboardMetrics;
  currentMonth: string;
  hasUploaded: boolean;
  onNavigateTab: (tab: ActiveTabId) => void;
  onGenerateAll: () => void;
  onDownloadPackage: () => void;
  onOpenAddonModal?: () => void;
  addonComponentsCount?: number;
  records: ValidatedRecord[];
  rawRows: MasterPayrollRow[];
  reconciliations: ReconciliationItem[];
  punchRecords: BiometricPunchRecord[];
  companyConfig?: CompanyHRConfig;
  onUpdateRawRows?: (rows: MasterPayrollRow[]) => void;
  onShowToast?: (title: string, description?: string, variant?: 'success' | 'info') => void;
}

/** Dedicated dashboard for Payroll Specialists (salary run, 50% rule audit, payslips, NEFT batch). */
export const PayrollDashboardView: React.FC<PayrollDashboardViewProps> = ({
  metrics,
  currentMonth,
  hasUploaded,
  onNavigateTab,
  onGenerateAll,
  onDownloadPackage,
  onOpenAddonModal,
  addonComponentsCount = 0,
  records,
  rawRows,
  reconciliations,
  punchRecords,
  companyConfig = DEFAULT_COMPANY_HR_CONFIG,
  onUpdateRawRows,
  onShowToast,
}) => {
  const handleExportNeft = () => {
    exportBankNeftBatchCSV(records, companyConfig, currentMonth);
    onShowToast?.(
      'Bank NEFT Batch Exported',
      `Corporate payout CSV downloaded for ${records.length} employees (${currentMonth}).`,
      'success'
    );
  };
  const { isDarkMode } = useRedTheme();
  const [selectedCohort, setSelectedCohort] = useState<'ALL' | 'FRONT_END' | 'BACK_END'>('ALL');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [showWizard, setShowWizard] = useState(false);
  const [exemptedIds, setExemptedIds] = useState<Record<string, string>>({});
  const [resolvedIds, setResolvedIds] = useState<Record<string, boolean>>({});

  const formatINR = (num: number) => '₹' + Math.round(num).toLocaleString('en-IN');

  const allDiscrepancies = useMemo(() => {
    const rawItems = auditAllDiscrepancies(records, rawRows, reconciliations, punchRecords, companyConfig);
    return rawItems.map((item) => {
      if (resolvedIds[item.id]) return { ...item, status: 'RESOLVED' as const };
      if (exemptedIds[item.id]) return { ...item, status: 'EXEMPTED' as const, auditNote: exemptedIds[item.id] };
      return item;
    });
  }, [records, rawRows, reconciliations, punchRecords, companyConfig, resolvedIds, exemptedIds]);

  const departmentList = useMemo(() => {
    const depts = new Set<string>();
    records.forEach((r) => {
      if (r.department) depts.add(r.department);
    });
    return Array.from(depts).sort();
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const rosterType = getEmployeeRosterType(r.employeeCode);
      if (selectedCohort !== 'ALL' && rosterType !== selectedCohort) return false;
      if (selectedDept !== 'ALL' && r.department !== selectedDept) return false;
      return true;
    });
  }, [records, selectedCohort, selectedDept]);

  const cohortMetrics = useMemo(() => {
    let totalGross = 0;
    let totalDeductions = 0;
    let totalNet = 0;
    let totalPF = 0;
    let totalESI = 0;
    let totalPT = 0;
    let totalTDS = 0;
    filteredRecords.forEach((r) => {
      totalGross += r.uploadedGross;
      totalDeductions += r.deductions.uploadedTotalDeductions;
      totalNet += r.uploadedNet;
      totalPF += r.pf.uploadedPf;
      totalESI += r.esi.eeContribution;
      totalPT += r.pt.uploadedPt;
      totalTDS += r.tds.uploadedTds;
    });
    return {
      totalCount: filteredRecords.length,
      totalGross,
      totalDeductions,
      totalNet,
      totalPF,
      totalESI,
      totalPT,
      totalTDS,
    };
  }, [filteredRecords]);

  const readiness = useMemo(
    () => computeDisbursementReadiness(records, allDiscrepancies),
    [records, allDiscrepancies]
  );

  const handleAutoFixOne = (discrepancyId: string) => {
    const disc = allDiscrepancies.find((d) => d.id === discrepancyId);
    if (!disc || !onUpdateRawRows) return;
    const matchingRow = rawRows.find((r) => r.Employee_Code === disc.employeeCode);
    const matchingRec = records.find((r) => r.employeeCode === disc.employeeCode);
    if (matchingRow && matchingRec) {
      const updatedRows = rawRows.map((r) => {
        if (r.Employee_Code !== disc.employeeCode) return r;
        const clone = { ...r };
        if (disc.category === 'ARITHMETIC_MISMATCH') {
          clone.Gross_Salary = matchingRec.calculatedGross;
          clone.Total_Deduction = matchingRec.deductions.calculatedTotalDeductions;
          clone.Net_Salary = Math.round((clone.Gross_Salary - clone.Total_Deduction) * 100) / 100;
        } else if (disc.category === 'LABOUR_CODE_50') {
          const minBasic = Math.round(clone.Gross_Salary * (companyConfig.minimumBasicWagePct / 100));
          const diff = minBasic - clone.BASIC_SALARY;
          clone.BASIC_SALARY = minBasic;
          if ((clone.OTHER_ALLOWANCE || 0) >= diff) {
            clone.OTHER_ALLOWANCE = (clone.OTHER_ALLOWANCE || 0) - diff;
          } else if ((clone.HOUSE_RENT_ALLOWANCE || 0) >= diff) {
            clone.HOUSE_RENT_ALLOWANCE = (clone.HOUSE_RENT_ALLOWANCE || 0) - diff;
          }
        }
        return clone;
      });
      onUpdateRawRows(updatedRows);
    }
    setResolvedIds((prev) => ({ ...prev, [discrepancyId]: true }));
  };

  const handleAutoFixAll = () => {
    if (!onUpdateRawRows) return;
    const fixedRows = autoFixAllDiscrepancies(rawRows, allDiscrepancies, records, companyConfig);
    onUpdateRawRows(fixedRows);
    const newResolved: Record<string, boolean> = {};
    allDiscrepancies.forEach((d) => {
      if (d.canAutoFix) newResolved[d.id] = true;
    });
    setResolvedIds((prev) => ({ ...prev, ...newResolved }));
  };

  const cardBg = isDarkMode
    ? 'bg-[#0F172A] border-slate-800 text-white'
    : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-6">
      {/* Payroll Specialist Workflow Pipeline */}
      <PayrollProcessTracker
        activeRole="PAYROLL"
        metrics={{
          totalEmployees: metrics.totalEmployees,
          totalGross: metrics.totalGross,
          totalNet: metrics.totalNet,
          totalErrors: metrics.totalErrors,
          totalWarnings: metrics.totalWarnings,
          matchedCount: metrics.totalMatched,
        }}
        onSelectStage={(stageId, tabTarget) => {
          if (stageId === 'payroll-processing') {
            setShowWizard(true);
          } else if (tabTarget && tabTarget !== 'dashboard') {
            onNavigateTab(tabTarget as ActiveTabId);
          }
        }}
      />

      {/* Payroll Specialist Banner */}
      <div
        className={`rounded-2xl p-6 shadow-md border transition-all ${
          isDarkMode
            ? 'bg-gradient-to-r from-[#0F172A] via-[#064E3B] to-[#0F172A] text-white border-slate-800'
            : 'bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 text-white border-emerald-700'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-cyan-300 text-xs font-semibold uppercase tracking-wider mb-1">
              <Activity className="w-3.5 h-3.5" />
              <span>{companyConfig.companyName}</span>
              <span>•</span>
              <span>{currentMonth}</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white flex flex-wrap items-center gap-2">
              <span>PAYROLL OPERATIONS WORKSPACE</span>
              <span className="text-[11px] font-semibold bg-emerald-950 text-emerald-300 border border-emerald-700/60 px-2.5 py-0.5 rounded-full">
                Payroll Specialist
              </span>
            </h2>
            <p className="text-xs mt-1 max-w-2xl text-emerald-100/90">
              Monthly salary register ingestion, 50% Wage Code checks, discrepancy auto-fix, payslip generation, and bank NEFT disbursement files.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowWizard(!showWizard)}
              className={`flex items-center px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer ${
                showWizard
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 mr-1.5" />
              <span>{showWizard ? '📊 Close Wizard' : '⚡ 9-Step Processing Wizard'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('upload')}
              className="flex items-center bg-teal-600 hover:bg-teal-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              Payroll Run Execution
            </button>
            {onOpenAddonModal && (
              <button
                type="button"
                onClick={onOpenAddonModal}
                className="flex items-center bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
                <span>Components (+/-){addonComponentsCount > 0 ? ` (${addonComponentsCount})` : ''}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportNeft}
              className="flex items-center bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              <Landmark className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
              Bank NEFT Batch
            </button>
            <button
              type="button"
              onClick={onDownloadPackage}
              disabled={!hasUploaded}
              className="flex items-center bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white border border-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              <DownloadCloud className="w-4 h-4 mr-1.5 text-emerald-400" />
              Download ZIP
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-white/15">
          <div>
            <div className="text-xs text-emerald-100/80">Payroll Headcount</div>
            <div className="text-2xl font-extrabold text-white mt-0.5">{cohortMetrics.totalCount}</div>
          </div>
          <div>
            <div className="text-xs text-emerald-100/80">Total Gross Earnings</div>
            <div className="text-2xl font-extrabold text-emerald-300 mt-0.5">{formatINR(cohortMetrics.totalGross)}</div>
          </div>
          <div>
            <div className="text-xs text-emerald-100/80">Total Deductions</div>
            <div className="text-2xl font-extrabold text-rose-300 mt-0.5">{formatINR(cohortMetrics.totalDeductions)}</div>
          </div>
          <div>
            <div className="text-xs text-emerald-100/80">Net Disbursable Payout</div>
            <div className="text-2xl font-extrabold text-cyan-200 mt-0.5">{formatINR(cohortMetrics.totalNet)}</div>
          </div>
        </div>
      </div>

      {showWizard && (
        <PayrollProcessingWizard
          currentMonth={currentMonth}
          onMonthChange={() => {}}
          rawRows={rawRows}
          records={records}
          metrics={metrics}
          companyConfig={companyConfig}
          onNavigateTab={(tab) => onNavigateTab(tab as ActiveTabId)}
          onGenerateAll={onGenerateAll}
          onDownloadPackage={onDownloadPackage}
        />
      )}

      {/* 3 Core Payroll Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`p-4 rounded-2xl border shadow-2xs ${cardBg}`}>
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200/20">
            <span className="text-xs font-bold flex items-center">
              <DollarSign className="w-3.5 h-3.5 mr-1.5 text-emerald-500" />
              Payroll Run Totals
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">Salary</span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between"><span className="opacity-70">Gross Salary</span><strong className="text-emerald-500">{formatINR(metrics.totalGross)}</strong></div>
            <div className="flex justify-between"><span className="opacity-70">Total Deductions</span><strong className="text-rose-500">{formatINR(metrics.totalDeductions)}</strong></div>
            <div className="flex justify-between"><span className="opacity-70">Net Payout</span><strong className="text-indigo-400">{formatINR(metrics.totalNet)}</strong></div>
            <div className="flex justify-between"><span className="opacity-70">Avg Cost / Head</span><strong>{formatINR(metrics.totalGross / Math.max(1, metrics.totalEmployees))}</strong></div>
          </div>
        </div>

        <div className={`p-4 rounded-2xl border shadow-2xs ${cardBg}`}>
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200/20">
            <span className="text-xs font-bold flex items-center">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-amber-500" />
              Validation Integrity
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">
              {metrics.totalErrors > 0 ? `${metrics.totalErrors} Flags` : 'Passed'}
            </span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between"><span className="opacity-70">Processed Rows</span><strong>{records.length}</strong></div>
            <div className="flex justify-between"><span className="opacity-70">Clean &amp; Matched</span><strong className="text-emerald-500">{metrics.totalMatched}</strong></div>
            <div className="flex justify-between"><span className="opacity-70">Warnings</span><strong className="text-amber-500">{metrics.totalWarnings}</strong></div>
            <div className="flex justify-between"><span className="opacity-70">Arithmetic Errors</span><strong className="text-rose-500">{metrics.totalErrors}</strong></div>
          </div>
        </div>

        <div className={`p-4 rounded-2xl border shadow-2xs ${cardBg}`}>
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200/20">
            <span className="text-xs font-bold flex items-center">
              <Clock className="w-3.5 h-3.5 mr-1.5 text-cyan-500" />
              Cycle Run Status
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-400">Live</span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between"><span className="opacity-70">Register Status</span><span className="text-emerald-400 font-bold">🟢 Processed</span></div>
            <div className="flex justify-between"><span className="opacity-70">Validation</span><span className={metrics.totalErrors > 0 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>{metrics.totalErrors > 0 ? '🔴 Attention' : '🟢 Verified'}</span></div>
            <div className="flex justify-between"><span className="opacity-70">Bank Batch</span><span className="text-emerald-400 font-bold">🟢 NEFT Ready</span></div>
            <div className="flex justify-between"><span className="opacity-70">Payslips</span><button type="button" onClick={() => onNavigateTab('reports')} className="text-indigo-400 hover:underline font-semibold cursor-pointer">Open Payslips →</button></div>
          </div>
        </div>
      </div>

      {/* Cohort & Dept Filter */}
      <div className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs ${cardBg}`}>
        <div className="flex items-center space-x-2">
          <Layers className="w-4 h-4 text-slate-400" />
          <span className="font-semibold">Payroll Cohort:</span>
          {(['ALL', 'FRONT_END', 'BACK_END'] as const).map((cohort) => (
            <button
              key={cohort}
              type="button"
              onClick={() => setSelectedCohort(cohort)}
              className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                selectedCohort === cohort
                  ? 'bg-emerald-600 text-white'
                  : isDarkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {cohort === 'ALL' ? `All (${records.length})` : cohort === 'FRONT_END' ? 'Front-End' : 'Back-End'}
            </button>
          ))}
        </div>
        <select
          aria-label="Filter payroll by department"
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
          className={`border rounded-lg px-2.5 py-1 text-xs font-medium ${
            isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-800'
          }`}
        >
          <option value="ALL">All Departments ({departmentList.length})</option>
          {departmentList.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {/* Disbursement Readiness + Labour Code 50% Rule */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`rounded-2xl border p-5 shadow-xs flex flex-col justify-between ${cardBg}`}>
          <div>
            <div className={`flex items-center justify-between pb-3 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className={`flex items-center space-x-2 font-bold text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                <Landmark className={`w-4 h-4 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`} />
                <span>BANK DISBURSEMENT READINESS</span>
              </div>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                readiness.readyForBankTransfer
                  ? isDarkMode ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-800'
                  : isDarkMode ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-800'
              }`}>
                {readiness.readyForBankTransfer ? 'READY' : 'ACTION REQUIRED'}
              </span>
            </div>
            <div className="mt-4 space-y-2 text-xs">
              <div className={`flex justify-between py-1 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Score</span>
                <strong className={isDarkMode ? 'text-indigo-400' : 'text-indigo-700'}>{readiness.overallScore}%</strong>
              </div>
              <div className={`flex justify-between py-1 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Arithmetic Clean</span>
                <strong>{readiness.arithmeticCleanCount} / {readiness.totalRecords}</strong>
              </div>
              <div className="flex justify-between py-1">
                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Bank IFSC Verified</span>
                <strong>{readiness.bankIfscVerifiedCount} / {readiness.totalRecords}</strong>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportNeft}
            className={`mt-4 w-full py-2 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 cursor-pointer transition ${
              isDarkMode
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            <DownloadCloud className={`w-3.5 h-3.5 ${isDarkMode ? 'text-emerald-100' : 'text-emerald-400'}`} />
            <span>Export Corporate NEFT Batch (.csv)</span>
          </button>
        </div>

        <div className={`rounded-2xl border p-5 shadow-xs flex flex-col justify-between ${cardBg}`}>
          <div>
            <div className={`flex items-center justify-between pb-3 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className={`flex items-center space-x-2 font-bold text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                <ShieldCheck className={`w-4 h-4 ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`} />
                <span>LABOUR CODE 2026 (50% RULE)</span>
              </div>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                isDarkMode ? 'text-amber-300 bg-amber-950/60 border-amber-700/50' : 'text-amber-800 bg-amber-50 border-amber-200'
              }`}>Target: &ge; 50%</span>
            </div>
            <p className={`text-xs mt-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Basic Wages must comprise at least 50% of Gross Remuneration under Code on Wages Sec 2(y).
            </p>
            <div className="mt-4 space-y-2 text-xs">
              <div className={`flex justify-between py-1 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Compliant Employees</span>
                <strong className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>
                  {records.filter((r) => r.uploadedGross > 0 && (r.basicSalary / r.uploadedGross) * 100 >= companyConfig.minimumBasicWagePct).length} / {records.length}
                </strong>
              </div>
              <div className="flex justify-between py-1">
                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Shortfall Flags</span>
                <strong className={isDarkMode ? 'text-amber-400' : 'text-amber-700'}>
                  {records.filter((r) => r.uploadedGross > 0 && (r.basicSalary / r.uploadedGross) * 100 < companyConfig.minimumBasicWagePct).length} Employees
                </strong>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('validation')}
            className={`mt-4 font-semibold text-xs flex items-center cursor-pointer ${
              isDarkMode ? 'text-amber-400 hover:text-amber-300' : 'text-amber-700 hover:text-amber-900'
            }`}
          >
            Inspect Salary Validation <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
          </button>
        </div>
      </div>

      {/* Discrepancy Action Center */}
      <DiscrepancyActionCenter
        discrepancies={allDiscrepancies}
        onAutoFixOne={handleAutoFixOne}
        onAutoFixAll={handleAutoFixAll}
        onExemptOne={(id, note) => setExemptedIds((prev) => ({ ...prev, [id]: note }))}
        currentMonth={currentMonth}
      />

      {/* Payroll Integrity Tiles */}
      <div className={`rounded-2xl border p-5 shadow-xs ${cardBg}`}>
        <div className={`flex items-center justify-between pb-3 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
          <h3 className={`text-sm font-bold flex items-center ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            <AlertOctagon className={`w-4 h-4 mr-2 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`} />
            PAYROLL MATH &amp; DISBURSAL INTEGRITY
          </h3>
          {metrics.totalErrors > 0 && (
            <span className={`inline-flex items-center text-xs font-semibold border px-2.5 py-1 rounded-lg ${
              isDarkMode ? 'text-rose-300 bg-rose-950/60 border-rose-800/60' : 'text-rose-700 bg-rose-50 border-rose-200'
            }`}>
              <AlertTriangle className={`w-3.5 h-3.5 mr-1 ${isDarkMode ? 'text-rose-400' : 'text-rose-600'}`} />
              {metrics.totalErrors} Flags
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-4">
          <div onClick={() => onNavigateTab('validation')} className={`p-3 rounded-xl border cursor-pointer transition ${
            isDarkMode ? 'bg-slate-800/70 border-slate-700 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
          }`}>
            <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Gross Mismatches</div>
            <div className={`text-xl font-bold mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{metrics.grossMismatchCount}</div>
          </div>
          <div onClick={() => onNavigateTab('validation')} className={`p-3 rounded-xl border cursor-pointer transition ${
            isDarkMode ? 'bg-slate-800/70 border-slate-700 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
          }`}>
            <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Deduction Mismatches</div>
            <div className={`text-xl font-bold mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{metrics.deductionMismatchCount}</div>
          </div>
          <div onClick={() => onNavigateTab('reports')} className={`p-3 rounded-xl border cursor-pointer transition ${
            isDarkMode ? 'bg-slate-800/70 border-slate-700 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
          }`}>
            <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Missing Bank Details</div>
            <div className={`text-xl font-bold mt-1 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>{metrics.missingBankCount}</div>
          </div>
        </div>
      </div>

      <QuickActionsFloatingMenu
        currentMonth={currentMonth}
        rawRows={rawRows}
        records={records}
        metrics={metrics}
        cohortMetrics={cohortMetrics}
        companyConfig={companyConfig}
        readinessScore={readiness.overallScore}
        criticalBlockersCount={readiness.criticalBlockersCount}
        discrepanciesCount={allDiscrepancies.length}
        onUpdateRawRows={onUpdateRawRows}
        onGenerateAll={onGenerateAll}
        onAutoFixAll={handleAutoFixAll}
      />
    </div>
  );
};
