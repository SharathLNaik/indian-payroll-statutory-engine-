import React, { useMemo, useState } from 'react';
import {
  Activity,
  Landmark,
  DownloadCloud,
  ShieldCheck,
  TrendingUp,
  CheckCircle2,
  Receipt,
  CalendarClock,
  Award,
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
import { ReportsDropdown } from '../ReportsDropdown';
import { StatutoryComplianceTimeline } from '../StatutoryComplianceTimeline';
import { DiscrepancyActionCenter } from '../DiscrepancyActionCenter';
import {
  DEFAULT_COMPANY_HR_CONFIG,
  auditAllDiscrepancies,
  autoFixAllDiscrepancies,
  computeDisbursementReadiness,
  exportBankNeftBatchCSV,
} from '../../utils/dashboardDiscrepancyEngine';
import { useRedTheme } from '../../context/RedThemeContext';
import { ActiveTabId } from '../NavigationTabs';

interface FinanceDashboardViewProps {
  metrics: AuditDashboardMetrics;
  currentMonth: string;
  hasUploaded: boolean;
  onNavigateTab: (tab: ActiveTabId) => void;
  onGenerateAll: () => void;
  onDownloadPackage: () => void;
  records: ValidatedRecord[];
  rawRows: MasterPayrollRow[];
  reconciliations: ReconciliationItem[];
  deptSummary: Record<string, any>[];
  punchRecords: BiometricPunchRecord[];
  companyConfig?: CompanyHRConfig;
  onUpdateRawRows?: (rows: MasterPayrollRow[]) => void;
  onShowToast?: (title: string, description?: string, variant?: 'success' | 'info') => void;
}

/** Dedicated dashboard for Finance Controller (statutory returns, treasury NEFT, audit variance). */
export const FinanceDashboardView: React.FC<FinanceDashboardViewProps> = ({
  metrics,
  currentMonth,
  hasUploaded,
  onNavigateTab,
  onGenerateAll,
  onDownloadPackage,
  records,
  rawRows,
  reconciliations,
  deptSummary,
  punchRecords,
  companyConfig = DEFAULT_COMPANY_HR_CONFIG,
  onUpdateRawRows,
  onShowToast,
}) => {
  const { isDarkMode } = useRedTheme();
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

  const cohortMetrics = useMemo(() => ({
    totalPF: metrics.totalPF,
    totalESI: metrics.totalESI,
    totalPT: metrics.totalPT,
    totalTDS: metrics.totalTDS,
    totalGross: metrics.totalGross,
    totalNet: metrics.totalNet,
    totalDeductions: metrics.totalDeductions,
    totalCount: records.length,
  }), [metrics, records.length]);

  const totalStatutory = metrics.totalPF + metrics.totalESI + metrics.totalPT + metrics.totalTDS;
  const readiness = useMemo(
    () => computeDisbursementReadiness(records, allDiscrepancies),
    [records, allDiscrepancies]
  );

  const handleAutoFixAll = () => {
    if (!onUpdateRawRows) return;
    onUpdateRawRows(autoFixAllDiscrepancies(rawRows, allDiscrepancies, records, companyConfig));
    const resolved: Record<string, boolean> = {};
    allDiscrepancies.forEach((d) => {
      if (d.canAutoFix) resolved[d.id] = true;
    });
    setResolvedIds((prev) => ({ ...prev, ...resolved }));
  };

  const cardBg = isDarkMode
    ? 'bg-[#0F172A] border-slate-800 text-white'
    : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-6">
      <PayrollProcessTracker
        activeRole="FINANCE"
        metrics={{
          totalEmployees: metrics.totalEmployees,
          totalGross: metrics.totalGross,
          totalNet: metrics.totalNet,
          totalErrors: metrics.totalErrors,
          totalWarnings: metrics.totalWarnings,
          matchedCount: metrics.totalMatched,
        }}
        onSelectStage={(_stageId, tabTarget) => {
          if (tabTarget && tabTarget !== 'dashboard') {
            onNavigateTab(tabTarget as ActiveTabId);
          }
        }}
      />

      {/* Finance Treasury Hero Banner */}
      <div
        className={`rounded-2xl p-6 shadow-md border transition-all ${
          isDarkMode
            ? 'bg-gradient-to-r from-[#0F172A] via-[#311042] to-[#0F172A] text-white border-slate-800'
            : 'bg-gradient-to-r from-slate-900 via-purple-900 to-indigo-900 text-white border-purple-700'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-cyan-300 text-xs font-semibold uppercase tracking-wider mb-1">
              <Activity className="w-3.5 h-3.5" />
              <span>{companyConfig.companyName}</span>
              <span>•</span>
              <span>{currentMonth}</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white flex flex-wrap items-center gap-2">
              <span>FINANCE &amp; TREASURY CONSOLE</span>
              <span className="text-[11px] font-semibold bg-purple-950 text-purple-200 border border-purple-700/60 px-2.5 py-0.5 rounded-full">
                Finance Controller
              </span>
            </h2>
            <p className="text-xs mt-1 max-w-2xl text-purple-100/85">
              Dedicated treasury &amp; compliance control: EPFO ECR, ESIC Form 5, State PT slabs, Section 192 TDS returns, variance audits, and bank NEFT authorization.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('tds')}
              className="flex items-center bg-purple-600 hover:bg-purple-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Receipt className="w-3.5 h-3.5 mr-1.5" />
              TDS &amp; Statutory Tax
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('pf')}
              className="flex items-center bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
              EPFO PF ECR
            </button>
            {hasUploaded && (
              <ReportsDropdown
                records={records}
                reconciliations={reconciliations}
                metrics={metrics}
                deptSummary={deptSummary}
                currentMonth={currentMonth}
                hasUploaded={hasUploaded}
                onGenerateAll={onGenerateAll}
                variant="emerald"
                label="Statutory Reports"
                align="right"
              />
            )}
            <button
              type="button"
              onClick={() => {
                exportBankNeftBatchCSV(records, companyConfig, currentMonth);
                onShowToast?.(
                  'Bank NEFT Batch Exported',
                  `Corporate payout CSV downloaded for ${records.length} employees (${currentMonth}).`,
                  'success'
                );
              }}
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
              Download Treasury ZIP
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-white/15">
          <div>
            <div className="text-xs text-purple-200/80">Total Treasury Outflow (Gross)</div>
            <div className="text-2xl font-extrabold text-white mt-0.5">{formatINR(metrics.totalGross)}</div>
          </div>
          <div>
            <div className="text-xs text-purple-200/80">Total Statutory Remittances</div>
            <div className="text-2xl font-extrabold text-amber-300 mt-0.5">{formatINR(totalStatutory)}</div>
          </div>
          <div>
            <div className="text-xs text-purple-200/80">Net Bank Transfer (NEFT)</div>
            <div className="text-2xl font-extrabold text-emerald-300 mt-0.5">{formatINR(metrics.totalNet)}</div>
          </div>
          <div>
            <div className="text-xs text-purple-200/80">Disbursement Readiness</div>
            <div className="text-2xl font-extrabold text-cyan-200 mt-0.5">{readiness.overallScore}%</div>
          </div>
        </div>
      </div>

      {/* Statutory Summary + Readiness + Audit Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`rounded-2xl border p-5 shadow-xs ${cardBg}`}>
          <div className="flex items-center justify-between pb-3 border-b border-slate-200/20">
            <span className="text-sm font-bold flex items-center">
              <ShieldCheck className="w-4 h-4 mr-2 text-purple-500" />
              STATUTORY LIABILITIES
            </span>
            <span className="text-[11px] font-semibold bg-purple-500/15 text-purple-400 px-2 py-0.5 rounded-full">Govt Filings</span>
          </div>
          <div className="divide-y divide-slate-200/15 mt-2 text-xs">
            <div onClick={() => onNavigateTab('pf')} className="py-2 flex justify-between cursor-pointer hover:opacity-80">
              <span>Provident Fund (EPFO)</span><strong>{formatINR(metrics.totalPF)}</strong>
            </div>
            <div onClick={() => onNavigateTab('esi')} className="py-2 flex justify-between cursor-pointer hover:opacity-80">
              <span>ESIC Contribution</span><strong>{formatINR(metrics.totalESI)}</strong>
            </div>
            <div onClick={() => onNavigateTab('pt')} className="py-2 flex justify-between cursor-pointer hover:opacity-80">
              <span>Professional Tax (PT)</span><strong>{formatINR(metrics.totalPT)}</strong>
            </div>
            <div onClick={() => onNavigateTab('tds')} className="py-2 flex justify-between cursor-pointer hover:opacity-80">
              <span>TDS Withholding (Sec 192)</span><strong>{formatINR(metrics.totalTDS)}</strong>
            </div>
          </div>
        </div>

        <div className={`rounded-2xl border p-5 shadow-xs ${cardBg}`}>
          <div className="flex items-center justify-between pb-3 border-b border-slate-200/20">
            <span className="text-sm font-bold flex items-center">
              <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-500" />
              TREASURY AUDIT STATUS
            </span>
            <span className="text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full">
              {metrics.totalErrors > 0 ? `${metrics.totalErrors} Flags` : 'Verified'}
            </span>
          </div>
          <div className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between"><span>Matched Records</span><strong className="text-emerald-500">{metrics.totalMatched} / {records.length}</strong></div>
            <div className="flex justify-between"><span>PAN Verified (206AA)</span><strong>{readiness.panSection206AACleanCount} / {readiness.totalRecords}</strong></div>
            <div className="flex justify-between"><span>UAN Verified (ECR)</span><strong>{readiness.uanVerifiedCount} / {readiness.totalRecords}</strong></div>
            <div className="flex justify-between"><span>Bank IFSC Clean</span><strong>{readiness.bankIfscVerifiedCount} / {readiness.totalRecords}</strong></div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('reconciliation')}
            className="mt-4 w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Inspect MoM Reconciliation Audit</span>
          </button>
        </div>

        <div className={`rounded-2xl border p-5 shadow-xs flex flex-col justify-between ${cardBg}`}>
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/20">
              <span className="text-sm font-bold flex items-center">
                <Award className="w-4 h-4 mr-2 text-amber-500" />
                STATUTORY DUE CALENDAR
              </span>
              <CalendarClock className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between"><span>EPFO ECR Filing Due</span><strong>15th Next Month</strong></div>
              <div className="flex justify-between"><span>ESIC Challan Remittance</span><strong>15th Next Month</strong></div>
              <div className="flex justify-between"><span>TDS Challan (ITNS 281)</span><strong>7th Next Month</strong></div>
              <div className="flex justify-between"><span>State PT Returns</span><strong>20th Next Month</strong></div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('department')}
            className="mt-4 w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-xs cursor-pointer"
          >
            Cost Centers &amp; Budget Split →
          </button>
        </div>
      </div>

      {/* Statutory Timeline & Discrepancy Audit */}
      <StatutoryComplianceTimeline
        currentMonth={currentMonth}
        records={records}
        cohortMetrics={cohortMetrics}
        companyConfig={companyConfig}
        onNavigateTab={(tab) => onNavigateTab(tab as ActiveTabId)}
        defaultView="TIMELINE"
      />

      <DiscrepancyActionCenter
        discrepancies={allDiscrepancies}
        onAutoFixOne={() => {}}
        onAutoFixAll={handleAutoFixAll}
        onExemptOne={(id, note) => setExemptedIds((prev) => ({ ...prev, [id]: note }))}
        currentMonth={currentMonth}
      />
    </div>
  );
};
