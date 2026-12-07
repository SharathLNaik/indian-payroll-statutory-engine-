import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { ArrowLeft, CheckCircle2, Info, X } from 'lucide-react';
import { Header } from './components/Header';
import { WorkflowStepper, WorkflowStepId } from './components/WorkflowStepper';
import { NavigationTabs, ActiveTabId } from './components/NavigationTabs';
import { DashboardView } from './components/DashboardView';
import { UploadView } from './components/UploadView';
import { ColumnMappingModal } from './components/ColumnMappingModal';
import { ValidationView } from './components/ValidationView';
import { PFModuleView } from './components/PFModuleView';
import { ESIModuleView } from './components/ESIModuleView';
import { PTModuleView } from './components/PTModuleView';
import { TDSModuleView } from './components/TDSModuleView';
import { DepartmentReportView } from './components/DepartmentReportView';
import { EmployeeReportView } from './components/EmployeeReportView';
import { ReconciliationView } from './components/ReconciliationView';
import { DownloadPackageView } from './components/DownloadPackageView';
import { DataDictionaryModal } from './components/DataDictionaryModal';
import { RosterBiometricView } from './components/RosterBiometricView';
import { TimeManagementView } from './components/TimeManagementView';
import { ReportsView } from './components/ReportsView';
import { NewJoineeMasterView } from './components/NewJoineeMasterView';
import { AdminAccessControlView } from './components/AdminAccessControlView';
import { UserManualView } from './components/UserManualView';
import { AIHRChatbotModal } from './components/AIHRChatbotModal';
import { FresherGuideModal } from './components/FresherGuideModal';
import { LoginPortalView } from './components/LoginPortalView';
import { EmployeePortalView } from './components/EmployeePortalView';
import { ManagementDashboardView } from './components/ManagementDashboardView';
import { CompanyHubHRView } from './components/companyHub/CompanyHubHRView';
import { BIHRAnalyticsDashboard } from './components/BIHRAnalyticsDashboard';
import { ManagementBIModule } from './components/managementBI/ManagementBIModule';
import { HRMatrixView } from './components/HRMatrixView';
import { RecruitmentModelView } from './components/RecruitmentModelView';
import { PayrollArchiveModule } from './components/PayrollArchiveModule';
import { CompanyHRConfigModal } from './components/CompanyHRConfigModal';
import { CompanyRegistrationModal } from './components/CompanyRegistrationModal';
import { AddonComponentsModal } from './components/AddonComponentsModal';
import { GlobalShortcutManager } from './components/GlobalShortcutManager';
import { CTCManagerView } from './components/CTCManagerView';
import { AuthSession } from './types/auth';
import { createProfileFromPayrollRow } from './utils/employeePortalUtils';
import { useRedTheme } from './context/RedThemeContext';

import {
  AddonComponent,
  ColumnMappingItem,
  ESIConfig,
  MasterPayrollRow,
  PFConfig,
  PTSlabRule,
} from './types/payroll';
import {
  BiometricPunchRecord,
  HRRole,
  NewJoineeMaster,
  RosterConfig,
} from './types/rosterBiometric';
import {
  HRPersonnelUser,
  AuditTrailEntry,
} from './types/accessControl';
import {
  DEFAULT_ROSTER_CONFIG,
  SAMPLE_BIOMETRIC_PUNCH_RECORDS,
  SAMPLE_NEW_JOINEES,
} from './data/sampleRosterBiometricData';
import { CompanyHRConfig } from './types/companyDashboard';
import { DEFAULT_COMPANY_HR_CONFIG } from './utils/dashboardDiscrepancyEngine';
import {
  SAMPLE_HR_PERSONNEL,
  SAMPLE_AUDIT_TRAIL,
  createScopesFromPreset,
} from './data/sampleAccessControlData';
import {
  SAMPLE_PAYROLL_REGISTER,
  STARTER_SKL_PAYROLL,
  generateStarterEmployeesForCompany,
} from './data/samplePayrollData';
import {
  getSavedColumnMappings,
  recognizeColumns,
  saveColumnMappings,
  normalizeUploadedPayrollRows,
} from './utils/columnRecognizer';
import { generatePunchesForPayrollEmployees } from './utils/rosterBiometricEngine';
import { validatePayrollRegister } from './utils/validator';
import { DEFAULT_PF_CONFIG } from './utils/pfEngine';
import { DEFAULT_ESI_CONFIG } from './utils/esiEngine';
import { DEFAULT_PT_SLABS } from './utils/ptEngine';
import {
  getActiveMonth,
  getMonthStore,
  saveMonthStore,
  setActiveMonth,
  getSavedAddonComponents,
  saveAddonComponents,
} from './utils/storage';
import { downloadMasterExcelTemplate } from './utils/templateGenerator';
import { downloadCompletePayrollPackageZip } from './utils/exportUtils';
import { MASTER_DATA_DICTIONARY } from './data/dataDictionary';
import { AppSidebar, getDefaultLandingTabForRole, isTabAllowedForRole } from './components/AppSidebar';
import { getRoleCapabilities } from './utils/rolePermissions';
import { HRDashboardView } from './components/workspaces/HRDashboardView';
import { PayrollDashboardView } from './components/workspaces/PayrollDashboardView';
import { FinanceDashboardView } from './components/workspaces/FinanceDashboardView';
import { BIModuleTab } from './types/managementBI';
import {
  clearAuthSession,
  isAuthSessionRemembered,
  loadAuthSession,
  saveAuthSession,
} from './utils/authSessionStorage';

const TAB_METADATA: Record<ActiveTabId, { category: string; title: string }> = {
  'bi-analytics': { category: 'Management BI & Executive', title: 'Management BI & Analytics Suite' },
  'dashboard': { category: 'Management BI & Executive', title: 'Executive Sign-off & Health Oversight' },
  'archive': { category: 'Core Payroll Run', title: '5-Year Payroll Archive & JSON DB' },
  'hr-matrix': { category: 'Management BI & Executive', title: 'Talent & HR Matrix' },
  'upload': { category: 'Core Payroll Run', title: 'Ingestion & Upload' },
  'validation': { category: 'Core Payroll Run', title: 'Data Audit & Validation' },
  'roster': { category: 'Core Payroll Run', title: 'Roster & Biometrics' },
  'time-management': { category: 'Core Payroll Run', title: 'Time Management & Attendance' },
  'reports': { category: 'Core Payroll Run', title: 'Comprehensive Reports' },
  'department': { category: 'Core Payroll Run', title: 'Department Summary' },
  'employee': { category: 'Core Payroll Run', title: 'Employee Register' },
  'pf': { category: 'Statutory & Tax Compliance', title: 'PF Engine (EPFO ECR)' },
  'esi': { category: 'Statutory & Tax Compliance', title: 'ESI Engine (ESIC Form 5)' },
  'pt': { category: 'Statutory & Tax Compliance', title: 'Professional Tax (PT Slabs)' },
  'tds': { category: 'Statutory & Tax Compliance', title: 'TDS & Tax Engine (Section 192)' },
  'reconciliation': { category: 'Statutory & Tax Compliance', title: 'Reconciliation & Variance Audit' },
  'joinees': { category: 'Workforce & Governance', title: 'New Joinee Onboarding' },
  'recruitment': { category: 'Workforce & Governance', title: 'Recruitment & Candidate Cost' },
  'company-hub': { category: 'Workforce & Governance', title: 'Company & Multi-Entity Hub' },
  'admin-access': { category: 'Workforce & Governance', title: 'Admin Access & RBAC' },
  'ctc-master': { category: 'Core Payroll Run', title: 'Employee CTC Master & Salary Structures' },
  'manual': { category: 'Workforce & Governance', title: 'User Manual & SOP' },
};

function resolvePersonnelFromSession(
  session: AuthSession | null,
  personnelList: HRPersonnelUser[]
): HRPersonnelUser {
  if (session && session.userType !== 'EMPLOYEE') {
    const emailLower = String(session.email || '').toLowerCase();
    const codeLower = String(session.employeeCode || '').toLowerCase();
    const matched = personnelList.find(
      (u) =>
        (emailLower && String(u.email || '').toLowerCase() === emailLower) ||
        (codeLower && String(u.employeeCode || '').toLowerCase() === codeLower)
    );
    if (matched) return matched;

    const preset = session.rolePreset || 'ADMIN';
    return {
      id: `USR-SESSION-${session.role || 'ADMIN'}`,
      employeeCode: session.employeeCode || 'SYS-USR-01',
      name: session.displayName || 'System User',
      email: session.email || 'admin@company.com',
      department: session.department || 'Corporate Operations',
      designation: session.designation || session.role || 'Administrator',
      rolePreset: preset,
      status: 'ACTIVE',
      ...createScopesFromPreset(preset),
      lastLogin: session.loginTime || 'Just now',
      createdAt: new Date().toISOString().split('T')[0],
      notes: 'Session-authenticated portal user.',
    };
  }

  return (
    personnelList.find((u) => u.email === 'admin@company.com') ||
    personnelList.find((u) => u.email === 'priyanka.s@company.com') ||
    personnelList[0] ||
    SAMPLE_HR_PERSONNEL[0]
  );
}

function getWorkflowStepForTab(tab: ActiveTabId): WorkflowStepId {
  if (tab === 'upload') return 'upload';
  if (tab === 'validation') return 'validate';
  if (tab === 'reconciliation') return 'reconciliation';
  return 'select-month';
}

export default function App() {
  const { themeConfig, themeMode, isDarkMode } = useRedTheme();
  // 1. Month and Workflow Navigation State
  const [currentMonth, setCurrentMonth] = useState<string>(() => getActiveMonth());
  const [activeWorkflowStep, setActiveWorkflowStep] = useState<WorkflowStepId>(() =>
    getWorkflowStepForTab(getDefaultLandingTabForRole(loadAuthSession()?.role))
  );
  const [activeTab, setActiveTab] = useState<ActiveTabId>(() =>
    getDefaultLandingTabForRole(loadAuthSession()?.role)
  );
  const [tabHistory, setTabHistory] = useState<ActiveTabId[]>(() => [
    getDefaultLandingTabForRole(loadAuthSession()?.role),
  ]);

  const handleNavigateWithHistory = useCallback((tab: ActiveTabId) => {
    setTabHistory((prev) => [...prev, tab]);
    setActiveTab(tab);
  }, []);

  const handleBack = useCallback(() => {
    if (tabHistory.length > 1) {
      const nextHistory = [...tabHistory];
      nextHistory.pop();
      const prev = nextHistory[nextHistory.length - 1] || 'dashboard';
      setTabHistory(nextHistory);
      setActiveTab(prev);
    } else {
      setActiveTab('dashboard');
    }
  }, [tabHistory]);

  // Left-Hand Sidebar Navigation State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [activeManagementBiSubTab, setActiveManagementBiSubTab] = useState<BIModuleTab>('executive');

  // 2. Data & Layers State - check localStorage first so user uploaded files and edits persist across refreshes
  const [rawRows, setRawRows] = useState<MasterPayrollRow[]>(() => {
    try {
      const activeM = getActiveMonth();
      const existing = getMonthStore(activeM);
      if (existing && existing.layer1OriginalInput && existing.layer1OriginalInput.length > 0) {
        return existing.layer1OriginalInput;
      }
    } catch (e) {
      console.warn('Error reading stored payroll rows', e);
    }
    return SAMPLE_PAYROLL_REGISTER;
  });
  const [rawHeaders, setRawHeaders] = useState<string[]>(() => {
    try {
      const activeM = getActiveMonth();
      const existing = getMonthStore(activeM);
      if (existing && existing.layer1OriginalInput && existing.layer1OriginalInput.length > 0) {
        return Object.keys(existing.layer1OriginalInput[0] || {});
      }
    } catch (e) {
      console.warn('Error reading stored payroll headers', e);
    }
    return Object.keys(SAMPLE_PAYROLL_REGISTER[0] || {});
  });
  const [customMappings, setCustomMappings] = useState<Record<string, string>>(() =>
    getSavedColumnMappings()
  );

  // 3. Statutory Configuration State with persistent backup
  const [pfConfig, setPfConfig] = useState<PFConfig>(() => {
    try {
      const saved = localStorage.getItem('payroll_pf_config');
      return saved ? JSON.parse(saved) : DEFAULT_PF_CONFIG;
    } catch {
      return DEFAULT_PF_CONFIG;
    }
  });
  const [esiConfig, setEsiConfig] = useState<ESIConfig>(() => {
    try {
      const saved = localStorage.getItem('payroll_esi_config');
      return saved ? JSON.parse(saved) : DEFAULT_ESI_CONFIG;
    } catch {
      return DEFAULT_ESI_CONFIG;
    }
  });
  const [ptSlabs, setPtSlabs] = useState<PTSlabRule[]>(() => {
    try {
      const saved = localStorage.getItem('payroll_pt_slabs');
      return saved ? JSON.parse(saved) : DEFAULT_PT_SLABS;
    } catch {
      return DEFAULT_PT_SLABS;
    }
  });

  // Persistent sync for statutory configs
  useEffect(() => {
    try {
      localStorage.setItem('payroll_pf_config', JSON.stringify(pfConfig));
    } catch (e) {
      console.warn('Error saving pf config', e);
    }
  }, [pfConfig]);

  useEffect(() => {
    try {
      localStorage.setItem('payroll_esi_config', JSON.stringify(esiConfig));
    } catch (e) {
      console.warn('Error saving esi config', e);
    }
  }, [esiConfig]);

  useEffect(() => {
    try {
      localStorage.setItem('payroll_pt_slabs', JSON.stringify(ptSlabs));
    } catch (e) {
      console.warn('Error saving pt slabs', e);
    }
  }, [ptSlabs]);

  // 4. Modal Visibility State
  const [isMappingModalOpen, setIsMappingModalOpen] = useState(false);
  const [isDataDictionaryOpen, setIsDataDictionaryOpen] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(true);

  // 5. Roster, Biometrics, New Joinee & RBAC State
  const [rosterConfig, setRosterConfig] = useState<RosterConfig>(() => {
    try {
      const saved = localStorage.getItem(`payroll_roster_config_${getActiveMonth()}`);
      return saved ? JSON.parse(saved) : DEFAULT_ROSTER_CONFIG;
    } catch {
      return DEFAULT_ROSTER_CONFIG;
    }
  });
  const [companyConfigs, setCompanyConfigs] = useState<Record<string, CompanyHRConfig>>(() => {
    const baseDefaults: Record<string, CompanyHRConfig> = {
      'NexGen Technologies India Pvt Ltd': {
        ...DEFAULT_COMPANY_HR_CONFIG,
        companyName: 'NexGen Technologies India Pvt Ltd',
      },
      'NexGen Digital Solutions Pvt Ltd': {
        ...DEFAULT_COMPANY_HR_CONFIG,
        companyName: 'NexGen Digital Solutions Pvt Ltd',
        cinNumber: 'U72200KA2021PTC148922',
        epfoCode: 'BGBNG0045678000',
        esicCode: '53000456780001001',
        disbursementBankName: 'ICICI Bank',
        disbursementAccountNumber: '001205009841',
      },
      'SKL Infotech': {
        ...DEFAULT_COMPANY_HR_CONFIG,
        companyName: 'SKL Infotech',
        cinNumber: 'U72900KA2023PTC178942',
        panNumber: 'AABCS2442K',
        tanNumber: 'BLRS24420K',
        gstinNumber: '29AABCS2442K1Z8',
        epfoCode: 'BGBNG0088990000',
        esicCode: '53000889900001001',
        disbursementBankName: 'HDFC Bank',
        disbursementAccountNumber: '50200024420088',
      },
    };
    try {
      const saved = localStorage.getItem('payroll_all_company_configs');
      const parsed = saved ? JSON.parse(saved) : {};
      return { ...baseDefaults, ...parsed };
    } catch {
      return baseDefaults;
    }
  });

  const [registeredEntities, setRegisteredEntities] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('payroll_registered_entities');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.from(new Set(['NexGen Technologies India Pvt Ltd', 'NexGen Digital Solutions Pvt Ltd', 'SKL Infotech', ...parsed]));
    } catch {
      return ['NexGen Technologies India Pvt Ltd', 'NexGen Digital Solutions Pvt Ltd', 'SKL Infotech'];
    }
  });

  const [companyConfig, setCompanyConfig] = useState<CompanyHRConfig>(() => {
    try {
      const saved = localStorage.getItem('payroll_company_hr_config');
      return saved ? JSON.parse(saved) : DEFAULT_COMPANY_HR_CONFIG;
    } catch {
      return DEFAULT_COMPANY_HR_CONFIG;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('payroll_company_hr_config', JSON.stringify(companyConfig));
    } catch (e) {
      console.warn('Error saving company config', e);
    }
  }, [companyConfig]);

  const [punchRecords, setPunchRecords] = useState<BiometricPunchRecord[]>(() => {
    try {
      const saved = localStorage.getItem(`payroll_punch_records_${getActiveMonth()}`);
      return saved ? JSON.parse(saved) : SAMPLE_BIOMETRIC_PUNCH_RECORDS;
    } catch {
      return SAMPLE_BIOMETRIC_PUNCH_RECORDS;
    }
  });
  const [enrolledJoinees, setEnrolledJoinees] = useState<NewJoineeMaster[]>(() => {
    try {
      const saved = localStorage.getItem('payroll_enrolled_joinees');
      return saved ? JSON.parse(saved) : SAMPLE_NEW_JOINEES;
    } catch {
      return SAMPLE_NEW_JOINEES;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('payroll_enrolled_joinees', JSON.stringify(enrolledJoinees));
    } catch (e) {
      console.warn('Error saving enrolled joinees', e);
    }
  }, [enrolledJoinees]);

  const [activeRole, setActiveRole] = useState<HRRole>('ADMIN');

  // Persistent sync for roster config and punch records
  useEffect(() => {
    try {
      localStorage.setItem(`payroll_roster_config_${currentMonth}`, JSON.stringify(rosterConfig));
    } catch (e) {
      console.warn('Error saving roster config', e);
    }
  }, [rosterConfig, currentMonth]);

  useEffect(() => {
    try {
      localStorage.setItem(`payroll_punch_records_${currentMonth}`, JSON.stringify(punchRecords));
    } catch (e) {
      console.warn('Error saving punch records', e);
    }
  }, [punchRecords, currentMonth]);

  // 6. Admin Access Control & Granular HR Work Scopes State
  const [personnelList, setPersonnelList] = useState<HRPersonnelUser[]>(() => {
    try {
      const saved = localStorage.getItem('payroll_personnel_list');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingEmails = new Set(parsed.map((u: HRPersonnelUser) => String(u.email || '').toLowerCase()));
          const missingDefaults = SAMPLE_HR_PERSONNEL.filter(
            (def) => !existingEmails.has(def.email.toLowerCase())
          );
          return missingDefaults.length > 0 ? [...missingDefaults, ...parsed] : parsed;
        }
      }
      return SAMPLE_HR_PERSONNEL;
    } catch {
      return SAMPLE_HR_PERSONNEL;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('payroll_personnel_list', JSON.stringify(personnelList));
    } catch (e) {
      console.warn('Error saving personnel list', e);
    }
  }, [personnelList]);

  // 7. Authentication & Login Access State (Employee Self-Service & Admin Console)
  const [authSession, setAuthSession] = useState<AuthSession | null>(() => loadAuthSession());

  const [activeImpersonatedUser, setActiveImpersonatedUser] = useState<HRPersonnelUser>(() =>
    resolvePersonnelFromSession(authSession, personnelList)
  );
  const [auditTrail, setAuditTrail] = useState<AuditTrailEntry[]>(() => {
    try {
      const saved = localStorage.getItem('payroll_audit_trail');
      return saved ? JSON.parse(saved) : SAMPLE_AUDIT_TRAIL;
    } catch {
      return SAMPLE_AUDIT_TRAIL;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('payroll_audit_trail', JSON.stringify(auditTrail));
    } catch (e) {
      console.warn('Error saving audit trail', e);
    }
  }, [auditTrail]);

  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isFresherGuideOpen, setIsFresherGuideOpen] = useState(false);
  const [isCompanyConfigModalOpen, setIsCompanyConfigModalOpen] = useState(false);
  const [isCompanyRegistrationModalOpen, setIsCompanyRegistrationModalOpen] = useState(false);
  const [isAddonModalOpen, setIsAddonModalOpen] = useState(false);
  const [isGlobalShortcutsOpen, setIsGlobalShortcutsOpen] = useState(false);
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState<string>('ALL');

  // Auto-sync SKL Infotech starter records into rawRows if not present
  useEffect(() => {
    setRawRows((prev) => {
      const hasSkl = prev.some((r) => String(r.Company || '').toLowerCase() === 'skl infotech');
      if (!hasSkl) {
        return [...prev, ...STARTER_SKL_PAYROLL];
      }
      return prev;
    });
  }, []);

  const activeCompanyConfig = useMemo(() => {
    if (selectedCompanyFilter && selectedCompanyFilter !== 'ALL' && companyConfigs[selectedCompanyFilter]) {
      return companyConfigs[selectedCompanyFilter];
    }
    return companyConfig;
  }, [selectedCompanyFilter, companyConfigs, companyConfig]);

  const handleSelectCompany = useCallback((company: string) => {
    setSelectedCompanyFilter(company);
    if (company !== 'ALL') {
      const matched = companyConfigs[company] || {
        ...DEFAULT_COMPANY_HR_CONFIG,
        companyName: company,
      };
      setCompanyConfig(matched);
    }
  }, [companyConfigs]);

  const handleSaveCompanyConfig = useCallback((updated: CompanyHRConfig) => {
    setCompanyConfigs((prev) => {
      const next = { ...prev, [updated.companyName]: updated };
      try {
        localStorage.setItem('payroll_all_company_configs', JSON.stringify(next));
      } catch (e) {
        console.warn('Error saving all company configs', e);
      }
      return next;
    });
    setRegisteredEntities((prev) => {
      const next = Array.from(new Set([...prev, updated.companyName]));
      try {
        localStorage.setItem('payroll_registered_entities', JSON.stringify(next));
      } catch (e) {
        console.warn('Error saving registered entities', e);
      }
      return next;
    });
    setCompanyConfig(updated);
    setRawRows((prev) => {
      const hasRows = prev.some((r) => String(r.Company || '').toLowerCase() === updated.companyName.toLowerCase());
      if (!hasRows) {
        const starter = generateStarterEmployeesForCompany(updated.companyName);
        return [...prev, ...starter];
      }
      return prev;
    });
    setSelectedCompanyFilter(updated.companyName);
  }, []);

  const availableCompanies = useMemo(() => {
    const set = new Set<string>();
    registeredEntities.forEach((e) => set.add(e));
    Object.keys(companyConfigs).forEach((co) => set.add(co));
    if (companyConfig?.companyName) set.add(companyConfig.companyName);
    rawRows.forEach((r) => {
      const co = String(r.Company || r.Company_Code || '').trim();
      if (co) set.add(co);
    });
    return Array.from(set).filter(Boolean);
  }, [registeredEntities, companyConfigs, rawRows, companyConfig]);

  const effectiveRawRows = useMemo(() => {
    if (selectedCompanyFilter === 'ALL') return rawRows;
    const target = selectedCompanyFilter.trim().toLowerCase();
    return rawRows.filter((r) => {
      const co = String(r.Company || '').trim().toLowerCase();
      const coCode = String(r.Company_Code || '').trim().toLowerCase();
      return co === target || (coCode && coCode === target);
    });
  }, [rawRows, selectedCompanyFilter]);
  const [addonComponents, setAddonComponents] = useState<AddonComponent[]>(() =>
    getSavedAddonComponents(getActiveMonth())
  );
  const [is1ClickUpdating, setIs1ClickUpdating] = useState(false);
  const [actionToast, setActionToast] = useState<{
    title: string;
    description?: string;
    variant?: 'success' | 'info';
  } | null>(null);
  const actionToastTimerRef = useRef<number | null>(null);

  const triggerActionToast = useCallback(
    (title: string, description?: string, variant: 'success' | 'info' = 'success') => {
      setActionToast({ title, description, variant });
      if (actionToastTimerRef.current) {
        window.clearTimeout(actionToastTimerRef.current);
      }
      actionToastTimerRef.current = window.setTimeout(() => {
        setActionToast(null);
        actionToastTimerRef.current = null;
      }, 4200);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (actionToastTimerRef.current) {
        window.clearTimeout(actionToastTimerRef.current);
      }
    };
  }, []);

  // Active User Experience (Section 3: Employee Portal, HR/Payroll Control Center, Management Dashboard)
  const [activeExperience, setActiveExperience] = useState<'EMPLOYEE' | 'CONTROL_CENTER' | 'MANAGEMENT'>(() => {
    const saved = localStorage.getItem('payroll_active_experience');
    if (saved === 'EMPLOYEE' || saved === 'CONTROL_CENTER' || saved === 'MANAGEMENT') {
      return saved as any;
    }
    return 'CONTROL_CENTER';
  });

  const handleSelectExperience = useCallback((exp: 'EMPLOYEE' | 'CONTROL_CENTER' | 'MANAGEMENT') => {
    setActiveExperience(exp);
    localStorage.setItem('payroll_active_experience', exp);
  }, []);

  const handleLogin = useCallback((session: AuthSession, rememberDevice?: boolean) => {
    setAuthSession(session);
    saveAuthSession(session, rememberDevice ?? isAuthSessionRemembered());

    if (session.role !== 'EMPLOYEE' && session.userType !== 'EMPLOYEE') {
      const resolvedUser = resolvePersonnelFromSession(session, personnelList);
      setActiveImpersonatedUser(resolvedUser);
    }

    if (session.role === 'EMPLOYEE' || session.userType === 'EMPLOYEE') {
      handleSelectExperience('EMPLOYEE');
    } else if (session.role === 'MANAGEMENT') {
      handleSelectExperience('MANAGEMENT');
      setActiveTab('bi-analytics');
      setTabHistory(['bi-analytics']);
    } else {
      const landingTab = getDefaultLandingTabForRole(session.role);
      handleSelectExperience('CONTROL_CENTER');
      setActiveTab(landingTab);
      setTabHistory([landingTab]);
      setActiveWorkflowStep(getWorkflowStepForTab(landingTab));
    }
  }, [handleSelectExperience, personnelList]);

  useEffect(() => {
    if (authSession && authSession.userType !== 'EMPLOYEE' && !isTabAllowedForRole(activeTab, authSession.role)) {
      setActiveTab('dashboard');
    }
  }, [authSession, activeTab]);

  const handleLogout = useCallback(() => {
    setAuthSession(null);
    clearAuthSession();
  }, []);

  const handleSwitchToEmployeePortal = useCallback((targetCode?: string) => {
    if (authSession?.userType === 'ADMIN') {
      handleSelectExperience('EMPLOYEE');
      return;
    }
    const code = targetCode || (authSession?.userType === 'EMPLOYEE' ? authSession.employeeCode : null);
    const emp = (code ? rawRows.find((r) => r.Employee_Code === code) : null) || rawRows[0] || SAMPLE_PAYROLL_REGISTER[0];
    const profile = createProfileFromPayrollRow(emp);
    const employeeSession: AuthSession = {
      userType: 'EMPLOYEE',
      role: 'EMPLOYEE',
      employeeCode: profile.employeeCode,
      email: profile.email,
      displayName: profile.name,
      department: profile.department || emp.Department || 'Engineering & Technology',
      designation: profile.designation || emp.Designation || 'Software Engineer',
      employeeProfile: profile,
      loginTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    handleLogin(employeeSession);
  }, [rawRows, authSession, handleLogin, handleSelectExperience]);

  const handleSwitchToAdminConsole = useCallback(() => {
    const targetAdmin =
      personnelList.find((u) => u.email === 'admin@company.com') ||
      personnelList.find((u) => u.email === 'priyanka.s@company.com') ||
      personnelList[0] ||
      activeImpersonatedUser;
    setActiveImpersonatedUser(targetAdmin);
    const adminSession: AuthSession = {
      userType: 'ADMIN',
      role: 'ADMINISTRATOR',
      employeeCode: targetAdmin.employeeCode,
      email: targetAdmin.email,
      displayName: targetAdmin.name,
      department: targetAdmin.department,
      designation: targetAdmin.designation,
      rolePreset: targetAdmin.rolePreset,
      loginTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    handleLogin(adminSession);
  }, [personnelList, activeImpersonatedUser, handleLogin]);

  const handleSelectActiveUser = useCallback((user: HRPersonnelUser) => {
    setActiveImpersonatedUser(user);
    if (user.rolePreset !== 'CUSTOM') {
      setActiveRole(user.rolePreset as HRRole);
    }
  }, []);

  const handleChangeActiveRole = useCallback((role: HRRole) => {
    setActiveRole(role);
    const matched = personnelList.find((u) => u.rolePreset === role);
    if (matched) {
      setActiveImpersonatedUser(matched);
    }
  }, [personnelList]);

  // 1-Click Update action for instant synchronization
  const handle1ClickUpdate = useCallback(() => {
    setIs1ClickUpdating(true);
    setTimeout(() => {
      setIs1ClickUpdating(false);
      triggerActionToast(
        '1-Click Update Applied!',
        'Roster rules, biometric punch logs, 50% wage calculations, and statutory reports synchronized.',
        'success'
      );
    }, 650);
  }, [triggerActionToast]);

  const handleAddJoinee = useCallback((newJoinee: NewJoineeMaster) => {
    setEnrolledJoinees((prev) => [newJoinee, ...prev]);
  }, []);

  const handleBulkAddJoinees = useCallback((newJoinees: NewJoineeMaster[]) => {
    setEnrolledJoinees((prev) => [...newJoinees, ...prev]);
  }, []);

  // Synchronize active month with localStorage
  const handleMonthChange = (newMonth: string) => {
    setCurrentMonth(newMonth);
    setActiveMonth(newMonth);

    // Synchronize monthly addon components
    const monthAddons = getSavedAddonComponents(newMonth);
    setAddonComponents(monthAddons);

    // Load month-specific roster config and punch records
    try {
      const savedConfig = localStorage.getItem(`payroll_roster_config_${newMonth}`);
      if (savedConfig) {
        setRosterConfig(JSON.parse(savedConfig));
      } else {
        setRosterConfig(DEFAULT_ROSTER_CONFIG);
      }
      const savedPunches = localStorage.getItem(`payroll_punch_records_${newMonth}`);
      if (savedPunches) {
        setPunchRecords(JSON.parse(savedPunches));
      } else {
        setPunchRecords(SAMPLE_BIOMETRIC_PUNCH_RECORDS);
      }
    } catch (e) {
      console.warn('Error loading month roster/punches', e);
    }

    // Attempt to load previously stored data for this month if available
    const existingStore = getMonthStore(newMonth);
    if (existingStore && existingStore.layer1OriginalInput.length > 0) {
      setRawRows(existingStore.layer1OriginalInput);
      setRawHeaders(Object.keys(existingStore.layer1OriginalInput[0] || {}));
    }
  };

  // Recognize columns automatically whenever headers or custom mappings change
  const columnRecognition = useMemo(() => {
    return recognizeColumns(rawHeaders, customMappings, rawRows[0]);
  }, [rawHeaders, customMappings, rawRows]);

  const { mappingItems, mappedCount, hasUnmappedRequired } = columnRecognition;

  // Run the full validation and derivation engine (Layer 2 & Layer 3)
  const validationResult = useMemo(() => {
    if (!rawRows || rawRows.length === 0) {
      return {
        records: [],
        reconciliations: [],
        metrics: {
          totalEmployees: 0,
          activeEmployees: 0,
          newJoiners: 0,
          exitedEmployees: 0,
          employeesWithLop: 0,
          totalGross: 0,
          totalDeductions: 0,
          totalNet: 0,
          totalPF: 0,
          totalESI: 0,
          totalPT: 0,
          totalTDS: 0,
          totalErrors: 0,
          totalWarnings: 0,
          totalMatched: 0,
          missingPanCount: 0,
          missingUanCount: 0,
          duplicateCodeCount: 0,
          duplicateUanCount: 0,
          missingDepartmentCount: 0,
          missingBankCount: 0,
          grossMismatchCount: 0,
          deductionMismatchCount: 0,
          netMismatchCount: 0,
        },
      };
    }

    return validatePayrollRegister(
      effectiveRawRows,
      customMappings,
      pfConfig,
      esiConfig,
      ptSlabs,
      currentMonth,
      addonComponents
    );
  }, [effectiveRawRows, customMappings, pfConfig, esiConfig, ptSlabs, currentMonth, addonComponents]);

  const { records, reconciliations, metrics } = validationResult;

  // Persist current layer state to localStorage whenever validated
  useEffect(() => {
    if (rawRows.length > 0) {
      saveMonthStore({
        monthYear: currentMonth,
        financialYear: 'FY 2026-27',
        layer1OriginalInput: rawRows,
        layer2ValidatedRecords: records,
        layer3Summary: metrics,
        addonComponents,
        lastUpdated: new Date().toISOString(),
      });
    }
  }, [currentMonth, rawRows, records, metrics, addonComponents]);

  // Handler when user uploads a new master file
  const handleDataLoaded = (uploadedRows: MasterPayrollRow[], headers: string[]) => {
    // 1. Normalize all rows using dictionary aliases & custom mappings
    const { normalizedRows, headers: detectedHeaders } = normalizeUploadedPayrollRows(
      uploadedRows,
      customMappings
    );

    const finalHeaders = detectedHeaders.length > 0 ? detectedHeaders : headers;

    // 2. Set Raw Layer 1 State
    setRawRows(normalizedRows);
    setRawHeaders(finalHeaders);

    // 3. Persist Layer 1 in local storage for this month
    saveMonthStore({
      monthYear: currentMonth,
      financialYear: 'FY 2026-27',
      layer1OriginalInput: normalizedRows,
      layer2ValidatedRecords: [],
      layer3Summary: {
        totalEmployees: normalizedRows.length,
        activeEmployees: normalizedRows.length,
        newJoiners: 0,
        exitedEmployees: 0,
        employeesWithLop: 0,
        totalGross: 0,
        totalDeductions: 0,
        totalNet: 0,
        totalPF: 0,
        totalESI: 0,
        totalPT: 0,
        totalTDS: 0,
        totalErrors: 0,
        totalWarnings: 0,
        totalMatched: 0,
        missingPanCount: 0,
        missingUanCount: 0,
        duplicateCodeCount: 0,
        duplicateUanCount: 0,
        missingDepartmentCount: 0,
        missingBankCount: 0,
        grossMismatchCount: 0,
        deductionMismatchCount: 0,
        netMismatchCount: 0,
      },
    });

    // 4. Update dynamic biometric punches so Roster views show uploaded employee names
    const updatedPunches = generatePunchesForPayrollEmployees(normalizedRows, rosterConfig);
    if (updatedPunches.length > 0) {
      setPunchRecords(updatedPunches);
    }

    // 5. Update auth session if logged in as employee so ESS displays the uploaded staff
    if (authSession?.userType === 'EMPLOYEE' && normalizedRows.length > 0) {
      const firstEmp = normalizedRows[0];
      const profile = createProfileFromPayrollRow(firstEmp);
      setAuthSession({
        userType: 'EMPLOYEE',
        employeeCode: profile.employeeCode,
        email: profile.email,
        displayName: profile.name,
        employeeProfile: profile,
        loginTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    }

    setHasGenerated(false);
    setActiveWorkflowStep('validate');
    setActiveTab('validation');
  };

  // Handler to reload the realistic sample register
  const handleLoadSample = useCallback(() => {
    setRawRows(SAMPLE_PAYROLL_REGISTER);
    setRawHeaders(Object.keys(SAMPLE_PAYROLL_REGISTER[0]));
    setHasGenerated(true);
    setActiveWorkflowStep('validate');
    triggerActionToast(
      'Sample Register Loaded',
      `${SAMPLE_PAYROLL_REGISTER.length} realistic employee profiles reloaded cleanly.`,
      'info'
    );
  }, [triggerActionToast]);

  const handleDownloadTemplate = useCallback(() => {
    downloadMasterExcelTemplate();
    triggerActionToast(
      'Excel Template Downloaded',
      'Master Payroll Register Excel template (.xlsx) saved cleanly.',
      'success'
    );
  }, [triggerActionToast]);

  // Handler to apply custom column mappings
  const handleApplyMapping = (newMappings: Record<string, string>) => {
    setCustomMappings(newMappings);
    saveColumnMappings(newMappings);
    if (rawRows.length > 0) {
      const { normalizedRows, headers: detectedHeaders } = normalizeUploadedPayrollRows(
        rawRows,
        newMappings
      );
      setRawRows(normalizedRows);
      if (detectedHeaders.length > 0) {
        setRawHeaders(detectedHeaders);
      }
    }
  };

  // Handler for ONE-CLICK GENERATE ALL REPORTS
  const handleGenerateAll = useCallback(() => {
    setHasGenerated(true);
    setActiveWorkflowStep('generate');
    setActiveTab('dashboard');
    triggerActionToast(
      'All Payroll Reports Generated',
      `Register validation, statutory filings, and payslips generated for ${currentMonth}.`,
      'success'
    );
  }, [currentMonth, triggerActionToast]);

  // Department summary memoized for reports and dashboard
  const deptSummary = useMemo(() => {
    const deptMap = new Map<string, any>();
    records.forEach((r) => {
      const d = r.department || 'Unassigned';
      const ex = deptMap.get(d) || {
        Department: d,
        Headcount: 0,
        Gross: 0,
        PF: 0,
        PT: 0,
        TDS: 0,
        Net: 0,
      };
      ex.Headcount += 1;
      ex.Gross += r.calculatedGross;
      ex.PF += r.deductions.pf;
      ex.PT += r.deductions.pt;
      ex.TDS += r.tds.totalTaxDeduction;
      ex.Net += r.uploadedNet;
      deptMap.set(d, ex);
    });
    return Array.from(deptMap.values());
  }, [records]);

  // Handler for COMPLETE PACKAGE DOWNLOAD
  const handleDownloadPackage = useCallback(async () => {
    await downloadCompletePayrollPackageZip(
      currentMonth,
      records,
      reconciliations,
      metrics,
      deptSummary
    );
    triggerActionToast(
      'Payroll ZIP Package Exported',
      `Complete payroll register & statutory compliance archive downloaded for ${currentMonth}.`,
      'success'
    );
  }, [currentMonth, records, reconciliations, metrics, deptSummary, triggerActionToast]);

  const renderActionToast = () =>
    actionToast && (
      <div
        role="status"
        aria-live="polite"
        className={`fixed top-20 right-4 sm:right-6 z-50 max-w-sm w-[calc(100%-2rem)] sm:w-auto rounded-2xl border px-4 py-3 shadow-2xl flex items-start space-x-3 backdrop-blur-md transition-all animate-fadeIn ${
          actionToast.variant === 'info'
            ? isDarkMode
              ? 'bg-slate-900/95 border-indigo-700/70 text-white'
              : 'bg-white/95 border-indigo-200 text-slate-900'
            : isDarkMode
              ? 'bg-emerald-950/95 border-emerald-700/70 text-white'
              : 'bg-white/95 border-emerald-200 text-slate-900'
        }`}
      >
        <div
          className={`p-1.5 rounded-xl shrink-0 mt-0.5 ${
            actionToast.variant === 'info'
              ? isDarkMode
                ? 'bg-indigo-500/20 text-indigo-300'
                : 'bg-indigo-100 text-indigo-600'
              : isDarkMode
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-emerald-100 text-emerald-600'
          }`}
        >
          {actionToast.variant === 'info' ? (
            <Info className="w-4 h-4" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-bold leading-snug">{actionToast.title}</div>
          {actionToast.description && (
            <p className={`text-[11px] mt-0.5 leading-snug ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              {actionToast.description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setActionToast(null)}
          aria-label="Dismiss notification"
          className={`p-1 rounded-lg transition cursor-pointer shrink-0 ${
            isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
          }`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );

  // Sync Workflow Step with Tabs (Guarded by active role permissions)
  const handleWorkflowStepSelect = (step: WorkflowStepId) => {
    setActiveWorkflowStep(step);
    const nextTab: ActiveTabId =
      step === 'select-month' || step === 'upload'
        ? 'upload'
        : step === 'validate'
          ? 'validation'
          : step === 'reconciliation'
            ? 'reconciliation'
            : 'dashboard';
    if (isTabAllowedForRole(nextTab, authSession?.role)) {
      setActiveTab(nextTab);
    }
  };

  const totalMismatches = useMemo(() => {
    return reconciliations.filter((r) => r.status === 'MISMATCH').length;
  }, [reconciliations]);

  // If user is not authenticated, show the Universal Login Access Portal
  if (!authSession) {
    return (
      <LoginPortalView
        payrollRows={rawRows}
        personnelList={personnelList}
        onLoginSuccess={handleLogin}
        currentMonth={currentMonth}
      />
    );
  }

  // Experience 1: EMPLOYEE PORTAL (ESS)
  if (activeExperience === 'EMPLOYEE') {
    return (
      <EmployeePortalView
        session={authSession}
        allPayrollRows={rawRows}
        currentMonth={currentMonth}
        companyConfig={activeCompanyConfig}
        pfConfig={pfConfig}
        canSwitchCandidate={authSession.userType === 'ADMIN'}
        onLogout={handleLogout}
        onSwitchToAdmin={
          authSession.userType === 'ADMIN'
            ? () => handleSelectExperience('CONTROL_CENTER')
            : undefined
        }
      />
    );
  }

  const effectiveSidebarRole = authSession?.role || activeImpersonatedUser?.rolePreset || 'ADMIN';
  const roleCaps = getRoleCapabilities(effectiveSidebarRole);
  const navigateRoleTab = (tab: ActiveTabId) => {
    if (isTabAllowedForRole(tab, effectiveSidebarRole)) {
      handleNavigateWithHistory(tab);
    }
  };

  // Left-Hand Sidebar Navigation Handlers (Keep specialist roles strictly inside their own module)
  const handleSidebarTabChange = (tabId: ActiveTabId) => {
    if (!isTabAllowedForRole(tabId, effectiveSidebarRole)) return;
    setActiveTab(tabId);
    if (roleCaps.normalizedRole === 'MANAGEMENT') {
      handleSelectExperience('MANAGEMENT');
      return;
    }
    if (activeExperience === 'MANAGEMENT' && roleCaps.isAdmin && tabId !== 'bi-analytics') {
      handleSelectExperience('CONTROL_CENTER');
    }
  };

  const handleSelectManagementBiSubTab = (subTab: BIModuleTab) => {
    setActiveManagementBiSubTab(subTab);
    if (roleCaps.normalizedRole === 'MANAGEMENT') {
      setActiveTab('bi-analytics');
      return;
    }
    if (isTabAllowedForRole('bi-analytics', effectiveSidebarRole)) {
      setActiveTab('bi-analytics');
      if (activeExperience === 'MANAGEMENT') {
        handleSelectExperience('CONTROL_CENTER');
      }
    }
  };

  // Experience 2: MANAGEMENT DASHBOARD (Isolated Executive Module)
  if (activeExperience === 'MANAGEMENT') {
    return (
      <div className={`min-h-screen ${themeConfig.bgClass} ${themeConfig.textPrimary} flex font-sans antialiased selection:bg-emerald-600 selection:text-white transition-colors duration-200`}>
        {/* Left-Hand Side Features Navigation Rail */}
        <AppSidebar
          activeTab={activeTab === 'manual' ? 'manual' : 'dashboard'}
          onTabChange={handleSidebarTabChange}
          mismatchCount={totalMismatches}
          totalRecords={rawRows.length}
          currentMonth={currentMonth}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          activeManagementBiSubTab={activeManagementBiSubTab}
          onSelectManagementBiSubTab={handleSelectManagementBiSubTab}
          onOpenESS={roleCaps.isAdmin ? () => handleSelectExperience('EMPLOYEE') : undefined}
          onOpenFresherGuide={() => setActiveTab('manual')}
          activeUser={activeImpersonatedUser}
          activeRole={effectiveSidebarRole}
          onOpenAddonModal={roleCaps.canManageAddonComponents ? () => setIsAddonModalOpen(true) : undefined}
          addonComponentsCount={addonComponents.filter((a) => a.isActive).length}
        />

        <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'}`}>
          <Header
            currentMonth={currentMonth}
            onMonthChange={handleMonthChange}
            onLoadSample={handleLoadSample}
            onDownloadTemplate={handleDownloadTemplate}
            onOpenDataDictionary={() => setIsDataDictionaryOpen(true)}
            hasData={rawRows.length > 0}
            totalRecords={rawRows.length}
            matchedCount={metrics.totalMatched}
            errorsCount={metrics.totalErrors}
            records={records}
            reconciliations={reconciliations}
            metrics={metrics}
            deptSummary={deptSummary}
            onGenerateAll={handleGenerateAll}
            on1ClickUpdate={handle1ClickUpdate}
            is1ClickUpdating={is1ClickUpdating}
            onOpenChatbot={() => setIsChatbotOpen(true)}
            activeTab={activeTab}
            activeManagementBiSubTab={activeManagementBiSubTab}
            onSelectManagementBiSubTab={(sub) => {
              setActiveTab('bi-analytics');
              setActiveManagementBiSubTab(sub);
            }}
            canGoBack={activeTab === 'manual'}
            onBack={() => setActiveTab('bi-analytics')}
            onNavigateTab={(tab) => {
              if (roleCaps.isAdmin) {
                handleSelectExperience('CONTROL_CENTER');
                handleNavigateWithHistory(tab);
              } else if (isTabAllowedForRole(tab, effectiveSidebarRole)) {
                setActiveTab(tab);
              }
            }}
            activeUser={activeImpersonatedUser}
            activeRole={authSession?.role}
            onOpenAdminAccess={
              roleCaps.isAdmin
                ? () => {
                    handleSelectExperience('CONTROL_CENTER');
                    setActiveTab('admin-access');
                  }
                : undefined
            }
            onSwitchToEmployeePortal={roleCaps.isAdmin ? () => handleSwitchToEmployeePortal() : undefined}
            activeExperience={activeExperience}
            onSelectExperience={handleSelectExperience}
            onLogout={handleLogout}
            onToggleSidebar={() => {
              if (window.innerWidth < 1024) {
                setIsMobileSidebarOpen(true);
              } else {
                setIsSidebarCollapsed(!isSidebarCollapsed);
              }
            }}
            isSidebarCollapsed={isSidebarCollapsed}
            onOpenConfig={roleCaps.canEditCompanyConfig ? () => setIsCompanyConfigModalOpen(true) : undefined}
            onOpenRegisterCompany={roleCaps.canRegisterCompany ? () => setIsCompanyRegistrationModalOpen(true) : undefined}
            companyConfig={activeCompanyConfig}
            onOpenAddonModal={roleCaps.canManageAddonComponents ? () => setIsAddonModalOpen(true) : undefined}
            addonComponentsCount={addonComponents.filter((a) => a.isActive).length}
            onOpenShortcuts={undefined}
            selectedCompany={selectedCompanyFilter}
            onSelectCompany={handleSelectCompany}
            availableCompanies={availableCompanies}
          />

          <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6 pb-20 max-w-7xl mx-auto">
            {renderActionToast()}
            {activeTab === 'manual' ? (
              <UserManualView
                on1ClickUpdate={handle1ClickUpdate}
                currentMonth={currentMonth}
                onNavigateToTab={(tab) => {
                  if (roleCaps.isAdmin) {
                    handleSelectExperience('CONTROL_CENTER');
                    setActiveTab(tab);
                  } else if (isTabAllowedForRole(tab, effectiveSidebarRole)) {
                    setActiveTab(tab);
                  }
                }}
              />
            ) : (
              <ManagementDashboardView
                records={records}
                rawRows={rawRows}
                metrics={metrics}
                currentMonth={currentMonth}
                companyConfig={activeCompanyConfig}
                activeManagementBiSubTab={activeManagementBiSubTab}
                onSelectManagementBiSubTab={handleSelectManagementBiSubTab}
                onNavigateTab={(tab) => {
                  if (roleCaps.isAdmin) {
                    handleSelectExperience('CONTROL_CENTER');
                    setActiveTab(tab);
                  } else if (tab === 'manual') {
                    setActiveTab('manual');
                  }
                }}
                onDownloadPackage={handleDownloadPackage}
                onSwitchToControlCenter={
                  roleCaps.isAdmin ? () => handleSelectExperience('CONTROL_CENTER') : undefined
                }
              />
            )}
          </main>

          <footer className={`py-3 text-xs border-t transition-colors duration-200 ${
            isDarkMode
              ? 'bg-[#0C111D] border-slate-800/90 text-slate-400'
              : 'bg-white border-slate-200/90 text-slate-500'
          }`}>
            <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
              <div className={`font-medium ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                HR &amp; Payroll Automation Platform • Executive Management Dashboard
              </div>
              <div className="flex items-center gap-3 sm:gap-4 text-xs">
                <span className={`font-mono text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Corporate Governance &amp; Statutory Oversight
                </span>
                <span className={`hidden sm:inline ${isDarkMode ? 'text-slate-700' : 'text-slate-300'}`}>|</span>
                <span className={`font-semibold tracking-normal ${isDarkMode ? 'text-emerald-400' : 'text-slate-800'}`}>
                  Sharath
                </span>
              </div>
            </div>
          </footer>
        </div>
      </div>
    );
  }

  // Experience 3: DEDICATED ROLE WORKSPACES (HR / PAYROLL / FINANCE) & ADMIN CONTROL CENTER
  return (
    <div className={`min-h-screen ${themeConfig.bgClass} ${themeConfig.textPrimary} flex font-sans antialiased selection:bg-emerald-600 selection:text-white transition-colors duration-200`}>
      {/* Left-Hand Side Features Navigation Rail */}
      <AppSidebar
        activeTab={activeTab}
        onTabChange={handleSidebarTabChange}
        mismatchCount={totalMismatches}
        totalRecords={rawRows.length}
        currentMonth={currentMonth}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        activeManagementBiSubTab={activeManagementBiSubTab}
        onSelectManagementBiSubTab={handleSelectManagementBiSubTab}
        onOpenESS={roleCaps.isAdmin ? () => handleSelectExperience('EMPLOYEE') : undefined}
        onOpenFresherGuide={() => setIsFresherGuideOpen(true)}
        activeUser={activeImpersonatedUser}
        activeRole={effectiveSidebarRole}
        onOpenAddonModal={roleCaps.canManageAddonComponents ? () => setIsAddonModalOpen(true) : undefined}
        addonComponentsCount={addonComponents.filter((a) => a.isActive).length}
      />

      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'}`}>
        {/* 1. Top Header */}
        <Header
          currentMonth={currentMonth}
          onMonthChange={handleMonthChange}
          onLoadSample={handleLoadSample}
          onDownloadTemplate={handleDownloadTemplate}
          onOpenDataDictionary={() => setIsDataDictionaryOpen(true)}
          hasData={rawRows.length > 0}
          totalRecords={rawRows.length}
          matchedCount={metrics.totalMatched}
          errorsCount={metrics.totalErrors}
          records={records}
          reconciliations={reconciliations}
          metrics={metrics}
          onGenerateAll={handleGenerateAll}
          on1ClickUpdate={handle1ClickUpdate}
          is1ClickUpdating={is1ClickUpdating}
          onOpenChatbot={() => setIsChatbotOpen(true)}
          activeTab={activeTab}
          canGoBack={activeTab !== 'dashboard'}
          onBack={handleBack}
          onNavigateTab={navigateRoleTab}
          activeUser={activeImpersonatedUser}
          onOpenAdminAccess={roleCaps.isAdmin ? () => setActiveTab('admin-access') : undefined}
          onSwitchToEmployeePortal={roleCaps.isAdmin ? () => handleSwitchToEmployeePortal() : undefined}
          onLogout={handleLogout}
          activeExperience={activeExperience}
          onSelectExperience={handleSelectExperience}
          activeRole={authSession?.role}
          onToggleSidebar={() => {
            if (window.innerWidth < 1024) {
              setIsMobileSidebarOpen(true);
            } else {
              setIsSidebarCollapsed(!isSidebarCollapsed);
            }
          }}
          isSidebarCollapsed={isSidebarCollapsed}
          onOpenConfig={roleCaps.canEditCompanyConfig ? () => setIsCompanyConfigModalOpen(true) : undefined}
          onOpenRegisterCompany={roleCaps.canRegisterCompany ? () => setIsCompanyRegistrationModalOpen(true) : undefined}
          companyConfig={activeCompanyConfig}
          onOpenAddonModal={roleCaps.canManageAddonComponents ? () => setIsAddonModalOpen(true) : undefined}
          addonComponentsCount={addonComponents.filter((a) => a.isActive).length}
          onOpenShortcuts={() => setIsGlobalShortcutsOpen(true)}
          selectedCompany={selectedCompanyFilter}
          onSelectCompany={handleSelectCompany}
          availableCompanies={availableCompanies}
        />

        {renderActionToast()}

        {/* 2. Contextual View Breadcrumb Bar with Universal Back Button (Sub-tabs only to maximize dashboard space) */}
        {activeTab !== 'dashboard' && (
        <div className={`${themeConfig.breadcrumbBgClass} px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between shadow-2xs backdrop-blur-md`}>
          <div className="flex items-center space-x-2 text-xs">
            <button
              type="button"
              onClick={handleBack}
              className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold mr-1.5 transition cursor-pointer shadow-xs active:scale-95 ${
                isDarkMode
                  ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white border-slate-700'
                  : 'bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border-slate-200'
              }`}
              title="Go back to previous page"
            >
              <ArrowLeft className={`w-3.5 h-3.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
              <span>Back</span>
            </button>
            <span className={isDarkMode ? 'text-slate-400 font-medium' : 'text-slate-500 font-medium'}>
              {TAB_METADATA[activeTab]?.category || 'Platform Suite'}
            </span>
            <span className={isDarkMode ? 'text-slate-600' : 'text-slate-300'}>/</span>
            <h2 className={`font-extrabold tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              {TAB_METADATA[activeTab]?.title || activeTab}
            </h2>
            {activeTab === 'validation' && totalMismatches > 0 && (
              <span className={`ml-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                isDarkMode
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-amber-50 text-amber-700 border-amber-300/60'
              }`}>
                {totalMismatches} Flags
              </span>
            )}
          </div>
          <div className={`flex items-center space-x-3 text-xs font-mono ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
            <span>
              Period: <strong className={isDarkMode ? 'text-cyan-300 font-bold' : 'text-slate-900 font-bold'}>{currentMonth}</strong>
            </span>
            <span>·</span>
            <span>
              Headcount: <strong className={isDarkMode ? 'text-white font-bold' : 'text-blue-600 font-bold'}>{rawRows.length}</strong>
            </span>
          </div>
        </div>
        )}

        {/* 3. Monthly Run Stepper (Visible during core payroll operations) */}
        {['upload', 'validation', 'roster', 'reports', 'reconciliation'].includes(activeTab) && (
          <WorkflowStepper
            currentStep={activeWorkflowStep}
            onSelectStep={handleWorkflowStepSelect}
            selectedMonth={currentMonth}
            onMonthChange={handleMonthChange}
            hasUploaded={rawRows.length > 0}
            hasValidated={records.length > 0}
            hasGenerated={hasGenerated}
            hasErrors={metrics.totalErrors > 0}
            onGenerateAll={handleGenerateAll}
            onDownloadPackage={handleDownloadPackage}
          />
        )}

        {/* 4. Main Body Container (Each role renders its own dedicated Dashboard Module) */}
        <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6 pb-20 max-w-7xl mx-auto">
          {activeTab === 'dashboard' && roleCaps.normalizedRole === 'HR' && (
            <HRDashboardView
              records={records}
              rawRows={rawRows}
              punchRecords={punchRecords}
              currentMonth={currentMonth}
              companyConfig={activeCompanyConfig}
              enrolledJoineesCount={enrolledJoinees.length}
              onNavigateTab={navigateRoleTab}
            />
          )}

          {activeTab === 'dashboard' && roleCaps.normalizedRole === 'PAYROLL' && (
            <PayrollDashboardView
              metrics={metrics}
              currentMonth={currentMonth}
              hasUploaded={rawRows.length > 0}
              onNavigateTab={navigateRoleTab}
              onGenerateAll={handleGenerateAll}
              onDownloadPackage={handleDownloadPackage}
              onOpenAddonModal={() => setIsAddonModalOpen(true)}
              addonComponentsCount={addonComponents.filter((a) => a.isActive).length}
              records={records}
              rawRows={rawRows}
              reconciliations={reconciliations}
              punchRecords={punchRecords}
              companyConfig={activeCompanyConfig}
              onUpdateRawRows={setRawRows}
              onShowToast={triggerActionToast}
            />
          )}

          {activeTab === 'dashboard' && roleCaps.normalizedRole === 'FINANCE' && (
            <FinanceDashboardView
              metrics={metrics}
              currentMonth={currentMonth}
              hasUploaded={rawRows.length > 0}
              onNavigateTab={navigateRoleTab}
              onGenerateAll={handleGenerateAll}
              onDownloadPackage={handleDownloadPackage}
              records={records}
              rawRows={rawRows}
              reconciliations={reconciliations}
              deptSummary={deptSummary}
              punchRecords={punchRecords}
              companyConfig={activeCompanyConfig}
              onUpdateRawRows={setRawRows}
              onShowToast={triggerActionToast}
            />
          )}

          {activeTab === 'dashboard' && !['HR', 'PAYROLL', 'FINANCE'].includes(roleCaps.normalizedRole) && (
            <DashboardView
              metrics={metrics}
              currentMonth={currentMonth}
              hasUploaded={rawRows.length > 0}
              onNavigateTab={navigateRoleTab}
              onGenerateAll={handleGenerateAll}
              onDownloadPackage={handleDownloadPackage}
              records={records}
              rawRows={rawRows}
              reconciliations={reconciliations}
              deptSummary={deptSummary}
              punchRecords={punchRecords}
              companyConfig={companyConfig}
              onUpdateCompanyConfig={setCompanyConfig}
              onUpdateRawRows={setRawRows}
              onOpenFresherGuide={() => setIsFresherGuideOpen(true)}
              activeRole={effectiveSidebarRole}
              onShowToast={triggerActionToast}
            />
          )}

          {activeTab === 'bi-analytics' && (
            <ManagementBIModule
              records={records}
              rawRows={rawRows}
              currentMonth={currentMonth}
              companyConfig={companyConfig}
              activeSubTab={activeManagementBiSubTab}
              onSubTabChange={setActiveManagementBiSubTab}
              onNavigateTab={setActiveTab}
              onDownloadPackage={handleDownloadPackage}
            />
          )}

        {activeTab === 'ctc-master' && (
          <CTCManagerView
            allPayrollRows={rawRows}
            onUpdatePayrollRows={setRawRows}
            pfConfig={pfConfig}
            companyConfig={companyConfig}
            currentMonth={currentMonth}
          />
        )}

        {activeTab === 'archive' && (
          <PayrollArchiveModule
            currentMonth={currentMonth}
            activeRecords={effectiveRawRows}
            activeRole={authSession?.role}
            onLoadMonthToWorkspace={(monthYear, loadedRecords) => {
              setCurrentMonth(monthYear);
              setActiveMonth(monthYear);
              setRawRows(loadedRecords);
              if (isTabAllowedForRole('validation', effectiveSidebarRole)) {
                setActiveTab('validation');
              }
            }}
          />
        )}

        {activeTab === 'hr-matrix' && (
          <HRMatrixView
            records={records}
            rawRows={rawRows}
            currentMonth={currentMonth}
            companyConfig={companyConfig}
            onUpdateRawRows={setRawRows}
            onDownloadPackage={handleDownloadPackage}
          />
        )}

        {activeTab === 'upload' && (
          <UploadView
            onDataLoaded={handleDataLoaded}
            onOpenMapping={() => setIsMappingModalOpen(true)}
            onLoadSample={handleLoadSample}
            onDownloadTemplate={handleDownloadTemplate}
            mappingItems={mappingItems}
            mappedCount={mappedCount}
            totalFields={MASTER_DATA_DICTIONARY.length}
            hasUnmappedRequired={hasUnmappedRequired}
            rawRowsCount={rawRows.length}
            rawRowsPreview={rawRows}
            currentMonth={currentMonth}
            onMonthChange={handleMonthChange}
            onOpenAddonModal={() => setIsAddonModalOpen(true)}
            addonComponentsCount={addonComponents.filter((a) => a.isActive).length}
          />
        )}

        {activeTab === 'roster' && (
          <RosterBiometricView
            rosterConfig={rosterConfig}
            onUpdateRosterConfig={setRosterConfig}
            punchRecords={punchRecords}
            onUploadPunches={setPunchRecords}
            currentMonth={currentMonth}
            on1ClickUpdate={handle1ClickUpdate}
          />
        )}

        {activeTab === 'time-management' && (
          <TimeManagementView currentMonth={currentMonth} />
        )}

        {activeTab === 'validation' && (
          <ValidationView
            records={records}
            rawRows={rawRows}
            currentMonth={currentMonth}
            onUpdateRawRows={setRawRows}
            onDownloadPackage={handleDownloadPackage}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            records={records}
            reconciliations={reconciliations}
            metrics={metrics}
            currentMonth={currentMonth}
            onGenerateAll={handleGenerateAll}
            onDownloadPackage={handleDownloadPackage}
          />
        )}

        {activeTab === 'company-hub' && (
          <CompanyHubHRView />
        )}

        {activeTab === 'recruitment' && (
          <RecruitmentModelView
            currentMonth={currentMonth}
            onEnrollJoinee={handleAddJoinee}
            onNavigateTab={navigateRoleTab}
          />
        )}

        {activeTab === 'joinees' && (
          <NewJoineeMasterView
            enrolledJoinees={enrolledJoinees}
            onAddJoinee={handleAddJoinee}
            onBulkAddJoinees={handleBulkAddJoinees}
            activeRole={activeRole}
            onChangeActiveRole={handleChangeActiveRole}
            currentMonth={currentMonth}
            allowRbacControl={roleCaps.isAdmin}
            onOpenAdminAccess={roleCaps.isAdmin ? () => setActiveTab('admin-access') : undefined}
          />
        )}

        {activeTab === 'admin-access' && (
          <AdminAccessControlView
            personnelList={personnelList}
            onUpdatePersonnel={setPersonnelList}
            auditTrail={auditTrail}
            onAddAuditEntry={(entry) => setAuditTrail((prev) => [entry, ...prev])}
            activeImpersonatedUser={activeImpersonatedUser}
            onSelectActiveUser={handleSelectActiveUser}
            currentMonth={currentMonth}
          />
        )}

        {activeTab === 'pf' && (
          <PFModuleView
            records={records}
            pfConfig={pfConfig}
            onUpdateConfig={setPfConfig}
            currentMonth={currentMonth}
            onDownloadPackage={handleDownloadPackage}
          />
        )}

        {activeTab === 'esi' && (
          <ESIModuleView
            records={records}
            esiConfig={esiConfig}
            onUpdateConfig={setEsiConfig}
            currentMonth={currentMonth}
            onDownloadPackage={handleDownloadPackage}
          />
        )}

        {activeTab === 'pt' && (
          <PTModuleView
            records={records}
            ptSlabs={ptSlabs}
            onUpdateSlabs={setPtSlabs}
            currentMonth={currentMonth}
            onDownloadPackage={handleDownloadPackage}
          />
        )}

        {activeTab === 'tds' && (
          <TDSModuleView
            records={records}
            currentMonth={currentMonth}
            onDownloadPackage={handleDownloadPackage}
          />
        )}

        {activeTab === 'department' && (
          <DepartmentReportView
            records={records}
            currentMonth={currentMonth}
            onDownloadPackage={handleDownloadPackage}
          />
        )}

        {activeTab === 'employee' && (
          <EmployeeReportView
            records={records}
            currentMonth={currentMonth}
            onDownloadPackage={handleDownloadPackage}
          />
        )}

        {activeTab === 'reconciliation' && (
          <ReconciliationView
            reconciliations={reconciliations}
            currentMonth={currentMonth}
            onDownloadPackage={handleDownloadPackage}
          />
        )}

        {activeTab === 'manual' && (
          <UserManualView
            on1ClickUpdate={handle1ClickUpdate}
            currentMonth={currentMonth}
            onNavigateToTab={setActiveTab}
          />
        )}
      </main>

      {/* 5. Column Mapping Modal */}
      <ColumnMappingModal
        isOpen={isMappingModalOpen}
        onClose={() => setIsMappingModalOpen(false)}
        mappingItems={mappingItems}
        uploadedHeaders={rawHeaders}
        onApplyMapping={handleApplyMapping}
      />

      {/* 6. Data Dictionary Modal */}
      <DataDictionaryModal
        isOpen={isDataDictionaryOpen}
        onClose={() => setIsDataDictionaryOpen(false)}
      />

      {/* 7. AI HR Chatbot Policy Assistant Modal */}
      <AIHRChatbotModal
        isOpen={isChatbotOpen}
        onClose={() => setIsChatbotOpen(false)}
      />

      {/* 8. Fresher's Guide & Handbook Modal */}
      <FresherGuideModal
        isOpen={isFresherGuideOpen}
        onClose={() => setIsFresherGuideOpen(false)}
        onNavigateTab={(tab) => {
          if (isTabAllowedForRole(tab, effectiveSidebarRole)) {
            handleSelectExperience('CONTROL_CENTER');
            setActiveTab(tab as any);
          }
        }}
      />

      {/* 9. Company HR Configuration Modal */}
      <CompanyHRConfigModal
        isOpen={isCompanyConfigModalOpen}
        onClose={() => setIsCompanyConfigModalOpen(false)}
        config={activeCompanyConfig}
        onSaveConfig={handleSaveCompanyConfig}
      />

      {/* 10. Company Registration & Add Company Modal */}
      <CompanyRegistrationModal
        isOpen={isCompanyRegistrationModalOpen}
        onClose={() => setIsCompanyRegistrationModalOpen(false)}
        config={activeCompanyConfig}
        onSaveConfig={handleSaveCompanyConfig}
      />

      {/* 11. Monthly Salary Components (Add-on Components) Modal */}
      <AddonComponentsModal
        isOpen={isAddonModalOpen}
        onClose={() => setIsAddonModalOpen(false)}
        currentMonth={currentMonth}
        addonComponents={addonComponents}
        onSaveAddons={(newAddons) => {
          setAddonComponents(newAddons);
          saveAddonComponents(currentMonth, newAddons);
        }}
        rawRows={rawRows}
        onUpdateRawRows={setRawRows}
      />

      {/* 12. Global Keyboard Shortcut Manager (Ctrl+K, Alt+1..6, Hotkeys & Cheat Sheet) */}
      <GlobalShortcutManager
        activeTab={activeTab}
        onTabChange={(tab) => {
          if (isTabAllowedForRole(tab, effectiveSidebarRole)) {
            handleSelectExperience('CONTROL_CENTER');
            setActiveTab(tab);
          }
        }}
        on1ClickUpdate={handle1ClickUpdate}
        onOpenAddonModal={() => setIsAddonModalOpen(true)}
        onOpenRegisterCompany={() => setIsCompanyRegistrationModalOpen(true)}
        onOpenConfig={() => setIsCompanyConfigModalOpen(true)}
        onDownloadPackage={handleDownloadPackage}
        isOpen={isGlobalShortcutsOpen}
        onClose={() => setIsGlobalShortcutsOpen(false)}
        activeRole={effectiveSidebarRole}
      />

        {/* Footer */}
        <footer className={`py-3 text-xs border-t transition-colors duration-200 ${
          isDarkMode
            ? 'bg-[#0C111D] border-slate-800/90 text-slate-400'
            : 'bg-white border-slate-200/90 text-slate-500'
        }`}>
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className={`font-medium ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              Payroll Register Master Processor • Statutory Engine (EPFO, ESIC, State PT &amp; Income Tax)
            </div>
            <div className="flex items-center gap-3 sm:gap-4 text-xs">
              <span className={`font-mono text-[11px] hidden sm:inline ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Three-Layer Architecture: Layer 1 (Input) → Layer 2 (Validated) → Layer 3 (Reports)
              </span>
              <span className={`hidden sm:inline ${isDarkMode ? 'text-slate-700' : 'text-slate-300'}`}>|</span>
              <span className={`font-semibold tracking-normal ${isDarkMode ? 'text-emerald-400' : 'text-slate-800'}`}>
                Sharath
              </span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
