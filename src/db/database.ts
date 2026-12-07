import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import fs from 'fs';

// Database file path
const DATA_DIR = path.resolve('data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'payroll.db');

let dbInstance: DatabaseSync | null = null;

export function getDatabase(): DatabaseSync {
  if (!dbInstance) {
    dbInstance = new DatabaseSync(DB_PATH);
    // Enable Write-Ahead Logging for high concurrency and foreign keys
    dbInstance.exec('PRAGMA journal_mode = WAL;');
    dbInstance.exec('PRAGMA foreign_keys = ON;');
    initializeDatabaseSchema(dbInstance);
  }
  return dbInstance;
}

export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

function initializeDatabaseSchema(db: DatabaseSync): void {
  // 1. Users Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      employee_code TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      role TEXT NOT NULL,
      scopes_json TEXT NOT NULL,
      department TEXT,
      designation TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      last_login TEXT
    );
  `);

  // 2. User Sessions Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      employee_code TEXT NOT NULL,
      role TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
  `);

  // 3. Statutory Configurations Table (PF, ESI, PT, General)
  db.exec(`
    CREATE TABLE IF NOT EXISTS statutory_configurations (
      id TEXT PRIMARY KEY,
      config_type TEXT NOT NULL,
      financial_year TEXT NOT NULL,
      config_data_json TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      updated_by TEXT,
      updated_at TEXT NOT NULL
    );
  `);

  // 4. Section 192 TDS Regime Configurations
  db.exec(`
    CREATE TABLE IF NOT EXISTS tds_tax_configurations (
      id TEXT PRIMARY KEY,
      financial_year TEXT NOT NULL,
      regime TEXT NOT NULL CHECK (regime IN ('NEW', 'OLD')),
      standard_deduction REAL NOT NULL,
      rebate_limit_87a REAL NOT NULL,
      max_rebate_amount REAL NOT NULL,
      cess_rate_percent REAL NOT NULL,
      basic_exemption_limit REAL NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      description TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(financial_year, regime)
    );
  `);

  // 5. Section 192 Tax Slabs
  db.exec(`
    CREATE TABLE IF NOT EXISTS tds_tax_slabs (
      id TEXT PRIMARY KEY,
      config_id TEXT NOT NULL REFERENCES tds_tax_configurations(id) ON DELETE CASCADE,
      slab_order INTEGER NOT NULL,
      min_income REAL NOT NULL,
      max_income REAL,
      tax_rate_percent REAL NOT NULL
    );
  `);

  // 6. Employee Tax Profiles (Chapter VI-A declarations, PAN, regime)
  db.exec(`
    CREATE TABLE IF NOT EXISTS employee_tax_profiles (
      employee_code TEXT PRIMARY KEY,
      pan TEXT NOT NULL,
      selected_regime TEXT NOT NULL DEFAULT 'NEW' CHECK (selected_regime IN ('NEW', 'OLD')),
      financial_year TEXT NOT NULL,
      declared_80c REAL DEFAULT 0,
      declared_80d REAL DEFAULT 0,
      declared_hra_exemption REAL DEFAULT 0,
      declared_lta_exemption REAL DEFAULT 0,
      declared_nps_80ccd1b REAL DEFAULT 0,
      declared_other_exemptions REAL DEFAULT 0,
      has_previous_employment INTEGER DEFAULT 0,
      previous_employer_income REAL DEFAULT 0,
      previous_employer_tds REAL DEFAULT 0,
      date_of_joining TEXT,
      date_of_leaving TEXT,
      updated_at TEXT NOT NULL
    );
  `);

  // 7. Payroll Cycles Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS payroll_cycles (
      id TEXT PRIMARY KEY,
      month TEXT NOT NULL,
      financial_year TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('DRAFT', 'VALIDATED', 'CALCULATED', 'FROZEN', 'DISBURSED')),
      total_headcount INTEGER NOT NULL DEFAULT 0,
      total_gross REAL NOT NULL DEFAULT 0,
      total_net REAL NOT NULL DEFAULT 0,
      total_pf REAL NOT NULL DEFAULT 0,
      total_esi REAL NOT NULL DEFAULT 0,
      total_pt REAL NOT NULL DEFAULT 0,
      total_tds REAL NOT NULL DEFAULT 0,
      frozen_by TEXT,
      frozen_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(month, financial_year)
    );
  `);

  // 8. Payroll Records Table (Per Employee Per Cycle)
  db.exec(`
    CREATE TABLE IF NOT EXISTS payroll_records (
      id TEXT PRIMARY KEY,
      cycle_id TEXT NOT NULL REFERENCES payroll_cycles(id) ON DELETE CASCADE,
      employee_code TEXT NOT NULL,
      employee_name TEXT NOT NULL,
      department TEXT,
      designation TEXT,
      pan TEXT,
      bank_account TEXT,
      ifsc TEXT,
      location TEXT,
      pt_state TEXT,
      days_in_month INTEGER NOT NULL,
      days_worked REAL NOT NULL,
      lop_days REAL NOT NULL DEFAULT 0,
      basic_salary REAL NOT NULL,
      hra REAL NOT NULL DEFAULT 0,
      conveyance REAL NOT NULL DEFAULT 0,
      medical REAL NOT NULL DEFAULT 0,
      special_allowance REAL NOT NULL DEFAULT 0,
      overtime_pay REAL NOT NULL DEFAULT 0,
      variable_pay REAL NOT NULL DEFAULT 0,
      gross_salary REAL NOT NULL,
      lop_deduction REAL NOT NULL DEFAULT 0,
      pf_ee REAL NOT NULL DEFAULT 0,
      pf_er_eps REAL NOT NULL DEFAULT 0,
      pf_er_epf REAL NOT NULL DEFAULT 0,
      esi_ee REAL NOT NULL DEFAULT 0,
      esi_er REAL NOT NULL DEFAULT 0,
      pt_ded REAL NOT NULL DEFAULT 0,
      tds_fixed REAL NOT NULL DEFAULT 0,
      tds_variable REAL NOT NULL DEFAULT 0,
      total_tds REAL NOT NULL DEFAULT 0,
      total_deductions REAL NOT NULL DEFAULT 0,
      net_salary REAL NOT NULL,
      has_discrepancy INTEGER NOT NULL DEFAULT 0,
      discrepancy_details_json TEXT,
      calculation_breakdown_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // 9. Tamper-Evident Immutable Audit Log Ledger
  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      action_type TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      employee_code TEXT,
      operator_id TEXT NOT NULL,
      operator_name TEXT,
      previous_state_json TEXT,
      new_state_json TEXT,
      mathematical_derivation_json TEXT,
      entry_hash TEXT NOT NULL
    );
  `);

  // Create Indexes for High Performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_records_cycle_id ON payroll_records(cycle_id);
    CREATE INDEX IF NOT EXISTS idx_records_employee_code ON payroll_records(employee_code);
    CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_logs(timestamp);
    CREATE INDEX IF NOT EXISTS idx_audit_employee ON audit_logs(employee_code);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON user_sessions(expires_at);
  `);
}

