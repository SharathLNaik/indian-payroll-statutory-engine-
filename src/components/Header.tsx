import React, { useState, useEffect, useRef } from 'react';
import {
  Calendar,
  FileSpreadsheet,
  BookOpen,
  RotateCcw,
  RefreshCw,
  Bot,
  Sparkles,
  ShieldCheck,
  User,
  LogOut,
  Building2,
  Wrench,
  ChevronDown,
  Search,
  Plus,
  ArrowRight,
  DownloadCloud,
  Check,
  SlidersHorizontal,
  Bell,
  Menu,
  Award,
  AlertTriangle,
  Settings,
  ChevronRight,
  Headphones,
  FileText,
  Sun,
  Moon,
  ArrowLeft,
} from 'lucide-react';
import { FINANCIAL_YEARS } from '../utils/storage';
import { downloadAppSourceAsZip } from '../utils/appSourceZip';
import { ExecutiveBoardroomModal } from './ExecutiveBoardroomModal';
import {
  AuditDashboardMetrics,
  ReconciliationItem,
  ValidatedRecord,
} from '../types/payroll';
import { HRPersonnelUser } from '../types/accessControl';
import { PortalRole } from '../types/auth';
import { useRedTheme } from '../context/RedThemeContext';
import { ActiveTabId } from './NavigationTabs';
import { getRoleDisplayLabel, getUserInitials } from './AppSidebar';
import { getDashboardTabLabel, getRoleCapabilities, isTabAllowedForRole } from '../utils/rolePermissions';
import { CompanyHRConfig } from '../types/companyDashboard';
import { BIModuleTab } from '../types/managementBI';

interface HeaderProps {
  currentMonth: string;
  onMonthChange: (month: string) => void;
  onLoadSample: () => void;
  onDownloadTemplate: () => void;
  onOpenDataDictionary: () => void;
  hasData: boolean;
  totalRecords: number;
  matchedCount: number;
  errorsCount: number;
  records?: ValidatedRecord[];
  reconciliations?: ReconciliationItem[];
  metrics?: AuditDashboardMetrics;
  deptSummary?: Record<string, any>[];
  onGenerateAll?: () => void;
  on1ClickUpdate?: () => void;
  is1ClickUpdating?: boolean;
  onOpenChatbot?: () => void;
  onOpenFresherGuide?: () => void;
  activeUser?: HRPersonnelUser;
  onOpenAdminAccess?: () => void;
  onSwitchToEmployeePortal?: () => void;
  onLogout?: () => void;
  activeExperience?: 'EMPLOYEE' | 'CONTROL_CENTER' | 'MANAGEMENT';
  onSelectExperience?: (exp: 'EMPLOYEE' | 'CONTROL_CENTER' | 'MANAGEMENT') => void;
  activeRole?: PortalRole;
  onSelectRole?: (role: PortalRole) => void;
  onToggleSidebar?: () => void;
  isSidebarCollapsed?: boolean;
  activeTab?: ActiveTabId;
  onNavigateTab?: (tab: ActiveTabId) => void;
  onOpenConfig?: () => void;
  onOpenRegisterCompany?: () => void;
  companyConfig?: CompanyHRConfig;
  onOpenAddonModal?: () => void;
  addonComponentsCount?: number;
  onOpenShortcuts?: () => void;
  selectedCompany?: string;
  onSelectCompany?: (co: string) => void;
  availableCompanies?: string[];
  activeManagementBiSubTab?: BIModuleTab;
  onSelectManagementBiSubTab?: (subTab: BIModuleTab) => void;
  onBack?: () => void;
  canGoBack?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentMonth,
  onMonthChange,
  onLoadSample,
  onDownloadTemplate,
  onOpenDataDictionary,
  hasData,
  totalRecords,
  errorsCount,
  records = [],
  reconciliations = [],
  metrics,
  deptSummary = [],
  on1ClickUpdate,
  is1ClickUpdating = false,
  onOpenChatbot,
  activeUser,
  onOpenAdminAccess,
  onSwitchToEmployeePortal,
  onLogout,
  activeExperience = 'CONTROL_CENTER',
  onSelectExperience,
  activeRole,
  onToggleSidebar,
  isSidebarCollapsed = false,
  activeTab = 'dashboard',
  onNavigateTab,
  onOpenConfig,
  onOpenRegisterCompany,
  companyConfig,
  onOpenAddonModal,
  addonComponentsCount = 0,
  onOpenShortcuts,
  selectedCompany,
  onSelectCompany,
  availableCompanies,
  activeManagementBiSubTab = 'executive',
  onSelectManagementBiSubTab,
  onBack,
  canGoBack = false,
}) => {
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [isBoardroomOpen, setIsBoardroomOpen] = useState(false);
  const [isCompanyMenuOpen, setIsCompanyMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [spotlightQuery, setSpotlightQuery] = useState('');
  const spotlightInputRef = useRef<HTMLInputElement>(null);
  const { isDarkMode, toggleDarkMode, themeConfig } = useRedTheme();

  // Listen for Ctrl+K / Cmd+K to open Spotlight Search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (!onOpenShortcuts) {
          e.preventDefault();
          setIsSpotlightOpen((prev) => !prev);
        }
      } else if (e.key === 'Escape') {
        setIsSpotlightOpen(false);
        setIsToolsOpen(false);
        setIsCompanyMenuOpen(false);
        setIsProfileMenuOpen(false);
        setIsNotificationsOpen(false);
        setIsMoreMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onOpenShortcuts]);

  useEffect(() => {
    if (isSpotlightOpen) {
      setTimeout(() => {
        spotlightInputRef.current?.focus();
      }, 50);
    } else {
      setSpotlightQuery('');
    }
  }, [isSpotlightOpen]);

  // Search items database for command palette
  const searchableFeatures = [
    { label: 'Payroll Overview & Dashboard', category: 'Main', tab: 'dashboard', desc: 'Summary of salary, staff, active cycle and disbursal status' },
    { label: 'Run Payroll Wizard', category: 'Main', tab: 'upload', desc: 'Guided step-by-step ingestion and monthly calculation' },
    { label: 'Employee Directory & Profiles', category: 'People', tab: 'employee', desc: 'Employee master data, PAN, bank accounts, Aadhaar' },
    { label: 'Attendance, Punches & LOP', category: 'People', tab: 'roster', desc: 'Biometric logs, present days, shift roster and loss of pay' },
    { label: 'New Joinee Onboarding', category: 'People', tab: 'joinees', desc: 'Enroll new staff, upload documents and generate UAN' },
    { label: 'Payslips & Bank NEFT Batch', category: 'Salary', tab: 'reports', desc: 'Generate and download salary slips and bank payment file' },
    { label: 'Salary Validation & Checks', category: 'Salary', tab: 'validation', desc: 'Verify 50% wage code rule, zero discrepancy audit' },
    { label: 'Provident Fund (PF) ECR Engine', category: 'Compliance', tab: 'pf', desc: 'EPFO Form 3A, Account 01/10/21/22 and monthly ECR file' },
    { label: 'Employee State Insurance (ESI)', category: 'Compliance', tab: 'esi', desc: 'ESIC Form 5, 0.75% employee & 3.25% employer calculations' },
    { label: 'Professional Tax (PT Slabs)', category: 'Compliance', tab: 'pt', desc: 'State tax slabs for Karnataka, Maharashtra, Telangana' },
    { label: 'Income Tax & TDS (Section 192)', category: 'Compliance', tab: 'tds', desc: 'TDS withholding, tax regimes (Old vs New) and Form 24Q' },
    { label: 'Executive BI Analytics', category: 'Insights', tab: 'bi-analytics', desc: 'Headcount trends, attrition, CTC spend and salary bands' },
    { label: 'Talent & HR Matrix', category: 'Insights', tab: 'hr-matrix', desc: '9-Box talent matrix, performance & potential distribution' },
    { label: 'Company Hub & Entities', category: 'Settings', tab: 'company-hub', desc: 'Multi-branch locations, company legal entity & shift timings' },
    { label: 'Admin Access & RBAC', category: 'Settings', tab: 'admin-access', desc: 'User permissions, roles and full audit trail' },
    { label: 'User Manual & SOP Handbook', category: 'Help', tab: 'manual', desc: 'Step-by-step standard operating procedures and cheat sheets' },
  ];

  const roleCaps = getRoleCapabilities(activeRole);
  const allowedSearchFeatures = searchableFeatures.filter(
    (f) => !activeRole || isTabAllowedForRole(f.tab, activeRole)
  );
  const filteredFeatures = spotlightQuery.trim()
    ? allowedSearchFeatures.filter(
        (f) =>
          f.label.toLowerCase().includes(spotlightQuery.toLowerCase()) ||
          f.desc.toLowerCase().includes(spotlightQuery.toLowerCase()) ||
          f.category.toLowerCase().includes(spotlightQuery.toLowerCase())
      )
    : allowedSearchFeatures.slice(0, 6);

  const filteredEmployees = spotlightQuery.trim()
    ? records.filter((r) => {
        const q = spotlightQuery.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.empCode.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q)
        );
      }).slice(0, 4)
    : [];

  const handleSelectFeature = (tabId: string) => {
    setIsSpotlightOpen(false);
    if (onSelectExperience && activeExperience !== 'CONTROL_CENTER') {
      onSelectExperience('CONTROL_CENTER');
    }
    if (onNavigateTab) {
      onNavigateTab(tabId as ActiveTabId);
    }
  };

  // Groww-Style 6 Core Sub-Navigation Tabs (Filtered cleanly per active module)
  const corePayrollTabs: { id: ActiveTabId; label: string; badge?: string }[] = [
    { id: 'dashboard', label: getDashboardTabLabel(activeRole) },
    { id: 'upload', label: 'Payroll Run' },
    { id: 'validation', label: 'Validation Audit', badge: errorsCount > 0 ? `${errorsCount}` : undefined },
    { id: 'roster', label: 'Attendance' },
    { id: 'tds', label: 'Statutory & Tax' },
    { id: 'reports', label: 'Reports & NEFT' },
  ];

  const morePayrollTabs: { id: ActiveTabId; label: string }[] = [
    { id: 'time-management', label: 'Time & Shifts Management' },
    { id: 'pf', label: 'PF ECR Engine' },
    { id: 'esi', label: 'ESI Form 5' },
    { id: 'pt', label: 'PT State Slabs' },
    { id: 'reconciliation', label: 'Reconciliation Engine' },
    { id: 'ctc-master', label: 'Employee CTC Master' },
    { id: 'company-hub', label: 'Company Hub & Entities' },
    { id: 'admin-access', label: 'Admin RBAC & Access' },
    { id: 'manual', label: 'User Manual & SOP' },
  ];

  const managementBiSubTabs: { id: BIModuleTab; label: string }[] = [
    { id: 'executive', label: 'Executive Dashboard' },
    { id: 'salary', label: 'Salary Trends' },
    { id: 'payroll_cost', label: 'Payroll Spend & CTC' },
    { id: 'headcount', label: 'Headcount & Roster' },
    { id: 'attrition', label: 'Attrition & Turnover' },
    { id: 'attendance', label: 'Attendance & Compliance' },
  ];

  // Active user name, email, initials & role display
  const userName = activeUser?.name || 'System Administrator';
  const userEmail = activeUser?.email || 'admin@company.com';
  const userInitials = getUserInitials(userName);
  const activeRoleDisplay = getRoleDisplayLabel(activeRole || activeUser?.rolePreset, activeUser?.designation);

  return (
    <header className={`${themeConfig.headerBgClass} sticky top-0 z-30 shadow-md select-none transition-colors duration-200`}>
      {/* ROW 1: GROWW-STYLE PRIMARY TOP BAR (Responsive, Never Overflows, Profile Always Visible) */}
      <div className="h-16 px-3 sm:px-5 lg:px-6 flex items-center justify-between gap-2 sm:gap-3 w-full max-w-full">
        {/* Left Section: Back Button + Sidebar Toggle + Brand Logo + Category Links (Groww Style) */}
        <div className="flex items-center space-x-1.5 sm:space-x-3 shrink min-w-0">
          {/* Universal Back Button whenever required */}
          {canGoBack && onBack && (
            <button
              type="button"
              onClick={onBack}
              title="Go back to previous page"
              className={`flex items-center space-x-1 px-2 py-1.5 rounded-xl border text-xs font-semibold shrink-0 shadow-xs transition cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white border-slate-700'
                  : 'bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border-slate-200'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5 text-emerald-500" />
              <span className="hidden sm:inline">Back</span>
            </button>
          )}

          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              title={isSidebarCollapsed ? 'Expand Navigation Sidebar' : 'Collapse Navigation Sidebar'}
              className={`p-1.5 rounded-lg transition cursor-pointer shrink-0 ${
                isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          {/* Clean Circular Logo & Entity Menu Dropdown */}
          <div className="relative shrink-0">
            {(() => {
              const isAll = !selectedCompany || selectedCompany === 'ALL';
              const activeCompanyName = isAll
                ? (companyConfig?.companyName && companyConfig.companyName !== 'NexGen' ? companyConfig.companyName : 'All Companies')
                : selectedCompany;

              const getInitials = (name: string) => {
                if (!name || name === 'All Companies' || name === 'ALL') return 'ALL';
                const clean = name.replace(/Pvt\s*Ltd|Private\s*Limited|Ltd\.?|LLP|Inc\.?/gi, '').trim();
                const words = clean.split(/\s+/).filter(Boolean);
                if (words.length >= 2) {
                  return (words[0][0] + words[1][0]).toUpperCase();
                }
                return clean.slice(0, 2).toUpperCase() || 'CO';
              };

              const initials = isAll ? 'ALL' : getInitials(activeCompanyName);

              return (
                <button
                  type="button"
                  onClick={() => setIsCompanyMenuOpen(!isCompanyMenuOpen)}
                  className="flex items-center space-x-2 text-left cursor-pointer group"
                  title={`Viewing: ${activeCompanyName}. Click to switch entities or edit company details.`}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-400 via-teal-500 to-cyan-500 flex items-center justify-center font-black text-xs text-slate-950 shadow-md shrink-0">
                    {companyConfig?.logoUrl && (!selectedCompany || selectedCompany === companyConfig.companyName) ? (
                      <img src={companyConfig.logoUrl} alt="Logo" className="w-full h-full object-cover rounded-full" />
                    ) : (
                      <span>{initials}</span>
                    )}
                  </div>
                  <div className="hidden md:block truncate max-w-[120px] lg:max-w-[160px]">
                    <div className="flex items-center space-x-1">
                      <span className={`text-xs font-bold transition-colors truncate ${
                        isDarkMode ? 'text-white group-hover:text-emerald-300' : 'text-slate-900 group-hover:text-emerald-600'
                      }`} title={activeCompanyName}>
                        {activeCompanyName}
                      </span>
                      <ChevronDown className="w-3 h-3 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-white transition-transform shrink-0" />
                    </div>
                    <span className={`text-[10px] truncate block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      {isAll ? 'All Entities (Consolidated)' : 'Active Legal Entity'}
                    </span>
                  </div>
                </button>
              );
            })()}

            {/* Company / Legal Entity Switcher Dropdown */}
            {isCompanyMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsCompanyMenuOpen(false)} />
                <div className={`absolute left-0 mt-2 w-72 rounded-2xl shadow-2xl z-50 p-2 text-xs space-y-1 animate-fadeIn backdrop-blur-md border ${
                  isDarkMode ? 'bg-[#0F172A] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-800 shadow-xl'
                }`}>
                  <div className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border-b ${
                    isDarkMode ? 'text-slate-400 border-slate-800' : 'text-slate-500 border-slate-100'
                  }`}>
                    Switch Legal Entity &amp; Branch
                  </div>

                  <button
                    onClick={() => {
                      onSelectCompany && onSelectCompany('ALL');
                      setIsCompanyMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left cursor-pointer transition ${
                      selectedCompany === 'ALL'
                        ? isDarkMode
                          ? 'bg-emerald-950/80 text-emerald-300 font-bold border border-emerald-800/80'
                          : 'bg-emerald-50 text-emerald-700 font-bold border border-emerald-200'
                        : isDarkMode
                          ? 'hover:bg-slate-800/80 text-slate-200'
                          : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <Building2 className="w-3.5 h-3.5 text-cyan-500" />
                      <span>All Companies (Consolidated)</span>
                    </div>
                    {selectedCompany === 'ALL' && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                  </button>

                  {availableCompanies && availableCompanies.map((c) => (
                    <button
                      key={c}
                      onClick={() => {
                        onSelectCompany && onSelectCompany(c);
                        setIsCompanyMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left cursor-pointer transition ${
                        selectedCompany === c
                          ? isDarkMode
                            ? 'bg-emerald-950/80 text-emerald-300 font-bold border border-emerald-800/80'
                            : 'bg-emerald-50 text-emerald-700 font-bold border border-emerald-200'
                          : isDarkMode
                            ? 'hover:bg-slate-800/80 text-slate-200'
                            : 'hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center space-x-2 truncate">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate">{c}</span>
                      </div>
                      {selectedCompany === c && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                    </button>
                  ))}

                  {( (onOpenConfig && roleCaps.canEditCompanyConfig) || (onOpenRegisterCompany && roleCaps.canRegisterCompany) ) && (
                  <div className={`pt-2 border-t space-y-1 ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                    {onOpenConfig && roleCaps.canEditCompanyConfig && (
                      <button
                        onClick={() => {
                          setIsCompanyMenuOpen(false);
                          onOpenConfig();
                        }}
                        className={`w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg transition ${
                          isDarkMode ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900'
                        }`}
                      >
                        <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Edit Company Configuration</span>
                      </button>
                    )}
                    {onOpenRegisterCompany && roleCaps.canRegisterCompany && (
                      <button
                        onClick={() => {
                          setIsCompanyMenuOpen(false);
                          onOpenRegisterCompany();
                        }}
                        className={`w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg transition font-semibold ${
                          isDarkMode ? 'hover:bg-slate-800 text-amber-300' : 'hover:bg-slate-100 text-amber-600'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5 text-amber-500" />
                        <span>Register New Entity / Branch</span>
                      </button>
                    )}
                  </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Primary Navigation Tabs (Admins can switch modules; specialist roles stay isolated in their own module) */}
          {onSelectExperience && roleCaps.canSwitchExperiences ? (
            <nav className={`items-center space-x-1 text-xs shrink-0 ${
              isSidebarCollapsed ? 'hidden xl:flex' : 'hidden 2xl:flex'
            }`}>
              <button
                type="button"
                onClick={() => onSelectExperience('CONTROL_CENTER')}
                className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                  activeExperience === 'CONTROL_CENTER'
                    ? isDarkMode
                      ? 'text-white font-bold bg-slate-800/60'
                      : 'text-slate-900 font-bold bg-slate-100'
                    : isDarkMode
                      ? 'text-slate-400 hover:text-slate-200 font-medium'
                      : 'text-slate-600 hover:text-slate-900 font-medium'
                }`}
              >
                <span>Payroll Hub</span>
              </button>

              {roleCaps.canSwitchToManagementBI && (
              <button
                type="button"
                onClick={() => onSelectExperience('MANAGEMENT')}
                className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                  activeExperience === 'MANAGEMENT'
                    ? isDarkMode
                      ? 'text-white font-bold bg-slate-800/60'
                      : 'text-slate-900 font-bold bg-slate-100'
                    : isDarkMode
                      ? 'text-slate-400 hover:text-slate-200 font-medium'
                      : 'text-slate-600 hover:text-slate-900 font-medium'
                }`}
              >
                <span>Management BI</span>
              </button>
              )}

              <button
                type="button"
                onClick={() => onSelectExperience('EMPLOYEE')}
                className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                  activeExperience === 'EMPLOYEE'
                    ? isDarkMode
                      ? 'text-white font-bold bg-slate-800/60'
                      : 'text-slate-900 font-bold bg-slate-100'
                    : isDarkMode
                      ? 'text-slate-400 hover:text-slate-200 font-medium'
                      : 'text-slate-600 hover:text-slate-900 font-medium'
                }`}
              >
                <span>Employee Portal</span>
              </button>
            </nav>
          ) : (
            <span
              className={`hidden xl:inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold border shrink-0 ${
                isDarkMode
                  ? roleCaps.accentBadgeDarkClass
                  : roleCaps.accentBadgeLightClass
              }`}
            >
              {roleCaps.moduleBadge}
            </span>
          )}
        </div>

        {/* Center: Intelligent Responsive Search (Never Overlaps) */}
        <div className="flex items-center justify-center mx-2 min-w-0 flex-1 max-w-[280px]">
          <button
            type="button"
            onClick={onOpenShortcuts ? onOpenShortcuts : () => setIsSpotlightOpen(true)}
            title="Search features & navigation (Ctrl+K)"
            className={`w-full flex items-center justify-between px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs transition-all cursor-pointer shrink shadow-2xs ${
              isDarkMode
                ? 'bg-[#141C2E] hover:bg-[#18233A] border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 hover:border-slate-300 text-slate-600 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center space-x-2 truncate min-w-0">
              <Search className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="truncate hidden sm:inline">Search features...</span>
              <span className="truncate sm:hidden">Search</span>
            </div>
            <kbd className={`font-mono text-[9px] px-1.5 py-0.5 rounded border shrink-0 hidden md:inline-block ${
              isDarkMode ? 'text-slate-400 bg-slate-800/90 border-slate-700/80' : 'text-slate-500 bg-white border-slate-200'
            }`}>
              Ctrl+K
            </kbd>
          </button>
        </div>

        {/* Right Section: Leaves, Month Selector, Notification Bell, Theme Toggle, Tools, Profile */}
        <div className="flex items-center space-x-1 sm:space-x-2 shrink-0">
          {/* Quick Leave Approvals shortcut */}
          {onNavigateTab && (!activeRole || isTabAllowedForRole('time-management', activeRole)) && (
            <button
              type="button"
              onClick={() => onNavigateTab('time-management')}
              title="Leave Approvals & Attendance Sync"
              className={`p-2 rounded-xl border transition cursor-pointer flex items-center space-x-1 shrink-0 ${
                isDarkMode
                  ? 'bg-emerald-950/30 hover:bg-emerald-900/40 text-emerald-400 border-emerald-800/40'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
              }`}
            >
              <Calendar className="w-4 h-4 text-emerald-500" />
              <span className="hidden xl:inline text-[11px] font-bold">Leaves</span>
            </button>
          )}
          {/* Month Selector Pill - Spacious & responsive */}
          <div className={`flex items-center space-x-1.5 border px-2.5 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 ${
            isDarkMode
              ? 'bg-[#141C2E] border-slate-800 text-slate-200'
              : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}>
            <Calendar className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <select
              aria-label="Target Processing Month"
              value={currentMonth}
              onChange={(e) => onMonthChange(e.target.value)}
              className={`bg-transparent font-semibold focus:outline-none cursor-pointer text-xs pr-1 min-w-[115px] sm:min-w-[130px] ${
                isDarkMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              {FINANCIAL_YEARS.map((fy) => (
                <optgroup key={fy.label} label={fy.label} className={isDarkMode ? 'bg-[#0F172A] text-slate-300' : 'bg-white text-slate-700'}>
                  {fy.months.map((m) => (
                    <option key={m} value={m} className={isDarkMode ? 'bg-[#0F172A] text-white' : 'bg-white text-slate-900'}>
                      {m}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {/* Groww-Style Notification Bell with Red Badge */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              title={errorsCount > 0 ? `${errorsCount} Discrepancies detected` : 'No compliance discrepancies'}
              className={`relative p-2 rounded-xl transition cursor-pointer ${
                isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Bell className="w-4 h-4" />
              {errorsCount > 0 && (
                <span className={`absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9.5px] font-bold flex items-center justify-center ring-2 ${
                  isDarkMode ? 'ring-[#0C111D]' : 'ring-white'
                }`}>
                  {errorsCount > 9 ? '9+' : errorsCount}
                </span>
              )}
            </button>

            {/* Notification Alert Drawer */}
            {isNotificationsOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsNotificationsOpen(false)} />
                <div className={`absolute right-0 mt-2 w-72 rounded-2xl shadow-2xl z-50 p-3 text-xs space-y-2 animate-fadeIn backdrop-blur-md border ${
                  isDarkMode ? 'bg-[#0F172A] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-800 shadow-xl'
                }`}>
                  <div className={`flex items-center justify-between border-b pb-2 ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                    <span className={`font-bold text-xs ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Payroll Compliance Alerts</span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                      isDarkMode
                        ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                        : 'bg-rose-100 text-rose-700 border-rose-200'
                    }`}>
                      {errorsCount} issues
                    </span>
                  </div>

                  {errorsCount > 0 ? (
                    <div className="space-y-2">
                      <div className={`p-2.5 rounded-xl border text-[11.5px] ${
                        isDarkMode ? 'bg-rose-950/40 border-rose-800/60 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}>
                        <div className="font-bold flex items-center space-x-1.5 text-rose-500">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Audit Discrepancies Found</span>
                        </div>
                        <p className={`mt-1 text-[11px] leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                          {errorsCount} employee records require review for wage ceilings, PAN/UAN or statutory variance.
                        </p>
                      </div>
                      {onNavigateTab && (!activeRole || isTabAllowedForRole('validation', activeRole)) && (
                        <button
                          onClick={() => {
                            setIsNotificationsOpen(false);
                            onNavigateTab('validation');
                          }}
                          className="w-full py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-xs transition cursor-pointer text-center block"
                        >
                          Open Audit &amp; Validation
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className={`py-4 text-center text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      <p className="text-emerald-500 font-semibold">✓ 100% Compliant</p>
                      <p className="text-[11px] mt-1">Zero statutory mismatches or errors detected.</p>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Instant Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={toggleDarkMode}
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className={`p-2 rounded-xl transition cursor-pointer shrink-0 ${
              isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
            aria-label="Toggle dark/light mode"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-amber-400 hover:text-amber-300 transition-transform hover:rotate-45" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600 hover:text-indigo-600 transition-transform" />
            )}
          </button>

          {/* Consolidated Tools & Actions Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsToolsOpen(!isToolsOpen)}
              title="Platform Tools, Templates &amp; Downloads"
              className={`p-2 rounded-xl transition cursor-pointer ${
                isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Wrench className="w-4 h-4" />
            </button>

            {isToolsOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsToolsOpen(false)} />
                <div className={`absolute right-0 mt-2 w-64 rounded-2xl shadow-2xl z-50 p-2 text-xs space-y-1 animate-fadeIn backdrop-blur-md border ${
                  isDarkMode ? 'bg-[#0F172A] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-800 shadow-xl'
                }`}>
                  <div className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border-b ${
                    isDarkMode ? 'text-slate-400 border-slate-800' : 'text-slate-500 border-slate-100'
                  }`}>
                    Platform Tools &amp; Actions
                  </div>

                  {(!activeRole || isTabAllowedForRole('upload', activeRole)) && (
                  <button
                    onClick={() => {
                      onDownloadTemplate();
                      setIsToolsOpen(false);
                    }}
                    className={`w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-xl transition text-left cursor-pointer ${
                      isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div>
                      <div className={`font-semibold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Excel Register Template</div>
                      <div className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Download blank master structure</div>
                    </div>
                  </button>
                  )}

                  <button
                    onClick={() => {
                      onOpenDataDictionary();
                      setIsToolsOpen(false);
                    }}
                    className={`w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-xl transition text-left cursor-pointer ${
                      isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <BookOpen className="w-4 h-4 text-cyan-500 shrink-0" />
                    <div>
                      <div className={`font-semibold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Data Dictionary</div>
                      <div className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Inspect master columns &amp; rules</div>
                    </div>
                  </button>

                  {(!activeRole || isTabAllowedForRole('upload', activeRole)) && (
                  <button
                    onClick={() => {
                      onLoadSample();
                      setIsToolsOpen(false);
                    }}
                    className={`w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-xl transition text-left cursor-pointer ${
                      isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <RotateCcw className="w-4 h-4 text-blue-500 shrink-0" />
                    <div>
                      <div className={`font-semibold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Reload Sample Data</div>
                      <div className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Reset 12 diverse test employees</div>
                    </div>
                  </button>
                  )}

                  {onOpenAddonModal && roleCaps.canManageAddonComponents && (
                    <button
                      onClick={() => {
                        setIsToolsOpen(false);
                        onOpenAddonModal();
                      }}
                      className={`w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-xl transition text-left cursor-pointer ${
                        isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-800'
                      }`}
                    >
                      <SlidersHorizontal className="w-4 h-4 text-rose-500 shrink-0" />
                      <div>
                        <div className={`font-semibold flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          <span>Monthly Components (+/-)</span>
                          {addonComponentsCount > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[9.5px]">
                              {addonComponentsCount}
                            </span>
                          )}
                        </div>
                        <div className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Configure bonuses &amp; recoveries</div>
                      </div>
                    </button>
                  )}

                  {roleCaps.canViewBoardroomDossier && (
                  <button
                    onClick={() => {
                      setIsBoardroomOpen(true);
                      setIsToolsOpen(false);
                    }}
                    className={`w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-xl transition text-left cursor-pointer border-t ${
                      isDarkMode
                        ? 'border-slate-800 bg-amber-500/10 text-amber-300 hover:bg-slate-800'
                        : 'border-slate-100 bg-amber-50 text-amber-700 hover:bg-amber-100'
                    }`}
                  >
                    <Award className="w-4 h-4 text-amber-500 shrink-0" />
                    <div>
                      <div className="font-semibold">🏛️ Boardroom Dossier</div>
                      <div className="text-[10px] opacity-80">Executive report &amp; C-suite memo</div>
                    </div>
                  </button>
                  )}

                  {roleCaps.canDownloadSourceBackup && (
                  <button
                    onClick={() => {
                      downloadAppSourceAsZip();
                      setIsToolsOpen(false);
                    }}
                    className={`w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-xl transition text-left cursor-pointer border-t ${
                      isDarkMode
                        ? 'border-slate-800 bg-cyan-950/40 text-cyan-200 hover:bg-slate-800'
                        : 'border-slate-100 bg-cyan-50 text-cyan-800 hover:bg-cyan-100'
                    }`}
                  >
                    <DownloadCloud className="w-4 h-4 text-cyan-500 shrink-0" />
                    <div>
                      <div className="font-semibold">Download Code &amp; Data (ZIP)</div>
                      <div className="text-[10px] opacity-80">Get complete backup package</div>
                    </div>
                  </button>
                  )}
                </div>
              </>
            )}
          </div>

          {/* USER PROFILE MODAL - EXACT GROWW DESIGN (ALWAYS VISIBLE, NEVER OVERFLOWS) */}
          <div className="relative pl-0.5 shrink-0 z-20">
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              title={`Profile: ${userName} (${activeRoleDisplay})`}
              className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 via-blue-600 to-teal-500 text-white font-bold flex items-center justify-center text-xs ring-2 ring-indigo-400/60 hover:ring-emerald-400 transition cursor-pointer shrink-0 shadow-sm active:scale-95"
            >
              {userInitials}
            </button>

            {isProfileMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsProfileMenuOpen(false)} />
                <div className={`absolute right-0 mt-2 w-80 rounded-2xl shadow-2xl z-50 p-4 text-xs animate-fadeIn backdrop-blur-md border ${
                  isDarkMode
                    ? 'bg-[#111827] border-slate-800 text-white shadow-2xl'
                    : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
                }`}>
                  {/* Profile Header with Settings Cog */}
                  <div className={`flex items-start justify-between pb-3.5 border-b ${
                    isDarkMode ? 'border-slate-800' : 'border-slate-100'
                  }`}>
                    <div className="truncate pr-2">
                      <h3 className={`font-bold text-sm truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{userName}</h3>
                      <p className={`text-[11px] truncate mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>{userEmail}</p>
                      <span className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        isDarkMode
                          ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>{activeRoleDisplay}</span>
                      </span>
                    </div>
                    {onOpenConfig && roleCaps.canEditCompanyConfig && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          onOpenConfig();
                        }}
                        title="Company &amp; User Settings"
                        className={`p-1.5 rounded-lg transition cursor-pointer ${
                          isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        <Settings className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Active Workspace Summary Card (Role & Department, no shared payroll figure in profile) */}
                  <div
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      onNavigateTab && onNavigateTab('dashboard');
                    }}
                    className={`my-3 p-3 rounded-xl flex items-center justify-between border cursor-pointer group transition-colors ${
                      isDarkMode
                        ? 'bg-slate-800/40 hover:bg-slate-800/70 border-slate-800/80 text-white'
                        : 'bg-slate-50 hover:bg-slate-100/90 border-slate-200/80 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className={`p-2 rounded-lg shrink-0 ${isDarkMode ? 'bg-slate-800 text-emerald-400' : 'bg-white text-emerald-600 shadow-xs'}`}>
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs tracking-tight truncate">
                          {roleCaps.moduleBadge}
                        </div>
                        <div className={`text-[10.5px] truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          {activeUser?.department || 'Corporate Operations'} • {currentMonth}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                      isDarkMode ? 'text-slate-500 group-hover:text-slate-300' : 'text-slate-400 group-hover:text-slate-700'
                    }`} />
                  </div>

                  {/* Clean List Items (Role-Filtered) */}
                  <div className={`py-1 divide-y ${isDarkMode ? 'divide-slate-800/80' : 'divide-slate-100'}`}>
                    {/* Item 1: All Orders / Payroll Runs */}
                    {(!activeRole || isTabAllowedForRole('upload', activeRole)) && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        onNavigateTab && onNavigateTab('upload');
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition text-left cursor-pointer group ${
                        isDarkMode ? 'hover:bg-slate-800/60 text-slate-200 hover:text-white' : 'hover:bg-slate-50 text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <FileSpreadsheet className={`w-4 h-4 ${isDarkMode ? 'text-slate-400 group-hover:text-emerald-400' : 'text-slate-500 group-hover:text-emerald-600'}`} />
                        <span className="text-xs font-medium">
                          All Payroll Runs
                        </span>
                      </div>
                      <ChevronRight className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 ${
                        isDarkMode ? 'text-slate-500 group-hover:text-slate-300' : 'text-slate-400 group-hover:text-slate-700'
                      }`} />
                    </button>
                    )}

                    {/* Item 2: Bank Details */}
                    {(!activeRole || isTabAllowedForRole('reports', activeRole)) && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        onNavigateTab && onNavigateTab('reports');
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition text-left cursor-pointer group ${
                        isDarkMode ? 'hover:bg-slate-800/60 text-slate-200 hover:text-white' : 'hover:bg-slate-50 text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <Building2 className={`w-4 h-4 ${isDarkMode ? 'text-slate-400 group-hover:text-emerald-400' : 'text-slate-500 group-hover:text-emerald-600'}`} />
                        <span className="text-xs font-medium">
                          Bank Details
                        </span>
                      </div>
                      <ChevronRight className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 ${
                        isDarkMode ? 'text-slate-500 group-hover:text-slate-300' : 'text-slate-400 group-hover:text-slate-700'
                      }`} />
                    </button>
                    )}

                    {/* Item 3: 24 x 7 Customer Support */}
                    {onOpenChatbot && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          onOpenChatbot();
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition text-left cursor-pointer group ${
                          isDarkMode ? 'hover:bg-slate-800/60 text-slate-200 hover:text-white' : 'hover:bg-slate-50 text-slate-700 hover:text-slate-900'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <Headphones className={`w-4 h-4 ${isDarkMode ? 'text-slate-400 group-hover:text-emerald-400' : 'text-slate-500 group-hover:text-emerald-600'}`} />
                          <span className="text-xs font-medium">
                            24 x 7 Customer Support
                          </span>
                        </div>
                        <ChevronRight className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 ${
                          isDarkMode ? 'text-slate-500 group-hover:text-slate-300' : 'text-slate-400 group-hover:text-slate-700'
                        }`} />
                      </button>
                    )}

                    {/* Item 4: Reports */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        onNavigateTab && onNavigateTab('reports');
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition text-left cursor-pointer group ${
                        isDarkMode ? 'hover:bg-slate-800/60 text-slate-200 hover:text-white' : 'hover:bg-slate-50 text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <FileText className={`w-4 h-4 ${isDarkMode ? 'text-slate-400 group-hover:text-emerald-400' : 'text-slate-500 group-hover:text-emerald-600'}`} />
                        <span className="text-xs font-medium">
                          Reports
                        </span>
                      </div>
                      <ChevronRight className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 ${
                        isDarkMode ? 'text-slate-500 group-hover:text-slate-300' : 'text-slate-400 group-hover:text-slate-700'
                      }`} />
                    </button>
                  </div>

                  {/* Footer Row: Theme Toggle (Moon / Sun) on Left & Log out on Right (Groww Style) */}
                  <div className={`pt-3 mt-1 border-t flex items-center justify-between ${
                    isDarkMode ? 'border-slate-800' : 'border-slate-100'
                  }`}>
                    <button
                      type="button"
                      onClick={toggleDarkMode}
                      title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                      className={`flex items-center space-x-2 px-2.5 py-1.5 rounded-lg transition cursor-pointer text-xs font-semibold ${
                        isDarkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      {isDarkMode ? (
                        <>
                          <Moon className="w-4 h-4 text-emerald-400" />
                          <span>Dark Mode</span>
                        </>
                      ) : (
                        <>
                          <Sun className="w-4 h-4 text-amber-500" />
                          <span>Light Mode</span>
                        </>
                      )}
                    </button>

                    {onLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          onLogout();
                        }}
                        className={`text-xs hover:underline transition cursor-pointer font-medium ${
                          isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        Log out
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ROW 2: GROWW-STYLE SECONDARY SUB-NAVIGATION BAR (Fits completely on the SAME page) */}
      <div className={`${themeConfig.subnavBgClass} h-11 px-3 sm:px-5 lg:px-6 flex items-center justify-between relative`}>
        {/* Core Primary Tabs (Underline indicator) */}
        <div className="flex items-center space-x-1 sm:space-x-2 min-w-0">
          {activeExperience === 'MANAGEMENT' ? (
            /* Management BI Sub-Tabs */
            <div className="flex items-center space-x-1 sm:space-x-2 overflow-x-auto overflow-y-hidden no-scrollbar">
              {managementBiSubTabs.map((sub) => {
                const isSubActive = activeManagementBiSubTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onSelectManagementBiSubTab && onSelectManagementBiSubTab(sub.id)}
                    className={`relative h-11 px-2 sm:px-3 flex items-center text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                      isSubActive
                        ? isDarkMode ? 'text-white font-bold' : 'text-slate-900 font-bold'
                        : isDarkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{sub.label}</span>
                    {isSubActive && (
                      <span className={`absolute bottom-0 left-2 right-2 h-[2px] rounded-full ${isDarkMode ? roleCaps.accentGlowBarClass : roleCaps.accentBarClass}`} />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            /* Payroll Hub Core Sub-Tabs */
            <>
              <div className="flex items-center space-x-1 sm:space-x-2 overflow-x-auto overflow-y-hidden no-scrollbar">
                {corePayrollTabs
                  .filter((tab) => !activeRole || isTabAllowedForRole(tab.id, activeRole))
                  .map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onNavigateTab && onNavigateTab(tab.id)}
                      className={`relative h-11 px-2 sm:px-3 flex items-center space-x-1.5 text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                        isActive
                          ? isDarkMode ? 'text-white font-bold' : 'text-slate-900 font-bold'
                          : isDarkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.badge && (
                        <span className={`ml-1 text-[9px] px-1.5 py-0.2 rounded-full font-mono border font-bold ${
                          isDarkMode
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                            : 'bg-rose-100 text-rose-700 border-rose-200'
                        }`}>
                          {tab.badge}
                        </span>
                      )}
                      {isActive && (
                        <span className={`absolute bottom-0 left-2 right-2 h-[2px] rounded-full ${isDarkMode ? roleCaps.accentGlowBarClass : roleCaps.accentBarClass}`} />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Clean 'More ▾' Dropdown for secondary tabs - Fixed cleanly outside the scroll container */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setIsMoreMenuOpen(!isMoreMenuOpen)}
                  className={`relative h-11 px-2 sm:px-3 flex items-center space-x-1 text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                    morePayrollTabs.some((t) => t.id === activeTab)
                      ? isDarkMode ? 'text-white font-bold' : 'text-slate-900 font-bold'
                      : isDarkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>More</span>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                  {morePayrollTabs.some((t) => t.id === activeTab) && (
                    <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-emerald-400 rounded-full shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                  )}
                </button>

                {isMoreMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsMoreMenuOpen(false)} />
                    <div className={`absolute left-0 mt-1 w-56 rounded-2xl shadow-2xl z-50 p-1.5 text-xs space-y-0.5 animate-fadeIn backdrop-blur-md border ${
                      isDarkMode ? 'bg-[#0F172A] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-800 shadow-xl'
                    }`}>
                      {morePayrollTabs
                        .filter((tab) => !activeRole || isTabAllowedForRole(tab.id, activeRole))
                        .map((tab) => {
                        const isSubActive = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setIsMoreMenuOpen(false);
                              onNavigateTab && onNavigateTab(tab.id);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left cursor-pointer transition ${
                              isSubActive
                                ? isDarkMode
                                  ? 'bg-emerald-950/80 text-emerald-300 font-bold border border-emerald-800/80'
                                  : 'bg-emerald-50 text-emerald-700 font-bold border border-emerald-200'
                                : isDarkMode
                                  ? 'hover:bg-slate-800 text-slate-300 hover:text-white'
                                  : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900'
                            }`}
                          >
                            <span>{tab.label}</span>
                            {isSubActive && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {/* Right Utility Action: 1-Click Sync (Payroll & Admin Only) */}
        <div className="flex items-center space-x-2 shrink-0">
          {on1ClickUpdate && roleCaps.canRunPayrollWizard && (
            <button
              type="button"
              onClick={on1ClickUpdate}
              title="1-Click Synchronize all calculations, punches &amp; statutory codes"
              className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer active:scale-95 border ${
                isDarkMode
                  ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-500 ${is1ClickUpdating ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">1-Click Sync</span>
            </button>
          )}
        </div>
      </div>

      {/* SPOTLIGHT SEARCH MODAL (Triggered via Ctrl+K or search bar) */}
      {isSpotlightOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className={`w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden border ${
            isDarkMode
              ? 'bg-[#0F172A] border-slate-700 text-slate-200'
              : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
          }`}>
            <div className={`p-3 border-b flex items-center space-x-3 ${
              isDarkMode ? 'border-slate-800 bg-slate-900/60' : 'border-slate-100 bg-slate-50'
            }`}>
              <Search className="w-5 h-5 text-emerald-500 shrink-0" />
              <input
                ref={spotlightInputRef}
                type="text"
                placeholder="Search modules, features, or employee names..."
                value={spotlightQuery}
                onChange={(e) => setSpotlightQuery(e.target.value)}
                className={`w-full bg-transparent text-sm focus:outline-none placeholder-slate-400 font-medium ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}
              />
              <kbd className={`hidden sm:inline-block font-mono text-[10px] px-2 py-0.5 rounded border ${
                isDarkMode ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-white text-slate-500 border-slate-200'
              }`}>
                ESC
              </kbd>
            </div>

            <div className={`max-h-96 overflow-y-auto p-2 divide-y ${
              isDarkMode ? 'divide-slate-800/60' : 'divide-slate-100'
            }`}>
              {filteredFeatures.length > 0 && (
                <div className="p-1">
                  <div className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    Modules &amp; Views
                  </div>
                  {filteredFeatures.map((f) => (
                    <button
                      key={f.label}
                      type="button"
                      onClick={() => handleSelectFeature(f.tab)}
                      className={`w-full flex items-center justify-between p-2 rounded-xl transition text-left cursor-pointer group ${
                        isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-800'
                      }`}
                    >
                      <div>
                        <div className={`font-semibold text-xs group-hover:text-emerald-500 ${
                          isDarkMode ? 'text-white' : 'text-slate-900'
                        }`}>
                          {f.label}
                        </div>
                        <div className={`text-[10.5px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>{f.desc}</div>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border shrink-0 ${
                        isDarkMode ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}>
                        {f.category}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {filteredEmployees.length > 0 && (
                <div className="p-1">
                  <div className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    Matched Employees
                  </div>
                  {filteredEmployees.map((emp) => (
                    <button
                      key={emp.empCode}
                      type="button"
                      onClick={() => handleSelectFeature('employee')}
                      className={`w-full flex items-center justify-between p-2 rounded-xl transition text-left cursor-pointer ${
                        isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          isDarkMode ? 'bg-blue-600/30 text-blue-300' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {emp.name[0]}
                        </div>
                        <div>
                          <div className={`font-semibold text-xs ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{emp.name}</div>
                          <div className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            {emp.empCode} • {emp.department}
                          </div>
                        </div>
                      </div>
                      <span className={`text-[10px] font-mono font-semibold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        Net: ₹{Math.round(emp.derivedNetSalary).toLocaleString('en-IN')}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Executive Boardroom Modal */}
      {isBoardroomOpen && (
        <ExecutiveBoardroomModal
          isOpen={isBoardroomOpen}
          onClose={() => setIsBoardroomOpen(false)}
          records={records}
          reconciliations={reconciliations}
          metrics={metrics}
          deptSummary={deptSummary}
          currentMonth={currentMonth}
        />
      )}
    </header>
  );
};
