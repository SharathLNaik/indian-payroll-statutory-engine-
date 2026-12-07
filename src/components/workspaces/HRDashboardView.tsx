import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Clock,
  CalendarClock,
  Briefcase,
  Award,
  UserPlus,
  CheckCircle2,
  ArrowUpRight,
  Shield,
  Activity,
} from 'lucide-react';
import { MasterPayrollRow, ValidatedRecord } from '../../types/payroll';
import { BiometricPunchRecord } from '../../types/rosterBiometric';
import { CompanyHRConfig } from '../../types/companyDashboard';
import { GeoTagDashboard } from '../GeoTagDashboard';
import {
  DEFAULT_COMPANY_HR_CONFIG,
  computeFrontEndMetrics,
  computeBackEndMetrics,
} from '../../utils/dashboardDiscrepancyEngine';
import { getLeaveApplications, subscribeToLeaveUpdates } from '../../utils/leaveStorage';
import { LeaveApplication } from '../../types/auth';
import { useRedTheme } from '../../context/RedThemeContext';
import { ActiveTabId } from '../NavigationTabs';

interface HRDashboardViewProps {
  records: ValidatedRecord[];
  rawRows: MasterPayrollRow[];
  punchRecords: BiometricPunchRecord[];
  currentMonth: string;
  companyConfig?: CompanyHRConfig;
  enrolledJoineesCount?: number;
  onNavigateTab: (tab: ActiveTabId) => void;
}

/** Dedicated dashboard for the HR Operations workspace (workforce, leaves, attendance, recruitment). */
export const HRDashboardView: React.FC<HRDashboardViewProps> = ({
  records,
  rawRows,
  punchRecords,
  currentMonth,
  companyConfig = DEFAULT_COMPANY_HR_CONFIG,
  enrolledJoineesCount = 0,
  onNavigateTab,
}) => {
  const { isDarkMode } = useRedTheme();
  const [leaves, setLeaves] = useState<LeaveApplication[]>(() => getLeaveApplications());
  const [selectedDept, setSelectedDept] = useState<string>('ALL');

  useEffect(() => {
    const syncLeaves = () => setLeaves(getLeaveApplications());
    syncLeaves();
    return subscribeToLeaveUpdates(syncLeaves);
  }, []);

  const departments = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.department) set.add(r.department);
    });
    return Array.from(set).sort();
  }, [records]);

  const filteredRecords = useMemo(
    () => (selectedDept === 'ALL' ? records : records.filter((r) => r.department === selectedDept)),
    [records, selectedDept]
  );

  const workforceStats = useMemo(() => {
    let active = 0;
    let exits = 0;
    let withLop = 0;
    filteredRecords.forEach((r) => {
      const st = String(r.status || r.statusDesc || '').toLowerCase();
      if (st.includes('active')) active += 1;
      if (st.includes('resign') || st.includes('exit')) exits += 1;
      if ((r.lop ?? r.lopDays ?? 0) > 0) withLop += 1;
    });
    return {
      total: filteredRecords.length,
      active,
      exits,
      withLop,
      pendingLeaves: leaves.filter((l) => l.status === 'PENDING').length,
      approvedLeaves: leaves.filter((l) => l.status === 'APPROVED').length,
    };
  }, [filteredRecords, leaves]);

  const frontEndMetrics = useMemo(
    () => computeFrontEndMetrics(filteredRecords, punchRecords, companyConfig),
    [filteredRecords, punchRecords, companyConfig]
  );
  const backEndMetrics = useMemo(
    () => computeBackEndMetrics(filteredRecords, punchRecords, companyConfig),
    [filteredRecords, punchRecords, companyConfig]
  );

  const cardBg = isDarkMode
    ? 'bg-[#0F172A] border-slate-800 text-white'
    : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-6">
      {/* HR Operations Hero Banner */}
      <div
        className={`rounded-2xl p-6 shadow-md border transition-all ${
          isDarkMode
            ? 'bg-gradient-to-r from-[#0F172A] via-[#172554] to-[#0F172A] text-white border-slate-800'
            : 'bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white border-indigo-700'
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
              <span>HR OPERATIONS &amp; PEOPLE WORKSPACE</span>
              <span className="text-[11px] font-semibold bg-emerald-950/90 text-emerald-300 border border-emerald-700/60 px-2.5 py-0.5 rounded-full">
                HR Operations
              </span>
            </h2>
            <p className="text-xs mt-1 max-w-2xl text-indigo-100/85">
              Dedicated People Operations console: Employee directory, leave &amp; attendance approvals, biometric shift rosters, candidate recruitment, onboarding KYC, and 9-Box talent planning.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('time-management')}
              className="flex items-center bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5 mr-1.5" />
              Leave &amp; Time Desk
              {workforceStats.pendingLeaves > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-white text-emerald-800 text-[10px] font-extrabold">
                  {workforceStats.pendingLeaves}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('joinees')}
              className="flex items-center bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 mr-1.5" />
              Onboarding &amp; KYC
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('recruitment')}
              className="flex items-center bg-purple-600 hover:bg-purple-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5 mr-1.5" />
              Recruitment &amp; ATS
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('hr-matrix')}
              className="flex items-center bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              <Award className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
              Talent 9-Box Matrix
            </button>
          </div>
        </div>

        {/* HR Headline KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-white/15">
          <div>
            <div className="text-xs text-indigo-200">Active Workforce</div>
            <div className="text-2xl font-extrabold text-white mt-0.5">
              {workforceStats.total} <span className="text-xs font-normal text-indigo-200">staff</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-indigo-200">Pending Leave Requests</div>
            <div className="text-2xl font-extrabold text-amber-300 mt-0.5">
              {workforceStats.pendingLeaves}
            </div>
          </div>
          <div>
            <div className="text-xs text-indigo-200">Approved Leaves</div>
            <div className="text-2xl font-extrabold text-emerald-300 mt-0.5">
              {workforceStats.approvedLeaves}
            </div>
          </div>
          <div>
            <div className="text-xs text-indigo-200">Employees with LOP Flags</div>
            <div className="text-2xl font-extrabold text-rose-300 mt-0.5">
              {workforceStats.withLop}
            </div>
          </div>
        </div>
      </div>

      {/* Department Filter + Core HR Cards */}
      <div className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs ${cardBg}`}>
        <div className="flex items-center space-x-2">
          <Users className="w-4 h-4 text-indigo-500" />
          <span className="font-semibold">HR Department Scope:</span>
          <select
            aria-label="Filter HR view by department"
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className={`border rounded-lg px-2.5 py-1 text-xs font-medium ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-800'
            }`}
          >
            <option value="ALL">All Departments ({records.length})</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-semibold border border-emerald-500/20">
            ✓ Active Employees: {workforceStats.active}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-400 font-semibold border border-indigo-500/20">
            New Joinees Master: {enrolledJoineesCount}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-500/15 text-slate-400 font-semibold border border-slate-500/20">
            Exits / Separations: {workforceStats.exits}
          </span>
        </div>
      </div>

      {/* Dual Operational Roster Compliance Hubs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                {companyConfig.frontEndShiftStart} - {companyConfig.frontEndShiftEnd}
              </span>
            </div>
            <p className={`text-xs mt-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Fixed shift roster with 15m grace tolerance up to {companyConfig.frontEndMaxGraceInstances} instances/month.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-indigo-50/50 border-indigo-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-800'}`}>Headcount</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-white' : 'text-indigo-950'}`}>{frontEndMetrics.totalHeadcount}</div>
              </div>
              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-indigo-50/50 border-indigo-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-800'}`}>Grace Used</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-white' : 'text-indigo-950'}`}>{frontEndMetrics.totalGraceInstancesUsed}</div>
              </div>
              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-indigo-50/50 border-indigo-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-800'}`}>Late Marks</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-rose-400' : 'text-rose-700'}`}>{frontEndMetrics.lateArrivalsBeyond15m}</div>
              </div>
              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-indigo-50/50 border-indigo-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-800'}`}>Sat Attendance</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-white' : 'text-indigo-950'}`}>{frontEndMetrics.saturdayAttendanceRate}%</div>
              </div>
            </div>
          </div>
          <div className={`mt-4 pt-3 border-t flex items-center justify-between text-xs ${isDarkMode ? 'border-slate-800' : 'border-indigo-50'}`}>
            <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Grace Exhausted: <strong className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}>{frontEndMetrics.employeesWithGraceExhausted}</strong></span>
            <button
              type="button"
              onClick={() => onNavigateTab('roster')}
              className={`font-semibold flex items-center cursor-pointer ${isDarkMode ? 'text-indigo-400 hover:text-indigo-300' : 'text-indigo-600 hover:text-indigo-800'}`}
            >
              Open Roster Logs <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
        </div>

        <div className={`rounded-2xl border p-5 shadow-xs flex flex-col justify-between ${
          isDarkMode ? 'bg-[#0F172A] border-slate-800 text-white' : 'bg-white border-emerald-100 text-slate-900'
        }`}>
          <div>
            <div className={`flex items-center justify-between pb-3 border-b ${isDarkMode ? 'border-slate-800' : 'border-emerald-50'}`}>
              <div className={`flex items-center space-x-2 font-bold text-sm ${isDarkMode ? 'text-emerald-200' : 'text-emerald-900'}`}>
                <Shield className={`w-4 h-4 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                <span>BACK-END OPERATIONS (FLEXI &amp; 48H TARGET)</span>
              </div>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                isDarkMode ? 'text-emerald-300 bg-emerald-950/60 border border-emerald-800/50' : 'text-emerald-700 bg-emerald-50'
              }`}>
                {companyConfig.backEndWindowStart} - {companyConfig.backEndWindowEnd}
              </span>
            </div>
            <p className={`text-xs mt-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Flexible office window tracking &ge; {companyConfig.backEndWeeklyHoursThresholdForSatOff}h Mon-Fri for Saturday Week-Off qualification.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-emerald-50/50 border-emerald-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>Headcount</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-white' : 'text-emerald-950'}`}>{backEndMetrics.totalHeadcount}</div>
              </div>
              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-emerald-50/50 border-emerald-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>Avg Hrs/Wk</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-white' : 'text-emerald-950'}`}>{backEndMetrics.avgWeeklyHoursLogged}h</div>
              </div>
              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-emerald-50/50 border-emerald-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>Sat Off Rate</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>{backEndMetrics.saturdayOffQualificationPct}%</div>
              </div>
              <div className={`p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700/80' : 'bg-emerald-50/50 border-emerald-100'}`}>
                <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>Shortfalls</div>
                <div className={`text-lg font-bold mt-0.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>{backEndMetrics.shortfallEmployeesCount}</div>
              </div>
            </div>
          </div>
          <div className={`mt-4 pt-3 border-t flex items-center justify-between text-xs ${isDarkMode ? 'border-slate-800' : 'border-emerald-50'}`}>
            <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Window Compliance: <strong className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}>{backEndMetrics.windowComplianceRate}%</strong></span>
            <button
              type="button"
              onClick={() => onNavigateTab('time-management')}
              className={`font-semibold flex items-center cursor-pointer ${isDarkMode ? 'text-emerald-400 hover:text-emerald-300' : 'text-emerald-700 hover:text-emerald-900'}`}
            >
              Manage Time &amp; Leaves <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
        </div>
      </div>

      {/* GeoTag Biometric Map */}
      <GeoTagDashboard
        punchRecords={punchRecords}
        currentMonth={currentMonth}
        onNavigateTab={onNavigateTab}
      />

      {/* Quick HR Directory Summary Banner */}
      <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 text-xs ${cardBg}`}>
        <div className="flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>Master Register Synced: <strong>{rawRows.length}</strong> employee profiles ready for HR directory and attendance tracking.</span>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('employee')}
          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer transition"
        >
          Open Employee Directory
        </button>
      </div>
    </div>
  );
};
