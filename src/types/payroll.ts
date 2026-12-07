export interface MasterPayrollRow {
  // Employee Master Details
  Month: string;
  Year: string | number;
  Employee_Code: string;
  Employee_Name: string;
  Father_Name?: string;
  PAN?: string;
  PT_StateName?: string;
  Status_Description?: string;
  Date_of_Birth?: string;
  Date_Of_Joining?: string;
  Bank_name?: string;
  Bank_Account_Number?: string;
  IFSCode?: string;
  Date_of_Confirmation?: string;
  Date_Of_Leaving?: string;
  UAN_No?: string;
  Gender?: string;
  Department?: string;
  Department_Code?: string;
  Designation?: string;
  Designation_Code?: string;
  Grade?: string;
  Grade_Code?: string;
  Category?: string;
  Category_Code?: string;
  Company?: string;
  Company_Code?: string;
  Business_Unit?: string;
  Employment_Type?: string;
  Exit_Reason?: string;
  Exit_Type?: 'VOLUNTARY' | 'INVOLUNTARY';
  Late_Days?: number;
  Early_Leaving_Days?: number;
  Missing_Attendance?: number;
  Location?: string;
  Location_Code?: string;

  // Attendance / Working Details
  Days_in_Month: number;
  Days_Worked: number;
  LOP: number;
  Arrears_Days?: number;

  // Salary / Earnings Details
  BASIC_SALARY: number;
  ARREARS_BASIC_SALARY?: number;
  HOUSE_RENT_ALLOWANCE?: number;
  ARREARS_HOUSE_RENT_ALLOWANCE?: number;
  CONVEYANCE_ALLOWANCE?: number;
  ARREARS_CONVEYANCE_ALLOWANCE?: number;
  MEDICAL_ALLOWANCE?: number;
  ARREARS_MEDICAL_ALLOWANCE?: number;
  UNIFORM?: number;
  ARREARS_UNIFORM?: number;
  OTHER_ALLOWANCE?: number;
  PERFORMANCE__SERVICE_QUALITY?: number;
  OVER_TIME_PAY?: number;
  PERFORMANCE_ALLOWANCE?: number;
  PMS_Factor?: number; // Performance Management System multiplier factor (e.g. 1.0, 1.25, 0.8)
  PMS_Rating?: string | number; // Rating scale (e.g. 1 to 5, or 'Top Star')
  VQAP?: number;
  TRAVEL_ALLOWANCE?: number;
  Gross_Salary: number;

  // Deduction Details
  PT_ded?: number;
  PF_ded?: number;
  ArrPf_Ded?: number;
  OTHER_DEDUCTION?: number;
  CMD?: number;
  VPF_ded?: number;
  TDS_ded?: number;
  Cess_ded?: number;
  Surcharge_ded?: number;
  IT_ded?: number;
  Total_Deduction: number;
  Net_Salary: number;

  // Auxiliary or mapped fields
  [key: string]: any;
}

export interface AddonComponent {
  id: string;
  name: string;
  columnKey: string;
  type: 'EARNING' | 'DEDUCTION';
  affectsGross: boolean;
  affectsEpfWages: boolean;
  affectsEsiWages: boolean;
  isTaxable: boolean;
  monthYear?: string;
  isActive: boolean;
  description?: string;
  defaultAmount?: number;
  scope?: 'ALL' | 'DEPARTMENT';
  department?: string;
}

export interface EmployerPFWorkingRow {
  employeeCode: string;
  employeeName: string;
  uan: string;
  company: string;
  department: string;
  grossSalary: number;
  epfWages: number;
  epsWages: number;
  edliWages: number;
  eeShare: number; // 12% Account 01 EE
  erEpsShare: number; // 8.33% Account 10 EPS
  erEpfShare: number; // 3.67% Account 01 ER
  edliContribution: number; // 0.50% Account 21
  adminCharges: number; // 0.50% Account 02
  totalEmployerCost: number; // EPS + ER EPF + EDLI + Admin
  totalRemittance: number; // EE Share + Total ER Cost
}

export interface RegularEarnings {
  basic: number;
  hra: number;
  conveyance: number;
  medical: number;
  uniform: number;
  otherAllowance: number;
  performanceQuality: number;
  overtime: number;
  performanceAllowance: number;
  vqap: number;
  travelAllowance: number;
  totalRegular: number;
}

export interface ArrearsEarnings {
  arrearsBasic: number;
  arrearsHra: number;
  arrearsConveyance: number;
  arrearsMedical: number;
  arrearsUniform: number;
  arrearsDays: number;
  totalArrears: number;
}

export interface ValidatedDeductions {
  pt: number;
  pf: number;
  arrearPf: number;
  otherDeduction: number;
  cmd: number;
  vpf: number;
  tds: number;
  cess: number;
  surcharge: number;
  it: number;
  calculatedTotalDeductions: number;
  uploadedTotalDeductions: number;
  deductionDiff: number;
  isDeductionMatch: boolean;
}

export interface StatutoryPFRow {
  employeeCode: string;
  employeeName: string;
  uan: string;
  department: string;
  location: string;
  doj: string;
  daysWorked: number;
  ncpDays: number;
  grossSalary: number;
  epfWages: number;
  epsWages: number;
  edliWages: number;
  eeShare: number;
  erEpsShare: number;
  erEpfShare: number;
  vpf: number;
  arrearPf: number;
  totalPfDeposit: number;
  uploadedPf: number;
  difference: number;
  status: 'MATCH' | 'MISMATCH';
}

export interface StatutoryESIRow {
  employeeCode: string;
  employeeName: string;
  department: string;
  location: string;
  state: string;
  daysWorked: number;
  grossSalary: number;
  esiWages: number;
  isEligible: boolean;
  eeContribution: number;
  erContribution: number;
  totalContribution: number;
  ipNumber: string;
  exceptionNotice?: string;
}

export interface StatutoryPTRow {
  employeeCode: string;
  employeeName: string;
  department: string;
  location: string;
  state: string;
  grossSalary: number;
  applicablePtSlab: string;
  calculatedPt: number;
  uploadedPt: number;
  difference: number;
  status: 'MATCH' | 'MISMATCH';
}

export interface StatutoryTDSRow {
  employeeCode: string;
  employeeName: string;
  pan: string;
  department: string;
  company: string;
  grossSalary: number;
  tds: number;
  cess: number;
  surcharge: number;
  it: number;
  totalTaxDeduction: number;
  uploadedTds?: number;
  annualizedGrossEst: number;
  annualizedTaxEst: number;
  fixedGross?: number;
  variableGross?: number;
  fixedTds?: number;
  variableTds?: number;
  taxableIncome?: number;
  selectedRegime?: 'OLD' | 'NEW';
  ytdTdsDeducted?: number;
  remainingTds?: number;
  remainingMonths?: number;
  step1Breakdown?: any;
  step2Breakdown?: any;
  auditTrailNotes?: string[];
}

export interface ValidatedRecord {
  id: string;
  original: MasterPayrollRow;
  employeeCode: string;
  employeeName: string;
  fatherName: string;
  pan: string;
  uan: string;
  gender: string;
  statusDesc: string;
  status?: string;
  doj: string;
  dob: string;
  doc: string;
  dol: string;
  department: string;
  departmentCode: string;
  designation: string;
  grade: string;
  category: string;
  company: string;
  businessUnit?: string;
  employmentType?: string;
  exitReason?: string;
  exitType?: 'VOLUNTARY' | 'INVOLUNTARY';
  age?: number;
  tenureMonths?: number;
  lateDays?: number;
  earlyLeavingDays?: number;
  missingAttendance?: number;
  location: string;
  ptState: string;
  bankName: string;
  bankAccount: string;
  ifsc: string;

  daysInMonth: number;
  daysWorked: number;
  lop: number;
  lopDays?: number;
  arrearsDays: number;

  regularEarnings: RegularEarnings;
  arrearsEarnings: ArrearsEarnings;
  addonEarnings: { id: string; name: string; amount: number }[];
  totalAddonEarnings: number;
  calculatedGross: number;
  uploadedGross: number;
  grossDiff: number;
  isGrossMatch: boolean;

  deductions: ValidatedDeductions;
  addonDeductions: { id: string; name: string; amount: number }[];
  totalAddonDeductions: number;
  calculatedNet: number;
  uploadedNet: number;
  netDiff: number;
  isNetMatch: boolean;

  pf: StatutoryPFRow;
  employerPfWorking: EmployerPFWorkingRow;
  esi: StatutoryESIRow;
  pt: StatutoryPTRow;
  tds: StatutoryTDSRow;

  // Performance Management System (PMS)
  pmsFactor?: number;
  pmsRating?: string | number;
  adjustedPerformanceAllowance?: number;

  dataErrors: string[];
  dataWarnings: string[];
}

export interface ColumnMappingItem {
  uploadedColumn: string;
  systemField: string;
  systemFieldKey: keyof MasterPayrollRow & string;
  status: 'MATCH' | 'MANUAL' | 'MISSING';
  isRequired?: boolean;
  sampleValue?: string;
}

export interface AuditDashboardMetrics {
  totalEmployees: number;
  activeEmployees: number;
  newJoiners: number;
  exitedEmployees: number;
  employeesWithLop: number;

  totalGross: number;
  totalDeductions: number;
  totalNet: number;

  totalPF: number;
  totalESI: number;
  totalPT: number;
  totalTDS: number;

  missingPanCount: number;
  missingUanCount: number;
  missingBankCount: number;
  missingDepartmentCount: number;
  duplicateCodeCount: number;
  duplicateUanCount: number;

  grossMismatchCount: number;
  deductionMismatchCount: number;
  netMismatchCount: number;

  totalErrors: number;
  totalWarnings: number;
  totalMatched: number;
}

export interface ReconciliationItem {
  employeeCode: string;
  employeeName: string;
  component: 'Gross Salary' | 'PF' | 'PT' | 'TDS' | 'Deductions' | 'Net Salary';
  payrollRegister: number;
  systemCalculation: number;
  difference: number;
  status: 'MATCH' | 'MISMATCH';
  notes?: string;
}

export interface PFConfig {
  statutoryWageCeiling: number; // 25000 (Enhanced from legacy 15000 under Code on Social Security)
  applyWageCeiling: boolean; // if false, use actual basic
  eeRate: number; // 12%
  erEpsRate: number; // 8.33%
  erEpfRate: number; // 3.67%
  adminRate: number; // 0.50%
  edliRate: number; // 0.50%
  edliCeiling: number; // 25000
  ecrDelimiter: string; // default "#~#"
}

export interface ESIConfig {
  grossThreshold: number; // e.g. 21000
  eeRate: number; // 0.75%
  erRate: number; // 3.25%
  ipNumberColumn: string;
}

export interface PTSlab {
  minGross: number;
  maxGross: number;
  amount: number;
  febAmount?: number;
}

export interface PTRuleState {
  stateName: string;
  slabs: PTSlab[];
}

export type PTSlabRule = PTRuleState;

export interface MonthlyRecordStore {
  monthYear: string; // e.g. "September 2026"
  financialYear: string; // e.g. "FY 2026-27"
  uploadedAt?: string;
  lastUpdated?: string;
  originalRows?: MasterPayrollRow[];
  layer1OriginalInput: MasterPayrollRow[];
  validatedRecords?: ValidatedRecord[];
  layer2ValidatedRecords: ValidatedRecord[];
  layer3Summary?: AuditDashboardMetrics;
  columnMappings?: Record<string, string>;
  pfConfig?: PFConfig;
  esiConfig?: ESIConfig;
  addonComponents?: AddonComponent[];
  selectedEntity?: string;
  status?: 'UPLOADED' | 'VALIDATED' | 'PROCESSED';
}
