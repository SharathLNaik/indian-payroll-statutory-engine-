import React, { useState } from 'react';
import {
  Users,
  Building2,
  MapPin,
  Briefcase,
  Layers,
  Award,
  TrendingUp,
  UserPlus,
  UserX,
  PieChart as PieIcon,
  BarChart3,
  Calendar,
  Clock,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { HeadcountAnalyticsData } from '../../types/managementBI';
import { ValidatedRecord } from '../../types/payroll';

interface HeadcountAnalyticsTabProps {
  data: HeadcountAnalyticsData;
  records: ValidatedRecord[];
  onOpenDrillDown: (title: string, subtitle?: string, formula?: string, filteredRecords?: ValidatedRecord[]) => void;
}

export const HeadcountAnalyticsTab: React.FC<HeadcountAnalyticsTabProps> = ({
  data,
  records,
  onOpenDrillDown,
}) => {
  const [activeDimension, setActiveDimension] = useState<
    'department' | 'location' | 'designation' | 'grade' | 'businessUnit' | 'company'
  >('department');

  // Dimension mapping
  const currentDimensionList = {
    department: { list: data.departmentWise, label: 'Department', icon: <Building2 className="w-4 h-4 text-indigo-600" /> },
    location: { list: data.locationWise, label: 'Location', icon: <MapPin className="w-4 h-4 text-cyan-600" /> },
    designation: { list: data.designationWise, label: 'Designation', icon: <Briefcase className="w-4 h-4 text-purple-600" /> },
    grade: { list: data.gradeWise, label: 'Grade', icon: <Award className="w-4 h-4 text-amber-600" /> },
    businessUnit: { list: data.businessUnitWise, label: 'Business Unit', icon: <Layers className="w-4 h-4 text-teal-600" /> },
    company: { list: data.companyWise, label: 'Company / Client', icon: <Building2 className="w-4 h-4 text-blue-600" /> },
  }[activeDimension];

  const maxDimensionCount = Math.max(...currentDimensionList.list.map((d) => d.count), 1);

  // SVG Headcount Trend Chart coordinates
  const trendMax = Math.max(...data.monthWiseTrend.map((m) => m.headcount), 1);
  const chartHeight = 160;
  const chartWidth = 560;
  const paddingX = 40;
  const paddingY = 24;

  const points = data.monthWiseTrend.map((m, idx) => {
    const x = paddingX + (idx / Math.max(1, data.monthWiseTrend.length - 1)) * (chartWidth - paddingX * 2);
    const y = chartHeight - paddingY - (m.headcount / (trendMax * 1.15)) * (chartHeight - paddingY * 2);
    return { x, y, ...m };
  });

  const pathD = points.length > 0
    ? points.reduce((acc, p, idx) => (idx === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`), '')
    : '';

  const areaD = points.length > 0
    ? `${pathD} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`
    : '';

  return (
    <div className="space-y-8">
      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onOpenDrillDown('Current Total Headcount', 'All Active & Registered Workforce', undefined, records)}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Current Headcount</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2 tabular-nums">
            {data.currentHeadcount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {data.probationVsConfirmed.confirmed} Confirmed · {data.probationVsConfirmed.probation} Probation
          </div>
        </div>

        <div
          onClick={() => onOpenDrillDown('New Joiners', 'Joined this month', undefined, records.filter((r) => r.doj && r.doj.includes('2026-09')))}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Month New Joiners</span>
            <UserPlus className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-2 tabular-nums">
            +{data.joiningTrend[data.joiningTrend.length - 1]?.count || 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Joining Velocity On-Track
          </div>
        </div>

        <div
          onClick={() => onOpenDrillDown('Month Exits', 'Resigned or Exited staff', undefined, records.filter((r) => r.dol || r.statusDesc?.toLowerCase().includes('resign')))}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-cyan-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Month Exits / Relieved</span>
            <UserX className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2 tabular-nums">
            {data.exitTrend[data.exitTrend.length - 1]?.count || 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Notice Period &amp; Offboarding
          </div>
        </div>

        <div
          onClick={() => onOpenDrillDown('Net Headcount Movement', 'Joiners minus Exits', undefined, records)}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-purple-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Net Headcount Movement</span>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-700 mt-2 tabular-nums">
            {(data.joiningTrend[data.joiningTrend.length - 1]?.count || 0) - (data.exitTrend[data.exitTrend.length - 1]?.count || 0) >= 0 ? '+' : ''}
            {(data.joiningTrend[data.joiningTrend.length - 1]?.count || 0) - (data.exitTrend[data.exitTrend.length - 1]?.count || 0)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Net Expansion Rate
          </div>
        </div>
      </div>

      {/* ---------------- SECTION: HEADCOUNT TREND & MOVEMENT CHART ---------------- */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              <span>Month-wise Headcount Trend &amp; Movement Trajectory</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Historical workforce evolution across FY 2026-27 with Joiners &amp; Exits
            </p>
          </div>
          <div className="flex items-center space-x-4 text-xs font-semibold">
            <span className="flex items-center space-x-1.5 text-indigo-600">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              <span>Headcount</span>
            </span>
            <span className="flex items-center space-x-1.5 text-emerald-600">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Joiners</span>
            </span>
            <span className="flex items-center space-x-1.5 text-cyan-600">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
              <span>Exits</span>
            </span>
          </div>
        </div>

        {/* SVG Curve Chart */}
        <div className="mt-6 w-full overflow-x-auto">
          <div className="min-w-[600px]">
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-44 overflow-visible">
              <defs>
                <linearGradient id="headcountAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Gridlines */}
              <line x1={paddingX} y1={paddingY} x2={chartWidth - paddingX} y2={paddingY} stroke="#f1f5f9" strokeDasharray="3 3" />
              <line x1={paddingX} y1={chartHeight / 2} x2={chartWidth - paddingX} y2={chartHeight / 2} stroke="#f1f5f9" strokeDasharray="3 3" />
              <line x1={paddingX} y1={chartHeight - paddingY} x2={chartWidth - paddingX} y2={chartHeight - paddingY} stroke="#e2e8f0" />

              {/* Area & Line */}
              {areaD && <path d={areaD} fill="url(#headcountAreaGrad)" />}
              {pathD && <path d={pathD} fill="none" stroke="#4f46e5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}

              {/* Points */}
              {points.map((p, idx) => (
                <g key={idx} className="cursor-pointer group">
                  <circle cx={p.x} cy={p.y} r="4" fill="#ffffff" stroke="#4f46e5" strokeWidth="2.5" />
                  {/* Point Label */}
                  <text x={p.x} y={p.y - 8} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#0f172a">
                    {p.headcount}
                  </text>
                  {/* Month Label */}
                  <text x={p.x} y={chartHeight - 6} textAnchor="middle" fontSize="9" fill="#64748b">
                    {p.month.split(' ')[0].slice(0, 3)}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Data Table */}
        <div className="mt-4 border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 text-[11px] uppercase">
              <tr>
                <th className="px-3 py-2">Month</th>
                <th className="px-3 py-2 text-right">Headcount</th>
                <th className="px-3 py-2 text-right">New Joiners</th>
                <th className="px-3 py-2 text-right">Exits</th>
                <th className="px-3 py-2 text-right">Net Movement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white tabular-nums">
              {data.monthWiseTrend.map((m, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition">
                  <td className="px-3 py-2 font-medium text-slate-900">{m.month}</td>
                  <td className="px-3 py-2 text-right font-bold text-indigo-700">{m.headcount}</td>
                  <td className="px-3 py-2 text-right text-emerald-600">+{m.joiners}</td>
                  <td className="px-3 py-2 text-right text-slate-600 font-medium">{m.exits > 0 ? `-${m.exits}` : 0}</td>
                  <td className="px-3 py-2 text-right font-semibold text-slate-800">
                    {m.net >= 0 ? `+${m.net}` : m.net}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- SECTION: INTERACTIVE DIMENSION BREAKDOWNS ---------------- */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Workforce Distribution by Organizational Hierarchy
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select dimension to inspect department, location, designation, grade, or business unit breakdown
            </p>
          </div>

          {/* Dimension Selector Tabs */}
          <div className="flex items-center space-x-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            {(
              [
                { id: 'department', label: 'Department' },
                { id: 'location', label: 'Location' },
                { id: 'designation', label: 'Designation' },
                { id: 'grade', label: 'Grade' },
                { id: 'businessUnit', label: 'Business Unit' },
                { id: 'company', label: 'Company' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveDimension(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  activeDimension === tab.id
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dimension Breakdown Bars */}
        <div className="mt-6 space-y-3">
          {currentDimensionList.list.map((item, idx) => (
            <div
              key={idx}
              onClick={() => {
                const filterFn = (r: ValidatedRecord) => {
                  if (activeDimension === 'department') return r.department === item.name;
                  if (activeDimension === 'location') return r.location === item.name;
                  if (activeDimension === 'designation') return r.designation === item.name;
                  if (activeDimension === 'grade') return r.grade === item.name;
                  if (activeDimension === 'businessUnit') return (r.businessUnit || 'Technology & Product') === item.name;
                  if (activeDimension === 'company') return r.company === item.name;
                  return true;
                };
                onOpenDrillDown(
                  `${currentDimensionList.label}: ${item.name}`,
                  `${item.count} Employees · ${item.percentage}% of Total`,
                  undefined,
                  records.filter(filterFn)
                );
              }}
              className="p-3 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/20 transition cursor-pointer group"
            >
              <div className="flex items-center justify-between text-xs mb-1.5">
                <div className="flex items-center space-x-2">
                  {currentDimensionList.icon}
                  <span className="font-semibold text-slate-900 group-hover:text-indigo-600 transition">
                    {item.name}
                  </span>
                </div>
                <div className="flex items-center space-x-3 tabular-nums">
                  <span className="font-bold text-slate-900">{item.count} Staff</span>
                  <span className="text-slate-500 font-medium">({item.percentage}%)</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition" />
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(6, (item.count / maxDimensionCount) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ---------------- SECTION: DEMOGRAPHIC, AGE, EXPERIENCE & TENURE BANDS ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Gender & Employment Type */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <PieIcon className="w-4 h-4 text-purple-600" />
              <span>Gender &amp; Employment Category</span>
            </h4>
            <div className="mt-4 space-y-2.5">
              {data.genderWise.map((g, i) => (
                <div key={i} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50">
                  <span className="font-medium text-slate-700">{g.name}</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {g.count} ({g.percentage}%)
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100">
              <h5 className="text-[11px] font-bold text-slate-600 mb-2">Employment Classification</h5>
              <div className="space-y-1.5">
                {data.employmentTypeWise.map((e, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">{e.name}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">{e.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Age Band Distribution */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
            <Clock className="w-4 h-4 text-indigo-600" />
            <span>Age Band Distribution</span>
          </h4>
          <div className="mt-4 space-y-3">
            {data.ageBandWise.map((ab, i) => (
              <div key={i} className="text-xs">
                <div className="flex items-center justify-between text-slate-700 mb-1">
                  <span className="font-medium">{ab.band}</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {ab.count} ({ab.percentage}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{ width: `${Math.max(4, ab.percentage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tenure & Experience Bands */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
            <Award className="w-4 h-4 text-emerald-600" />
            <span>Tenure Band (Company Loyalty)</span>
          </h4>
          <div className="mt-4 space-y-3">
            {data.tenureBandWise.map((tb, i) => (
              <div key={i} className="text-xs">
                <div className="flex items-center justify-between text-slate-700 mb-1">
                  <span className="font-medium">{tb.band}</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {tb.count} ({tb.percentage}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${Math.max(4, tb.percentage)}%` }}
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
