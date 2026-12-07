export type RosterType = 'FRONT_END' | 'BACK_END';

export interface RosterConfig {
  // Front-End parameters
  frontEndShiftStart: string; // "09:30"
  frontEndShiftEnd: string; // "18:30"
  frontEndGraceMinutes: number; // 15 mins
  frontEndMaxGraceInstances: number; // 6 instances per month

  // Back-End parameters
  backEndWindowStart: string; // "08:00"
  backEndWindowEnd: string; // "20:00"
  backEndDailyHoursInclLunch: number; // 9 hours
  backEndLunchMinutes: number; // 60 mins
  backEndWeeklyHoursThresholdForSatOff: number; // 48 hours excluding lunch

  // General settings
  workingDaysInMonth: number; // 26 days
}

export interface EmployeeRosterAssignment {
  employeeCode: string;
  employeeName: string;
  department: string;
  rosterType: RosterType;
  customShiftTiming?: string;
  saturdayOffOpted?: boolean;
}

export interface GeoTagLocation {
  latitude: number;
  longitude: number;
  locationName: string;
  city: string;
  state: string;
  punchLocationType: 'OFFICE_GEOFENCE' | 'CLIENT_SITE' | 'REMOTE_WFH' | 'OUTSTATION';
  isGeofenceVerified: boolean;
  accuracyMeters?: number;
  deviceType?: string;
  ipAddress?: string;
  geofenceRadiusMeters?: number;
  distanceFromOfficeMeters?: number;
}

export interface BiometricPunchRecord {
  id: string;
  employeeCode: string;
  employeeName: string;
  date: string; // YYYY-MM-DD
  dayOfWeek: string; // Mon, Tue, ...
  punchIn: string; // "09:25"
  punchOut: string; // "18:35"
  rosterType: RosterType;
  totalDurationHours: number; // e.g., 9.17
  lunchBreakHours: number; // 1.0
  netWorkingHours: number; // 8.17
  status: 'ON_TIME' | 'GRACE_USED' | 'LATE' | 'FLEXI_MET' | 'SHORTFALL' | 'SAT_OFF' | 'ABSENT';
  isWithinWindow: boolean;
  remarks: string;
  geoTag?: GeoTagLocation;
  latitude?: number;
  longitude?: number;
  locationName?: string;
  city?: string;
  isGeofenceVerified?: boolean;
}

export interface EmployeeAttendanceSummary {
  employeeCode: string;
  employeeName: string;
  department: string;
  rosterType: RosterType;
  totalDaysPresent: number;
  totalWorkingHours: number;
  weeklyHoursLogged: number; // Current week effective work hours
  graceInstancesUsed: number; // for front-end
  graceInstancesRemaining: number;
  isSaturdayOffQualified: boolean; // >= 48 hours in week for back-end
  saturdayOffStatus: 'ELIGIBLE' | 'OPTED' | 'NOT_ELIGIBLE';
  shortfallDays: number;
  lopDays: number;
  biometricSyncRate: number; // e.g. 100%
}

export interface LabourCodeCTCStructure {
  monthlyCTC: number;
  annualCTC: number;
  // Breakdown
  basic: number;
  da: number;
  hra: number;
  specialAllowance: number;
  conveyance: number;
  medical: number;
  // Statutory derived
  wagesForStatutory: number; // Basic + DA + deemed wages under 50% rule
  wagePercentageOfGross: number; // Must be >= 50%
  ruleCompliant: boolean;
  excessAllowanceAddedToWages: number;
  // Social Security Impact
  employeePF: number; // 12%
  employerPF: number; // 12%
  employerESIC: number; // 3.25% if <= 21,000
  gratuityAccrual: number; // 4.81% of wages
  netTakeHome: number;
}

export interface NewJoineeMaster {
  id: string;
  employeeCode: string;
  employeeName: string;
  gender: string;
  department: string;
  designation: string;
  dateOfJoining: string;
  pan: string;
  uan: string;
  bankName: string;
  bankAccountNumber: string;
  ifscCode: string;
  rosterType: RosterType;
  annualCTC: number;
  monthlyGross: number;
  basicSalary: number;
  hra: number;
  specialAllowance: number;
  isCompliant50Rule: boolean;
  enrolledDate: string;
  enrollmentSource: 'ONLINE_FORM' | 'BULK_UPLOAD';
}

export type HRRole =
  | 'ADMIN'
  | 'ATTENDANCE_HR'
  | 'PAYROLL_EXEC'
  | 'STATUTORY_SPEC'
  | 'EMPLOYEE_VIEW';

export interface RolePermission {
  role: HRRole;
  title: string;
  description: string;
  scopeOfWork: string[];
  canEditRoster: boolean;
  canEditPayroll: boolean;
  canEditStatutory: boolean;
  canEnrollJoinees: boolean;
  canDownloadBankFile: boolean;
  canDownloadPayslips: boolean;
  canConfigureRBAC: boolean;
}

export interface CustomizationRequest {
  id: string;
  clientName: string;
  companyName: string;
  category: 'ROSTER' | 'SALARY_STRUCTURE' | 'BIOMETRIC_API' | 'STATUTORY_RULES' | 'REPORTS' | 'OTHER';
  title: string;
  details: string;
  requestedDate: string;
  status: 'PENDING_REVIEW' | 'APPROVED' | 'APPLIED_TO_DASHBOARD';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface PolicyDocument {
  id: string;
  title: string;
  category: string;
  summary: string;
  lastUpdated: string;
  content: string;
}
