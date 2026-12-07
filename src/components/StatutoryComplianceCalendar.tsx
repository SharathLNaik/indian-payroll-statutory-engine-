import React, { useState, useMemo } from 'react';
import {
  Calendar,
  CalendarDays,
  CalendarClock,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  AlertCircle,
  Clock,
  CheckCircle2,
  FileText,
  Landmark,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Bell,
  Info,
  Filter,
  Download,
  Check,
  Building2,
  Sparkles,
  Maximize2,
  Minimize2,
  Layers,
} from 'lucide-react';
import { CompanyHRConfig } from '../types/companyDashboard';
import { ValidatedRecord } from '../types/payroll';
import { StatutoryQuickActionTooltip } from './StatutoryQuickActionTooltip';
import { StatutoryRulesModal } from './StatutoryRulesModal';
import { StatutoryModuleKey } from '../types/statutoryQuickActions';
import {
  exportPFChallan,
  exportESIExcel,
  exportPTExcel,
  exportTDSExcel,
} from '../utils/exportUtils';

export type StatutoryCategory = 'ALL' | 'EPFO' | 'ESIC' | 'TDS' | 'PT' | 'RETURNS';

export interface StatutoryEvent {
  id: string;
  title: string;
  category: 'EPFO' | 'ESIC' | 'TDS' | 'PT' | 'RETURNS';
  authority: string;
  formName: string;
  dueDate: string; // YYYY-MM-DD
  dayOfMonth: number;
  monthIdx: number; // 0-11
  year: number;
  applicableWageMonth: string; // e.g., "September 2026"
  daysRemaining: number;
  status: 'OVERDUE' | 'URGENT' | 'UPCOMING' | 'FUTURE' | 'FILED';
  urgencyLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  estimatedLiability: number;
  legalProvision: string;
  penalInterestRule: string;
  actionTab: string;
  actionLabel: string;
  isQuarterly?: boolean;
  notes?: string;
}

interface StatutoryComplianceCalendarProps {
  currentMonth: string;
  companyConfig: CompanyHRConfig;
  records?: ValidatedRecord[];
  cohortMetrics?: {
    totalPF: number;
    totalESI: number;
    totalPT: number;
    totalTDS: number;
  };
  onNavigateTab: (tab: any) => void;
  onOpenConfig?: (tab?: any) => void;
  onOpenRules?: (moduleKey: StatutoryModuleKey) => void;
  onDownloadChallan?: (moduleKey: StatutoryModuleKey) => void;
  className?: string;
}

export const StatutoryComplianceCalendar: React.FC<StatutoryComplianceCalendarProps> = ({
  currentMonth,
  companyConfig,
  records = [],
  cohortMetrics,
  onNavigateTab,
  onOpenConfig,
  onOpenRules,
  onDownloadChallan,
  className = '',
}) => {
  const [localRulesModule, setLocalRulesModule] = useState<StatutoryModuleKey | null>(null);

  const handleOpenRules = (key: StatutoryModuleKey) => {
    if (onOpenRules) {
      onOpenRules(key);
    } else {
      setLocalRulesModule(key);
    }
  };

  const handleDownload = (key: StatutoryModuleKey) => {
    if (onDownloadChallan) {
      onDownloadChallan(key);
      return;
    }
    if (key === 'pf') exportPFChallan(records, currentMonth);
    else if (key === 'esi') exportESIExcel(records, currentMonth);
    else if (key === 'pt') exportPTExcel(records, currentMonth);
    else if (key === 'tds') exportTDSExcel(records, currentMonth);
  };

  const handleAdjust = (key: StatutoryModuleKey) => {
    if (onOpenConfig) {
      if (key === 'labour_code') onOpenConfig('LABOUR_CODE');
      else if (key === 'disbursement') onOpenConfig('COMPANY');
      else onOpenConfig('STATUTORY');
    }
  };
  // 1. Current Reference Date setup (September 19, 2026)
  const todayRef = useMemo(() => {
    // Reference system date September 19, 2026
    const d = new Date(2026, 8, 19); // month index 8 is September
    return d;
  }, []);

  const formatINR = (val: number) => {
    return '₹' + Math.round(val).toLocaleString('en-IN');
  };

  // Safe calculated liabilities
  const liabilities = useMemo(() => {
    let pf = cohortMetrics?.totalPF || 0;
    let esi = cohortMetrics?.totalESI || 0;
    let tds = cohortMetrics?.totalTDS || 0;
    let pt = cohortMetrics?.totalPT || 0;

    if (!cohortMetrics && records.length > 0) {
      records.forEach((r) => {
        pf += (r.pf?.uploadedPf || 0) + (r.pf?.uploadedEps || 0);
        esi += (r.esi?.eeContribution || 0) + (r.esi?.erContribution || 0);
        tds += r.tds?.uploadedTds || 0;
        pt += r.pt?.uploadedPt || 0;
      });
    }

    return {
      pf: pf || 184500,
      esi: esi || 32600,
      tds: tds || 142800,
      pt: pt || 18600,
      total: (pf || 184500) + (esi || 32600) + (tds || 142800) + (pt || 18600),
    };
  }, [cohortMetrics, records]);

  // Track acknowledged / filed statutory challans for the current cycle
  const [filedEvents, setFiledEvents] = useState<Record<string, boolean>>({});

  const toggleFiled = (eventId: string) => {
    setFiledEvents((prev) => ({
      ...prev,
      [eventId]: !prev[eventId],
    }));
  };

  // View state: 'ALERTS' | 'CALENDAR' | 'SCHEDULE' | 'CHALLANS'
  const [activeSubView, setActiveSubView] = useState<'ALERTS' | 'CALENDAR' | 'SCHEDULE' | 'CHALLANS'>('ALERTS');
  const [selectedCategory, setSelectedCategory] = useState<StatutoryCategory>('ALL');
  const [calendarMonthIdx, setCalendarMonthIdx] = useState<number>(9); // Default to October 2026 (the active upcoming filing month)
  const [calendarYear, setCalendarYear] = useState<number>(2026);
  const [selectedEventId, setSelectedEventId] = useState<string | null>('tds_sep26_deposit');
  const [isExpandedModal, setIsExpandedModal] = useState<boolean>(false);

  // 2. Build complete FY 2026-27 (April 2026 to March 2027) statutory compliance calendar
  const allEvents: StatutoryEvent[] = useMemo(() => {
    const events: StatutoryEvent[] = [];

    // Financial year months: Apr 2026 (idx 3) to Mar 2027 (idx 2)
    const fyMonths = [
      { monthIdx: 3, year: 2026, wageMonth: 'March 2026', dueMonth: 'April 2026' },
      { monthIdx: 4, year: 2026, wageMonth: 'April 2026', dueMonth: 'May 2026' },
      { monthIdx: 5, year: 2026, wageMonth: 'May 2026', dueMonth: 'June 2026' },
      { monthIdx: 6, year: 2026, wageMonth: 'June 2026', dueMonth: 'July 2026' },
      { monthIdx: 7, year: 2026, wageMonth: 'July 2026', dueMonth: 'August 2026' },
      { monthIdx: 8, year: 2026, wageMonth: 'August 2026', dueMonth: 'September 2026' },
      { monthIdx: 9, year: 2026, wageMonth: 'September 2026', dueMonth: 'October 2026' },
      { monthIdx: 10, year: 2026, wageMonth: 'October 2026', dueMonth: 'November 2026' },
      { monthIdx: 11, year: 2026, wageMonth: 'November 2026', dueMonth: 'December 2026' },
      { monthIdx: 0, year: 2027, wageMonth: 'December 2026', dueMonth: 'January 2027' },
      { monthIdx: 1, year: 2027, wageMonth: 'January 2027', dueMonth: 'February 2027' },
      { monthIdx: 2, year: 2027, wageMonth: 'February 2027', dueMonth: 'March 2027' },
      { monthIdx: 3, year: 2027, wageMonth: 'March 2027', dueMonth: 'April 2027' },
    ];

    fyMonths.forEach(({ monthIdx, year, wageMonth }) => {
      const isCurrentCycleMonth = wageMonth.toLowerCase() === 'september 2026';
      const mPad = String(monthIdx + 1).padStart(2, '0');

      // 1. TDS Deposit (7th of every month, except March which is April 30th)
      const tdsDay = (monthIdx === 3 && year === 2027) ? 30 : (companyConfig.tdsSubmissionDate || 7);
      const tdsDueDate = `${year}-${mPad}-${String(tdsDay).padStart(2, '0')}`;
      const tdsTargetDate = new Date(year, monthIdx, tdsDay);
      const diffMs = tdsTargetDate.getTime() - todayRef.getTime();
      const tdsDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      events.push({
        id: `tds_${wageMonth.replace(' ', '_').toLowerCase()}_deposit`,
        title: `TDS Deposit (Challan ITNS 281) - ${wageMonth}`,
        category: 'TDS',
        authority: 'Income Tax Department (CBDT)',
        formName: 'ITNS 281 / Form 24Q Withholding',
        dueDate: tdsDueDate,
        dayOfMonth: tdsDay,
        monthIdx,
        year,
        applicableWageMonth: wageMonth,
        daysRemaining: tdsDays,
        status:
          tdsDays < 0
            ? 'OVERDUE'
            : tdsDays <= 7
            ? 'URGENT'
            : tdsDays <= 30
            ? 'UPCOMING'
            : 'FUTURE',
        urgencyLevel: tdsDays <= 7 ? 'HIGH' : tdsDays <= 30 ? 'MEDIUM' : 'LOW',
        estimatedLiability: isCurrentCycleMonth ? liabilities.tds : 140000,
        legalProvision: 'Section 192 & Section 200(1) of Income Tax Act, 1961 read with Rule 30',
        penalInterestRule: 'Simple interest @ 1.5% per month (or part of month) u/s 201(1A) from date of deduction till actual deposit',
        actionTab: 'tds',
        actionLabel: 'Inspect TDS Deductions',
        notes: 'Mandatory deduction from monthly payroll; payment via OLTAS / e-Pay Tax portal using TAN.',
      });

      // 2. EPFO EPF/EPS ECR Challan (15th of every month)
      const epfDay = companyConfig.statutorySubmissionDate || 15;
      const epfDueDate = `${year}-${mPad}-${String(epfDay).padStart(2, '0')}`;
      const epfTargetDate = new Date(year, monthIdx, epfDay);
      const epfDays = Math.ceil((epfTargetDate.getTime() - todayRef.getTime()) / (1000 * 60 * 60 * 24));

      events.push({
        id: `pf_${wageMonth.replace(' ', '_').toLowerCase()}_ecr`,
        title: `EPFO Electronic Challan Return (ECR) - ${wageMonth}`,
        category: 'EPFO',
        authority: 'Employees’ Provident Fund Organisation (EPFO)',
        formName: 'ECR Electronic Challan / Form 5 & 10',
        dueDate: epfDueDate,
        dayOfMonth: epfDay,
        monthIdx,
        year,
        applicableWageMonth: wageMonth,
        daysRemaining: epfDays,
        status:
          epfDays < 0
            ? 'OVERDUE'
            : epfDays <= 7
            ? 'URGENT'
            : epfDays <= 30
            ? 'UPCOMING'
            : 'FUTURE',
        urgencyLevel: epfDays <= 7 ? 'HIGH' : epfDays <= 30 ? 'MEDIUM' : 'LOW',
        estimatedLiability: isCurrentCycleMonth ? liabilities.pf : 185000,
        legalProvision: 'Paragraph 38 of Employees’ Provident Funds Scheme, 1952',
        penalInterestRule: 'Interest @ 12% p.a. u/s 7Q + graded damages up to 25% p.a. u/s 14B on defaulted remittance',
        actionTab: 'pf',
        actionLabel: 'Review PF ECR File',
        notes: 'Monthly unified ECR submission on EPFO Unified Employer Portal for Accounts 1, 2, 10, 21 & 22.',
      });

      // 3. ESIC Monthly Contribution (15th of every month)
      const esiDay = 15;
      const esiDueDate = `${year}-${mPad}-${String(esiDay).padStart(2, '0')}`;
      const esiTargetDate = new Date(year, monthIdx, esiDay);
      const esiDays = Math.ceil((esiTargetDate.getTime() - todayRef.getTime()) / (1000 * 60 * 60 * 24));

      events.push({
        id: `esi_${wageMonth.replace(' ', '_').toLowerCase()}_challan`,
        title: `ESIC Monthly Contribution Return - ${wageMonth}`,
        category: 'ESIC',
        authority: 'Employees’ State Insurance Corporation (ESIC)',
        formName: 'ESIC Monthly Return / Online Challan',
        dueDate: esiDueDate,
        dayOfMonth: esiDay,
        monthIdx,
        year,
        applicableWageMonth: wageMonth,
        daysRemaining: esiDays,
        status:
          esiDays < 0
            ? 'OVERDUE'
            : esiDays <= 7
            ? 'URGENT'
            : esiDays <= 30
            ? 'UPCOMING'
            : 'FUTURE',
        urgencyLevel: esiDays <= 7 ? 'HIGH' : esiDays <= 30 ? 'MEDIUM' : 'LOW',
        estimatedLiability: isCurrentCycleMonth ? liabilities.esi : 32000,
        legalProvision: 'Regulation 31 of ESI (General) Regulations, 1950 & Section 39 of ESI Act, 1948',
        penalInterestRule: 'Simple interest @ 12% p.a. under Regulation 31A for each day of default or delay',
        actionTab: 'esi',
        actionLabel: 'Inspect ESIC Challan',
        notes: 'Employee share (0.75%) and Employer share (3.25%) on gross wages up to statutory ceiling of ₹21,000.',
      });

      // 4. Professional Tax (PT) (20th of every month)
      const ptDay = 20;
      const ptDueDate = `${year}-${mPad}-${String(ptDay).padStart(2, '0')}`;
      const ptTargetDate = new Date(year, monthIdx, ptDay);
      const ptDays = Math.ceil((ptTargetDate.getTime() - todayRef.getTime()) / (1000 * 60 * 60 * 24));

      events.push({
        id: `pt_${wageMonth.replace(' ', '_').toLowerCase()}_return`,
        title: `Professional Tax (PT) Monthly Return - ${wageMonth}`,
        category: 'PT',
        authority: 'State Commercial Taxes Department',
        formName: 'State Form 5A / PT Monthly Return',
        dueDate: ptDueDate,
        dayOfMonth: ptDay,
        monthIdx,
        year,
        applicableWageMonth: wageMonth,
        daysRemaining: ptDays,
        status:
          ptDays < 0
            ? 'OVERDUE'
            : ptDays <= 7
            ? 'URGENT'
            : ptDays <= 30
            ? 'UPCOMING'
            : 'FUTURE',
        urgencyLevel: ptDays <= 7 ? 'HIGH' : ptDays <= 30 ? 'MEDIUM' : 'LOW',
        estimatedLiability: isCurrentCycleMonth ? liabilities.pt : 18000,
        legalProvision: 'State Tax on Professions, Trades, Callings and Employments Act (e.g. Karnataka / Maharashtra)',
        penalInterestRule: 'Interest @ 1.25% - 2% per month + penalty up to 50% of defaulted tax amount',
        actionTab: 'pt',
        actionLabel: 'Review PT Slabs',
        notes: 'Monthly remittance to state government based on employee slab and designated work location state.',
      });
    });

    // 5. Quarterly Statutory Returns for FY 2026-27 (CBDT Form 24Q Salary)
    const quarterlyDeadlines = [
      {
        quarter: 'Q1 (Apr - Jun 2026)',
        dueDate: '2026-07-31',
        day: 31,
        monthIdx: 6,
        year: 2026,
        id: 'tds_q1_24q',
        title: 'Quarterly TDS Return (Form 24Q) - Q1 FY 2026-27',
      },
      {
        quarter: 'Q2 (Jul - Sep 2026)',
        dueDate: '2026-10-31',
        day: 31,
        monthIdx: 9,
        year: 2026,
        id: 'tds_q2_24q',
        title: 'Quarterly TDS Return (Form 24Q) - Q2 FY 2026-27',
        isUpcomingCritical: true,
      },
      {
        quarter: 'Q3 (Oct - Dec 2026)',
        dueDate: '2027-01-31',
        day: 31,
        monthIdx: 0,
        year: 2027,
        id: 'tds_q3_24q',
        title: 'Quarterly TDS Return (Form 24Q) - Q3 FY 2026-27',
      },
      {
        quarter: 'Q4 (Jan - Mar 2027)',
        dueDate: '2027-05-31',
        day: 31,
        monthIdx: 4,
        year: 2027,
        id: 'tds_q4_24q',
        title: 'Quarterly TDS Return (Form 24Q) - Q4 FY 2026-27',
      },
    ];

    quarterlyDeadlines.forEach((q) => {
      const qTarget = new Date(q.year, q.monthIdx, q.day);
      const qDays = Math.ceil((qTarget.getTime() - todayRef.getTime()) / (1000 * 60 * 60 * 24));

      events.push({
        id: q.id,
        title: q.title,
        category: 'RETURNS',
        authority: 'Income Tax Department (TIN-NSDL / TRACES)',
        formName: 'Form 24Q Annexure I & II (FVU Validated)',
        dueDate: q.dueDate,
        dayOfMonth: q.day,
        monthIdx: q.monthIdx,
        year: q.year,
        applicableWageMonth: q.quarter,
        daysRemaining: qDays,
        status:
          qDays < 0
            ? 'OVERDUE'
            : qDays <= 14
            ? 'URGENT'
            : qDays <= 45
            ? 'UPCOMING'
            : 'FUTURE',
        urgencyLevel: qDays <= 14 ? 'HIGH' : qDays <= 45 ? 'MEDIUM' : 'LOW',
        estimatedLiability: 0, // Informational return filing
        legalProvision: 'Section 200(3) of Income Tax Act read with Rule 31A',
        penalInterestRule: 'Mandatory fee of ₹200 per day under Section 234E + Penalty of ₹10,000 to ₹1,00,000 u/s 271H',
        actionTab: 'tds',
        actionLabel: 'Generate Form 24Q',
        isQuarterly: true,
        notes: 'Critical quarterly e-TDS return containing salary payment details and tax deductions for all active PANs.',
      });
    });

    return events;
  }, [todayRef, companyConfig, liabilities]);

  // Sort upcoming events from reference date (positive days remaining first, closest first)
  const upcomingAlerts = useMemo(() => {
    return allEvents
      .filter((e) => {
        // Exclude far past events (older than 30 days past)
        if (e.daysRemaining < -15) return false;
        if (selectedCategory !== 'ALL' && e.category !== selectedCategory) return false;
        return true;
      })
      .sort((a, b) => {
        // Unfiled nearest upcoming first
        const aFiled = filedEvents[a.id] ? 1 : 0;
        const bFiled = filedEvents[b.id] ? 1 : 0;
        if (aFiled !== bFiled) return aFiled - bFiled;
        return a.daysRemaining - b.daysRemaining;
      });
  }, [allEvents, selectedCategory, filedEvents]);

  // Next critical due alert
  const nextCriticalAlert = useMemo(() => {
    return (
      upcomingAlerts.find((e) => !filedEvents[e.id] && e.daysRemaining >= 0) ||
      upcomingAlerts[0]
    );
  }, [upcomingAlerts, filedEvents]);

  // Active selected event details
  const activeEvent = useMemo(() => {
    return (
      allEvents.find((e) => e.id === selectedEventId) ||
      nextCriticalAlert ||
      allEvents[0]
    );
  }, [allEvents, selectedEventId, nextCriticalAlert]);

  // Month names
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  // Calendar matrix calculation for the selected calendar month
  const calendarDays = useMemo(() => {
    const firstDayOfWeek = new Date(calendarYear, calendarMonthIdx, 1).getDay(); // 0 is Sunday
    const daysInMonth = new Date(calendarYear, calendarMonthIdx + 1, 0).getDate();

    const days: {
      day: number;
      dateStr: string;
      isCurrentMonth: boolean;
      isToday: boolean;
      events: StatutoryEvent[];
    }[] = [];

    // Empty lead cells
    for (let i = 0; i < firstDayOfWeek; i++) {
      days.push({
        day: 0,
        dateStr: '',
        isCurrentMonth: false,
        isToday: false,
        events: [],
      });
    }

    // Days of month
    for (let d = 1; d <= daysInMonth; d++) {
      const mPad = String(calendarMonthIdx + 1).padStart(2, '0');
      const dPad = String(d).padStart(2, '0');
      const dateStr = `${calendarYear}-${mPad}-${dPad}`;

      const matchedEvents = allEvents.filter(
        (e) =>
          e.year === calendarYear &&
          e.monthIdx === calendarMonthIdx &&
          e.dayOfMonth === d &&
          (selectedCategory === 'ALL' || e.category === selectedCategory)
      );

      const isToday =
        todayRef.getFullYear() === calendarYear &&
        todayRef.getMonth() === calendarMonthIdx &&
        todayRef.getDate() === d;

      days.push({
        day: d,
        dateStr,
        isCurrentMonth: true,
        isToday,
        events: matchedEvents,
      });
    }

    return days;
  }, [calendarYear, calendarMonthIdx, allEvents, todayRef, selectedCategory]);

  const handlePrevMonth = () => {
    if (calendarMonthIdx === 0) {
      setCalendarMonthIdx(11);
      setCalendarYear((y) => y - 1);
    } else {
      setCalendarMonthIdx((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calendarMonthIdx === 11) {
      setCalendarMonthIdx(0);
      setCalendarYear((y) => y + 1);
    } else {
      setCalendarMonthIdx((m) => m + 1);
    }
  };

  // Export iCal or CSV Statutory Compliance Calendar
  const handleExportScheduleCSV = () => {
    const headers = [
      'Statutory Milestone',
      'Authority',
      'Due Date',
      'Applicable Period',
      'Form / Return',
      'Estimated Amount (INR)',
      'Legal Section',
      'Penal Consequences',
    ];

    const rows = allEvents
      .filter((e) => e.year === 2026 || (e.year === 2027 && e.monthIdx <= 4))
      .map((e) => [
        `"${e.title}"`,
        `"${e.authority}"`,
        `"${e.dueDate}"`,
        `"${e.applicableWageMonth}"`,
        `"${e.formName}"`,
        `"${e.estimatedLiability}"`,
        `"${e.legalProvision.replace(/"/g, '""')}"`,
        `"${e.penalInterestRule.replace(/"/g, '""')}"`,
      ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Statutory_Compliance_Calendar_FY2026_27.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      id="statutory-compliance-widget"
      className={`bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between relative transition-all duration-200 ${className}`}
    >
      {/* 1. WIDGET HEADER */}
      <div className="p-5 pb-3 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 via-indigo-50/40 to-slate-50/80">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  STATUTORY COMPLIANCE CALENDAR &amp; ALERTS
                </span>
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200/80">
                  FY 2026–27 (AY 2027–28)
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Financial year regulatory calendar highlighting critical PF, ESIC, PT, and TDS filing deadlines.
              </p>
            </div>
          </div>

          {/* Quick status pill & action */}
          <div className="flex items-center space-x-2 self-start sm:self-auto">
            {nextCriticalAlert && (
              <div
                onClick={() => setSelectedEventId(nextCriticalAlert.id)}
                className="cursor-pointer bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center transition"
                title="Click to view details of the next upcoming statutory deadline"
              >
                <Clock className="w-3.5 h-3.5 text-amber-600 mr-1.5 animate-pulse" />
                <span>Next: {nextCriticalAlert.category} ({nextCriticalAlert.daysRemaining}d)</span>
              </div>
            )}

            <button
              onClick={() => setIsExpandedModal(true)}
              className="text-slate-500 hover:text-indigo-600 p-1.5 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 transition cursor-pointer"
              title="Expand Full FY Compliance Calendar"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. INTERACTIVE SUB-VIEW SWITCHER & CATEGORY FILTER */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-2 border-t border-slate-200/60 text-xs">
          {/* View Modes */}
          <div className="flex items-center bg-slate-200/70 p-0.5 rounded-xl text-[11px] font-semibold">
            <button
              onClick={() => setActiveSubView('ALERTS')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg transition cursor-pointer flex items-center space-x-1 sm:space-x-1.5 ${
                activeSubView === 'ALERTS'
                  ? 'bg-white text-indigo-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Bell className="w-3 h-3 text-indigo-600" />
              <span>Alerts ({upcomingAlerts.filter(a => !filedEvents[a.id] && a.daysRemaining >= 0).length})</span>
            </button>

            <button
              onClick={() => setActiveSubView('CALENDAR')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg transition cursor-pointer flex items-center space-x-1 sm:space-x-1.5 ${
                activeSubView === 'CALENDAR'
                  ? 'bg-white text-indigo-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3 h-3 text-indigo-600" />
              <span>Calendar</span>
            </button>

            <button
              onClick={() => setActiveSubView('CHALLANS')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg transition cursor-pointer flex items-center space-x-1 sm:space-x-1.5 ${
                activeSubView === 'CHALLANS'
                  ? 'bg-white text-indigo-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Landmark className="w-3 h-3 text-indigo-600" />
              <span>Challans</span>
            </button>

            <button
              onClick={() => setActiveSubView('SCHEDULE')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg transition cursor-pointer flex items-center space-x-1 sm:space-x-1.5 ${
                activeSubView === 'SCHEDULE'
                  ? 'bg-white text-indigo-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarDays className="w-3 h-3 text-indigo-600" />
              <span>FY Matrix</span>
            </button>
          </div>

          {/* Quick Authority Filter */}
          <div className="flex items-center space-x-1 text-[10px]">
            {(['ALL', 'TDS', 'EPFO', 'ESIC', 'PT'] as StatutoryCategory[]).map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2 py-0.5 rounded-md font-bold transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. MAIN WIDGET BODY ACCORDING TO ACTIVE SUB-VIEW */}
      <div className="p-5 flex-1">
        {/* VIEW 1: DUE DATE ALERTS FEED */}
        {activeSubView === 'ALERTS' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 pb-1">
              <span className="font-semibold text-slate-700">
                Critical Statutory Remittance Pipeline ({upcomingAlerts.length} Milestones)
              </span>
              <span className="text-[11px] text-slate-400">
                Sorted by Immediate Proximity
              </span>
            </div>

            <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
              {upcomingAlerts.slice(0, 5).map((evt) => {
                const isSelected = activeEvent.id === evt.id;
                const isFiled = !!filedEvents[evt.id];

                return (
                  <div
                    key={evt.id}
                    onClick={() => setSelectedEventId(evt.id)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer ${
                      isFiled
                        ? 'bg-slate-50/70 border-slate-200 opacity-60'
                        : isSelected
                        ? 'bg-indigo-50/80 border-indigo-400/80 ring-1 ring-indigo-300'
                        : evt.daysRemaining <= 7
                        ? 'bg-rose-50/50 border-rose-200 hover:bg-rose-50'
                        : evt.daysRemaining <= 20
                        ? 'bg-amber-50/40 border-amber-200 hover:bg-amber-50'
                        : 'bg-slate-50/50 border-slate-200 hover:bg-slate-100/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start space-x-2.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFiled(evt.id);
                          }}
                          className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border transition ${
                            isFiled
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 hover:border-indigo-500 bg-white'
                          }`}
                          title={isFiled ? 'Mark as Pending' : 'Mark Challan as Deposited / Filed'}
                        >
                          {isFiled && <Check className="w-3 h-3 stroke-[3]" />}
                        </button>

                        <div>
                          <div className="flex items-center space-x-1.5">
                            <span
                              className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded uppercase ${
                                evt.category === 'TDS'
                                  ? 'bg-purple-100 text-purple-800'
                                  : evt.category === 'EPFO'
                                  ? 'bg-blue-100 text-blue-800'
                                  : evt.category === 'ESIC'
                                  ? 'bg-teal-100 text-teal-800'
                                  : evt.category === 'PT'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-indigo-100 text-indigo-800'
                              }`}
                            >
                              {evt.category}
                            </span>
                            <span className="text-xs font-bold text-slate-900 leading-tight">
                              {evt.title}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-500 mt-1 flex items-center space-x-2">
                            <span>Due: <strong>{evt.dueDate}</strong></span>
                            <span>•</span>
                            <span>{evt.formName}</span>
                          </div>
                        </div>
                      </div>

                      {/* Days Remaining Pill */}
                      <div className="text-right shrink-0">
                        <span
                          className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isFiled
                              ? 'bg-emerald-100 text-emerald-800'
                              : evt.daysRemaining < 0
                              ? 'bg-rose-100 text-rose-800 animate-pulse'
                              : evt.daysRemaining <= 7
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-indigo-50 text-indigo-700'
                          }`}
                        >
                          {isFiled
                            ? 'FILED / DEPOSITED'
                            : evt.daysRemaining < 0
                            ? 'OVERDUE'
                            : evt.daysRemaining === 0
                            ? 'DUE TODAY'
                            : `In ${evt.daysRemaining} days`}
                        </span>

                        {evt.estimatedLiability > 0 && (
                          <div className="text-[11px] font-bold text-slate-900 mt-0.5">
                            {formatINR(evt.estimatedLiability)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 2: INTERACTIVE CALENDAR VIEW */}
        {activeSubView === 'CALENDAR' && (
          <div className="space-y-3">
            {/* Month Navigation */}
            <div className="flex items-center justify-between bg-slate-50 p-2 rounded-xl border border-slate-200 text-xs">
              <button
                onClick={handlePrevMonth}
                className="p-1 hover:bg-white rounded-lg text-slate-600 hover:text-slate-900 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="font-bold text-slate-900 flex items-center space-x-2">
                <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                <span>
                  {monthNames[calendarMonthIdx]} {calendarYear}
                </span>
                {calendarMonthIdx === 9 && calendarYear === 2026 && (
                  <span className="text-[10px] font-semibold bg-indigo-100 text-indigo-800 px-1.5 py-0.2 rounded">
                    Active Remittance Month
                  </span>
                )}
              </div>
              <button
                onClick={handleNextMonth}
                className="p-1 hover:bg-white rounded-lg text-slate-600 hover:text-slate-900 transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Days of week header */}
            <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              <span>Sun</span>
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1 text-xs">
              {calendarDays.map((cd, idx) => {
                if (!cd.isCurrentMonth) {
                  return <div key={idx} className="h-9 rounded-lg bg-slate-50/40" />;
                }

                const hasEvents = cd.events.length > 0;
                const isSelected = cd.events.some((e) => e.id === selectedEventId);

                return (
                  <div
                    key={idx}
                    onClick={() => {
                      if (hasEvents) {
                        setSelectedEventId(cd.events[0].id);
                      }
                    }}
                    className={`h-11 p-1 rounded-lg border transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/80 shadow-2xs font-bold'
                        : cd.isToday
                        ? 'border-indigo-400 bg-indigo-50/40'
                        : hasEvents
                        ? 'border-slate-300 bg-white hover:border-indigo-300 cursor-pointer shadow-2xs'
                        : 'border-slate-100 bg-slate-50/50 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={cd.isToday ? 'font-extrabold text-indigo-600' : ''}>
                        {cd.day}
                      </span>
                      {hasEvents && (
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse" />
                      )}
                    </div>

                    {/* Mini event tags */}
                    <div className="flex items-center space-x-0.5 overflow-hidden">
                      {cd.events.map((e, eIdx) => (
                        <span
                          key={eIdx}
                          title={`${e.title} - ${e.authority}`}
                          className={`text-[8px] font-bold px-1 rounded truncate leading-tight ${
                            e.category === 'TDS'
                              ? 'bg-purple-100 text-purple-800'
                              : e.category === 'EPFO'
                              ? 'bg-blue-100 text-blue-800'
                              : e.category === 'ESIC'
                              ? 'bg-teal-100 text-teal-800'
                              : e.category === 'PT'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-indigo-100 text-indigo-800'
                          }`}
                        >
                          {e.category}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 3: STATUTORY CHALLANS BREAKDOWN */}
        {activeSubView === 'CHALLANS' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 pb-1">
              <span className="font-semibold text-slate-700">
                Monthly Wage Remittance Breakdown ({currentMonth})
              </span>
              <span className="text-[11px] text-indigo-700 font-bold">
                Total: {formatINR(liabilities.total)}
              </span>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              <StatutoryQuickActionTooltip
                moduleKey="pf"
                moduleName="Provident Fund (EPFO ECR)"
                subTitle="EPF &amp; MP Act, 1952 read with EPF Scheme"
                currentLiability={liabilities.pf}
                dueDateNotice="Due: 15th October"
                statusBadge="EPFO Remittance"
                statusType="info"
                onDownloadChallan={() => handleDownload('pf')}
                downloadLabel="Download EPFO ECR &amp; Challan"
                downloadSublabel="Combined working schedule &amp; ECR format"
                onOpenRules={() => handleOpenRules('pf')}
                onAdjustThresholds={() => handleAdjust('pf')}
                onNavigateModule={() => onNavigateTab('pf')}
                navigateLabel="Open PF Module"
                position="bottom"
                align="left"
              >
                <div
                  onClick={() => onNavigateTab('pf')}
                  className="py-2.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 rounded-lg px-2 -mx-2 transition"
                >
                  <div>
                    <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-500" />
                      <span>Provident Fund (EPFO ECR)</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Due 15th Oct • Accounts 01, 10, 21, 02
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900">{formatINR(liabilities.pf)}</div>
                    <span className="text-[10px] text-indigo-600 font-semibold flex items-center justify-end">
                      <span>View Module</span>
                      <ArrowUpRight className="w-3 h-3 ml-0.5" />
                    </span>
                  </div>
                </div>
              </StatutoryQuickActionTooltip>

              <StatutoryQuickActionTooltip
                moduleKey="esi"
                moduleName="ESIC Monthly Contribution"
                subTitle="Employees' State Insurance Act, 1948"
                currentLiability={liabilities.esi}
                dueDateNotice="Due: 15th October"
                statusBadge="ESIC Remittance"
                statusType="info"
                onDownloadChallan={() => handleDownload('esi')}
                downloadLabel="Download ESIC Challan &amp; Schedule"
                downloadSublabel="ESIC Form 5 contribution working sheet"
                onOpenRules={() => handleOpenRules('esi')}
                onAdjustThresholds={() => handleAdjust('esi')}
                onNavigateModule={() => onNavigateTab('esi')}
                navigateLabel="Open ESI Module"
                position="bottom"
                align="left"
              >
                <div
                  onClick={() => onNavigateTab('esi')}
                  className="py-2.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 rounded-lg px-2 -mx-2 transition"
                >
                  <div>
                    <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-teal-500" />
                      <span>ESIC Monthly Contribution</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Due 15th Oct • 4.0% Total (EE 0.75% + ER 3.25%)
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900">{formatINR(liabilities.esi)}</div>
                    <span className="text-[10px] text-teal-600 font-semibold flex items-center justify-end">
                      <span>View Module</span>
                      <ArrowUpRight className="w-3 h-3 ml-0.5" />
                    </span>
                  </div>
                </div>
              </StatutoryQuickActionTooltip>

              <StatutoryQuickActionTooltip
                moduleKey="pt"
                moduleName="Professional Tax (State PT)"
                subTitle="State PT Acts under Article 276"
                currentLiability={liabilities.pt}
                dueDateNotice="Due: 20th October"
                statusBadge="State Treasury"
                statusType="info"
                onDownloadChallan={() => handleDownload('pt')}
                downloadLabel="Download PT Form 5A &amp; Schedule"
                downloadSublabel="State-specific tax deduction return"
                onOpenRules={() => handleOpenRules('pt')}
                onAdjustThresholds={() => handleAdjust('pt')}
                onNavigateModule={() => onNavigateTab('pt')}
                navigateLabel="Open PT Module"
                position="bottom"
                align="left"
              >
                <div
                  onClick={() => onNavigateTab('pt')}
                  className="py-2.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 rounded-lg px-2 -mx-2 transition"
                >
                  <div>
                    <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span>Professional Tax (State PT)</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Due 20th Oct • Form 5A Remittance
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900">{formatINR(liabilities.pt)}</div>
                    <span className="text-[10px] text-emerald-600 font-semibold flex items-center justify-end">
                      <span>View Module</span>
                      <ArrowUpRight className="w-3 h-3 ml-0.5" />
                    </span>
                  </div>
                </div>
              </StatutoryQuickActionTooltip>

              <StatutoryQuickActionTooltip
                moduleKey="tds"
                moduleName="TDS Withholding (ITNS 281)"
                subTitle="Income Tax Act, 1961 Section 192"
                currentLiability={liabilities.tds}
                dueDateNotice="Due: 07th October"
                statusBadge="CBDT Remittance"
                statusType="info"
                onDownloadChallan={() => handleDownload('tds')}
                downloadLabel="Download TDS Form 281 Working"
                downloadSublabel="Section 192 monthly withholding report"
                onOpenRules={() => handleOpenRules('tds')}
                onAdjustThresholds={() => handleAdjust('tds')}
                onNavigateModule={() => onNavigateTab('tds')}
                navigateLabel="Open TDS Module"
                position="bottom"
                align="left"
              >
                <div
                  onClick={() => onNavigateTab('tds')}
                  className="py-2.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 rounded-lg px-2 -mx-2 transition"
                >
                  <div>
                    <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-purple-500" />
                      <span>TDS Withholding (ITNS 281)</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Due 07th Oct • Section 192 Tax Deposit
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900">{formatINR(liabilities.tds)}</div>
                    <span className="text-[10px] text-purple-600 font-semibold flex items-center justify-end">
                      <span>View Module</span>
                      <ArrowUpRight className="w-3 h-3 ml-0.5" />
                    </span>
                  </div>
                </div>
              </StatutoryQuickActionTooltip>
            </div>
          </div>
        )}

        {/* VIEW 4: FY 2026-27 MASTER SCHEDULE MATRIX */}
        {activeSubView === 'SCHEDULE' && (
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between pb-1">
              <span className="font-bold text-slate-800">
                FY 2026–27 Quarterly &amp; Regulatory Milestones
              </span>
              <button
                onClick={handleExportScheduleCSV}
                className="text-[11px] text-indigo-700 font-bold flex items-center hover:underline"
              >
                <Download className="w-3 h-3 mr-1" />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                <div className="font-bold text-slate-900 flex items-center justify-between">
                  <span>Q2 TDS Return (Form 24Q)</span>
                  <span className="text-[10px] font-mono bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-bold">
                    31 Oct 2026
                  </span>
                </div>
                <div className="text-slate-500 mt-1 leading-snug">
                  Salary TDS details for Jul - Sep 2026 quarter. ₹200/day penalty under Sec 234E for late filing.
                </div>
              </div>

              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                <div className="font-bold text-slate-900 flex items-center justify-between">
                  <span>Q3 TDS Return (Form 24Q)</span>
                  <span className="text-[10px] font-mono bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded font-bold">
                    31 Jan 2027
                  </span>
                </div>
                <div className="text-slate-500 mt-1 leading-snug">
                  Salary TDS details for Oct - Dec 2026 quarter.
                </div>
              </div>

              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                <div className="font-bold text-slate-900 flex items-center justify-between">
                  <span>Q4 Advance Tax (100%)</span>
                  <span className="text-[10px] font-mono bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded font-bold">
                    15 Mar 2027
                  </span>
                </div>
                <div className="text-slate-500 mt-1 leading-snug">
                  Final advance tax installment for corporate and non-salaried tax obligations.
                </div>
              </div>

              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                <div className="font-bold text-slate-900 flex items-center justify-between">
                  <span>Year-End Tax Finalization</span>
                  <span className="text-[10px] font-mono bg-indigo-100 text-indigo-800 px-1.5 py-0.2 rounded font-bold">
                    31 Mar 2027
                  </span>
                </div>
                <div className="text-slate-500 mt-1 leading-snug">
                  Freeze of Chapter VI-A investment proofs &amp; Form 16 Part A/B preparation.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4. SELECTED MILESTONE INSPECTION DRAWER */}
        {activeEvent && (
          <div className="mt-4 pt-3.5 border-t border-slate-100">
            <div className="bg-indigo-50/40 rounded-xl border border-indigo-100/90 p-3 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b border-indigo-100/80">
                <div>
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100/80 px-1.5 py-0.2 rounded uppercase">
                      {activeEvent.authority}
                    </span>
                    <span className="font-bold text-slate-900">{activeEvent.title}</span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Statutory Rule: <strong>{activeEvent.legalProvision}</strong>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() => toggleFiled(activeEvent.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center cursor-pointer ${
                      filedEvents[activeEvent.id]
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Check className="w-3 h-3 mr-1" />
                    <span>{filedEvents[activeEvent.id] ? 'Filed & Remitted' : 'Mark as Remitted'}</span>
                  </button>

                  <button
                    onClick={() => onNavigateTab(activeEvent.actionTab)}
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold transition flex items-center shadow-2xs cursor-pointer"
                  >
                    <span>{activeEvent.actionLabel}</span>
                    <ArrowRight className="w-3 h-3 ml-1" />
                  </button>
                </div>
              </div>

              {/* Penal clause alert */}
              <div className="mt-2 flex items-start space-x-2 text-[11px] text-slate-700">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-900">Penal Interest &amp; Damages for Delay: </span>
                  <span className="text-slate-600">{activeEvent.penalInterestRule}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 5. FOOTER SUMMARY TILE */}
      <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-slate-600">Total Statutory Liability:</span>
          <span className="font-extrabold text-slate-900 text-sm">
            {formatINR(liabilities.total)}
          </span>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleExportScheduleCSV}
            className="text-[11px] text-indigo-700 hover:text-indigo-900 font-bold flex items-center"
          >
            <Download className="w-3.5 h-3.5 mr-1" />
            <span>Export Calendar</span>
          </button>
        </div>
      </div>

      {/* 6. EXPANDED FULL FY COMPLIANCE CALENDAR MODAL */}
      {isExpandedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Statutory Compliance Calendar &amp; Regulatory Roadmap (FY 2026–27)
                  </h3>
                  <p className="text-xs text-indigo-200">
                    Comprehensive annual due date schedule covering EPFO, ESIC, State PT, and Income Tax (CBDT) requirements.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsExpandedModal(false)}
                className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/10 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-indigo-50/70 p-3.5 rounded-xl border border-indigo-100">
                <div className="text-xs text-indigo-950">
                  <span className="font-bold">Active Financial Year: </span>
                  <span>1st April 2026 to 31st March 2027 (Assessment Year 2027–28)</span>
                </div>
                <button
                  onClick={handleExportScheduleCSV}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition flex items-center shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5" />
                  <span>Download Full FY Schedule (.csv)</span>
                </button>
              </div>

              {/* Annual Schedule Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100/80 border-b border-slate-200 font-bold text-slate-700">
                      <th className="p-3">Statutory Milestone</th>
                      <th className="p-3">Governing Body</th>
                      <th className="p-3">Due Date</th>
                      <th className="p-3">Applicable Period</th>
                      <th className="p-3">Statutory Mandate</th>
                      <th className="p-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allEvents.slice(0, 16).map((evt) => {
                      const isFiled = !!filedEvents[evt.id];
                      return (
                        <tr
                          key={evt.id}
                          className="hover:bg-slate-50/80 transition cursor-pointer"
                          onClick={() => {
                            setSelectedEventId(evt.id);
                            setIsExpandedModal(false);
                            setActiveSubView('ALERTS');
                          }}
                        >
                          <td className="p-3 font-bold text-slate-900">
                            {evt.title}
                          </td>
                          <td className="p-3 text-slate-600">{evt.authority.split('(')[0]}</td>
                          <td className="p-3 font-mono font-bold text-indigo-700">{evt.dueDate}</td>
                          <td className="p-3 text-slate-600">{evt.applicableWageMonth}</td>
                          <td className="p-3 text-slate-500 text-[11px] max-w-xs truncate">
                            {evt.legalProvision}
                          </td>
                          <td className="p-3 text-right">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                isFiled
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : evt.daysRemaining < 0
                                  ? 'bg-slate-100 text-slate-600'
                                  : evt.daysRemaining <= 7
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-indigo-50 text-indigo-700'
                              }`}
                            >
                              {isFiled
                                ? 'Filed'
                                : evt.daysRemaining < 0
                                ? 'Passed'
                                : `Due in ${evt.daysRemaining}d`}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setIsExpandedModal(false)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Close Calendar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Statutory Rules Reference Modal */}
      {localRulesModule && (
        <StatutoryRulesModal
          isOpen={localRulesModule !== null}
          onClose={() => setLocalRulesModule(null)}
          initialModule={localRulesModule}
          onNavigateTab={onNavigateTab}
          onOpenConfig={onOpenConfig}
          onDownloadChallan={handleDownload}
        />
      )}
    </div>
  );
};
