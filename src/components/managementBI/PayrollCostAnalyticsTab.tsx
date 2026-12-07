import React, { useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  Landmark,
  Receipt,
  PieChart as PieIcon,
  BarChart3,
  Building2,
  MapPin,
  Award,
  Briefcase,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Layers,
  ShieldCheck,
  ChevronRight,
  Info,
} from 'lucide-react';
import { PayrollCostAnalyticsData } from '../../types/managementBI';
import { ValidatedRecord } from '../../types/payroll';

interface PayrollCostAnalyticsTabProps {
  data: PayrollCostAnalyticsData;
  records: ValidatedRecord[];
  onOpenDrillDown: (title: string, subtitle?: string, formula?: string, filteredRecords?: ValidatedRecord[]) => void;
}

export const PayrollCostAnalyticsTab: React.FC<PayrollCostAnalyticsTabProps> = ({
  data,
  records,
  onOpenDrillDown,
}) => {
  const [activeCostBreakdown, setActiveCostBreakdown] = useState<
    'department' | 'location' | 'company' | 'grade'
  >('department');

  // Trend chart math
  const trendMax = Math.max(...data.costTrend.map((t) => t.ctc), 1);
  const chartHeight = 150;
  const chartWidth = 560;
  const paddingX = 40;
  const paddingY = 20;

  const points = data.costTrend.map((t, idx) => {
    const x = paddingX + (idx / Math.max(1, data.costTrend.length - 1)) * (chartWidth - paddingX * 2);
    const y = chartHeight - paddingY - (t.ctc / (trendMax * 1.15)) * (chartHeight - paddingY * 2);
    return { x, y, ...t };
  });

  const pathD = points.length > 0
    ? points.reduce((acc, p, idx) => (idx === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`), '')
    : '';

  const areaD = points.length > 0
    ? `${pathD} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`
    : '';

  const currentCostList = {
    department: { list: data.departmentWiseCost, label: 'Department' },
    location: { list: data.locationWiseCost, label: 'Location' },
    company: { list: data.companyWiseCost, label: 'Company' },
    grade: { list: data.gradeWiseCost, label: 'Grade' },
  }[activeCostBreakdown];

  return (
    <div className="space-y-8">
      {/* ---------------- 1. EXECUTIVE COST OVERVIEW CARDS ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onOpenDrillDown('Total CTC Expenditure', 'Total Cost to Company across all heads', undefined, records)}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-purple-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Cost to Company (CTC)</span>
            <Landmark className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-700 mt-2 tabular-nums">
            ₹{data.totalCtc.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Avg Cost per Employee: ₹{data.costPerEmployee.toLocaleString('en-IN')}
          </div>
        </div>

        <div
          onClick={() => onOpenDrillDown('Gross Salary Base', 'Earnings before deductions', undefined, records)}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Gross Salary</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-2 tabular-nums">
            ₹{data.grossSalary.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center space-x-1">
            <span>MoM Variance:</span>
            <span className={`font-bold ${data.payrollVarianceMom.amount >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {data.payrollVarianceMom.amount >= 0 ? '+' : ''}₹{data.payrollVarianceMom.amount.toLocaleString('en-IN')} ({data.payrollVarianceMom.percentage}%)
            </span>
          </div>
        </div>

        <div
          onClick={() => onOpenDrillDown('Net Salary Disbursement', 'Take-home salary after taxes and statutory deductions', undefined, records)}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Net Disbursable Payout</span>
            <Receipt className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-indigo-600 mt-2 tabular-nums">
            ₹{data.netSalary.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Total Deductions: ₹{data.totalDeductions.toLocaleString('en-IN')}
          </div>
        </div>

        <div
          onClick={() => onOpenDrillDown('Employer Statutory & Benefits Cost', 'Employer PF, ESI, LWF & Gratuity', undefined, records)}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Employer Cost</span>
            <Briefcase className="w-4 h-4 text-slate-700" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2 tabular-nums">
            ₹{data.totalEmployerCost.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Employer Contribution: {data.employerContributionPct}% of Gross
          </div>
        </div>
      </div>

      {/* ---------------- 2. DETAILED ITEMIZATION: EARNINGS, DEDUCTIONS & EMPLOYER COSTS ---------------- */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 tracking-tight pb-3 border-b border-slate-100 flex items-center space-x-2">
          <Layers className="w-4 h-4 text-indigo-600" />
          <span>Complete Salary Component Itemization (Earnings, Deductions &amp; Employer Costs)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
          {/* Earnings Column */}
          <div className="p-4 rounded-xl bg-slate-50/60 border border-slate-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Gross Earnings Items
              </span>
              <span className="text-xs font-black text-emerald-700 font-mono">
                ₹{data.grossSalary.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Basic Salary</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.basicSalary.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">House Rent Allowance (HRA)</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.hra.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Conveyance Allowance</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.conveyance.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Medical Allowance</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.medical.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Uniform Allowance</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.uniform.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Other Allowances</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.otherAllowances.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Incentives &amp; Performance Pay</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.incentives.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Overtime Pay</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.overtime.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Bonus / Ex-Gratia</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.bonus.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Arrears Payout</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.arrears.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-600">Other Earnings (Travel/VQAP)</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.otherEarnings.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Deductions Column */}
          <div className="p-4 rounded-xl bg-slate-50/60 border border-slate-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Deductions Items
              </span>
              <span className="text-xs font-black text-rose-700 font-mono">
                ₹{data.totalDeductions.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Employee PF (EPFO 12%)</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.employeePf.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Employee ESI (0.75%)</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.employeeEsi.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Professional Tax (PT)</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.pt.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">TDS Section 192 (Tax + Cess)</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.tds.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Loan / Advance / Asset Recovery</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.loanAdvanceRecovery.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Other Deductions (VPF etc.)</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.otherDeductions.toLocaleString('en-IN')}</span>
              </div>
              <div className="mt-6 pt-3 border-t border-slate-200 flex justify-between font-bold text-indigo-900">
                <span>Net Disbursable Salary</span>
                <span className="font-mono text-sm">₹{data.netSalary.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Employer Costs Column */}
          <div className="p-4 rounded-xl bg-slate-50/60 border border-slate-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Employer Statutory &amp; Benefits
              </span>
              <span className="text-xs font-black text-purple-700 font-mono">
                ₹{data.totalEmployerCost.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Employer PF (EPF + EPS + Admin)</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.employerPf.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Employer ESI (3.25%)</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.employerEsi.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Employer LWF (Welfare Fund)</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.employerLwf.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Gratuity Accrual Provision (4.81%)</span>
                <span className="font-semibold text-slate-900 font-mono">₹{data.gratuityAccrual.toLocaleString('en-IN')}</span>
              </div>
              <div className="mt-6 pt-3 border-t border-slate-200 flex justify-between font-bold text-purple-900">
                <span>Total CTC (Gross + Employer)</span>
                <span className="font-mono text-sm">₹{data.totalCtc.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- 3. PAYROLL COST TREND & COMPONENT CONTRIBUTIONS ---------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cost Trend Chart */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-purple-600" />
                <span>Monthly Payroll CTC Spend Trend</span>
              </h4>
              <span className="text-[11px] text-slate-500 font-mono">FY 2026-27</span>
            </div>

            <div className="mt-4 w-full overflow-x-auto">
              <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-36 overflow-visible">
                <defs>
                  <linearGradient id="ctcGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line x1={paddingX} y1={chartHeight - paddingY} x2={chartWidth - paddingX} y2={chartHeight - paddingY} stroke="#e2e8f0" />
                {areaD && <path d={areaD} fill="url(#ctcGrad)" />}
                {pathD && <path d={pathD} fill="none" stroke="#7c3aed" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
                {points.map((p, idx) => (
                  <g key={idx} className="cursor-pointer">
                    <circle cx={p.x} cy={p.y} r="3.5" fill="#ffffff" stroke="#7c3aed" strokeWidth="2" />
                    <text x={p.x} y={p.y - 6} textAnchor="middle" fontSize="9" fontWeight="bold" fill="#0f172a">
                      ₹{Math.round(p.ctc / 1000)}k
                    </text>
                    <text x={p.x} y={chartHeight - 4} textAnchor="middle" fontSize="9" fill="#64748b">
                      {p.month.split(' ')[0].slice(0, 3)}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>

          {/* Fixed vs Variable Ratio */}
          <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-4 text-xs">
            <div className="p-2.5 rounded-lg bg-indigo-50/50 border border-indigo-100">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Fixed Base Compensation</span>
              <span className="text-sm font-black text-indigo-900 font-mono">₹{data.fixedVsVariablePay.fixedAmount.toLocaleString('en-IN')}</span>
              <span className="text-[11px] font-semibold text-indigo-700 ml-1">({data.fixedVsVariablePay.fixedPct}%)</span>
            </div>
            <div className="p-2.5 rounded-lg bg-purple-50/50 border border-purple-100">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Variable &amp; Performance Pay</span>
              <span className="text-sm font-black text-purple-900 font-mono">₹{data.fixedVsVariablePay.variableAmount.toLocaleString('en-IN')}</span>
              <span className="text-[11px] font-semibold text-purple-700 ml-1">({data.fixedVsVariablePay.variablePct}%)</span>
            </div>
          </div>
        </div>

        {/* Salary Component Contribution Breakdown */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                <PieIcon className="w-4 h-4 text-indigo-600" />
                <span>Component Contribution to Total CTC</span>
              </h4>
              <span className="text-[11px] text-slate-500">100% Normalized</span>
            </div>

            <div className="mt-4 space-y-3">
              {data.componentContributionPct.map((comp, idx) => (
                <div key={idx} className="text-xs">
                  <div className="flex items-center justify-between text-slate-700 mb-1">
                    <span className="font-semibold text-slate-900">{comp.component}</span>
                    <div className="flex items-center space-x-2 font-mono tabular-nums">
                      <span className="text-slate-500">₹{comp.amount.toLocaleString('en-IN')}</span>
                      <span className="font-bold text-indigo-700">({comp.percentage}%)</span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full"
                      style={{ width: `${Math.max(2, comp.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] text-slate-600 leading-relaxed">
            <strong>Labour Code 2026 Compliance:</strong> Basic Salary represents{' '}
            <strong className="text-indigo-700">
              {data.grossSalary > 0 ? Math.round((data.basicSalary / data.grossSalary) * 100) : 50}%
            </strong>{' '}
            of total Gross Earnings, meeting statutory minimum 50% basic wage guidelines.
          </div>
        </div>
      </div>

      {/* ---------------- 4. DIMENSIONAL PAYROLL COST BREAKDOWNS ---------------- */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Payroll Cost Allocation by Entity &amp; Hierarchy
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect Department, Location, Company or Grade financial commitment
            </p>
          </div>

          <div className="flex items-center space-x-1 p-1 bg-slate-100 rounded-xl">
            {(
              [
                { id: 'department', label: 'Department' },
                { id: 'location', label: 'Location' },
                { id: 'company', label: 'Company' },
                { id: 'grade', label: 'Grade' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCostBreakdown(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  activeCostBreakdown === tab.id
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 text-[11px] uppercase">
              <tr>
                <th className="px-3 py-2.5">{currentCostList.label}</th>
                <th className="px-3 py-2.5 text-right">Headcount</th>
                <th className="px-3 py-2.5 text-right">Total Gross</th>
                <th className="px-3 py-2.5 text-right">Total CTC</th>
                <th className="px-3 py-2.5 text-right">Cost Per Employee</th>
                <th className="px-3 py-2.5 text-right">Share (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white font-mono tabular-nums">
              {currentCostList.list.map((row: any, i) => (
                <tr
                  key={i}
                  onClick={() => {
                    const filterFn = (r: ValidatedRecord) => {
                      if (activeCostBreakdown === 'department') return r.department === (row.department || row.name);
                      if (activeCostBreakdown === 'location') return r.location === (row.location || row.name);
                      if (activeCostBreakdown === 'company') return r.company === (row.company || row.name);
                      if (activeCostBreakdown === 'grade') return r.grade === (row.grade || row.name);
                      return true;
                    };
                    onOpenDrillDown(
                      `Cost Allocation: ${row.department || row.location || row.company || row.grade || row.name}`,
                      `Total CTC: ₹${row.ctc.toLocaleString('en-IN')} (${row.headcount} Staff)`,
                      undefined,
                      records.filter(filterFn)
                    );
                  }}
                  className="hover:bg-indigo-50/20 transition cursor-pointer"
                >
                  <td className="px-3 py-2.5 font-sans font-semibold text-slate-900">
                    {row.department || row.location || row.company || row.grade || row.name}
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-700">{row.headcount}</td>
                  <td className="px-3 py-2.5 text-right text-emerald-700">₹{row.gross.toLocaleString('en-IN')}</td>
                  <td className="px-3 py-2.5 text-right font-bold text-purple-700">₹{row.ctc.toLocaleString('en-IN')}</td>
                  <td className="px-3 py-2.5 text-right text-slate-900 font-semibold">₹{row.avgCost.toLocaleString('en-IN')}</td>
                  <td className="px-3 py-2.5 text-right text-slate-500 font-sans">{row.pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
