import { LeaveApplication } from '../types/auth';

export interface EmployeeLeaveBalances {
  annual: number;
  sick: number;
  casual: number;
  other: number;
}

const STORAGE_KEY_APPLICATIONS = 'payroll_leave_applications_v2';
const STORAGE_KEY_BALANCES = 'payroll_leave_balances_v2';
export const LEAVE_UPDATE_EVENT = 'payroll:leaves-updated';

// Default initial applications seed data
const DEFAULT_APPLICATIONS: LeaveApplication[] = [
  {
    id: 'LV-2026-101',
    appliedDate: '2026-10-14',
    employeeCode: 'EMP1001',
    employeeName: 'Aarav Sharma',
    department: 'Core Engineering',
    leaveType: 'Casual Leave',
    fromDate: '2026-10-16',
    toDate: '2026-10-17',
    days: 2,
    reason: 'Family wedding ceremony in hometown',
    status: 'PENDING',
  },
  {
    id: 'LV-2026-102',
    appliedDate: '2026-10-13',
    employeeCode: 'EMP1002',
    employeeName: 'Priya Patel',
    department: 'Product Management',
    leaveType: 'Annual Leave',
    fromDate: '2026-10-21',
    toDate: '2026-10-23',
    days: 3,
    reason: 'Annual family festival travel',
    status: 'PENDING',
  },
  {
    id: 'LV-2026-089',
    appliedDate: '2026-09-12',
    employeeCode: 'EMP1001',
    employeeName: 'Aarav Sharma',
    department: 'Core Engineering',
    leaveType: 'Casual Leave',
    fromDate: '2026-09-18',
    toDate: '2026-09-18',
    days: 1,
    reason: 'Personal urgent banking work',
    status: 'APPROVED',
    hrRemarks: 'Approved by HR Operations. Balance debited.',
    reviewedBy: 'Sunita Rao (HR Director)',
    reviewedAt: '2026-09-13T10:30:00.000Z',
  },
  {
    id: 'LV-2026-042',
    appliedDate: '2026-08-04',
    employeeCode: 'EMP1001',
    employeeName: 'Aarav Sharma',
    department: 'Core Engineering',
    leaveType: 'Sick Leave',
    fromDate: '2026-08-05',
    toDate: '2026-08-06',
    days: 2,
    reason: 'Viral fever rest advised by medical doctor',
    status: 'APPROVED',
    hrRemarks: 'Medical certificate verified. Approved.',
    reviewedBy: 'Sunita Rao (HR Director)',
    reviewedAt: '2026-08-04T16:15:00.000Z',
  },
  {
    id: 'LV-2026-077',
    appliedDate: '2026-09-02',
    employeeCode: 'EMP1003',
    employeeName: 'Rohan Verma',
    department: 'QA & Compliance',
    leaveType: 'Compensatory Off',
    fromDate: '2026-09-05',
    toDate: '2026-09-05',
    days: 1,
    reason: 'Comp-off for server maintenance Saturday',
    status: 'APPROVED',
    hrRemarks: 'Verified against punch roster logs.',
    reviewedBy: 'Sunita Rao (HR Director)',
    reviewedAt: '2026-09-03T11:00:00.000Z',
  },
];

// Default balances seed
const DEFAULT_BALANCES: Record<string, EmployeeLeaveBalances> = {
  EMP1001: {
    annual: 14,
    sick: 7,
    casual: 5,
    other: 3,
  },
  EMP1002: {
    annual: 12,
    sick: 8,
    casual: 6,
    other: 4,
  },
  EMP1003: {
    annual: 15,
    sick: 6,
    casual: 4,
    other: 2,
  },
};

/**
 * Calculate business/calendar leave days between two dates inclusive
 */
export function calculateLeaveDays(fromDate: string, toDate: string): number {
  if (!fromDate) return 1;
  if (!toDate) return 1;
  const start = new Date(fromDate);
  const end = new Date(toDate);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 1;
  if (end < start) return 1;
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, diffDays);
}

/**
 * Retrieve all leave applications from storage
 */
export function getLeaveApplications(): LeaveApplication[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_APPLICATIONS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to parse leave applications:', err);
  }
  // Initialize default
  try {
    localStorage.setItem(STORAGE_KEY_APPLICATIONS, JSON.stringify(DEFAULT_APPLICATIONS));
  } catch {}
  return [...DEFAULT_APPLICATIONS];
}

/**
 * Save applications list to storage and notify listeners
 */
export function saveLeaveApplications(apps: LeaveApplication[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_APPLICATIONS, JSON.stringify(apps));
    notifyLeaveChange();
  } catch (err) {
    console.error('Failed to save leave applications:', err);
  }
}

/**
 * Retrieve leave balances for a specific employee code
 */
export function getEmployeeLeaveBalances(employeeCode = 'EMP1001'): EmployeeLeaveBalances {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BALANCES);
    if (raw) {
      const parsed: Record<string, EmployeeLeaveBalances> = JSON.parse(raw);
      if (parsed && parsed[employeeCode]) {
        return parsed[employeeCode];
      }
    }
  } catch (err) {
    console.error('Failed to parse leave balances:', err);
  }

  // Fallback to default seed or generic
  const defaultVal = DEFAULT_BALANCES[employeeCode] || {
    annual: 15,
    sick: 10,
    casual: 6,
    other: 3,
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY_BALANCES);
    const existing = raw ? JSON.parse(raw) : { ...DEFAULT_BALANCES };
    existing[employeeCode] = defaultVal;
    localStorage.setItem(STORAGE_KEY_BALANCES, JSON.stringify(existing));
  } catch {}

  return defaultVal;
}

/**
 * Save leave balances for an employee
 */
export function saveEmployeeLeaveBalances(
  employeeCode: string,
  balances: EmployeeLeaveBalances
): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BALANCES);
    const existing: Record<string, EmployeeLeaveBalances> = raw
      ? JSON.parse(raw)
      : { ...DEFAULT_BALANCES };
    existing[employeeCode] = balances;
    localStorage.setItem(STORAGE_KEY_BALANCES, JSON.stringify(existing));
    notifyLeaveChange();
  } catch (err) {
    console.error('Failed to save leave balances:', err);
  }
}

/**
 * Map leave type string to balance category key
 */
export function mapLeaveTypeToBalanceKey(
  leaveType: LeaveApplication['leaveType']
): keyof EmployeeLeaveBalances {
  switch (leaveType) {
    case 'Annual Leave':
      return 'annual';
    case 'Sick Leave':
      return 'sick';
    case 'Casual Leave':
      return 'casual';
    case 'Maternity / Paternity':
    case 'Compensatory Off':
    default:
      return 'other';
  }
}

/**
 * Employee submits a new leave application
 */
export function applyForLeave(params: {
  employeeCode: string;
  employeeName: string;
  department?: string;
  leaveType: LeaveApplication['leaveType'];
  fromDate: string;
  toDate: string;
  reason: string;
}): LeaveApplication {
  const days = calculateLeaveDays(params.fromDate, params.toDate);
  const now = new Date();
  const newApp: LeaveApplication = {
    id: `LV-${now.getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    appliedDate: now.toISOString().split('T')[0],
    employeeCode: params.employeeCode,
    employeeName: params.employeeName,
    department: params.department || 'Operations',
    leaveType: params.leaveType,
    fromDate: params.fromDate,
    toDate: params.toDate,
    days,
    reason: params.reason || 'Personal work',
    status: 'PENDING',
  };

  const existingApps = getLeaveApplications();
  const updatedApps = [newApp, ...existingApps];
  saveLeaveApplications(updatedApps);

  return newApp;
}

/**
 * HR / Manager Approves a Leave Application:
 * Automatically deducts the requested days from the employee's specific leave balance!
 */
export function approveLeave(
  applicationId: string,
  hrRemarks = 'Approved by HR Operations',
  reviewerName = 'Sunita Rao (HR Director)'
): {
  success: boolean;
  application?: LeaveApplication;
  updatedBalances?: EmployeeLeaveBalances;
  message: string;
} {
  const apps = getLeaveApplications();
  const index = apps.findIndex((a) => a.id === applicationId);

  if (index === -1) {
    return { success: false, message: 'Leave application not found.' };
  }

  const app = apps[index];
  if (app.status === 'APPROVED') {
    return { success: false, message: 'This leave application is already approved.' };
  }

  const empCode = app.employeeCode || 'EMP1001';
  const balanceKey = mapLeaveTypeToBalanceKey(app.leaveType);
  const currentBalances = getEmployeeLeaveBalances(empCode);

  // Automatically deduct leave days from available quota
  const daysToDeduct = app.days || 1;
  const currentQuota = currentBalances[balanceKey] || 0;
  const updatedQuota = Math.max(0, currentQuota - daysToDeduct);

  const updatedBalances: EmployeeLeaveBalances = {
    ...currentBalances,
    [balanceKey]: updatedQuota,
  };

  // Save new balances
  saveEmployeeLeaveBalances(empCode, updatedBalances);

  // Update application status
  const updatedApp: LeaveApplication = {
    ...app,
    status: 'APPROVED',
    hrRemarks,
    reviewedBy: reviewerName,
    reviewedAt: new Date().toISOString(),
  };

  apps[index] = updatedApp;
  saveLeaveApplications(apps);

  return {
    success: true,
    application: updatedApp,
    updatedBalances,
    message: `Leave approved successfully! ${daysToDeduct} ${app.leaveType} days automatically deducted for ${app.employeeName || empCode}. New balance: ${updatedQuota} days.`,
  };
}

/**
 * HR / Manager Rejects a Leave Application:
 * Does NOT deduct leave days (or restores if previously approved)
 */
export function rejectLeave(
  applicationId: string,
  hrRemarks = 'Operational workload requires attendance during requested period',
  reviewerName = 'Sunita Rao (HR Director)'
): {
  success: boolean;
  application?: LeaveApplication;
  updatedBalances?: EmployeeLeaveBalances;
  message: string;
} {
  const apps = getLeaveApplications();
  const index = apps.findIndex((a) => a.id === applicationId);

  if (index === -1) {
    return { success: false, message: 'Leave application not found.' };
  }

  const app = apps[index];
  const empCode = app.employeeCode || 'EMP1001';
  const balanceKey = mapLeaveTypeToBalanceKey(app.leaveType);
  let updatedBalances: EmployeeLeaveBalances | undefined;

  // If it was previously approved and is now being rejected, restore the deducted days!
  if (app.status === 'APPROVED') {
    const currentBalances = getEmployeeLeaveBalances(empCode);
    const restoredQuota = currentBalances[balanceKey] + (app.days || 1);
    updatedBalances = {
      ...currentBalances,
      [balanceKey]: restoredQuota,
    };
    saveEmployeeLeaveBalances(empCode, updatedBalances);
  }

  const updatedApp: LeaveApplication = {
    ...app,
    status: 'REJECTED',
    hrRemarks,
    reviewedBy: reviewerName,
    reviewedAt: new Date().toISOString(),
  };

  apps[index] = updatedApp;
  saveLeaveApplications(apps);

  return {
    success: true,
    application: updatedApp,
    updatedBalances,
    message: `Leave request for ${app.employeeName || empCode} marked as REJECTED. Available leave balances preserved.`,
  };
}

/**
 * Employee cancels / withdraws their own pending leave application
 */
export function cancelLeaveApplication(applicationId: string): {
  success: boolean;
  message: string;
} {
  const apps = getLeaveApplications();
  const index = apps.findIndex((a) => a.id === applicationId);

  if (index === -1) {
    return { success: false, message: 'Leave application not found.' };
  }

  const app = apps[index];
  if (app.status !== 'PENDING') {
    return {
      success: false,
      message: `Only pending leave applications can be withdrawn. This request is already ${app.status.toLowerCase()}.`,
    };
  }

  const updatedApps = apps.filter((a) => a.id !== applicationId);
  saveLeaveApplications(updatedApps);

  return {
    success: true,
    message: 'Leave application withdrawn successfully.',
  };
}

/**
 * Helper to dispatch window event for real-time reactive sync across components
 */
function notifyLeaveChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LEAVE_UPDATE_EVENT));
  }
}

/**
 * React hook helper or component subscription listener
 */
export function subscribeToLeaveUpdates(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener(LEAVE_UPDATE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(LEAVE_UPDATE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
