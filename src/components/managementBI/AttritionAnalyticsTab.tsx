import React from 'react';
import {
  UserMinus,
  UserX,
  TrendingDown,
  Clock,
  PieChart as PieIcon,
  HelpCircle,
  Building2,
  MapPin,
  Briefcase,
  Award,
  AlertTriangle,
  HeartCrack,
  CheckCircle2,
  ChevronRight,
  Info,
} from 'lucide-react';
import { AttritionAnalyticsData } from '../../types/managementBI';
import { ValidatedRecord } from '../../types/payroll';

interface AttritionAnalyticsTabProps {
  data: AttritionAnalyticsData;
  records: ValidatedRecord[];
  onOpenDrillDown: (title: string, subtitle?: string, formula?: string, filteredRecords?: ValidatedRecord[]) => void;
}

export const AttritionAnalyticsTab: React.FC<AttritionAnalyticsTabProps> = ({
  data,
  records,
  onOpenDrillDown,
}) => {
  const exitedRecords = records.filter(
    (r) => r.dol || r.statusDesc?.toLowerCase().includes('resign') || r.statusDesc?.toLowerCase().includes('exit')
  );

  return (
    <div className="space-y-8">
      {/* ---------------- SECTION 1: TOP ATTRITION METRICS ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() =>
            onOpenDrillDown(
              'Monthly Exits',
              `${data.monthlyExits} Relieved Staff this Month`,
              data.formulas.monthlyAttrition,
              exitedRecords
            )
          }
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-cyan-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Monthly Exits</span>
            <UserX className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2 tabular-nums">
            {data.monthlyExits}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Monthly Rate: {data.monthlyAttritionPct}%
          </div>
        </div>

        <div
          onClick={() =>
            onOpenDrillDown(
              'Annualized Attrition Rate',
              `Annualized projection based on monthly churn`,
              data.formulas.annualizedAttrition,
              exitedRecords
            )
          }
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-amber-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Annualized Attrition %</span>
            <TrendingDown className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-600 mt-2 tabular-nums">
            {data.annualizedAttritionPct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Quarterly Exits: {data.quarterlyExits} · FY: {data.annualExits}
          </div>
        </div>

        <div
          onClick={() =>
            onOpenDrillDown(
              'Voluntary vs Involuntary Exits',
              `${data.voluntaryExits} Voluntary · ${data.involuntaryExits} Involuntary`,
              'Voluntary = Employee Resignation | Involuntary = Contract Termination/Restructuring',
              exitedRecords
            )
          }
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-purple-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Voluntary vs Involuntary</span>
            <UserMinus className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-700 mt-2 tabular-nums">
            {data.voluntaryExits} / {data.involuntaryExits}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {data.voluntaryExits > 0 ? Math.round((data.voluntaryExits / Math.max(1, data.monthlyExits)) * 100) : 0}% Voluntary
          </div>
        </div>

        <div
          onClick={() =>
            onOpenDrillDown(
              'Average Employee Tenure',
              `Active Workforce: ${data.averageEmployeeTenureMonths} mos | Exited: ${data.averageTenureAtExitMonths} mos`,
              'Average tenure calculated from Date of Joining to Current Period or Date of Leaving',
              records
            )
          }
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Avg Tenure at Exit</span>
            <Clock className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2 tabular-nums">
            {data.averageTenureAtExitMonths} <span className="text-xs font-semibold text-slate-500">months</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Overall Avg Tenure: {data.averageEmployeeTenureMonths} mos
          </div>
        </div>
      </div>

      {/* ---------------- SECTION 2: EARLY & NEW JOINER ATTRITION CALLOUT ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          onClick={() =>
            onOpenDrillDown(
              'New Joiner Attrition (Tenure <= 90 Days)',
              'Staff exited within first 3 months of joining',
              data.formulas.newJoinerAttrition,
              exitedRecords.filter((r) => (r.tenureMonths ?? 12) <= 3)
            )
          }
          className="p-5 rounded-2xl bg-amber-50/50 border border-amber-200 hover:border-amber-300 transition cursor-pointer flex items-start justify-between"
        >
          <div>
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                New Joiner Attrition (&le; 90 Days)
              </span>
            </div>
            <div className="text-3xl font-black text-amber-900 mt-2 tabular-nums">
              {data.newJoinerAttrition} <span className="text-sm font-semibold text-amber-700">({data.newJoinerAttritionPct}%)</span>
            </div>
            <p className="text-xs text-amber-800 mt-1 max-w-sm">
              Critical indicator of onboarding friction, job-profile mismatch, or cultural misalignment.
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-amber-400 mt-2" />
        </div>

        <div
          onClick={() =>
            onOpenDrillDown(
              'Early Attrition (Tenure <= 180 Days / 6 Months)',
              'Staff exited within first 6 months',
              data.formulas.earlyAttrition,
              exitedRecords.filter((r) => (r.tenureMonths ?? 12) <= 6)
            )
          }
          className="p-5 rounded-2xl bg-cyan-50/40 border border-cyan-200 hover:border-cyan-300 transition cursor-pointer flex items-start justify-between"
        >
          <div>
            <div className="flex items-center space-x-2">
              <HeartCrack className="w-4 h-4 text-cyan-600" />
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Early Attrition (&le; 180 Days / 6 Months)
              </span>
            </div>
            <div className="text-3xl font-black text-slate-900 mt-2 tabular-nums">
              {data.earlyAttrition} <span className="text-sm font-semibold text-cyan-700">({data.earlyAttritionPct}%)</span>
            </div>
            <p className="text-xs text-slate-600 mt-1 max-w-sm">
              Measures talent retention health during probation and initial performance gestation.
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-cyan-500 mt-2" />
        </div>
      </div>

      {/* ---------------- SECTION 3: CLEAR FORMULAS CARD ---------------- */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800">
        <div className="flex items-center space-x-2 pb-3 border-b border-slate-800">
          <Info className="w-4 h-4 text-indigo-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-300">
            Standard Mathematical Formulas Used for All Attrition KPIs
          </h3>
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
            <span className="text-indigo-300 font-semibold block mb-1">Monthly Attrition Rate (%):</span>
            <span className="text-slate-200">{data.formulas.monthlyAttrition}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
            <span className="text-indigo-300 font-semibold block mb-1">Annualized Attrition Rate (%):</span>
            <span className="text-slate-200">{data.formulas.annualizedAttrition}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
            <span className="text-indigo-300 font-semibold block mb-1">Period Attrition Rate (%):</span>
            <span className="text-slate-200">{data.formulas.periodAttrition}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
            <span className="text-indigo-300 font-semibold block mb-1">New Joiner Attrition (%):</span>
            <span className="text-slate-200">{data.formulas.newJoinerAttrition}</span>
          </div>
        </div>
      </div>

      {/* ---------------- SECTION 4: DEPARTMENT, LOCATION, GRADE & TENURE ATTRITION ---------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department-wise Attrition */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-indigo-600" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Department-wise Attrition Breakdown
              </h4>
            </div>
            <span className="text-[10px] text-slate-500">Sorted by Attrition Rate</span>
          </div>

          <div className="mt-4 space-y-3">
            {data.departmentWiseAttrition.map((d, i) => (
              <div
                key={i}
                onClick={() =>
                  onOpenDrillDown(
                    `Department Attrition: ${d.department}`,
                    `${d.exits} Exits out of ${d.headcount} Headcount (${d.ratePct}%)`,
                    data.formulas.monthlyAttrition,
                    exitedRecords.filter((r) => r.department === d.department)
                  )
                }
                className="p-3 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/20 transition cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-900">{d.department}</span>
                  <div className="flex items-center space-x-2 tabular-nums">
                    <span className="text-slate-500">{d.exits} exits / {d.headcount} staff</span>
                    <span className={`font-bold px-1.5 py-0.5 rounded-md text-[11px] ${d.ratePct > 0 ? 'bg-slate-100 text-slate-800 border border-slate-200' : 'bg-emerald-50 text-emerald-700'}`}>
                      {d.ratePct}%
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${d.ratePct > 0 ? 'bg-gradient-to-r from-blue-600 to-cyan-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min(100, Math.max(4, d.ratePct * 4))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Exit Reason Analysis */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <PieIcon className="w-4 h-4 text-purple-600" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Exit Reason Analysis (Primary Factors)
              </h4>
            </div>
            <span className="text-[10px] text-slate-500">Exit Interviews</span>
          </div>

          <div className="mt-4 space-y-3">
            {data.exitReasonAnalysis.map((r, i) => (
              <div
                key={i}
                className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <div className="flex items-center space-x-1.5">
                    <span className="font-semibold text-slate-900">{r.reason}</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-sm ${r.type === 'VOLUNTARY' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}`}>
                      {r.type}
                    </span>
                  </div>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {r.count} ({r.percentage}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-purple-600 rounded-full"
                    style={{ width: `${r.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Location, Designation & Grade Attrition Tables */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Location-wise */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2 mb-3">
            <MapPin className="w-4 h-4 text-cyan-600" />
            <span>Location Attrition</span>
          </h4>
          <div className="space-y-2">
            {data.locationWiseAttrition.map((loc, i) => (
              <div key={i} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50">
                <span className="font-medium text-slate-700">{loc.location}</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {loc.exits} ({loc.ratePct}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Grade-wise */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2 mb-3">
            <Award className="w-4 h-4 text-amber-600" />
            <span>Grade-wise Attrition</span>
          </h4>
          <div className="space-y-2">
            {data.gradeWiseAttrition.map((g, i) => (
              <div key={i} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50">
                <span className="font-medium text-slate-700">Grade {g.grade}</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {g.exits} ({g.ratePct}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Tenure-wise */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2 mb-3">
            <Clock className="w-4 h-4 text-emerald-600" />
            <span>Tenure-wise Attrition</span>
          </h4>
          <div className="space-y-2">
            {data.tenureWiseAttrition.map((t, i) => (
              <div key={i} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50">
                <span className="font-medium text-slate-700">{t.tenureBand}</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {t.exits} ({t.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
