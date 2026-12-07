import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Users,
  Briefcase,
  UserCheck,
  UserX,
  UserPlus,
  DollarSign,
  ShieldAlert,
  ShieldCheck,
  Landmark,
  Receipt,
  FileCheck2,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  Building2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { ExecutiveDashboardData, TrendMetric } from '../../types/managementBI';
import { ValidatedRecord } from '../../types/payroll';

interface ExecutiveDashboardTabProps {
  data: ExecutiveDashboardData;
  records: ValidatedRecord[];
  onOpenDrillDown: (title: string, subtitle?: string, formula?: string, filteredRecords?: ValidatedRecord[]) => void;
}

export const ExecutiveDashboardTab: React.FC<ExecutiveDashboardTabProps> = ({
  data,
  records,
  onOpenDrillDown,
}) => {
  // Helper to render KPI Card
  const renderKpiCard = (
    metric: TrendMetric,
    icon: React.ReactNode,
    colorScheme: 'slate' | 'indigo' | 'emerald' | 'amber' | 'cyan' | 'teal' | 'blue' | 'purple' = 'slate',
    customFilter?: (r: ValidatedRecord) => boolean
  ) => {
    const isUp = metric.trend === 'UP';
    const isDown = metric.trend === 'DOWN';

    const colorClasses = {
      slate: 'border-slate-200 hover:border-slate-300 bg-white dark:bg-[#0F172A] dark:border-slate-800 dark:hover:border-slate-700',
      indigo: 'border-indigo-100 hover:border-indigo-300 bg-indigo-50/30 dark:bg-indigo-950/30 dark:border-indigo-900/50 dark:hover:border-indigo-800/70',
      emerald: 'border-emerald-100 hover:border-emerald-300 bg-emerald-50/30 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:hover:border-emerald-800/70',
      amber: 'border-amber-100 hover:border-amber-300 bg-amber-50/30 dark:bg-amber-950/30 dark:border-amber-900/50 dark:hover:border-amber-800/70',
      cyan: 'border-cyan-100 hover:border-cyan-300 bg-cyan-50/30 dark:bg-cyan-950/30 dark:border-cyan-900/50 dark:hover:border-cyan-800/70',
      teal: 'border-teal-100 hover:border-teal-300 bg-teal-50/30 dark:bg-teal-950/30 dark:border-teal-900/50 dark:hover:border-teal-800/70',
      blue: 'border-blue-100 hover:border-blue-300 bg-blue-50/30 dark:bg-blue-950/30 dark:border-blue-900/50 dark:hover:border-blue-800/70',
      purple: 'border-purple-100 hover:border-purple-300 bg-purple-50/30 dark:bg-purple-950/30 dark:border-purple-900/50 dark:hover:border-purple-800/70',
    }[colorScheme] || 'border-slate-200 hover:border-slate-300 bg-white dark:bg-[#0F172A] dark:border-slate-800';

    const handleClick = () => {
      let filtered = records;
      if (customFilter) {
        filtered = records.filter(customFilter);
      } else if (metric.drillDownFilter) {
        filtered = records.filter(metric.drillDownFilter);
      }
      onOpenDrillDown(
        metric.label,
        `Current: ${metric.isCurrency ? '₹' + metric.currentValue.toLocaleString('en-IN') : metric.currentValue + (metric.suffix || '')} | Previous Month: ${metric.isCurrency ? '₹' + metric.previousValue.toLocaleString('en-IN') : metric.previousValue + (metric.suffix || '')}`,
        metric.formulaNote || `Variance: ${metric.variance >= 0 ? '+' : ''}${metric.isCurrency ? '₹' + metric.variance.toLocaleString('en-IN') : metric.variance} (${metric.variancePct}%)`,
        filtered
      );
    };

    return (
      <div
        onClick={handleClick}
        className={`p-4 rounded-xl border ${colorClasses} shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between group relative`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/70 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">
              {icon}
            </div>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 tracking-tight leading-snug">
              {metric.label}
            </span>
          </div>
          <div className="text-[10px] text-blue-600 dark:text-blue-400 opacity-0 group-hover:opacity-100 transition font-semibold flex items-center">
            Drill-down &rarr;
          </div>
        </div>

        <div className="mt-3">
          <div className="text-xl sm:text-2xl font-black text-slate-900 tabular-nums tracking-tight">
            {metric.isCurrency && '₹'}
            {metric.isCurrency ? metric.currentValue.toLocaleString('en-IN') : metric.currentValue}
            {metric.suffix && <span className="text-xs font-semibold ml-0.5">{metric.suffix}</span>}
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            <span className="tabular-nums">
              Prev: {metric.isCurrency && '₹'}
              {metric.isCurrency ? metric.previousValue.toLocaleString('en-IN') : metric.previousValue}
              {metric.suffix || ''}
            </span>

            <div
              className={`flex items-center space-x-1 px-1.5 py-0.5 rounded-md font-semibold text-[10px] tabular-nums ${
                isUp
                  ? 'text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/60 dark:border dark:border-emerald-800/50'
                  : isDown
                  ? 'text-slate-700 bg-slate-100 border border-slate-200 dark:text-slate-300 dark:bg-slate-800/80 dark:border-slate-700'
                  : 'text-slate-600 bg-slate-100 dark:text-slate-400 dark:bg-slate-800/60'
              }`}
            >
              {isUp && <ArrowUpRight className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />}
              {isDown && <ArrowDownRight className="w-3 h-3 text-slate-500 dark:text-slate-400" />}
              {!isUp && !isDown && <Minus className="w-3 h-3 text-slate-400" />}
              <span>
                {metric.variance >= 0 ? '+' : ''}
                {metric.variancePct}%
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* ---------------- 1. WORKFORCE SECTION ---------------- */}
      <div>
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200">
          <div className="flex items-center space-x-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Workforce &amp; Headcount Velocity
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Click any KPI card to inspect underlying employee records
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {renderKpiCard(data.workforce.totalEmployees, <Users className="w-4 h-4 text-slate-700" />, 'slate')}
          {renderKpiCard(data.workforce.activeEmployees, <UserCheck className="w-4 h-4 text-emerald-600" />, 'emerald')}
          {renderKpiCard(data.workforce.newJoiners, <UserPlus className="w-4 h-4 text-indigo-600" />, 'indigo')}
          {renderKpiCard(data.workforce.exits, <UserX className="w-4 h-4 text-cyan-600" />, 'cyan')}
          {renderKpiCard(data.workforce.netHeadcountChange, <TrendingUp className="w-4 h-4 text-purple-600" />, 'purple')}
          {renderKpiCard(data.workforce.headcountGrowthPct, <TrendingUp className="w-4 h-4 text-indigo-600" />, 'indigo')}
          {renderKpiCard(data.workforce.maleEmployees, <Users className="w-4 h-4 text-blue-600" />, 'slate')}
          {renderKpiCard(data.workforce.femaleEmployees, <Users className="w-4 h-4 text-purple-600" />, 'purple')}
          {renderKpiCard(data.workforce.otherEmployees, <Users className="w-4 h-4 text-teal-600" />, 'slate')}
          {renderKpiCard(data.workforce.permanentEmployees, <Briefcase className="w-4 h-4 text-slate-700" />, 'slate')}
          {renderKpiCard(data.workforce.contractEmployees, <Layers className="w-4 h-4 text-slate-600" />, 'slate')}
          {renderKpiCard(data.workforce.traineesInterns, <Users className="w-4 h-4 text-amber-600" />, 'amber')}
          {renderKpiCard(data.workforce.probationEmployees, <Clock className="w-4 h-4 text-amber-600" />, 'amber')}
          {renderKpiCard(data.workforce.confirmedEmployees, <UserCheck className="w-4 h-4 text-emerald-600" />, 'emerald')}
        </div>
      </div>

      {/* ---------------- 2. PAYROLL SECTION ---------------- */}
      <div>
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200">
          <div className="flex items-center space-x-2">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Payroll Expenditure &amp; Compensation Metrics (₹ INR)
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Full CTC &amp; Employer Cost Allocation
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {renderKpiCard(data.payroll.totalGrossPayroll, <DollarSign className="w-4 h-4 text-emerald-600" />, 'emerald')}
          {renderKpiCard(data.payroll.totalNetPayroll, <Receipt className="w-4 h-4 text-indigo-600" />, 'indigo')}
          {renderKpiCard(data.payroll.totalCTC, <Landmark className="w-4 h-4 text-purple-600" />, 'purple')}
          {renderKpiCard(data.payroll.employerPF, <ShieldCheck className="w-4 h-4 text-blue-600" />, 'slate')}
          {renderKpiCard(data.payroll.employerESI, <ShieldCheck className="w-4 h-4 text-teal-600" />, 'slate')}
          {renderKpiCard(data.payroll.employerLWF, <ShieldCheck className="w-4 h-4 text-slate-600" />, 'slate')}
          {renderKpiCard(data.payroll.totalEmployerCost, <Briefcase className="w-4 h-4 text-slate-700" />, 'slate')}
          {renderKpiCard(data.payroll.averageGrossSalary, <DollarSign className="w-4 h-4 text-slate-700" />, 'slate')}
          {renderKpiCard(data.payroll.averageCTC, <Landmark className="w-4 h-4 text-purple-600" />, 'purple')}
          {renderKpiCard(data.payroll.averageNetSalary, <Receipt className="w-4 h-4 text-emerald-600" />, 'emerald')}
          {renderKpiCard(data.payroll.medianSalary, <DollarSign className="w-4 h-4 text-indigo-600" />, 'indigo')}
          {renderKpiCard(data.payroll.payrollCostPerEmployee, <Users className="w-4 h-4 text-indigo-600" />, 'indigo')}
          {renderKpiCard(data.payroll.momPayrollChangePct, <TrendingUp className="w-4 h-4 text-emerald-600" />, 'emerald')}
          {renderKpiCard(data.payroll.yoyPayrollChangePct, <TrendingUp className="w-4 h-4 text-purple-600" />, 'purple')}
        </div>
      </div>

      {/* ---------------- 3. STATUTORY COMPLIANCE & LIABILITIES ---------------- */}
      <div>
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Statutory Liabilities &amp; Government Filings Oversight
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            EPFO, ESIC, State PT, and TDS Compliance Status
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4 mb-6">
          {renderKpiCard(data.statutory.pfLiability, <ShieldCheck className="w-4 h-4 text-blue-600" />, 'slate')}
          {renderKpiCard(data.statutory.esiLiability, <ShieldCheck className="w-4 h-4 text-teal-600" />, 'slate')}
          {renderKpiCard(data.statutory.ptLiability, <Landmark className="w-4 h-4 text-indigo-600" />, 'indigo')}
          {renderKpiCard(data.statutory.tdsLiability, <Receipt className="w-4 h-4 text-blue-600" />, 'blue')}
          {renderKpiCard(data.statutory.lwfLiability, <Briefcase className="w-4 h-4 text-slate-600" />, 'slate')}
          {renderKpiCard(data.statutory.totalStatutoryLiability, <Landmark className="w-4 h-4 text-emerald-600" />, 'emerald')}
        </div>

        {/* Statutory Compliance Checklist & Challans Status Table */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Challan Status Panel */}
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <FileCheck2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Statutory Challan Issuance Status
                </h3>
              </div>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/60">
                Wage Month Cycle Open
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">EPFO Electronic Challan (ECR)</div>
                  <div className="text-[11px] text-slate-500">Combined Accounts 01, 02, 10, 21, 22</div>
                </div>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {data.statutory.challanStatus.epfoChallan}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">ESIC Monthly Contribution Challan</div>
                  <div className="text-[11px] text-slate-500">Form 5 ESIC Portal Remittance</div>
                </div>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {data.statutory.challanStatus.esicChallan}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">State Professional Tax (PT) Challan</div>
                  <div className="text-[11px] text-slate-500">Karnataka, Maharashtra, Telangana e-Pay</div>
                </div>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {data.statutory.challanStatus.ptChallan}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">TDS ITNS 281 Challan</div>
                  <div className="text-[11px] text-slate-500">Section 192 Salary Income Tax</div>
                </div>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                  {data.statutory.challanStatus.tdsChallan}
                </span>
              </div>
            </div>
          </div>

          {/* Return Filing Status Panel */}
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <Receipt className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Statutory Return &amp; Filing Calendar
                </h3>
              </div>
              <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-950/60 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800/60">
                Due: 15th of Next Month
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">EPFO ECR Monthly Return</div>
                  <div className="text-[11px] text-slate-500">Wage Code 2026 Enhanced ₹25,000 Ceiling</div>
                </div>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {data.statutory.returnFilingStatus.epfoEcr}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">ESIC Monthly Return</div>
                  <div className="text-[11px] text-slate-500">Employee &amp; Employer Share Uploaded</div>
                </div>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {data.statutory.returnFilingStatus.esicMonthly}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">PT Monthly Return (Form 5)</div>
                  <div className="text-[11px] text-slate-500">Commercial Tax Dept Reconciliation</div>
                </div>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {data.statutory.returnFilingStatus.ptReturn}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">Form 24Q Quarterly TDS Return</div>
                  <div className="text-[11px] text-slate-500">Income Tax Dept TRACES Portal</div>
                </div>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {data.statutory.returnFilingStatus.form24QTds}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
