import { createHash } from 'node:crypto';
import { getDatabase, closeDatabase } from '../db/database';
import {
  authenticateCredentials,
  seedDefaultUsers,
  validateSessionToken,
  revokeSessionToken,
} from '../services/authService';
import {
  calculateEmployeePayrollServerSide,
  DEFAULT_STATUTORY_CONFIG,
  recordAuditLog,
  ServerCalculationInput,
} from '../services/serverPayrollEngine';
import { SAMPLE_SEPTEMBER_2026_PAYROLL } from '../data/samplePayrollData';

console.log('=============================================================================');
console.log('🏛️ ENTERPRISE PAYROLL BACKEND, STATUTORY & DATABASE VERIFICATION TEST 🏛️');
console.log('=============================================================================');

let passedChecks = 0;
let failedChecks = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    passedChecks++;
    console.log(`✅ [PASS]: ${testName}${detail ? ` -> ${detail}` : ''}`);
  } else {
    failedChecks++;
    console.error(`❌ [FAIL]: ${testName}${detail ? ` -> ${detail}` : ''}`);
  }
}

// -----------------------------------------------------------------------------
// 1. DATABASE INITIALIZATION & SCHEMA TEST
// -----------------------------------------------------------------------------
console.log('\n--- 1. Testing Persistent SQLite Database Engine & Schemas ---');
const db = getDatabase();
assert(Boolean(db), 'SQLite Database initialized and connected');

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[];
const tableNames = tables.map((t) => t.name);

const requiredTables = [
  'users',
  'user_sessions',
  'statutory_configurations',
  'tds_tax_configurations',
  'tds_tax_slabs',
  'employee_tax_profiles',
  'payroll_cycles',
  'payroll_records',
  'audit_logs',
];

requiredTables.forEach((tbl) => {
  assert(tableNames.includes(tbl), `Database Table '${tbl}' exists`);
});

// -----------------------------------------------------------------------------
// 2. SERVER-SIDE AUTHENTICATION & SECURITY TEST
// -----------------------------------------------------------------------------
console.log('\n--- 2. Testing Server-Side Authentication & Session Management ---');
seedDefaultUsers();

// Test 2.1: Valid login with salted PBKDF2 hash
const authSuccess = authenticateCredentials('admin@company.com', 'Admin@1234Secure');
assert(Boolean(authSuccess && authSuccess.token), 'Admin Authentication with Salted Hash Successful', `User: ${authSuccess?.user.name}`);
assert(authSuccess?.user.role === 'ADMIN', 'Admin Role Verified');

// Test 2.2: Session token validation
const validatedUser = validateSessionToken(authSuccess!.token);
assert(Boolean(validatedUser && validatedUser.email === 'admin@company.com'), 'Active Session Token Validated');

// Test 2.3: Invalid password rejection
const authFail = authenticateCredentials('admin@company.com', 'WrongPassword123');
assert(authFail === null, 'Invalid Password Attempt Rejected Securely');

// Test 2.4: Session revocation / Logout
revokeSessionToken(authSuccess!.token);
const revokedCheck = validateSessionToken(authSuccess!.token);
assert(revokedCheck === null, 'Revoked Session Token Rejected on Next Request');

// -----------------------------------------------------------------------------
// 3. STATUTORY ENGINE EDGE CASES & MATHEMATICAL ACCURACY
// -----------------------------------------------------------------------------
console.log('\n--- 3. Testing Real Statutory Payroll Calculations & Edge Cases ---');

// Case 3.1: Standard High Earner (> ₹24 Lakhs, 30% slab)
const highEarnerInput: ServerCalculationInput = {
  employeeCode: 'EMP_HIGH_01',
  employeeName: 'Rohan Deshmukh',
  department: 'Executive Leadership',
  designation: 'VP Engineering',
  pan: 'AAAPD1234E',
  bankAccount: '50100982347102',
  ifsc: 'HDFC0001234',
  location: 'Bengaluru',
  ptState: 'Karnataka',
  daysInMonth: 30,
  daysWorked: 30,
  lopDays: 0,
  basicSalary: 120000,
  hra: 60000,
  conveyance: 5000,
  medical: 5000,
  specialAllowance: 30000,
  overtimePay: 0,
  variablePay: 0,
  regime: 'NEW',
  financialYear: '2026-27',
  payrollMonth: 'October 2026',
  payrollMonthIndex: 7,
  ytdFixedGross: 220000 * 6,
  ytdTdsDeducted: 35000 * 6,
};

const highEarnerRes = calculateEmployeePayrollServerSide(highEarnerInput);
assert(highEarnerRes.grossSalary === 220000, 'High Earner Gross Salary Verified', `₹${highEarnerRes.grossSalary}`);
assert(highEarnerRes.pfEe === 3000, 'PF EE Share adheres to ₹25k ceiling (12% of ₹25k = ₹3,000)', `₹${highEarnerRes.pfEe}`);
assert(highEarnerRes.pfErEps === 2083, 'EPS ER Share capped at statutory ₹2,083/month', `₹${highEarnerRes.pfErEps}`);
assert(highEarnerRes.esiEe === 0, 'ESI EE Share is ₹0 (Exempt: Gross ₹2.2L > ₹21,000 threshold)');
assert(highEarnerRes.ptDed === 200, 'Karnataka PT is ₹200 for Gross >= ₹25,000');
assert(highEarnerRes.tdsFixed > 25000, 'Section 192 Monthly TDS computed for 30% tax bracket', `₹${highEarnerRes.tdsFixed}`);
assert(
  highEarnerRes.grossSalary - highEarnerRes.totalDeductions === highEarnerRes.netSalary,
  'Paisa-Accurate Math Reconciliation: Gross - Total Deductions == Net'
);

// Case 3.2: Below Section 87A Rebate Threshold (Taxable <= ₹12 Lakhs New Regime)
const rebateEarnerInput: ServerCalculationInput = {
  employeeCode: 'EMP_REBATE_01',
  employeeName: 'Kavita Sen',
  department: 'Customer Support',
  designation: 'Support Associate',
  pan: 'BKFPS5541L',
  bankAccount: '001205009841',
  ifsc: 'ICIC0000012',
  location: 'Bengaluru',
  ptState: 'Karnataka',
  daysInMonth: 30,
  daysWorked: 30,
  lopDays: 0,
  basicSalary: 45000,
  hra: 22500,
  conveyance: 2500,
  medical: 2000,
  specialAllowance: 10000,
  overtimePay: 0,
  variablePay: 0,
  regime: 'NEW',
  financialYear: '2026-27',
  payrollMonth: 'October 2026',
  payrollMonthIndex: 7,
  ytdFixedGross: 220000 * 6,
  ytdTdsDeducted: 35000 * 6,
};

const rebateRes = calculateEmployeePayrollServerSide(rebateEarnerInput);
assert(rebateRes.grossSalary === 82000, 'Rebate Earner Gross Verified', `₹${rebateRes.grossSalary}`);
assert(rebateRes.tdsFixed === 0, 'Section 87A Full Rebate Applied: TDS = ₹0 (Annual taxable income <= ₹12L)');

// Case 3.3: Low-Wage Earner Qualifying for ESIC (Gross <= ₹21,000)
const esiEarnerInput: ServerCalculationInput = {
  employeeCode: 'EMP_ESI_01',
  employeeName: 'Suresh Kumar',
  department: 'Facilities',
  designation: 'Office Assistant',
  pan: 'CJIPK9921M',
  bankAccount: '39482019482',
  ifsc: 'SBIN0008472',
  location: 'Bengaluru',
  ptState: 'Karnataka',
  daysInMonth: 30,
  daysWorked: 30,
  lopDays: 0,
  basicSalary: 10500,
  hra: 5250,
  conveyance: 1250,
  medical: 1000,
  specialAllowance: 2000,
  overtimePay: 0,
  variablePay: 0,
  regime: 'NEW',
  financialYear: '2026-27',
  payrollMonth: 'October 2026',
  payrollMonthIndex: 7,
  ytdFixedGross: 220000 * 6,
  ytdTdsDeducted: 35000 * 6,
};

const esiRes = calculateEmployeePayrollServerSide(esiEarnerInput);
assert(esiRes.grossSalary === 20000, 'ESI Earner Gross Verified (<= ₹21,000)', `₹${esiRes.grossSalary}`);
assert(esiRes.esiEe === 150, 'ESIC Employee Share is 0.75% of ₹20,000 (₹150)', `₹${esiRes.esiEe}`);
assert(esiRes.esiEr === 650, 'ESIC Employer Share is 3.25% of ₹20,000 (₹650)', `₹${esiRes.esiEr}`);
assert(esiRes.ptDed === 0, 'Karnataka PT is ₹0 (Exempt for Gross < ₹25,000)');

// Case 3.4: Section 206AA Non-PAN 20% Penal Rate
const noPanInput: ServerCalculationInput = {
  ...highEarnerInput,
  employeeCode: 'EMP_NO_PAN',
  pan: 'INVALID_PAN_123',
};

const noPanRes = calculateEmployeePayrollServerSide(noPanInput);
assert(noPanRes.hasDiscrepancy === true, 'Discrepancy flagged for invalid PAN');
assert(noPanRes.totalTds === Math.round(220000 * 0.20), 'Section 206AA Flat 20% Penal Tax Applied', `₹${noPanRes.totalTds}`);

// Case 3.5: Loss of Pay (LOP) Exact Math
const lopInput: ServerCalculationInput = {
  ...highEarnerInput,
  employeeCode: 'EMP_LOP_01',
  daysInMonth: 30,
  lopDays: 3,
};

const lopRes = calculateEmployeePayrollServerSide(lopInput);
const expectedDailyRate = Math.round((220000 / 30) * 100) / 100;
const expectedLopDeduction = Math.round((expectedDailyRate * 3) * 100) / 100;
assert(lopRes.lopDeduction === expectedLopDeduction, 'LOP Deduction formula verified', `₹${lopRes.lopDeduction}`);
assert(lopRes.grossSalary === Math.max(0, 220000 - expectedLopDeduction), 'Actual Gross reflects LOP deduction');

// -----------------------------------------------------------------------------
// 4. BATCH PROCESSING ACROSS COMPLETE REAL EMPLOYEE DATASET
// -----------------------------------------------------------------------------
console.log('\n--- 4. Batch Processing Across Complete Real Payroll Dataset ---');
let batchPaisaReconciledCount = 0;

SAMPLE_SEPTEMBER_2026_PAYROLL.forEach((row, idx) => {
  const calcInput: ServerCalculationInput = {
    employeeCode: row.Employee_Code || `EMP_${idx}`,
    employeeName: row.Employee_Name || `Employee ${idx}`,
    department: row.Department || 'General',
    designation: row.Designation || 'Staff',
    pan: row.PAN || '',
    bankAccount: row.Bank_Account_Number || '',
    ifsc: row.IFSCode || '',
    location: row.Location || 'Headquarters',
    ptState: row.PT_StateName || 'Karnataka',
    daysInMonth: Number(row.Days_in_Month || 30),
    daysWorked: Number(row.Days_Worked || 30),
    lopDays: Number(row.LOP || 0),
    basicSalary: Number(row.BASIC_SALARY || 0),
    hra: Number(row.HOUSE_RENT_ALLOWANCE || 0),
    conveyance: Number(row.CONVEYANCE_ALLOWANCE || 0),
    medical: Number(row.MEDICAL_ALLOWANCE || 0),
    specialAllowance: Number(row.OTHER_ALLOWANCE || 0),
    overtimePay: Number(row.OVER_TIME_PAY || 0),
    variablePay: Number(row.PERFORMANCE__SERVICE_QUALITY || 0),
    regime: 'NEW',
    financialYear: '2026-27',
    payrollMonth: 'September 2026',
    payrollMonthIndex: 6,
  };

  const res = calculateEmployeePayrollServerSide(calcInput);
  const mathDiff = Math.abs(res.grossSalary - res.totalDeductions - res.netSalary);
  if (mathDiff < 0.05) {
    batchPaisaReconciledCount++;
  }
});

assert(
  batchPaisaReconciledCount === SAMPLE_SEPTEMBER_2026_PAYROLL.length,
  '100% of Real Employee Rows Reconcile Perfectly (Gross - Deductions == Net)',
  `${batchPaisaReconciledCount}/${SAMPLE_SEPTEMBER_2026_PAYROLL.length} Records`
);

// -----------------------------------------------------------------------------
// 5. TAMPER-EVIDENT AUDIT TRAIL & CRYPTOGRAPHIC HASH CHAINING
// -----------------------------------------------------------------------------
console.log('\n--- 5. Testing Immutable Audit Log & SHA-256 Hash Chaining ---');

const audit1 = recordAuditLog(
  'STATUTORY_CALCULATION',
  'PAYROLL_RECORD',
  'EMP1001',
  'EMP1001',
  'TEST_RUNNER',
  'Test Suite',
  null,
  { gross: 90000, net: 80040 },
  { formula: 'Gross - Deductions' }
);
assert(Boolean(audit1), 'Audit Log Entry 1 Created with SHA-256 Hash');

const audit2 = recordAuditLog(
  'CYCLE_FREEZE',
  'PAYROLL_CYCLE',
  'CYCLE_2026-27_SEP',
  null,
  'DIR_01',
  'Managing Director',
  { status: 'DRAFT' },
  { status: 'FROZEN' },
  null
);
assert(Boolean(audit2), 'Audit Log Entry 2 Chained to Prior Hash');

// Verify cryptographic integrity
const entries = db.prepare('SELECT * FROM audit_logs ORDER BY rowid ASC').all() as any[];
let chainIntact = true;
let priorHash = '0000000000000000000000000000000000000000000000000000000000000000';

for (const entry of entries) {
  const expectedPayload = `${entry.id}|${entry.timestamp}|${entry.action_type}|${entry.entity_type}|${entry.entity_id}|${entry.operator_id}|${entry.new_state_json}|${priorHash}`;
  const calculatedHash = createHash('sha256').update(expectedPayload).digest('hex');
  if (calculatedHash !== entry.entry_hash) {
    chainIntact = false;
    break;
  }
  priorHash = entry.entry_hash;
}

assert(chainIntact, 'Cryptographic Audit Trail Intact: Zero Tampering Detected', `${entries.length} chained entries verified`);

console.log('\n=============================================================================');
console.log(`TOTAL CHECKS: ${passedChecks + failedChecks} | PASSED: ${passedChecks} | FAILED: ${failedChecks}`);
console.log('=============================================================================');

if (failedChecks > 0) {
  process.exit(1);
} else {
  console.log('🌟 ALL ENTERPRISE BACKEND, STATUTORY & DATABASE CHECKS PASSED! 🌟');
  process.exit(0);
}
