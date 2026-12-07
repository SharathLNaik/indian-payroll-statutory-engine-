import React from 'react';
import {
  LayoutDashboard,
  Upload,
  CheckCheck,
  Shield,
  HeartPulse,
  Landmark,
  Receipt,
  Building2,
  Users,
  GitCompare,
  Clock,
  FileSpreadsheet,
  UserPlus,
  BookOpen,
  ShieldCheck,
  Megaphone,
  Grid3X3,
  BarChart3,
  Briefcase,
  Archive,
  DollarSign,
} from 'lucide-react';

import { isTabAllowedForRole } from './AppSidebar';

export type ActiveTabId =
  | 'dashboard'
  | 'bi-analytics'
  | 'archive'
  | 'upload'
  | 'roster'
  | 'hr-matrix'
  | 'recruitment'
  | 'validation'
  | 'reports'
  | 'company-hub'
  | 'joinees'
  | 'admin-access'
  | 'pf'
  | 'esi'
  | 'pt'
  | 'tds'
  | 'department'
  | 'employee'
  | 'reconciliation'
  | 'time-management'
  | 'ctc-master'
  | 'manual';

interface NavigationTabsProps {
  activeTab: ActiveTabId;
  onTabChange: (tab: ActiveTabId) => void;
  mismatchCount: number;
  totalRecords: number;
  activeRole?: string;
}

export const NavigationTabs: React.FC<NavigationTabsProps> = ({
  activeTab,
  onTabChange,
  mismatchCount,
  totalRecords,
  activeRole,
}) => {
  const allTabs: {
    id: ActiveTabId;
    label: string;
    icon: React.ReactNode;
    badge?: number | string;
    badgeColor?: string;
  }[] = [
    {
      id: 'dashboard',
      label: 'Control Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'bi-analytics',
      label: 'Management BI & Analytics',
      icon: <BarChart3 className="w-4 h-4 text-indigo-600" />,
      badge: '6 Core Modules',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    },
    {
      id: 'archive',
      label: '5-Year Payroll Archive',
      icon: <Archive className="w-4 h-4 text-cyan-600" />,
      badge: '5-Yr JSON DB',
      badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    },
    {
      id: 'hr-matrix',
      label: 'HR 9-Box & PMS Matrix',
      icon: <Grid3X3 className="w-4 h-4 text-violet-600" />,
      badge: 'PMS Factors',
      badgeColor: 'bg-violet-100 text-violet-800 border-violet-200',
    },
    {
      id: 'upload',
      label: 'Master Upload & Mapping',
      icon: <Upload className="w-4 h-4" />,
      badge: totalRecords > 0 ? `${totalRecords}` : undefined,
    },
    {
      id: 'roster',
      label: 'Roster & Labour Code',
      icon: <Clock className="w-4 h-4 text-purple-600" />,
      badge: '50% Wage Code',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    },
    {
      id: 'time-management',
      label: 'Time Management & Attendance',
      icon: <Clock className="w-4 h-4 text-emerald-600" />,
      badge: 'Live Punches',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    },
    {
      id: 'validation',
      label: 'Gross & Deductions',
      icon: <CheckCheck className="w-4 h-4" />,
      badge: mismatchCount > 0 ? `${mismatchCount} Flagged` : undefined,
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    },
    {
      id: 'reports',
      label: 'Reports & Downloads',
      icon: <FileSpreadsheet className="w-4 h-4 text-emerald-600" />,
      badge: 'Dropdown',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    },
    {
      id: 'company-hub',
      label: 'Company Hub (Notices & Policies)',
      icon: <Megaphone className="w-4 h-4 text-amber-600" />,
      badge: 'Hub Portal',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    },
    {
      id: 'recruitment',
      label: 'Recruitment & ATS',
      icon: <Briefcase className="w-4 h-4 text-purple-600" />,
      badge: 'RBAC Model',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    },
    {
      id: 'joinees',
      label: 'New Joinee Master',
      icon: <UserPlus className="w-4 h-4 text-indigo-600" />,
    },
    {
      id: 'ctc-master',
      label: 'Employee CTC Master & Excel',
      icon: <DollarSign className="w-4 h-4 text-red-600" />,
      badge: 'Excel Template',
      badgeColor: 'bg-red-100 text-red-800 border-red-200',
    },
    {
      id: 'admin-access',
      label: 'Admin Access Control',
      icon: <ShieldCheck className="w-4 h-4 text-indigo-600" />,
      badge: 'Admin Only',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    },
    {
      id: 'pf',
      label: 'PF Module & ECR',
      icon: <Shield className="w-4 h-4" />,
    },
    {
      id: 'esi',
      label: 'ESI Module',
      icon: <HeartPulse className="w-4 h-4" />,
    },
    {
      id: 'pt',
      label: 'PT Module',
      icon: <Landmark className="w-4 h-4" />,
    },
    {
      id: 'tds',
      label: 'TDS Module',
      icon: <Receipt className="w-4 h-4" />,
    },
    {
      id: 'department',
      label: 'Department Reports',
      icon: <Building2 className="w-4 h-4" />,
    },
    {
      id: 'employee',
      label: 'Employee 360°',
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'reconciliation',
      label: 'Reconciliation Engine',
      icon: <GitCompare className="w-4 h-4" />,
      badge: mismatchCount > 0 ? 'Mismatches' : undefined,
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    },
    {
      id: 'manual',
      label: 'User Manual & Customize',
      icon: <BookOpen className="w-4 h-4 text-cyan-600" />,
    },
  ];

  const tabs = allTabs.filter((t) => isTabAllowedForRole(t.id, activeRole));

  return (
    <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-6 lg:px-8 overflow-x-auto scrollbar-none">
      <div className="max-w-7xl mx-auto flex space-x-1 py-1.5 min-w-max">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex items-center px-3 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-blue-50 text-blue-900 shadow-xs border border-blue-300 font-bold'
                  : 'text-slate-600 hover:text-blue-900 hover:bg-blue-50/60'
              }`}
            >
              <span className={`mr-1.5 ${isActive ? 'text-blue-600' : 'text-slate-500'}`}>
                {tab.icon}
              </span>
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`ml-2 text-[10px] px-1.5 py-0.5 rounded-full border ${
                    tab.badgeColor || 'bg-slate-200 text-slate-700 border-slate-300'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
