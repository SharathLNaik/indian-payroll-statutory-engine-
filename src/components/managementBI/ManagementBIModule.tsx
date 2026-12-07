import React, { useState, useMemo } from 'react';
import {
  LayoutDashboard,
  Users,
  UserX,
  DollarSign,
  Briefcase,
  Clock,
  Filter,
  RotateCcw,
  FileSpreadsheet,
  Download,
  Building2,
  MapPin,
  ChevronDown,
  ChevronRight,
  Layers,
  Award,
  Sparkles,
  Info,
} from 'lucide-react';
import { ValidatedRecord, MasterPayrollRow } from '../../types/payroll';
import { CompanyHRConfig } from '../../types/companyDashboard';
import {
  BIModuleTab,
  BIFilterState,
  ConfigurableSalaryBand,
  DrillDownState,
} from '../../types/managementBI';
import {
  DEFAULT_SALARY_BANDS,
  filterRecords,
  getPreviousMonth,
  getPriorYearMonth,
  getHistoricalRecordsForMonth,
  calculateExecutiveDashboard,
  calculateHeadcountAnalytics,
  calculateAttritionAnalytics,
  calculatePayrollCostAnalytics,
  calculateSalaryAnalytics,
  calculateAttendanceAnalytics,
  getQuarterForMonth,
  getFYForMonth,
} from '../../utils/managementBIEngine';
import {
  exportManagementBIToExcel,
  exportManagementBIToPDF,
} from '../../utils/managementBIExport';
import { ExecutiveDashboardTab } from './ExecutiveDashboardTab';
import { HeadcountAnalyticsTab } from './HeadcountAnalyticsTab';
import { AttritionAnalyticsTab } from './AttritionAnalyticsTab';
import { PayrollCostAnalyticsTab } from './PayrollCostAnalyticsTab';
import { SalaryAnalyticsTab } from './SalaryAnalyticsTab';
import { AttendanceAnalyticsTab } from './AttendanceAnalyticsTab';
import { DrillDownModal } from './DrillDownModal';
import { FINANCIAL_YEARS } from '../../utils/storage';

interface ManagementBIModuleProps {
  records: ValidatedRecord[];
  rawRows: MasterPayrollRow[];
  currentMonth: string;
  companyConfig: CompanyHRConfig;
  defaultTab?: BIModuleTab;
  activeSubTab?: BIModuleTab;
  onSubTabChange?: (tab: BIModuleTab) => void;
  onNavigateTab?: (tab: string) => void;
  onDownloadPackage?: () => void;
}

export const ManagementBIModule: React.FC<ManagementBIModuleProps> = ({
  records,
  rawRows,
  currentMonth,
  companyConfig,
  defaultTab = 'executive',
  activeSubTab: externalActiveTab,
  onSubTabChange: externalOnSubTabChange,
}) => {
  // 1. Active BI Module Tab (sync with external if provided)
  const [internalActiveTab, setInternalActiveTab] = useState<BIModuleTab>(defaultTab);
  const activeTab = externalActiveTab !== undefined ? externalActiveTab : internalActiveTab;
  const setActiveTab = (tab: BIModuleTab) => {
    setInternalActiveTab(tab);
    if (externalOnSubTabChange) {
      externalOnSubTabChange(tab);
    }
  };

  // 2. Global BI Filters State
  const [filters, setFilters] = useState<BIFilterState>({
    company: 'ALL',
    businessUnit: 'ALL',
    location: 'ALL',
    department: 'ALL',
    designation: 'ALL',
    grade: 'ALL',
    employeeCode: 'ALL',
    month: currentMonth,
    quarter: 'ALL',
    financialYear: getFYForMonth(currentMonth),
    employmentStatus: 'ALL',
  });

  // Filter Bar collapsed/expanded
  const [isFilterBarExpanded, setIsFilterBarExpanded] = useState(true);

  // 3. Configurable Salary Bands
  const [salaryBands, setSalaryBands] = useState<ConfigurableSalaryBand[]>(() => {
    const saved = localStorage.getItem('payroll_bi_salary_bands');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // fallback
      }
    }
    return DEFAULT_SALARY_BANDS;
  });

  const handleUpdateSalaryBands = (bands: ConfigurableSalaryBand[]) => {
    setSalaryBands(bands);
    localStorage.setItem('payroll_bi_salary_bands', JSON.stringify(bands));
  };

  // 4. Drill-Down Modal State
  const [drillDownState, setDrillDownState] = useState<DrillDownState>({
    isOpen: false,
    title: '',
    subtitle: '',
    formula: '',
    records: [],
  });

  const handleOpenDrillDown = (
    title: string,
    subtitle?: string,
    formula?: string,
    filteredRecords?: ValidatedRecord[]
  ) => {
    setDrillDownState({
      isOpen: true,
      title,
      subtitle,
      formula,
      records: filteredRecords || filteredCurrentRecords,
    });
  };

  const handleCloseDrillDown = () => {
    setDrillDownState((prev) => ({ ...prev, isOpen: false }));
  };

  // 5. Unique Filter Options derived dynamically from base records
  const filterOptions = useMemo(() => {
    const companies = Array.from(new Set(records.map((r) => r.company).filter(Boolean))).sort();
    const businessUnits = Array.from(new Set(records.map((r) => r.businessUnit || 'Technology & Product').filter(Boolean))).sort();
    const locations = Array.from(new Set(records.map((r) => r.location).filter(Boolean))).sort();
    const departments = Array.from(new Set(records.map((r) => r.department).filter(Boolean))).sort();
    const designations = Array.from(new Set(records.map((r) => r.designation).filter(Boolean))).sort();
    const grades = Array.from(new Set(records.map((r) => r.grade).filter(Boolean))).sort();
    const employees = records.map((r) => ({ code: r.employeeCode, name: r.employeeName })).sort((a, b) => a.name.localeCompare(b.name));

    const monthsInFY = FINANCIAL_YEARS.find((f) => f.label === filters.financialYear)?.months || [
      'April 2026', 'May 2026', 'June 2026', 'July 2026', 'August 2026', 'September 2026',
    ];

    return {
      companies,
      businessUnits,
      locations,
      departments,
      designations,
      grades,
      employees,
      monthsInFY,
    };
  }, [records, filters.financialYear]);

  // Reset Filters
  const handleResetFilters = () => {
    setFilters({
      company: 'ALL',
      businessUnit: 'ALL',
      location: 'ALL',
      department: 'ALL',
      designation: 'ALL',
      grade: 'ALL',
      employeeCode: 'ALL',
      month: currentMonth,
      quarter: 'ALL',
      financialYear: getFYForMonth(currentMonth),
      employmentStatus: 'ALL',
    });
  };

  // Active filter count
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.company !== 'ALL') count++;
    if (filters.businessUnit !== 'ALL') count++;
    if (filters.location !== 'ALL') count++;
    if (filters.department !== 'ALL') count++;
    if (filters.designation !== 'ALL') count++;
    if (filters.grade !== 'ALL') count++;
    if (filters.employeeCode !== 'ALL') count++;
    if (filters.quarter !== 'ALL') count++;
    if (filters.employmentStatus !== 'ALL') count++;
    return count;
  }, [filters]);

  // 6. Dynamic Multi-Month Datasets based on current filters
  const previousMonthName = useMemo(() => getPreviousMonth(filters.month), [filters.month]);
  const priorYearMonthName = useMemo(() => getPriorYearMonth(filters.month), [filters.month]);

  // Current month base records
  const currentBaseRecords = useMemo(() => {
    if (filters.month === currentMonth) {
      return records;
    }
    return getHistoricalRecordsForMonth(filters.month, records);
  }, [filters.month, currentMonth, records]);

  // Previous month records
  const prevMonthBaseRecords = useMemo(() => {
    return getHistoricalRecordsForMonth(previousMonthName, records);
  }, [previousMonthName, records]);

  // Prior year records (YoY)
  const priorYearBaseRecords = useMemo(() => {
    return getHistoricalRecordsForMonth(priorYearMonthName, records);
  }, [priorYearMonthName, records]);

  // Filtered records respecting all dimensions
  const filteredCurrentRecords = useMemo(() => {
    return filterRecords(currentBaseRecords, filters);
  }, [currentBaseRecords, filters]);

  const filteredPrevRecords = useMemo(() => {
    return filterRecords(prevMonthBaseRecords, filters);
  }, [prevMonthBaseRecords, filters]);

  const filteredPriorYearRecords = useMemo(() => {
    return filterRecords(priorYearBaseRecords, filters);
  }, [priorYearBaseRecords, filters]);

  // All months in current FY for trend charts
  const allMonthsHistory = useMemo(() => {
    const months = ['April 2026', 'May 2026', 'June 2026', 'July 2026', 'August 2026', 'September 2026'];
    return months.map((m) => {
      const recs = m === currentMonth ? records : getHistoricalRecordsForMonth(m, records);
      return {
        month: m,
        records: filterRecords(recs, filters),
      };
    });
  }, [records, currentMonth, filters]);

  // 7. Computed BI Datasets across all 6 modules
  const execData = useMemo(() => {
    return calculateExecutiveDashboard(
      filteredCurrentRecords,
      filteredPrevRecords,
      filteredPriorYearRecords,
      filters.month,
      companyConfig
    );
  }, [filteredCurrentRecords, filteredPrevRecords, filteredPriorYearRecords, filters.month, companyConfig]);

  const headcountData = useMemo(() => {
    return calculateHeadcountAnalytics(filteredCurrentRecords, allMonthsHistory);
  }, [filteredCurrentRecords, allMonthsHistory]);

  const attritionData = useMemo(() => {
    return calculateAttritionAnalytics(filteredCurrentRecords, allMonthsHistory, filters.month);
  }, [filteredCurrentRecords, allMonthsHistory, filters.month]);

  const payrollCostData = useMemo(() => {
    return calculatePayrollCostAnalytics(
      filteredCurrentRecords,
      filteredPrevRecords,
      allMonthsHistory,
      companyConfig
    );
  }, [filteredCurrentRecords, filteredPrevRecords, allMonthsHistory, companyConfig]);

  const salaryData = useMemo(() => {
    return calculateSalaryAnalytics(filteredCurrentRecords, salaryBands);
  }, [filteredCurrentRecords, salaryBands]);

  const attendanceData = useMemo(() => {
    return calculateAttendanceAnalytics(filteredCurrentRecords, allMonthsHistory, filters.month);
  }, [filteredCurrentRecords, allMonthsHistory, filters.month]);

  // Export handlers
  const handleExportExcel = () => {
    exportManagementBIToExcel({
      activeModule: activeTab,
      filters,
      records: filteredCurrentRecords,
      execData,
      headcountData,
      attritionData,
      payrollCostData,
      salaryData,
      attendanceData,
    });
  };

  const handleExportPDF = () => {
    exportManagementBIToPDF({
      activeModule: activeTab,
      filters,
      records: filteredCurrentRecords,
      execData,
      headcountData,
      attritionData,
      payrollCostData,
      salaryData,
      attendanceData,
    });
  };

  return (
    <div className="space-y-6">
      {/* ---------------- 1. EXECUTIVE TITLE BANNER ---------------- */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <div className="inline-flex items-center space-x-2 bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold px-3 py-1 rounded-full mb-3">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Enterprise Management BI &amp; Analytics Module</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Management Executive BI Suite
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Real-time strategic analytics, workforce demographics, attrition intelligence, full CTC payroll cost breakdowns, and operational attendance governance across all client companies.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportExcel}
              className="flex items-center space-x-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={handleExportPDF}
              className="flex items-center space-x-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Executive PDF Dossier</span>
            </button>
          </div>
        </div>

        {/* Quick Isolation Marker */}
        <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center space-x-2 text-slate-300">
            <span className="font-semibold text-slate-400">Current Scope:</span>
            <span className="px-2 py-0.5 rounded-md bg-slate-800 text-white font-mono font-medium">
              {filters.company === 'ALL' ? 'Multi-Company Consolidated' : filters.company}
            </span>
            <span>·</span>
            <span className="text-slate-400">Period:</span>
            <span className="text-indigo-300 font-bold font-mono">{filters.month} ({filters.financialYear})</span>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-emerald-400 font-bold tabular-nums">
              {filteredCurrentRecords.length} Staff Mapped
            </span>
            <span className="text-slate-500">|</span>
            <span className="text-indigo-400 font-semibold">100% Dynamic DB Driven</span>
          </div>
        </div>
      </div>

      {/* ---------------- 2. COMPREHENSIVE FILTER BAR (ALL 11 DIMENSIONS) ---------------- */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Multi-Dimensional BI Analytics Filters
            </h3>
            {activeFilterCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                {activeFilterCount} Active
              </span>
            )}
          </div>

          <div className="flex items-center space-x-3">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="flex items-center space-x-1 text-xs text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All Filters</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsFilterBarExpanded(!isFilterBarExpanded)}
              className="text-xs text-slate-500 hover:text-slate-800 font-semibold flex items-center space-x-1 cursor-pointer"
            >
              <span>{isFilterBarExpanded ? 'Collapse Filters' : 'Expand Filters'}</span>
              <ChevronDown className={`w-3.5 h-3.5 transform transition-transform ${isFilterBarExpanded ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {isFilterBarExpanded && (
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
            {/* 1. Company Filter (Strict Data Isolation) */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Company / Client
              </label>
              <select
                value={filters.company}
                onChange={(e) => setFilters({ ...filters, company: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Companies</option>
                {filterOptions.companies.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* 2. Business Unit Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Business Unit (BU)
              </label>
              <select
                value={filters.businessUnit}
                onChange={(e) => setFilters({ ...filters, businessUnit: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Business Units</option>
                {filterOptions.businessUnits.map((bu) => (
                  <option key={bu} value={bu}>{bu}</option>
                ))}
              </select>
            </div>

            {/* 3. Location Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Location
              </label>
              <select
                value={filters.location}
                onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Locations</option>
                {filterOptions.locations.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>

            {/* 4. Department Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Department
              </label>
              <select
                value={filters.department}
                onChange={(e) => setFilters({ ...filters, department: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Departments</option>
                {filterOptions.departments.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            {/* 5. Designation Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Designation
              </label>
              <select
                value={filters.designation}
                onChange={(e) => setFilters({ ...filters, designation: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Designations</option>
                {filterOptions.designations.map((desig) => (
                  <option key={desig} value={desig}>{desig}</option>
                ))}
              </select>
            </div>

            {/* 6. Grade Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Grade
              </label>
              <select
                value={filters.grade}
                onChange={(e) => setFilters({ ...filters, grade: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Grades</option>
                {filterOptions.grades.map((gr) => (
                  <option key={gr} value={gr}>Grade {gr}</option>
                ))}
              </select>
            </div>

            {/* 7. Employee Select */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Individual Employee
              </label>
              <select
                value={filters.employeeCode}
                onChange={(e) => setFilters({ ...filters, employeeCode: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Employees</option>
                {filterOptions.employees.map((emp) => (
                  <option key={emp.code} value={emp.code}>{emp.code} - {emp.name}</option>
                ))}
              </select>
            </div>

            {/* 8. Month Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Wage Month
              </label>
              <select
                value={filters.month}
                onChange={(e) => setFilters({ ...filters, month: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                {filterOptions.monthsInFY.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {/* 9. Quarter Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Quarter
              </label>
              <select
                value={filters.quarter}
                onChange={(e) => setFilters({ ...filters, quarter: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Quarters</option>
                <option value="Q1 (Apr-Jun)">Q1 (Apr – Jun)</option>
                <option value="Q2 (Jul-Sep)">Q2 (Jul – Sep)</option>
                <option value="Q3 (Oct-Dec)">Q3 (Oct – Dec)</option>
                <option value="Q4 (Jan-Mar)">Q4 (Jan – Mar)</option>
              </select>
            </div>

            {/* 10. Financial Year Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Financial Year
              </label>
              <select
                value={filters.financialYear}
                onChange={(e) => setFilters({ ...filters, financialYear: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="FY 2026-27">FY 2026-27</option>
                <option value="FY 2025-26">FY 2025-26</option>
              </select>
            </div>

            {/* 11. Employment Status Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Employment Status
              </label>
              <select
                value={filters.employmentStatus}
                onChange={(e) => setFilters({ ...filters, employmentStatus: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="Active">Active Staff</option>
                <option value="Probation">Probationary Staff</option>
                <option value="Confirmed">Confirmed Staff</option>
                <option value="Resigned">Resigned / Exited</option>
                <option value="Contract">Contract / Associates</option>
                <option value="Trainee">Trainees / Interns</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* ---------------- 3. FULL-WIDTH 6-MODULE SEGMENTED NAVIGATION ---------------- */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-2 shadow-xs mb-6">
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-2">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-cyan-500" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Management BI &amp; Analytics Modules
            </span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            Dynamic Formulas Active · 1-Click Row Level Drilldown
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {(
            [
              {
                id: 'executive',
                label: 'Executive Overview',
                sublabel: 'Workforce & Cost',
                icon: <LayoutDashboard className="w-4 h-4" />,
                metric: `${execData.workforce.totalEmployees.currentValue} Staff · ₹${(execData.payroll.totalCTC.currentValue / 100000).toFixed(1)}L`,
              },
              {
                id: 'headcount',
                label: 'Headcount BI',
                sublabel: 'Demographics & Roles',
                icon: <Users className="w-4 h-4" />,
                metric: `${headcountData.currentHeadcount} Total · ${headcountData.probationVsConfirmed.confirmed} Conf.`,
              },
              {
                id: 'attrition',
                label: 'Attrition BI',
                sublabel: 'Churn & Tenure',
                icon: <UserX className="w-4 h-4" />,
                metric: `${attritionData.annualizedAttritionPct}% Rate · ${attritionData.annualExits} Exits`,
              },
              {
                id: 'payroll_cost',
                label: 'Payroll Cost BI',
                sublabel: 'CTC & Components',
                icon: <DollarSign className="w-4 h-4" />,
                metric: `₹${(payrollCostData.totalCtc / 100000).toFixed(1)}L CTC`,
              },
              {
                id: 'salary',
                label: 'Salary Intelligence',
                sublabel: 'Bands & Averages',
                icon: <Briefcase className="w-4 h-4" />,
                metric: `₹${Math.round(salaryData.averageGross / 1000)}k Avg`,
              },
              {
                id: 'attendance',
                label: 'Attendance BI',
                sublabel: 'Exceptions & LOP',
                icon: <Clock className="w-4 h-4" />,
                metric: `${attendanceData.attendancePct}% Present`,
              },
            ] as const
          ).map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`p-3 rounded-xl transition text-left cursor-pointer border ${
                  isSelected
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 border-blue-600 text-white shadow-md shadow-blue-900/30 ring-2 ring-blue-400/40'
                    : 'bg-slate-50/70 hover:bg-slate-100/90 border-slate-200/80 text-slate-700 dark:bg-slate-900/60 dark:hover:bg-slate-800/80 dark:border-slate-800 dark:text-slate-200'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <div
                    className={`p-1.5 rounded-lg shrink-0 ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {tab.icon}
                  </div>
                  <div className="truncate min-w-0">
                    <div className={`text-xs font-bold truncate ${isSelected ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                      {tab.label}
                    </div>
                    <div className={`text-[10px] truncate ${isSelected ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                      {tab.sublabel}
                    </div>
                  </div>
                </div>

                <div className="mt-2 pt-2 border-t border-slate-200/50 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono">
                  <span className={`font-semibold truncate ${isSelected ? 'text-cyan-200 font-bold' : 'text-slate-700 dark:text-slate-300'}`}>
                    {tab.metric}
                  </span>
                  <ChevronRight className={`w-3 h-3 shrink-0 ${isSelected ? 'text-cyan-200' : 'text-slate-400'}`} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ---------------- 4. FULL-WIDTH ANALYTICAL WORKSPACE VIEWPORT ---------------- */}
      <div className="w-full">
        {activeTab === 'executive' && (
          <ExecutiveDashboardTab
            data={execData}
            records={filteredCurrentRecords}
            onOpenDrillDown={handleOpenDrillDown}
          />
        )}

        {activeTab === 'headcount' && (
          <HeadcountAnalyticsTab
            data={headcountData}
            records={filteredCurrentRecords}
            onOpenDrillDown={handleOpenDrillDown}
          />
        )}

        {activeTab === 'attrition' && (
          <AttritionAnalyticsTab
            data={attritionData}
            records={filteredCurrentRecords}
            onOpenDrillDown={handleOpenDrillDown}
          />
        )}

        {activeTab === 'payroll_cost' && (
          <PayrollCostAnalyticsTab
            data={payrollCostData}
            records={filteredCurrentRecords}
            onOpenDrillDown={handleOpenDrillDown}
          />
        )}

        {activeTab === 'salary' && (
          <SalaryAnalyticsTab
            data={salaryData}
            records={filteredCurrentRecords}
            salaryBands={salaryBands}
            onUpdateSalaryBands={handleUpdateSalaryBands}
            onOpenDrillDown={handleOpenDrillDown}
          />
        )}

        {activeTab === 'attendance' && (
          <AttendanceAnalyticsTab
            data={attendanceData}
            records={filteredCurrentRecords}
            onOpenDrillDown={handleOpenDrillDown}
          />
        )}
      </div>

      {/* ---------------- 5. DRILL-DOWN MODAL ---------------- */}
      <DrillDownModal
        isOpen={drillDownState.isOpen}
        onClose={handleCloseDrillDown}
        title={drillDownState.title}
        subtitle={drillDownState.subtitle}
        formula={drillDownState.formula}
        records={drillDownState.records}
      />
    </div>
  );
};
