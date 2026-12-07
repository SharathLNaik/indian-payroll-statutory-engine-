import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  Command,
  ArrowRight,
  Sparkles,
  Layers,
  FileSpreadsheet,
  Clock,
  ShieldCheck,
  Building2,
  Users,
  Compass,
  Download,
  Plus,
  RefreshCw,
  X,
  Keyboard,
  Sliders,
  DollarSign,
  TrendingUp,
  Award,
  Check,
  Calculator,
  UserPlus,
  Briefcase,
  Cpu,
  FileCheck2,
} from 'lucide-react';
import { ActiveTabId } from './NavigationTabs';
import { getRoleCapabilities, isTabAllowedForRole } from '../utils/rolePermissions';

export interface ShortcutAction {
  id: string;
  title: string;
  category: 'Core Payroll' | 'Statutory' | 'Executive BI' | 'Governance' | 'Quick Actions';
  tabId?: ActiveTabId;
  shortcut: string;
  shortcutKeyName: string;
  altKeyNumber?: string;
  description: string;
  icon: React.ReactNode;
  action?: () => void;
  keywords?: string[];
}

export interface GlobalShortcutManagerProps {
  activeTab: ActiveTabId;
  onTabChange: (tab: ActiveTabId) => void;
  on1ClickUpdate?: () => void;
  onOpenAddonModal?: () => void;
  onOpenRegisterCompany?: () => void;
  onOpenConfig?: () => void;
  onDownloadPackage?: () => void;
  isOpen?: boolean;
  onClose?: () => void;
  activeRole?: string;
}

export const GlobalShortcutManager: React.FC<GlobalShortcutManagerProps> = ({
  activeTab,
  onTabChange,
  on1ClickUpdate,
  onOpenAddonModal,
  onOpenRegisterCompany,
  onOpenConfig,
  onDownloadPackage,
  isOpen: externalIsOpen,
  onClose: externalOnClose,
  activeRole,
}) => {
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isCheatSheetOpen, setIsCheatSheetOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [hudToast, setHudToast] = useState<{ message: string; shortcut: string } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const resultsContainerRef = useRef<HTMLDivElement>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sync with external modal control if provided
  useEffect(() => {
    if (externalIsOpen !== undefined) {
      setIsPaletteOpen(externalIsOpen);
    }
  }, [externalIsOpen]);

  const handleClosePalette = () => {
    setIsPaletteOpen(false);
    if (externalOnClose) externalOnClose();
  };

  const showToast = (message: string, shortcut: string) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setHudToast({ message, shortcut });
    toastTimeoutRef.current = setTimeout(() => {
      setHudToast(null);
    }, 2000);
  };

  // Define All Power-User Shortcut Actions
  const shortcutActions: ShortcutAction[] = useMemo(() => [
    // Core Payroll Pipeline
    {
      id: 'tab-dashboard',
      title: 'Payroll Dashboard & Health',
      category: 'Core Payroll',
      tabId: 'dashboard',
      shortcut: 'Alt + 1',
      shortcutKeyName: '1',
      altKeyNumber: '1',
      description: 'Monthly payroll sign-off, overall wage overview and health scorecard',
      icon: <Layers className="w-4 h-4 text-indigo-400" />,
      keywords: ['home', 'main', 'overview', 'summary'],
    },
    {
      id: 'tab-upload',
      title: 'Upload Register & 48-Col Mapping',
      category: 'Core Payroll',
      tabId: 'upload',
      shortcut: 'Alt + 2',
      shortcutKeyName: '2',
      altKeyNumber: '2',
      description: 'Ingest monthly Excel payroll spreadsheets and review auto-column mappings',
      icon: <FileSpreadsheet className="w-4 h-4 text-blue-400" />,
      keywords: ['upload', 'excel', 'import', 'xlsx', 'csv', 'columns', 'mapping'],
    },
    {
      id: 'tab-roster',
      title: 'Shift Rosters & Biometric Punches',
      category: 'Core Payroll',
      tabId: 'roster',
      shortcut: 'Alt + 3',
      shortcutKeyName: '3',
      altKeyNumber: '3',
      description: 'Biometric thumb logs, 6-grace late mark rules, and 48-hour flexible Saturday off',
      icon: <Clock className="w-4 h-4 text-purple-400" />,
      keywords: ['attendance', 'punches', 'late', 'grace', 'saturday', 'lop', 'shift'],
    },
    {
      id: 'tab-validation',
      title: 'Gross & Deductions Audit (50% Wage Code)',
      category: 'Core Payroll',
      tabId: 'validation',
      shortcut: 'Alt + 4',
      shortcutKeyName: '4',
      altKeyNumber: '4',
      description: 'Zero-discrepancy math audit, 50% basic salary wage code rule, and variances',
      icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
      keywords: ['audit', 'mismatch', 'gross', 'deductions', 'discrepancy', '50%', 'wage code'],
    },
    {
      id: 'tab-reports',
      title: 'Reports, Payslips & Bank NEFT',
      category: 'Core Payroll',
      tabId: 'reports',
      shortcut: 'Alt + 5',
      shortcutKeyName: '5',
      altKeyNumber: '5',
      description: 'Generate bulk PDF payslips with QR authentication codes and bank NEFT transfer file',
      icon: <Download className="w-4 h-4 text-teal-400" />,
      keywords: ['payslips', 'bank', 'neft', 'slips', 'export', 'download', 'pdf'],
    },
    {
      id: 'tab-reconciliation',
      title: 'Reconciliation & Variance Summary',
      category: 'Core Payroll',
      tabId: 'reconciliation',
      shortcut: 'Alt + 6',
      shortcutKeyName: '6',
      altKeyNumber: '6',
      description: 'Side-by-side reconciliation between uploaded client registers and computed outputs',
      icon: <FileCheck2 className="w-4 h-4 text-cyan-400" />,
      keywords: ['reconciliation', 'variance', 'difference', 'compare'],
    },

    // Statutory Compliance
    {
      id: 'tab-pf',
      title: 'Statutory EPFO PF (ECR Return File)',
      category: 'Statutory',
      tabId: 'pf',
      shortcut: 'Alt + P',
      shortcutKeyName: 'p',
      description: 'EPFO 12% EE & ER contributions, Accounts 01/10/21/22 and #~# ECR return',
      icon: <Building2 className="w-4 h-4 text-amber-400" />,
      keywords: ['provident fund', 'epf', 'ecr', 'pension', 'eps', 'uan', 'statutory'],
    },
    {
      id: 'tab-esi',
      title: 'Statutory ESIC Health Insurance',
      category: 'Statutory',
      tabId: 'esi',
      shortcut: 'Alt + E',
      shortcutKeyName: 'e',
      description: '0.75% EE & 3.25% ER contributions, ₹21,000 threshold, and Form 5 return',
      icon: <Building2 className="w-4 h-4 text-rose-400" />,
      keywords: ['esi', 'esic', 'medical', 'insurance', 'ip number'],
    },
    {
      id: 'tab-pt',
      title: 'Professional Tax (Multi-State Slabs)',
      category: 'Statutory',
      tabId: 'pt',
      shortcut: 'Alt + T',
      shortcutKeyName: 't',
      description: 'State PT calculation for Karnataka, Maharashtra (Feb ₹300), Telangana, Gujarat',
      icon: <Building2 className="w-4 h-4 text-orange-400" />,
      keywords: ['pt', 'professional tax', 'state', 'karnataka', 'maharashtra'],
    },
    {
      id: 'tab-tds',
      title: 'Income Tax TDS (Section 192)',
      category: 'Statutory',
      tabId: 'tds',
      shortcut: 'Alt + I',
      shortcutKeyName: 'i',
      description: 'Monthly TDS withholding, Old vs New tax regimes comparison, and Form 24Q data',
      icon: <Calculator className="w-4 h-4 text-blue-400" />,
      keywords: ['tds', 'tax', 'income tax', 'form 16', 'regime', 'section 192'],
    },

    // Executive BI & Talent
    {
      id: 'tab-bi',
      title: 'Executive BI & Financial Spend Analytics',
      category: 'Executive BI',
      tabId: 'bi-analytics',
      shortcut: 'Alt + B',
      shortcutKeyName: 'b',
      description: 'Real-time CTC spend, department cost distribution, variance vs prior month',
      icon: <TrendingUp className="w-4 h-4 text-indigo-400" />,
      keywords: ['bi', 'analytics', 'cfo', 'spend', 'ctc', 'cost', 'variance'],
    },
    {
      id: 'tab-matrix',
      title: 'Talent & HR Matrix (9-Box Grid)',
      category: 'Executive BI',
      tabId: 'hr-matrix',
      shortcut: 'Alt + H',
      shortcutKeyName: 'h',
      description: '9-Box performance vs potential talent matrix and compensation percentiles',
      icon: <Award className="w-4 h-4 text-emerald-400" />,
      keywords: ['talent', '9 box', 'potential', 'performance', 'matrix'],
    },
    {
      id: 'tab-dept',
      title: 'Department Unit Economics',
      category: 'Executive BI',
      tabId: 'department',
      shortcut: 'Alt + D',
      shortcutKeyName: 'd',
      description: 'Headcount and compensation breakdown across business units',
      icon: <Users className="w-4 h-4 text-cyan-400" />,
      keywords: ['department', 'unit economics', 'sales', 'engineering', 'ops'],
    },

    // Workforce & Governance
    {
      id: 'tab-joinees',
      title: 'New Joinee Onboarding Master',
      category: 'Governance',
      tabId: 'joinees',
      shortcut: 'Alt + J',
      shortcutKeyName: 'j',
      description: 'Employee enrollment, KYC documentation, UAN generation, and CTC allocation',
      icon: <UserPlus className="w-4 h-4 text-emerald-400" />,
      keywords: ['joinees', 'onboarding', 'new hire', 'joiner'],
    },
    {
      id: 'tab-company-hub',
      title: 'Company & Multi-Entity Hub',
      category: 'Governance',
      tabId: 'company-hub',
      shortcut: 'Alt + C',
      shortcutKeyName: 'c',
      description: 'Manage legal entities, branch offices, GSTIN, PAN, and corporate shift configurations',
      icon: <Building2 className="w-4 h-4 text-amber-400" />,
      keywords: ['company', 'branches', 'entity', 'gstin', 'pan', 'registration'],
    },
    {
      id: 'tab-admin-access',
      title: 'Admin Access Control & RBAC',
      category: 'Governance',
      tabId: 'admin-access',
      shortcut: 'Alt + A',
      shortcutKeyName: 'a',
      description: 'User access levels, permissions, roles, and immutable tamper-evident audit logs',
      icon: <ShieldCheck className="w-4 h-4 text-purple-400" />,
      keywords: ['admin', 'rbac', 'roles', 'permissions', 'audit trail'],
    },
    {
      id: 'tab-manual',
      title: 'Executive User Manual & Tour Guide',
      category: 'Governance',
      tabId: 'manual',
      shortcut: 'Alt + M',
      shortcutKeyName: 'm',
      description: 'Strategic 9-stop executive tour, 12-chapter manual, formulas, and custom rule requests',
      icon: <Compass className="w-4 h-4 text-cyan-400" />,
      keywords: ['manual', 'tour', 'help', 'guide', 'sop', 'walkthrough'],
    },

    // Quick Actions
    {
      id: 'action-sync',
      title: '1-Click Sync Engine',
      category: 'Quick Actions',
      shortcut: 'Ctrl + Shift + S',
      shortcutKeyName: 'sync',
      description: 'Reconcile attendance, roster grace marks, and statutory taxes instantly',
      icon: <RefreshCw className="w-4 h-4 text-cyan-400" />,
      action: on1ClickUpdate,
      keywords: ['sync', 'refresh', 'recalculate', 'update'],
    },
    {
      id: 'action-addon',
      title: 'Add Monthly Salary Component',
      category: 'Quick Actions',
      shortcut: 'Alt + N',
      shortcutKeyName: 'n',
      description: 'Define dynamic monthly bonuses, incentives, or loan deduction components',
      icon: <Plus className="w-4 h-4 text-indigo-400" />,
      action: onOpenAddonModal,
      keywords: ['component', 'addon', 'bonus', 'allowance', 'deduction', 'incentive'],
    },
    {
      id: 'action-package',
      title: 'Download Board Dossier (.ZIP)',
      category: 'Quick Actions',
      shortcut: 'Ctrl + Shift + D',
      shortcutKeyName: 'dossier',
      description: 'Export complete monthly ZIP archive with bank sheets, ECR returns, and PDF slips',
      icon: <Download className="w-4 h-4 text-emerald-400" />,
      action: onDownloadPackage,
      keywords: ['dossier', 'zip', 'package', 'download all', 'archive'],
    },
    {
      id: 'action-edit-company',
      title: 'Edit Company Configuration',
      category: 'Quick Actions',
      shortcut: 'Alt + Shift + C',
      shortcutKeyName: 'edit-co',
      description: 'Modify company legal name, logo image, and working hours',
      icon: <Building2 className="w-4 h-4 text-white" />,
      action: onOpenConfig,
      keywords: ['edit company', 'branding', 'logo', 'name'],
    },
    {
      id: 'action-register-company',
      title: 'Register New Company Entity',
      category: 'Quick Actions',
      shortcut: 'Alt + Shift + R',
      shortcutKeyName: 'reg-co',
      description: 'Register a new legal subsidiary, branch office, or joint venture',
      icon: <Plus className="w-4 h-4 text-amber-400" />,
      action: onOpenRegisterCompany,
      keywords: ['register company', 'add entity', 'branch'],
    },
    {
      id: 'action-shortcuts-help',
      title: 'Keyboard Shortcuts Reference Sheet',
      category: 'Quick Actions',
      shortcut: '?',
      shortcutKeyName: '?',
      description: 'View the complete cheat sheet of all available power-user hotkeys',
      icon: <Keyboard className="w-4 h-4 text-amber-300" />,
      action: () => setIsCheatSheetOpen(true),
      keywords: ['shortcuts', 'hotkeys', 'cheat sheet', 'keyboard', 'help'],
    },
  ].filter((item) => {
    if (!activeRole) return true;
    if (item.tabId && !isTabAllowedForRole(item.tabId, activeRole)) return false;
    const roleCaps = getRoleCapabilities(activeRole);
    if (item.id === 'action-addon' && !roleCaps.canManageAddonComponents) return false;
    if (item.id === 'action-package' && !roleCaps.canDownloadMasterZip) return false;
    if (item.id === 'action-edit-company' && !roleCaps.canEditCompanyConfig) return false;
    if (item.id === 'action-register-company' && !roleCaps.canRegisterCompany) return false;
    return true;
  }), [
    activeRole,
    on1ClickUpdate,
    onOpenAddonModal,
    onDownloadPackage,
    onOpenConfig,
    onOpenRegisterCompany,
  ]);

  // Global Keyboard Listener for direct shortcuts & palette opening
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeElement = document.activeElement;
      const isInputFocused =
        activeElement instanceof HTMLInputElement ||
        activeElement instanceof HTMLTextAreaElement ||
        (activeElement as HTMLElement)?.isContentEditable;

      // 1. Ctrl+K or Cmd+K: Open/close Command Palette (always allowed)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
        return;
      }

      // 2. Escape: Close palette or cheat sheet
      if (e.key === 'Escape') {
        if (isPaletteOpen) {
          setIsPaletteOpen(false);
          if (externalOnClose) externalOnClose();
        }
        if (isCheatSheetOpen) {
          setIsCheatSheetOpen(false);
        }
        return;
      }

      // 3. Question mark (?) to open Cheat Sheet (only when not typing in an input)
      if (e.key === '?' && !isInputFocused) {
        e.preventDefault();
        setIsCheatSheetOpen((prev) => !prev);
        return;
      }

      // 4. Ctrl+Shift+S: 1-Click Sync Engine
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (on1ClickUpdate) {
          on1ClickUpdate();
          showToast('Triggered 1-Click Sync Engine', 'Ctrl+Shift+S');
        }
        return;
      }

      // 5. Ctrl+Shift+D: Download Board Dossier
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (onDownloadPackage) {
          onDownloadPackage();
          showToast('Downloading Complete Payroll Package ZIP', 'Ctrl+Shift+D');
        }
        return;
      }

      // 6. Direct Alt + Key combinations for rapid tab switching
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const key = e.key.toLowerCase();

        // Check if Alt + Shift combinations
        if (e.shiftKey) {
          if (key === 'c' && onOpenConfig) {
            e.preventDefault();
            onOpenConfig();
            showToast('Opened Edit Company', 'Alt+Shift+C');
            return;
          }
          if (key === 'r' && onOpenRegisterCompany) {
            e.preventDefault();
            onOpenRegisterCompany();
            showToast('Opened Register Company', 'Alt+Shift+R');
            return;
          }
        }

        // Direct Alt+Key matching
        const matchingAction = shortcutActions.find(
          (act) => act.shortcutKeyName === key || act.altKeyNumber === key
        );

        if (matchingAction) {
          e.preventDefault();
          if (matchingAction.tabId) {
            onTabChange(matchingAction.tabId);
            showToast(`Switched to ${matchingAction.title}`, matchingAction.shortcut);
          } else if (matchingAction.action) {
            matchingAction.action();
            showToast(`Executed ${matchingAction.title}`, matchingAction.shortcut);
          }
          return;
        }
      }

      // 7. Arrow keys '[' and ']' or Ctrl+Left / Ctrl+Right to cycle tabs (when not typing in an input)
      if (!isInputFocused && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tabList: ActiveTabId[] = [
          'dashboard',
          'bi-analytics',
          'upload',
          'roster',
          'validation',
          'pf',
          'esi',
          'pt',
          'tds',
          'reports',
          'reconciliation',
          'joinees',
          'company-hub',
          'admin-access',
          'manual',
        ];

        const currentIndex = tabList.indexOf(activeTab);
        if (currentIndex !== -1) {
          if (e.key === ']' || e.key === 'l') {
            e.preventDefault();
            const nextTab = tabList[(currentIndex + 1) % tabList.length];
            onTabChange(nextTab);
            showToast(`Next Tab: ${nextTab.toUpperCase()}`, ']');
          } else if (e.key === '[' || e.key === 'j') {
            e.preventDefault();
            const prevTab = tabList[(currentIndex - 1 + tabList.length) % tabList.length];
            onTabChange(prevTab);
            showToast(`Previous Tab: ${prevTab.toUpperCase()}`, '[');
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isPaletteOpen,
    isCheatSheetOpen,
    activeTab,
    onTabChange,
    on1ClickUpdate,
    onOpenAddonModal,
    onDownloadPackage,
    onOpenConfig,
    onOpenRegisterCompany,
    shortcutActions,
    externalOnClose,
  ]);

  // Focus input when palette opens
  useEffect(() => {
    if (isPaletteOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      setSelectedIndex(0);
    } else {
      setQuery('');
    }
  }, [isPaletteOpen]);

  // Filter actions based on search query
  const filteredActions = useMemo(() => {
    if (!query.trim()) return shortcutActions;
    const q = query.toLowerCase().trim();
    return shortcutActions.filter((act) => {
      const matchTitle = act.title.toLowerCase().includes(q);
      const matchDesc = act.description.toLowerCase().includes(q);
      const matchCategory = act.category.toLowerCase().includes(q);
      const matchShortcut = act.shortcut.toLowerCase().includes(q);
      const matchKeywords = act.keywords?.some((k) => k.toLowerCase().includes(q));
      return matchTitle || matchDesc || matchCategory || matchShortcut || matchKeywords;
    });
  }, [query, shortcutActions]);

  // Handle arrow key navigation inside the palette
  const handlePaletteKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredActions.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredActions.length) % Math.max(1, filteredActions.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = filteredActions[selectedIndex];
      if (selected) {
        executeAction(selected);
      }
    }
  };

  const executeAction = (action: ShortcutAction) => {
    if (action.tabId) {
      onTabChange(action.tabId);
      showToast(`Switched to ${action.title}`, action.shortcut);
    } else if (action.action) {
      action.action();
      showToast(`Triggered ${action.title}`, action.shortcut);
    }
    handleClosePalette();
  };

  return (
    <>
      {/* 1. Sleek Floating HUD Toast on Shortcut Switch */}
      {hudToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 text-white px-5 py-2.5 rounded-full shadow-2xl border border-slate-700 backdrop-blur-md flex items-center space-x-3 text-xs font-semibold animate-fadeIn">
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 animate-spin" />
          <span>{hudToast.message}</span>
          <kbd className="font-mono text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">
            {hudToast.shortcut}
          </kbd>
        </div>
      )}

      {/* 2. Global Command Palette & Tab Switcher Modal (Ctrl+K) */}
      {isPaletteOpen && (
        <div
          id="global-command-palette-backdrop"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-20 px-4 animate-fadeIn"
          onClick={handleClosePalette}
        >
          <div
            id="global-command-palette-container"
            className="bg-[#0F172A] border border-slate-700/80 rounded-2xl sm:rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handlePaletteKeyDown}
          >
            {/* Top Search Bar */}
            <div className="px-4 py-3.5 border-b border-slate-800 flex items-center space-x-3 bg-slate-900/80">
              <Search className="w-5 h-5 text-cyan-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                placeholder="Type to switch tab or run command... (e.g. PF, Audit, Roster, 1-Click Sync)"
                className="w-full bg-transparent text-white placeholder-slate-500 focus:outline-hidden text-sm font-medium"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-slate-400 hover:text-white p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <div className="flex items-center space-x-1.5 shrink-0 text-slate-400">
                <kbd className="font-mono text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">
                  ESC
                </kbd>
              </div>
            </div>

            {/* Actions List */}
            <div
              ref={resultsContainerRef}
              className="p-2 overflow-y-auto space-y-1 divide-y divide-slate-800/40 flex-1 max-h-[55vh]"
            >
              {filteredActions.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">
                  <Command className="w-8 h-8 mx-auto text-slate-600 mb-2 opacity-60" />
                  <div className="font-semibold text-slate-400">No matching tabs or actions found</div>
                  <p className="text-slate-500 mt-1">
                    Try searching for &quot;PF&quot;, &quot;Roster&quot;, &quot;Audit&quot;, or press <kbd className="px-1.5 py-0.5 bg-slate-800 rounded font-mono">?</kbd> for help.
                  </p>
                </div>
              ) : (
                filteredActions.map((action, idx) => {
                  const isSelected = idx === selectedIndex;
                  const isActiveTab = action.tabId === activeTab;
                  return (
                    <button
                      key={action.id}
                      type="button"
                      onClick={() => executeAction(action)}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`w-full flex items-center justify-between p-2.5 rounded-xl transition text-left cursor-pointer group ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'hover:bg-slate-800/60 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0 pr-2">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition ${
                            isSelected
                              ? 'bg-white/20 border-white/30 text-white'
                              : 'bg-slate-800 border-slate-700 text-cyan-400'
                          }`}
                        >
                          {action.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-bold truncate">
                              {action.title}
                            </span>
                            {isActiveTab && (
                              <span
                                className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded-full ${
                                  isSelected
                                    ? 'bg-white text-indigo-900'
                                    : 'bg-indigo-500/30 text-cyan-300 border border-cyan-400/30'
                                }`}
                              >
                                Active
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-[11px] truncate mt-0.5 ${
                              isSelected ? 'text-indigo-100' : 'text-slate-400'
                            }`}
                          >
                            {action.description}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 shrink-0">
                        <span
                          className={`text-[10px] hidden sm:inline-block font-medium px-2 py-0.5 rounded-md ${
                            isSelected ? 'bg-indigo-700/60 text-indigo-100' : 'bg-slate-900 text-slate-500'
                          }`}
                        >
                          {action.category}
                        </span>
                        <kbd
                          className={`font-mono text-xs px-2 py-0.5 rounded border font-semibold ${
                            isSelected
                              ? 'bg-white text-slate-900 border-white shadow-xs'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {action.shortcut}
                        </kbd>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Bottom Footer Info Strip */}
            <div className="px-4 py-2.5 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between text-[11px] text-slate-400">
              <div className="flex items-center space-x-3">
                <span className="flex items-center space-x-1">
                  <kbd className="px-1.5 py-0.5 bg-slate-800 rounded font-mono text-[10px] border border-slate-700">↑</kbd>
                  <kbd className="px-1.5 py-0.5 bg-slate-800 rounded font-mono text-[10px] border border-slate-700">↓</kbd>
                  <span className="ml-1">Navigate</span>
                </span>
                <span className="flex items-center space-x-1">
                  <kbd className="px-1.5 py-0.5 bg-slate-800 rounded font-mono text-[10px] border border-slate-700">↵</kbd>
                  <span className="ml-1">Select</span>
                </span>
                <span className="flex items-center space-x-1">
                  <kbd className="px-1.5 py-0.5 bg-slate-800 rounded font-mono text-[10px] border border-slate-700">[</kbd>
                  <kbd className="px-1.5 py-0.5 bg-slate-800 rounded font-mono text-[10px] border border-slate-700">]</kbd>
                  <span className="ml-1">Prev/Next Tab</span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  handleClosePalette();
                  setIsCheatSheetOpen(true);
                }}
                className="text-cyan-400 hover:text-cyan-300 flex items-center space-x-1 font-semibold cursor-pointer"
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>All Shortcuts (?)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Keyboard Shortcuts Reference Cheat Sheet Modal (?) */}
      {isCheatSheetOpen && (
        <div
          id="keyboard-shortcuts-cheatsheet-backdrop"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setIsCheatSheetOpen(false)}
        >
          <div
            id="keyboard-shortcuts-cheatsheet-container"
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-xs">
                  <Keyboard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Global Keyboard Shortcuts Manager</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Navigate between all payroll tabs without clicking
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCheatSheetOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
              {/* Quick Switch Hint */}
              <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3.5 text-indigo-900 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    Press <kbd className="px-2 py-0.5 bg-white border border-indigo-300 font-mono font-bold rounded text-indigo-950">Ctrl + K</kbd> anywhere to open the live Command Palette.
                  </span>
                </div>
                <span className="font-semibold text-[11px] text-indigo-700">Zero Clicks Needed</span>
              </div>

              {/* Categorized Hotkeys */}
              <div className="space-y-4">
                <div>
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2">
                    Core Payroll Tabs
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { key: 'Alt + 1', label: 'Payroll Overview Dashboard' },
                      { key: 'Alt + 2', label: 'Upload & 48-Col Mapping' },
                      { key: 'Alt + 3', label: 'Shift Rosters & Biometrics' },
                      { key: 'Alt + 4', label: 'Gross & Deductions Audit' },
                      { key: 'Alt + 5', label: 'Reports, Slips & Bank NEFT' },
                      { key: 'Alt + 6', label: 'Reconciliation Summary' },
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-slate-50"
                      >
                        <span className="text-slate-700 font-medium">{item.label}</span>
                        <kbd className="font-mono text-xs font-bold bg-white text-indigo-700 px-2 py-0.5 rounded border border-slate-300 shadow-2xs">
                          {item.key}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2">
                    Statutory &amp; Tax Compliance
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { key: 'Alt + P', label: 'Statutory EPFO PF (ECR)' },
                      { key: 'Alt + E', label: 'Statutory ESIC Health' },
                      { key: 'Alt + T', label: 'Professional Tax (PT Slabs)' },
                      { key: 'Alt + I', label: 'Income Tax TDS (Sec 192)' },
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-slate-50"
                      >
                        <span className="text-slate-700 font-medium">{item.label}</span>
                        <kbd className="font-mono text-xs font-bold bg-white text-indigo-700 px-2 py-0.5 rounded border border-slate-300 shadow-2xs">
                          {item.key}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2">
                    Executive BI &amp; Governance
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { key: 'Alt + B', label: 'Executive BI Analytics' },
                      { key: 'Alt + H', label: 'Talent & HR Matrix' },
                      { key: 'Alt + D', label: 'Department Unit Economics' },
                      { key: 'Alt + J', label: 'New Joinee Onboarding' },
                      { key: 'Alt + C', label: 'Company Hub & Multi-Branch' },
                      { key: 'Alt + A', label: 'Admin Access Control & RBAC' },
                      { key: 'Alt + M', label: 'Executive User Manual & Tour' },
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-slate-50"
                      >
                        <span className="text-slate-700 font-medium">{item.label}</span>
                        <kbd className="font-mono text-xs font-bold bg-white text-indigo-700 px-2 py-0.5 rounded border border-slate-300 shadow-2xs">
                          {item.key}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2">
                    Power Actions &amp; Navigation
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { key: 'Ctrl + Shift + S', label: 'Trigger 1-Click Sync Engine' },
                      { key: 'Ctrl + Shift + D', label: 'Download Board Dossier (.ZIP)' },
                      { key: 'Alt + N', label: 'Add Monthly Salary Component' },
                      { key: '[  /  ]', label: 'Previous / Next Tab Sequence' },
                      { key: 'Ctrl + K', label: 'Open Command Palette' },
                      { key: '?', label: 'Open Keyboard Shortcuts Guide' },
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-slate-50"
                      >
                        <span className="text-slate-700 font-medium">{item.label}</span>
                        <kbd className="font-mono text-xs font-bold bg-white text-slate-900 px-2 py-0.5 rounded border border-slate-300 shadow-2xs">
                          {item.key}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 flex items-center justify-between">
              <span className="text-slate-500 text-[11px]">
                Tip: Press <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded font-mono">Esc</kbd> anytime to dismiss overlays.
              </span>
              <button
                type="button"
                onClick={() => setIsCheatSheetOpen(false)}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
