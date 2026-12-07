import React from 'react';
import {
  Users,
  Clock,
  Cpu,
  CheckCircle2,
  FileSpreadsheet,
  Landmark,
  ShieldCheck,
  FileText,
  Award,
  BarChart3,
  AlertCircle,
  Clock3,
} from 'lucide-react';
import { useRedTheme } from '../context/RedThemeContext';
import { NormalizedPortalRole, normalizePortalRole } from '../utils/rolePermissions';

export type PayrollStageStatus = 'COMPLETED' | 'PENDING' | 'ATTENTION';

export interface ProcessStage {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  status: PayrollStageStatus;
  statusText: string;
  icon: React.ReactNode;
  tabTarget?: string;
  allowedRoles?: NormalizedPortalRole[];
}

interface PayrollProcessTrackerProps {
  currentStageId?: string;
  activeRole?: string;
  onSelectStage?: (stageId: string, tabTarget?: string) => void;
  metrics?: {
    totalEmployees: number;
    totalGross: number;
    totalNet: number;
    totalErrors: number;
    totalWarnings: number;
    matchedCount: number;
  };
}

export const PayrollProcessTracker: React.FC<PayrollProcessTrackerProps> = ({
  currentStageId = 'payroll-processing',
  activeRole,
  onSelectStage,
  metrics,
}) => {
  const { isDarkMode } = useRedTheme();
  const hasErrors = (metrics?.totalErrors || 0) > 0;
  const hasWarnings = (metrics?.totalWarnings || 0) > 0;
  const normalizedRole = normalizePortalRole(activeRole);

  const stages: ProcessStage[] = [
    {
      id: 'employee-master',
      stepNumber: 1,
      title: 'Employee Master',
      subtitle: `${metrics?.totalEmployees || 12} Profiles Active`,
      status: 'COMPLETED',
      statusText: 'Verified',
      icon: <Users className="w-4 h-4" />,
      tabTarget: 'employee',
      allowedRoles: ['ADMINISTRATOR', 'MANAGEMENT', 'HR'],
    },
    {
      id: 'attendance',
      stepNumber: 2,
      title: 'Attendance',
      subtitle: 'Roster & Punches Sync',
      status: 'COMPLETED',
      statusText: '100% Synced',
      icon: <Clock className="w-4 h-4" />,
      tabTarget: 'roster',
      allowedRoles: ['ADMINISTRATOR', 'MANAGEMENT', 'HR'],
    },
    {
      id: 'payroll-processing',
      stepNumber: 3,
      title: 'Payroll Processing',
      subtitle: '50% Wage Code Applied',
      status: 'COMPLETED',
      statusText: 'Calculated',
      icon: <Cpu className="w-4 h-4" />,
      tabTarget: 'dashboard',
      allowedRoles: ['ADMINISTRATOR', 'MANAGEMENT', 'PAYROLL'],
    },
    {
      id: 'validation',
      stepNumber: 4,
      title: 'Validation',
      subtitle: hasErrors ? `${metrics?.totalErrors} Discrepancies` : 'Math & Tax Integrity',
      status: hasErrors ? 'ATTENTION' : 'COMPLETED',
      statusText: hasErrors ? 'Review Flags' : 'Zero Flags',
      icon: <CheckCircle2 className="w-4 h-4" />,
      tabTarget: 'validation',
      allowedRoles: ['ADMINISTRATOR', 'MANAGEMENT', 'PAYROLL', 'FINANCE', 'STATUTORY', 'AUDITOR'],
    },
    {
      id: 'salary-statement',
      stepNumber: 5,
      title: 'Salary Statement',
      subtitle: `Net: ₹${Math.round(metrics?.totalNet || 850000).toLocaleString('en-IN')}`,
      status: 'COMPLETED',
      statusText: 'Generated',
      icon: <FileSpreadsheet className="w-4 h-4" />,
      tabTarget: 'reports',
      allowedRoles: ['ADMINISTRATOR', 'MANAGEMENT', 'PAYROLL', 'FINANCE', 'HR'],
    },
    {
      id: 'bank-file',
      stepNumber: 6,
      title: 'Bank File',
      subtitle: 'NEFT / RTGS Format Ready',
      status: 'COMPLETED',
      statusText: 'Validated',
      icon: <Landmark className="w-4 h-4" />,
      tabTarget: 'reports',
      allowedRoles: ['ADMINISTRATOR', 'MANAGEMENT', 'PAYROLL', 'FINANCE'],
    },
    {
      id: 'statutory',
      stepNumber: 7,
      title: 'PF / ESI / PT / TDS',
      subtitle: 'Challan Derivations',
      status: 'COMPLETED',
      statusText: 'Computed',
      icon: <ShieldCheck className="w-4 h-4" />,
      tabTarget: 'pf',
      allowedRoles: ['ADMINISTRATOR', 'MANAGEMENT', 'FINANCE', 'STATUTORY', 'AUDITOR'],
    },
    {
      id: 'ecr',
      stepNumber: 8,
      title: 'ECR File',
      subtitle: 'EPFO Unified Portal TXT',
      status: 'COMPLETED',
      statusText: 'Ready',
      icon: <FileText className="w-4 h-4" />,
      tabTarget: 'pf',
      allowedRoles: ['ADMINISTRATOR', 'MANAGEMENT', 'FINANCE', 'STATUTORY', 'AUDITOR'],
    },
    {
      id: 'approval',
      stepNumber: 9,
      title: 'Approval',
      subtitle: hasErrors ? 'Pending Sign-off' : 'Management Approved',
      status: hasErrors ? 'ATTENTION' : 'COMPLETED',
      statusText: hasErrors ? 'Action Req.' : 'Approved',
      icon: <Award className="w-4 h-4" />,
      tabTarget: 'dashboard',
      allowedRoles: ['ADMINISTRATOR', 'MANAGEMENT', 'FINANCE', 'HR', 'PAYROLL'],
    },
    {
      id: 'reports',
      stepNumber: 10,
      title: 'Reports & Payout',
      subtitle: '11 Master Artifacts',
      status: 'COMPLETED',
      statusText: 'Ready to Disburse',
      icon: <BarChart3 className="w-4 h-4" />,
      tabTarget: 'reports',
      allowedRoles: ['ADMINISTRATOR', 'MANAGEMENT', 'PAYROLL', 'FINANCE', 'STATUTORY', 'AUDITOR'],
    },
  ];

  const visibleStages = activeRole
    ? stages.filter((s) => !s.allowedRoles || s.allowedRoles.includes(normalizedRole))
    : stages;

  const getStatusBadge = (status: PayrollStageStatus) => {
    switch (status) {
      case 'COMPLETED':
        return (
          <span className={`inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${
            isDarkMode
              ? 'text-emerald-300 bg-emerald-950/70 border-emerald-800/80'
              : 'text-emerald-800 bg-emerald-100 border-emerald-300'
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1 animate-pulse" />
            Completed
          </span>
        );
      case 'ATTENTION':
        return (
          <span className={`inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${
            isDarkMode
              ? 'text-rose-300 bg-rose-950/70 border-rose-800/80'
              : 'text-rose-800 bg-rose-100 border-rose-300'
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mr-1 animate-ping" />
            Attention
          </span>
        );
      case 'PENDING':
      default:
        return (
          <span className={`inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${
            isDarkMode
              ? 'text-amber-300 bg-amber-950/70 border-amber-800/80'
              : 'text-amber-800 bg-amber-100 border-amber-300'
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mr-1" />
            Pending
          </span>
        );
    }
  };

  return (
    <div className={`${isDarkMode ? 'bg-[#0F172A] border-slate-800 text-slate-100' : 'bg-white border-slate-200/90 text-slate-900'} rounded-2xl border shadow-sm p-4 sm:p-5 mb-6 transition-colors duration-200`}>
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
        <div>
          <div className="flex items-center space-x-2">
            <h2 className={`text-sm font-bold tracking-tight flex items-center ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <span className="w-2 h-2 rounded-full bg-indigo-500 mr-2" />
              {visibleStages.length}-Stage Visual Payroll &amp; Compliance Process Tracker
            </h2>
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
              isDarkMode
                ? 'bg-indigo-950/60 text-indigo-300 border-indigo-800/60'
                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
            }`}>
              {visibleStages.length === stages.length ? 'Complete End-to-End Cycle' : 'Role Workflow View'}
            </span>
          </div>
          <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            Real-time status of each stage in the current monthly payroll cycle. Click any stage to inspect details.
          </p>
        </div>
        <div className={`flex items-center space-x-3 text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
          <span className="flex items-center">
            <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5" />
            Completed
          </span>
          <span className="flex items-center">
            <span className="w-2 h-2 rounded-full bg-amber-500 mr-1.5" />
            Pending
          </span>
          <span className="flex items-center">
            <span className="w-2 h-2 rounded-full bg-rose-500 mr-1.5" />
            Attention Required
          </span>
        </div>
      </div>

      {/* Horizontal Role-Scoped Tracker */}
      <div className="overflow-x-auto pb-1.5 pt-1 scrollbar-thin">
        <div className="flex items-center space-x-2 min-w-max">
          {visibleStages.map((stage, idx) => {
            const isLast = idx === visibleStages.length - 1;
            const isAttention = stage.status === 'ATTENTION';

            return (
              <React.Fragment key={stage.id}>
                <button
                  type="button"
                  onClick={() => onSelectStage && onSelectStage(stage.id, stage.tabTarget)}
                  className={`group relative text-left p-3 rounded-xl border transition-all cursor-pointer w-44 shrink-0 ${
                    isAttention
                      ? isDarkMode
                        ? 'bg-rose-950/40 border-rose-800/80 hover:bg-rose-900/50 hover:border-rose-700'
                        : 'bg-rose-50/80 border-rose-200 hover:border-rose-300 hover:bg-rose-100/60'
                      : isDarkMode
                        ? 'bg-slate-900/90 border-slate-700/80 hover:border-indigo-500 hover:bg-slate-800/80'
                        : 'bg-slate-50/80 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold shadow-2xs border ${
                      isDarkMode
                        ? 'bg-slate-800 border-slate-700 text-slate-200'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}>
                      {idx + 1}
                    </span>
                    {getStatusBadge(stage.status)}
                  </div>

                  <div className={`flex items-center space-x-1.5 text-xs font-bold transition ${
                    isAttention
                      ? isDarkMode ? 'text-rose-300' : 'text-rose-700'
                      : isDarkMode ? 'text-slate-100 group-hover:text-indigo-400' : 'text-slate-900 group-hover:text-indigo-600'
                  }`}>
                    <span className={
                      isAttention
                        ? isDarkMode ? 'text-rose-400' : 'text-rose-600'
                        : isDarkMode ? 'text-slate-400 group-hover:text-indigo-400' : 'text-slate-600 group-hover:text-indigo-600'
                    }>
                      {stage.icon}
                    </span>
                    <span className="truncate">{stage.title}</span>
                  </div>

                  <p className={`text-[11px] truncate mt-1 ${
                    isAttention
                      ? isDarkMode ? 'text-rose-300/80' : 'text-rose-600/80'
                      : isDarkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    {stage.subtitle}
                  </p>
                </button>

                {!isLast && (
                  <div className={`flex items-center ${isDarkMode ? 'text-slate-600' : 'text-slate-300'} shrink-0 px-0.5`}>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
