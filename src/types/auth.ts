import { MasterPayrollRow, ValidatedRecord } from './payroll';
import { BiometricPunchRecord, RosterType } from './rosterBiometric';
import { RolePresetId } from './accessControl';

export type UserType = 'EMPLOYEE' | 'ADMIN';
export type PortalRole = 'EMPLOYEE' | 'HR' | 'PAYROLL' | 'FINANCE' | 'MANAGEMENT' | 'ADMINISTRATOR';

export interface EmployeeProfile {
  employeeCode: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  avatar: string;
  rosterType: RosterType;
  pan: string;
  uan: string;
  bankAccount: string;
  bankName: string;
  ifsc: string;
  doj: string;
  dob: string;
  fatherName: string;
  grossSalary: number;
  basicSalary: number;
  netSalary: number;
  location: string;
  company: string;
  grade?: string;
  reportingManager?: string;
  employmentStatus?: string;
  gender?: string;
  phone?: string;
  esicNo?: string;
  ptState?: string;
}

export interface AuthSession {
  userType: UserType;
  role?: PortalRole;
  employeeCode?: string;
  email: string;
  displayName: string;
  department?: string;
  designation?: string;
  rolePreset?: RolePresetId;
  employeeProfile?: EmployeeProfile;
  loginTime: string;
}

export interface HRTicket {
  id: string;
  employee: string;
  employeeId: string;
  query: string;
  category: 'Salary / Payslip' | 'Leave & Attendance' | 'PF / ESI / Statutory' | 'Tax / TDS' | 'HR Policy / General' | 'Other';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  date: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  hrComments?: string;
}

export interface LeaveApplication {
  id: string;
  appliedDate: string;
  employeeCode?: string;
  employeeName?: string;
  department?: string;
  leaveType: 'Annual Leave' | 'Sick Leave' | 'Casual Leave' | 'Maternity / Paternity' | 'Compensatory Off';
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  hrRemarks?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export type TaxRegime = 'NEW_REGIME' | 'OLD_REGIME';

export interface EmployeeTaxDeclaration {
  regime: TaxRegime;
  sec80C_PF: number;
  sec80C_Other: number; // PPF, ELSS, Insurance up to 1.5L
  sec80D_Health: number; // Mediclaim up to 25k / 50k
  sec80CCD_NPS: number; // NPS up to 50k
  sec24_HomeLoanInterest: number; // up to 2L
  hraRentPaidAnnual: number;
  panVerified: boolean;
}

export interface EmployeeAttendanceToday {
  date: string;
  punchInTime: string | null;
  punchOutTime: string | null;
  status: 'NOT_PUNCHED' | 'CLOCKED_IN' | 'CLOCKED_OUT';
  workingHours: number;
  lunchBreakHours: number;
  netHours: number;
  punctualityStatus: 'ON_TIME' | 'GRACE_USED' | 'LATE' | 'FLEXI_MET' | 'PENDING';
  remarks: string;
}
