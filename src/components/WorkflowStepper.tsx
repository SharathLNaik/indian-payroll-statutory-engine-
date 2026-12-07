import React from 'react';
import {
  Calendar,
  UploadCloud,
  CheckCircle,
  FileText,
  Scale,
  DownloadCloud,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { ReportsDropdown } from './ReportsDropdown';
import {
  AuditDashboardMetrics,
  ReconciliationItem,
  ValidatedRecord,
} from '../types/payroll';
import { useRedTheme } from '../context/RedThemeContext';
import { FINANCIAL_YEARS } from '../utils/storage';

export type WorkflowStepId =
  | 'select-month'
  | 'upload'
  | 'validate'
  | 'generate'
  | 'reconciliation'
  | 'download';

interface WorkflowStepperProps {
  currentStep: WorkflowStepId;
  onSelectStep: (step: WorkflowStepId) => void;
  selectedMonth: string;
  onMonthChange?: (month: string) => void;
  hasUploaded: boolean;
  hasValidated: boolean;
  hasGenerated: boolean;
  hasErrors: boolean;
  onGenerateAll: () => void;
  onDownloadPackage: () => void;
  records?: ValidatedRecord[];
  reconciliations?: ReconciliationItem[];
  metrics?: AuditDashboardMetrics;
  deptSummary?: Record<string, any>[];
}

export const WorkflowStepper: React.FC<WorkflowStepperProps> = ({
  currentStep,
  onSelectStep,
  selectedMonth,
  onMonthChange,
  hasUploaded,
  hasValidated,
  hasGenerated,
  hasErrors,
  onGenerateAll,
  onDownloadPackage,
  records = [],
  reconciliations = [],
  metrics,
  deptSummary = [],
}) => {
  const { themeConfig, isDarkMode } = useRedTheme();
  const steps: {
    id: WorkflowStepId;
    stepNumber: number;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    isCompleted: boolean;
    isActive: boolean;
    isClickable: boolean;
  }[] = [
    {
      id: 'select-month',
      stepNumber: 1,
      title: 'SELECT MONTH',
      subtitle: selectedMonth,
      icon: <Calendar className="w-4 h-4" />,
      isCompleted: true,
      isActive: currentStep === 'select-month',
      isClickable: true,
    },
    {
      id: 'upload',
      stepNumber: 2,
      title: 'UPLOAD REGISTER',
      subtitle: hasUploaded ? 'Master file uploaded' : 'Pending upload',
      icon: <UploadCloud className="w-4 h-4" />,
      isCompleted: hasUploaded,
      isActive: currentStep === 'upload',
      isClickable: true,
    },
    {
      id: 'validate',
      stepNumber: 3,
      title: 'VALIDATE PAYROLL',
      subtitle: hasValidated
        ? hasErrors
          ? 'Flags detected'
          : 'All checks passed'
        : 'Integrity & math',
      icon: <CheckCircle className="w-4 h-4" />,
      isCompleted: hasValidated,
      isActive: currentStep === 'validate',
      isClickable: hasUploaded,
    },
    {
      id: 'generate',
      stepNumber: 4,
      title: 'GENERATE ALL',
      subtitle: hasGenerated ? 'PF/ESI/PT/TDS derived' : 'One-click reports',
      icon: <FileText className="w-4 h-4" />,
      isCompleted: hasGenerated,
      isActive: currentStep === 'generate',
      isClickable: hasUploaded,
    },
    {
      id: 'reconciliation',
      stepNumber: 5,
      title: 'RECONCILIATION',
      subtitle: hasValidated ? 'Register vs System' : 'Side-by-side audit',
      icon: <Scale className="w-4 h-4" />,
      isCompleted: hasGenerated,
      isActive: currentStep === 'reconciliation',
      isClickable: hasUploaded,
    },
    {
      id: 'download',
      stepNumber: 6,
      title: 'DOWNLOAD ALL',
      subtitle: 'Complete ZIP Package',
      icon: <DownloadCloud className="w-4 h-4" />,
      isCompleted: false,
      isActive: currentStep === 'download',
      isClickable: hasUploaded,
    },
  ];

  return (
    <div className={`${isDarkMode ? 'bg-[#0B132B]/95 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-200 text-slate-800'} border-b py-3 px-4 sm:px-6 lg:px-8 shadow-xs backdrop-blur-md transition-colors duration-200`}>
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          {/* Visual Step Indicator (Spacious, un-congested with dedicated min-widths) */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 flex-1">
            {steps.map((step, idx) => {
              const isCurrent = step.isActive;
              const isDone = step.isCompleted;

              return (
                <React.Fragment key={step.id}>
                  {step.id === 'select-month' && onMonthChange ? (
                    <div
                      className={`relative flex items-center p-2.5 rounded-xl transition-all text-left shrink-0 min-w-[210px] ${
                        isCurrent
                          ? isDarkMode
                            ? 'bg-indigo-950/50 border-2 border-indigo-400 shadow-md ring-2 ring-indigo-500/20'
                            : 'bg-blue-50/90 border-2 border-indigo-500 shadow-xs ring-2 ring-indigo-200/60'
                          : isDarkMode
                            ? 'bg-slate-900/80 hover:bg-slate-800/80 border border-slate-700 shadow-xs'
                            : 'hover:bg-slate-50 border border-slate-200 bg-white shadow-2xs'
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold mr-2.5 shrink-0 transition ${
                          isCurrent
                            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-900/30'
                            : isDarkMode
                              ? 'bg-emerald-900/40 text-emerald-300 font-bold border border-emerald-700'
                              : 'bg-emerald-100 text-emerald-800 font-bold border border-emerald-300'
                        }`}
                      >
                        1
                      </div>
                      <div className="min-w-0 pr-1 flex-1">
                        <div className="flex items-center space-x-1 whitespace-nowrap mb-0.5">
                          <span className={`text-[10px] font-extrabold uppercase tracking-wider ${
                            isDarkMode ? 'text-indigo-300' : 'text-indigo-950'
                          }`}>
                            1. SELECT MONTH
                          </span>
                          <span className="text-[9px] font-mono text-indigo-500 font-bold">▼</span>
                        </div>
                        <select
                          aria-label="Select Target Payroll Month"
                          value={selectedMonth}
                          onChange={(e) => {
                            onMonthChange(e.target.value);
                            onSelectStep('select-month');
                          }}
                          className={`w-full text-xs font-bold bg-transparent cursor-pointer focus:outline-none pr-1 truncate ${
                            isDarkMode ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          {FINANCIAL_YEARS.map((fy) => (
                            <optgroup key={fy.label} label={fy.label} className={isDarkMode ? 'font-bold text-slate-300 bg-slate-900' : 'font-bold text-slate-800 bg-white'}>
                              {fy.months.map((m) => (
                                <option key={m} value={m} className={isDarkMode ? 'font-medium text-white bg-slate-900' : 'font-medium text-slate-900 bg-white'}>
                                  {m}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => step.isClickable && onSelectStep(step.id)}
                      disabled={!step.isClickable}
                      className={`flex items-center p-2.5 rounded-xl transition-all text-left group shrink-0 min-w-[155px] ${
                        isCurrent
                          ? isDarkMode
                            ? 'bg-blue-950/40 border border-blue-400 shadow-xs'
                            : 'bg-blue-50 border border-blue-300 shadow-xs'
                          : step.isClickable
                          ? isDarkMode
                            ? 'hover:bg-slate-800/80 cursor-pointer border border-transparent'
                            : 'hover:bg-slate-50 cursor-pointer border border-transparent'
                          : 'opacity-50 cursor-not-allowed border border-transparent'
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold mr-2.5 shrink-0 transition ${
                          isCurrent
                            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-900/30'
                            : isDone
                            ? isDarkMode
                              ? 'bg-emerald-900/40 text-emerald-300 font-bold border border-emerald-700'
                              : 'bg-emerald-100 text-emerald-800 font-bold border border-emerald-300'
                            : isDarkMode
                              ? 'bg-slate-800 text-slate-400'
                              : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        {step.stepNumber}
                      </div>
                      <div className="min-w-0 pr-1">
                        <div
                          className={`text-xs font-bold uppercase tracking-wider truncate whitespace-nowrap ${
                            isCurrent
                              ? isDarkMode ? 'text-blue-300 font-extrabold' : 'text-blue-950 font-extrabold'
                              : isDone
                              ? isDarkMode ? 'text-slate-200' : 'text-slate-800'
                              : isDarkMode ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {step.title}
                        </div>
                        <div className={`text-[11px] truncate whitespace-nowrap ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}>{step.subtitle}</div>
                      </div>
                    </button>
                  )}

                  {idx < steps.length - 1 && (
                    <ChevronRight className={`hidden xl:block w-3.5 h-3.5 ${isDarkMode ? 'text-slate-600' : 'text-slate-300'} shrink-0`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 border-t lg:border-t-0 pt-2 lg:pt-0 border-slate-100">
            {hasUploaded && metrics && (
              <ReportsDropdown
                records={records}
                reconciliations={reconciliations}
                metrics={metrics}
                deptSummary={deptSummary}
                currentMonth={selectedMonth}
                hasUploaded={hasUploaded}
                onGenerateAll={onGenerateAll}
                variant="outline"
                label="Reports Menu"
                align="right"
              />
            )}

            {hasUploaded && !hasGenerated && (
              <button
                onClick={onGenerateAll}
                className="flex items-center bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold px-3 py-2 rounded-xl shadow-xs shadow-blue-950/20 transition active:scale-95 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 mr-1.5" />
                GENERATE ALL REPORTS
              </button>
            )}

            {hasUploaded && (
              <button
                onClick={onDownloadPackage}
                className="flex items-center bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-xs transition active:scale-95 cursor-pointer border border-emerald-400/30"
                title="Download all generated reports, challan workings, and ECR as a single ZIP"
              >
                <DownloadCloud className="w-3.5 h-3.5 mr-1.5" />
                DOWNLOAD COMPLETE PACKAGE
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
