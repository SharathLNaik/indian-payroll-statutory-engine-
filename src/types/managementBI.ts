import { ValidatedRecord } from './payroll';

export type BIModuleTab =
  | 'executive'
  | 'headcount'
  | 'attrition'
  | 'payroll_cost'
  | 'salary'
  | 'attendance';

export interface BIFilterState {
  company: string; // 'ALL' or specific company name
  businessUnit: string; // 'ALL' or specific BU
  location: string; // 'ALL' or specific location
  department: string; // 'ALL' or specific department
  designation: string; // 'ALL' or specific designation
  grade: string; // 'ALL' or specific grade
  employeeCode: string; // 'ALL' or specific employee code
  month: string; // 'September 2026', 'August 2026', etc.
  quarter: string; // 'ALL', 'Q1 (Apr-Jun)', 'Q2 (Jul-Sep)', 'Q3 (Oct-Dec)', 'Q4 (Jan-Mar)'
  financialYear: string; // 'FY 2026-27', 'FY 2025-26'
  employmentStatus: string; // 'ALL', 'Active', 'Probation', 'Confirmed', 'Resigned', 'Contract', 'Trainee'
}

export interface ConfigurableSalaryBand {
  id: string;
  label: string;
  min: number;
  max: number | null; // null represents + (infinity)
}

export interface TrendMetric {
  label: string;
  currentValue: number;
  previousValue: number;
  variance: number;
  variancePct: number;
  trend: 'UP' | 'DOWN' | 'NEUTRAL';
  isCurrency?: boolean;
  prefix?: string;
  suffix?: string;
  formulaNote?: string;
  category?: 'workforce' | 'payroll' | 'statutory' | 'attendance' | 'attrition';
  drillDownFilter?: (r: ValidatedRecord) => boolean;
}

export interface DrillDownState {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  formula?: string;
  records: ValidatedRecord[];
}

export interface ExecutiveDashboardData {
  workforce: {
    totalEmployees: TrendMetric;
    activeEmployees: TrendMetric;
    newJoiners: TrendMetric;
    exits: TrendMetric;
    netHeadcountChange: TrendMetric;
    headcountGrowthPct: TrendMetric;
    maleEmployees: TrendMetric;
    femaleEmployees: TrendMetric;
    otherEmployees: TrendMetric;
    permanentEmployees: TrendMetric;
    contractEmployees: TrendMetric;
    traineesInterns: TrendMetric;
    probationEmployees: TrendMetric;
    confirmedEmployees: TrendMetric;
  };
  payroll: {
    totalGrossPayroll: TrendMetric;
    totalNetPayroll: TrendMetric;
    totalCTC: TrendMetric;
    employerPF: TrendMetric;
    employerESI: TrendMetric;
    employerLWF: TrendMetric;
    totalEmployerCost: TrendMetric;
    averageGrossSalary: TrendMetric;
    averageCTC: TrendMetric;
    averageNetSalary: TrendMetric;
    medianSalary: TrendMetric;
    payrollCostPerEmployee: TrendMetric;
    momPayrollChangePct: TrendMetric;
    yoyPayrollChangePct: TrendMetric;
  };
  statutory: {
    pfLiability: TrendMetric;
    esiLiability: TrendMetric;
    ptLiability: TrendMetric;
    tdsLiability: TrendMetric;
    lwfLiability: TrendMetric;
    totalStatutoryLiability: TrendMetric;
    statutoryPaymentStatus: string;
    pendingComplianceItemsCount: number;
    challanStatus: {
      epfoChallan: 'GENERATED' | 'PAID' | 'PENDING';
      esicChallan: 'GENERATED' | 'PAID' | 'PENDING';
      ptChallan: 'GENERATED' | 'PAID' | 'PENDING';
      tdsChallan: 'GENERATED' | 'PAID' | 'PENDING';
    };
    returnFilingStatus: {
      epfoEcr: 'FILED' | 'PENDING_UPLOAD' | 'VERIFIED';
      esicMonthly: 'FILED' | 'PENDING_UPLOAD' | 'VERIFIED';
      ptReturn: 'FILED' | 'PENDING_UPLOAD' | 'VERIFIED';
      form24QTds: 'FILED' | 'PENDING_UPLOAD' | 'VERIFIED';
    };
  };
}

export interface HeadcountAnalyticsData {
  currentHeadcount: number;
  monthWiseTrend: { month: string; headcount: number; joiners: number; exits: number; net: number }[];
  departmentWise: { name: string; count: number; percentage: number }[];
  locationWise: { name: string; count: number; percentage: number }[];
  designationWise: { name: string; count: number; percentage: number }[];
  gradeWise: { name: string; count: number; percentage: number }[];
  businessUnitWise: { name: string; count: number; percentage: number }[];
  companyWise: { name: string; count: number; percentage: number }[];
  employmentTypeWise: { name: string; count: number; percentage: number }[];
  genderWise: { name: string; count: number; percentage: number }[];
  ageBandWise: { band: string; count: number; percentage: number }[];
  experienceBandWise: { band: string; count: number; percentage: number }[];
  tenureBandWise: { band: string; count: number; percentage: number }[];
  probationVsConfirmed: { probation: number; confirmed: number; other: number };
  joiningTrend: { month: string; count: number }[];
  exitTrend: { month: string; count: number }[];
  netHeadcountMovement: { month: string; joiners: number; exits: number; net: number }[];
}

export interface AttritionAnalyticsData {
  monthlyExits: number;
  quarterlyExits: number;
  annualExits: number;
  attritionRatePct: number;
  monthlyAttritionPct: number;
  annualizedAttritionPct: number;
  voluntaryExits: number;
  involuntaryExits: number;
  departmentWiseAttrition: { department: string; exits: number; headcount: number; ratePct: number }[];
  locationWiseAttrition: { location: string; exits: number; headcount: number; ratePct: number }[];
  designationWiseAttrition: { designation: string; exits: number; headcount: number; ratePct: number }[];
  gradeWiseAttrition: { grade: string; exits: number; headcount: number; ratePct: number }[];
  tenureWiseAttrition: { tenureBand: string; exits: number; percentage: number }[];
  newJoinerAttrition: number; // Exits <= 90 days
  newJoinerAttritionPct: number;
  earlyAttrition: number; // Exits <= 180 days (6 months)
  earlyAttritionPct: number;
  exitReasonAnalysis: { reason: string; count: number; percentage: number; type: 'VOLUNTARY' | 'INVOLUNTARY' }[];
  averageEmployeeTenureMonths: number;
  averageTenureAtExitMonths: number;
  formulas: {
    monthlyAttrition: string;
    annualizedAttrition: string;
    periodAttrition: string;
    newJoinerAttrition: string;
    earlyAttrition: string;
  };
}

export interface PayrollCostAnalyticsData {
  // Earnings itemization
  grossSalary: number;
  basicSalary: number;
  hra: number;
  conveyance: number;
  medical: number;
  uniform: number;
  otherAllowances: number;
  totalAllowances: number;
  incentives: number;
  overtime: number;
  bonus: number;
  arrears: number;
  otherEarnings: number;

  // Deductions itemization
  employeePf: number;
  employeeEsi: number;
  pt: number;
  tds: number;
  loanAdvanceRecovery: number;
  otherDeductions: number;
  totalDeductions: number;
  netSalary: number;

  // Employer costs itemization
  employerPf: number;
  employerEsi: number;
  employerLwf: number;
  gratuityAccrual: number;
  totalCtc: number;
  totalEmployerCost: number;

  // Trends & Distributions
  costTrend: { month: string; gross: number; ctc: number; net: number; employerCost: number }[];
  departmentWiseCost: { department: string; gross: number; ctc: number; headcount: number; avgCost: number; pct: number }[];
  locationWiseCost: { location: string; gross: number; ctc: number; headcount: number; avgCost: number; pct: number }[];
  companyWiseCost: { company: string; gross: number; ctc: number; headcount: number; avgCost: number; pct: number }[];
  gradeWiseCost: { grade: string; gross: number; ctc: number; headcount: number; avgCost: number; pct: number }[];

  costPerEmployee: number;
  componentContributionPct: { component: string; amount: number; percentage: number }[];
  fixedVsVariablePay: {
    fixedAmount: number;
    fixedPct: number;
    variableAmount: number;
    variablePct: number;
  };
  employerContributionPct: number;
  payrollVarianceMom: {
    amount: number;
    percentage: number;
    trend: 'UP' | 'DOWN' | 'NEUTRAL';
  };
}

export interface SalaryAnalyticsData {
  averageSalary: number;
  medianSalary: number;
  minimumSalary: number;
  maximumSalary: number;
  salaryRange: number;
  salaryRatio: number;
  averageBasic: number;
  averageGross: number;
  averageNet: number;
  averageCTC: number;

  departmentWiseAverage: { department: string; avgBasic: number; avgGross: number; avgNet: number; avgCtc: number; median: number }[];
  locationWiseAverage: { location: string; avgBasic: number; avgGross: number; avgNet: number; avgCtc: number; median: number }[];
  gradeWiseAverage: { grade: string; avgBasic: number; avgGross: number; avgNet: number; avgCtc: number; median: number }[];
  designationWiseAverage: { designation: string; avgBasic: number; avgGross: number; avgNet: number; avgCtc: number; median: number }[];

  salaryBandDistribution: { band: ConfigurableSalaryBand; count: number; percentage: number; employees: ValidatedRecord[] }[];
  genderWiseSalary: {
    gender: string;
    headcount: number;
    avgGross: number;
    avgCtc: number;
    medianGross: number;
    payParityRatio: number; // relative to Male or baseline
  }[];
  newJoinerSalaryAnalysis: {
    count: number;
    avgGross: number;
    avgCtc: number;
    comparisonToCompanyAvgPct: number;
  };
  exitEmployeeSalaryAnalysis: {
    count: number;
    avgGross: number;
    avgCtc: number;
    comparisonToCompanyAvgPct: number;
  };
}

export interface AttendanceAnalyticsData {
  workingDays: number;
  presentDays: number;
  absentDays: number;
  lopDays: number;
  leaveDays: number;
  paidDays: number;
  overtimeHours: number;
  attendancePct: number;
  absenteeismPct: number;
  lopPct: number;

  departmentWiseAbsenteeism: { department: string; workingDays: number; absentDays: number; absenteeismPct: number }[];
  locationWiseAbsenteeism: { location: string; workingDays: number; absentDays: number; absenteeismPct: number }[];
  monthWiseAttendanceTrend: { month: string; attendancePct: number; absenteeismPct: number; lopDays: number }[];

  lateAttendanceCount: number;
  earlyLeavingCount: number;
  missingAttendanceRecordsCount: number;

  exceptions: {
    highAbsenteeism: { employeeCode: string; employeeName: string; department: string; location: string; absentDays: number; absenteeismPct: number; reason: string }[];
    highLop: { employeeCode: string; employeeName: string; department: string; location: string; lopDays: number; deductionAmount: number; status: string }[];
    missingAttendance: { employeeCode: string; employeeName: string; department: string; location: string; missingInstances: number; reviewStatus: string }[];
    excessiveOvertime: { employeeCode: string; employeeName: string; department: string; location: string; otHours: number; otPayout: number; operationalRole: string }[];
    repeatedLateCheckin: { employeeCode: string; employeeName: string; department: string; location: string; lateCount: number; avgDelayMinutes: number; scheduleNote: string }[];
  };
}
