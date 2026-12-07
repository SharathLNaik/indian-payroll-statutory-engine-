import React, { useState, useMemo } from 'react';
import {
  Shield,
  ShieldCheck,
  Users,
  UserPlus,
  KeyRound,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Download,
  Filter,
  Search,
  Check,
  X,
  Clock,
  Receipt,
  Landmark,
  HeartPulse,
  Building2,
  Eye,
  Edit3,
  RotateCcw,
  Sliders,
  History,
  Lock,
  Unlock,
  Sparkles,
  Flame,
  ShieldAlert,
  ArrowRight,
  FileText,
  ChevronDown,
} from 'lucide-react';
import {
  HRPersonnelUser,
  RolePresetId,
  UserStatus,
  AuditTrailEntry,
  AttendanceScope,
  PayrollScope,
  StatutoryScope,
  PayslipAndReportsScope,
} from '../types/accessControl';
import { getPresetScopes } from '../data/sampleAccessControlData';
import { PermissionsHeatmapView } from './PermissionsHeatmapView';
import { exportHeatmapToCSV, exportHeatmapToPDF } from '../utils/heatmapExportUtils';
import * as XLSX from 'xlsx';

interface AdminAccessControlViewProps {
  personnelList: HRPersonnelUser[];
  onUpdatePersonnel: (updated: HRPersonnelUser[]) => void;
  auditTrail: AuditTrailEntry[];
  onAddAuditEntry: (entry: AuditTrailEntry) => void;
  activeImpersonatedUser: HRPersonnelUser;
  onSelectActiveUser: (user: HRPersonnelUser) => void;
  currentMonth: string;
}

export const AdminAccessControlView: React.FC<AdminAccessControlViewProps> = ({
  personnelList,
  onUpdatePersonnel,
  auditTrail,
  onAddAuditEntry,
  activeImpersonatedUser,
  onSelectActiveUser,
  currentMonth,
}) => {
  const [activeTab, setActiveTab] = useState<'MATRIX' | 'HEATMAP' | 'SCOPES_GUIDE' | 'AUDIT_LOG' | 'MASTER_HUB'>('MATRIX');
  const [masterCategory, setMasterCategory] = useState<'companies' | 'departments' | 'designations' | 'components' | 'statutory'>('companies');
  const [mastersList, setMastersList] = useState({
    companies: [
      { id: 'C1', name: 'Acme Corporation India Pvt Ltd', code: 'ACME', status: 'ACTIVE', usedInPayroll: true },
      { id: 'C2', name: 'Apex Technologies Global Ltd', code: 'APEX', status: 'ACTIVE', usedInPayroll: true },
    ],
    departments: [
      { id: 'D1', name: 'Technology & Engineering', code: 'TECH', status: 'ACTIVE', usedInPayroll: true },
      { id: 'D2', name: 'Human Resources & Talent', code: 'HR', status: 'ACTIVE', usedInPayroll: true },
      { id: 'D3', name: 'Finance & Accounts', code: 'FIN', status: 'ACTIVE', usedInPayroll: true },
      { id: 'D4', name: 'Sales & Growth', code: 'SALES', status: 'ACTIVE', usedInPayroll: true },
    ],
    designations: [
      { id: 'DS1', name: 'Senior Software Engineer', code: 'SSE', status: 'ACTIVE', usedInPayroll: true },
      { id: 'DS2', name: 'HR Business Partner', code: 'HRBP', status: 'ACTIVE', usedInPayroll: true },
      { id: 'DS3', name: 'Finance Controller', code: 'FC', status: 'ACTIVE', usedInPayroll: true },
    ],
    components: [
      { id: 'SC1', name: 'Basic Salary', type: 'Earnings', calculation: '50% Gross / Fixed', status: 'ACTIVE', usedInPayroll: true },
      { id: 'SC2', name: 'House Rent Allowance (HRA)', type: 'Earnings', calculation: '50% Basic', status: 'ACTIVE', usedInPayroll: true },
      { id: 'SC3', name: 'Provident Fund (Employee)', type: 'Deduction', calculation: '12% PF Wage', status: 'ACTIVE', usedInPayroll: true },
    ],
    statutory: [
      { id: 'ST1', name: 'PF Statutory Ceiling', limit: '₹25,000 / mo', rate: '12%', status: 'ACTIVE', usedInPayroll: true },
      { id: 'ST2', name: 'ESI Wage Threshold', limit: '₹21,000 / mo', rate: '0.75% / 3.25%', status: 'ACTIVE', usedInPayroll: true },
    ]
  });

  const [isAddMasterModalOpen, setIsAddMasterModalOpen] = useState(false);
  const [newMasterForm, setNewMasterForm] = useState({ name: '', code: '', type: 'Earnings', limit: '', rate: '' });
  const [deleteModalRecord, setDeleteModalRecord] = useState<{ category: string; id: string; name: string; usedInPayroll: boolean } | null>(null);

  const handleAddMasterRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMasterForm.name.trim()) return;
    const newItem = {
      id: `${masterCategory.toUpperCase().slice(0, 3)}-${Date.now().toString().slice(-4)}`,
      name: newMasterForm.name,
      code: newMasterForm.code || newMasterForm.name.toUpperCase().slice(0, 4),
      status: 'ACTIVE',
      usedInPayroll: false,
      ...(masterCategory === 'components' ? { type: newMasterForm.type, calculation: 'Custom Config' } : {}),
      ...(masterCategory === 'statutory' ? { limit: newMasterForm.limit || 'As per law', rate: newMasterForm.rate || 'Standard' } : {}),
    };
    setMastersList((prev) => ({
      ...prev,
      [masterCategory]: [newItem, ...prev[masterCategory]],
    }));
    onAddAuditEntry({
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      performedBy: `${activeImpersonatedUser.name} (Admin)`,
      actionType: 'ADD_MASTER',
      targetUserId: newItem.id,
      targetUserName: newItem.name,
      summary: `Added new ${masterCategory}: ${newItem.name}`,
      details: `Created master record ${newItem.name} (${newItem.code}) under category ${masterCategory}.`,
    });
    setIsAddMasterModalOpen(false);
    setNewMasterForm({ name: '', code: '', type: 'Earnings', limit: '', rate: '' });
    showToast(`Added new record to ${masterCategory} successfully!`);
  };

  const handleToggleMasterStatus = (category: string, id: string) => {
    setMastersList((prev: any) => ({
      ...prev,
      [category]: prev[category].map((item: any) => item.id === id ? { ...item, status: item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } : item)
    }));
    const item = (mastersList as any)[category].find((i: any) => i.id === id);
    const newStat = item?.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    onAddAuditEntry({
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      performedBy: `${activeImpersonatedUser.name} (Admin)`,
      actionType: 'TOGGLE_MASTER_STATUS',
      targetUserId: id,
      targetUserName: item?.name || id,
      summary: `Toggled status of ${item?.name || id} to ${newStat}`,
      details: `Master record status changed to ${newStat} in ${category}.`,
    });
    showToast(`Status updated to ${newStat}.`);
  };

  const handleConfirmDeleteMaster = () => {
    if (!deleteModalRecord) return;
    const { category, id, name, usedInPayroll } = deleteModalRecord;
    if (usedInPayroll) {
      handleToggleMasterStatus(category, id);
      showToast(`Record '${name}' is used in active payroll transactions. Switched status to INACTIVE instead of permanent deletion.`);
    } else {
      setMastersList((prev: any) => ({
        ...prev,
        [category]: prev[category].filter((item: any) => item.id !== id)
      }));
      onAddAuditEntry({
        id: `AUD-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
        performedBy: `${activeImpersonatedUser.name} (Admin)`,
        actionType: 'DELETE_MASTER',
        targetUserId: id,
        targetUserName: name,
        summary: `Deleted master record: ${name}`,
        details: `Permanently deleted record ${name} from ${category}.`,
      });
      showToast(`Record '${name}' deleted successfully.`);
    }
    setDeleteModalRecord(null);
  };
  const [searchTerm, setSearchTerm] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'ALL' | 'ATTENDANCE' | 'PAYROLL' | 'STATUTORY' | 'PAYSLIP' | 'ADMIN'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');

  // Modal states
  const [editingUser, setEditingUser] = useState<HRPersonnelUser | null>(null);
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [isHeatmapExportDropdownOpen, setIsHeatmapExportDropdownOpen] = useState(false);
  const [notificationToast, setNotificationToast] = useState<string | null>(null);

  const handleExportHeatmapCSV = () => {
    exportHeatmapToCSV(personnelList, currentMonth);
    showToast('Downloaded Permissions Heatmap CSV.');
    setIsHeatmapExportDropdownOpen(false);
  };

  const handleExportHeatmapPDF = () => {
    exportHeatmapToPDF(personnelList, currentMonth);
    showToast('Generated Permissions Heatmap Audit PDF Documentation.');
    setIsHeatmapExportDropdownOpen(false);
  };

  // New user form state
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    employeeCode: `HR-USR-0${personnelList.length + 1}`,
    department: 'Human Resources',
    designation: 'HR Specialist',
    rolePreset: 'ATTENDANCE_HR' as RolePresetId,
    notes: '',
  });

  const showToast = (message: string) => {
    setNotificationToast(message);
    setTimeout(() => setNotificationToast(null), 3500);
  };

  // KPIs
  const stats = useMemo(() => {
    const total = personnelList.length;
    const active = personnelList.filter((u) => u.status === 'ACTIVE').length;
    const attendanceCount = personnelList.filter(
      (u) => u.scopes.attendance.canEditRosterConfig || u.scopes.attendance.canUploadPunches
    ).length;
    const payrollCount = personnelList.filter(
      (u) => u.scopes.payroll.canProcessPayrollRun || u.scopes.payroll.canEditComponents
    ).length;
    const statutoryCount = personnelList.filter(
      (u) => u.scopes.statutory.canExportPFECR || u.scopes.statutory.canExportESICReturn
    ).length;
    const payslipCount = personnelList.filter(
      (u) => u.scopes.payslip.canDownloadPayslips || u.scopes.payslip.canDownloadBankFile
    ).length;
    const adminCount = personnelList.filter((u) => u.rolePreset === 'ADMIN').length;

    return {
      total,
      active,
      attendanceCount,
      payrollCount,
      statutoryCount,
      payslipCount,
      adminCount,
    };
  }, [personnelList]);

  // Filtered personnel
  const filteredPersonnel = useMemo(() => {
    return personnelList.filter((user) => {
      const term = (searchTerm || '').trim().toLowerCase();
      const matchSearch =
        !term ||
        String(user.name || '').toLowerCase().includes(term) ||
        String(user.email || '').toLowerCase().includes(term) ||
        String(user.employeeCode || '').toLowerCase().includes(term) ||
        String(user.department || '').toLowerCase().includes(term) ||
        String(user.designation || '').toLowerCase().includes(term);

      const matchStatus = statusFilter === 'ALL' || user.status === statusFilter;

      let matchScope = true;
      if (scopeFilter === 'ATTENDANCE') {
        matchScope = user.scopes.attendance.canEditRosterConfig || user.scopes.attendance.canUploadPunches;
      } else if (scopeFilter === 'PAYROLL') {
        matchScope = user.scopes.payroll.canProcessPayrollRun || user.scopes.payroll.canEditComponents;
      } else if (scopeFilter === 'STATUTORY') {
        matchScope = user.scopes.statutory.canExportPFECR || user.scopes.statutory.canExportESICReturn;
      } else if (scopeFilter === 'PAYSLIP') {
        matchScope = user.scopes.payslip.canDownloadPayslips || user.scopes.payslip.canDownloadBankFile;
      } else if (scopeFilter === 'ADMIN') {
        matchScope = user.rolePreset === 'ADMIN' || user.canAccessAdminModule;
      }

      return matchSearch && matchStatus && matchScope;
    });
  }, [personnelList, searchTerm, statusFilter, scopeFilter]);

  // Handle Preset Selection in Edit Modal
  const handleApplyPresetToEditing = (preset: RolePresetId) => {
    if (!editingUser) return;
    const presetScopes = getPresetScopes(preset);
    setEditingUser({
      ...editingUser,
      rolePreset: preset,
      scopes: {
        attendance: presetScopes.attendance,
        payroll: presetScopes.payroll,
        statutory: presetScopes.statutory,
        payslip: presetScopes.payslip,
      },
      canAccessAdminModule: presetScopes.canAccessAdminModule,
    });
  };

  // Toggle specific scope permission in editing modal
  const handleToggleScope = (
    category: 'attendance' | 'payroll' | 'statutory' | 'payslip',
    key: string
  ) => {
    if (!editingUser) return;
    setEditingUser({
      ...editingUser,
      rolePreset: 'CUSTOM', // Any fine manual customization switches role to CUSTOM
      scopes: {
        ...editingUser.scopes,
        [category]: {
          ...editingUser.scopes[category],
          [key]: !((editingUser.scopes[category] as Record<string, any>)[key]),
        },
      },
    });
  };

  // Save changes to user scopes
  const handleSaveUserScopes = () => {
    if (!editingUser) return;

    const updatedList = personnelList.map((u) => (u.id === editingUser.id ? editingUser : u));
    onUpdatePersonnel(updatedList);

    // If we updated the currently active impersonated user, update that as well
    if (activeImpersonatedUser.id === editingUser.id) {
      onSelectActiveUser(editingUser);
    }

    // Log to audit trail
    onAddAuditEntry({
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      performedBy: `${activeImpersonatedUser.name} (Admin)`,
      actionType: 'UPDATE_SCOPES',
      targetUserId: editingUser.id,
      targetUserName: editingUser.name,
      summary: `Updated scopes for ${editingUser.name} (${editingUser.rolePreset})`,
      details: `Permissions customized for Attendance, Payroll, Statutory, and Payslip download modules.`,
    });

    setEditingUser(null);
    showToast(`Permissions updated successfully for ${editingUser.name}!`);
  };

  // Toggle User Status (Active vs Suspended)
  const handleToggleUserStatus = (userId: string) => {
    const target = personnelList.find((u) => u.id === userId);
    if (!target) return;

    const newStatus: UserStatus = target.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const updated = personnelList.map((u) => (u.id === userId ? { ...u, status: newStatus } : u));
    onUpdatePersonnel(updated);

    onAddAuditEntry({
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      performedBy: `${activeImpersonatedUser.name} (Admin)`,
      actionType: 'CHANGE_STATUS',
      targetUserId: target.id,
      targetUserName: target.name,
      summary: `Changed user status to ${newStatus}`,
      details: `User account ${target.name} (${target.employeeCode}) was marked as ${newStatus}.`,
    });

    showToast(`User ${target.name} marked as ${newStatus}.`);
  };

  // Create New HR User
  const handleCreateNewUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.name.trim() || !newUserForm.email.trim()) return;

    const presetScopes = getPresetScopes(newUserForm.rolePreset);
    const newUser: HRPersonnelUser = {
      id: `USR-HR-${Date.now().toString().slice(-4)}`,
      employeeCode: newUserForm.employeeCode,
      name: newUserForm.name,
      email: newUserForm.email,
      department: newUserForm.department,
      designation: newUserForm.designation,
      rolePreset: newUserForm.rolePreset,
      status: 'ACTIVE',
      scopes: {
        attendance: presetScopes.attendance,
        payroll: presetScopes.payroll,
        statutory: presetScopes.statutory,
        payslip: presetScopes.payslip,
      },
      canAccessAdminModule: presetScopes.canAccessAdminModule,
      createdAt: new Date().toISOString().split('T')[0],
      notes: newUserForm.notes || `Created with ${newUserForm.rolePreset} scope privileges.`,
    };

    onUpdatePersonnel([...personnelList, newUser]);

    onAddAuditEntry({
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      performedBy: `${activeImpersonatedUser.name} (Admin)`,
      actionType: 'CREATE_USER',
      targetUserId: newUser.id,
      targetUserName: newUser.name,
      summary: `Onboarded new HR personnel ${newUser.name}`,
      details: `Created new user account with ${newUser.rolePreset} scope presets in ${newUser.department}.`,
    });

    setIsAddUserModalOpen(false);
    setNewUserForm({
      name: '',
      email: '',
      employeeCode: `HR-USR-0${personnelList.length + 2}`,
      department: 'Human Resources',
      designation: 'HR Specialist',
      rolePreset: 'ATTENDANCE_HR',
      notes: '',
    });
    showToast(`New user ${newUser.name} enrolled successfully!`);
  };

  // Export Access Control Matrix to Excel
  const handleExportMatrixExcel = () => {
    const data = personnelList.map((u) => ({
      'Employee Code': u.employeeCode,
      'Full Name': u.name,
      'Official Email': u.email,
      Department: u.department,
      Designation: u.designation,
      'Role Preset': u.rolePreset,
      Status: u.status,
      // Attendance Scope
      'Attendance - View Roster': u.scopes.attendance.canViewRoster ? 'YES' : 'NO',
      'Attendance - Edit Roster Rules': u.scopes.attendance.canEditRosterConfig ? 'YES' : 'NO',
      'Attendance - Upload Biometrics': u.scopes.attendance.canUploadPunches ? 'YES' : 'NO',
      'Attendance - Approve Grace': u.scopes.attendance.canApproveGraceExceptions ? 'YES' : 'NO',
      'Attendance - Saturday Off Auth': u.scopes.attendance.canApproveSaturdayOff ? 'YES' : 'NO',
      // Payroll Scope
      'Payroll - View Register': u.scopes.payroll.canViewSalaryRegister ? 'YES' : 'NO',
      'Payroll - Edit Components': u.scopes.payroll.canEditComponents ? 'YES' : 'NO',
      'Payroll - Process Payroll Run': u.scopes.payroll.canProcessPayrollRun ? 'YES' : 'NO',
      'Payroll - Enroll Joinees 50% CTC': u.scopes.payroll.canEnrollJoinees ? 'YES' : 'NO',
      'Payroll - Resolve Variances': u.scopes.payroll.canResolveVariances ? 'YES' : 'NO',
      // Statutory Scope
      'Statutory - View Modules': u.scopes.statutory.canViewStatutoryModules ? 'YES' : 'NO',
      'Statutory - Export PF ECR': u.scopes.statutory.canExportPFECR ? 'YES' : 'NO',
      'Statutory - Edit PF Settings': u.scopes.statutory.canEditPFSettings ? 'YES' : 'NO',
      'Statutory - Export ESIC Return': u.scopes.statutory.canExportESICReturn ? 'YES' : 'NO',
      'Statutory - Configure PT': u.scopes.statutory.canConfigurePTSlabs ? 'YES' : 'NO',
      'Statutory - Generate TDS 24Q': u.scopes.statutory.canGenerateTDS24Q ? 'YES' : 'NO',
      // Payslip & Downloads Scope
      'Payslip - View Payslips': u.scopes.payslip.canViewPayslips ? 'YES' : 'NO',
      'Payslip - Download Payslips': u.scopes.payslip.canDownloadPayslips ? 'YES' : 'NO',
      'Payslip - Download Bank NEFT File': u.scopes.payslip.canDownloadBankFile ? 'YES' : 'NO',
      'Payslip - Download Statutory Reports': u.scopes.payslip.canDownloadStatutoryReports ? 'YES' : 'NO',
      'Payslip - Download Master Package': u.scopes.payslip.canDownloadFullMasterPackage ? 'YES' : 'NO',
      'Admin Module Full Access': u.canAccessAdminModule ? 'YES' : 'NO',
      'Created Date': u.createdAt,
      'Last Login': u.lastLogin || 'N/A',
      Notes: u.notes || '',
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'HR_Access_Control_Matrix');
    XLSX.writeFile(workbook, `HR_Access_Control_Matrix_${currentMonth.replace(/\s+/g, '_')}.xlsx`);
    showToast('Access Control Matrix exported to Excel successfully!');
  };

  return (
    <div className="space-y-6">
      {/* Toast notification */}
      {notificationToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center space-x-2 text-xs border border-slate-700 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notificationToast}</span>
        </div>
      )}

      {/* Top Banner: Administrator Overview & Active Persona Impersonation Switcher */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-sm border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <div className="flex items-center space-x-2.5">
              <div className="bg-indigo-600/30 border border-indigo-500/40 p-2 rounded-xl">
                <ShieldCheck className="w-6 h-6 text-indigo-400" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-lg font-bold text-white">
                    HR Personnel Access Control & Scope Delegation
                  </h2>
                  <span className="bg-indigo-500/20 text-indigo-300 text-[11px] font-semibold px-2 py-0.5 rounded border border-indigo-500/30">
                    Admin Portal
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                  Configure and delegate segregated scopes of work for HR team members. Assign granular
                  permissions across Attendance, Payroll Register, Statutory Filings, and Payslip/Bank Payout downloads.
                </p>
              </div>
            </div>
          </div>

          {/* Active Acting Persona / Impersonator */}
          <div className="flex flex-wrap items-center gap-3 bg-slate-800/90 border border-slate-700 p-3 rounded-xl">
            <div className="text-xs">
              <span className="text-slate-400 block text-[10px] font-medium uppercase">Active User Session:</span>
              <span className="font-bold text-white flex items-center">
                {activeImpersonatedUser.name}
                <span className="ml-1.5 text-[10px] bg-indigo-500/30 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-500/40">
                  {activeImpersonatedUser.rolePreset}
                </span>
              </span>
            </div>

            <div className="h-7 w-px bg-slate-700 mx-1 hidden sm:block"></div>

            <div className="flex items-center space-x-2">
              <span className="text-[11px] text-slate-400 font-medium">Test as:</span>
              <select
                value={activeImpersonatedUser.id}
                onChange={(e) => {
                  const selected = personnelList.find((u) => u.id === e.target.value);
                  if (selected) {
                    onSelectActiveUser(selected);
                    showToast(`Switched active user session to ${selected.name} (${selected.rolePreset})`);
                  }
                }}
                className="bg-slate-900 border border-slate-600 text-indigo-300 text-xs font-semibold rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                {personnelList.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.rolePreset})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 5 Pillar Metric Cards + Heatmap Alert Card */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 mt-6 pt-5 border-t border-slate-800/80 text-xs">
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3">
            <span className="text-slate-400 text-[11px] block">Total HR Personnel</span>
            <span className="text-lg font-bold text-white">{stats.total}</span>
            <span className="text-[10px] text-emerald-400 block mt-0.5 font-medium">{stats.active} Active</span>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3">
            <span className="text-slate-400 text-[11px] block flex items-center">
              <Clock className="w-3 h-3 text-purple-400 mr-1" />
              Attendance Scope
            </span>
            <span className="text-lg font-bold text-purple-300">{stats.attendanceCount}</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Roster & Biometrics</span>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3">
            <span className="text-slate-400 text-[11px] block flex items-center">
              <Receipt className="w-3 h-3 text-indigo-400 mr-1" />
              Payroll Scope
            </span>
            <span className="text-lg font-bold text-indigo-300">{stats.payrollCount}</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Salary & Joinee CTC</span>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3">
            <span className="text-slate-400 text-[11px] block flex items-center">
              <Shield className="w-3 h-3 text-blue-400 mr-1" />
              Statutory Scope
            </span>
            <span className="text-lg font-bold text-blue-300">{stats.statutoryCount}</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">PF, ESIC, PT, TDS</span>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3">
            <span className="text-slate-400 text-[11px] block flex items-center">
              <Download className="w-3 h-3 text-emerald-400 mr-1" />
              Payslip & Payout
            </span>
            <span className="text-lg font-bold text-emerald-300">{stats.payslipCount}</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Bank File & Reports</span>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3">
            <span className="text-slate-400 text-[11px] block flex items-center">
              <KeyRound className="w-3 h-3 text-amber-400 mr-1" />
              Super Admins
            </span>
            <span className="text-lg font-bold text-amber-300">{stats.adminCount}</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Full System Override</span>
          </div>

          <div
            onClick={() => setActiveTab('HEATMAP')}
            className={`border rounded-xl p-3 cursor-pointer transition group ${
              activeTab === 'HEATMAP'
                ? 'bg-rose-950/50 border-rose-500 shadow-md shadow-rose-950'
                : 'bg-slate-800/60 hover:bg-slate-800 border-rose-500/40 hover:border-rose-400'
            }`}
          >
            <span className="text-slate-400 text-[11px] block flex items-center group-hover:text-rose-300">
              <Flame className="w-3 h-3 text-rose-400 mr-1 animate-pulse" />
              PoLP Heatmap
            </span>
            <span className="text-lg font-bold text-rose-400">Risk Audit</span>
            <span className="text-[10px] text-rose-300/80 block mt-0.5 font-medium flex items-center">
              <span>View Exposure</span>
              <ArrowRight className="w-2.5 h-2.5 ml-1 group-hover:translate-x-0.5 transition" />
            </span>
          </div>
        </div>
      </div>

      {/* Sub Tabs: Matrix vs Scope Definition Guide vs Audit History */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('MATRIX')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
              activeTab === 'MATRIX'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Personnel Scope Matrix ({personnelList.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('HEATMAP')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
              activeTab === 'HEATMAP'
                ? 'bg-rose-600 text-white shadow-xs font-bold'
                : 'bg-white text-slate-700 hover:bg-rose-50 hover:text-rose-700 border border-slate-200'
            }`}
          >
            <Flame className={`w-3.5 h-3.5 ${activeTab === 'HEATMAP' ? 'text-white' : 'text-rose-500'}`} />
            <span>Permissions Heatmap &amp; PoLP</span>
            <span
              className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full border ${
                activeTab === 'HEATMAP'
                  ? 'bg-rose-700 text-white border-rose-500'
                  : 'bg-rose-100 text-rose-800 border-rose-200'
              }`}
            >
              Audit
            </span>
          </button>

          <button
            onClick={() => setActiveTab('SCOPES_GUIDE')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
              activeTab === 'SCOPES_GUIDE'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Scope Pillars & Boundaries</span>
          </button>

          <button
            onClick={() => setActiveTab('AUDIT_LOG')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
              activeTab === 'AUDIT_LOG'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Audit Trail Log ({auditTrail.length})</span>
          </button>
        </div>

        {/* Global Actions: Add Personnel, Export Matrix, Export Heatmap */}
        <div className="flex items-center space-x-2 relative">
          {/* Export Heatmap Dropdown Button */}
          <div className="relative">
            <button
              onClick={() => setIsHeatmapExportDropdownOpen(!isHeatmapExportDropdownOpen)}
              className="flex items-center bg-rose-50 hover:bg-rose-100 text-rose-800 px-3 py-1.5 rounded-lg border border-rose-300 shadow-2xs text-xs font-bold transition cursor-pointer"
              title="Export Permissions Heatmap as CSV or PDF Audit Document"
            >
              <Flame className="w-3.5 h-3.5 mr-1.5 text-rose-600" />
              <span>Export Heatmap</span>
              <ChevronDown className="w-3.5 h-3.5 ml-1 text-rose-500" />
            </button>

            {isHeatmapExportDropdownOpen && (
              <div className="absolute right-0 mt-1.5 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-40 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-3 py-1.5 border-b border-slate-100 text-[10px] uppercase font-bold text-slate-400">
                  Heatmap Audit Export Formats
                </div>

                <button
                  onClick={handleExportHeatmapPDF}
                  className="w-full px-3 py-2 text-left hover:bg-rose-50 flex items-start space-x-2.5 transition text-xs cursor-pointer group"
                >
                  <FileText className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-800 group-hover:text-rose-900">
                      Audit PDF Report (.pdf)
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Landscape audit documentation with PoLP score &amp; sign-off
                    </div>
                  </div>
                </button>

                <button
                  onClick={handleExportHeatmapCSV}
                  className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-start space-x-2.5 transition text-xs cursor-pointer group border-t border-slate-100"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-800 group-hover:text-slate-900">
                      Permissions Matrix (.csv)
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Raw CSV data with all 8 sensitive categories &amp; flags
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={handleExportMatrixExcel}
            className="flex items-center bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 shadow-xs text-xs font-semibold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
            Export Matrix .xlsx
          </button>

          <button
            onClick={() => setIsAddUserModalOpen(true)}
            className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg shadow-xs text-xs font-semibold cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 mr-1.5" />
            Add HR Personnel
          </button>
        </div>
      </div>

      {/* 1. MAIN TAB: PERSONNEL & SCOPES MATRIX */}
      {activeTab === 'MATRIX' && (
        <div className="space-y-4">
          {/* Filter & Search Toolbar */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-500 font-medium flex items-center">
                <Filter className="w-3.5 h-3.5 mr-1 text-slate-400" />
                Filter by Scope:
              </span>

              {(
                [
                  { id: 'ALL', label: 'All Personnel' },
                  { id: 'ATTENDANCE', label: 'Attendance Scope' },
                  { id: 'PAYROLL', label: 'Payroll Scope' },
                  { id: 'STATUTORY', label: 'Statutory Scope' },
                  { id: 'PAYSLIP', label: 'Payslip & Payout' },
                  { id: 'ADMIN', label: 'Admin Access' },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  onClick={() => setScopeFilter(chip.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                    scopeFilter === chip.id
                      ? 'bg-indigo-100 text-indigo-800 border border-indigo-300'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-transparent'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="flex items-center space-x-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search name, code, department..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-52 sm:w-64"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="ALL">All Status</option>
                <option value="ACTIVE">Active Only</option>
                <option value="SUSPENDED">Suspended Only</option>
              </select>
            </div>
          </div>

          {/* User Matrix Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-600 text-[11px] uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">HR Personnel</th>
                    <th className="py-3 px-3">Role Preset</th>
                    <th className="py-3 px-3 text-center">Attendance Scope</th>
                    <th className="py-3 px-3 text-center">Payroll Scope</th>
                    <th className="py-3 px-3 text-center">Statutory Scope</th>
                    <th className="py-3 px-3 text-center">Payslips & Payout</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPersonnel.map((user) => {
                    const isActingAs = activeImpersonatedUser.id === user.id;
                    const att = user.scopes.attendance;
                    const pay = user.scopes.payroll;
                    const stat = user.scopes.statutory;
                    const rep = user.scopes.payslip;

                    return (
                      <tr
                        key={user.id}
                        className={`hover:bg-slate-50/80 transition ${
                          isActingAs ? 'bg-indigo-50/40' : ''
                        }`}
                      >
                        {/* User Identity */}
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                              {String(user.name || 'User')
                                .split(' ')
                                .filter(Boolean)
                                .map((n) => n[0])
                                .join('')
                                .slice(0, 2)
                                .toUpperCase()}
                            </div>
                            <div>
                              <div className="flex items-center space-x-1.5">
                                <span className="font-bold text-slate-900">{user.name}</span>
                                {isActingAs && (
                                  <span className="text-[10px] bg-indigo-600 text-white font-semibold px-1.5 py-0.2 rounded">
                                    Active
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                <span className="font-mono text-slate-600">{user.employeeCode}</span> •{' '}
                                {user.email}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {user.designation} ({user.department})
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Role Preset Badge */}
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                              user.rolePreset === 'ADMIN'
                                ? 'bg-amber-50 text-amber-800 border-amber-300'
                                : user.rolePreset === 'ATTENDANCE_HR'
                                ? 'bg-purple-50 text-purple-800 border-purple-300'
                                : user.rolePreset === 'PAYROLL_EXEC'
                                ? 'bg-indigo-50 text-indigo-800 border-indigo-300'
                                : user.rolePreset === 'STATUTORY_SPEC'
                                ? 'bg-blue-50 text-blue-800 border-blue-300'
                                : 'bg-slate-100 text-slate-700 border-slate-300'
                            }`}
                          >
                            {user.rolePreset === 'ADMIN' && <KeyRound className="w-3 h-3 mr-1" />}
                            {user.rolePreset}
                          </span>
                        </td>

                        {/* Attendance Scope Status */}
                        <td className="py-3 px-3 text-center">
                          {att.canEditRosterConfig || att.canUploadPunches ? (
                            <div className="inline-flex flex-col items-center">
                              <span className="inline-flex items-center text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                <Check className="w-3 h-3 mr-1 text-emerald-600" />
                                Authorized
                              </span>
                              <span className="text-[9px] text-slate-400 mt-0.5">
                                {att.canEditRosterConfig ? 'Edit Roster' : 'View'} •{' '}
                                {att.canUploadPunches ? 'Punch Sync' : ''}
                              </span>
                            </div>
                          ) : att.canViewRoster ? (
                            <span className="inline-flex items-center text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                              <Eye className="w-3 h-3 mr-1 text-slate-500" />
                              View Only
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-[10px] text-slate-400">
                              <X className="w-3 h-3 mr-0.5 text-slate-300" />
                              No Access
                            </span>
                          )}
                        </td>

                        {/* Payroll Scope Status */}
                        <td className="py-3 px-3 text-center">
                          {pay.canProcessPayrollRun || pay.canEditComponents ? (
                            <div className="inline-flex flex-col items-center">
                              <span className="inline-flex items-center text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                                <Check className="w-3 h-3 mr-1 text-indigo-600" />
                                Processing
                              </span>
                              <span className="text-[9px] text-slate-400 mt-0.5">
                                {pay.canProcessPayrollRun ? 'Run Payroll' : 'Edit Pay'} •{' '}
                                {pay.canEnrollJoinees ? 'Joinee 50%' : ''}
                              </span>
                            </div>
                          ) : pay.canViewSalaryRegister ? (
                            <span className="inline-flex items-center text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                              <Eye className="w-3 h-3 mr-1 text-slate-500" />
                              View Only
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-[10px] text-slate-400">
                              <X className="w-3 h-3 mr-0.5 text-slate-300" />
                              No Access
                            </span>
                          )}
                        </td>

                        {/* Statutory Scope Status */}
                        <td className="py-3 px-3 text-center">
                          {stat.canExportPFECR || stat.canExportESICReturn || stat.canConfigurePTSlabs ? (
                            <div className="inline-flex flex-col items-center">
                              <span className="inline-flex items-center text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                <Check className="w-3 h-3 mr-1 text-blue-600" />
                                Filing Scope
                              </span>
                              <span className="text-[9px] text-slate-400 mt-0.5">
                                {stat.canExportPFECR ? 'PF ECR' : ''} • {stat.canExportESICReturn ? 'ESIC' : ''} •{' '}
                                {stat.canGenerateTDS24Q ? '24Q' : ''}
                              </span>
                            </div>
                          ) : stat.canViewStatutoryModules ? (
                            <span className="inline-flex items-center text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                              <Eye className="w-3 h-3 mr-1 text-slate-500" />
                              View Only
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-[10px] text-slate-400">
                              <X className="w-3 h-3 mr-0.5 text-slate-300" />
                              No Access
                            </span>
                          )}
                        </td>

                        {/* Payslip & Reports Status */}
                        <td className="py-3 px-3 text-center">
                          {rep.canDownloadBankFile || rep.canDownloadFullMasterPackage ? (
                            <div className="inline-flex flex-col items-center">
                              <span className="inline-flex items-center text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                <Download className="w-3 h-3 mr-1 text-amber-600" />
                                Full Payout
                              </span>
                              <span className="text-[9px] text-slate-400 mt-0.5">
                                Bank NEFT File + ZIP
                              </span>
                            </div>
                          ) : rep.canDownloadPayslips ? (
                            <div className="inline-flex flex-col items-center">
                              <span className="inline-flex items-center text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                <Download className="w-3 h-3 mr-1 text-emerald-600" />
                                Payslips Only
                              </span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center text-[10px] text-slate-400">
                              <X className="w-3 h-3 mr-0.5 text-slate-300" />
                              No Access
                            </span>
                          )}
                        </td>

                        {/* Status Toggle */}
                        <td className="py-3 px-3 text-center">
                          <button
                            onClick={() => handleToggleUserStatus(user.id)}
                            title="Click to toggle Active / Suspended status"
                            className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded cursor-pointer transition ${
                              user.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                            }`}
                          >
                            {user.status === 'ACTIVE' ? (
                              <>
                                <Unlock className="w-3 h-3 mr-1" />
                                Active
                              </>
                            ) : (
                              <>
                                <Lock className="w-3 h-3 mr-1" />
                                Suspended
                              </>
                            )}
                          </button>
                        </td>

                        {/* Row Actions */}
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center space-x-1.5">
                            <button
                              onClick={() => {
                                onSelectActiveUser(user);
                                showToast(`Now acting as ${user.name} (${user.rolePreset})`);
                              }}
                              disabled={isActingAs}
                              title="Test platform as this HR user"
                              className={`p-1.5 rounded-lg border text-xs cursor-pointer transition ${
                                isActingAs
                                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-default'
                                  : 'bg-white hover:bg-indigo-50 text-indigo-600 border-slate-200 hover:border-indigo-300'
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => setEditingUser(JSON.parse(JSON.stringify(user)))}
                              title="Edit Permissions & Scopes"
                              className="inline-flex items-center bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white px-2.5 py-1 rounded-lg border border-indigo-200 text-xs font-semibold cursor-pointer transition"
                            >
                              <Edit3 className="w-3 h-3 mr-1" />
                              <span>Assign Scopes</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredPersonnel.length === 0 && (
              <div className="py-12 text-center text-slate-500 text-xs">
                No HR personnel found matching the current search or scope filter.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. SUB TAB: VISUAL PERMISSIONS HEATMAP & POLP OVER-PROVISIONING AUDIT */}
      {activeTab === 'HEATMAP' && (
        <PermissionsHeatmapView
          personnelList={personnelList}
          onUpdatePersonnel={onUpdatePersonnel}
          auditTrail={auditTrail}
          onAddAuditEntry={onAddAuditEntry}
          activeImpersonatedUser={activeImpersonatedUser}
          currentMonth={currentMonth}
          onOpenEditUser={(u) => setEditingUser(u)}
        />
      )}

      {/* 3. SUB TAB: SCOPE PILLARS & FUNCTIONAL BOUNDARIES */}
      {activeTab === 'SCOPES_GUIDE' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Pillar 1: Attendance & Roster */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 mb-3">
                <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Attendance & Roster Scope</h3>
                  <span className="text-[11px] text-slate-500">
                    Governs shifts, flexible windows, and biometric punch pairings
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Front-End Fixed Shifts:</strong> Manage 09:30 AM – 06:30 PM shift times and 15-minute grace windows (capped at 6 instances/month).
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Back-End Flexible Window:</strong> Configure 08:00 AM – 08:00 PM flexible shifts with 1-hour lunch break deduction.
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Saturday Week-Off Threshold:</strong> Validate cumulative 48 working hours logged across Monday to Friday.
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Biometric Terminal Linking:</strong> Ingest CSV, Excel, and DAT raw punch-in/out records and resolve missed punches.
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>Governed Module: Roster & Labour Code Tab</span>
              <span className="font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                Attendance HR
              </span>
            </div>
          </div>

          {/* Pillar 2: Payroll Processing */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 mb-3">
                <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Payroll Processing Scope</h3>
                  <span className="text-[11px] text-slate-500">
                    Gross remuneration, 50% Basic structuring, and pay runs
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Code on Wages 50% Rule:</strong> Ensure Basic + DA accounts for ≥ 50% of gross remuneration; reclassify excess allowances into deemed wages.
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>New Joinee Enrollment:</strong> Formulate CTC breakdowns online or ingest multi-record Excel templates.
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Reconciliation Engine:</strong> Review gross-to-net variances, flag anomalies, and apply salary adjustments.
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Add-On Components:</strong> Map custom recurring earnings (project bonuses) and deductions (gym, wellness).
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>Governed Modules: Gross & Deductions, Joinees</span>
              <span className="font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                Payroll Executive
              </span>
            </div>
          </div>

          {/* Pillar 3: Statutory Compliance */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 mb-3">
                <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Statutory Compliance Scope</h3>
                  <span className="text-[11px] text-slate-500">
                    EPFO, ESIC, State PT, and Income Tax Form 24Q TDS filings
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>EPFO ECR Plain Text:</strong> Generate Unified Portal compliant #~# electronic returns with Account 1, 2, 10, 21, and 22 breakdowns.
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>ESIC Monthly Returns:</strong> Apply ₹21,000 threshold, 0.75% employee and 3.25% employer calculations under ESI Act 1948.
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>State PT Slabs:</strong> Calculate Karnataka ₹200, Maharashtra ₹175/₹200/₹300, and West Bengal slab structures.
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>TDS Form 24Q:</strong> Quarterly tax schedules with Section 206AA audit for non-PAN employees.
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>Governed Modules: PF, ESI, PT, and TDS Tabs</span>
              <span className="font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                Statutory Specialist
              </span>
            </div>
          </div>

          {/* Pillar 4: Payslip Distribution & Financial Exports */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 mb-3">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Payslip & Payout Downloads Scope</h3>
                  <span className="text-[11px] text-slate-500">
                    Bank NEFT files, employee PDF payslips, and master ZIP archives
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Bank Payout File:</strong> Generate HDFC/ICICI/SBI compliant NEFT, RTGS, and CMS text files with encrypted hash checks.
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Bulk Payslip PDFs:</strong> Produce branded, printable employee payslips with detailed earnings, deductions, and attendance days.
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Department Cost Allocations:</strong> Export headcount and cost center salary expenditure reports for finance leadership.
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Consolidated Master Package:</strong> Download comprehensive ZIP containing all statutory schedules, reconciliation sheets, and registers.
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>Governed Modules: Reports & Downloads, Header Actions</span>
              <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                Disbursement Authorized
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 3. SUB TAB: AUDIT TRAIL LOG */}
      {activeTab === 'AUDIT_LOG' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Access Control Audit Trail</h3>
              <p className="text-xs text-slate-500">
                Complete forensic record of all permission assignments, role updates, and user status changes.
              </p>
            </div>
            <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg border border-slate-200 font-mono font-semibold">
              {auditTrail.length} Logged Actions
            </span>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {auditTrail.map((log) => (
              <div key={log.id} className="p-4 hover:bg-slate-50/70 transition flex items-start space-x-3">
                <div className="mt-0.5 p-1.5 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <History className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span className="font-bold text-slate-900">{log.summary}</span>
                    <span className="text-[11px] font-mono text-slate-400">{log.timestamp}</span>
                  </div>
                  <p className="text-slate-600 text-[11px] mt-0.5">{log.details}</p>
                  <div className="flex items-center space-x-3 mt-1.5 text-[10px] text-slate-500">
                    <span>
                      Performed By: <strong className="text-slate-700">{log.performedBy}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Target User: <strong className="text-slate-700">{log.targetUserName}</strong>
                    </span>
                    <span>•</span>
                    <span className="bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-mono">
                      {log.actionType}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: EDIT SCOPES / PERMISSION ASSIGNMENT DRAWER */}
      {/* ========================================================================= */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-slate-200 p-5 flex items-center justify-between z-10">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Assign Scopes for {editingUser.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingUser.designation} • {editingUser.email} • Code: {editingUser.employeeCode}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setEditingUser(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Quick Template Presets */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <span className="text-xs font-bold text-slate-700 block mb-2">
                  Apply Standard Role Scope Template:
                </span>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'ADMIN', label: 'Super Administrator' },
                      { id: 'ATTENDANCE_HR', label: 'Attendance Specialist' },
                      { id: 'PAYROLL_EXEC', label: 'Payroll Executive' },
                      { id: 'STATUTORY_SPEC', label: 'Statutory Specialist' },
                      { id: 'EMPLOYEE_VIEW', label: 'Employee Self-Service' },
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyPresetToEditing(preset.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                        editingUser.rolePreset === preset.id
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scope Pillar 1: Attendance */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-purple-50/70 px-4 py-2.5 border-b border-purple-100 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-purple-700" />
                    <span className="text-xs font-bold text-purple-900">Attendance & Roster Scope</span>
                  </div>
                  <span className="text-[10px] text-purple-700 bg-purple-100/70 px-2 py-0.5 rounded font-medium">
                    Shifts, Punches & Grace
                  </span>
                </div>

                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.attendance.canViewRoster}
                      onChange={() => handleToggleScope('attendance', 'canViewRoster')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">View Shifts & Rosters</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.attendance.canEditRosterConfig}
                      onChange={() => handleToggleScope('attendance', 'canEditRosterConfig')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Edit Roster & Grace Parameters</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.attendance.canUploadPunches}
                      onChange={() => handleToggleScope('attendance', 'canUploadPunches')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Ingest & Upload Biometric Punches</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.attendance.canApproveGraceExceptions}
                      onChange={() => handleToggleScope('attendance', 'canApproveGraceExceptions')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Approve Grace / Late Exceptions</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.attendance.canApproveSaturdayOff}
                      onChange={() => handleToggleScope('attendance', 'canApproveSaturdayOff')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Authorize Saturday Off (48h target)</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.attendance.canExportAttendanceReports}
                      onChange={() => handleToggleScope('attendance', 'canExportAttendanceReports')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Export Biometric & LOP Summary</span>
                  </label>
                </div>
              </div>

              {/* Scope Pillar 2: Payroll */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-indigo-50/70 px-4 py-2.5 border-b border-indigo-100 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Receipt className="w-4 h-4 text-indigo-700" />
                    <span className="text-xs font-bold text-indigo-900">Payroll Processing Scope</span>
                  </div>
                  <span className="text-[10px] text-indigo-700 bg-indigo-100/70 px-2 py-0.5 rounded font-medium">
                    50% Basic Rule & Register
                  </span>
                </div>

                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.payroll.canViewSalaryRegister}
                      onChange={() => handleToggleScope('payroll', 'canViewSalaryRegister')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">View Master Salary Register</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.payroll.canEditComponents}
                      onChange={() => handleToggleScope('payroll', 'canEditComponents')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Edit Components & Add-on Allowances</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.payroll.canProcessPayrollRun}
                      onChange={() => handleToggleScope('payroll', 'canProcessPayrollRun')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Process Monthly Payroll Run</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.payroll.canEnrollJoinees}
                      onChange={() => handleToggleScope('payroll', 'canEnrollJoinees')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Enroll Joinees & 50% CTC Structure</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.payroll.canResolveVariances}
                      onChange={() => handleToggleScope('payroll', 'canResolveVariances')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Resolve Mismatches & Variances</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.payroll.canFreezePayroll}
                      onChange={() => handleToggleScope('payroll', 'canFreezePayroll')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Lock & Freeze Monthly Payroll</span>
                  </label>
                </div>
              </div>

              {/* Scope Pillar 3: Statutory */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-blue-50/70 px-4 py-2.5 border-b border-blue-100 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Shield className="w-4 h-4 text-blue-700" />
                    <span className="text-xs font-bold text-blue-900">Statutory Compliance Scope</span>
                  </div>
                  <span className="text-[10px] text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded font-medium">
                    EPFO, ESIC, PT, TDS
                  </span>
                </div>

                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.statutory.canViewStatutoryModules}
                      onChange={() => handleToggleScope('statutory', 'canViewStatutoryModules')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">View Statutory Returns & Schedulers</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.statutory.canExportPFECR}
                      onChange={() => handleToggleScope('statutory', 'canExportPFECR')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Generate EPFO ECR #~# Text File</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.statutory.canEditPFSettings}
                      onChange={() => handleToggleScope('statutory', 'canEditPFSettings')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Edit PF Ceilings & Contribution Rules</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.statutory.canExportESICReturn}
                      onChange={() => handleToggleScope('statutory', 'canExportESICReturn')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Compute ESIC Return (₹21,000 Cap)</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.statutory.canConfigurePTSlabs}
                      onChange={() => handleToggleScope('statutory', 'canConfigurePTSlabs')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Configure State PT Slabs</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.statutory.canGenerateTDS24Q}
                      onChange={() => handleToggleScope('statutory', 'canGenerateTDS24Q')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Generate Form 24Q TDS Schedule</span>
                  </label>
                </div>
              </div>

              {/* Scope Pillar 4: Payslip & Reports Downloads */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-emerald-50/70 px-4 py-2.5 border-b border-emerald-100 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Download className="w-4 h-4 text-emerald-700" />
                    <span className="text-xs font-bold text-emerald-900">Payslip & Reports Downloads Scope</span>
                  </div>
                  <span className="text-[10px] text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded font-medium">
                    Disbursement & Bank NEFT
                  </span>
                </div>

                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.payslip.canViewPayslips}
                      onChange={() => handleToggleScope('payslip', 'canViewPayslips')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">View Employee Payslips</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.payslip.canDownloadPayslips}
                      onChange={() => handleToggleScope('payslip', 'canDownloadPayslips')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Download Individual & Bulk Payslips</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.payslip.canDownloadBankFile}
                      onChange={() => handleToggleScope('payslip', 'canDownloadBankFile')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-bold text-emerald-800">
                      Download Bank NEFT / RTGS Payout File
                    </span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.payslip.canDownloadStatutoryReports}
                      onChange={() => handleToggleScope('payslip', 'canDownloadStatutoryReports')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Download Statutory Schedules (.xlsx)</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.payslip.canDownloadCostCenterReports}
                      onChange={() => handleToggleScope('payslip', 'canDownloadCostCenterReports')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Download Cost Center Department Reports</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingUser.scopes.payslip.canDownloadFullMasterPackage}
                      onChange={() => handleToggleScope('payslip', 'canDownloadFullMasterPackage')}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-slate-700 font-medium">Download Complete Master ZIP Archive</span>
                  </label>
                </div>
              </div>

              {/* Admin Access Privilege */}
              <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-amber-900 flex items-center">
                    <KeyRound className="w-4 h-4 text-amber-600 mr-1.5" />
                    Admin Access Control Privilege
                  </span>
                  <p className="text-[11px] text-amber-700 mt-0.5">
                    Allows this user to access this Admin Portal, delegate scopes to others, and manage access logs.
                  </p>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingUser.canAccessAdminModule}
                    onChange={(e) =>
                      setEditingUser({ ...editingUser, canAccessAdminModule: e.target.checked })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                </label>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-slate-50 border-t border-slate-200 p-4 px-6 flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSaveUserScopes}
                className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center space-x-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Save Scopes & Permissions</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: ADD NEW HR PERSONNEL MODAL */}
      {/* ========================================================================= */}
      {isAddUserModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <UserPlus className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">Enroll New HR Personnel</h3>
              </div>
              <button
                onClick={() => setIsAddUserModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNewUser} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alok Verma"
                    value={newUserForm.name}
                    onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Official Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="alok.v@company.com"
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Employee Code</label>
                  <input
                    type="text"
                    value={newUserForm.employeeCode}
                    onChange={(e) => setNewUserForm({ ...newUserForm, employeeCode: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Department</label>
                  <input
                    type="text"
                    value={newUserForm.department}
                    onChange={(e) => setNewUserForm({ ...newUserForm, department: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Designation</label>
                  <input
                    type="text"
                    value={newUserForm.designation}
                    onChange={(e) => setNewUserForm({ ...newUserForm, designation: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Initial Role Preset *</label>
                  <select
                    value={newUserForm.rolePreset}
                    onChange={(e) =>
                      setNewUserForm({ ...newUserForm, rolePreset: e.target.value as RolePresetId })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="ATTENDANCE_HR">Attendance Specialist (Roster & Biometrics)</option>
                    <option value="PAYROLL_EXEC">Payroll Executive (Salary & 50% CTC)</option>
                    <option value="STATUTORY_SPEC">Statutory Specialist (PF, ESIC, PT, TDS)</option>
                    <option value="ADMIN">Super Administrator (Full System Scope)</option>
                    <option value="EMPLOYEE_VIEW">Employee View Only</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Access Assignment Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Assigned to supervise shift rosters and biometric attendance pairing."
                  value={newUserForm.notes}
                  onChange={(e) => setNewUserForm({ ...newUserForm, notes: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsAddUserModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center space-x-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Enroll Personnel</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
