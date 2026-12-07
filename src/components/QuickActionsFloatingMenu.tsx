import React, { useState, useEffect, useRef } from 'react';
import {
  Zap,
  X,
  UserPlus,
  RefreshCw,
  FileText,
  Landmark,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  Download,
  Building2,
  Calendar,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  Info,
  CreditCard,
  Hash,
} from 'lucide-react';
import {
  MasterPayrollRow,
  ValidatedRecord,
  AuditDashboardMetrics,
} from '../types/payroll';
import { CompanyHRConfig } from '../types/companyDashboard';
import { exportBankNeftBatchCSV } from '../utils/dashboardDiscrepancyEngine';
import { generateQuickPayrollSummaryPDF } from '../utils/quickPdfGenerator';

export interface QuickActionsFloatingMenuProps {
  currentMonth: string;
  rawRows: MasterPayrollRow[];
  records: ValidatedRecord[];
  metrics: AuditDashboardMetrics;
  cohortMetrics: {
    totalPF: number;
    totalESI: number;
    totalPT: number;
    totalTDS: number;
    totalGross: number;
    totalNet: number;
    totalDeductions: number;
    totalCount: number;
  };
  companyConfig: CompanyHRConfig;
  readinessScore: number;
  criticalBlockersCount: number;
  discrepanciesCount?: number;
  onUpdateRawRows?: (rows: MasterPayrollRow[]) => void;
  onGenerateAll?: () => void;
  onAutoFixAll?: () => void;
}

export const QuickActionsFloatingMenu: React.FC<QuickActionsFloatingMenuProps> = ({
  currentMonth,
  rawRows,
  records,
  metrics,
  cohortMetrics,
  companyConfig,
  readinessScore,
  criticalBlockersCount,
  discrepanciesCount = 0,
  onUpdateRawRows,
  onGenerateAll,
  onAutoFixAll,
}) => {
  // Menu Open / Close State
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Modals & In-Progress States
  const [isAddEmployeeModalOpen, setIsAddEmployeeModalOpen] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Toast Notification state
  const [toastMessage, setToastMessage] = useState<{
    title: string;
    description: string;
    type: 'success' | 'info' | 'error';
  } | null>(null);

  // Auto-dismiss toast after 4 seconds
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Click outside to close floating menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Keyboard escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setIsAddEmployeeModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // --- ADD EMPLOYEE FORM STATE ---
  const defaultNextCode = `EMP0${rawRows.length + 1}`;
  const [formCode, setFormCode] = useState(defaultNextCode);
  const [formName, setFormName] = useState('');
  const [formDept, setFormDept] = useState('Engineering');
  const [formDesignation, setFormDesignation] = useState('Software Engineer');
  const [formGender, setFormGender] = useState('Male');
  const [formDoj, setFormDoj] = useState('2026-09-01');
  const [formGross, setFormGross] = useState<number>(50000);
  const [formPan, setFormPan] = useState('');
  const [formUan, setFormUan] = useState('');
  const [formBank, setFormBank] = useState('HDFC Bank');
  const [formAccountNo, setFormAccountNo] = useState('');
  const [formIfsc, setFormIfsc] = useState('HDFC0000240');
  const [formPtState, setFormPtState] = useState('Karnataka');
  const [formRosterType, setFormRosterType] = useState<'FRONT_END' | 'BACK_END'>('FRONT_END');

  // Auto-calculated Wage Components (50% Basic Salary Rule)
  const basicSalary = Math.round(formGross * 0.5);
  const hra = Math.round(formGross * 0.25);
  const otherAllowance = Math.max(0, formGross - basicSalary - hra);
  const estimatedPf = Math.min(basicSalary, 25000) * 0.12; // 12% on New Labour Code wage ceiling 25k
  const estimatedPt = formGross > 15000 ? 200 : 0;
  const estimatedTds = formGross > 62500 ? Math.round(formGross * 0.05) : 0;
  const estimatedNet = formGross - estimatedPf - estimatedPt - estimatedTds;

  // Reset form when opening modal
  const handleOpenAddEmployee = () => {
    setIsOpen(false);
    setFormCode(`EMP0${rawRows.length + 1}`);
    setFormName('');
    setFormGross(50000);
    setFormPan(`ABCDE${Math.floor(1000 + Math.random() * 9000)}F`);
    setFormUan(`101${Math.floor(100000000 + Math.random() * 900000000)}`);
    setFormAccountNo(`50100${Math.floor(100000000 + Math.random() * 900000000)}`);
    setIsAddEmployeeModalOpen(true);
  };

  // Submit New Employee
  const handleAddEmployeeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formCode.trim()) return;

    const newRow: MasterPayrollRow = {
      Month: currentMonth.split(' ')[0] || 'September',
      Year: currentMonth.split(' ')[1] || 2026,
      Employee_Code: formCode.trim(),
      Employee_Name: formName.trim(),
      Department: formDept,
      Designation: formDesignation,
      Gender: formGender,
      Date_Of_Joining: formDoj,
      Date_of_Birth: '1995-05-15',
      PAN: formPan.trim() || 'ABCDE1234F',
      UAN_No: formUan.trim() || '101928374650',
      Bank_name: formBank,
      Bank_Account_Number: formAccountNo.trim() || '50100492817263',
      IFSCode: formIfsc.trim() || 'HDFC0000240',
      PT_StateName: formPtState,
      Status_Description: 'Active',
      Days_in_Month: 26,
      Days_Worked: 26,
      LOP: 0,
      BASIC_SALARY: basicSalary,
      HOUSE_RENT_ALLOWANCE: hra,
      CONVEYANCE_ALLOWANCE: 0,
      OTHER_ALLOWANCE: otherAllowance,
      Gross_Salary: formGross,
      PF_ded: estimatedPf,
      PT_ded: estimatedPt,
      TDS: estimatedTds,
      Total_Deduction: estimatedPf + estimatedPt + estimatedTds,
      Net_Salary: estimatedNet,
      NET_PAY: estimatedNet,
    };

    if (onUpdateRawRows) {
      onUpdateRawRows([...rawRows, newRow]);
    }

    setIsAddEmployeeModalOpen(false);
    setToastMessage({
      title: 'Employee Enrolled Successfully',
      description: `${newRow.Employee_Name} (${newRow.Employee_Code}) added to ${currentMonth} payroll with 50% basic compliant structure.`,
      type: 'success',
    });
  };

  // Trigger Re-Validation
  const handleTriggerRevalidation = () => {
    setIsOpen(false);
    setIsValidating(true);

    setTimeout(() => {
      if (onGenerateAll) {
        onGenerateAll();
      }
      setIsValidating(false);
      setToastMessage({
        title: 'Re-Validation Complete',
        description: `Verified ${rawRows.length} employee records across 14 statutory checks and roster compliance rules.`,
        type: 'success',
      });
    }, 700);
  };

  // Generate Quick PDF Summary
  const handleGeneratePdf = () => {
    setIsOpen(false);
    setIsGeneratingPdf(true);

    setTimeout(() => {
      try {
        generateQuickPayrollSummaryPDF({
          currentMonth,
          metrics,
          records,
          cohortMetrics,
          companyConfig,
          readinessScore,
          criticalBlockersCount,
        });

        setToastMessage({
          title: 'PDF Summary Downloaded',
          description: `Executive payroll summary for ${currentMonth} has been saved to your downloads folder.`,
          type: 'success',
        });
      } catch (err) {
        setToastMessage({
          title: 'PDF Generation Error',
          description: 'Failed to generate PDF summary report.',
          type: 'error',
        });
      } finally {
        setIsGeneratingPdf(false);
      }
    }, 300);
  };

  // Export NEFT CSV
  const handleExportNeft = () => {
    setIsOpen(false);
    exportBankNeftBatchCSV(records, companyConfig, currentMonth);
    setToastMessage({
      title: 'Bank NEFT Batch Exported',
      description: `Corporate payout file generated for ${records.length} employees with account & IFSC mapping.`,
      type: 'info',
    });
  };

  // Auto-Fix All Discrepancies
  const handleTriggerAutoFix = () => {
    setIsOpen(false);
    if (onAutoFixAll) {
      onAutoFixAll();
      setToastMessage({
        title: 'Auto-Fix Applied',
        description: `All auto-resolvable KYC, wage ratio, and arithmetic discrepancies have been updated.`,
        type: 'success',
      });
    }
  };

  return (
    <>
      {/* 1. FLOATING ACTION SPEED DIAL / MENU (Compact Corner Trigger to Avoid Overlapping Metrics) */}
      <div ref={menuRef} className="fixed bottom-4 right-4 z-40">
        {/* EXPANDED MENU PANEL */}
        {isOpen && (
          <div className="absolute bottom-16 right-0 w-80 bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden mb-2 animate-in fade-in slide-in-from-bottom-3 duration-150">
            {/* Menu Header */}
            <div className="p-3.5 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 bg-indigo-500/30 rounded-lg">
                  <Zap className="w-4 h-4 text-indigo-300" />
                </div>
                <div>
                  <h4 className="text-xs font-bold tracking-tight">Quick Actions</h4>
                  <p className="text-[10px] text-slate-300">Fast tasks without leaving Dashboard</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition"
                aria-label="Close Quick Actions Menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Menu Options List */}
            <div className="p-2 space-y-1 text-xs">
              {/* Option 1: Add New Employee */}
              <button
                onClick={handleOpenAddEmployee}
                className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 transition flex items-start space-x-3 group"
              >
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-900 group-hover:text-indigo-600 transition flex items-center justify-between">
                    <span>Add New Employee</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-indigo-500" />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Enroll employee into active register with 50% basic rule
                  </p>
                </div>
              </button>

              {/* Option 2: Trigger Re-Validation */}
              <button
                onClick={handleTriggerRevalidation}
                disabled={isValidating}
                className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 transition flex items-start space-x-3 group disabled:opacity-50"
              >
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition">
                  <RefreshCw className={`w-4 h-4 ${isValidating ? 'animate-spin' : ''}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-900 group-hover:text-emerald-700 transition flex items-center justify-between">
                    <span>{isValidating ? 'Validating...' : 'Trigger Re-Validation'}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-emerald-500" />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Re-scan all 14 statutory checks &amp; shift tolerances
                  </p>
                </div>
              </button>

              {/* Option 3: Generate Quick PDF Summary */}
              <button
                onClick={handleGeneratePdf}
                disabled={isGeneratingPdf}
                className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 transition flex items-start space-x-3 group disabled:opacity-50"
              >
                <div className="p-2 bg-rose-50 text-rose-600 rounded-lg group-hover:bg-rose-600 group-hover:text-white transition">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-900 group-hover:text-rose-700 transition flex items-center justify-between">
                    <span>{isGeneratingPdf ? 'Creating PDF...' : 'Quick PDF Summary Report'}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-rose-500" />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Download executive audit &amp; statutory remittance summary
                  </p>
                </div>
              </button>

              {/* Option 4: Export Bank NEFT Batch */}
              <button
                onClick={handleExportNeft}
                className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 transition flex items-start space-x-3 group"
              >
                <div className="p-2 bg-amber-50 text-amber-600 rounded-lg group-hover:bg-amber-600 group-hover:text-white transition">
                  <Landmark className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-900 group-hover:text-amber-700 transition flex items-center justify-between">
                    <span>Export Bank NEFT Batch</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-amber-500" />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Download disbursement CSV ready for bank portal
                  </p>
                </div>
              </button>

              {/* Option 5: Auto-Fix All Discrepancies */}
              {discrepanciesCount > 0 && onAutoFixAll && (
                <button
                  onClick={handleTriggerAutoFix}
                  className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 transition flex items-start space-x-3 group border-t border-slate-100"
                >
                  <div className="p-2 bg-violet-50 text-violet-600 rounded-lg group-hover:bg-violet-600 group-hover:text-white transition">
                    <Wrench className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-900 group-hover:text-violet-700 transition flex items-center justify-between">
                      <span>Auto-Fix Discrepancies</span>
                      <span className="text-[10px] font-bold text-violet-700 bg-violet-50 px-1.5 py-0.5 rounded-md">
                        {discrepanciesCount}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      Resolve auto-fixable KYC and wage anomalies
                    </p>
                  </div>
                </button>
              )}
            </div>

            {/* Quick Footer Info */}
            <div className="px-3.5 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Cycle: {currentMonth}</span>
              <span className="font-semibold text-slate-700">{rawRows.length} Total Records</span>
            </div>
          </div>
        )}

        {/* FLOATING ACTION TRIGGER BUTTON */}
        <button
          onClick={() => setIsOpen((prev) => !prev)}
          title={isOpen ? 'Close Quick Actions' : 'Quick Actions (Add employee, Validate, PDF, NEFT)'}
          className={`group flex items-center rounded-full font-bold shadow-xl transition-all duration-200 cursor-pointer ${
            isOpen
              ? 'space-x-2 px-3.5 py-2.5 bg-slate-900 text-white hover:bg-slate-800 border border-slate-700'
              : 'p-2.5 hover:px-3.5 hover:space-x-2 bg-indigo-600/95 hover:bg-indigo-600 text-white hover:shadow-indigo-500/25 border border-indigo-400/30 backdrop-blur-xs'
          }`}
          aria-expanded={isOpen}
          aria-label="Open Quick Actions floating menu"
        >
          {isOpen ? (
            <>
              <X className="w-4 h-4 text-slate-300" />
              <span className="text-xs tracking-wide">Close</span>
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 text-indigo-100 fill-indigo-200 shrink-0" />
              <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-[110px] transition-all duration-200 text-xs tracking-wide">
                Quick Actions
              </span>
            </>
          )}
        </button>
      </div>

      {/* 2. QUICK ADD EMPLOYEE MODAL (NO NAVIGATION AWAY) */}
      {isAddEmployeeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-8">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-2xs">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Quick Add Employee to Active Payroll
                  </h3>
                  <p className="text-xs text-slate-500">
                    Enrolls employee into {currentMonth} register with Code on Wages compliance
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEmployeeModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleAddEmployeeSubmit}>
              <div className="p-5 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
                {/* Code on Wages 50% Rule Banner */}
                <div className="bg-indigo-50/60 p-3 rounded-xl border border-indigo-100/70 flex items-start space-x-2.5 text-xs text-indigo-900">
                  <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Code on Wages 2026 Auto-Calculated: </span>
                    Basic Salary is dynamically locked to 50% of Total Gross CTC (₹{basicSalary.toLocaleString('en-IN')}) to prevent wage ratio penalties.
                  </div>
                </div>

                {/* Section A: Basic Info */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Employee Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={formCode}
                      onChange={(e) => setFormCode(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Employee Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Kulkarni"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* Section B: Department, Designation & Gender */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Department *
                    </label>
                    <select
                      value={formDept}
                      onChange={(e) => setFormDept(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-indigo-500 font-medium"
                    >
                      <option value="Engineering">Engineering</option>
                      <option value="Operations">Operations</option>
                      <option value="Customer Support">Customer Support</option>
                      <option value="Sales">Sales</option>
                      <option value="Marketing">Marketing</option>
                      <option value="Human Resources">Human Resources</option>
                      <option value="Finance">Finance</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Designation
                    </label>
                    <input
                      type="text"
                      value={formDesignation}
                      onChange={(e) => setFormDesignation(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Gender
                    </label>
                    <select
                      value={formGender}
                      onChange={(e) => setFormGender(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-indigo-500"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                {/* Section C: Gross Salary & Component Breakdown */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-800">
                      Monthly Gross CTC (INR) *
                    </label>
                    <span className="text-[11px] text-indigo-700 font-semibold">
                      ₹{formGross.toLocaleString('en-IN')} / month
                    </span>
                  </div>
                  <input
                    type="range"
                    min="18000"
                    max="250000"
                    step="1000"
                    value={formGross}
                    onChange={(e) => setFormGross(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />

                  {/* Component Breakdown Pills */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/60 text-[11px]">
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <div className="text-slate-500">Basic Pay (50%)</div>
                      <div className="font-bold text-slate-900 mt-0.5">
                        ₹{basicSalary.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <div className="text-slate-500">HRA (25%)</div>
                      <div className="font-bold text-slate-900 mt-0.5">
                        ₹{hra.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <div className="text-slate-500">Special Allow (25%)</div>
                      <div className="font-bold text-slate-900 mt-0.5">
                        ₹{otherAllowance.toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>

                  {/* Estimated Deductions */}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span>
                      Est. PF: <strong>₹{estimatedPf}</strong> · Est. PT: <strong>₹{estimatedPt}</strong>
                    </span>
                    <span className="text-indigo-950 font-bold">
                      Est. Net Pay: ₹{estimatedNet.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Section D: PAN, UAN & PT State */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      PAN Number
                    </label>
                    <input
                      type="text"
                      maxLength={10}
                      value={formPan}
                      onChange={(e) => setFormPan(e.target.value.toUpperCase())}
                      placeholder="ABCDE1234F"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-mono font-medium text-slate-900 focus:outline-hidden focus:border-indigo-500 uppercase"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      UAN (EPFO)
                    </label>
                    <input
                      type="text"
                      maxLength={12}
                      value={formUan}
                      onChange={(e) => setFormUan(e.target.value)}
                      placeholder="101928374650"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      PT State
                    </label>
                    <select
                      value={formPtState}
                      onChange={(e) => setFormPtState(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-indigo-500"
                    >
                      <option value="Karnataka">Karnataka</option>
                      <option value="Maharashtra">Maharashtra</option>
                      <option value="Telangana">Telangana</option>
                      <option value="Delhi">Delhi (No PT)</option>
                    </select>
                  </div>
                </div>

                {/* Section E: Banking & Roster Type */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={formBank}
                      onChange={(e) => setFormBank(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Bank Account No
                    </label>
                    <input
                      type="text"
                      value={formAccountNo}
                      onChange={(e) => setFormAccountNo(e.target.value)}
                      placeholder="50100492817263"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Roster Cohort
                    </label>
                    <select
                      value={formRosterType}
                      onChange={(e) => setFormRosterType(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-indigo-500"
                    >
                      <option value="FRONT_END">Front-End (Fixed Shift)</option>
                      <option value="BACK_END">Back-End (Flexi Window)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsAddEmployeeModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 mr-1.5" />
                  Add Employee to Active Payroll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. IN-PLACE VALIDATION SCANNING OVERLAY */}
      {isValidating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xl max-w-sm w-full text-center space-y-3 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-emerald-50 border-2 border-emerald-500 flex items-center justify-center mx-auto text-emerald-600 animate-spin">
              <RefreshCw className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Re-Validating Active Payroll
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Auditing {rawRows.length} records across 14 statutory checks, EPF wage ceiling, ESIC caps, TDS Section 192, and roster tolerances...
            </p>
          </div>
        </div>
      )}

      {/* 4. TOAST NOTIFICATION BANNER */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 max-w-md bg-slate-900 text-white p-4 rounded-xl shadow-2xl border border-slate-800 animate-in slide-in-from-top-4 duration-200 flex items-start space-x-3">
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          ) : toastMessage.type === 'error' ? (
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
          )}

          <div className="flex-1 min-w-0">
            <h5 className="text-xs font-bold text-white">{toastMessage.title}</h5>
            <p className="text-xs text-slate-300 mt-0.5 leading-snug">{toastMessage.description}</p>
          </div>

          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
};
