import React, { useState, useMemo, useEffect } from 'react';
import {
  Shield,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Download,
  Upload,
  FileSpreadsheet,
  Search,
  Filter,
  Plus,
  Edit3,
  Eye,
  History,
  Trash2,
  Users,
  UserCheck,
  RefreshCw,
  ArrowRight,
  Check,
  X,
  Info,
  Calendar,
  Building2,
  Sparkles,
  GitCommit,
  CheckCheck,
  ExternalLink,
} from 'lucide-react';
import {
  ApprovalMappingRecord,
  ApprovalMappingAuditLog,
} from '../types/timeManagement';
import {
  SAMPLE_APPROVAL_MAPPINGS,
  SAMPLE_APPROVAL_AUDIT_LOGS,
} from '../data/sampleTimeManagementData';
import * as XLSX from 'xlsx';

// Common active managers list across departments for quick dropdown selection
export const ELIGIBLE_MANAGERS = [
  { name: 'Vikram Malhotra', code: 'EMP1005', designation: 'VP of Engineering', dept: 'Engineering' },
  { name: 'Sunita Rao', code: 'EMP1006', designation: 'Head of HR & People Ops', dept: 'Human Resources' },
  { name: 'Amitabh Roy', code: 'EMP1008', designation: 'VP of Sales & Growth', dept: 'Sales & Marketing' },
  { name: 'Ramesh Iyer', code: 'EMP1009', designation: 'Chief Financial Officer', dept: 'Finance & Accounts' },
  { name: 'Rajesh Kumar', code: 'EMP1007', designation: 'Director of Operations', dept: 'Operations' },
  { name: 'Ananya Sharma', code: 'EMP1010', designation: 'Head of Legal & Compliance', dept: 'Legal & Secretarial' },
  { name: 'Pooja Nair', code: 'EMP1011', designation: 'Sr. HR Business Partner', dept: 'Human Resources' },
  { name: 'Suresh Menon', code: 'EMP1012', designation: 'IT Infrastructure Director', dept: 'IT & Infrastructure' },
  { name: 'Karan Mehra', code: 'EMP1013', designation: 'Engineering Manager', dept: 'Engineering' },
  { name: 'Devika Pillai', code: 'EMP1014', designation: 'Finance Controller', dept: 'Finance & Accounts' },
];

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Two-Level Approval Hierarchy Validation Rules Engine:
 * 1. Rule 1: Level 1 Approver !== Level 2 Approver (Distinct two levels required)
 * 2. Rule 2: Anti-Self-Approval (Employee cannot approve themselves at L1 or L2)
 * 3. Rule 3: Alternate Approvers Distinction (Alt L1 !== L1, Alt L2 !== L2, Alt !== Employee)
 * 4. Rule 4: Mandatory Approvers Assigned (Both L1 and L2 must be present)
 * 5. Rule 5: Date Range Validity (Effective From required; Effective To >= Effective From)
 * 6. Rule 6: Circular Reporting Check (Loop detection across mapping records)
 */
export function validateTwoLevelApproval(
  record: Partial<ApprovalMappingRecord>,
  allMappings: ApprovalMappingRecord[] = []
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const empName = (record.employeeName || '').trim().toLowerCase();
  const empCode = (record.employeeCode || '').trim().toLowerCase();
  const l1 = (record.level1Approver || '').trim();
  const l2 = (record.level2Approver || '').trim();
  const altL1 = (record.alternateLevel1 || '').trim();
  const altL2 = (record.alternateLevel2 || '').trim();
  const l1Lower = l1.toLowerCase();
  const l2Lower = l2.toLowerCase();
  const altL1Lower = altL1.toLowerCase();
  const altL2Lower = altL2.toLowerCase();

  // Rule 4: Mandatory fields
  if (!record.employeeCode || !record.employeeCode.trim()) {
    errors.push('Employee ID is required.');
  }
  if (!record.employeeName || !record.employeeName.trim()) {
    errors.push('Employee Name is required.');
  }
  if (!l1) {
    errors.push('Level 1 Approver (Reporting Manager) is mandatory.');
  }
  if (!l2) {
    errors.push('Level 2 Approver (HOD / Reviewing Manager) is mandatory.');
  }
  if (!record.effectiveFrom) {
    errors.push('Effective From Date is mandatory.');
  }

  // Rule 1: Level 1 !== Level 2
  if (l1 && l2 && l1Lower === l2Lower) {
    errors.push('Level 1 and Level 2 Approvers cannot be the same individual. Two distinct approval tiers are required.');
  }

  // Rule 2: Anti-Self-Approval
  if (l1 && (l1Lower === empName || l1Lower === empCode)) {
    errors.push(`Self-Approval Violation: Employee "${record.employeeName}" cannot be assigned as their own Level 1 Approver.`);
  }
  if (l2 && (l2Lower === empName || l2Lower === empCode)) {
    errors.push(`Self-Approval Violation: Employee "${record.employeeName}" cannot be assigned as their own Level 2 Approver.`);
  }

  // Rule 3: Alternate Approvers Distinction
  if (altL1) {
    if (altL1Lower === l1Lower) {
      errors.push('Alternate Level 1 Approver cannot be identical to the Primary Level 1 Approver.');
    }
    if (altL1Lower === empName || altL1Lower === empCode) {
      errors.push('Employee cannot be assigned as their own Alternate Level 1 Approver.');
    }
  }

  if (altL2) {
    if (altL2Lower === l2Lower) {
      errors.push('Alternate Level 2 Approver cannot be identical to the Primary Level 2 Approver.');
    }
    if (altL2Lower === empName || altL2Lower === empCode) {
      errors.push('Employee cannot be assigned as their own Alternate Level 2 Approver.');
    }
  }

  if (altL1 && altL2 && altL1Lower === altL2Lower) {
    warnings.push('Alternate Level 1 and Alternate Level 2 are assigned to the same delegate.');
  }

  // Rule 5: Date Validation
  if (record.effectiveFrom && record.effectiveTo) {
    if (new Date(record.effectiveTo) < new Date(record.effectiveFrom)) {
      errors.push('Effective To Date cannot precede Effective From Date.');
    }
  }

  // Rule 6: Circular Hierarchy Loop Prevention (Direct reciprocal reporting check)
  if (l1 && empName && allMappings.length > 0) {
    const managerRecord = allMappings.find(
      (m) =>
        m.employeeName.trim().toLowerCase() === l1Lower ||
        m.employeeCode.trim().toLowerCase() === l1Lower
    );
    if (managerRecord) {
      const mgrL1 = (managerRecord.level1Approver || '').trim().toLowerCase();
      if (mgrL1 === empName || mgrL1 === empCode) {
        warnings.push(
          `Potential Reciprocal Hierarchy: ${record.employeeName} reports to ${l1}, while ${l1} also reports to ${record.employeeName} at Level 1.`
        );
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

export interface AttendanceApprovalMappingViewProps {
  currentMonth: string;
  mappings?: ApprovalMappingRecord[];
  onUpdateMappings?: (mappings: ApprovalMappingRecord[]) => void;
  auditLogs?: ApprovalMappingAuditLog[];
  onUpdateAuditLogs?: (logs: ApprovalMappingAuditLog[]) => void;
}

export const AttendanceApprovalMappingView: React.FC<AttendanceApprovalMappingViewProps> = ({
  currentMonth,
  mappings: initialMappings,
  onUpdateMappings,
  auditLogs: initialLogs,
  onUpdateAuditLogs,
}) => {
  const STORAGE_KEY_APPROVAL = `payroll_approval_mappings_${currentMonth}`;
  const STORAGE_KEY_LOGS = `payroll_approval_audit_logs_${currentMonth}`;

  // Internal state with localStorage fallback
  const [mappings, setMappings] = useState<ApprovalMappingRecord[]>(() => {
    if (initialMappings && initialMappings.length > 0) return initialMappings;
    try {
      const saved = localStorage.getItem(STORAGE_KEY_APPROVAL);
      return saved ? JSON.parse(saved) : SAMPLE_APPROVAL_MAPPINGS;
    } catch {
      return SAMPLE_APPROVAL_MAPPINGS;
    }
  });

  const [auditLogs, setAuditLogs] = useState<ApprovalMappingAuditLog[]>(() => {
    if (initialLogs && initialLogs.length > 0) return initialLogs;
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LOGS);
      return saved ? JSON.parse(saved) : SAMPLE_APPROVAL_AUDIT_LOGS;
    } catch {
      return SAMPLE_APPROVAL_AUDIT_LOGS;
    }
  });

  // Sync to parent & storage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_APPROVAL, JSON.stringify(mappings));
    } catch (e) {
      console.warn('Storage sync error', e);
    }
    if (onUpdateMappings) onUpdateMappings(mappings);
  }, [mappings, STORAGE_KEY_APPROVAL, onUpdateMappings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(auditLogs));
    } catch (e) {
      console.warn('Storage sync error', e);
    }
    if (onUpdateAuditLogs) onUpdateAuditLogs(auditLogs);
  }, [auditLogs, STORAGE_KEY_LOGS, onUpdateAuditLogs]);

  // Filtering & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [complianceFilter, setComplianceFilter] = useState<'ALL' | 'COMPLIANT' | 'CONFLICT'>('ALL');

  // Modals state
  const [selectedMappingForView, setSelectedMappingForView] = useState<ApprovalMappingRecord | null>(null);
  const [selectedMappingForEdit, setSelectedMappingForEdit] = useState<ApprovalMappingRecord | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyEmployeeFilter, setHistoryEmployeeFilter] = useState<string | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isDeptAssignModalOpen, setIsDeptAssignModalOpen] = useState(false);
  const [deptAssignDraft, setDeptAssignDraft] = useState({
    department: 'Engineering',
    level1Approver: 'Vikram Malhotra',
    level2Approver: 'Sunita Rao',
    alternateLevel1: '',
    alternateLevel2: '',
    effectiveFrom: '2026-04-01',
  });

  const handleSaveDeptAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptAssignDraft.level1Approver || !deptAssignDraft.level2Approver) {
      alert('Please select both Level 1 and Level 2 approvers.');
      return;
    }
    if (deptAssignDraft.level1Approver === deptAssignDraft.level2Approver) {
      alert('Level 1 and Level 2 Approvers cannot be the same person.');
      return;
    }

    const targetDept = deptAssignDraft.department;
    let updatedCount = 0;
    const newLogs: ApprovalMappingAuditLog[] = [];

    const updatedMappings = mappings.map((m) => {
      if (m.department === targetDept) {
        if (
          m.employeeName.toLowerCase() === deptAssignDraft.level1Approver.toLowerCase() ||
          m.employeeName.toLowerCase() === deptAssignDraft.level2Approver.toLowerCase()
        ) {
          return m;
        }

        updatedCount++;
        const prev = { ...m };
        const updated = {
          ...m,
          level1Approver: deptAssignDraft.level1Approver,
          level2Approver: deptAssignDraft.level2Approver,
          alternateLevel1: deptAssignDraft.alternateLevel1 || m.alternateLevel1,
          alternateLevel2: deptAssignDraft.alternateLevel2 || m.alternateLevel2,
          effectiveFrom: deptAssignDraft.effectiveFrom || m.effectiveFrom,
          lastUpdatedBy: 'HR Admin (Dept Bulk Assign)',
          lastUpdatedDate: new Date().toISOString().substring(0, 10),
        };

        newLogs.push({
          id: `LOG-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 1000)}`,
          employeeCode: updated.employeeCode,
          employeeName: updated.employeeName,
          previousLevel1: prev.level1Approver,
          newLevel1: updated.level1Approver,
          previousLevel2: prev.level2Approver,
          newLevel2: updated.level2Approver,
          effectiveFrom: updated.effectiveFrom,
          reason: `Department-based bulk assignment for ${targetDept}`,
          changedBy: 'HR Admin (Admin)',
          changeDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
          source: 'BULK_UPLOAD',
          status: 'ACTIVE',
        });

        return updated;
      }
      return m;
    });

    if (updatedCount === 0) {
      alert(`No employees found matching department "${targetDept}". Please check department name.`);
      return;
    }

    setMappings(updatedMappings);
    setAuditLogs([...newLogs, ...auditLogs]);
    setIsDeptAssignModalOpen(false);
    showToast(`Successfully assigned Level 1 & Level 2 approvers for ${updatedCount} employees in ${targetDept}!`);
  };

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Inline editing state: row ID being edited
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [inlineDraft, setInlineDraft] = useState<Partial<ApprovalMappingRecord>>({});

  // New Single Mapping Form draft state
  const [newMappingDraft, setNewMappingDraft] = useState<Partial<ApprovalMappingRecord>>({
    employeeCode: '',
    employeeName: '',
    department: 'Engineering',
    designation: 'Software Engineer',
    grade: 'E2',
    location: 'Bangalore HQ',
    employeeCategory: 'Permanent',
    level1Approver: 'Vikram Malhotra',
    level2Approver: 'Sunita Rao',
    alternateLevel1: 'Rajesh Kumar',
    alternateLevel2: 'Ananya Sharma',
    effectiveFrom: '2026-04-01',
    effectiveTo: '2027-03-31',
    status: 'ACTIVE',
  });

  // Bulk Upload File Parse & Validation State
  interface UploadValidationRow {
    rowNumber: number;
    rawRecord: Partial<ApprovalMappingRecord>;
    validation: ValidationResult;
  }
  const [uploadParsedRows, setUploadParsedRows] = useState<UploadValidationRow[]>([]);
  const [uploadFileName, setUploadFileName] = useState<string>('');
  const [uploadFilterTab, setUploadFilterTab] = useState<'ALL' | 'ERRORS' | 'VALID'>('ALL');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 5000);
  };

  // Unique departments for filter
  const departmentsList = useMemo(() => {
    const set = new Set<string>();
    mappings.forEach((m) => {
      if (m.department) set.add(m.department);
    });
    return Array.from(set).sort();
  }, [mappings]);

  // Evaluated mappings with validation metadata
  const evaluatedMappings = useMemo(() => {
    return mappings.map((m) => {
      const validation = validateTwoLevelApproval(m, mappings);
      return {
        ...m,
        validation,
      };
    });
  }, [mappings]);

  // Filtered rows for table
  const filteredMappings = useMemo(() => {
    return evaluatedMappings.filter((item) => {
      const matchesSearch =
        item.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.level1Approver.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.level2Approver.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDept = selectedDeptFilter === 'ALL' || item.department === selectedDeptFilter;
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const matchesCompliance =
        complianceFilter === 'ALL' ||
        (complianceFilter === 'COMPLIANT' && item.validation.isValid) ||
        (complianceFilter === 'CONFLICT' && !item.validation.isValid);

      return matchesSearch && matchesDept && matchesStatus && matchesCompliance;
    });
  }, [evaluatedMappings, searchQuery, selectedDeptFilter, statusFilter, complianceFilter]);

  // Statistics
  const stats = useMemo(() => {
    const total = evaluatedMappings.length;
    const compliant = evaluatedMappings.filter((m) => m.validation.isValid).length;
    const conflicts = evaluatedMappings.filter((m) => !m.validation.isValid).length;
    const activeCount = evaluatedMappings.filter((m) => m.status === 'ACTIVE').length;
    const withAlternates = evaluatedMappings.filter((m) => m.alternateLevel1 || m.alternateLevel2).length;
    return { total, compliant, conflicts, activeCount, withAlternates };
  }, [evaluatedMappings]);

  // Inline edit handlers
  const handleStartInlineEdit = (record: ApprovalMappingRecord) => {
    setEditingRowId(record.id);
    setInlineDraft({ ...record });
  };

  const handleCancelInlineEdit = () => {
    setEditingRowId(null);
    setInlineDraft({});
  };

  const handleSaveInlineEdit = () => {
    if (!editingRowId) return;
    const validation = validateTwoLevelApproval(inlineDraft, mappings);
    if (!validation.isValid) {
      alert(`Cannot save mapping due to validation errors:\n• ${validation.errors.join('\n• ')}`);
      return;
    }

    const prev = mappings.find((m) => m.id === editingRowId);
    const updated = mappings.map((m) =>
      m.id === editingRowId ? ({ ...m, ...inlineDraft, lastUpdatedDate: new Date().toISOString().substring(0, 10) } as ApprovalMappingRecord) : m
    );

    setMappings(updated);

    // Audit log
    if (prev && inlineDraft.level1Approver && inlineDraft.level2Approver) {
      const isChanged =
        prev.level1Approver !== inlineDraft.level1Approver ||
        prev.level2Approver !== inlineDraft.level2Approver ||
        prev.alternateLevel1 !== inlineDraft.alternateLevel1 ||
        prev.alternateLevel2 !== inlineDraft.alternateLevel2;

      if (isChanged) {
        const newLog: ApprovalMappingAuditLog = {
          id: `LOG-${Date.now().toString().slice(-4)}`,
          employeeCode: prev.employeeCode,
          employeeName: prev.employeeName,
          previousLevel1: prev.level1Approver,
          newLevel1: inlineDraft.level1Approver,
          previousLevel2: prev.level2Approver,
          newLevel2: inlineDraft.level2Approver,
          effectiveFrom: inlineDraft.effectiveFrom || prev.effectiveFrom,
          reason: 'Inline table edit by HR Administrator',
          changedBy: 'HR Admin (Admin)',
          changeDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
          source: 'MANUAL_EDIT',
          status: 'ACTIVE',
        };
        setAuditLogs([newLog, ...auditLogs]);
      }
    }

    setEditingRowId(null);
    setInlineDraft({});
    showToast(`Approval mapping updated inline for ${inlineDraft.employeeName || 'employee'}.`);
  };

  // Full Edit Modal Save
  const handleSaveEditModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMappingForEdit) return;

    const validation = validateTwoLevelApproval(selectedMappingForEdit, mappings);
    if (!validation.isValid) {
      alert(`Validation Error:\n• ${validation.errors.join('\n• ')}`);
      return;
    }

    const prev = mappings.find((m) => m.id === selectedMappingForEdit.id);
    const updated = mappings.map((m) =>
      m.id === selectedMappingForEdit.id
        ? {
            ...selectedMappingForEdit,
            lastUpdatedBy: 'HR Admin (Admin)',
            lastUpdatedDate: new Date().toISOString().substring(0, 10),
          }
        : m
    );
    setMappings(updated);

    const newLog: ApprovalMappingAuditLog = {
      id: `LOG-${Date.now().toString().slice(-4)}`,
      employeeCode: selectedMappingForEdit.employeeCode,
      employeeName: selectedMappingForEdit.employeeName,
      previousLevel1: prev ? prev.level1Approver : '-',
      newLevel1: selectedMappingForEdit.level1Approver,
      previousLevel2: prev ? prev.level2Approver : '-',
      newLevel2: selectedMappingForEdit.level2Approver,
      effectiveFrom: selectedMappingForEdit.effectiveFrom,
      reason: 'Updated via Full Edit Form',
      changedBy: 'HR Admin (Admin)',
      changeDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
      source: 'MANUAL_EDIT',
      status: 'ACTIVE',
    };
    setAuditLogs([newLog, ...auditLogs]);
    setSelectedMappingForEdit(null);
    showToast(`Approval hierarchy updated for ${selectedMappingForEdit.employeeName}.`);
  };

  // Add New Mapping Save
  const handleSaveNewMapping = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateTwoLevelApproval(newMappingDraft, mappings);
    if (!validation.isValid) {
      alert(`Validation Error:\n• ${validation.errors.join('\n• ')}`);
      return;
    }

    // Check duplicate employee code
    const existing = mappings.find(
      (m) => m.employeeCode.toUpperCase() === (newMappingDraft.employeeCode || '').toUpperCase()
    );
    if (existing) {
      alert(`An approval mapping already exists for Employee ID ${newMappingDraft.employeeCode}. Use Edit instead.`);
      return;
    }

    const newRecord: ApprovalMappingRecord = {
      id: `MAP-${Date.now().toString().slice(-4)}`,
      employeeCode: newMappingDraft.employeeCode!.trim().toUpperCase(),
      employeeName: newMappingDraft.employeeName!.trim(),
      department: newMappingDraft.department || 'Engineering',
      designation: newMappingDraft.designation || 'Staff',
      grade: newMappingDraft.grade || 'E1',
      location: newMappingDraft.location || 'Bangalore HQ',
      employeeCategory: newMappingDraft.employeeCategory || 'Permanent',
      level1Approver: newMappingDraft.level1Approver!,
      level2Approver: newMappingDraft.level2Approver!,
      alternateLevel1: newMappingDraft.alternateLevel1 || '',
      alternateLevel2: newMappingDraft.alternateLevel2 || '',
      effectiveFrom: newMappingDraft.effectiveFrom || '2026-04-01',
      effectiveTo: newMappingDraft.effectiveTo || '',
      status: (newMappingDraft.status as any) || 'ACTIVE',
      lastUpdatedBy: 'HR Admin (Admin)',
      lastUpdatedDate: new Date().toISOString().substring(0, 10),
    };

    setMappings([newRecord, ...mappings]);

    const newLog: ApprovalMappingAuditLog = {
      id: `LOG-${Date.now().toString().slice(-4)}`,
      employeeCode: newRecord.employeeCode,
      employeeName: newRecord.employeeName,
      previousLevel1: '-',
      newLevel1: newRecord.level1Approver,
      previousLevel2: '-',
      newLevel2: newRecord.level2Approver,
      effectiveFrom: newRecord.effectiveFrom,
      reason: 'Initial setup of approval mapping',
      changedBy: 'HR Admin (Admin)',
      changeDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
      source: 'MANUAL_EDIT',
      status: 'ACTIVE',
    };
    setAuditLogs([newLog, ...auditLogs]);
    setIsAddModalOpen(false);
    showToast(`New approval mapping successfully created for ${newRecord.employeeName}.`);
  };

  // Delete Mapping
  const handleDeleteMapping = (id: string, name: string) => {
    if (confirm(`Are you sure you want to remove the approval mapping for "${name}"?`)) {
      setMappings(mappings.filter((m) => m.id !== id));
      showToast(`Approval mapping removed for ${name}.`);
    }
  };

  // Excel Template Download
  const handleDownloadExcelTemplate = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Template data with examples
    const templateData = [
      {
        'Company Code': 'NXG_IND',
        'Employee ID': 'EMP1001',
        'Employee Name': 'Aarav Sharma',
        Department: 'Engineering',
        Designation: 'Lead Software Engineer',
        Grade: 'M2',
        Location: 'Bengaluru - Tech Park',
        'Employee Category': 'Permanent',
        'Level 1 Approver (RM)': 'Vikram Malhotra',
        'Alternate Level 1': 'Rajesh Kumar',
        'Level 2 Approver (HOD)': 'Sunita Rao',
        'Alternate Level 2': 'Ananya Sharma',
        'Effective From (YYYY-MM-DD)': '2026-04-01',
        'Effective To (YYYY-MM-DD)': '2027-03-31',
        Status: 'ACTIVE',
      },
      {
        'Company Code': 'NXG_IND',
        'Employee ID': 'EMP1002',
        'Employee Name': 'Priya Sundaram',
        Department: 'Engineering',
        Designation: 'Senior Frontend Engineer',
        Grade: 'M1',
        Location: 'Bengaluru - Tech Park',
        'Employee Category': 'Permanent',
        'Level 1 Approver (RM)': 'Vikram Malhotra',
        'Alternate Level 1': 'Karan Mehra',
        'Level 2 Approver (HOD)': 'Sunita Rao',
        'Alternate Level 2': 'Ananya Sharma',
        'Effective From (YYYY-MM-DD)': '2026-04-01',
        'Effective To (YYYY-MM-DD)': '2027-03-31',
        Status: 'ACTIVE',
      },
      {
        'Company Code': 'NXG_IND',
        'Employee ID': 'EMP1003',
        'Employee Name': 'Rohan Deshmukh',
        Department: 'Finance & Accounts',
        Designation: 'Finance Manager',
        Grade: 'M3',
        Location: 'Mumbai - BKC',
        'Employee Category': 'Permanent',
        'Level 1 Approver (RM)': 'Ramesh Iyer',
        'Alternate Level 1': 'Devika Pillai',
        'Level 2 Approver (HOD)': 'Sunita Rao',
        'Alternate Level 2': 'Vikram Malhotra',
        'Effective From (YYYY-MM-DD)': '2026-04-01',
        'Effective To (YYYY-MM-DD)': '',
        Status: 'ACTIVE',
      },
    ];
    const wsInput = XLSX.utils.json_to_sheet(templateData);
    XLSX.utils.book_append_sheet(wb, wsInput, 'Approval Hierarchy Input');

    // Sheet 2: Eligible Approvers Reference
    const approversData = ELIGIBLE_MANAGERS.map((mgr) => ({
      'Manager Code': mgr.code,
      'Full Name': mgr.name,
      Designation: mgr.designation,
      Department: mgr.dept,
      'Eligible Tiers': 'Level 1, Level 2 & Alternates',
    }));
    const wsRef = XLSX.utils.json_to_sheet(approversData);
    XLSX.utils.book_append_sheet(wb, wsRef, 'Approver Reference List');

    // Sheet 3: Validation Rules & Instructions
    const instructionsData = [
      {
        Rule_No: 'RULE 1',
        Validation_Item: 'Two Distinct Levels',
        Requirement: 'Level 1 Approver and Level 2 Approver must be two distinct individuals. L1 !== L2.',
      },
      {
        Rule_No: 'RULE 2',
        Validation_Item: 'Anti-Self-Approval',
        Requirement: 'An employee cannot be listed as their own Level 1 or Level 2 approver. Employee !== L1 and Employee !== L2.',
      },
      {
        Rule_No: 'RULE 3',
        Validation_Item: 'Alternate Approver Differentiation',
        Requirement: 'Alternate Level 1 cannot be the Primary Level 1. Alternate Level 2 cannot be the Primary Level 2.',
      },
      {
        Rule_No: 'RULE 4',
        Validation_Item: 'Mandatory Columns',
        Requirement: 'Employee ID, Employee Name, Level 1 Approver, Level 2 Approver, and Effective From are mandatory.',
      },
      {
        Rule_No: 'RULE 5',
        Validation_Item: 'Date Format',
        Requirement: 'Use standard ISO format YYYY-MM-DD. Effective To date (if filled) must not precede Effective From.',
      },
      {
        Rule_No: 'RULE 6',
        Validation_Item: 'Status Values',
        Requirement: 'Only ACTIVE or INACTIVE are permitted in the Status column.',
      },
    ];
    const wsRules = XLSX.utils.json_to_sheet(instructionsData);
    XLSX.utils.book_append_sheet(wb, wsRules, 'Validation Rules & SOP');

    XLSX.writeFile(wb, 'Attendance_Approval_Mapping_Template.xlsx');
    showToast('Downloaded Attendance Approval Mapping Excel Template (.xlsx).');
  };

  // Export Current Mappings to Excel
  const handleExportCurrentMappings = () => {
    const exportData = evaluatedMappings.map((m) => ({
      'Employee Code': m.employeeCode,
      'Employee Name': m.employeeName,
      Department: m.department,
      Designation: m.designation,
      Grade: m.grade,
      Location: m.location,
      'Level 1 Approver (RM)': m.level1Approver,
      'Alternate Level 1': m.alternateLevel1 || '-',
      'Level 2 Approver (HOD)': m.level2Approver,
      'Alternate Level 2': m.alternateLevel2 || '-',
      'Effective From': m.effectiveFrom,
      'Effective To': m.effectiveTo || 'Open',
      Status: m.status,
      'Two-Level Compliant': m.validation.isValid ? 'YES' : 'NO - CONFLICT',
      'Validation Remarks': m.validation.errors.join('; ') || 'Passes all 2-level rules',
      'Last Updated By': m.lastUpdatedBy,
      'Last Updated Date': m.lastUpdatedDate,
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Approval Mappings');
    XLSX.writeFile(wb, `Attendance_Approval_Mappings_${currentMonth}.xlsx`);
    showToast(`Exported ${exportData.length} approval hierarchy records to Excel.`);
  };

  // Bulk Upload File Handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadFileName(file.name);
    const reader = new FileReader();

    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const sheetName = wb.SheetNames[0];
        const ws = wb.Sheets[sheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(ws);

        if (!rawJson || rawJson.length === 0) {
          alert('Uploaded Excel file appears empty. Please check the sheet.');
          return;
        }

        // Map and validate rows
        const parsed: UploadValidationRow[] = rawJson.map((row, idx) => {
          const mappedRecord: Partial<ApprovalMappingRecord> = {
            employeeCode: String(row['Employee ID'] || row['Employee Code'] || row['employeeCode'] || '').trim(),
            employeeName: String(row['Employee Name'] || row['employeeName'] || '').trim(),
            department: String(row['Department'] || row['department'] || 'General').trim(),
            designation: String(row['Designation'] || row['designation'] || 'Staff').trim(),
            grade: String(row['Grade'] || row['grade'] || 'E1').trim(),
            location: String(row['Location'] || row['location'] || 'HQ').trim(),
            employeeCategory: String(row['Employee Category'] || row['Category'] || 'Permanent').trim(),
            level1Approver: String(
              row['Level 1 Approver (RM)'] || row['Level 1 Approver'] || row['level1Approver'] || ''
            ).trim(),
            alternateLevel1: String(
              row['Alternate Level 1'] || row['Alternate Level 1 Approver'] || row['alternateLevel1'] || ''
            ).trim(),
            level2Approver: String(
              row['Level 2 Approver (HOD)'] || row['Level 2 Approver'] || row['level2Approver'] || ''
            ).trim(),
            alternateLevel2: String(
              row['Alternate Level 2'] || row['Alternate Level 2 Approver'] || row['alternateLevel2'] || ''
            ).trim(),
            effectiveFrom: String(
              row['Effective From (YYYY-MM-DD)'] || row['Effective From'] || row['effectiveFrom'] || '2026-04-01'
            ).trim(),
            effectiveTo: String(
              row['Effective To (YYYY-MM-DD)'] || row['Effective To'] || row['effectiveTo'] || ''
            ).trim(),
            status: (String(row['Status'] || 'ACTIVE').toUpperCase() === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE') as any,
          };

          const validation = validateTwoLevelApproval(mappedRecord, mappings);

          return {
            rowNumber: idx + 2, // Account for header row in Excel
            rawRecord: mappedRecord,
            validation,
          };
        });

        setUploadParsedRows(parsed);
        setIsUploadModalOpen(true);
      } catch (err: any) {
        console.error('File parsing error', err);
        alert(`Failed to parse Excel file: ${err.message || 'Unknown format'}`);
      }
    };

    reader.readAsBinaryString(file);
    // Reset input
    e.target.value = '';
  };

  // Export Bulk Upload Errors
  const handleDownloadUploadErrors = () => {
    const errorRows = uploadParsedRows
      .filter((r) => !r.validation.isValid)
      .map((r) => ({
        'Excel Row Number': r.rowNumber,
        'Employee ID': r.rawRecord.employeeCode,
        'Employee Name': r.rawRecord.employeeName,
        'Level 1 Approver': r.rawRecord.level1Approver,
        'Level 2 Approver': r.rawRecord.level2Approver,
        'Errors Detected': r.validation.errors.join(' | '),
        'Warnings Detected': r.validation.warnings.join(' | '),
        'Action Required': 'Fix approver collision or provide missing mandatory fields',
      }));

    if (errorRows.length === 0) {
      alert('There are no errors in the uploaded file!');
      return;
    }

    const ws = XLSX.utils.json_to_sheet(errorRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Upload Errors');
    XLSX.writeFile(wb, 'Approval_Mapping_Upload_Errors.xlsx');
    showToast(`Downloaded error report with ${errorRows.length} flagged rows.`);
  };

  // Commit Bulk Upload Valid Rows
  const handleCommitUpload = (onlyValid: boolean) => {
    const toCommit = uploadParsedRows.filter((r) => (onlyValid ? r.validation.isValid : true));

    if (toCommit.length === 0) {
      alert('No valid records available to save.');
      return;
    }

    const existingMap = new Map<string, ApprovalMappingRecord>(mappings.map((m) => [m.employeeCode.toUpperCase(), m]));
    const newLogs: ApprovalMappingAuditLog[] = [];

    toCommit.forEach((row) => {
      const code = row.rawRecord.employeeCode!.toUpperCase();
      const prev: ApprovalMappingRecord | undefined = existingMap.get(code);

      const updatedRecord: ApprovalMappingRecord = {
        id: prev?.id || `MAP-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 1000)}`,
        employeeCode: code,
        employeeName: row.rawRecord.employeeName || 'Staff',
        department: row.rawRecord.department || 'General',
        designation: row.rawRecord.designation || 'Staff',
        grade: row.rawRecord.grade || 'E1',
        location: row.rawRecord.location || 'HQ',
        employeeCategory: row.rawRecord.employeeCategory || 'Permanent',
        level1Approver: row.rawRecord.level1Approver || '',
        alternateLevel1: row.rawRecord.alternateLevel1 || '',
        level2Approver: row.rawRecord.level2Approver || '',
        alternateLevel2: row.rawRecord.alternateLevel2 || '',
        effectiveFrom: row.rawRecord.effectiveFrom || '2026-04-01',
        effectiveTo: row.rawRecord.effectiveTo || '',
        status: row.rawRecord.status || 'ACTIVE',
        lastUpdatedBy: 'Excel Bulk Upload (HR)',
        lastUpdatedDate: new Date().toISOString().substring(0, 10),
      };

      existingMap.set(code, updatedRecord);

      newLogs.push({
        id: `LOG-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 1000)}`,
        employeeCode: code,
        employeeName: updatedRecord.employeeName,
        previousLevel1: prev ? prev.level1Approver : '-',
        newLevel1: updatedRecord.level1Approver,
        previousLevel2: prev ? prev.level2Approver : '-',
        newLevel2: updatedRecord.level2Approver,
        effectiveFrom: updatedRecord.effectiveFrom,
        reason: `Bulk upload from ${uploadFileName}`,
        changedBy: 'HR Admin (Admin)',
        changeDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
        source: 'BULK_UPLOAD',
        status: 'ACTIVE',
      });
    });

    const updatedList = Array.from(existingMap.values());
    setMappings(updatedList);
    setAuditLogs([...newLogs, ...auditLogs]);

    setIsUploadModalOpen(false);
    setUploadParsedRows([]);
    setUploadFileName('');

    showToast(`Bulk upload completed: ${toCommit.length} employee hierarchies updated successfully.`);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center justify-between text-xs font-semibold animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-200" />
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-white hover:text-emerald-100 font-bold ml-4">
            ×
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5">
              <div className="p-2.5 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-700">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Attendance Approval Mapping & Hierarchy Engine
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure multi-level reporting lines, Level 1 & Level 2 approvers, alternate delegates, and validate attendance approval compliance with strict anti-self-approval enforcement.
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadExcelTemplate}
              className="flex items-center bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer border border-slate-200"
              title="Download standardized Excel template with instructions and manager list"
            >
              <Download className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
              Template (.xlsx)
            </button>

            <label
              className="flex items-center bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer border border-indigo-200 shadow-xs"
              title="Upload completed employee approval mapping Excel file"
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" />
              Bulk Upload (.xlsx)
              <input
                type="file"
                accept=".xlsx, .xls, .csv"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>

            <button
              onClick={handleExportCurrentMappings}
              className="flex items-center bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5" />
              Export Active
            </button>

            <button
              onClick={() => {
                setHistoryEmployeeFilter(null);
                setIsHistoryModalOpen(true);
              }}
              className="flex items-center bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer border border-purple-200"
            >
              <History className="w-3.5 h-3.5 mr-1.5" />
              Audit Log ({auditLogs.length})
            </button>

            <button
              onClick={() => setIsDeptAssignModalOpen(true)}
              className="flex items-center bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer border border-indigo-200 shadow-xs"
              title="Assign Department Head & Manager to all employees in a department simultaneously"
            >
              <Building2 className="w-3.5 h-3.5 mr-1.5" />
              Assign by Department
            </button>

            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Mapping
            </button>
          </div>
        </div>

        {/* Quick KPI Stat Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 mt-6 pt-5 border-t border-slate-100">
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Total Mapped</span>
            <div className="text-xl font-black text-slate-900 mt-1 flex items-center justify-between">
              <span>{stats.total}</span>
              <Users className="w-4 h-4 text-slate-400" />
            </div>
            <span className="text-[10px] text-slate-500">{stats.activeCount} currently active</span>
          </div>

          <div
            onClick={() => setComplianceFilter('COMPLIANT')}
            className={`p-3.5 rounded-xl border cursor-pointer transition ${
              complianceFilter === 'COMPLIANT'
                ? 'bg-emerald-100/60 border-emerald-300 ring-2 ring-emerald-500'
                : 'bg-emerald-50/50 border-emerald-200 hover:bg-emerald-50'
            }`}
          >
            <span className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider block">2-Level Compliant</span>
            <div className="text-xl font-black text-emerald-700 mt-1 flex items-center justify-between">
              <span>{stats.compliant}</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="text-[10px] text-emerald-700 font-medium">Distinct L1 & L2 verified</span>
          </div>

          <div
            onClick={() => setComplianceFilter(stats.conflicts > 0 ? 'CONFLICT' : 'ALL')}
            className={`p-3.5 rounded-xl border cursor-pointer transition ${
              stats.conflicts > 0
                ? complianceFilter === 'CONFLICT'
                  ? 'bg-red-100/80 border-red-300 ring-2 ring-red-500'
                  : 'bg-red-50 border-red-200 hover:bg-red-100/50'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <span className={`text-[11px] font-semibold uppercase tracking-wider block ${stats.conflicts > 0 ? 'text-red-700' : 'text-slate-500'}`}>
              Rule Conflicts
            </span>
            <div className={`text-xl font-black mt-1 flex items-center justify-between ${stats.conflicts > 0 ? 'text-red-600' : 'text-slate-800'}`}>
              <span>{stats.conflicts}</span>
              <AlertTriangle className={`w-4 h-4 ${stats.conflicts > 0 ? 'text-red-500' : 'text-slate-300'}`} />
            </div>
            <span className={`text-[10px] font-medium ${stats.conflicts > 0 ? 'text-red-600' : 'text-slate-500'}`}>
              {stats.conflicts > 0 ? 'Requires immediate fix' : 'Zero violations'}
            </span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Alternate Delegates</span>
            <div className="text-xl font-black text-indigo-700 mt-1 flex items-center justify-between">
              <span>{stats.withAlternates}</span>
              <UserCheck className="w-4 h-4 text-indigo-500" />
            </div>
            <span className="text-[10px] text-slate-500">Fail-safe coverage enabled</span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Current Cycle</span>
            <div className="text-sm font-bold text-slate-800 mt-1 flex items-center justify-between">
              <span>{currentMonth}</span>
              <Calendar className="w-4 h-4 text-slate-400" />
            </div>
            <span className="text-[10px] text-slate-500">Synced to Attendance Engine</span>
          </div>
        </div>
      </div>

      {/* Search and Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by Employee ID, Name, Department, or Approver..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9.5 pr-4 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Department */}
            <select
              value={selectedDeptFilter}
              onChange={(e) => setSelectedDeptFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All Departments ({departmentsList.length})</option>
              {departmentsList.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            {/* Compliance Filter */}
            <select
              value={complianceFilter}
              onChange={(e) => setComplianceFilter(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All Rules Compliance</option>
              <option value="COMPLIANT">Compliant Only (2-Level)</option>
              <option value="CONFLICT">Conflicts / Errors Only</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>

            {(searchQuery || selectedDeptFilter !== 'ALL' || complianceFilter !== 'ALL' || statusFilter !== 'ALL') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDeptFilter('ALL');
                  setComplianceFilter('ALL');
                  setStatusFilter('ALL');
                }}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold px-2 py-1.5 transition"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Approval Mappings Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Employee Details</th>
                <th className="py-3.5 px-4">Department & Designation</th>
                <th className="py-3.5 px-4">
                  <div className="flex items-center space-x-1">
                    <span className="w-2 h-2 rounded-full bg-indigo-600 inline-block"></span>
                    <span>Level 1 Approver (RM)</span>
                  </div>
                </th>
                <th className="py-3.5 px-4">
                  <div className="flex items-center space-x-1">
                    <span className="w-2 h-2 rounded-full bg-purple-600 inline-block"></span>
                    <span>Level 2 Approver (HOD)</span>
                  </div>
                </th>
                <th className="py-3.5 px-4">Effective Validity</th>
                <th className="py-3.5 px-4">Two-Level Compliance</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMappings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Shield className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="text-sm font-semibold text-slate-600">No approval mappings found matching your criteria.</p>
                    <p className="text-xs text-slate-400 mt-1">Try resetting your search or add a new mapping.</p>
                  </td>
                </tr>
              ) : (
                filteredMappings.map((mapping) => {
                  const isInlineEditing = editingRowId === mapping.id;
                  const isCompliant = mapping.validation.isValid;

                  return (
                    <tr
                      key={mapping.id}
                      className={`transition ${
                        isInlineEditing
                          ? 'bg-indigo-50/40 ring-1 ring-indigo-400'
                          : isCompliant
                          ? 'hover:bg-slate-50/70'
                          : 'bg-red-50/30 hover:bg-red-50/60'
                      }`}
                    >
                      {/* Employee Details */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                          <span>{mapping.employeeName}</span>
                          {!isCompliant && (
                            <span title={mapping.validation.errors.join('\n')}>
                              <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono flex items-center space-x-2 mt-0.5">
                          <span className="bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded text-[10px] font-semibold">
                            {mapping.employeeCode}
                          </span>
                          <span>•</span>
                          <span>{mapping.location}</span>
                        </div>
                      </td>

                      {/* Department & Designation */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{mapping.department}</div>
                        <div className="text-[11px] text-slate-500">
                          {mapping.designation} <span className="text-slate-400 font-medium">({mapping.grade})</span>
                        </div>
                      </td>

                      {/* Level 1 Approver (RM) */}
                      <td className="py-3 px-4">
                        {isInlineEditing ? (
                          <div className="space-y-1.5 min-w-[180px]">
                            <select
                              value={inlineDraft.level1Approver || ''}
                              onChange={(e) => setInlineDraft({ ...inlineDraft, level1Approver: e.target.value })}
                              className="w-full bg-white border border-indigo-300 rounded-lg p-1.5 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500"
                            >
                              <option value="">-- Select L1 Approver --</option>
                              {ELIGIBLE_MANAGERS.map((mgr) => (
                                <option key={mgr.name} value={mgr.name}>
                                  {mgr.name} ({mgr.dept})
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              placeholder="Alternate L1 (Optional)"
                              value={inlineDraft.alternateLevel1 || ''}
                              onChange={(e) => setInlineDraft({ ...inlineDraft, alternateLevel1: e.target.value })}
                              className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-[11px] text-slate-700"
                            />
                          </div>
                        ) : (
                          <div>
                            <div className="font-semibold text-indigo-900 flex items-center space-x-1">
                              <span>{mapping.level1Approver}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {mapping.alternateLevel1 ? (
                                <span className="text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 font-medium">
                                  Alt: {mapping.alternateLevel1}
                                </span>
                              ) : (
                                <span className="text-slate-400">No alternate assigned</span>
                              )}
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Level 2 Approver (HOD) */}
                      <td className="py-3 px-4">
                        {isInlineEditing ? (
                          <div className="space-y-1.5 min-w-[180px]">
                            <select
                              value={inlineDraft.level2Approver || ''}
                              onChange={(e) => setInlineDraft({ ...inlineDraft, level2Approver: e.target.value })}
                              className="w-full bg-white border border-purple-300 rounded-lg p-1.5 text-xs text-slate-800 focus:ring-2 focus:ring-purple-500"
                            >
                              <option value="">-- Select L2 Approver --</option>
                              {ELIGIBLE_MANAGERS.map((mgr) => (
                                <option key={mgr.name} value={mgr.name}>
                                  {mgr.name} ({mgr.dept})
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              placeholder="Alternate L2 (Optional)"
                              value={inlineDraft.alternateLevel2 || ''}
                              onChange={(e) => setInlineDraft({ ...inlineDraft, alternateLevel2: e.target.value })}
                              className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-[11px] text-slate-700"
                            />
                          </div>
                        ) : (
                          <div>
                            <div className="font-semibold text-purple-900 flex items-center space-x-1">
                              <span>{mapping.level2Approver}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {mapping.alternateLevel2 ? (
                                <span className="text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-100 font-medium">
                                  Alt: {mapping.alternateLevel2}
                                </span>
                              ) : (
                                <span className="text-slate-400">No alternate assigned</span>
                              )}
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Effective Validity */}
                      <td className="py-3 px-4">
                        {isInlineEditing ? (
                          <div className="space-y-1 min-w-[130px]">
                            <input
                              type="date"
                              value={inlineDraft.effectiveFrom || ''}
                              onChange={(e) => setInlineDraft({ ...inlineDraft, effectiveFrom: e.target.value })}
                              className="w-full bg-white border border-slate-200 rounded-lg p-1 text-[11px]"
                            />
                            <input
                              type="date"
                              value={inlineDraft.effectiveTo || ''}
                              onChange={(e) => setInlineDraft({ ...inlineDraft, effectiveTo: e.target.value })}
                              placeholder="Effective To"
                              className="w-full bg-white border border-slate-200 rounded-lg p-1 text-[11px]"
                            />
                          </div>
                        ) : (
                          <div className="text-slate-700 font-mono text-[11px]">
                            <div>From: {mapping.effectiveFrom}</div>
                            <div className="text-slate-400 text-[10px]">
                              To: {mapping.effectiveTo ? mapping.effectiveTo : 'Ongoing'}
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Two-Level Compliance Badge */}
                      <td className="py-3 px-4">
                        {isCompliant ? (
                          <div className="inline-flex items-center space-x-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Valid 2-Level</span>
                          </div>
                        ) : (
                          <div
                            className="inline-flex items-center space-x-1 bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer"
                            title={mapping.validation.errors.join('\n')}
                          >
                            <AlertTriangle className="w-3 h-3 text-red-600" />
                            <span>Rule Conflict</span>
                          </div>
                        )}
                        {mapping.validation.warnings.length > 0 && (
                          <div
                            className="text-[10px] text-amber-600 font-semibold mt-0.5 truncate max-w-[120px]"
                            title={mapping.validation.warnings.join('\n')}
                          >
                            ⚠️ {mapping.validation.warnings[0]}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        {isInlineEditing ? (
                          <select
                            value={inlineDraft.status || 'ACTIVE'}
                            onChange={(e) => setInlineDraft({ ...inlineDraft, status: e.target.value as any })}
                            className="bg-white border border-slate-300 rounded-lg p-1 text-xs"
                          >
                            <option value="ACTIVE">ACTIVE</option>
                            <option value="INACTIVE">INACTIVE</option>
                          </select>
                        ) : (
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              mapping.status === 'ACTIVE'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {mapping.status}
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        {isInlineEditing ? (
                          <div className="flex items-center justify-end space-x-1.5">
                            <button
                              onClick={handleSaveInlineEdit}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white p-1.5 rounded-lg text-xs font-semibold flex items-center transition cursor-pointer shadow-xs"
                              title="Save Inline Changes"
                            >
                              <Check className="w-3.5 h-3.5 mr-1" /> Save
                            </button>
                            <button
                              onClick={handleCancelInlineEdit}
                              className="bg-slate-200 hover:bg-slate-300 text-slate-700 p-1.5 rounded-lg text-xs font-semibold flex items-center transition cursor-pointer"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => handleStartInlineEdit(mapping)}
                              className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg transition cursor-pointer"
                              title="Quick Inline Edit"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setSelectedMappingForView(mapping)}
                              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                              title="View Hierarchy Diagram & Details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                setHistoryEmployeeFilter(mapping.employeeCode);
                                setIsHistoryModalOpen(true);
                              }}
                              className="p-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg transition cursor-pointer"
                              title="View Revision History"
                            >
                              <History className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteMapping(mapping.id, mapping.employeeName)}
                              className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition cursor-pointer"
                              title="Remove Mapping"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info bar */}
        <div className="bg-slate-50 border-t border-slate-200 p-3.5 px-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center space-x-2">
            <Info className="w-3.5 h-3.5 text-indigo-600" />
            <span>
              Showing {filteredMappings.length} of {mappings.length} configured employee approval hierarchies.
            </span>
          </div>
          <div className="flex items-center space-x-4">
            <span className="flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Level 1: Reporting Manager (24h SLA)</span>
            </span>
            <span className="flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-purple-500"></span>
              <span>Level 2: Head of Department (48h SLA)</span>
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: VIEW VISUAL HIERARCHY DIAGRAM & RECORD DETAILS                  */}
      {/* ========================================================================= */}
      {selectedMappingForView && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Attendance Approval Hierarchy Diagram</h3>
                  <p className="text-xs text-slate-500">
                    Two-level sequential escalation workflow for regularization and outdoor duty
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedMappingForView(null)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 rounded-lg text-lg"
              >
                ×
              </button>
            </div>

            {/* Visual Flow Node Diagram */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                APPROVAL WORKFLOW PROGRESSION
              </span>

              {/* Node 1: Employee */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">REQUEST INITIATOR</span>
                  <div className="font-bold text-sm text-slate-900 mt-0.5">{selectedMappingForView.employeeName}</div>
                  <div className="text-[11px] text-slate-500">
                    {selectedMappingForView.employeeCode} • {selectedMappingForView.designation} ({selectedMappingForView.department})
                  </div>
                </div>
                <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2.5 py-1 rounded-full">
                  Punches / Regularization
                </span>
              </div>

              {/* Arrow */}
              <div className="flex justify-center -my-2 text-indigo-500">
                <ArrowRight className="w-4 h-4 rotate-90" />
              </div>

              {/* Node 2: Level 1 Approver */}
              <div className="bg-indigo-50/80 p-3.5 rounded-xl border border-indigo-200 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-indigo-700 uppercase">LEVEL 1 APPROVER (IMMEDIATE SUPERVISOR)</span>
                  <div className="font-bold text-sm text-indigo-950 mt-0.5">{selectedMappingForView.level1Approver}</div>
                  <div className="text-[11px] text-indigo-800">
                    Alternate Delegate: <strong>{selectedMappingForView.alternateLevel1 || 'None Configured'}</strong>
                  </div>
                </div>
                <div className="text-right">
                  <span className="bg-indigo-100 text-indigo-800 text-[10px] font-bold px-2 py-0.5 rounded-full block">
                    Tier 1 Action
                  </span>
                  <span className="text-[10px] text-indigo-600 mt-1 block">SLA: 24 Hours</span>
                </div>
              </div>

              {/* Arrow */}
              <div className="flex justify-center -my-2 text-purple-500">
                <ArrowRight className="w-4 h-4 rotate-90" />
              </div>

              {/* Node 3: Level 2 Approver */}
              <div className="bg-purple-50/80 p-3.5 rounded-xl border border-purple-200 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-purple-700 uppercase">LEVEL 2 APPROVER (HOD / HR ADMIN)</span>
                  <div className="font-bold text-sm text-purple-950 mt-0.5">{selectedMappingForView.level2Approver}</div>
                  <div className="text-[11px] text-purple-800">
                    Alternate Delegate: <strong>{selectedMappingForView.alternateLevel2 || 'None Configured'}</strong>
                  </div>
                </div>
                <div className="text-right">
                  <span className="bg-purple-100 text-purple-800 text-[10px] font-bold px-2 py-0.5 rounded-full block">
                    Final Sign-off
                  </span>
                  <span className="text-[10px] text-purple-600 mt-1 block">SLA: 48 Hours</span>
                </div>
              </div>

              {/* Arrow */}
              <div className="flex justify-center -my-2 text-emerald-500">
                <ArrowRight className="w-4 h-4 rotate-90" />
              </div>

              {/* Node 4: Payroll Integration */}
              <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <CheckCheck className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold text-emerald-900">Attendance Sync & Monthly LOP Finalization</span>
                </div>
                <span className="text-[10px] font-semibold text-emerald-700">Auto Payroll Release</span>
              </div>
            </div>

            {/* Validation Checklist in Modal */}
            {(() => {
              const validation = validateTwoLevelApproval(selectedMappingForView, mappings);
              return (
                <div
                  className={`p-3.5 rounded-xl border text-xs ${
                    validation.isValid ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  <div className="font-bold flex items-center space-x-1.5 mb-1">
                    {validation.isValid ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Two-Level Approval Rules: FULLY COMPLIANT</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4 text-red-600" />
                        <span>Two-Level Approval Rules: VIOLATIONS DETECTED</span>
                      </>
                    )}
                  </div>
                  {validation.isValid ? (
                    <p className="text-[11px] text-emerald-700">
                      Level 1 and Level 2 are distinct managers, anti-self-approval rule verified, and effective validity dates are active.
                    </p>
                  ) : (
                    <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-red-700 mt-1">
                      {validation.errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })()}

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const m = selectedMappingForView;
                  setSelectedMappingForView(null);
                  setSelectedMappingForEdit(m);
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
              >
                Edit Hierarchy
              </button>
              <button
                type="button"
                onClick={() => setSelectedMappingForView(null)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: FULL EDIT APPROVAL MAPPING FORM                                  */}
      {/* ========================================================================= */}
      {selectedMappingForEdit && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Edit Approval Hierarchy: {selectedMappingForEdit.employeeName}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  {selectedMappingForEdit.employeeCode} • {selectedMappingForEdit.department}
                </p>
              </div>
              <button
                onClick={() => setSelectedMappingForEdit(null)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 rounded-lg text-lg"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveEditModal} className="space-y-4 text-xs">
              {/* Level 1 Approver & Alternate */}
              <div className="p-3.5 bg-indigo-50/60 rounded-xl border border-indigo-100 space-y-3">
                <span className="text-[11px] font-bold text-indigo-900 uppercase flex items-center">
                  <span className="w-2 h-2 rounded-full bg-indigo-600 mr-1.5"></span>
                  Level 1 Approver (Reporting Manager)
                </span>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Primary Approver (Mandatory)</label>
                  <select
                    required
                    value={selectedMappingForEdit.level1Approver}
                    onChange={(e) =>
                      setSelectedMappingForEdit({ ...selectedMappingForEdit, level1Approver: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">-- Choose Level 1 Manager --</option>
                    {ELIGIBLE_MANAGERS.map((mgr) => (
                      <option key={mgr.name} value={mgr.name}>
                        {mgr.name} — {mgr.designation} ({mgr.dept})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Alternate Level 1 Delegate (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Alternate Manager Name"
                    value={selectedMappingForEdit.alternateLevel1 || ''}
                    onChange={(e) =>
                      setSelectedMappingForEdit({ ...selectedMappingForEdit, alternateLevel1: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                  />
                </div>
              </div>

              {/* Level 2 Approver & Alternate */}
              <div className="p-3.5 bg-purple-50/60 rounded-xl border border-purple-100 space-y-3">
                <span className="text-[11px] font-bold text-purple-900 uppercase flex items-center">
                  <span className="w-2 h-2 rounded-full bg-purple-600 mr-1.5"></span>
                  Level 2 Approver (Department Head / HR)
                </span>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Primary Reviewer (Mandatory)</label>
                  <select
                    required
                    value={selectedMappingForEdit.level2Approver}
                    onChange={(e) =>
                      setSelectedMappingForEdit({ ...selectedMappingForEdit, level2Approver: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">-- Choose Level 2 Manager --</option>
                    {ELIGIBLE_MANAGERS.map((mgr) => (
                      <option key={mgr.name} value={mgr.name}>
                        {mgr.name} — {mgr.designation} ({mgr.dept})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Alternate Level 2 Delegate (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Alternate HOD / Director Name"
                    value={selectedMappingForEdit.alternateLevel2 || ''}
                    onChange={(e) =>
                      setSelectedMappingForEdit({ ...selectedMappingForEdit, alternateLevel2: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                  />
                </div>
              </div>

              {/* Dates & Status */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Effective From *</label>
                  <input
                    type="date"
                    required
                    value={selectedMappingForEdit.effectiveFrom}
                    onChange={(e) =>
                      setSelectedMappingForEdit({ ...selectedMappingForEdit, effectiveFrom: e.target.value })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Effective To</label>
                  <input
                    type="date"
                    value={selectedMappingForEdit.effectiveTo || ''}
                    onChange={(e) =>
                      setSelectedMappingForEdit({ ...selectedMappingForEdit, effectiveTo: e.target.value })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Status</label>
                  <select
                    value={selectedMappingForEdit.status}
                    onChange={(e) =>
                      setSelectedMappingForEdit({ ...selectedMappingForEdit, status: e.target.value as any })
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              {/* Live Rule Verification Warning */}
              {(() => {
                const liveCheck = validateTwoLevelApproval(selectedMappingForEdit, mappings);
                if (!liveCheck.isValid) {
                  return (
                    <div className="bg-red-50 border border-red-200 text-red-800 p-3 rounded-xl space-y-1">
                      <div className="font-bold flex items-center space-x-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                        <span>Validation Constraint Warning:</span>
                      </div>
                      <ul className="list-disc pl-5 text-[11px] space-y-0.5">
                        {liveCheck.errors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  );
                }
                return null;
              })()}

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedMappingForEdit(null)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2 rounded-xl text-xs transition cursor-pointer shadow-xs"
                >
                  Save & Enforce Rules
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: ADD NEW SINGLE EMPLOYEE APPROVAL MAPPING                         */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Plus className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Add Employee Approval Mapping</h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 rounded-lg text-lg"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveNewMapping} className="space-y-4 text-xs">
              {/* Employee ID & Name */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Employee ID *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. EMP1020"
                    value={newMappingDraft.employeeCode || ''}
                    onChange={(e) => setNewMappingDraft({ ...newMappingDraft, employeeCode: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Employee Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Gupta"
                    value={newMappingDraft.employeeName || ''}
                    onChange={(e) => setNewMappingDraft({ ...newMappingDraft, employeeName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>

              {/* Department & Designation */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Department</label>
                  <input
                    type="text"
                    placeholder="e.g. Engineering"
                    value={newMappingDraft.department || ''}
                    onChange={(e) => setNewMappingDraft({ ...newMappingDraft, department: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Designation & Grade</label>
                  <input
                    type="text"
                    placeholder="e.g. Backend Developer (E2)"
                    value={newMappingDraft.designation || ''}
                    onChange={(e) => setNewMappingDraft({ ...newMappingDraft, designation: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>

              {/* Level 1 Approver */}
              <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-100 space-y-2">
                <label className="block text-indigo-900 font-bold">Level 1 Approver (Reporting Manager) *</label>
                <select
                  required
                  value={newMappingDraft.level1Approver || ''}
                  onChange={(e) => setNewMappingDraft({ ...newMappingDraft, level1Approver: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2"
                >
                  <option value="">-- Choose L1 Manager --</option>
                  {ELIGIBLE_MANAGERS.map((mgr) => (
                    <option key={mgr.name} value={mgr.name}>
                      {mgr.name} ({mgr.dept})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Alternate L1 Delegate Name (Optional)"
                  value={newMappingDraft.alternateLevel1 || ''}
                  onChange={(e) => setNewMappingDraft({ ...newMappingDraft, alternateLevel1: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-[11px]"
                />
              </div>

              {/* Level 2 Approver */}
              <div className="p-3 bg-purple-50/70 rounded-xl border border-purple-100 space-y-2">
                <label className="block text-purple-900 font-bold">Level 2 Approver (Department Head / HR) *</label>
                <select
                  required
                  value={newMappingDraft.level2Approver || ''}
                  onChange={(e) => setNewMappingDraft({ ...newMappingDraft, level2Approver: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2"
                >
                  <option value="">-- Choose L2 Manager --</option>
                  {ELIGIBLE_MANAGERS.map((mgr) => (
                    <option key={mgr.name} value={mgr.name}>
                      {mgr.name} ({mgr.dept})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Alternate L2 Delegate Name (Optional)"
                  value={newMappingDraft.alternateLevel2 || ''}
                  onChange={(e) => setNewMappingDraft({ ...newMappingDraft, alternateLevel2: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-[11px]"
                />
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Effective From Date *</label>
                  <input
                    type="date"
                    required
                    value={newMappingDraft.effectiveFrom || ''}
                    onChange={(e) => setNewMappingDraft({ ...newMappingDraft, effectiveFrom: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Effective To Date</label>
                  <input
                    type="date"
                    value={newMappingDraft.effectiveTo || ''}
                    onChange={(e) => setNewMappingDraft({ ...newMappingDraft, effectiveTo: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>

              {/* Validation Warning */}
              {(() => {
                const liveCheck = validateTwoLevelApproval(newMappingDraft, mappings);
                if (!liveCheck.isValid) {
                  return (
                    <div className="bg-red-50 border border-red-200 text-red-800 p-2.5 rounded-xl space-y-1">
                      <span className="font-bold block">Validation Constraint:</span>
                      <ul className="list-disc pl-5 text-[11px]">
                        {liveCheck.errors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  );
                }
                return null;
              })()}

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2 rounded-xl text-xs transition cursor-pointer shadow-xs"
                >
                  Create Mapping
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: BULK EXCEL UPLOAD PREVIEW & VALIDATION DASHBOARD                 */}
      {/* ========================================================================= */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 space-y-5 shadow-2xl border border-slate-100 max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
                  <span>Bulk Upload Validation Preview: {uploadFileName}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review row validation status before updating employee approval hierarchies.
                </p>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 rounded-lg text-lg"
              >
                ×
              </button>
            </div>

            {/* Upload KPI Stats Bar */}
            {(() => {
              const totalParsed = uploadParsedRows.length;
              const validCount = uploadParsedRows.filter((r) => r.validation.isValid).length;
              const errorCount = uploadParsedRows.filter((r) => !r.validation.isValid).length;

              return (
                <div className="grid grid-cols-3 gap-3 shrink-0">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[11px] text-slate-500 font-semibold block">TOTAL ROWS IN FILE</span>
                    <span className="text-lg font-black text-slate-800">{totalParsed} Records</span>
                  </div>
                  <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                    <span className="text-[11px] text-emerald-700 font-semibold block">VALID & READY</span>
                    <span className="text-lg font-black text-emerald-700">{validCount} Compliant</span>
                  </div>
                  <div
                    className={`p-3 rounded-xl border ${
                      errorCount > 0 ? 'bg-red-50 border-red-200 text-red-700' : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    <span className="text-[11px] font-semibold block">ERRORS DETECTED</span>
                    <span className={`text-lg font-black ${errorCount > 0 ? 'text-red-700' : 'text-slate-700'}`}>
                      {errorCount} Rows Failed
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Filter Tabs for Uploaded Rows */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-2 shrink-0">
              <div className="flex space-x-2">
                {[
                  { id: 'ALL', label: `All Rows (${uploadParsedRows.length})` },
                  {
                    id: 'VALID',
                    label: `Valid Only (${uploadParsedRows.filter((r) => r.validation.isValid).length})`,
                  },
                  {
                    id: 'ERRORS',
                    label: `Errors Only (${uploadParsedRows.filter((r) => !r.validation.isValid).length})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setUploadFilterTab(tab.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      uploadFilterTab === tab.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {uploadParsedRows.some((r) => !r.validation.isValid) && (
                <button
                  type="button"
                  onClick={handleDownloadUploadErrors}
                  className="text-xs text-red-600 hover:text-red-800 font-bold flex items-center space-x-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 mr-1" />
                  <span>Download Error Report (.xlsx)</span>
                </button>
              )}
            </div>

            {/* Table of Uploaded Records */}
            <div className="overflow-y-auto flex-1 border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-100 sticky top-0 text-slate-600 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-2.5">Row #</th>
                    <th className="p-2.5">Employee</th>
                    <th className="p-2.5">Level 1 (RM)</th>
                    <th className="p-2.5">Level 2 (HOD)</th>
                    <th className="p-2.5">Effective</th>
                    <th className="p-2.5">Validation Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {uploadParsedRows
                    .filter((r) => {
                      if (uploadFilterTab === 'VALID') return r.validation.isValid;
                      if (uploadFilterTab === 'ERRORS') return !r.validation.isValid;
                      return true;
                    })
                    .map((item) => (
                      <tr
                        key={item.rowNumber}
                        className={item.validation.isValid ? 'hover:bg-slate-50' : 'bg-red-50/50 hover:bg-red-50'}
                      >
                        <td className="p-2.5 font-mono text-slate-500">{item.rowNumber}</td>
                        <td className="p-2.5">
                          <strong className="text-slate-900">{item.rawRecord.employeeName || 'Missing Name'}</strong>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {item.rawRecord.employeeCode || 'No Code'} • {item.rawRecord.department}
                          </div>
                        </td>
                        <td className="p-2.5">
                          <span className="font-semibold text-indigo-900">
                            {item.rawRecord.level1Approver || '<Empty>'}
                          </span>
                          {item.rawRecord.alternateLevel1 && (
                            <div className="text-[10px] text-slate-500">Alt: {item.rawRecord.alternateLevel1}</div>
                          )}
                        </td>
                        <td className="p-2.5">
                          <span className="font-semibold text-purple-900">
                            {item.rawRecord.level2Approver || '<Empty>'}
                          </span>
                          {item.rawRecord.alternateLevel2 && (
                            <div className="text-[10px] text-slate-500">Alt: {item.rawRecord.alternateLevel2}</div>
                          )}
                        </td>
                        <td className="p-2.5 text-slate-600 font-mono text-[10px]">
                          {item.rawRecord.effectiveFrom || '-'}
                        </td>
                        <td className="p-2.5">
                          {item.validation.isValid ? (
                            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center w-fit space-x-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Passes Validation</span>
                            </span>
                          ) : (
                            <div className="space-y-0.5 text-red-700">
                              <span className="bg-red-100 text-red-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center w-fit space-x-1 mb-1">
                                <AlertTriangle className="w-3 h-3 text-red-600" />
                                <span>Failed Validation</span>
                              </span>
                              <div className="text-[10px] leading-tight font-medium">
                                {item.validation.errors.join(', ')}
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 shrink-0">
              <span className="text-xs text-slate-500">
                Invalid records will be skipped during save unless corrected.
              </span>
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
                >
                  Cancel / Re-upload
                </button>
                <button
                  type="button"
                  onClick={() => handleCommitUpload(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2 rounded-xl text-xs transition cursor-pointer shadow-xs flex items-center space-x-1"
                >
                  <CheckCheck className="w-3.5 h-3.5 mr-1" />
                  <span>Commit Valid Records Only ({uploadParsedRows.filter((r) => r.validation.isValid).length})</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: REVISION AUDIT TRAIL & LOGS HISTORY                              */}
      {/* ========================================================================= */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 space-y-4 shadow-2xl border border-slate-100 max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center space-x-2">
                <History className="w-5 h-5 text-purple-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Approval Mapping Revision History & Audit Trail
                  </h3>
                  <p className="text-xs text-slate-500">
                    Complete immutable log of all hierarchy changes, effective dates, and change sources
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 rounded-lg text-lg"
              >
                ×
              </button>
            </div>

            {/* Filter by employee if active */}
            {historyEmployeeFilter && (
              <div className="bg-purple-50 border border-purple-200 text-purple-900 px-3.5 py-2 rounded-xl text-xs flex items-center justify-between shrink-0">
                <span>
                  Filtering history for Employee: <strong>{historyEmployeeFilter}</strong>
                </span>
                <button
                  onClick={() => setHistoryEmployeeFilter(null)}
                  className="text-purple-700 hover:text-purple-950 font-bold underline"
                >
                  Show All Employees
                </button>
              </div>
            )}

            {/* Audit Logs Table */}
            <div className="overflow-y-auto flex-1 border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-100 sticky top-0 text-slate-600 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-3">Timestamp & User</th>
                    <th className="p-3">Employee</th>
                    <th className="p-3">Level 1 Approver Change</th>
                    <th className="p-3">Level 2 Approver Change</th>
                    <th className="p-3">Reason & Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs
                    .filter((log) => !historyEmployeeFilter || log.employeeCode === historyEmployeeFilter)
                    .map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50 transition">
                        <td className="p-3 text-slate-500">
                          <div className="font-semibold text-slate-800">{log.changeDate}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{log.changedBy}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{log.employeeName}</div>
                          <div className="text-[10px] text-slate-500 font-mono">{log.employeeCode}</div>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center space-x-1.5 text-[11px]">
                            <span className="line-through text-slate-400">{log.previousLevel1}</span>
                            <ArrowRight className="w-3 h-3 text-indigo-500 shrink-0" />
                            <span className="font-bold text-indigo-700">{log.newLevel1}</span>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center space-x-1.5 text-[11px]">
                            <span className="line-through text-slate-400">{log.previousLevel2}</span>
                            <ArrowRight className="w-3 h-3 text-purple-500 shrink-0" />
                            <span className="font-bold text-purple-700">{log.newLevel2}</span>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="text-slate-800 font-medium">{log.reason}</div>
                          <div className="mt-0.5">
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${
                                log.source === 'BULK_UPLOAD'
                                  ? 'bg-purple-100 text-purple-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {log.source}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 shrink-0">
              <button
                type="button"
                onClick={() => setIsHistoryModalOpen(false)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
              >
                Close Audit Log
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: DEPARTMENT-BASED BULK ASSIGNMENT                                 */}
      {/* ========================================================================= */}
      {isDeptAssignModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Department-Based Attendance Approval Assignment
                  </h3>
                  <p className="text-xs text-slate-500">
                    Assign a Department Head (L2) and Manager (L1) to all employees in a specific department simultaneously.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsDeptAssignModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 rounded-lg text-lg"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveDeptAssignment} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Department *</label>
                <select
                  value={deptAssignDraft.department}
                  onChange={(e) => setDeptAssignDraft({ ...deptAssignDraft, department: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-indigo-500"
                >
                  {departmentsList.map((dept) => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  This will update the approval hierarchy for all active employees belonging to the selected department.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Level 1 Approver (Reporting Manager) *</label>
                <select
                  value={deptAssignDraft.level1Approver}
                  onChange={(e) => setDeptAssignDraft({ ...deptAssignDraft, level1Approver: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select Level 1 Manager...</option>
                  {ELIGIBLE_MANAGERS.map((mgr) => (
                    <option key={mgr.code} value={mgr.name}>
                      {mgr.name} ({mgr.designation} - {mgr.dept})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Level 2 Approver (Department Head / HOD) *</label>
                <select
                  value={deptAssignDraft.level2Approver}
                  onChange={(e) => setDeptAssignDraft({ ...deptAssignDraft, level2Approver: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select Level 2 Head / HOD...</option>
                  {ELIGIBLE_MANAGERS.map((mgr) => (
                    <option key={mgr.code} value={mgr.name}>
                      {mgr.name} ({mgr.designation} - {mgr.dept})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Alternate Level 1 (Optional)</label>
                  <select
                    value={deptAssignDraft.alternateLevel1 || ''}
                    onChange={(e) => setDeptAssignDraft({ ...deptAssignDraft, alternateLevel1: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">None / Alternate Manager...</option>
                    {ELIGIBLE_MANAGERS.map((mgr) => (
                      <option key={mgr.code} value={mgr.name}>{mgr.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Alternate Level 2 (Optional)</label>
                  <select
                    value={deptAssignDraft.alternateLevel2 || ''}
                    onChange={(e) => setDeptAssignDraft({ ...deptAssignDraft, alternateLevel2: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">None / Alternate HOD...</option>
                    {ELIGIBLE_MANAGERS.map((mgr) => (
                      <option key={mgr.code} value={mgr.name}>{mgr.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Effective From Date *</label>
                <input
                  type="date"
                  value={deptAssignDraft.effectiveFrom || '2026-04-01'}
                  onChange={(e) => setDeptAssignDraft({ ...deptAssignDraft, effectiveFrom: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-amber-900 text-[11px] leading-relaxed">
                <strong>Note:</strong> This action will update attendance approval reporting lines for all employees currently assigned to <strong>{deptAssignDraft.department}</strong>. Employees cannot be assigned as their own approver.
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsDeptAssignModalOpen(false)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold px-4 py-2 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2 rounded-xl transition cursor-pointer shadow-xs flex items-center space-x-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Apply to Department</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceApprovalMappingView;
