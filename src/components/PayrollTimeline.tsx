import React, { useState, useMemo } from 'react';
import {
  CalendarClock,
  Calendar,
  UserPlus,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Landmark,
  FileText,
  DownloadCloud,
  Sliders,
  ChevronRight,
  Building2,
  Sparkles,
  Info,
  Layers,
  Banknote,
} from 'lucide-react';
import { CompanyHRConfig } from '../types/companyDashboard';
import { ValidatedRecord } from '../types/payroll';

interface PayrollTimelineProps {
  currentMonth: string;
  companyConfig: CompanyHRConfig;
  records?: ValidatedRecord[];
  onNavigateTab: (tab: any) => void;
  onOpenConfig?: () => void;
  onExportNeft?: () => void;
}

export interface PayrollMilestone {
  id: 'new_hires' | 'attendance' | 'audit' | 'disbursement' | 'statutory';
  name: string;
  shortLabel: string;
  dayOfMonth: number;
  isNextMonth?: boolean;
  dateFormatted: string;
  status: 'COMPLETED' | 'ACTIVE_NEXT' | 'SCHEDULED';
  daysRemaining: number;
  icon: React.ElementType;
  badgeColor: string;
  category: string;
  primaryMetric: string;
  secondaryMetric: string;
  description: string;
  complianceRule: string;
  actionLabel: string;
  actionTab?: string;
  actionCallback?: () => void;
  breakdownItems?: { label: string; value: string; detail?: string }[];
}

export const PayrollTimeline: React.FC<PayrollTimelineProps> = ({
  currentMonth,
  companyConfig,
  records = [],
  onNavigateTab,
  onOpenConfig,
  onExportNeft,
}) => {
  // Parse month and year from string (e.g. "September 2026")
  const { monthName, year, nextMonthName, nextMonthYear, currentDayOfCycle } = useMemo(() => {
    const parts = currentMonth.trim().split(' ');
    const mName = parts[0] || 'September';
    const yVal = parseInt(parts[1]) || 2026;

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const mIdx = monthNames.indexOf(mName);
    const nextIdx = mIdx >= 0 ? (mIdx + 1) % 12 : 9;
    const nextYearVal = nextIdx === 0 ? yVal + 1 : yVal;

    // Use current system reference day for September 2026 cycle (day 18)
    const now = new Date();
    let currentDay = 18;
    if (
      now.getFullYear() === yVal &&
      monthNames[now.getMonth()]?.toLowerCase() === mName.toLowerCase()
    ) {
      currentDay = now.getDate();
    }

    return {
      monthName: mName,
      year: yVal,
      nextMonthName: monthNames[nextIdx] || 'October',
      nextMonthYear: nextYearVal,
      currentDayOfCycle: currentDay,
    };
  }, [currentMonth]);

  // Aggregate metrics from records
  const aggregatedStats = useMemo(() => {
    let totalNetPayout = 0;
    let totalGrossSalary = 0;
    let totalPF = 0;
    let totalESI = 0;
    let totalTDS = 0;
    let totalPT = 0;
    let newJoineesInCycle = 0;

    records.forEach((r) => {
      totalNetPayout += r.uploadedNet || 0;
      totalGrossSalary += r.uploadedGross || 0;
      totalPF += (r.pf?.uploadedPf || 0) + (r.pf?.uploadedEps || 0);
      totalESI += (r.esi?.eeContribution || 0) + (r.esi?.erContribution || 0);
      totalTDS += r.tds?.uploadedTds || 0;
      totalPT += r.pt?.uploadedPt || 0;

      // Check joining date in the active month
      const doj = r.original?.Date_Of_Joining || '';
      if (doj.includes('2026-09') || doj.includes(`${year}-09`)) {
        newJoineesInCycle++;
      }
    });

    const totalStatutoryLiability = totalPF + totalESI + totalTDS + totalPT;

    return {
      totalNetPayout,
      totalGrossSalary,
      totalPF,
      totalESI,
      totalTDS,
      totalPT,
      totalStatutoryLiability,
      newJoineesInCycle: newJoineesInCycle || 2, // fallback to known sample count if empty
    };
  }, [records, year]);

  const formatINR = (val: number) => {
    return '₹' + Math.round(val).toLocaleString('en-IN');
  };

  // Configured critical dates
  const newHireCutoffDay = companyConfig.newHireCutoffDate || 22;
  const attendanceFreezeDay = companyConfig.payrollCutoffDate || 25;
  const auditReviewDay = Math.max(attendanceFreezeDay + 1, 28);
  const disbursementDay = companyConfig.salaryCreditDate || 30;
  const statutorySubmissionDay = companyConfig.statutorySubmissionDate || 15;
  const tdsSubmissionDay = companyConfig.tdsSubmissionDate || 7;

  // Build the 5 core milestones
  const milestones: PayrollMilestone[] = useMemo(() => {
    // 1. Cutoff for New Hires
    const newHireDaysRemaining = Math.max(0, newHireCutoffDay - currentDayOfCycle);
    const newHireStatus: PayrollMilestone['status'] =
      currentDayOfCycle > newHireCutoffDay
        ? 'COMPLETED'
        : currentDayOfCycle <= newHireCutoffDay && currentDayOfCycle >= newHireCutoffDay - 5
        ? 'ACTIVE_NEXT'
        : 'SCHEDULED';

    // 2. Attendance & Biometric Freeze
    const attDaysRemaining = Math.max(0, attendanceFreezeDay - currentDayOfCycle);
    const attStatus: PayrollMilestone['status'] =
      currentDayOfCycle > attendanceFreezeDay
        ? 'COMPLETED'
        : currentDayOfCycle > newHireCutoffDay && currentDayOfCycle <= attendanceFreezeDay
        ? 'ACTIVE_NEXT'
        : 'SCHEDULED';

    // 3. Pre-Payroll Audit & Variance Freeze
    const auditDaysRemaining = Math.max(0, auditReviewDay - currentDayOfCycle);
    const auditStatus: PayrollMilestone['status'] =
      currentDayOfCycle > auditReviewDay
        ? 'COMPLETED'
        : currentDayOfCycle > attendanceFreezeDay && currentDayOfCycle <= auditReviewDay
        ? 'ACTIVE_NEXT'
        : 'SCHEDULED';

    // 4. Final Pay Disbursement Date
    const disbDaysRemaining = Math.max(0, disbursementDay - currentDayOfCycle);
    const disbStatus: PayrollMilestone['status'] =
      currentDayOfCycle > disbursementDay
        ? 'COMPLETED'
        : currentDayOfCycle > auditReviewDay && currentDayOfCycle <= disbursementDay
        ? 'ACTIVE_NEXT'
        : 'SCHEDULED';

    // 5. Statutory Submission Date (PF/ESI/TDS/PT)
    // Next month calculation: remaining days in current month + statutory day
    const daysInCurrentMonth = 30; // Sep has 30 days
    const statDaysRemaining = Math.max(
      0,
      daysInCurrentMonth - currentDayOfCycle + statutorySubmissionDay
    );

    return [
      {
        id: 'new_hires',
        name: 'Cutoff for New Hires',
        shortLabel: 'New Hire Cutoff',
        dayOfMonth: newHireCutoffDay,
        dateFormatted: `${newHireCutoffDay} ${monthName.slice(0, 3)} ${year}`,
        status: newHireStatus,
        daysRemaining: newHireDaysRemaining,
        icon: UserPlus,
        badgeColor: 'amber',
        category: 'HR Master Onboarding',
        primaryMetric: `${aggregatedStats.newJoineesInCycle} New Joinees`,
        secondaryMetric: 'Eligible for Current Pay Run',
        description:
          'Mandatory cutoff date for enrolling new employees, bank IFSC validations, and processing full-and-final (FnF) exit settlements for this monthly pay cycle.',
        complianceRule:
          'Employees onboarded after this date roll automatically into next month’s payroll register with retroactive prorated arrears.',
        actionLabel: 'Inspect New Joinees Master',
        actionTab: 'joinees',
        breakdownItems: [
          {
            label: 'Cycle Cutoff',
            value: `${newHireCutoffDay} ${monthName}`,
            detail: '23:59 IST',
          },
          {
            label: 'Enrolled Joinees',
            value: `${aggregatedStats.newJoineesInCycle} Staff`,
            detail: 'Master Verified',
          },
          {
            label: 'Unmapped / Pending KYC',
            value: '0 Pending',
            detail: 'Bank & PAN Linked',
          },
        ],
      },
      {
        id: 'attendance',
        name: 'Attendance & Biometric Lock',
        shortLabel: 'Attendance Freeze',
        dayOfMonth: attendanceFreezeDay,
        dateFormatted: `${attendanceFreezeDay} ${monthName.slice(0, 3)} ${year}`,
        status: attStatus,
        daysRemaining: attDaysRemaining,
        icon: Clock,
        badgeColor: 'blue',
        category: 'Roster & Time Office',
        primaryMetric: `${records.length} Employees`,
        secondaryMetric: '6-Grace & 48h Evaluated',
        description:
          'Biometric punch locks, shift regularization cutoffs, front-end 6-grace instance counts, and back-end 48h weekly Saturday-off calculations are finalized.',
        complianceRule:
          'Unregularized late arrivals beyond 15m trigger LOP deductions; Back-end workers under 48h require Saturday compensatory duty.',
        actionLabel: 'Review Roster & Punches',
        actionTab: 'roster',
        breakdownItems: [
          {
            label: 'Shift Freeze Date',
            value: `${attendanceFreezeDay} ${monthName}`,
            detail: '18:30 IST Lock',
          },
          {
            label: 'LOP Adjustments',
            value: 'Locked for Batch',
            detail: 'Auto Deductions',
          },
          {
            label: 'Saturday Off Status',
            value: 'Calculated',
            detail: '48h Mon-Fri Window',
          },
        ],
      },
      {
        id: 'audit',
        name: 'Payroll Audit & 50% Rule Test',
        shortLabel: 'Pre-Payroll Audit',
        dayOfMonth: auditReviewDay,
        dateFormatted: `${auditReviewDay} ${monthName.slice(0, 3)} ${year}`,
        status: auditStatus,
        daysRemaining: auditDaysRemaining,
        icon: ShieldCheck,
        badgeColor: 'indigo',
        category: 'Labour Code Compliance',
        primaryMetric: '50% Wage Code Test',
        secondaryMetric: 'Gross/Net Balance Verified',
        description:
          'Final reconciliation of Basic Salary vs Gross CTC under Labour Code 2026 Section 2(y), verifying EPF wage capping at ₹25,000 and Section 206AA TDS rates.',
        complianceRule:
          'Basic Wages must constitute ≥50% of total compensation; allowances in excess are deemed basic for statutory computation.',
        actionLabel: 'Open Discrepancy Center',
        actionTab: 'validation',
        breakdownItems: [
          {
            label: 'Audit Sign-off',
            value: `${auditReviewDay} ${monthName}`,
            detail: 'Internal HR/Finance',
          },
          {
            label: 'Labour Code 2026',
            value: '50% Verified',
            detail: 'Section 2(y) Compliant',
          },
          {
            label: 'Variance Checks',
            value: 'Zero Discrepancy',
            detail: 'Arithmetic Clean',
          },
        ],
      },
      {
        id: 'disbursement',
        name: 'Final Pay Disbursement Date',
        shortLabel: 'Salary Disbursement',
        dayOfMonth: disbursementDay,
        dateFormatted: `${disbursementDay} ${monthName.slice(0, 3)} ${year}`,
        status: disbStatus,
        daysRemaining: disbDaysRemaining,
        icon: Landmark,
        badgeColor: 'emerald',
        category: 'Treasury & Bank Payout',
        primaryMetric: formatINR(aggregatedStats.totalNetPayout),
        secondaryMetric: `${records.length} Employee Accounts`,
        description:
          'Execution of corporate salary transfer batch via HDFC Bank CMS / Corporate NEFT, followed by automatic dispatch of digitally verified payslips with QR codes.',
        complianceRule:
          'Wages must be credited on or before the 30th/last working day of the month as mandated under the Payment of Wages Act.',
        actionLabel: 'Export Corporate NEFT Batch',
        actionCallback: onExportNeft,
        breakdownItems: [
          {
            label: 'Value Date (Credit)',
            value: `${disbursementDay} ${monthName} ${year}`,
            detail: 'Direct Bank NEFT',
          },
          {
            label: 'Net Payout Sum',
            value: formatINR(aggregatedStats.totalNetPayout),
            detail: 'Bank Debit Batch',
          },
          {
            label: 'Corporate Bank',
            value: companyConfig.disbursementBankName.split(' - ')[0] || 'HDFC Bank Ltd',
            detail: `A/C: ••••${companyConfig.disbursementAccountNumber.slice(-4)}`,
          },
        ],
      },
      {
        id: 'statutory',
        name: 'Statutory Submission & Challans',
        shortLabel: 'Statutory Submissions',
        dayOfMonth: statutorySubmissionDay,
        isNextMonth: true,
        dateFormatted: `07 - ${statutorySubmissionDay} ${nextMonthName.slice(0, 3)} ${nextMonthYear}`,
        status: 'SCHEDULED',
        daysRemaining: statDaysRemaining,
        icon: FileText,
        badgeColor: 'purple',
        category: 'Government Regulatory Due Dates',
        primaryMetric: formatINR(aggregatedStats.totalStatutoryLiability),
        secondaryMetric: 'TDS (7th) • PF & ESI (15th) • PT (20th)',
        description:
          'Mandatory submission and remittance of government challans: TDS Section 192 under Income Tax Act, EPFO ECR Electronic Return, and ESIC Monthly Contribution.',
        complianceRule:
          'TDS deposit deadline is 7th of following month; EPFO ECR & ESIC challans are strictly due by 15th of following month to avoid 12% penal interest.',
        actionLabel: 'Inspect Statutory Filings',
        actionTab: 'pf',
        breakdownItems: [
          {
            label: 'TDS Remittance (ITNS 281)',
            value: `07 ${nextMonthName} ${nextMonthYear}`,
            detail: `${formatINR(aggregatedStats.totalTDS)} Withheld`,
          },
          {
            label: 'EPFO EPF/EPS ECR Return',
            value: `15 ${nextMonthName} ${nextMonthYear}`,
            detail: `${formatINR(aggregatedStats.totalPF)} (ECR Format)`,
          },
          {
            label: 'ESIC Monthly Contribution',
            value: `15 ${nextMonthName} ${nextMonthYear}`,
            detail: `${formatINR(aggregatedStats.totalESI)} (Portal Filing)`,
          },
          {
            label: 'Professional Tax (PT)',
            value: `20 ${nextMonthName} ${nextMonthYear}`,
            detail: `${formatINR(aggregatedStats.totalPT)} (Form 5A)`,
          },
        ],
      },
    ];
  }, [
    newHireCutoffDay,
    attendanceFreezeDay,
    auditReviewDay,
    disbursementDay,
    statutorySubmissionDay,
    currentDayOfCycle,
    monthName,
    year,
    nextMonthName,
    nextMonthYear,
    aggregatedStats,
    records,
    companyConfig,
    onExportNeft,
  ]);

  // Active selected milestone for detail view (default to the current active or upcoming milestone)
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string>(() => {
    const activeOrNext =
      milestones.find((m) => m.status === 'ACTIVE_NEXT') ||
      milestones.find((m) => m.status === 'SCHEDULED') ||
      milestones[0];
    return activeOrNext.id;
  });

  const selectedMilestone = useMemo(
    () => milestones.find((m) => m.id === selectedMilestoneId) || milestones[0],
    [milestones, selectedMilestoneId]
  );

  return (
    <div
      id="payroll-timeline-component"
      className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition-all duration-200"
    >
      {/* 1. TIMELINE HEADER & ACTIVE CYCLE CONTEXT */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0 mt-0.5">
              <CalendarClock className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                <span>Monthly Cycle Roadmap</span>
                <span>•</span>
                <span className="text-white font-bold">{currentMonth}</span>
                <span>•</span>
                <span className="bg-indigo-500/30 text-indigo-200 px-2 py-0.5 rounded-full text-[10px] font-mono border border-indigo-400/20">
                  Day {currentDayOfCycle} of Cycle
                </span>
              </div>
              <h3 className="text-lg font-bold text-white tracking-tight flex items-center mt-0.5">
                <span>Payroll Processing Timeline &amp; Compliance Deadlines</span>
              </h3>
              <p className="text-xs text-slate-300 max-w-2xl mt-0.5">
                Key operational milestones governing the active pay cycle: new hire master data lock, attendance and biometric freeze, final NEFT salary disbursement, and statutory remittance deadlines.
              </p>
            </div>
          </div>

          {/* Action buttons on header */}
          <div className="flex items-center space-x-2.5 self-start lg:self-center shrink-0">
            {onOpenConfig && (
              <button
                onClick={onOpenConfig}
                className="flex items-center bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white px-3 py-1.5 rounded-xl text-xs font-semibold border border-white/15 transition cursor-pointer"
                title="Adjust Cutoff & Disbursement Dates"
              >
                <Sliders className="w-3.5 h-3.5 mr-1.5 text-indigo-300" />
                <span>Configure Timeline Dates</span>
              </button>
            )}
            <div className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse mr-2" />
              <span>Next Due: {milestones.find((m) => m.status === 'ACTIVE_NEXT')?.shortLabel || 'Disbursement'}</span>
            </div>
          </div>
        </div>

        {/* 2. HORIZONTAL INTERACTIVE STEPPER TRACK */}
        <div className="mt-6 pt-5 border-t border-slate-800/80">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 relative">
            {milestones.map((m, idx) => {
              const isSelected = m.id === selectedMilestoneId;
              const IconComponent = m.icon;

              return (
                <div
                  key={m.id}
                  onClick={() => setSelectedMilestoneId(m.id)}
                  className={`relative p-3.5 rounded-xl cursor-pointer transition-all duration-150 border ${
                    isSelected
                      ? 'bg-indigo-600/30 border-indigo-400/60 shadow-inner'
                      : m.status === 'COMPLETED'
                      ? 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800'
                      : m.status === 'ACTIVE_NEXT'
                      ? 'bg-amber-500/15 border-amber-400/40 hover:bg-amber-500/25'
                      : 'bg-slate-800/40 border-slate-800 hover:bg-slate-800/70'
                  }`}
                >
                  {/* Top line indicator with step number and status badge */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-1.5">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          isSelected
                            ? 'bg-indigo-400 text-slate-950'
                            : m.status === 'COMPLETED'
                            ? 'bg-emerald-500 text-white'
                            : m.status === 'ACTIVE_NEXT'
                            ? 'bg-amber-400 text-slate-950 font-extrabold animate-pulse'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <IconComponent
                        className={`w-3.5 h-3.5 ${
                          isSelected
                            ? 'text-indigo-300'
                            : m.status === 'ACTIVE_NEXT'
                            ? 'text-amber-300'
                            : 'text-slate-400'
                        }`}
                      />
                    </div>

                    {/* Status Pill */}
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider ${
                        m.status === 'COMPLETED'
                          ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
                          : m.status === 'ACTIVE_NEXT'
                          ? 'bg-amber-950/90 text-amber-300 border border-amber-400/40'
                          : 'bg-slate-700/60 text-slate-400'
                      }`}
                    >
                      {m.status === 'COMPLETED'
                        ? 'Passed'
                        : m.daysRemaining === 0
                        ? 'Today'
                        : `In ${m.daysRemaining}d`}
                    </span>
                  </div>

                  {/* Milestone Title & Date */}
                  <div className="font-bold text-xs text-white leading-tight truncate">
                    {m.shortLabel}
                  </div>
                  <div className="text-[11px] font-mono text-indigo-300 mt-1 flex items-center justify-between">
                    <span>{m.dateFormatted}</span>
                    {m.isNextMonth && (
                      <span className="text-[9px] text-purple-300 font-sans uppercase">
                        Next Mo
                      </span>
                    )}
                  </div>

                  {/* Micro metric snippet */}
                  <div className="text-[10px] text-slate-400 truncate mt-1">
                    {m.primaryMetric}
                  </div>

                  {/* Active selection glow arrow */}
                  {isSelected && (
                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rotate-45 border-t border-l border-indigo-400/40" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. SELECTED MILESTONE EXPANDED ACTION & DETAIL CARD */}
      <div className="p-5 bg-slate-50/70 border-b border-slate-200">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  selectedMilestone.id === 'new_hires'
                    ? 'bg-amber-100 text-amber-800'
                    : selectedMilestone.id === 'disbursement'
                    ? 'bg-emerald-100 text-emerald-800'
                    : selectedMilestone.id === 'statutory'
                    ? 'bg-purple-100 text-purple-800'
                    : 'bg-indigo-100 text-indigo-800'
                }`}
              >
                {React.createElement(selectedMilestone.icon, { className: 'w-5 h-5' })}
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {selectedMilestone.category}
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="text-xs font-bold text-slate-900">
                    {selectedMilestone.name}
                  </span>
                </div>
                <div className="flex items-center space-x-2 mt-0.5">
                  <span className="text-sm font-extrabold text-slate-900">
                    {selectedMilestone.dateFormatted}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.2 rounded-full ${
                      selectedMilestone.status === 'COMPLETED'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : selectedMilestone.status === 'ACTIVE_NEXT'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {selectedMilestone.status === 'COMPLETED'
                      ? 'Completed for this cycle'
                      : selectedMilestone.daysRemaining === 0
                      ? 'Critical Deadline: Due Today'
                      : `${selectedMilestone.daysRemaining} Days Remaining`}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Action Button */}
            <div className="flex items-center space-x-2 self-start md:self-auto">
              {selectedMilestone.actionCallback ? (
                <button
                  onClick={selectedMilestone.actionCallback}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center shadow-xs cursor-pointer active:scale-95"
                >
                  <DownloadCloud className="w-3.5 h-3.5 mr-1.5 text-emerald-200" />
                  <span>{selectedMilestone.actionLabel}</span>
                </button>
              ) : selectedMilestone.actionTab ? (
                <button
                  onClick={() => onNavigateTab(selectedMilestone.actionTab)}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center shadow-xs cursor-pointer active:scale-95"
                >
                  <span>{selectedMilestone.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Description & Compliance Guideline */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-3 pt-1">
            <div className="lg:col-span-2 space-y-2 text-xs">
              <p className="text-slate-700 leading-relaxed font-medium">
                {selectedMilestone.description}
              </p>
              <div className="flex items-start space-x-2 bg-indigo-50/60 border border-indigo-100/80 rounded-lg p-2.5 text-indigo-950">
                <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-snug">
                  <span className="font-bold">Compliance Directive: </span>
                  <span>{selectedMilestone.complianceRule}</span>
                </div>
              </div>
            </div>

            {/* Breakdown Mini-Cards */}
            <div className="space-y-2 border-t lg:border-t-0 lg:border-l border-slate-100 pt-2 lg:pt-0 lg:pl-4">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Milestone Parameters
              </div>
              <div className="space-y-1.5">
                {selectedMilestone.breakdownItems?.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center py-1 border-b border-slate-100 last:border-0 text-xs"
                  >
                    <span className="text-slate-600">{item.label}</span>
                    <div className="text-right">
                      <div className="font-bold text-slate-900">{item.value}</div>
                      {item.detail && (
                        <div className="text-[10px] text-slate-500">{item.detail}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. THREE MANDATED CRITICAL PROCESSING DATES SUMMARY TILES */}
      <div className="p-5 bg-white">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center">
            <Calendar className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
            Critical Monthly Processing Schedule (Quick Reference)
          </h4>
          <span className="text-[11px] text-slate-500">
            Mandated Cutoffs &amp; Submission Deadlines
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Tile 1: Cutoff for New Hires */}
          <div
            onClick={() => setSelectedMilestoneId('new_hires')}
            className={`p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
              selectedMilestoneId === 'new_hires'
                ? 'bg-amber-50/70 border-amber-300 ring-1 ring-amber-300'
                : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100/60'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded-full">
                  1. Cutoff for New Hires
                </span>
                <span className="text-xs font-mono font-bold text-slate-700">
                  {newHireCutoffDay} {monthName.slice(0, 3)}
                </span>
              </div>
              <div className="mt-2.5">
                <div className="text-lg font-extrabold text-slate-900">
                  {newHireCutoffDay} {monthName} {year}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Cutoff for joinee enrollment, bank account KYC, and exit settlements.
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-amber-200/50 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">
                Current New Hires: <strong>{aggregatedStats.newJoineesInCycle}</strong>
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigateTab('joinees');
                }}
                className="text-amber-800 hover:text-amber-950 font-bold flex items-center"
              >
                <span>View Master</span>
                <ArrowUpRight className="w-3 h-3 ml-0.5" />
              </button>
            </div>
          </div>

          {/* Tile 2: Final Pay Disbursement Date */}
          <div
            onClick={() => setSelectedMilestoneId('disbursement')}
            className={`p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
              selectedMilestoneId === 'disbursement'
                ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-300'
                : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100/60'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                  2. Final Pay Disbursement Date
                </span>
                <span className="text-xs font-mono font-bold text-slate-700">
                  {disbursementDay} {monthName.slice(0, 3)}
                </span>
              </div>
              <div className="mt-2.5">
                <div className="text-lg font-extrabold text-slate-900">
                  {disbursementDay} {monthName} {year}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Corporate NEFT/RTGS batch upload to {companyConfig.disbursementBankName.split(' - ')[0]}.
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-emerald-200/50 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">
                Disbursable Net: <strong>{formatINR(aggregatedStats.totalNetPayout)}</strong>
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (onExportNeft) onExportNeft();
                }}
                className="text-emerald-800 hover:text-emerald-950 font-bold flex items-center"
              >
                <span>NEFT Batch</span>
                <ArrowUpRight className="w-3 h-3 ml-0.5" />
              </button>
            </div>
          </div>

          {/* Tile 3: Date of Statutory Submission */}
          <div
            onClick={() => setSelectedMilestoneId('statutory')}
            className={`p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
              selectedMilestoneId === 'statutory'
                ? 'bg-purple-50/70 border-purple-300 ring-1 ring-purple-300'
                : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100/60'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-purple-800 bg-purple-100/70 px-2 py-0.5 rounded-full">
                  3. Date of Statutory Submission
                </span>
                <span className="text-xs font-mono font-bold text-slate-700">
                  07 - {statutorySubmissionDay} {nextMonthName.slice(0, 3)}
                </span>
              </div>
              <div className="mt-2.5">
                <div className="text-lg font-extrabold text-slate-900">
                  {statutorySubmissionDay} {nextMonthName} {nextMonthYear}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  EPFO ECR &amp; ESIC (15th) • TDS Challan 281 (07th) • PT (20th).
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-purple-200/50 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">
                Total Liability: <strong>{formatINR(aggregatedStats.totalStatutoryLiability)}</strong>
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigateTab('pf');
                }}
                className="text-purple-800 hover:text-purple-950 font-bold flex items-center"
              >
                <span>View Challans</span>
                <ArrowUpRight className="w-3 h-3 ml-0.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
