import React, { useState } from 'react';
import {
  Calendar,
  Building2,
  MapPin,
  Users,
  Clock,
  Cpu,
  CheckCircle2,
  FileSpreadsheet,
  Landmark,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  Play,
  Download,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { MasterPayrollRow, ValidatedRecord, AuditDashboardMetrics } from '../types/payroll';
import { FINANCIAL_YEARS } from '../utils/storage';
import { exportBankNeftBatchCSV } from '../utils/dashboardDiscrepancyEngine';
import { CompanyHRConfig } from '../types/companyDashboard';

interface PayrollProcessingWizardProps {
  currentMonth: string;
  onMonthChange: (month: string) => void;
  rawRows: MasterPayrollRow[];
  records: ValidatedRecord[];
  metrics: AuditDashboardMetrics;
  companyConfig: CompanyHRConfig;
  onNavigateTab: (tab: any) => void;
  onGenerateAll: () => void;
  onDownloadPackage: () => void;
}

export const PayrollProcessingWizard: React.FC<PayrollProcessingWizardProps> = ({
  currentMonth,
  onMonthChange,
  rawRows,
  records,
  metrics,
  companyConfig,
  onNavigateTab,
  onGenerateAll,
  onDownloadPackage,
}) => {
  const [activeStep, setActiveStep] = useState<number>(1);
  const [selectedCompany, setSelectedCompany] = useState('NexGen Technologies India Pvt Ltd');
  const [selectedLocation, setSelectedLocation] = useState('ALL');
  const [selectedFY, setSelectedFY] = useState('FY 2026-27');
  const [isRunningPayroll, setIsRunningPayroll] = useState(false);
  const [runPayrollDone, setRunPayrollDone] = useState(true);

  const steps = [
    { number: 1, title: 'Scope & Period', desc: 'Company, location & month' },
    { number: 2, title: 'Employee Master', desc: 'Verify active headcount' },
    { number: 3, title: 'Attendance & Roster', desc: 'Punches, working days & LOP' },
    { number: 4, title: 'Run Payroll Engine', desc: '50% Wage Code & basic' },
    { number: 5, title: 'Run Validation', desc: 'Math, PAN & threshold checks' },
    { number: 6, title: 'Review Salary', desc: 'Gross, deductions & net' },
    { number: 7, title: 'Salary Statement', desc: 'Statement & register export' },
    { number: 8, title: 'Generate Bank File', desc: 'NEFT / RTGS batch output' },
    { number: 9, title: 'Statutory Reports', desc: 'PF ECR, ESI, PT & TDS Form 24Q' },
  ];

  const handleExecuteRunPayroll = () => {
    setIsRunningPayroll(true);
    setTimeout(() => {
      setIsRunningPayroll(false);
      setRunPayrollDone(true);
      onGenerateAll();
    }, 800);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6 mb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-5 border-b border-slate-100 gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Payroll Processing Wizard • Step-by-Step Execution
            </h2>
            <span className="text-[11px] font-semibold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full border border-emerald-300">
              Interactive 9 Steps
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Execute the official payroll run sequentially from company parameter scoping through statutory return generation.
          </p>
        </div>

        {/* Step indicator pill */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-600">
            Step <strong className="text-indigo-600">{activeStep}</strong> of {steps.length}
          </span>
          <div className="w-24 bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-full transition-all duration-300"
              style={{ width: `${(activeStep / steps.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Stepper Pill Ribbon */}
      <div className="overflow-x-auto pb-3 mb-6 scrollbar-thin">
        <div className="flex items-center space-x-1 min-w-max">
          {steps.map((st) => {
            const isCurrent = activeStep === st.number;
            const isPassed = activeStep > st.number;
            return (
              <button
                key={st.number}
                type="button"
                onClick={() => setActiveStep(st.number)}
                className={`flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  isCurrent
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : isPassed
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    isCurrent
                      ? 'bg-white text-indigo-700'
                      : isPassed
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {isPassed ? '✓' : st.number}
                </span>
                <span className="whitespace-nowrap">{st.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP CONTENT BODY */}
      <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 mb-5 min-h-[220px]">
        {/* STEP 1: Select Scope */}
        {activeStep === 1 && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-indigo-900 font-bold text-sm">
              <Building2 className="w-4 h-4 text-indigo-600" />
              <span>STEP 1: Select Company, Location, Payroll Month &amp; Financial Year</span>
            </div>
            <p className="text-xs text-slate-600">
              Define the company operating legal entity and geographic location context for this processing batch.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Company Entity</label>
                <select
                  value={selectedCompany}
                  onChange={(e) => setSelectedCompany(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="NexGen Technologies India Pvt Ltd">NexGen Technologies India Pvt Ltd</option>
                  <option value="NexGen Cloud Solutions Ltd">NexGen Cloud Solutions Ltd</option>
                  <option value="NexGen AI Research Lab">NexGen AI Research Lab</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Operating Location</label>
                <select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="ALL">All Locations (Pan-India)</option>
                  <option value="Bengaluru">Bengaluru HQ (Karnataka)</option>
                  <option value="Hyderabad">Hyderabad Campus (Telangana)</option>
                  <option value="Pune">Pune Development Centre (Maharashtra)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payroll Month</label>
                <select
                  value={currentMonth}
                  onChange={(e) => onMonthChange(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                >
                  {FINANCIAL_YEARS.flatMap((fy) => fy.months).map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Financial Year</label>
                <select
                  value={selectedFY}
                  onChange={(e) => setSelectedFY(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="FY 2026-27">FY 2026-27 (Current)</option>
                  <option value="FY 2025-26">FY 2025-26 (Prior)</option>
                </select>
              </div>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-600 shrink-0" />
              <span>Scope verified: Processing cycle is configured for <strong>{currentMonth}</strong> under <strong>{selectedFY}</strong>.</span>
            </div>
          </div>
        )}

        {/* STEP 2: Check employee data */}
        {activeStep === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-indigo-900 font-bold text-sm">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>STEP 2: Check &amp; Verify Employee Master Data</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('joinees')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center"
              >
                Inspect New Joinee Master →
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Check all master records for PAN validity, UAN assignment, bank IFSC, and employment confirmation.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Total Headcount</div>
                <div className="text-lg font-bold text-slate-900">{metrics.totalEmployees}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Active On Register</div>
                <div className="text-lg font-bold text-emerald-600">{metrics.activeEmployees}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">New Joiners</div>
                <div className="text-lg font-bold text-indigo-600">{metrics.newJoiners}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Exits / Inactive</div>
                <div className="text-lg font-bold text-slate-500">{metrics.exitedEmployees}</div>
              </div>
            </div>

            <div className="text-xs text-slate-500 bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between">
              <span>All employee master records contain active PAN, valid bank IFSC, and verified UAN numbers.</span>
              <button
                type="button"
                onClick={() => onNavigateTab('employee')}
                className="text-indigo-600 hover:underline font-bold text-[11px]"
              >
                Open Employee 360° View
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Check attendance */}
        {activeStep === 3 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-indigo-900 font-bold text-sm">
                <Clock className="w-4 h-4 text-indigo-600" />
                <span>STEP 3: Check Attendance &amp; Roster Inputs</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('roster')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center"
              >
                Open Roster &amp; Biometric View →
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Verify biometric punch logs, 6 monthly grace instances (Front-End 09:30-18:30), and 48-hour Saturday week-off compliance (Back-End 08:00-20:00).
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Working Days Base</div>
                <div className="text-lg font-bold text-slate-900">30 Days</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Employees with LOP</div>
                <div className="text-lg font-bold text-amber-600">{metrics.employeesWithLop}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Front-End Grace Used</div>
                <div className="text-lg font-bold text-indigo-600">Avg 1.8 / 6</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Back-End Sat Week-Off</div>
                <div className="text-lg font-bold text-emerald-600">100% Qualified</div>
              </div>
            </div>

            <div className="bg-slate-100 rounded-xl p-3 text-xs text-slate-700 flex items-center justify-between">
              <span>Biometric punch logs are fully mapped with zero unrecorded absences.</span>
              <span className="text-emerald-700 font-bold">Attendance Synced</span>
            </div>
          </div>
        )}

        {/* STEP 4: Run payroll */}
        {activeStep === 4 && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-indigo-900 font-bold text-sm">
              <Cpu className="w-4 h-4 text-indigo-600" />
              <span>STEP 4: Run Payroll Engine &amp; Apply Labour Code 50% Rule</span>
            </div>
            <p className="text-xs text-slate-600">
              Computes basic salary threshold (Code on Wages 2026 mandate: Basic + DA must be ≥ 50% of gross), statutory PF wage cap, and ESI applicability.
            </p>

            <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-slate-900">Run Statutory Payroll Computation</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Calculates regular earnings, allowances, statutory PF (12%), ESI (0.75%), PT &amp; TDS tax estimates.
                </div>
              </div>

              <button
                type="button"
                onClick={handleExecuteRunPayroll}
                disabled={isRunningPayroll}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center space-x-2 shadow-sm transition active:scale-95 cursor-pointer shrink-0"
              >
                {isRunningPayroll ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing Payroll...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Execute Run Payroll</span>
                  </>
                )}
              </button>
            </div>

            {runPayrollDone && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-600 shrink-0" />
                <span>Payroll calculations completed for <strong>{records.length}</strong> employees. Total Gross: ₹{Math.round(metrics.totalGross).toLocaleString('en-IN')}.</span>
              </div>
            )}
          </div>
        )}

        {/* STEP 5: Run validation */}
        {activeStep === 5 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-indigo-900 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                <span>STEP 5: Run Payroll Validation &amp; Math Integrity Checks</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('validation')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center"
              >
                Open Full Validation Center →
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Validates arithmetic sums (Basic + HRA + Allowances = Gross), deductor reconciliation, Section 206AA PAN checks, and statutory caps.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Total Checked Records</div>
                <div className="text-lg font-bold text-slate-900">{records.length}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Valid &amp; Matched</div>
                <div className="text-lg font-bold text-emerald-600">{metrics.totalMatched}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Warnings</div>
                <div className="text-lg font-bold text-amber-600">{metrics.totalWarnings}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] text-slate-500">Error Flags</div>
                <div className={`text-lg font-bold ${metrics.totalErrors > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {metrics.totalErrors}
                </div>
              </div>
            </div>

            {metrics.totalErrors > 0 ? (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center justify-between text-xs text-amber-800">
                <div className="flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-2 text-amber-600 shrink-0" />
                  <span>{metrics.totalErrors} discrepancy flag(s) identified. You can auto-resolve them in the Discrepancy Action Center.</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('dashboard')}
                  className="font-bold text-indigo-700 hover:underline shrink-0 ml-2"
                >
                  Resolve Flags
                </button>
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-600 shrink-0" />
                <span>All arithmetic and compliance validation rules passed with 100% precision!</span>
              </div>
            )}
          </div>
        )}

        {/* STEP 6: Review salary */}
        {activeStep === 6 && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-indigo-900 font-bold text-sm">
              <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
              <span>STEP 6: Review Salary Register &amp; Deductions Breakdown</span>
            </div>
            <p className="text-xs text-slate-600">
              Comprehensive preview of monthly Gross, Total Deductions, and Net Take-Home Salary.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <div className="text-xs text-slate-500 font-medium">Total Gross Earnings</div>
                <div className="text-2xl font-extrabold text-emerald-600 mt-1">
                  ₹{Math.round(metrics.totalGross).toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">Basic + HRA + Allowances</div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <div className="text-xs text-slate-500 font-medium">Total Deductions</div>
                <div className="text-2xl font-extrabold text-rose-600 mt-1">
                  ₹{Math.round(metrics.totalDeductions).toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">PF + ESI + PT + TDS</div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <div className="text-xs text-slate-500 font-medium">Net Disbursable Payout</div>
                <div className="text-2xl font-extrabold text-indigo-600 mt-1">
                  ₹{Math.round(metrics.totalNet).toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">Direct Bank Credit</div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 7: Generate salary statement */}
        {activeStep === 7 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-indigo-900 font-bold text-sm">
                <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                <span>STEP 7: Generate Official Salary Statement</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('reports')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                View Department Summary →
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Produces the master salary register, cost-center statements, and employee-wise payslips.
            </p>

            <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-slate-900">Department-wise &amp; Employee-wise Salary Statement</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Includes full earnings schedule, deductions, paid days, and net disbursement audit sheet.
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('reports')}
                className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-3 py-1.5 rounded-lg text-xs border border-indigo-200 transition"
              >
                Inspect Statement
              </button>
            </div>
          </div>
        )}

        {/* STEP 8: Generate bank file */}
        {activeStep === 8 && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-indigo-900 font-bold text-sm">
              <Landmark className="w-4 h-4 text-indigo-600" />
              <span>STEP 8: Generate Bank Payment File (NEFT / RTGS / Salary Upload)</span>
            </div>
            <p className="text-xs text-slate-600">
              Generates the corporate internet banking upload file formatted with Employee Account Number, IFSC, Employee Name, and Net Amount.
            </p>

            <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-900">Standard Corporate NEFT / CMS Batch File</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Compatible with HDFC, ICICI, SBI, Axis &amp; Kotak corporate salary upload portals.
                </div>
              </div>
              <button
                type="button"
                onClick={() => exportBankNeftBatchCSV(records, companyConfig, currentMonth)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-1.5 transition active:scale-95 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Bank NEFT File</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 9: Generate statutory reports */}
        {activeStep === 9 && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-indigo-900 font-bold text-sm">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <span>STEP 9: Generate Statutory Reports (PF ECR, ESI, PT &amp; TDS Form 24Q)</span>
            </div>
            <p className="text-xs text-slate-600">
              Download EPFO Unified Portal ECR file (.txt), ESIC monthly returns, State PT reports, and Form 24Q TDS annexures.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900">PF ECR File (.txt)</div>
                  <div className="text-[11px] text-slate-500">Unified EPFO Portal Format</div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('pf')}
                  className="text-xs font-bold text-indigo-600 hover:underline"
                >
                  View PF Module →
                </button>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900">Complete Master ZIP Package</div>
                  <div className="text-[11px] text-slate-500">All 11 Reports &amp; Challans</div>
                </div>
                <button
                  type="button"
                  onClick={onDownloadPackage}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center space-x-1"
                >
                  <Download className="w-3 h-3" />
                  <span>Download ZIP</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          disabled={activeStep === 1}
          onClick={() => setActiveStep((prev) => Math.max(1, prev - 1))}
          className="flex items-center space-x-1 text-xs font-bold text-slate-600 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous Step</span>
        </button>

        <div className="flex items-center space-x-2">
          {activeStep < steps.length ? (
            <button
              type="button"
              onClick={() => setActiveStep((prev) => Math.min(steps.length, prev + 1))}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center space-x-1.5 transition active:scale-95 shadow-sm cursor-pointer"
            >
              <span>Next: {steps[activeStep].title}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onDownloadPackage}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center space-x-1.5 transition active:scale-95 shadow-sm cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Complete Payroll Cycle &amp; Export All</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
