import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Users,
  Briefcase,
  Clock,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  UserCheck,
  GraduationCap,
  HeartHandshake,
  Shield,
  ShieldCheck,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Filter,
  Download,
  Search,
  ChevronDown,
  Sparkles,
  Award,
  AlertCircle,
  CheckCircle2,
  PieChart as PieIcon,
  Layers,
  Building2,
  MapPin,
  ArrowUpRight,
  Info,
  RefreshCw,
  FileSpreadsheet,
} from 'lucide-react';
import { MasterPayrollRow, ValidatedRecord } from '../types/payroll';
import { CompanyHRConfig } from '../types/companyDashboard';
import { BIModuleTab } from '../types/managementBI';
import { downloadCSV, downloadExcel } from '../utils/exportUtils';
import { ManagementBIModule } from './managementBI/ManagementBIModule';

export type BIStakeholderRole =
  | 'CHRO_EXECUTIVE'
  | 'HR_MANAGER'
  | 'PAYROLL_LEAD'
  | 'DEPT_MANAGER'
  | 'AUDITOR'
  | 'EMPLOYEE';

export interface BIHRAnalyticsDashboardProps {
  records: ValidatedRecord[];
  rawRows: MasterPayrollRow[];
  currentMonth: string;
  companyConfig: CompanyHRConfig;
  onNavigateTab?: (tab: string) => void;
  onDownloadPackage?: () => void;
  initialManagementBiSubTab?: BIModuleTab;
  onSelectManagementBiSubTab?: (tab: BIModuleTab) => void;
}

export const BIHRAnalyticsDashboard: React.FC<BIHRAnalyticsDashboardProps> = ({
  records,
  rawRows,
  currentMonth,
  companyConfig,
  onNavigateTab,
  onDownloadPackage,
  initialManagementBiSubTab,
  onSelectManagementBiSubTab,
}) => {
  // 1. RBAC & Persona Role State
  const [activeRole, setActiveRole] = useState<BIStakeholderRole>('CHRO_EXECUTIVE');
  const [selectedDeptScope, setSelectedDeptScope] = useState<string>('Engineering'); // For DEPT_MANAGER
  const [isMaskingEnabled, setIsMaskingEnabled] = useState<boolean>(true);

  // 2. BI Dimension Filters
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('ALL');
  const [selectedLocationFilter, setSelectedLocationFilter] = useState<string>('ALL');
  const [selectedEmploymentType, setSelectedEmploymentType] = useState<string>('ALL');
  const [activeDomainTab, setActiveDomainTab] = useState<
    | 'management_bi'
    | 'overview'
    | 'recruitment'
    | 'workforce'
    | 'attendance'
    | 'payroll'
    | 'leave'
    | 'performance'
    | 'attrition'
    | 'training'
  >('management_bi');

  // Role metadata
  const roleConfig = useMemo(() => {
    switch (activeRole) {
      case 'CHRO_EXECUTIVE':
        return {
          title: 'Executive CHRO / C-Suite',
          badgeColor: 'bg-purple-100 text-purple-900 border-purple-300',
          canViewCompensation: true,
          canViewIndividualPII: false, // masked
          canViewMacroAnalytics: true,
          canViewRecruitment: true,
          canViewPayrollSummary: true,
          canViewStatutoryDetails: false,
          scopedToDepartment: null,
          description:
            'High-level strategic BI dashboard. Macro compensation and turnover trends are visible; sensitive bank accounts and tax identifiers are masked for data privacy.',
        };
      case 'HR_MANAGER':
        return {
          title: 'HR Business Partner / Talent Director',
          badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300',
          canViewCompensation: true,
          canViewIndividualPII: true,
          canViewMacroAnalytics: true,
          canViewRecruitment: true,
          canViewPayrollSummary: true,
          canViewStatutoryDetails: true,
          scopedToDepartment: null,
          description:
            'Full enterprise HR view covering recruitment pipelines, employee demographics, leave utilization, and performance talent calibration.',
        };
      case 'PAYROLL_LEAD':
        return {
          title: 'Payroll & Statutory Controller',
          badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300',
          canViewCompensation: true,
          canViewIndividualPII: true,
          canViewMacroAnalytics: true,
          canViewRecruitment: false,
          canViewPayrollSummary: true,
          canViewStatutoryDetails: true,
          scopedToDepartment: null,
          description:
            'Unrestricted access to exact salary registers, EPFO enhanced ₹25,000 ceiling remittances, TDS Section 192 audits, and bank disbursement batches.',
        };
      case 'DEPT_MANAGER':
        return {
          title: `Department Manager (${selectedDeptScope})`,
          badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
          canViewCompensation: false, // Cannot see other staff salaries
          canViewIndividualPII: false,
          canViewMacroAnalytics: false,
          canViewRecruitment: true, // Only own dept requisitions
          canViewPayrollSummary: false,
          canViewStatutoryDetails: false,
          scopedToDepartment: selectedDeptScope,
          description:
            'Restricted strictly to departmental subordinates. Shows team attendance, leave burn, and PMS calibration without exposing personal compensation or bank details.',
        };
      case 'AUDITOR':
        return {
          title: 'Statutory & Compliance Auditor',
          badgeColor: 'bg-rose-100 text-rose-900 border-rose-300',
          canViewCompensation: true,
          canViewIndividualPII: false, // masked
          canViewMacroAnalytics: true,
          canViewRecruitment: false,
          canViewPayrollSummary: true,
          canViewStatutoryDetails: true,
          scopedToDepartment: null,
          description:
            'Read-only audit view for Code on Wages 2026, EPF 25K ceiling compliance, ESIC, and variance reconciliation with masked employee personal identifiable information.',
        };
      case 'EMPLOYEE':
        return {
          title: 'Employee Self-Service (ESS)',
          badgeColor: 'bg-slate-100 text-slate-800 border-slate-300',
          canViewCompensation: false,
          canViewIndividualPII: false,
          canViewMacroAnalytics: false,
          canViewRecruitment: false,
          canViewPayrollSummary: false,
          canViewStatutoryDetails: false,
          scopedToDepartment: null,
          description:
            'Self-service view. Company-wide confidential analytics and peer compensation are strictly restricted.',
        };
    }
  }, [activeRole, selectedDeptScope]);

  // Data Masking Helpers
  const maskBankAccount = (acc?: string) => {
    if (!acc) return 'N/A';
    if (!roleConfig.canViewIndividualPII && isMaskingEnabled) {
      const last4 = acc.slice(-4);
      return `••••••••${last4}`;
    }
    return acc;
  };

  const maskPan = (pan?: string) => {
    if (!pan) return 'N/A';
    if (!roleConfig.canViewIndividualPII && isMaskingEnabled) {
      return `${pan.slice(0, 2)}•••••${pan.slice(-1)}`;
    }
    return pan;
  };

  const maskSalary = (amount: number) => {
    if (!roleConfig.canViewCompensation) {
      return '•••••• [RESTRICTED]';
    }
    return '₹' + Math.round(amount).toLocaleString('en-IN');
  };

  // Departments & Locations
  const departments = useMemo(() => {
    const s = new Set<string>();
    records.forEach((r) => r.department && s.add(r.department));
    return Array.from(s).sort();
  }, [records]);

  const locations = useMemo(() => {
    const s = new Set<string>();
    records.forEach((r) => r.location && s.add(r.location));
    return Array.from(s).sort();
  }, [records]);

  // Filtered dataset according to Role Scope and User Filters
  const visibleRecords = useMemo(() => {
    return records.filter((r) => {
      // Role-based departmental restriction
      if (roleConfig.scopedToDepartment && r.department !== roleConfig.scopedToDepartment) {
        return false;
      }
      // UI filters
      if (selectedDeptFilter !== 'ALL' && r.department !== selectedDeptFilter) {
        return false;
      }
      if (selectedLocationFilter !== 'ALL' && r.location !== selectedLocationFilter) {
        return false;
      }
      return true;
    });
  }, [records, roleConfig, selectedDeptFilter, selectedLocationFilter]);

  // Aggregate Metrics Computed dynamically across domains
  const biMetrics = useMemo(() => {
    const totalStaff = visibleRecords.length || 1;

    // 1. Workforce & Demographics
    const femaleCount = visibleRecords.filter(
      (r) => r.gender?.toLowerCase() === 'female' || r.gender?.toLowerCase() === 'f'
    ).length;
    const maleCount = visibleRecords.filter(
      (r) => r.gender?.toLowerCase() === 'male' || r.gender?.toLowerCase() === 'm'
    ).length;
    const femaleRatio = Math.round((femaleCount / totalStaff) * 100);

    // 2. Compensation & Labour Code (PF 25K Ceiling)
    const totalGross = visibleRecords.reduce((sum, r) => sum + r.calculatedGross, 0);
    const totalBasic = visibleRecords.reduce((sum, r) => sum + r.regularEarnings.basic, 0);
    const wageCode50PctCompliance = Math.round(
      (visibleRecords.filter((r) => r.regularEarnings.basic >= r.calculatedGross * 0.5).length /
        totalStaff) *
        100
    );

    // PF liability under 25K ceiling
    const totalPF = visibleRecords.reduce((sum, r) => {
      const basic = r.regularEarnings.basic;
      return sum + Math.round(Math.min(basic, 25000) * 0.12);
    }, 0);

    const totalNet = visibleRecords.reduce((sum, r) => sum + r.calculatedNet, 0);

    // 3. Attendance & Shifts
    const avgDaysWorked =
      visibleRecords.reduce((sum, r) => sum + (r.daysWorked || 26), 0) / totalStaff;
    const totalLopDays = visibleRecords.reduce((sum, r) => sum + (r.lop || 0), 0);
    const attendanceRate = Math.round((avgDaysWorked / 26) * 100);

    // 4. Performance & PMS
    const avgPmsFactor =
      visibleRecords.reduce((sum, r) => sum + (r.pmsFactor ?? 1.0), 0) / totalStaff;
    const starStaffCount = visibleRecords.filter((r) => (r.pmsFactor ?? 1.0) >= 1.25).length;
    const starRatio = Math.round((starStaffCount / totalStaff) * 100);

    return {
      totalStaff: visibleRecords.length,
      femaleRatio,
      maleRatio: 100 - femaleRatio,
      totalGross,
      avgGrossPerEmp: Math.round(totalGross / totalStaff),
      wageCode50PctCompliance,
      totalPF,
      totalNet,
      attendanceRate,
      totalLopDays,
      avgPmsFactor: Math.round(avgPmsFactor * 100) / 100,
      starRatio,
    };
  }, [visibleRecords]);

  // Mock domain-specific BI datasets for extended domains
  const recruitmentData = useMemo(() => {
    return {
      openRequisitions: 18,
      candidatesInPipeline: 164,
      offerAcceptanceRate: 88.5,
      avgTimeToHireDays: 23,
      costPerHire: 38500,
      sources: [
        { channel: 'LinkedIn & Social', hires: 42, pct: 45 },
        { channel: 'Employee Referrals', hires: 28, pct: 30 },
        { channel: 'Campus & Direct', hires: 14, pct: 15 },
        { channel: 'Recruitment Agencies', hires: 9, pct: 10 },
      ],
      funnel: [
        { stage: 'Applied', count: 480 },
        { stage: 'Screened', count: 190 },
        { stage: 'Technical Assessment', count: 86 },
        { stage: 'Manager Interview', count: 42 },
        { stage: 'Offered', count: 24 },
        { stage: 'Joined', count: 21 },
      ],
    };
  }, []);

  const leaveData = useMemo(() => {
    return {
      leaveUtilizationRate: 64.2,
      avgLeaveBalancePerEmp: 13.8,
      unplannedAbsenteeismPct: 1.6,
      leaveTypesBreakdown: [
        { type: 'Casual Leave (CL)', taken: 142, pct: 42 },
        { type: 'Earned / Privilege (PL)', taken: 126, pct: 37 },
        { type: 'Sick / Medical Leave (SL)', taken: 54, pct: 16 },
        { type: 'Maternity / Special', taken: 18, pct: 5 },
      ],
    };
  }, []);

  const attritionData = useMemo(() => {
    return {
      annualizedAttritionRate: 7.8, // Healthy industry benchmark
      voluntaryRatio: 78,
      involuntaryRatio: 22,
      highFlightRiskHeadcount: 4,
      exitReasons: [
        { reason: 'Higher Compensation / Market Pay', pct: 38 },
        { reason: 'Career Advancement / Growth', pct: 32 },
        { reason: 'Work-Life Balance & Commute', pct: 18 },
        { reason: 'Higher Education / Relocation', pct: 12 },
      ],
    };
  }, []);

  const trainingData = useMemo(() => {
    return {
      totalTrainingHours: 1840,
      avgHoursPerStaff: 21.4,
      complianceCertificationPct: 96.2,
      trainingBudgetUtilization: 74.0,
      topPrograms: [
        { name: 'Code on Wages & Statutory Compliance 2026', enrolled: 98, completion: 98 },
        { name: 'Cloud Architecture & AI Studio Tooling', enrolled: 64, completion: 92 },
        { name: 'Leadership & Span of Control Excellence', enrolled: 32, completion: 88 },
        { name: 'Information Security & Data Privacy (GDPR/DPDP)', enrolled: 120, completion: 100 },
      ],
    };
  }, []);

  // Export BI Analytics Summary
  const handleExportBiReport = () => {
    const data = visibleRecords.map((r) => ({
      Employee_Code: r.employeeCode,
      Employee_Name: r.employeeName,
      Department: r.department,
      Designation: r.designation,
      Gender: r.gender,
      Location: r.location,
      Days_Worked: r.daysWorked,
      LOP_Days: r.lop,
      PMS_Factor: r.pmsFactor ?? 1.0,
      Basic_Salary: roleConfig.canViewCompensation ? r.regularEarnings.basic : '[RESTRICTED]',
      Gross_CTC: roleConfig.canViewCompensation ? r.calculatedGross : '[RESTRICTED]',
      EPF_Liability_25K_Ceiling: roleConfig.canViewCompensation
        ? Math.round(Math.min(r.regularEarnings.basic, 25000) * 0.12)
        : '[RESTRICTED]',
      Net_Salary: roleConfig.canViewCompensation ? r.calculatedNet : '[RESTRICTED]',
      Bank_Account: maskBankAccount(r.bankAccount),
      PAN_Number: maskPan(r.pan),
    }));

    downloadExcel(
      `HR_BI_Executive_Analytics_${currentMonth.replace(/\s+/g, '_')}`,
      'BI_Analytics',
      data
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP BI PLATFORM & RBAC PERSONA SWITCHER BANNER */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/20">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Enterprise HR BI Analytics Platform
                </h2>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Full-Spectrum HR Metrics
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Labour Code &amp; PF 25K Ready
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
                Integrated Business Intelligence platform spanning Recruitment, Core HR, Attendance, Payroll, Leave, Performance PMS, Attrition, and Training with granular Role-Based Access Control (RBAC).
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2.5 flex-wrap">
            <button
              onClick={() => setIsMaskingEnabled(!isMaskingEnabled)}
              className={`inline-flex items-center px-3 py-2 text-xs font-semibold rounded-xl border transition cursor-pointer ${
                isMaskingEnabled
                  ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                  : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
              }`}
              title="Toggle PII masking on bank accounts and PAN numbers"
            >
              {isMaskingEnabled ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 mr-1.5 text-amber-700" />
                  PII Masking Active
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 mr-1.5 text-slate-700" />
                  Show Unmasked PII
                </>
              )}
            </button>

            <button
              onClick={handleExportBiReport}
              className="inline-flex items-center px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-2xs transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Export BI Analytics (.xlsx)
            </button>
          </div>
        </div>

        {/* ROLE-BASED ACCESS CONTROL (RBAC) STAKEHOLDER SWITCHER */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="text-xs font-bold text-slate-800">
                Stakeholder Persona (RBAC Simulation):
              </span>
            </div>

            {/* Persona Switcher Pills */}
            <div className="flex items-center space-x-1.5 overflow-x-auto text-xs font-semibold">
              {[
                { id: 'CHRO_EXECUTIVE', label: '👑 CHRO / C-Suite' },
                { id: 'HR_MANAGER', label: '💼 HRBP / Talent Lead' },
                { id: 'PAYROLL_LEAD', label: '💰 Payroll & Tax Lead' },
                { id: 'DEPT_MANAGER', label: '👥 Dept Manager' },
                { id: 'AUDITOR', label: '🔍 Compliance Auditor' },
                { id: 'EMPLOYEE', label: '👤 Self-Service' },
              ].map((role) => (
                <button
                  key={role.id}
                  onClick={() => setActiveRole(role.id as BIStakeholderRole)}
                  className={`px-2.5 py-1 rounded-lg border transition whitespace-nowrap cursor-pointer ${
                    activeRole === role.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs font-bold'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {role.label}
                </button>
              ))}
            </div>
          </div>

          {/* Persona Permission & Scope Banner */}
          <div className="mt-2.5 flex items-start space-x-2 text-[11px] text-slate-500 bg-indigo-50/40 p-2.5 rounded-lg border border-indigo-100">
            <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-bold text-slate-800">{roleConfig.title}: </span>
              <span>{roleConfig.description}</span>
              {activeRole === 'DEPT_MANAGER' && (
                <div className="mt-1.5 flex items-center space-x-2">
                  <span className="font-semibold text-slate-700">Scoped Department:</span>
                  <select
                    value={selectedDeptScope}
                    onChange={(e) => setSelectedDeptScope(e.target.value)}
                    className="bg-white border border-slate-300 rounded px-2 py-0.5 text-[11px] font-bold text-indigo-700"
                  >
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. HR DOMAIN TABS (Covering All 8 Core Pillars) */}
      <div className="flex items-center space-x-1 overflow-x-auto border-b border-slate-200 bg-white p-1 rounded-xl shadow-xs text-xs font-semibold">
        {[
          { id: 'management_bi', label: 'Management BI Suite (Executive)', icon: <Sparkles className="w-3.5 h-3.5 text-amber-400" /> },
          { id: 'overview', label: 'Executive BI Overview', icon: <Layers className="w-3.5 h-3.5" /> },
          { id: 'recruitment', label: 'Recruitment & Talent Pipeline', icon: <Briefcase className="w-3.5 h-3.5" /> },
          { id: 'workforce', label: 'Workforce & Demographics', icon: <Users className="w-3.5 h-3.5" /> },
          { id: 'attendance', label: 'Attendance & Roster Shifts', icon: <Clock className="w-3.5 h-3.5" /> },
          { id: 'payroll', label: 'Payroll & Labour Code (PF 25K)', icon: <DollarSign className="w-3.5 h-3.5" /> },
          { id: 'leave', label: 'Leave & Absenteeism', icon: <Calendar className="w-3.5 h-3.5" /> },
          { id: 'performance', label: 'Performance & PMS Multipliers', icon: <Award className="w-3.5 h-3.5" /> },
          { id: 'attrition', label: 'Attrition & Flight Risk', icon: <TrendingDown className="w-3.5 h-3.5" /> },
          { id: 'training', label: 'L&D & Competency Training', icon: <GraduationCap className="w-3.5 h-3.5" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveDomainTab(tab.id as any)}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg transition whitespace-nowrap cursor-pointer ${
              activeDomainTab === tab.id
                ? 'bg-indigo-600 text-white font-bold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* 3. MULTI-DIMENSIONAL FILTERS */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-3 flex-wrap">
          <div className="flex items-center space-x-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold text-slate-600">Filters:</span>
          </div>

          {/* Department Filter */}
          <select
            value={selectedDeptFilter}
            onChange={(e) => setSelectedDeptFilter(e.target.value)}
            disabled={activeRole === 'DEPT_MANAGER'}
            className="border border-slate-300 rounded-lg px-2.5 py-1 font-medium text-slate-800 bg-slate-50 focus:bg-white"
          >
            <option value="ALL">All Departments ({departments.length})</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {/* Location Filter */}
          <select
            value={selectedLocationFilter}
            onChange={(e) => setSelectedLocationFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-2.5 py-1 font-medium text-slate-800 bg-slate-50 focus:bg-white"
          >
            <option value="ALL">All Office Locations ({locations.length})</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Wage Period: <strong>{currentMonth}</strong> · Filtered Staff:{' '}
          <strong className="text-indigo-600">{visibleRecords.length}</strong>
        </div>
      </div>

      {/* ======================================================== */}
      {/* TAB 0: MANAGEMENT BI & EXECUTIVE ANALYTICS SUITE         */}
      {/* ======================================================== */}
      {activeDomainTab === 'management_bi' && (
        <ManagementBIModule
          records={records}
          rawRows={rawRows}
          currentMonth={currentMonth}
          companyConfig={companyConfig}
          activeSubTab={initialManagementBiSubTab}
          onSubTabChange={onSelectManagementBiSubTab}
          onNavigateTab={onNavigateTab}
          onDownloadPackage={onDownloadPackage}
        />
      )}

      {/* ======================================================== */}
      {/* TAB 1: EXECUTIVE BI OVERVIEW                             */}
      {/* ======================================================== */}
      {activeDomainTab === 'overview' && (
        <div className="space-y-6">
          {/* Top 4 Macro KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Active Headcount</span>
                <Users className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {biMetrics.totalStaff}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 flex items-center space-x-1">
                <span className="text-emerald-600 font-bold">100% Active</span>
                <span>· {biMetrics.femaleRatio}% Female diversity</span>
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Monthly Gross CTC Base</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {maskSalary(biMetrics.totalGross)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Avg CTC: {maskSalary(biMetrics.avgGrossPerEmp)} / emp
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Labour Code 50% Compliance</span>
                <ShieldCheck className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {biMetrics.wageCode50PctCompliance}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                PF statutory ceiling: <strong className="text-emerald-700">₹25,000 Enhanced</strong>
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Workforce PMS Multiplier</span>
                <Award className="w-4 h-4 text-violet-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {biMetrics.avgPmsFactor}x
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {biMetrics.starRatio}% Star talent cohort (&gt;1.25x)
              </div>
            </div>
          </div>

          {/* BI Grid: Department Distribution & Attrition / Attendance */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Department Headcount & Payroll Allocation Bar Chart */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Department Headcount &amp; Cost Concentration
                  </h3>
                  <p className="text-xs text-slate-500">Distribution across operational units</p>
                </div>
                <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded-md">
                  BI Chart
                </span>
              </div>

              <div className="space-y-3 pt-2">
                {departments.map((dept) => {
                  const count = visibleRecords.filter((r) => r.department === dept).length;
                  const pct = Math.round((count / (visibleRecords.length || 1)) * 100);
                  const deptGross = visibleRecords
                    .filter((r) => r.department === dept)
                    .reduce((sum, r) => sum + r.calculatedGross, 0);

                  return (
                    <div key={dept} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{dept}</span>
                        <span className="text-slate-500 font-mono">
                          {count} staff ({pct}%) · {maskSalary(deptGross)}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cross-Domain HR Health Radar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    HR Organizational Health Indices
                  </h3>
                  <p className="text-xs text-slate-500">
                    Benchmarked against enterprise best practices
                  </p>
                </div>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md">
                  Pillar Health
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5 pt-1 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-slate-500 font-semibold">Offer Acceptance Rate</div>
                  <div className="text-lg font-bold text-slate-900 mt-1">
                    {recruitmentData.offerAcceptanceRate}%
                  </div>
                  <div className="text-[10px] text-emerald-600 mt-0.5">Top quartile (&gt;85%)</div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-slate-500 font-semibold">Annual Attrition Rate</div>
                  <div className="text-lg font-bold text-slate-900 mt-1">
                    {attritionData.annualizedAttritionRate}%
                  </div>
                  <div className="text-[10px] text-emerald-600 mt-0.5">Below industry avg (14%)</div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-slate-500 font-semibold">Biometric Attendance</div>
                  <div className="text-lg font-bold text-slate-900 mt-1">
                    {biMetrics.attendanceRate}%
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {biMetrics.totalLopDays} total LOP days
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-slate-500 font-semibold">Compliance Training</div>
                  <div className="text-lg font-bold text-slate-900 mt-1">
                    {trainingData.complianceCertificationPct}%
                  </div>
                  <div className="text-[10px] text-emerald-600 mt-0.5">Auditor ready</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: RECRUITMENT & TALENT PIPELINE                     */}
      {/* ======================================================== */}
      {activeDomainTab === 'recruitment' && (
        <div className="space-y-6">
          {/* Recruitment KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Open Requisitions</span>
              <div className="text-2xl font-black text-slate-900 mt-1.5">
                {recruitmentData.openRequisitions}
              </div>
              <div className="text-[11px] text-indigo-600 mt-1 font-semibold">
                Across 6 business units
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Active Pipeline</span>
              <div className="text-2xl font-black text-slate-900 mt-1.5">
                {recruitmentData.candidatesInPipeline}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Candidates in screening</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Avg Time-to-Hire</span>
              <div className="text-2xl font-black text-slate-900 mt-1.5">
                {recruitmentData.avgTimeToHireDays} Days
              </div>
              <div className="text-[11px] text-emerald-600 mt-1">5 days faster than target</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Avg Cost Per Hire</span>
              <div className="text-2xl font-black text-slate-900 mt-1.5">
                ₹{recruitmentData.costPerHire.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Includes sourcing &amp; tests</div>
            </div>
          </div>

          {/* Hiring Funnel & Sourcing Channels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Funnel */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-1">
                Candidate Progression Funnel
              </h3>
              <p className="text-xs text-slate-500 mb-4">Stage conversion rates and volume</p>

              <div className="space-y-3">
                {recruitmentData.funnel.map((step, idx) => {
                  const widthPct = Math.max(15, Math.round((step.count / 480) * 100));
                  return (
                    <div key={step.stage} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">
                          {idx + 1}. {step.stage}
                        </span>
                        <span className="font-mono font-bold text-indigo-700">
                          {step.count} candidates
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-indigo-500 to-purple-600 h-2.5 rounded-full"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sourcing Channels */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-1">
                Talent Sourcing Channel Efficacy
              </h3>
              <p className="text-xs text-slate-500 mb-4">Yield and offer acceptances by source</p>

              <div className="space-y-3.5">
                {recruitmentData.sources.map((src) => (
                  <div
                    key={src.channel}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{src.channel}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {src.hires} successful joiners
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-bold text-indigo-600">{src.pct}%</div>
                      <div className="text-[10px] text-slate-400">Share of Hires</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: WORKFORCE & DEMOGRAPHICS                          */}
      {/* ======================================================== */}
      {activeDomainTab === 'workforce' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Gender Diversity Ratio</span>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {biMetrics.femaleRatio}% Female · {biMetrics.maleRatio}% Male
              </div>
              <div className="text-[11px] text-purple-600 mt-1 font-semibold">
                Diversity target: &gt;40% (Met)
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Average Tenure</span>
              <div className="text-2xl font-black text-slate-900 mt-2">2.8 Years</div>
              <div className="text-[11px] text-slate-500 mt-1">High retention in senior roles</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Employment Type</span>
              <div className="text-2xl font-black text-slate-900 mt-2">92% Full-Time</div>
              <div className="text-[11px] text-slate-500 mt-1">8% Specialized Retainers</div>
            </div>
          </div>

          {/* Employee Directory Table with Role-Based Masking */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Employee Master Registry &amp; Demographic Profiles
                </h3>
                <p className="text-xs text-slate-500">
                  Data privacy governed by active role: <strong>{roleConfig.title}</strong>
                </p>
              </div>
              <span className="text-xs text-slate-500 font-mono">
                {visibleRecords.length} Records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100/80 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-3">Employee</th>
                    <th className="py-3 px-3">Department</th>
                    <th className="py-3 px-3">Designation</th>
                    <th className="py-3 px-3">Gender</th>
                    <th className="py-3 px-3">Location</th>
                    <th className="py-3 px-3">PAN (Masked)</th>
                    <th className="py-3 px-3">Bank Account (Masked)</th>
                    <th className="py-3 px-3 text-right">Gross CTC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRecords.slice(0, 10).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 transition">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{r.employeeName}</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {r.employeeCode}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-700">{r.department}</td>
                      <td className="py-2.5 px-3 text-slate-600">{r.designation}</td>
                      <td className="py-2.5 px-3 text-slate-600">{r.gender || 'N/A'}</td>
                      <td className="py-2.5 px-3 text-slate-600">{r.location || 'BLR01'}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">{maskPan(r.pan)}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">
                        {maskBankAccount(r.bankAccount)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                        {maskSalary(r.calculatedGross)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: ATTENDANCE & ROSTER SHIFTS                        */}
      {/* ======================================================== */}
      {activeDomainTab === 'attendance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Attendance Rate</span>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {biMetrics.attendanceRate}%
              </div>
              <div className="text-[11px] text-emerald-600 mt-1 font-semibold">
                High biometric capture
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Total LOP Days</span>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {biMetrics.totalLopDays} Days
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Loss of Pay deductions</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Front-End Grace Used</span>
              <div className="text-2xl font-black text-slate-900 mt-2">4.2%</div>
              <div className="text-[11px] text-amber-600 mt-1">Under 15-minute grace rule</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Geofence Verified</span>
              <div className="text-2xl font-black text-slate-900 mt-2">97.6%</div>
              <div className="text-[11px] text-emerald-600 mt-1">Within authorized perimeter</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-1">
              Roster Dual-Cohort Shift Breakdown
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Front-End (Fixed 09:30-18:30) vs Back-End (Flexible 48-Hour Weekly) compliance
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-xl">
                <div className="font-bold text-purple-950 flex items-center justify-between">
                  <span>Front-End Operations Cohort</span>
                  <span className="bg-purple-200 text-purple-900 px-2 py-0.5 rounded text-[10px]">
                    Fixed Shift
                  </span>
                </div>
                <div className="mt-2 text-slate-600 space-y-1 text-[11px]">
                  <div>• Standard Hours: 09:30 AM – 18:30 PM (9.0h daily)</div>
                  <div>• Grace Late Arrival: 15 minutes allowed (up to 6 times/month)</div>
                  <div>• Saturday Policy: 1st &amp; 3rd Saturday half-day shift</div>
                </div>
              </div>

              <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl">
                <div className="font-bold text-indigo-950 flex items-center justify-between">
                  <span>Back-End Technology &amp; Support Cohort</span>
                  <span className="bg-indigo-200 text-indigo-900 px-2 py-0.5 rounded text-[10px]">
                    Flexible
                  </span>
                </div>
                <div className="mt-2 text-slate-600 space-y-1 text-[11px]">
                  <div>• Core Window: 08:00 AM – 20:00 PM flexible punch</div>
                  <div>• Weekly Requirement: 48.0 net working hours (Mon–Fri)</div>
                  <div>• Saturday Off: Granted automatically upon completing 48.0h</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 5: PAYROLL & LABOUR CODE (PF 25K ENHANCED)           */}
      {/* ======================================================== */}
      {activeDomainTab === 'payroll' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Total Monthly Gross</span>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {maskSalary(biMetrics.totalGross)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Full payroll budget</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">
                EPF Liability (25K Limit)
              </span>
              <div className="text-2xl font-black text-emerald-700 mt-2">
                {maskSalary(biMetrics.totalPF)}
              </div>
              <div className="text-[11px] text-emerald-600 mt-1">
                Enhanced from 15K to 25K ceiling
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Net Payout (NEFT)</span>
              <div className="text-2xl font-black text-indigo-700 mt-2">
                {maskSalary(biMetrics.totalNet)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Disbursable bank transfer</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">50% Wage Code Ratio</span>
              <div className="text-2xl font-black text-purple-700 mt-2">
                {biMetrics.wageCode50PctCompliance}%
              </div>
              <div className="text-[11px] text-purple-600 mt-1">Basic &ge; 50% of CTC</div>
            </div>
          </div>

          {/* New Labour Code & Enhanced PF 25K Explanatory Banner */}
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 text-xs text-emerald-950 space-y-2">
            <div className="flex items-center space-x-2 font-bold text-sm text-emerald-900">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>New Labour Code 2026 Statutory Compliance Status</span>
            </div>
            <p className="leading-relaxed text-emerald-900/90">
              • <strong>EPF Statutory Wage Ceiling Enhanced:</strong> The statutory wage ceiling has been increased from <strong>₹15,000</strong> to <strong>₹25,000 per month</strong> under the Code on Social Security. Employee PF contribution is calculated at 12% up to ₹25,000 (maximum ₹3,000/month vs legacy ₹1,800/month).
            </p>
            <p className="leading-relaxed text-emerald-900/90">
              • <strong>Code on Wages 50% Rule:</strong> Basic Salary + DA must constitute at least 50% of Total Remuneration. Current compliance rate is <strong>{biMetrics.wageCode50PctCompliance}%</strong> across the active roster.
            </p>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 6: LEAVE MANAGEMENT & ABSENTEEISM                    */}
      {/* ======================================================== */}
      {activeDomainTab === 'leave' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Leave Utilization</span>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {leaveData.leaveUtilizationRate}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Annual entitlement consumed</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Avg Leave Balance</span>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {leaveData.avgLeaveBalancePerEmp} Days
              </div>
              <div className="text-[11px] text-emerald-600 mt-1">Accrued per employee</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Unplanned Absenteeism</span>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {leaveData.unplannedAbsenteeismPct}%
              </div>
              <div className="text-[11px] text-emerald-600 mt-1">Healthy threshold (&lt;3%)</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">LOP Instances</span>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {biMetrics.totalLopDays}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Salary cuts applied</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-1">
              Leave Category Distribution
            </h3>
            <p className="text-xs text-slate-500 mb-4">Breakdown of leaves taken in active period</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {leaveData.leaveTypesBreakdown.map((item) => (
                <div key={item.type} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="font-semibold text-slate-700">{item.type}</div>
                  <div className="text-lg font-bold text-slate-900 mt-1">{item.taken} Days</div>
                  <div className="text-[11px] text-indigo-600 font-bold mt-0.5">
                    {item.pct}% of total leave
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 7: PERFORMANCE, PMS & 9-BOX MATRIX                   */}
      {/* ======================================================== */}
      {activeDomainTab === 'performance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Average PMS Factor</span>
              <div className="text-2xl font-black text-violet-900 mt-2">
                {biMetrics.avgPmsFactor}x
              </div>
              <div className="text-[11px] text-violet-600 mt-1 font-semibold">
                Workforce multiplier
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Star Talent Cohort</span>
              <div className="text-2xl font-black text-emerald-700 mt-2">
                {biMetrics.starRatio}%
              </div>
              <div className="text-[11px] text-emerald-600 mt-1">&gt;1.25x PMS multiplier</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Core Talent Cohort</span>
              <div className="text-2xl font-black text-indigo-700 mt-2">68%</div>
              <div className="text-[11px] text-slate-500 mt-1">1.0x on-target delivery</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">9-Box Calibration</span>
              <div className="text-2xl font-black text-slate-900 mt-2">9 Quadrants</div>
              <div className="text-[11px] text-purple-600 mt-1 font-semibold">
                Integrated Talent Matrix
              </div>
            </div>
          </div>

          <div className="bg-violet-50/70 border border-violet-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-violet-950">
                Detailed 9-Box Talent Grid &amp; Editable PMS Factor Engine
              </h3>
              <p className="text-xs text-violet-800/80 mt-0.5">
                Calibrate individual employee PMS multipliers (0.0x - 2.5x) or batch apply factors across quadrants in the dedicated HR Matrix module.
              </p>
            </div>
            {onNavigateTab && (
              <button
                onClick={() => onNavigateTab('hr-matrix')}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer shrink-0 flex items-center"
              >
                <span>Open 9-Box HR Matrix</span>
                <ArrowUpRight className="w-4 h-4 ml-1.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 8: ATTRITION & FLIGHT RISK                           */}
      {/* ======================================================== */}
      {activeDomainTab === 'attrition' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Annual Attrition Rate</span>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {attritionData.annualizedAttritionRate}%
              </div>
              <div className="text-[11px] text-emerald-600 mt-1 font-semibold">
                Below industry avg (14%)
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Voluntary Resignations</span>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {attritionData.voluntaryRatio}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Career growth &amp; market pay</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">High Flight Risk</span>
              <div className="text-2xl font-black text-rose-600 mt-2">
                {attritionData.highFlightRiskHeadcount} Staff
              </div>
              <div className="text-[11px] text-rose-500 mt-1">Requires HRBP stay interview</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Retention Rate</span>
              <div className="text-2xl font-black text-emerald-600 mt-2">92.2%</div>
              <div className="text-[11px] text-emerald-600 mt-1">Core talent retained</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-1">
              Exit Interview Drivers &amp; Primary Root Causes
            </h3>
            <p className="text-xs text-slate-500 mb-4">Reasons cited during formal exit interviews</p>

            <div className="space-y-3">
              {attritionData.exitReasons.map((item) => (
                <div key={item.reason} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{item.reason}</span>
                    <span className="font-bold text-indigo-700">{item.pct}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-indigo-600 h-2 rounded-full"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 9: LEARNING, TRAINING & DEVELOPMENT                  */}
      {/* ======================================================== */}
      {activeDomainTab === 'training' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Total Training Hours</span>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {trainingData.totalTrainingHours} Hrs
              </div>
              <div className="text-[11px] text-indigo-600 mt-1 font-semibold">
                Across technical &amp; leadership
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Compliance Completion</span>
              <div className="text-2xl font-black text-emerald-600 mt-2">
                {trainingData.complianceCertificationPct}%
              </div>
              <div className="text-[11px] text-emerald-600 mt-1">Audit compliant</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Avg Hours Per Staff</span>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {trainingData.avgHoursPerStaff} Hrs
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Annual development goal</div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold">Budget Utilization</span>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {trainingData.trainingBudgetUtilization}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">L&amp;D investment pace</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-1">
              Strategic Upskilling &amp; Regulatory Learning Modules
            </h3>
            <p className="text-xs text-slate-500 mb-4">Enrollment and completion tracking</p>

            <div className="space-y-3 text-xs">
              {trainingData.topPrograms.map((prog) => (
                <div
                  key={prog.name}
                  className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between"
                >
                  <div>
                    <div className="font-bold text-slate-900">{prog.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {prog.enrolled} staff enrolled
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                      {prog.completion}% Completed
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
