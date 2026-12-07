import React, { useState, useMemo, useEffect } from 'react';
import {
  LayoutDashboard,
  Upload,
  Users,
  UserPlus,
  Clock,
  CheckCheck,
  FileSpreadsheet,
  Building2,
  ShieldCheck,
  Shield,
  Landmark,
  Receipt,
  TrendingUp,
  Sparkles,
  Award,
  Briefcase,
  BookOpen,
  Search,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  X,
  UserX,
  DollarSign,
  Lock,
  ArrowRight,
  SlidersHorizontal,
  Archive,
  PanelLeftClose,
  PanelLeft,
  Check,
  FolderKanban,
  BarChart3,
} from 'lucide-react';
import { ActiveTabId } from './NavigationTabs';
import { BIModuleTab } from '../types/managementBI';
import { HRPersonnelUser } from '../types/accessControl';
import { useRedTheme } from '../context/RedThemeContext';
import {
  ROLE_DISPLAY_LABELS,
  getDashboardTabLabel,
  getDefaultLandingTabForRole,
  getRoleCapabilities,
  getRoleDisplayLabel,
  getUserInitials,
  isTabAllowedForRole,
} from '../utils/rolePermissions';

export {
  ROLE_DISPLAY_LABELS,
  getDefaultLandingTabForRole,
  getRoleDisplayLabel,
  getUserInitials,
  isTabAllowedForRole,
};

export interface AppSidebarProps {
  activeTab: ActiveTabId;
  onTabChange: (tab: ActiveTabId) => void;
  mismatchCount?: number;
  totalRecords?: number;
  currentMonth: string;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  activeManagementBiSubTab?: BIModuleTab;
  onSelectManagementBiSubTab?: (subTab: BIModuleTab) => void;
  onOpenESS?: () => void;
  onOpenFresherGuide?: () => void;
  activeUser?: HRPersonnelUser;
  activeRole?: string;
  onOpenAddonModal?: () => void;
  addonComponentsCount?: number;
}

interface NavSubItem {
  id: BIModuleTab;
  label: string;
  icon: React.ReactNode;
  shortKpi?: string;
}

interface NavItem {
  id: ActiveTabId;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  badge?: string;
  badgeType?: 'neutral' | 'success' | 'warning' | 'info';
  description?: string;
  subItems?: NavSubItem[];
}

interface NavSection {
  id: string;
  title: string;
  subtitle: string;
  items: NavItem[];
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  activeTab,
  onTabChange,
  mismatchCount = 0,
  totalRecords = 12,
  currentMonth,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  activeManagementBiSubTab = 'executive',
  onSelectManagementBiSubTab,
  onOpenESS,
  onOpenFresherGuide,
  activeUser,
  activeRole,
  onOpenAddonModal,
  addonComponentsCount = 0,
}) => {
  const sidebarInitials = getUserInitials(activeUser?.name);
  const sidebarDisplayName = activeUser?.name || getRoleDisplayLabel(activeRole || 'ADMIN', 'Administrator');
  const sidebarRoleSubtitle = getRoleDisplayLabel(
    activeRole,
    activeUser?.designation || activeUser?.department || 'Corporate HR Lead'
  );
  const roleCaps = useMemo(() => getRoleCapabilities(activeRole), [activeRole]);
  const dashboardTabLabel = useMemo(() => getDashboardTabLabel(activeRole), [activeRole]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isBiSubMenuExpanded, setIsBiSubMenuExpanded] = useState(true);
  const [hoveredItemState, setHoveredItemState] = useState<{
    item: NavItem;
    top: number;
  } | null>(null);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const { themeConfig, isDarkMode } = useRedTheme();

  // Navigation data structured into role-isolated functional modules
  const navSections: NavSection[] = useMemo(() => {
    const rawSections: NavSection[] = [
      {
        id: 'overview',
        title: 'COMMAND & WORKFLOW',
        subtitle: 'Module workspace & core actions',
        items: [
          {
            id: 'dashboard',
            label: dashboardTabLabel,
            shortLabel: dashboardTabLabel,
            icon: <LayoutDashboard className="w-4 h-4" />,
            badge: 'Live',
            badgeType: 'info',
            description: `${roleCaps.moduleBadge} home dashboard & status overview`,
          },
          {
            id: 'upload',
            label: 'Payroll Run Execution',
            shortLabel: 'Payroll Run',
            icon: <Upload className="w-4 h-4" />,
            badge: '3-Step',
            badgeType: 'info',
            description: 'Guided monthly ingestion, column mapping & calculation',
          },
        ],
      },
      {
        id: 'workforce',
        title: 'WORKFORCE & TALENT',
        subtitle: 'Master records & employee onboarding',
        items: [
          {
            id: 'employee',
            label: 'Employee Directory',
            shortLabel: 'Directory',
            icon: <Users className="w-4 h-4" />,
            badge: `${totalRecords} Staff`,
            badgeType: 'neutral',
            description: 'Master profiles, statutory KYC, bank IFSC & CTC status',
          },
          {
            id: 'joinees',
            label: 'Onboarding & KYC',
            shortLabel: 'Joiners',
            icon: <UserPlus className="w-4 h-4" />,
            badge: 'Joiners',
            badgeType: 'neutral',
            description: 'New joinee registration, document tracking & UAN setup',
          },
          {
            id: 'hr-matrix',
            label: 'Talent & 9-Box Matrix',
            shortLabel: '9-Box',
            icon: <Award className="w-4 h-4" />,
            badge: '9-Box',
            badgeType: 'neutral',
            description: 'Workforce performance vs potential distribution',
          },
          {
            id: 'recruitment',
            label: 'Talent Hiring Pipeline',
            shortLabel: 'Hiring',
            icon: <Briefcase className="w-4 h-4" />,
            description: 'Open job requisitions, hiring pipeline & candidate costs',
          },
        ],
      },
      {
        id: 'attendance',
        title: 'TIME & ATTENDANCE',
        subtitle: 'Biometrics, shifts & loss of pay',
        items: [
          {
            id: 'roster',
            label: 'Roster & Biometrics',
            shortLabel: 'Roster',
            icon: <Clock className="w-4 h-4" />,
            badge: 'Synced',
            badgeType: 'success',
            description: 'Biometric punch logs, shift schedules & monthly LOP audit',
          },
          {
            id: 'time-management',
            label: 'Time Desk & Approvals',
            shortLabel: 'Approvals & Time',
            icon: <Shield className="w-4 h-4 text-emerald-600" />,
            badge: '2-Level Rules',
            badgeType: 'info',
            description: 'Approval hierarchies, Excel bulk upload, live punches & regularizations',
          },
        ],
      },
      {
        id: 'payroll_processing',
        title: 'PAYROLL & DISBURSAL',
        subtitle: 'Validation, bank payout & registers',
        items: [
          {
            id: 'validation',
            label: 'Compliance Audit',
            shortLabel: 'Audit',
            icon: <CheckCheck className="w-4 h-4" />,
            badge: mismatchCount > 0 ? `${mismatchCount} Flags` : 'Passed',
            badgeType: mismatchCount > 0 ? 'warning' : 'success',
            description: '50% Wage Code compliance, tax audit & arithmetic verification',
          },
          {
            id: 'reports',
            label: 'Payslips & Bank File',
            shortLabel: 'Slips & Bank',
            icon: <FileSpreadsheet className="w-4 h-4" />,
            badge: 'Ready',
            badgeType: 'success',
            description: 'Bulk payslip generation & banking payment file export',
          },
          {
            id: 'archive',
            label: '5-Year Payroll Archive',
            shortLabel: 'Archive',
            icon: <Archive className="w-4 h-4" />,
            badge: '5-Yr JSON',
            badgeType: 'info',
            description: 'Historical registers, audit snapshots & JSON database',
          },
          {
            id: 'department',
            label: 'Cost Centers & Split',
            shortLabel: 'Cost Centers',
            icon: <Building2 className="w-4 h-4" />,
            description: 'Cost center allocation, department budgets & variance',
          },
          {
            id: 'ctc-master',
            label: 'CTC Master & Excel',
            shortLabel: 'CTC Master',
            icon: <DollarSign className="w-4 h-4 text-red-600" />,
            badge: 'Excel Template',
            badgeType: 'info',
            description: 'Download templates, bulk Excel upload & salary structures',
          },
        ],
      },
      {
        id: 'statutory',
        title: 'STATUTORY COMPLIANCE',
        subtitle: 'Remittances, challans & returns',
        items: [
          {
            id: 'pf',
            label: 'EPFO Provident Fund',
            shortLabel: 'EPFO PF',
            icon: <ShieldCheck className="w-4 h-4" />,
            badge: 'ECR',
            badgeType: 'info',
            description: 'EPFO Accounts 01, 02, 10, 21, 22 monthly ECR file export',
          },
          {
            id: 'esi',
            label: 'ESIC Health Insurance',
            shortLabel: 'ESIC',
            icon: <Shield className="w-4 h-4" />,
            badge: 'Form 5',
            badgeType: 'neutral',
            description: 'ESIC 0.75% employee & 3.25% employer return and challans',
          },
          {
            id: 'pt',
            label: 'Professional Tax (PT)',
            shortLabel: 'State PT',
            icon: <Landmark className="w-4 h-4" />,
            badge: 'Slabs',
            badgeType: 'neutral',
            description: 'State tax deductions (Karnataka, Maharashtra, Telangana, etc.)',
          },
          {
            id: 'tds',
            label: 'TDS Withholding (Sec 192)',
            shortLabel: 'TDS Sec 192',
            icon: <Receipt className="w-4 h-4" />,
            badge: 'Form 24Q',
            badgeType: 'neutral',
            description: 'Monthly TDS deduction, tax computation & quarterly Form 24Q',
          },
          {
            id: 'reconciliation',
            label: 'Variance & MoM Audit',
            shortLabel: 'Variance',
            icon: <TrendingUp className="w-4 h-4" />,
            description: 'Month-on-Month discrepancy detection and reconciliation',
          },
        ],
      },
      {
        id: 'governance',
        title: 'INSIGHTS & GOVERNANCE',
        subtitle: 'Executive analytics & security RBAC',
        items: [
          {
            id: 'bi-analytics',
            label: 'Management BI Suite',
            shortLabel: 'BI Analytics',
            icon: <Sparkles className="w-4 h-4" />,
            badge: '6 Views',
            badgeType: 'info',
            description: 'Workforce analytics, compensation, attrition & executive KPIs',
            subItems: [
              {
                id: 'executive',
                label: 'Executive Boardroom',
                icon: <LayoutDashboard className="w-3.5 h-3.5" />,
                shortKpi: 'High Level',
              },
              {
                id: 'headcount',
                label: 'Headcount Analytics',
                icon: <Users className="w-3.5 h-3.5" />,
                shortKpi: `${totalRecords} Staff`,
              },
              {
                id: 'attrition',
                label: 'Attrition & Retention',
                icon: <UserX className="w-3.5 h-3.5" />,
                shortKpi: 'Exits',
              },
              {
                id: 'payroll_cost',
                label: 'Cost & CTC Spend',
                icon: <DollarSign className="w-3.5 h-3.5" />,
                shortKpi: 'CTC Spend',
              },
              {
                id: 'salary',
                label: 'Salary Bands & Equity',
                icon: <Briefcase className="w-3.5 h-3.5" />,
                shortKpi: 'Bands',
              },
              {
                id: 'attendance',
                label: 'Attendance & LOP BI',
                icon: <Clock className="w-3.5 h-3.5" />,
                shortKpi: 'Loss of Pay',
              },
            ],
          },
          {
            id: 'company-hub',
            label: 'Company & Multi-Entity',
            shortLabel: 'Company Hub',
            icon: <Building2 className="w-4 h-4" />,
            description: 'Branches, legal corporate entities, shifts & policies',
          },
          {
            id: 'admin-access',
            label: 'Security & Access RBAC',
            shortLabel: 'Security',
            icon: <Lock className="w-4 h-4" />,
            badge: 'Admin',
            badgeType: 'neutral',
            description: 'User access levels, role presets & security audit trail',
          },
          {
            id: 'manual',
            label: 'Compliance User Manual',
            shortLabel: 'Manual',
            icon: <BookOpen className="w-4 h-4" />,
            description: 'Standard operating procedures, formulas & Indian compliance FAQ',
          },
        ],
      },
    ];

    return rawSections
      .map((sec) => ({
        ...sec,
        items: sec.items.filter((item) => isTabAllowedForRole(item.id, activeRole)),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [mismatchCount, totalRecords, activeRole, dashboardTabLabel, roleCaps.moduleBadge]);

  // Ensure the section containing the active tab is never collapsed
  useEffect(() => {
    const parentSection = navSections.find((sec) =>
      sec.items.some((it) => it.id === activeTab)
    );
    if (parentSection && collapsedSections[parentSection.id]) {
      setCollapsedSections((prev) => ({ ...prev, [parentSection.id]: false }));
    }
  }, [activeTab, navSections]);

  // Filter sections and items based on search query
  const filteredSections = useMemo(() => {
    if (!searchQuery.trim()) return navSections;
    const q = searchQuery.toLowerCase().trim();
    return navSections
      .map((sec) => {
        const filteredItems = sec.items.filter(
          (it) =>
            it.label.toLowerCase().includes(q) ||
            it.shortLabel?.toLowerCase().includes(q) ||
            (it.description && it.description.toLowerCase().includes(q)) ||
            (it.subItems && it.subItems.some((sub) => sub.label.toLowerCase().includes(q)))
        );
        return { ...sec, items: filteredItems };
      })
      .filter((sec) => sec.items.length > 0);
  }, [navSections, searchQuery]);

  const toggleSectionCollapse = (sectionId: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const handleItemClick = (item: NavItem) => {
    onTabChange(item.id);
    if (item.subItems && item.subItems.length > 0) {
      setIsBiSubMenuExpanded(true);
    }
    if (window.innerWidth < 1024) {
      onCloseMobile();
    }
  };

  const handleSubItemClick = (subId: BIModuleTab) => {
    onTabChange('bi-analytics');
    if (onSelectManagementBiSubTab) {
      onSelectManagementBiSubTab(subId);
    }
    if (window.innerWidth < 1024) {
      onCloseMobile();
    }
  };

  const renderBadge = (badge?: string, type?: 'neutral' | 'success' | 'warning' | 'info', isActive?: boolean) => {
    if (!badge) return null;

    if (isActive) {
      return (
        <span className={`shrink-0 text-[10px] font-mono font-bold tracking-tight px-1.5 py-0.5 rounded border ${
          isDarkMode
            ? 'text-white bg-rose-500/30 border-rose-400/40'
            : 'text-rose-700 bg-rose-50 border-rose-200'
        }`}>
          {badge}
        </span>
      );
    }

    switch (type) {
      case 'success':
        return (
          <span className={`shrink-0 text-[10px] font-mono font-medium px-1.5 py-0.5 rounded border ${
            isDarkMode
              ? 'text-emerald-400 bg-emerald-950/70 border-emerald-800/60'
              : 'text-emerald-700 bg-emerald-50 border-emerald-200'
          }`}>
            {badge}
          </span>
        );
      case 'warning':
        return (
          <span className={`shrink-0 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
            isDarkMode
              ? 'text-amber-300 bg-amber-950/80 border-amber-700/60'
              : 'text-amber-800 bg-amber-50 border-amber-200'
          }`}>
            {badge}
          </span>
        );
      case 'info':
        return (
          <span className={`shrink-0 text-[10px] font-mono font-medium px-1.5 py-0.5 rounded border ${
            isDarkMode
              ? 'text-sky-300 bg-sky-950/70 border-sky-800/60'
              : 'text-sky-700 bg-sky-50 border-sky-200'
          }`}>
            {badge}
          </span>
        );
      case 'neutral':
      default:
        return (
          <span className={`shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded border ${
            isDarkMode
              ? 'text-slate-400 bg-slate-800/90 border-slate-700/70'
              : 'text-slate-600 bg-slate-100 border-slate-200'
          }`}>
            {badge}
          </span>
        );
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          aria-hidden="true"
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 lg:hidden transition-opacity"
        />
      )}

      {/* Main Sidebar Shell */}
      <aside
        aria-label="Application Navigation"
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col border-r transition-all duration-300 ease-in-out select-none ${
          isDarkMode
            ? 'bg-[#0A0F1D] text-slate-200 border-slate-800/90 shadow-2xl'
            : 'bg-white text-slate-800 border-slate-200/90 shadow-md'
        } ${isCollapsed ? 'w-20' : 'w-72'} ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* INSTITUTIONAL BRAND HEADER */}
        <div className={`h-16 px-3.5 flex items-center justify-between border-b shrink-0 ${
          isDarkMode ? 'bg-[#070B16] border-slate-800/90' : 'bg-slate-50 border-slate-200'
        }`}>
          <div className="flex items-center space-x-3 overflow-hidden min-w-0">
            {/* Banking Shield / Monogram Icon */}
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-emerald-500 flex items-center justify-center text-white font-black text-sm shadow-md shrink-0 border border-white/20">
              NX
            </div>

            {!isCollapsed && (
              <div className="truncate min-w-0">
                <div className="text-xs font-black tracking-tight flex items-center space-x-1.5">
                  <span className={`truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>NEXGEN PAYROLL</span>
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded uppercase border ${
                    isDarkMode ? roleCaps.accentBadgeDarkClass : roleCaps.accentBadgeLightClass
                  }`}>
                    Core
                  </span>
                </div>
                <div className={`text-[10px] font-medium truncate flex items-center gap-1 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  <span>{roleCaps.moduleBadge}</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-1 shrink-0">
            {/* Desktop Collapse / Expand Toggle Button */}
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? 'Expand sidebar navigation' : 'Collapse sidebar navigation'}
              title={isCollapsed ? 'Expand sidebar (Maximize menu)' : 'Collapse sidebar (Maximize workspace)'}
              className={`hidden lg:flex items-center justify-center p-1.5 rounded-lg border transition-all cursor-pointer ${
                isDarkMode
                  ? 'text-slate-400 hover:text-white hover:bg-slate-800/80 border-transparent hover:border-slate-700/80'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 border-transparent hover:border-slate-300'
              }`}
            >
              {isCollapsed ? (
                <PanelLeft className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            {/* Mobile Close Drawer Button */}
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close mobile navigation"
              className={`lg:hidden p-1.5 rounded-lg transition ${
                isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* BANKING ACCOUNT & CYCLE STRIP */}
        {!isCollapsed && (
          <div className={`px-3.5 py-2.5 border-b shrink-0 ${
            isDarkMode ? 'bg-[#080D1A] border-slate-800/80' : 'bg-slate-100/70 border-slate-200'
          }`}>
            <div className="flex items-center justify-between text-xs">
              <span className={`font-medium tracking-tight text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Accounting Period:
              </span>
              <span className={`font-mono font-bold text-[11px] px-1.5 py-0.5 rounded border ${
                isDarkMode ? 'text-slate-100 bg-slate-900/90 border-slate-700/80' : 'text-slate-900 bg-white border-slate-200'
              }`}>
                {currentMonth}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px]">
              <div className="flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse ring-2 ring-emerald-500/20" />
                <span className={`font-medium text-[11px] ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  Active Cycle
                </span>
              </div>
              <span className={`font-mono text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {totalRecords} Enrolled
              </span>
            </div>
          </div>
        )}

        {/* SEARCH & MENU FILTER BAR */}
        {!isCollapsed && (
          <div className="px-3 pt-2.5 pb-1.5 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Search menus or modules..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full rounded-lg pl-8 pr-7 py-1.5 text-xs transition-all font-sans border focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                  isDarkMode
                    ? 'bg-[#0D1426] border-slate-800 text-white placeholder-slate-500 hover:border-slate-700'
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 hover:border-slate-300 focus:bg-white'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search filter"
                  className={`absolute right-2.5 top-2 text-xs font-bold ${
                    isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-800'
                  }`}
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        )}

        {/* MAIN NAVIGATION SCROLLABLE AREA */}
        <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
          {filteredSections.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-400">
              <p>No navigation items match &ldquo;{searchQuery}&rdquo;</p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-2 text-xs text-rose-400 hover:underline cursor-pointer"
              >
                Reset search
              </button>
            </div>
          ) : (
            filteredSections.map((section) => {
              const isSectionCollapsed = !!collapsedSections[section.id] && !searchQuery;

              return (
                <div key={section.id} className="space-y-1">
                  {/* Section Title Header (Clickable Accordion) */}
                  {!isCollapsed ? (
                    <button
                      type="button"
                      onClick={() => toggleSectionCollapse(section.id)}
                      className={`w-full px-2 pt-1.5 pb-1 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase transition-colors cursor-pointer group ${
                        isDarkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <div className="flex items-center space-x-1.5 truncate">
                        <span className="truncate">{section.title}</span>
                      </div>
                      <div className="flex items-center space-x-1 shrink-0">
                        <span className={`text-[9px] font-mono ${
                          isDarkMode ? 'text-slate-400 group-hover:text-slate-300' : 'text-slate-500 group-hover:text-slate-700'
                        }`}>
                          {section.items.length}
                        </span>
                        <ChevronDown
                          className={`w-3 h-3 transition-transform duration-200 ${
                            isDarkMode
                              ? 'text-slate-400 group-hover:text-slate-300'
                              : 'text-slate-500 group-hover:text-slate-700'
                          } ${isSectionCollapsed ? '-rotate-90' : 'rotate-0'}`}
                        />
                      </div>
                    </button>
                  ) : (
                    /* Divider line when rail is collapsed */
                    <div className={`my-1 border-t mx-2 ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'}`} />
                  )}

                  {/* Section Items (shown if not collapsed) */}
                  {!isSectionCollapsed && (
                    <div className="space-y-0.5">
                      {section.items.map((item) => {
                        const isActive = activeTab === item.id;
                        const hasSubItems = !!item.subItems && item.subItems.length > 0;

                        return (
                          <div
                            key={item.id}
                            className="relative"
                          >
                            {/* Primary Navigation Item Row */}
                            <div
                              className={`relative flex items-center rounded-lg transition-all duration-150 ${
                                isActive
                                  ? isDarkMode
                                    ? 'bg-slate-800/90 text-white font-semibold shadow-xs border border-slate-700/80'
                                    : roleCaps.accentLightNavActiveClass
                                  : isDarkMode
                                  ? 'text-slate-300 hover:text-white hover:bg-slate-800/50 border border-transparent'
                                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                              }`}
                            >
                              {/* Left Vertical High-Contrast Active Indicator */}
                              {isActive && (
                                <span className={`absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full ${
                                  isDarkMode ? roleCaps.accentGlowBarClass : roleCaps.accentBarClass
                                }`} />
                              )}

                              {/* Clickable Area for Menu Item Navigation */}
                              <button
                                type="button"
                                onClick={() => handleItemClick(item)}
                                onMouseEnter={(e) => {
                                  if (isCollapsed) {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    setHoveredItemState({
                                      item,
                                      top: rect.top + rect.height / 2,
                                    });
                                  }
                                }}
                                onMouseLeave={() => {
                                  if (isCollapsed) {
                                    setHoveredItemState(null);
                                  }
                                }}
                                title={item.shortLabel || item.label}
                                className={`flex-1 min-w-0 flex items-center text-xs text-left cursor-pointer transition-colors ${
                                  isCollapsed
                                    ? 'justify-center p-2.5'
                                    : 'px-2.5 py-2'
                                }`}
                              >
                                {/* Consistent Icon Container */}
                                <div
                                  className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                                    isActive
                                      ? isDarkMode
                                        ? roleCaps.accentIconBoxDarkClass
                                        : roleCaps.accentIconBoxLightClass
                                      : isDarkMode
                                      ? 'bg-slate-800/90 text-slate-300 border border-slate-700/60'
                                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                                  }`}
                                >
                                  {item.icon}
                                </div>

                                {!isCollapsed && (
                                  <span className="ml-2.5 truncate font-medium text-[12.5px] tracking-tight">
                                    {item.label}
                                  </span>
                                )}
                              </button>

                              {/* Right-Hand Badges & Dropdown Trigger (Non-overlapping) */}
                              {!isCollapsed && (
                                <div className="flex items-center space-x-1.5 pr-2 shrink-0">
                                  {renderBadge(item.badge, item.badgeType, isActive)}

                                  {hasSubItems && (
                                    <button
                                      type="button"
                                      aria-label={`Toggle ${item.label} submenu`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setIsBiSubMenuExpanded(!isBiSubMenuExpanded);
                                      }}
                                      className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700/60 transition cursor-pointer"
                                    >
                                      <ChevronDown
                                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                          isBiSubMenuExpanded ? 'rotate-180 text-rose-400' : 'rotate-0'
                                        }`}
                                      />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Sub-items for Management BI (Expandable Dropdown Menu) */}
                            {!isCollapsed && hasSubItems && isBiSubMenuExpanded && (
                              <div className={`mt-1 ml-4 pl-3.5 border-l-2 space-y-1 ${
                                isDarkMode ? 'border-slate-800' : 'border-slate-200'
                              }`}>
                                {item.subItems!.map((sub) => {
                                  const isSubActive =
                                    isActive && activeManagementBiSubTab === sub.id;

                                  return (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      onClick={() => handleSubItemClick(sub.id)}
                                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[11.5px] transition cursor-pointer ${
                                        isSubActive
                                          ? isDarkMode
                                            ? 'bg-rose-950/60 text-rose-300 font-bold border border-rose-800/70 border-l-2 border-l-rose-500 shadow-xs'
                                            : 'bg-rose-50 text-rose-700 font-bold border border-rose-200 border-l-2 border-l-rose-500 shadow-xs'
                                          : isDarkMode
                                          ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                      }`}
                                    >
                                      <div className="flex items-center space-x-2 min-w-0 flex-1">
                                        <div className={`shrink-0 ${
                                          isSubActive
                                            ? isDarkMode ? 'text-rose-400' : 'text-rose-600'
                                            : isDarkMode ? 'text-slate-400' : 'text-slate-500'
                                        }`}>
                                          {sub.icon}
                                        </div>
                                        <span className="truncate text-left">{sub.label}</span>
                                      </div>

                                      {sub.shortKpi && (
                                        <span className={`text-[10px] font-mono shrink-0 ml-1.5 ${
                                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                                        }`}>
                                          {sub.shortKpi}
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* INSTITUTIONAL BOTTOM FOOTER & USER PROFILE */}
        <div className={`p-3 border-t shrink-0 space-y-2 ${
          isDarkMode ? 'border-slate-800/90 bg-[#070B16]' : 'border-slate-200 bg-slate-50'
        }`}>
          {!isCollapsed ? (
            <div className="space-y-1.5">
              {/* User Session Profile Card */}
              <div className="flex items-center justify-between px-1.5 py-1 text-xs">
                <div className="flex items-center space-x-2.5 truncate">
                  <div className={`w-8 h-8 rounded-lg border flex items-center justify-center text-xs font-bold shrink-0 shadow-xs ${
                    isDarkMode
                      ? 'bg-gradient-to-tr from-slate-700 to-slate-800 border-slate-600 text-white'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}>
                    {sidebarInitials}
                  </div>
                  <div className="truncate">
                    <div className={`font-bold text-xs truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {sidebarDisplayName}
                    </div>
                    <div className={`text-[10.5px] truncate flex items-center gap-1 ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="truncate">{sidebarRoleSubtitle}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Monthly Addon Components Modal Button (Payroll & Admin Only) */}
              {onOpenAddonModal && roleCaps.canManageAddonComponents && (
                <button
                  type="button"
                  onClick={onOpenAddonModal}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium rounded-lg border transition cursor-pointer ${
                    isDarkMode
                      ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800'
                      : 'bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border-slate-200 shadow-xs'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Monthly Components (+/-)</span>
                  </div>
                  {addonComponentsCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded bg-emerald-600 text-white text-[10px] font-mono font-bold">
                      {addonComponentsCount}
                    </span>
                  )}
                </button>
              )}

              {/* Switch to Employee Self Service Button (Admin Only) */}
              {onOpenESS && roleCaps.isAdmin && (
                <button
                  type="button"
                  onClick={onOpenESS}
                  className={`w-full flex items-center justify-center space-x-2 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition cursor-pointer ${
                    isDarkMode
                      ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800'
                      : 'bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border-slate-200 shadow-xs'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>Switch to Employee ESS</span>
                </button>
              )}
            </div>
          ) : (
            /* Collapsed Rail Action Buttons */
            <div className="flex flex-col items-center space-y-2">
              {onOpenAddonModal && roleCaps.canManageAddonComponents && (
                <button
                  type="button"
                  onClick={onOpenAddonModal}
                  title="Monthly Salary Components (+/-)"
                  className={`p-2 rounded-lg border transition cursor-pointer ${
                    isDarkMode
                      ? 'bg-slate-800 text-slate-300 hover:text-white border-slate-700'
                      : 'bg-white text-slate-700 hover:text-slate-900 border-slate-200 shadow-xs'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4 text-emerald-500" />
                </button>
              )}
              <div
                title={`${sidebarDisplayName} • ${sidebarRoleSubtitle}`}
                className={`w-8 h-8 rounded-lg border flex items-center justify-center text-xs font-bold cursor-pointer ${
                  isDarkMode
                    ? 'bg-gradient-to-tr from-slate-700 to-slate-800 border-slate-600 text-white'
                    : 'bg-white border-slate-300 text-slate-800 shadow-xs'
                }`}
              >
                {sidebarInitials}
              </div>
            </div>
          )}
        </div>

        {/* FIXED POSITION HOVER POPOVER FOR COLLAPSED SIDEBAR (Never clipped by overflow-y-auto) */}
        {isCollapsed && hoveredItemState && (
          <div
            style={{
              top: `${Math.max(16, Math.min(window.innerHeight - 200, hoveredItemState.top))}px`,
              transform: 'translateY(-50%)',
              left: '84px',
            }}
            onMouseEnter={() => setHoveredItemState(hoveredItemState)}
            onMouseLeave={() => setHoveredItemState(null)}
            className={`fixed z-[9999] w-72 rounded-2xl p-3.5 shadow-2xl text-xs pointer-events-auto backdrop-blur-md animate-fadeIn ring-1 border ${
              isDarkMode
                ? 'bg-[#0D152A] border-slate-700/90 text-slate-200 ring-white/10'
                : 'bg-white border-slate-200 text-slate-800 ring-black/5 shadow-2xl'
            }`}
          >
            {/* Header with Title and Badge */}
            <div className={`font-bold flex items-center justify-between pb-2 border-b ${
              isDarkMode ? 'border-slate-800 text-white' : 'border-slate-100 text-slate-900'
            }`}>
              <div className="flex items-center space-x-2 truncate">
                <div className="w-6 h-6 rounded-md bg-rose-500/20 text-rose-500 border border-rose-500/40 flex items-center justify-center shrink-0">
                  {hoveredItemState.item.icon}
                </div>
                <span className={`truncate font-bold text-sm tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  {hoveredItemState.item.label}
                </span>
              </div>
              {renderBadge(hoveredItemState.item.badge, hoveredItemState.item.badgeType, false)}
            </div>

            {hoveredItemState.item.description && (
              <p className={`text-[11.5px] mt-2 leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                {hoveredItemState.item.description}
              </p>
            )}

            {/* Quick Action Button */}
            <button
              type="button"
              onClick={() => {
                handleItemClick(hoveredItemState.item);
                setHoveredItemState(null);
              }}
              className="mt-2.5 w-full flex items-center justify-center space-x-1.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold transition cursor-pointer shadow-xs active:scale-95"
            >
              <span>Go to {hoveredItemState.item.shortLabel || hoveredItemState.item.label}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {/* Sub-Items if Management BI */}
            {hoveredItemState.item.subItems && hoveredItemState.item.subItems.length > 0 && (
              <div className={`mt-2.5 pt-2 border-t space-y-1 ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                <span className={`text-[9.5px] font-bold uppercase tracking-wider block mb-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Sub-Views:
                </span>
                {hoveredItemState.item.subItems.map((sub) => {
                  const isSubActive =
                    activeTab === hoveredItemState.item.id && activeManagementBiSubTab === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        handleSubItemClick(sub.id);
                        setHoveredItemState(null);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                        isSubActive
                          ? isDarkMode
                            ? 'bg-rose-950/80 text-rose-300 font-bold border border-rose-800/80'
                            : 'bg-rose-50 text-rose-700 font-bold border border-rose-200'
                          : isDarkMode
                            ? 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                            : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center space-x-2 truncate">
                        <span className="shrink-0">{sub.icon}</span>
                        <span className="truncate">{sub.label}</span>
                      </div>
                      {sub.shortKpi && (
                        <span className="text-[10px] text-slate-400 font-mono shrink-0 ml-1">
                          {sub.shortKpi}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </aside>
    </>
  );
};
