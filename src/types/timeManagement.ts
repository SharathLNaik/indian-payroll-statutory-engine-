export type PunchType =
  | 'FIRST_IN'
  | 'LUNCH_OUT'
  | 'LUNCH_IN'
  | 'TEA_OUT'
  | 'TEA_IN'
  | 'OUTSIDE_OUT'
  | 'OUTSIDE_IN'
  | 'FINAL_OUT';

export type PunchSource = 'BIOMETRIC_DEVICE' | 'MOBILE_APP' | 'WEB_PORTAL' | 'HR_OVERRIDE';

export interface PunchItem {
  id: string;
  timestamp: string; // ISO string or "HH:MM:SS"
  time: string; // "09:00 AM"
  punchType: PunchType;
  source: PunchSource;
  location?: string;
  isCorrected?: boolean;
  correctionHistory?: string;
}

export type AttendanceStatus =
  | 'PRESENT'
  | 'INCOMPLETE_PUNCH'
  | 'PENDING_REGULARIZATION'
  | 'ON_LEAVE'
  | 'WEEK_OFF'
  | 'ABSENT';

export interface DailyAttendanceRecord {
  id: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  designation: string;
  reportingManager: string;
  attendanceDate: string; // YYYY-MM-DD
  status: AttendanceStatus;
  firstIn?: string;
  finalOut?: string;
  lunchOut?: string;
  lunchIn?: string;
  teaOut?: string;
  teaIn?: string;
  outsideOut?: string;
  outsideIn?: string;
  totalOfficePresenceMinutes: number;
  lunchDurationMinutes: number;
  teaDurationMinutes: number;
  personalExitDurationMinutes: number;
  creditedOutdoorDutyMinutes: number;
  netProductiveMinutes: number;
  requiredProductiveMinutes: number; // default 480 mins (8 hours)
  shortfallMinutes: number;
  overtimeMinutes: number;
  punches: PunchItem[];
  nextValidPunch: PunchType | 'COMPLETED';
}

export interface BreakConfig {
  lunchAllowedMinutes: number;
  lunchPaid: boolean;
  teaAllowedMinutes: number;
  teaPaid: boolean;
  maxTeaBreaks: number;
  graceMinutes: number;
}

export interface TemporaryExitRequest {
  id: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  date: string;
  outTime: string;
  inTime?: string;
  reason: string;
  destination: string;
  expectedReturnTime: string;
  actualDurationMinutes?: number;
  exitType: 'PERSONAL' | 'OFFICIAL';
  status: 'OUT_NOW' | 'RETURNED' | 'OVERDUE';
  managerRemarks?: string;
}

export interface OutdoorDutyRequest {
  id: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  dutyDate: string;
  plannedStartTime: string;
  plannedEndTime: string;
  destination: string;
  purpose: string;
  clientVendorDetails?: string;
  reportingManager: string;
  submissionTimestamp: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'URGENT_REVIEW';
  managerRemarks?: string;
  actualOutTime?: string;
  actualInTime?: string;
  actualDurationMinutes?: number;
  creditedMinutes: number;
}

export type RegularizationType =
  | 'MISSED_FIRST_IN'
  | 'MISSED_FINAL_OUT'
  | 'MISSED_LUNCH'
  | 'MISSED_TEA'
  | 'INCORRECT_TIMESTAMP'
  | 'MISSED_OUTSIDE_OFFICE'
  | 'OUTDOOR_DUTY_CORRECTION'
  | 'OTHER_EXCEPTION';

export interface RegularizationRequest {
  id: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  attendanceDate: string;
  regularizationType: RegularizationType;
  originalPunchDetails: string;
  requestedCorrection: string;
  reason: string;
  attachmentName?: string;
  submissionDate: string;
  status: 'PENDING_MANAGER' | 'PENDING_HR' | 'APPROVED' | 'REJECTED' | 'RETURNED';
  approverName?: string;
  approvalTimestamp?: string;
  managerRemarks?: string;
}

export interface TimeManagementConfig {
  defaultRequiredMinutes: number; // 480 (8 hrs)
  breakConfig: BreakConfig;
  overnightShiftAllowed: boolean;
  autoDeductBreak: boolean;
}

export interface ApprovalMappingRecord {
  id: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  designation: string;
  grade: string;
  location: string;
  employeeCategory: string; // e.g. 'Permanent', 'Contract'
  level1Approver: string; // Reporting Manager
  level2Approver: string; // Department Head / Authorized Approver
  alternateLevel1?: string;
  alternateLevel2?: string;
  effectiveFrom: string; // YYYY-MM-DD
  effectiveTo?: string; // YYYY-MM-DD
  status: 'ACTIVE' | 'INACTIVE';
  lastUpdatedBy: string;
  lastUpdatedDate: string;
}

export interface ApprovalMappingAuditLog {
  id: string;
  employeeCode: string;
  employeeName: string;
  previousLevel1: string;
  newLevel1: string;
  previousLevel2: string;
  newLevel2: string;
  effectiveFrom: string;
  reason: string;
  changedBy: string;
  changeDate: string;
  source: 'MANUAL_EDIT' | 'BULK_UPLOAD';
  status: 'ACTIVE' | 'PENDING_HR_APPROVAL';
}
