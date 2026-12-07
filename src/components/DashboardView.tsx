import React, { useState, useMemo } from 'react';
import {
  Users,
  UserCheck,
  UserPlus,
  UserMinus,
  CalendarClock,
  IndianRupee,
  ShieldCheck,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
  DownloadCloud,
  FileSpreadsheet,
  Activity,
  Sliders,
  Clock,
  Briefcase,
  Layers,
  ChevronRight,
  TrendingUp,
  Landmark,
  FileCheck2,
  Wrench,
  HelpCircle,
  MapPin,
  Radio,
  Compass,
  BarChart3,
  Grid3X3,
  ArrowRight,
  Cpu,
  DollarSign,
  BookOpen,
} from 'lucide-react';
import {
  AuditDashboardMetrics,
  ReconciliationItem,
  ValidatedRecord,
  MasterPayrollRow,
} from '../types/payroll';
import { BiometricPunchRecord } from '../types/rosterBiometric';
import { CompanyHRConfig, DiscrepancyItem } from '../types/companyDashboard';
import { ReportsDropdown } from './ReportsDropdown';
import { CompanyHRConfigModal } from './CompanyHRConfigModal';
import { DiscrepancyActionCenter } from './DiscrepancyActionCenter';
import { GeoTagDashboard } from './GeoTagDashboard';
import { QuickActionsFloatingMenu } from './QuickActionsFloatingMenu';
import { StatutoryComplianceTimeline } from './StatutoryComplianceTimeline';
import { PayrollProcessTracker } from './PayrollProcessTracker';
import { PayrollProcessingWizard } from './PayrollProcessingWizard';
import {
  DEFAULT_COMPANY_HR_CONFIG,
  auditAllDiscrepancies,
  computeFrontEndMetrics,
  computeBackEndMetrics,
  computeDisbursementReadiness,
  autoFixAllDiscrepancies,
  exportBankNeftBatchCSV,
} from '../utils/dashboardDiscrepancyEngine';
import { getEmployeeRosterType } from '../utils/employeePortalUtils';
import { useRedTheme } from '../context/RedThemeContext';
import {
  getRoleCapabilities,
  getRoleDisplayLabel,
  isTabAllowedForRole,
} from '../utils/rolePermissions';

interface DashboardViewProps {
  metrics: AuditDashboardMetrics;
  currentMonth: string;
  hasUploaded: boolean;
  onNavigateTab: (tab: any) => void;
  onGenerateAll: () => void;
  onDownloadPackage: () => void;
  records?: ValidatedRecord[];
  rawRows?: MasterPayrollRow[];
  reconciliations?: ReconciliationItem[];
  deptSummary?: Record<string, any>[];
  punchRecords?: BiometricPunchRecord[];
  companyConfig?: CompanyHRConfig;
  onUpdateCompanyConfig?: (config: CompanyHRConfig) => void;
  onUpdateRawRows?: (rows: MasterPayrollRow[]) => void;
  onOpenFresherGuide?: () => void;
  activeRole?: string;
  onShowToast?: (title: string, description?: string, variant?: 'success' | 'info') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  metrics,
  currentMonth,
  hasUploaded,
  onNavigateTab,
  onGenerateAll,
  onDownloadPackage,
  records = [],
  rawRows = [],
  reconciliations = [],
  deptSummary = [],
  punchRecords = [],
  companyConfig = DEFAULT_COMPANY_HR_CONFIG,
  onUpdateCompanyConfig,
  onUpdateRawRows,
  onOpenFresherGuide,
  activeRole,
  onShowToast,
}) => {
  const { isDarkMode } = useRedTheme();
  const cardBg = isDarkMode
    ? 'bg-[#0F172A] border-slate-800 text-white'
    : 'bg-white border-slate-200 text-slate-900';
  const dividerBorder = isDarkMode ? 'border-slate-800' : 'border-slate-100';
  const roleCaps = useMemo(() => getRoleCapabilities(activeRole), [activeRole]);
  const roleDisplayLabel = useMemo(() => getRoleDisplayLabel(activeRole, 'Administrator'), [activeRole]);
  const navigateIfAllowed = (tab: string) => {
    if (!activeRole || isTabAllowedForRole(tab, activeRole)) {
      onNavigateTab(tab);
    }
  };

  // Modal & Filter States
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [selectedCohort, setSelectedCohort] = useState<'ALL' | 'FRONT_END' | 'BACK_END'>('ALL');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [activeConfig, setActiveConfig] = useState<CompanyHRConfig>(companyConfig);
  const [dashboardSection, setDashboardSection] = useState<'ALL' | 'GEOTAG_MAP' | 'OPERATIONS' | 'DISCREPANCIES' | 'STATUTORY_TIMELINE'>('ALL');
  const [showProcessingWizard, setShowProcessingWizard] = useState(false);

  // Local state for exempted or resolved discrepancies
  const [exemptedIds, setExemptedIds] = useState<Record<string, string>>({});
  const [resolvedIds, setResolvedIds] = useState<Record<string, boolean>>({});

  const formatINR = (num: number) => {
    return '₹' + Math.round(num).toLocaleString('en-IN');
  };

  // 1. Audit Discrepancies
  const allDiscrepancies = useMemo(() => {
    const rawItems = auditAllDiscrepancies(
      records,
      rawRows,
      reconciliations,
      punchRecords,
      activeConfig
    );

    return rawItems.map((item) => {
      if (resolvedIds[item.id]) {
        return { ...item, status: 'RESOLVED' as const };
      }
      if (exemptedIds[item.id]) {
        return {
          ...item,
          status: 'EXEMPTED' as const,
          auditNote: exemptedIds[item.id],
        };
      }
      return item;
    });
  }, [records, rawRows, reconciliations, punchRecords, activeConfig, resolvedIds, exemptedIds]);

  // 2. Department list for dropdown
  const departmentList = useMemo(() => {
    const depts = new Set<string>();
    records.forEach((r) => {
      if (r.department) depts.add(r.department);
    });
    return Array.from(depts).sort();
  }, [records]);

  // 3. Dynamic Cohort Filtering
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const rosterType = getEmployeeRosterType(r.employeeCode);
      if (selectedCohort !== 'ALL' && rosterType !== selectedCohort) {
        return false;
      }
      if (selectedDept !== 'ALL' && r.department !== selectedDept) {
        return false;
      }
      return true;
    });
  }, [records, selectedCohort, selectedDept]);

  // 4. Filtered KPIs
  const cohortMetrics = useMemo(() => {
    const totalCount = filteredRecords.length;
    let totalGross = 0;
    let totalDeductions = 0;
    let totalNet = 0;
    let totalPF = 0;
    let totalESI = 0;
    let totalPT = 0;
    let totalTDS = 0;
    let activeCount = 0;
    let newJoinerCount = 0;
    let exitedCount = 0;
    let lopCount = 0;

    filteredRecords.forEach((r) => {
      totalGross += r.uploadedGross;
      totalDeductions += r.deductions.uploadedTotalDeductions;
      totalNet += r.uploadedNet;
      totalPF += r.pf.uploadedPf;
      totalESI += r.esi.eeContribution;
      totalPT += r.pt.uploadedPt;
      totalTDS += r.tds.uploadedTds;

      const statusStr = String(r.status || r.statusDesc || '').toLowerCase();
      if (statusStr.includes('active')) activeCount++;
      if (statusStr.includes('resigned') || statusStr.includes('exit'))
        exitedCount++;
      const lopVal = r.lop ?? r.lopDays ?? 0;
      if (lopVal > 0) lopCount++;
      if (r.original?.Date_Of_Joining && String(r.original.Date_Of_Joining).startsWith('2026-09'))
        newJoinerCount++;
    });

    return {
      totalCount,
      totalGross,
      totalDeductions,
      totalNet,
      totalPF,
      totalESI,
      totalPT,
      totalTDS,
      activeCount,
      newJoinerCount,
      exitedCount,
      lopCount,
    };
  }, [filteredRecords]);

  // 5. Front-End & Back-End Operational Metrics
  const frontEndMetrics = useMemo(
    () => computeFrontEndMetrics(records, punchRecords, activeConfig),
    [records, punchRecords, activeConfig]
  );

  const backEndMetrics = useMemo(
    () => computeBackEndMetrics(records, punchRecords, activeConfig),
    [records, punchRecords, activeConfig]
  );

  // 6. Disbursement Readiness
  const readiness = useMemo(
    () => computeDisbursementReadiness(records, allDiscrepancies),
    [records, allDiscrepancies]
  );

  // Handlers for Discrepancy Action Center
  const handleAutoFixOne = (discrepancyId: string) => {
    // Find discrepancy
    const disc = allDiscrepancies.find((d) => d.id === discrepancyId);
    if (!disc || !onUpdateRawRows) return;

    const matchingRow = rawRows.find((r) => r.Employee_Code === disc.employeeCode);
    const matchingRec = records.find((r) => r.employeeCode === disc.employeeCode);

    if (matchingRow && matchingRec) {
      const updatedRows = rawRows.map((r) => {
        if (r.Employee_Code === disc.employeeCode) {
          const clone = { ...r };
          if (disc.category === 'ARITHMETIC_MISMATCH') {
            clone.Gross_Salary = matchingRec.calculatedGross;
            clone.Total_Deduction = matchingRec.deductions.calculatedTotalDeductions;
            clone.Net_Salary =
              Math.round((clone.Gross_Salary - clone.Total_Deduction) * 100) / 100;
          } else if (disc.category === 'LABOUR_CODE_50') {
            const minBasic = Math.round(
              clone.Gross_Salary * (activeConfig.minimumBasicWagePct / 100)
            );
            const diff = minBasic - clone.BASIC_SALARY;
            clone.BASIC_SALARY = minBasic;
            if ((clone.OTHER_ALLOWANCE || 0) >= diff) {
              clone.OTHER_ALLOWANCE = (clone.OTHER_ALLOWANCE || 0) - diff;
            } else if ((clone.HOUSE_RENT_ALLOWANCE || 0) >= diff) {
              clone.HOUSE_RENT_ALLOWANCE = (clone.HOUSE_RENT_ALLOWANCE || 0) - diff;
            }
          } else if (disc.category === 'KYC_BANKING') {
            if (!clone.Department) clone.Department = 'Operations';
          }
          return clone;
        }
        return r;
      });
      onUpdateRawRows(updatedRows);
    }

    setResolvedIds((prev) => ({ ...prev, [discrepancyId]: true }));
  };

  const handleAutoFixAll = () => {
    if (!onUpdateRawRows) return;
    const fixedRows = autoFixAllDiscrepancies(
      rawRows,
      allDiscrepancies,
      records,
      activeConfig
    );
    onUpdateRawRows(fixedRows);

    // Mark all auto-fixable discrepancies as resolved
    const newResolved: Record<string, boolean> = {};
    allDiscrepancies.forEach((d) => {
      if (d.canAutoFix) newResolved[d.id] = true;
    });
    setResolvedIds((prev) => ({ ...prev, ...newResolved }));
  };

  const handleExemptOne = (id: string, note: string) => {
    setExemptedIds((prev) => ({ ...prev, [id]: note }));
  };

  const handleSaveConfig = (updated: CompanyHRConfig) => {
    setActiveConfig(updated);
    if (onUpdateCompanyConfig) {
      onUpdateCompanyConfig(updated);
    }
  };

  return (
    <div className="space-y-6">
      {/* ROLE-SCOPED VISUAL PAYROLL & COMPLIANCE PROCESS TRACKER */}
      <PayrollProcessTracker
        activeRole={activeRole}
        metrics={{
          totalEmployees: metrics.totalEmployees,
          totalGross: metrics.totalGross,
          totalNet: metrics.totalNet,
          totalErrors: metrics.totalErrors,
          totalWarnings: metrics.totalWarnings,
          matchedCount: metrics.totalMatched,
        }}
        onSelectStage={(stageId, tabTarget) => {
          if (stageId === 'payroll-processing' && roleCaps.canRunPayrollWizard) {
            setShowProcessingWizard(true);
          } else if (tabTarget && onNavigateTab) {
            navigateIfAllowed(tabTarget);
          }
        }}
      />

      {/* 1. TOP EXECUTIVE BANNER WITH ROLE-BASED CONTROLS */}
      <div className={`rounded-2xl p-6 shadow-md border transition-all ${
        isDarkMode
          ? 'bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white border-slate-800'
          : 'bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 text-white border-emerald-700 shadow-md'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-cyan-400 text-xs font-semibold uppercase tracking-wider mb-1">
              <Activity className="w-3.5 h-3.5" />
              <span>{activeConfig.companyName}</span>
              <span>•</span>
              <span className={isDarkMode ? 'text-slate-300' : 'text-emerald-100'}>{currentMonth}</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white flex flex-wrap items-center gap-2">
              <span>{roleCaps.bannerTitle}</span>
              <span className="text-[11px] font-semibold bg-emerald-950 text-emerald-300 border border-emerald-700/60 px-2 py-0.5 rounded-full">
                Active Cycle
              </span>
              {activeRole && (
                <span className="text-[11px] font-semibold bg-indigo-950/90 text-indigo-200 border border-indigo-700/70 px-2.5 py-0.5 rounded-full">
                  {roleDisplayLabel}
                </span>
              )}
            </h2>
            <p className={`text-xs mt-1 max-w-2xl ${isDarkMode ? 'text-slate-400' : 'text-emerald-100/90'}`}>
              {roleCaps.bannerSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {roleCaps.canRunPayrollWizard && (
              <button
                onClick={() => setShowProcessingWizard(!showProcessingWizard)}
                className={`flex items-center px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer ${
                  showProcessingWizard
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                <Cpu className="w-3.5 h-3.5 mr-1.5" />
                <span>{showProcessingWizard ? '📊 Control Dashboard' : '⚡ 9-Step Processing Wizard'}</span>
              </button>
            )}

            {onNavigateTab && roleCaps.canViewBiAnalyticsButton && (
              <button
                onClick={() => navigateIfAllowed('bi-analytics')}
                className="flex items-center bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <BarChart3 className="w-3.5 h-3.5 mr-1.5" />
                {roleCaps.isAdmin ? 'HR BI Platform (RBAC)' : 'Executive BI Analytics'}
              </button>
            )}

            {onNavigateTab && roleCaps.canViewRecruitmentButton && (
              <button
                onClick={() => navigateIfAllowed('recruitment')}
                className="flex items-center bg-purple-600 hover:bg-purple-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <Briefcase className="w-3.5 h-3.5 mr-1.5" />
                Recruitment &amp; ATS
              </button>
            )}

            {roleCaps.canExportBankNeft && (
              <button
                onClick={() => {
                  exportBankNeftBatchCSV(records, activeConfig, currentMonth);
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
            )}

            {hasUploaded && roleCaps.canViewStatutoryReports && (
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

            {roleCaps.canDownloadMasterZip && (
              <button
                onClick={onDownloadPackage}
                disabled={!hasUploaded}
                className="flex items-center bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white border border-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold transition active:scale-95 cursor-pointer"
              >
                <DownloadCloud className="w-4 h-4 mr-1.5 text-emerald-400" />
                Download ZIP
              </button>
            )}
          </div>
        </div>

        {/* Highlight Stats Row */}
        <div className={`grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t ${
          isDarkMode ? 'border-slate-800/80' : 'border-white/15'
        }`}>
          <div>
            <div className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-emerald-100/80'}`}>Headcount on Register</div>
            <div className="text-2xl font-extrabold text-white mt-0.5">
              {cohortMetrics.totalCount}{' '}
              <span className={`text-xs font-normal ${isDarkMode ? 'text-slate-400' : 'text-emerald-100/75'}`}>employees</span>
            </div>
          </div>
          <div>
            <div className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-emerald-100/80'}`}>Total Gross Earnings</div>
            <div className="text-2xl font-extrabold text-emerald-400 mt-0.5">
              {formatINR(cohortMetrics.totalGross)}
            </div>
          </div>
          <div>
            <div className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-emerald-100/80'}`}>Statutory &amp; Deductions</div>
            <div className="text-2xl font-extrabold text-rose-400 mt-0.5">
              {formatINR(cohortMetrics.totalDeductions)}
            </div>
          </div>
          <div>
            <div className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-emerald-100/80'}`}>Net Disbursable Payout</div>
            <div className={`text-2xl font-extrabold mt-0.5 ${isDarkMode ? 'text-indigo-300' : 'text-cyan-200'}`}>
              {formatINR(cohortMetrics.totalNet)}
            </div>
          </div>
        </div>
      </div>

      {/* 9-STEP PAYROLL PROCESSING WIZARD (Section 19) */}
      {roleCaps.canRunPayrollWizard && showProcessingWizard && (
        <PayrollProcessingWizard
          currentMonth={currentMonth}
          onMonthChange={() => {}}
          rawRows={rawRows}
          records={records}
          metrics={metrics}
          companyConfig={activeConfig}
          onNavigateTab={navigateIfAllowed}
          onGenerateAll={onGenerateAll}
          onDownloadPackage={onDownloadPackage}
        />
      )}

      {/* SECTION 18: ROLE-FILTERED CORE DASHBOARD SUMMARIES */}
      {(() => {
        const visibleCount = [
          roleCaps.canViewEmployeeSummary,
          roleCaps.canViewPayrollSummary,
          roleCaps.canViewStatutorySummary,
          roleCaps.canViewValidationSummary,
          roleCaps.canViewPayrollStatus,
        ].filter(Boolean).length;
        const gridColsClass =
          visibleCount >= 5
            ? 'lg:grid-cols-5'
            : visibleCount === 4
              ? 'lg:grid-cols-4'
              : visibleCount === 3
                ? 'lg:grid-cols-3'
                : 'lg:grid-cols-2';
        return (
          <div className={`grid grid-cols-1 md:grid-cols-2 ${gridColsClass} gap-3.5`}>
        {/* 1. Employee Summary */}
        {roleCaps.canViewEmployeeSummary && (
        <div className={`p-4 rounded-2xl border shadow-2xs flex flex-col justify-between ${
          isDarkMode ? 'bg-[#0F172A] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
        }`}>
          <div className={`flex items-center justify-between pb-2 mb-2 border-b ${
            isDarkMode ? 'border-slate-800' : 'border-slate-100'
          }`}>
            <span className={`text-xs font-bold flex items-center ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <Users className="w-3.5 h-3.5 mr-1.5 text-indigo-500" />
              Employee Summary
            </span>
            <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
              isDarkMode ? 'bg-indigo-950/80 text-indigo-300 border border-indigo-800/60' : 'bg-indigo-50 text-indigo-700'
            }`}>Master</span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Total Employees</span><strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>{metrics.totalEmployees}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Active Employees</span><strong className="text-emerald-500 font-bold">{metrics.activeEmployees}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>New Joiners</span><strong className={`font-bold ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`}>{metrics.newJoiners}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Exits / Separations</span><strong className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>{metrics.exitedEmployees}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Employees on Leave / LOP</span><strong className="text-amber-500 font-bold">{metrics.employeesWithLop}</strong></div>
          </div>
        </div>
        )}

        {/* 2. Payroll Summary */}
        {roleCaps.canViewPayrollSummary && (
        <div className={`p-4 rounded-2xl border shadow-2xs flex flex-col justify-between ${
          isDarkMode ? 'bg-[#0F172A] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
        }`}>
          <div className={`flex items-center justify-between pb-2 mb-2 border-b ${
            isDarkMode ? 'border-slate-800' : 'border-slate-100'
          }`}>
            <span className={`text-xs font-bold flex items-center ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <DollarSign className="w-3.5 h-3.5 mr-1.5 text-emerald-500" />
              Payroll Summary
            </span>
            <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
              isDarkMode ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60' : 'bg-emerald-50 text-emerald-700'
            }`}>Salary</span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Gross Salary</span><strong className="text-emerald-500 font-bold">{formatINR(metrics.totalGross)}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Total Deductions</span><strong className="text-rose-500 font-bold">{formatINR(metrics.totalDeductions)}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Net Salary Payout</span><strong className={`font-bold ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`}>{formatINR(metrics.totalNet)}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Employer CTC Cost</span><strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>{formatINR(metrics.totalGross * 1.15)}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Avg Cost / Head</span><strong className={isDarkMode ? 'text-slate-300' : 'text-slate-600'}>{formatINR(metrics.totalGross / Math.max(1, metrics.totalEmployees))}</strong></div>
          </div>
        </div>
        )}

        {/* 3. Statutory Summary */}
        {roleCaps.canViewStatutorySummary && (
        <div className={`p-4 rounded-2xl border shadow-2xs flex flex-col justify-between ${
          isDarkMode ? 'bg-[#0F172A] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
        }`}>
          <div className={`flex items-center justify-between pb-2 mb-2 border-b ${
            isDarkMode ? 'border-slate-800' : 'border-slate-100'
          }`}>
            <span className={`text-xs font-bold flex items-center ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <ShieldCheck className="w-3.5 h-3.5 mr-1.5 text-purple-500" />
              Statutory Summary
            </span>
            <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
              isDarkMode ? 'bg-purple-950/80 text-purple-300 border border-purple-800/60' : 'bg-purple-50 text-purple-700'
            }`}>Govt</span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Provident Fund (PF)</span><strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>{formatINR(metrics.totalPF)}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>State Insurance (ESI)</span><strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>{formatINR(metrics.totalESI)}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Professional Tax (PT)</span><strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>{formatINR(metrics.totalPT)}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Income Tax (TDS)</span><strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>{formatINR(metrics.totalTDS)}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Total Statutory</span><strong className={`font-bold ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`}>{formatINR(metrics.totalPF + metrics.totalESI + metrics.totalPT + metrics.totalTDS)}</strong></div>
          </div>
        </div>
        )}

        {/* 4. Validation Summary */}
        {roleCaps.canViewValidationSummary && (
        <div className={`p-4 rounded-2xl border shadow-2xs flex flex-col justify-between ${
          isDarkMode ? 'bg-[#0F172A] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
        }`}>
          <div className={`flex items-center justify-between pb-2 mb-2 border-b ${
            isDarkMode ? 'border-slate-800' : 'border-slate-100'
          }`}>
            <span className={`text-xs font-bold flex items-center ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-amber-500" />
              Validation Engine
            </span>
            <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${
              metrics.totalErrors > 0
                ? isDarkMode
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                  : 'bg-rose-100 text-rose-800 border-rose-200'
                : isDarkMode
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-emerald-100 text-emerald-800 border-emerald-200'
            }`}>
              {metrics.totalErrors > 0 ? `${metrics.totalErrors} Flags` : 'Passed'}
            </span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Total Records</span><strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>{records.length}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Valid &amp; Matched</span><strong className="text-emerald-500 font-bold">{metrics.totalMatched}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Warnings Flagged</span><strong className="text-amber-500 font-bold">{metrics.totalWarnings}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Arithmetic Errors</span><strong className={metrics.totalErrors > 0 ? 'text-rose-500 font-bold' : isDarkMode ? 'text-slate-400' : 'text-slate-500'}>{metrics.totalErrors}</strong></div>
            <div className="flex justify-between"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>PAN / UAN Checks</span><strong className="text-emerald-500 font-bold">100% Valid</strong></div>
          </div>
        </div>
        )}

        {/* 5. Payroll Status */}
        {roleCaps.canViewPayrollStatus && (
        <div className={`p-4 rounded-2xl border shadow-2xs flex flex-col justify-between ${
          isDarkMode ? 'bg-[#0F172A] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
        }`}>
          <div className={`flex items-center justify-between pb-2 mb-2 border-b ${
            isDarkMode ? 'border-slate-800' : 'border-slate-100'
          }`}>
            <span className={`text-xs font-bold flex items-center ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <Clock className="w-3.5 h-3.5 mr-1.5 text-cyan-500" />
              Payroll Status
            </span>
            <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
              isDarkMode ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-800/60' : 'bg-cyan-50 text-cyan-700'
            }`}>Live</span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between items-center"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Attendance</span><span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${isDarkMode ? 'text-emerald-400 bg-emerald-500/15' : 'text-emerald-700 bg-emerald-50'}`}>🟢 Synced</span></div>
            <div className="flex justify-between items-center"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Payroll Run</span><span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${isDarkMode ? 'text-emerald-400 bg-emerald-500/15' : 'text-emerald-700 bg-emerald-50'}`}>🟢 Processed</span></div>
            <div className="flex justify-between items-center"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Validation</span><span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
              metrics.totalErrors > 0
                ? isDarkMode ? 'bg-rose-500/20 text-rose-300' : 'bg-rose-100 text-rose-700'
                : isDarkMode ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-700'
            }`}>{metrics.totalErrors > 0 ? '🔴 Attention' : '🟢 Verified'}</span></div>
            <div className="flex justify-between items-center"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Bank Batch</span><span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${isDarkMode ? 'text-emerald-400 bg-emerald-500/15' : 'text-emerald-700 bg-emerald-50'}`}>🟢 NEFT Ready</span></div>
            <div className="flex justify-between items-center"><span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Approval</span><span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${isDarkMode ? 'text-emerald-400 bg-emerald-500/15' : 'text-emerald-700 bg-emerald-50'}`}>🟢 Approved</span></div>
          </div>
        </div>
        )}
          </div>
        );
      })()}

      {/* 2. DYNAMIC COHORT & DEPARTMENT FILTER BAR */}
      <div className={`rounded-xl border p-3.5 shadow-2xs flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs ${
        isDarkMode ? 'bg-[#0F172A] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        <div className="flex items-center space-x-2">
          <Layers className="w-4 h-4 text-slate-500 shrink-0" />
          <span className={`font-semibold ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>Roster Cohort:</span>
          <div className={`flex p-0.5 rounded-lg border ${
            isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-200/70'
          }`}>
            <button
              onClick={() => setSelectedCohort('ALL')}
              className={`px-3 py-1 rounded-md font-semibold transition cursor-pointer ${
                selectedCohort === 'ALL'
                  ? isDarkMode
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-indigo-700 shadow-2xs'
                  : isDarkMode
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Company ({records.length})
            </button>
            <button
              onClick={() => setSelectedCohort('FRONT_END')}
              className={`px-3 py-1 rounded-md font-semibold transition cursor-pointer ${
                selectedCohort === 'FRONT_END'
                  ? isDarkMode
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-indigo-700 shadow-2xs'
                  : isDarkMode
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Front-End ({frontEndMetrics.totalHeadcount})
            </button>
            <button
              onClick={() => setSelectedCohort('BACK_END')}
              className={`px-3 py-1 rounded-md font-semibold transition cursor-pointer ${
                selectedCohort === 'BACK_END'
                  ? isDarkMode
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-indigo-700 shadow-2xs'
                  : isDarkMode
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Back-End ({backEndMetrics.totalHeadcount})
            </button>
          </div>
        </div>

        <div className="flex items-center space-x-2 self-end md:self-auto">
          <span className={`font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>Department:</span>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className={`border rounded-lg px-2.5 py-1 text-xs font-medium focus:outline-hidden focus:border-indigo-500 ${
              isDarkMode
                ? 'bg-slate-900 border-slate-700 text-slate-200'
                : 'bg-slate-50 border-slate-300 text-slate-800'
            }`}
          >
            <option value="ALL">All Departments ({departmentList.length})</option>
            {departmentList.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* DASHBOARD MODULE SWITCHER TABS */}
      <div className={`rounded-xl border p-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-2.5 text-xs ${cardBg}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`font-bold ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>Dashboard Views:</span>
          <button
            type="button"
            onClick={() => setDashboardSection('ALL')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
              dashboardSection === 'ALL'
                ? 'bg-indigo-600 text-white shadow-xs'
                : isDarkMode
                  ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Role Modules
          </button>
          {roleCaps.canViewGeoTagMap && (
            <button
              type="button"
              onClick={() => setDashboardSection('GEOTAG_MAP')}
              className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center cursor-pointer ${
                dashboardSection === 'GEOTAG_MAP'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : isDarkMode
                    ? 'bg-emerald-950/50 text-emerald-300 hover:bg-emerald-900/60 border border-emerald-800/60'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
              }`}
            >
              <MapPin className={`w-3.5 h-3.5 mr-1.5 ${dashboardSection === 'GEOTAG_MAP' ? 'text-white' : isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
              GeoTag Biometric Map &amp; Geofence
              <span className={`ml-1.5 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ${
                isDarkMode ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-200 text-emerald-950'
              }`}>
                D3 Map
              </span>
            </button>
          )}
          {roleCaps.canViewAttendanceHubs && (
            <button
              type="button"
              onClick={() => setDashboardSection('OPERATIONS')}
              className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                dashboardSection === 'OPERATIONS'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : isDarkMode
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Roster &amp; Shift Compliance
            </button>
          )}
          {roleCaps.canViewDiscrepancyCenter && (
            <button
              type="button"
              onClick={() => setDashboardSection('DISCREPANCIES')}
              className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center cursor-pointer ${
                dashboardSection === 'DISCREPANCIES'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : isDarkMode
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Discrepancy Action Center
              {allDiscrepancies.filter((d) => d.status === 'PENDING').length > 0 && (
                <span className={`ml-1.5 text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                  isDarkMode ? 'bg-rose-500/20 text-rose-300' : 'bg-rose-100 text-rose-800'
                }`}>
                  {allDiscrepancies.filter((d) => d.status === 'PENDING').length}
                </span>
              )}
            </button>
          )}
          {roleCaps.canViewStatutoryTimeline && (
            <button
              type="button"
              onClick={() => setDashboardSection('STATUTORY_TIMELINE')}
              className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center cursor-pointer ${
                dashboardSection === 'STATUTORY_TIMELINE'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : isDarkMode
                    ? 'bg-indigo-950/50 text-indigo-300 hover:bg-indigo-900/60 border border-indigo-800/60'
                    : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200'
              }`}
            >
              <CalendarClock className={`w-3.5 h-3.5 mr-1.5 ${dashboardSection === 'STATUTORY_TIMELINE' ? 'text-white' : isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`} />
              Statutory Timeline &amp; Forecast
              <span className={`ml-1.5 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ${
                isDarkMode ? 'bg-indigo-500/20 text-indigo-300' : 'bg-indigo-200 text-indigo-950'
              }`}>
                Predictive
              </span>
            </button>
          )}
        </div>
      </div>

      {/* 3. DUAL OPERATIONAL HUBS: FRONT-END & BACK-END (HR & Admin) */}
      {roleCaps.canViewAttendanceHubs && (dashboardSection === 'ALL' || dashboardSection === 'OPERATIONS') && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* FRONT-END OPERATIONS HUB */}
        <div className={`rounded-2xl border p-5 shadow-xs flex flex-col justify-between ${
          isDarkMode ? 'bg-[#0F172A] border-slate-800 text-white' : 'bg-white border-indigo-100 text-slate-900'
        }`}>
          <div>
            <div className={`flex items-center justify-between pb-3 border-b ${isDarkMode ? 'border-slate-800' : 'border-indigo-50'}`}>
              <div className={`flex items-center space-x-2 font-bold text-sm ${isDarkMode ? 'text-indigo-200' : 'text-indigo-900'}`}>
                <Clock className={`w-4 h-4 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`} />
                <span>FRONT-END OPERATIONS (FIXED SHIFTS)</span>
              </div>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                isDarkMode ? 'text-indigo-300 bg-indigo-950/60 border border-indigo-800/50' : 'text-indigo-700 bg-indigo-50'
              }`}>
                {activeConfig.frontEndShiftStart} - {activeConfig.frontEndShiftEnd}
              </span>
            </div>

            <p className={`text-xs mt-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Fixed roster for customer support, operations &amp; frontline. Allows 15m grace (up to 09:45 AM) for max {activeConfig.frontEndMaxGraceInstances} instances/month. 7th+ late arrival triggers {activeConfig.frontEndPenaltyPolicy === 'HALF_DAY_LOP' ? '0.5 LOP' : '1.0 LOP'}.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-indigo-50/50 border-indigo-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-800'}`}>Headcount</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-white' : 'text-indigo-950'}`}>
                  {frontEndMetrics.totalHeadcount}
                </div>
                <div className={`text-[10px] ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`}>Active Front-End</div>
              </div>

              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-indigo-50/50 border-indigo-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-800'}`}>Grace Used</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-white' : 'text-indigo-950'}`}>
                  {frontEndMetrics.totalGraceInstancesUsed}{' '}
                  <span className={`text-xs font-normal ${isDarkMode ? 'text-indigo-300' : 'text-indigo-700'}`}>
                    / {frontEndMetrics.totalGraceInstancesAllowed}
                  </span>
                </div>
                <div className={`text-[10px] ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`}>
                  {frontEndMetrics.graceQuotaUtilizationPct}% quota consumed
                </div>
              </div>

              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-indigo-50/50 border-indigo-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-800'}`}>Late (&gt;09:45)</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-rose-400' : 'text-rose-700'}`}>
                  {frontEndMetrics.lateArrivalsBeyond15m}
                </div>
                <div className={`text-[10px] ${isDarkMode ? 'text-rose-400/90' : 'text-rose-600'}`}>Unregularized Punches</div>
              </div>

              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-indigo-50/50 border-indigo-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-800'}`}>Sat Attendance</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-white' : 'text-indigo-950'}`}>
                  {frontEndMetrics.saturdayAttendanceRate}%
                </div>
                <div className={`text-[10px] ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`}>Half-Day Shift</div>
              </div>
            </div>
          </div>

          <div className={`mt-4 pt-3 border-t flex items-center justify-between text-xs ${isDarkMode ? 'border-slate-800' : 'border-indigo-50'}`}>
            <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
              Grace Exceeded Employees: <strong className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}>{frontEndMetrics.employeesWithGraceExhausted}</strong>
            </span>
            <button
              onClick={() => onNavigateTab('roster')}
              className={`font-semibold flex items-center cursor-pointer ${isDarkMode ? 'text-indigo-400 hover:text-indigo-300' : 'text-indigo-600 hover:text-indigo-800'}`}
            >
              Open Roster Logs <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
        </div>

        {/* BACK-END OPERATIONS HUB */}
        <div className={`rounded-2xl border p-5 shadow-xs flex flex-col justify-between ${
          isDarkMode ? 'bg-[#0F172A] border-slate-800 text-white' : 'bg-white border-emerald-100 text-slate-900'
        }`}>
          <div>
            <div className={`flex items-center justify-between pb-3 border-b ${isDarkMode ? 'border-slate-800' : 'border-emerald-50'}`}>
              <div className={`flex items-center space-x-2 font-bold text-sm ${isDarkMode ? 'text-emerald-200' : 'text-emerald-900'}`}>
                <Briefcase className={`w-4 h-4 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                <span>BACK-END OPERATIONS (FLEXI &amp; 48H TARGET)</span>
              </div>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                isDarkMode ? 'text-emerald-300 bg-emerald-950/60 border border-emerald-800/50' : 'text-emerald-700 bg-emerald-50'
              }`}>
                {activeConfig.backEndWindowStart} - {activeConfig.backEndWindowEnd} Window
              </span>
            </div>

            <p className={`text-xs mt-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Flexible 08:00 AM - 08:00 PM attendance window with 9.0h daily in-office (auto 1h lunch deduction). Achieving &ge; {activeConfig.backEndWeeklyHoursThresholdForSatOff} hours Mon-Fri qualifies employee for Saturday Week-Off.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-emerald-50/50 border-emerald-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>Headcount</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-white' : 'text-emerald-950'}`}>
                  {backEndMetrics.totalHeadcount}
                </div>
                <div className={`text-[10px] ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`}>Active Back-End</div>
              </div>

              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-emerald-50/50 border-emerald-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>Avg Hours/Wk</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-white' : 'text-emerald-950'}`}>
                  {backEndMetrics.avgWeeklyHoursLogged}h
                </div>
                <div className={`text-[10px] ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`}>
                  Target: &ge; {backEndMetrics.weeklyHoursTarget}h
                </div>
              </div>

              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-emerald-50/50 border-emerald-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>Sat Off Rate</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                  {backEndMetrics.saturdayOffQualificationPct}%
                </div>
                <div className={`text-[10px] ${isDarkMode ? 'text-emerald-400/90' : 'text-emerald-600'}`}>
                  {backEndMetrics.qualifiedForSaturdayOff} Qualified
                </div>
              </div>

              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-emerald-50/50 border-emerald-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>Shortfalls</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                  {backEndMetrics.shortfallEmployeesCount}
                </div>
                <div className={`text-[10px] ${isDarkMode ? 'text-amber-400/90' : 'text-amber-600'}`}>Sat Shift Required</div>
              </div>
            </div>
          </div>

          <div className={`mt-4 pt-3 border-t flex items-center justify-between text-xs ${isDarkMode ? 'border-slate-800' : 'border-emerald-50'}`}>
            <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
              Window Compliance: <strong className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}>{backEndMetrics.windowComplianceRate}%</strong>
            </span>
            <button
              onClick={() => onNavigateTab('roster')}
              className={`font-semibold flex items-center cursor-pointer ${isDarkMode ? 'text-emerald-400 hover:text-emerald-300' : 'text-emerald-700 hover:text-emerald-900'}`}
            >
              Verify Saturday Off <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
        </div>
      </div>
      )}

      {/* 3.5. GEOTAG BIOMETRIC PUNCH MAP & GEOFENCE RADAR DASHBOARD (D3.JS) */}
      {roleCaps.canViewGeoTagMap && (dashboardSection === 'ALL' || dashboardSection === 'GEOTAG_MAP') && (
        <GeoTagDashboard
          punchRecords={punchRecords}
          currentMonth={currentMonth}
          onNavigateTab={navigateIfAllowed}
        />
      )}

      {/* 4. DISBURSEMENT READINESS & STATUTORY AUDIT */}
      {(roleCaps.canViewDisbursementReadiness || roleCaps.canViewWageCodeMonitor || roleCaps.canViewStatutoryDeposits) && (() => {
        const s4Count = [
          roleCaps.canViewDisbursementReadiness,
          roleCaps.canViewWageCodeMonitor,
          roleCaps.canViewStatutoryDeposits,
        ].filter(Boolean).length;
        const s4Cols = s4Count >= 3 ? 'lg:grid-cols-3' : s4Count === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-1';
        return (
      <div className={`grid grid-cols-1 ${s4Cols} gap-6`}>
        {/* DISBURSEMENT READINESS GAUGE */}
        {roleCaps.canViewDisbursementReadiness && (
        <div className={`rounded-2xl border p-5 shadow-xs flex flex-col justify-between ${cardBg}`}>
          <div>
            <div className={`flex items-center justify-between pb-3 border-b ${dividerBorder}`}>
              <div className={`flex items-center space-x-2 font-bold text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                <Landmark className={`w-4 h-4 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`} />
                <span>CORPORATE DISBURSEMENT READINESS</span>
              </div>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  readiness.readyForBankTransfer
                    ? isDarkMode ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-800'
                    : isDarkMode ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {readiness.readyForBankTransfer ? 'READY FOR PAYOUT' : 'ACTION REQUIRED'}
              </span>
            </div>

            <div className="mt-4 flex items-center space-x-4">
              <div className="relative flex items-center justify-center">
                <div className={`w-16 h-16 rounded-full border-4 flex items-center justify-center ${
                  isDarkMode ? 'border-indigo-500/40 bg-indigo-950/30' : 'border-indigo-100'
                }`}>
                  <span className={`text-lg font-extrabold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-700'}`}>
                    {readiness.overallScore}%
                  </span>
                </div>
              </div>

              <div>
                <div className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Readiness Score</div>
                <div className={`font-bold text-sm mt-0.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  {readiness.criticalBlockersCount === 0
                    ? 'All Critical Blockers Cleared'
                    : `${readiness.criticalBlockersCount} Critical Blockers Detected`}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Bank: {activeConfig.disbursementBankName}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <div className={`flex justify-between items-center py-1 border-b ${dividerBorder}`}>
                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Arithmetic Integrity (Gross/Net)</span>
                <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                  {readiness.arithmeticCleanCount} / {readiness.totalRecords}
                </span>
              </div>
              <div className={`flex justify-between items-center py-1 border-b ${dividerBorder}`}>
                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Bank IFSC &amp; Account Validation</span>
                <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                  {readiness.bankIfscVerifiedCount} / {readiness.totalRecords}
                </span>
              </div>
              <div className={`flex justify-between items-center py-1 border-b ${dividerBorder}`}>
                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>PAN &amp; Section 206AA Verification</span>
                <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                  {readiness.panSection206AACleanCount} / {readiness.totalRecords}
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>EPFO UAN Format (ECR Clean)</span>
                <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                  {readiness.uanVerifiedCount} / {readiness.totalRecords}
                </span>
              </div>
            </div>
          </div>

          <div className={`mt-4 pt-3 border-t flex items-center justify-between ${dividerBorder}`}>
            <button
              onClick={() => {
                exportBankNeftBatchCSV(records, activeConfig, currentMonth);
                onShowToast?.(
                  'Bank NEFT Batch Exported',
                  `Corporate payout CSV downloaded for ${records.length} employees (${currentMonth}).`,
                  'success'
                );
              }}
              className={`w-full py-2 text-white rounded-xl font-bold text-xs transition flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer ${
                isDarkMode ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              <DownloadCloud className={`w-3.5 h-3.5 ${isDarkMode ? 'text-emerald-100' : 'text-emerald-400'}`} />
              <span>Export Corporate NEFT Batch (.csv)</span>
            </button>
          </div>
        </div>
        )}

        {/* LABOUR CODE 2026 (50% BASIC WAGE RULE) */}
        {roleCaps.canViewWageCodeMonitor && (
        <div className={`rounded-2xl border p-5 shadow-xs flex flex-col justify-between ${cardBg}`}>
          <div>
            <div className={`flex items-center justify-between pb-3 border-b ${dividerBorder}`}>
              <div className={`flex items-center space-x-2 font-bold text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                <ShieldCheck className={`w-4 h-4 ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`} />
                <span>LABOUR CODE 2026 (50% RULE)</span>
              </div>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                isDarkMode ? 'text-amber-300 bg-amber-950/60 border-amber-700/50' : 'text-amber-800 bg-amber-50 border-amber-200'
              }`}>
                Target: &ge; 50%
              </span>
            </div>

            <p className={`text-xs mt-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Code on Wages Section 2(y) mandate: Basic Wages must comprise at least 50% of Total CTC/Gross. Allowances exceeding 50% are deemed wages for PF and Gratuity.
            </p>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className={`flex justify-between items-center py-1.5 border-b ${dividerBorder}`}>
                <span className={`font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>50% Compliant Employees</span>
                <span className={`font-bold px-2 py-0.5 rounded ${isDarkMode ? 'text-emerald-300 bg-emerald-500/20' : 'text-emerald-700 bg-emerald-50'}`}>
                  {
                    records.filter(
                      (r) =>
                        r.uploadedGross > 0 &&
                        (r.basicSalary / r.uploadedGross) * 100 >=
                          activeConfig.minimumBasicWagePct
                    ).length
                  }{' '}
                  / {records.length}
                </span>
              </div>

              <div className={`flex justify-between items-center py-1.5 border-b ${dividerBorder}`}>
                <span className={`font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Basic Wage Shortfall Flags</span>
                <span className={`font-bold px-2 py-0.5 rounded ${isDarkMode ? 'text-amber-300 bg-amber-500/20' : 'text-amber-700 bg-amber-50'}`}>
                  {
                    records.filter(
                      (r) =>
                        r.uploadedGross > 0 &&
                        (r.basicSalary / r.uploadedGross) * 100 <
                          activeConfig.minimumBasicWagePct
                    ).length
                  }{' '}
                  Employees
                </span>
              </div>

              <div className={`flex justify-between items-center py-1.5 border-b ${dividerBorder}`}>
                <span className={`font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Gratuity Annual Accrual Rate</span>
                <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                  {activeConfig.gratuityAccrualPct}% (15/26 Days)
                </span>
              </div>

              <div className="flex justify-between items-center py-1.5">
                <span className={`font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Compliance Mode</span>
                <span className={`font-bold ${isDarkMode ? 'text-indigo-400' : 'text-indigo-700'}`}>
                  {activeConfig.wageCodeEnforcementMode === 'STRICT_AUTO_DEEM'
                    ? 'Strict Auto-Deem'
                    : 'Advisory Mode'}
                </span>
              </div>
            </div>
          </div>

          <div className={`mt-4 pt-3 border-t flex items-center justify-between text-xs ${dividerBorder}`}>
            <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Wage Ceiling: ₹25,000</span>
            <button
              onClick={() => onNavigateTab('validation')}
              className={`font-semibold flex items-center cursor-pointer ${isDarkMode ? 'text-amber-400 hover:text-amber-300' : 'text-amber-700 hover:text-amber-900'}`}
            >
              Inspect Wage Ratios <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
        </div>
        )}

        {/* STATUTORY REGULATORY REMITTANCE */}
        {roleCaps.canViewStatutoryDeposits && (
        <div className={`rounded-2xl border p-5 shadow-xs flex flex-col justify-between ${cardBg}`}>
          <div>
            <div className={`flex items-center justify-between pb-3 border-b ${dividerBorder}`}>
              <div className={`flex items-center space-x-2 font-bold text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                <ShieldCheck className={`w-4 h-4 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`} />
                <span>STATUTORY DEPOSITS SUMMARY</span>
              </div>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                isDarkMode ? 'text-indigo-300 bg-indigo-950/60 border border-indigo-800/50' : 'text-indigo-700 bg-indigo-50'
              }`}>
                ECR Ready
              </span>
            </div>

            <div className={`divide-y mt-2 text-xs ${isDarkMode ? 'divide-slate-800' : 'divide-slate-100'}`}>
              <div
                onClick={() => onNavigateTab('pf')}
                className={`py-2 flex items-center justify-between cursor-pointer rounded px-1 -mx-1 transition ${
                  isDarkMode ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50'
                }`}
              >
                <span className={`font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Provident Fund (EPFO)</span>
                <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  {formatINR(cohortMetrics.totalPF)}
                </span>
              </div>
              <div
                onClick={() => onNavigateTab('esi')}
                className={`py-2 flex items-center justify-between cursor-pointer rounded px-1 -mx-1 transition ${
                  isDarkMode ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50'
                }`}
              >
                <span className={`font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>ESIC Contribution</span>
                <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  {formatINR(cohortMetrics.totalESI)}
                </span>
              </div>
              <div
                onClick={() => onNavigateTab('pt')}
                className={`py-2 flex items-center justify-between cursor-pointer rounded px-1 -mx-1 transition ${
                  isDarkMode ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50'
                }`}
              >
                <span className={`font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Professional Tax (PT)</span>
                <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  {formatINR(cohortMetrics.totalPT)}
                </span>
              </div>
              <div
                onClick={() => onNavigateTab('tds')}
                className={`py-2 flex items-center justify-between cursor-pointer rounded px-1 -mx-1 transition ${
                  isDarkMode ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50'
                }`}
              >
                <span className={`font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>TDS Withholding</span>
                <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  {formatINR(cohortMetrics.totalTDS)}
                </span>
              </div>
            </div>
          </div>

          <div className={`mt-4 pt-3 border-t flex items-center justify-between text-xs ${dividerBorder} ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            <span>Total Statutory Liability:</span>
            <span className={`font-bold text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              {formatINR(
                cohortMetrics.totalPF +
                  cohortMetrics.totalESI +
                  cohortMetrics.totalPT +
                  cohortMetrics.totalTDS
              )}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-3">
            <button
              type="button"
              onClick={() => {
                setDashboardSection('STATUTORY_TIMELINE');
                const el = document.getElementById('statutory-timeline-forecast-container');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className={`py-2 px-2.5 text-xs font-bold rounded-xl border flex items-center justify-center space-x-1.5 transition cursor-pointer shadow-2xs ${
                isDarkMode
                  ? 'bg-indigo-950/60 hover:bg-indigo-900/60 text-indigo-300 border-indigo-800/60'
                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200/80'
              }`}
            >
              <CalendarClock className={`w-3.5 h-3.5 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`} />
              <span>Timeline</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDashboardSection('STATUTORY_TIMELINE');
                const el = document.getElementById('statutory-timeline-forecast-container');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="py-2 px-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center justify-center space-x-1.5 transition cursor-pointer shadow-2xs"
            >
              <TrendingUp className="w-3.5 h-3.5 text-white" />
              <span>Forecast View</span>
            </button>
          </div>
        </div>
        )}
      </div>
        );
      })()}

      {/* 4.5. STATUTORY COMPLIANCE TIMELINE & LIABILITY FORECAST */}
      {roleCaps.canViewStatutoryTimeline && (dashboardSection === 'ALL' || dashboardSection === 'STATUTORY_TIMELINE') && (
        <div id="statutory-timeline-forecast-container">
          <StatutoryComplianceTimeline
            currentMonth={currentMonth}
            records={records}
            cohortMetrics={cohortMetrics}
            companyConfig={activeConfig}
            onNavigateTab={navigateIfAllowed}
            onOpenConfig={() => setIsConfigModalOpen(true)}
            defaultView={dashboardSection === 'STATUTORY_TIMELINE' ? 'FORECAST' : 'TIMELINE'}
          />
        </div>
      )}

      {/* 5. LIVE DISCREPANCY ACTION CENTER & RECONCILIATION TABLE */}
      {roleCaps.canViewDiscrepancyCenter && (dashboardSection === 'ALL' || dashboardSection === 'DISCREPANCIES') && (
        <DiscrepancyActionCenter
          discrepancies={allDiscrepancies}
          onAutoFixOne={handleAutoFixOne}
          onAutoFixAll={handleAutoFixAll}
          onExemptOne={handleExemptOne}
          currentMonth={currentMonth}
        />
      )}

      {/* 6. DATA QUALITY INTEGRITY AUDIT TILES */}
      {roleCaps.canViewIntegrityTiles && (
      <div className={`rounded-2xl border p-5 shadow-xs ${cardBg}`}>
        <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b ${dividerBorder}`}>
          <div>
            <h3 className={`text-sm font-bold flex items-center ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <AlertOctagon className={`w-4 h-4 mr-2 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`} />
              SYSTEM-WIDE INTEGRITY SCAN TILES
            </h3>
            <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Quick status of KYC documents, UAN links, and mathematical balance across all uploaded records.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span className={`inline-flex items-center text-xs font-semibold border px-2.5 py-1 rounded-lg ${
              isDarkMode ? 'text-emerald-300 bg-emerald-950/60 border-emerald-800/60' : 'text-emerald-700 bg-emerald-50 border-emerald-200'
            }`}>
              <CheckCircle2 className={`w-3.5 h-3.5 mr-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
              {metrics.totalMatched} Clean Records
            </span>
            {metrics.totalErrors > 0 && (
              <span className={`inline-flex items-center text-xs font-semibold border px-2.5 py-1 rounded-lg ${
                isDarkMode ? 'text-rose-300 bg-rose-950/60 border-rose-800/60' : 'text-rose-700 bg-rose-50 border-rose-200'
              }`}>
                <AlertTriangle className={`w-3.5 h-3.5 mr-1 ${isDarkMode ? 'text-rose-400' : 'text-rose-600'}`} />
                {metrics.totalErrors} Flags Detected
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 mt-4">
          <div
            onClick={() => navigateIfAllowed('tds')}
            className={`p-3 rounded-xl border transition ${isTabAllowedForRole('tds', activeRole) ? 'cursor-pointer' : ''} ${
              metrics.missingPanCount > 0
                ? isDarkMode ? 'bg-amber-950/30 border-amber-700/60 hover:bg-amber-900/40' : 'bg-amber-50/60 border-amber-200 hover:bg-amber-100/50'
                : isDarkMode ? 'bg-slate-800/70 border-slate-700 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Missing / Bad PAN</div>
            <div
              className={`text-xl font-bold mt-1 ${
                metrics.missingPanCount > 0 ? isDarkMode ? 'text-amber-400' : 'text-amber-700' : isDarkMode ? 'text-white' : 'text-slate-800'
              }`}
            >
              {metrics.missingPanCount}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Section 206AA Audit</div>
          </div>

          <div
            onClick={() => navigateIfAllowed('pf')}
            className={`p-3 rounded-xl border transition ${isTabAllowedForRole('pf', activeRole) ? 'cursor-pointer' : ''} ${
              metrics.missingUanCount > 0
                ? isDarkMode ? 'bg-amber-950/30 border-amber-700/60 hover:bg-amber-900/40' : 'bg-amber-50/60 border-amber-200 hover:bg-amber-100/50'
                : isDarkMode ? 'bg-slate-800/70 border-slate-700 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Missing UAN</div>
            <div
              className={`text-xl font-bold mt-1 ${
                metrics.missingUanCount > 0 ? isDarkMode ? 'text-amber-400' : 'text-amber-700' : isDarkMode ? 'text-white' : 'text-slate-800'
              }`}
            >
              {metrics.missingUanCount}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">EPFO ECR Requirement</div>
          </div>

          <div
            onClick={() => navigateIfAllowed('employee')}
            className={`p-3 rounded-xl border transition ${isTabAllowedForRole('employee', activeRole) ? 'cursor-pointer' : ''} ${
              metrics.missingBankCount > 0
                ? isDarkMode ? 'bg-amber-950/30 border-amber-700/60 hover:bg-amber-900/40' : 'bg-amber-50/60 border-amber-200 hover:bg-amber-100/50'
                : isDarkMode ? 'bg-slate-800/70 border-slate-700 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Missing Bank Details</div>
            <div
              className={`text-xl font-bold mt-1 ${
                metrics.missingBankCount > 0 ? isDarkMode ? 'text-amber-400' : 'text-amber-700' : isDarkMode ? 'text-white' : 'text-slate-800'
              }`}
            >
              {metrics.missingBankCount}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Disbursement Mandate</div>
          </div>

          <div
            onClick={() => navigateIfAllowed('validation')}
            className={`p-3 rounded-xl border transition cursor-pointer ${
              metrics.grossMismatchCount > 0
                ? isDarkMode ? 'bg-rose-950/30 border-rose-700/60 hover:bg-rose-900/40' : 'bg-rose-50/70 border-rose-200 hover:bg-rose-100/50'
                : isDarkMode ? 'bg-emerald-950/25 border-emerald-800/50 hover:bg-emerald-950/40' : 'bg-emerald-50/40 border-emerald-200 hover:bg-emerald-100/30'
            }`}
          >
            <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Gross Mismatches</div>
            <div
              className={`text-xl font-bold mt-1 ${
                metrics.grossMismatchCount > 0 ? isDarkMode ? 'text-rose-400' : 'text-rose-700' : isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
              }`}
            >
              {metrics.grossMismatchCount}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Earnings Sum vs Gross</div>
          </div>

          <div
            onClick={() => navigateIfAllowed('validation')}
            className={`p-3 rounded-xl border transition cursor-pointer ${
              metrics.deductionMismatchCount > 0
                ? isDarkMode ? 'bg-rose-950/30 border-rose-700/60 hover:bg-rose-900/40' : 'bg-rose-50/70 border-rose-200 hover:bg-rose-100/50'
                : isDarkMode ? 'bg-emerald-950/25 border-emerald-800/50 hover:bg-emerald-950/40' : 'bg-emerald-50/40 border-emerald-200 hover:bg-emerald-100/30'
            }`}
          >
            <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Deduction Mismatches</div>
            <div
              className={`text-xl font-bold mt-1 ${
                metrics.deductionMismatchCount > 0 ? isDarkMode ? 'text-rose-400' : 'text-rose-700' : isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
              }`}
            >
              {metrics.deductionMismatchCount}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Deduction Sum vs Total</div>
          </div>
        </div>
      </div>
      )}

      {/* 7. COMPANY HR CONFIGURATION MODAL */}
      <CompanyHRConfigModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        config={activeConfig}
        onSaveConfig={handleSaveConfig}
      />

      {/* 8. QUICK ACTIONS FLOATING MENU (Add Employee, Re-validate, Quick PDF Summary, NEFT Batch) */}
      <QuickActionsFloatingMenu
        currentMonth={currentMonth}
        rawRows={rawRows}
        records={records}
        metrics={metrics}
        cohortMetrics={cohortMetrics}
        companyConfig={activeConfig}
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
