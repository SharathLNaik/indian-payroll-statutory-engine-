import { RosterConfig, RosterType } from './rosterBiometric';
import { PFConfig, ESIConfig, PTSlabRule } from './payroll';

export type DiscrepancySeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'ADVISORY';

export type DiscrepancyCategory =
  | 'ALL'
  | 'ARITHMETIC_MISMATCH'
  | 'ROSTER_FRONT_END'
  | 'ROSTER_BACK_END'
  | 'LABOUR_CODE_50'
  | 'STATUTORY_COMPLIANCE'
  | 'KYC_BANKING';

export interface DiscrepancyItem {
  id: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  rosterType: RosterType;
  category: DiscrepancyCategory;
  severity: DiscrepancySeverity;
  title: string;
  description: string;
  expectedValue: string | number;
  actualValue: string | number;
  variance: string | number;
  rootCause: string;
  statutoryReference?: string;
  recommendedAction: string;
  status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'EXEMPTED';
  auditNote?: string;
  resolvedAt?: string;
  canAutoFix: boolean;
}

export interface CompanyHRConfig {
  // Company Master Details
  companyName: string;
  cinNumber: string;
  tanNumber: string;
  panNumber: string;
  gstinNumber: string;
  epfoCode: string;
  esicCode: string;
  disbursementBankName: string;
  disbursementAccountNumber: string;
  disbursementIfsc: string;
  disbursementPaymentMode: 'CORPORATE_NEFT' | 'RTGS' | 'H2H_SFTP' | 'CMS_BATCH';
  payrollCutoffDate: number; // e.g. 25
  salaryCreditDate: number; // e.g. 30
  newHireCutoffDate?: number; // e.g. 22
  statutorySubmissionDate?: number; // e.g. 15 (EPFO & ESIC due date)
  tdsSubmissionDate?: number; // e.g. 7 (TDS deposit due date)

  // Front-End Operations Configuration
  frontEndShiftStart: string; // "09:30"
  frontEndShiftEnd: string; // "18:30"
  frontEndGraceMinutes: number; // 15
  frontEndMaxGraceInstances: number; // 6
  frontEndPenaltyPolicy: 'HALF_DAY_LOP' | 'FULL_DAY_LOP' | 'WARNING_NOTICE';
  frontEndSaturdayPolicy: 'HALF_DAY_SHIFT' | 'ROTATING_OFF' | 'FULL_SHIFT';

  // Back-End Operations Configuration
  backEndWindowStart: string; // "08:00"
  backEndWindowEnd: string; // "20:00"
  backEndDailyHoursInclLunch: number; // 9.0
  backEndLunchMinutes: number; // 60
  backEndWeeklyHoursThresholdForSatOff: number; // 48.0
  backEndShortfallPolicy: 'REQUIRE_SATURDAY_SHIFT' | 'DEDUCT_1_LOP' | 'SUPERVISOR_DISCRETION';

  // Labour Code 2026 50% Basic Rule
  minimumBasicWagePct: number; // 50.0%
  wageCodeEnforcementMode: 'STRICT_AUTO_DEEM' | 'ADVISORY_FLAG';
  gratuityAccrualPct: number; // 4.81%

  // Statutory & Regulatory
  pfStatutoryWageCeiling: number; // 25000 (Enhanced from 15,000 to 25,000 under New Labour Code)
  applyPfWageCeiling: boolean; // true = cap at 25000, false = actual basic
  defaultPmsFactor?: number; // Default Performance Management System factor (e.g. 1.0)
  esiGrossThreshold: number; // 21000
  defaultPtState: string; // "Karnataka"
  defaultTaxRegime: 'NEW_REGIME_115BAC' | 'OLD_REGIME';
  enforceSection206AA: boolean; // true = 20% penal rate if PAN missing
}

export interface FrontEndRosterMetrics {
  totalHeadcount: number;
  totalGraceInstancesAllowed: number;
  totalGraceInstancesUsed: number;
  graceQuotaUtilizationPct: number;
  employeesWithGraceExhausted: number;
  lateArrivalsBeyond15m: number;
  lopDaysFromGraceExceed: number;
  saturdayAttendanceRate: number;
}

export interface BackEndRosterMetrics {
  totalHeadcount: number;
  avgWeeklyHoursLogged: number;
  weeklyHoursTarget: number;
  qualifiedForSaturdayOff: number;
  saturdayOffQualificationPct: number;
  shortfallEmployeesCount: number;
  lopDaysFromShortfall: number;
  windowComplianceRate: number;
}

export interface DisbursementReadiness {
  overallScore: number; // 0 - 100
  arithmeticCleanCount: number;
  totalRecords: number;
  bankIfscVerifiedCount: number;
  panSection206AACleanCount: number;
  uanVerifiedCount: number;
  biometricRosterRegularizedCount: number;
  criticalBlockersCount: number;
  readyForBankTransfer: boolean;
}
