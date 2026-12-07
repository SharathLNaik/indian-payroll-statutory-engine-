import React, { useState } from 'react';
import {
  Clock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  TrendingDown,
  Building2,
  MapPin,
  Users,
  Timer,
  FileQuestion,
  HelpCircle,
  AlertTriangle,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { AttendanceAnalyticsData } from '../../types/managementBI';
import { ValidatedRecord } from '../../types/payroll';

interface AttendanceAnalyticsTabProps {
  data: AttendanceAnalyticsData;
  records: ValidatedRecord[];
  onOpenDrillDown: (title: string, subtitle?: string, formula?: string, filteredRecords?: ValidatedRecord[]) => void;
}

export const AttendanceAnalyticsTab: React.FC<AttendanceAnalyticsTabProps> = ({
  data,
  records,
  onOpenDrillDown,
}) => {
  const [activeExceptionFilter, setActiveExceptionFilter] = useState<
    'all' | 'highAbsent' | 'highLop' | 'missing' | 'overtime' | 'late'
  >('all');

  return (
    <div className="space-y-8">
      {/* ---------------- 1. EXECUTIVE ATTENDANCE KPIS ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() =>
            onOpenDrillDown(
              'Workforce Attendance Rate',
              `${data.presentDays} Present Days + ${data.leaveDays} Approved Leaves out of ${data.workingDays} Scheduled Days`,
              'Attendance % = ([Present Days + Approved Leave Days] / Total Working Days) × 100',
              records
            )
          }
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Overall Attendance %</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-2 tabular-nums">
            {data.attendancePct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Paid Days: {data.paidDays} · Present: {data.presentDays}
          </div>
        </div>

        <div
          onClick={() =>
            onOpenDrillDown(
              'Absenteeism Rate',
              `Total Unscheduled & Absent Days across Workforce: ${data.absentDays} Days`,
              'Absenteeism % = (Absent Days + LOP Days / Total Scheduled Working Days) × 100',
              records.filter((r) => (r.lop || 0) > 0)
            )
          }
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-amber-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Absenteeism %</span>
            <AlertCircle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-600 mt-2 tabular-nums">
            {data.absenteeismPct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Absent Days: {data.absentDays} · LOP Days: {data.lopDays}
          </div>
        </div>

        <div
          onClick={() =>
            onOpenDrillDown(
              'Loss of Pay (LOP) Instances',
              `Total ${data.lopDays} Days with Unpaid Absence Adjustments`,
              'LOP % = (Total LOP Days / Total Working Days) × 100',
              records.filter((r) => (r.lop || 0) > 0)
            )
          }
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-cyan-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Loss of Pay (LOP) %</span>
            <TrendingDown className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2 tabular-nums">
            {data.lopPct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Affects Monthly Wage Deduction
          </div>
        </div>

        <div
          onClick={() =>
            onOpenDrillDown(
              'Overtime Hours Logged',
              `${data.overtimeHours} Cumulative Hours Logged Beyond Standard Shifts`,
              'Total overtime hours computed from biometric device logs & approved vouchers',
              records.filter((r) => r.regularEarnings.overtime > 0)
            )
          }
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Overtime Logged</span>
            <Timer className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-indigo-600 mt-2 tabular-nums">
            {data.overtimeHours} <span className="text-xs font-semibold text-slate-500">hrs</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Statutory OT Compliant
          </div>
        </div>
      </div>

      {/* ---------------- 2. OPERATIONAL PUNCH & SCHEDULE MONITORING ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="font-semibold">Shift Schedule Delays</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {data.lateAttendanceCount} instances
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Punches recorded past standard grace period window
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="font-semibold">Early Shift Concessions</span>
            <Clock className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {data.earlyLeavingCount} instances
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Early check-outs prior to mandated 9-hour shift completion
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="font-semibold">Incomplete Attendance Logs</span>
            <FileQuestion className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {data.missingAttendanceRecordsCount} records
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Single punch recorded; awaiting biometric regularization
          </p>
        </div>
      </div>

      {/* ---------------- 3. OPERATIONAL EXCEPTION DASHBOARD (NEUTRAL TERMS) ---------------- */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <span>Operational Attendance Exception Monitoring</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Review workforce schedule deviations requiring administrative alignment or regularizations
            </p>
          </div>

          <div className="flex items-center space-x-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All Exceptions' },
                { id: 'highAbsent', label: 'Attendance Review' },
                { id: 'highLop', label: 'LOP Wage Impact' },
                { id: 'missing', label: 'Missing Logs' },
                { id: 'overtime', label: 'Extended Hours' },
                { id: 'late', label: 'Schedule Delays' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveExceptionFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  activeExceptionFilter === tab.id
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Exceptions Table */}
        <div className="mt-4 border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 text-[11px] uppercase">
              <tr>
                <th className="px-3 py-2.5">Employee</th>
                <th className="px-3 py-2.5">Department &amp; Location</th>
                <th className="px-3 py-2.5">Operational Exception Category</th>
                <th className="px-3 py-2.5 text-right">Variance Extent</th>
                <th className="px-3 py-2.5">Recommended Administrative Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {/* High Absenteeism Category */}
              {(activeExceptionFilter === 'all' || activeExceptionFilter === 'highAbsent') &&
                data.exceptions.highAbsenteeism.map((item, idx) => (
                  <tr key={`ha_${idx}`} className="hover:bg-slate-50 transition">
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900">{item.employeeName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{item.employeeCode}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-slate-800">{item.department}</div>
                      <div className="text-[10px] text-slate-500">{item.location}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800">
                        Attendance Review Required
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900">
                      {item.absentDays} days ({item.absenteeismPct}%)
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {item.reason}
                    </td>
                  </tr>
                ))}

              {/* High LOP Category */}
              {(activeExceptionFilter === 'all' || activeExceptionFilter === 'highLop') &&
                data.exceptions.highLop.map((item, idx) => (
                  <tr key={`hl_${idx}`} className="hover:bg-slate-50 transition">
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900">{item.employeeName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{item.employeeCode}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-slate-800">{item.department}</div>
                      <div className="text-[10px] text-slate-500">{item.location}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-100 text-cyan-800 border border-cyan-200">
                        Loss of Pay Recorded
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900 font-bold">
                      {item.lopDays} LOP Days (₹{item.deductionAmount.toLocaleString('en-IN')})
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {item.status}
                    </td>
                  </tr>
                ))}

              {/* Missing Attendance Category */}
              {(activeExceptionFilter === 'all' || activeExceptionFilter === 'missing') &&
                data.exceptions.missingAttendance.map((item, idx) => (
                  <tr key={`ma_${idx}`} className="hover:bg-slate-50 transition">
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900">{item.employeeName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{item.employeeCode}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-slate-800">{item.department}</div>
                      <div className="text-[10px] text-slate-500">{item.location}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-800">
                        Incomplete Punch Log
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900">
                      {item.missingInstances} Missing Check-out
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {item.reviewStatus}
                    </td>
                  </tr>
                ))}

              {/* Excessive Overtime Category */}
              {(activeExceptionFilter === 'all' || activeExceptionFilter === 'overtime') &&
                data.exceptions.excessiveOvertime.map((item, idx) => (
                  <tr key={`eo_${idx}`} className="hover:bg-slate-50 transition">
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900">{item.employeeName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{item.employeeCode}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-slate-800">{item.department}</div>
                      <div className="text-[10px] text-slate-500">{item.location}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-800">
                        Extended Work Hours
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-indigo-700 font-bold">
                      {item.otHours} Hours (₹{item.otPayout.toLocaleString('en-IN')})
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      Duty Shift: {item.operationalRole}
                    </td>
                  </tr>
                ))}

              {/* Repeated Late Attendance Category */}
              {(activeExceptionFilter === 'all' || activeExceptionFilter === 'late') &&
                data.exceptions.repeatedLateCheckin.map((item, idx) => (
                  <tr key={`rl_${idx}`} className="hover:bg-slate-50 transition">
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900">{item.employeeName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{item.employeeCode}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-slate-800">{item.department}</div>
                      <div className="text-[10px] text-slate-500">{item.location}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-800">
                        Schedule Delay Observed
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900">
                      {item.lateCount} instances (Avg {item.avgDelayMinutes}m)
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {item.scheduleNote}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- 4. DEPARTMENT & LOCATION ABSENTEEISM BREAKDOWNS ---------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department-wise */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-indigo-600" />
              <span>Department-wise Absenteeism Rate</span>
            </h4>
            <span className="text-[10px] text-slate-500">Benchmark: &lt; 5%</span>
          </div>

          <div className="mt-4 space-y-3">
            {data.departmentWiseAbsenteeism.map((d, i) => (
              <div key={i} className="text-xs">
                <div className="flex items-center justify-between text-slate-700 mb-1">
                  <span className="font-semibold text-slate-900">{d.department}</span>
                  <div className="flex items-center space-x-2 font-mono tabular-nums">
                    <span className="text-slate-500">{d.absentDays} of {d.workingDays} days</span>
                    <span className="font-bold text-amber-700">({d.absenteeismPct}%)</span>
                  </div>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{ width: `${Math.min(100, Math.max(4, d.absenteeismPct * 5))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Location-wise */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-rose-600" />
              <span>Location-wise Absenteeism Rate</span>
            </h4>
            <span className="text-[10px] text-slate-500">Facility Health</span>
          </div>

          <div className="mt-4 space-y-3">
            {data.locationWiseAbsenteeism.map((loc, i) => (
              <div key={i} className="text-xs">
                <div className="flex items-center justify-between text-slate-700 mb-1">
                  <span className="font-semibold text-slate-900">{loc.location}</span>
                  <div className="flex items-center space-x-2 font-mono tabular-nums">
                    <span className="text-slate-500">{loc.absentDays} of {loc.workingDays} days</span>
                    <span className="font-bold text-rose-700">({loc.absenteeismPct}%)</span>
                  </div>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-rose-500 rounded-full"
                    style={{ width: `${Math.min(100, Math.max(4, loc.absenteeismPct * 5))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
