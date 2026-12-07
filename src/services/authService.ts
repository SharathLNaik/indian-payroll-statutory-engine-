import { pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto';
import { getDatabase } from '../db/database';
import { Request, Response, NextFunction } from 'express';

export interface AuthenticatedUser {
  id: string;
  employeeCode: string;
  email: string;
  name: string;
  role: string;
  scopes: Record<string, any>;
  department?: string;
  designation?: string;
}

export interface SessionRecord {
  token: string;
  userId: string;
  employeeCode: string;
  role: string;
  createdAt: string;
  expiresAt: string;
}

export function hashPassword(password: string, salt: string): string {
  return pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
}

export function generateSalt(): string {
  return randomBytes(16).toString('hex');
}

export function generateSessionToken(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Initialize default system users with secure salted hashes if not already present.
 */
export function seedDefaultUsers(): void {
  const db = getDatabase();
  const countRow = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };

  if (countRow.count > 0) return;

  const defaultUsers = [
    {
      id: 'USR-ADMIN-01',
      employeeCode: 'HR-ADM-01',
      email: 'admin@company.com',
      name: 'Priyanka Sengupta',
      password: 'Admin@1234Secure',
      role: 'ADMIN',
      department: 'Human Resources',
      designation: 'Head of People & System Administrator',
      scopes: {
        attendance: { canViewRoster: true, canEditRosterConfig: true, canUploadPunches: true, canApproveGraceExceptions: true, canApproveSaturdayOff: true },
        payroll: { canViewSalaryRegister: true, canEditComponents: true, canProcessPayrollRun: true, canEnrollJoinees: true, canFreezePayroll: true },
        statutory: { canViewStatutoryModules: true, canExportPFECR: true, canEditPFSettings: true, canExportESICReturn: true, canConfigurePTSlabs: true, canGenerateTDS24Q: true },
        payslip: { canViewPayslips: true, canDownloadPayslips: true, canDownloadBankFile: true, canDownloadStatutoryReports: true, canDownloadFullMasterPackage: true },
        canAccessAdminModule: true,
      },
    },
    {
      id: 'USR-DIR-01',
      employeeCode: 'DIR-01',
      email: 'director@company.com',
      name: 'Rajeshwari Iyer',
      password: 'Director@1234Secure',
      role: 'MANAGEMENT_VIEW',
      department: 'Board of Directors',
      designation: 'Managing Director & CEO',
      scopes: {
        attendance: { canViewRoster: true, canEditRosterConfig: false, canUploadPunches: false, canApproveGraceExceptions: false, canApproveSaturdayOff: false },
        payroll: { canViewSalaryRegister: true, canEditComponents: false, canProcessPayrollRun: false, canEnrollJoinees: false, canFreezePayroll: true },
        statutory: { canViewStatutoryModules: true, canExportPFECR: true, canEditPFSettings: false, canExportESICReturn: true, canConfigurePTSlabs: false, canGenerateTDS24Q: true },
        payslip: { canViewPayslips: true, canDownloadPayslips: true, canDownloadBankFile: true, canDownloadStatutoryReports: true, canDownloadFullMasterPackage: true },
        canAccessAdminModule: true,
      },
    },
    {
      id: 'USR-PAY-01',
      employeeCode: 'PAY-01',
      email: 'payroll@company.com',
      name: 'Vikramaditya Roy',
      password: 'Payroll@1234Secure',
      role: 'PAYROLL_EXEC',
      department: 'Payroll & Compensation',
      designation: 'Lead Payroll Executive',
      scopes: {
        attendance: { canViewRoster: true, canEditRosterConfig: false, canUploadPunches: false, canApproveGraceExceptions: false, canApproveSaturdayOff: false },
        payroll: { canViewSalaryRegister: true, canEditComponents: true, canProcessPayrollRun: true, canEnrollJoinees: true, canFreezePayroll: false },
        statutory: { canViewStatutoryModules: true, canExportPFECR: true, canEditPFSettings: false, canExportESICReturn: true, canConfigurePTSlabs: false, canGenerateTDS24Q: true },
        payslip: { canViewPayslips: true, canDownloadPayslips: true, canDownloadBankFile: true, canDownloadStatutoryReports: true, canDownloadFullMasterPackage: false },
        canAccessAdminModule: false,
      },
    },
    {
      id: 'USR-ATT-01',
      employeeCode: 'ATT-01',
      email: 'attendance@company.com',
      name: 'Ananya Sharma',
      password: 'Attendance@1234Secure',
      role: 'ATTENDANCE_HR',
      department: 'People Operations',
      designation: 'Attendance & Roster Specialist',
      scopes: {
        attendance: { canViewRoster: true, canEditRosterConfig: true, canUploadPunches: true, canApproveGraceExceptions: true, canApproveSaturdayOff: true },
        payroll: { canViewSalaryRegister: false, canEditComponents: false, canProcessPayrollRun: false, canEnrollJoinees: false, canFreezePayroll: false },
        statutory: { canViewStatutoryModules: false, canExportPFECR: false, canEditPFSettings: false, canExportESICReturn: false, canConfigurePTSlabs: false, canGenerateTDS24Q: false },
        payslip: { canViewPayslips: false, canDownloadPayslips: false, canDownloadBankFile: false, canDownloadStatutoryReports: false, canDownloadFullMasterPackage: false },
        canAccessAdminModule: false,
      },
    },
    {
      id: 'USR-AUD-01',
      employeeCode: 'AUD-01',
      email: 'auditor@company.com',
      name: 'Siddharth Menon',
      password: 'Auditor@1234Secure',
      role: 'FINANCE_AUDITOR',
      department: 'Internal Audit & Compliance',
      designation: 'Statutory Compliance Auditor',
      scopes: {
        attendance: { canViewRoster: true, canEditRosterConfig: false, canUploadPunches: false, canApproveGraceExceptions: false, canApproveSaturdayOff: false },
        payroll: { canViewSalaryRegister: true, canEditComponents: false, canProcessPayrollRun: false, canEnrollJoinees: false, canFreezePayroll: false },
        statutory: { canViewStatutoryModules: true, canExportPFECR: true, canEditPFSettings: false, canExportESICReturn: true, canConfigurePTSlabs: false, canGenerateTDS24Q: true },
        payslip: { canViewPayslips: true, canDownloadPayslips: true, canDownloadBankFile: true, canDownloadStatutoryReports: true, canDownloadFullMasterPackage: true },
        canAccessAdminModule: false,
      },
    },
    {
      id: 'USR-EMP-1001',
      employeeCode: 'EMP1001',
      email: 'aarav.sharma@company.com',
      name: 'Aarav Sharma',
      password: 'Employee@1234Secure',
      role: 'EMPLOYEE',
      department: 'Core Engineering',
      designation: 'Lead Software Engineer',
      scopes: {
        isEmployeeSelfServiceOnly: true,
      },
    },
  ];

  const insertUser = db.prepare(`
    INSERT INTO users (id, employee_code, email, name, password_hash, salt, role, scopes_json, department, designation, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const now = new Date().toISOString();
  defaultUsers.forEach((u) => {
    const salt = generateSalt();
    const hash = hashPassword(u.password, salt);
    insertUser.run(
      u.id,
      u.employeeCode,
      u.email,
      u.name,
      hash,
      salt,
      u.role,
      JSON.stringify(u.scopes),
      u.department,
      u.designation,
      now
    );
  });
}

/**
 * Authenticate credentials and create active session token.
 */
export function authenticateCredentials(identifier: string, passwordAttempt: string): { user: AuthenticatedUser; token: string } | null {
  const db = getDatabase();
  const userRow = db.prepare(`
    SELECT * FROM users 
    WHERE (email = ? OR employee_code = ?) AND is_active = 1
  `).get(identifier, identifier) as any;

  if (!userRow) return null;

  const calculatedHash = hashPassword(passwordAttempt, userRow.salt);
  if (!timingSafeEqual(Buffer.from(calculatedHash, 'hex'), Buffer.from(userRow.password_hash, 'hex'))) {
    return null;
  }

  // Update last login
  const now = new Date();
  db.prepare('UPDATE users SET last_login = ? WHERE id = ?').run(now.toISOString(), userRow.id);

  // Generate 24-hour session
  const token = generateSessionToken();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

  db.prepare(`
    INSERT INTO user_sessions (token, user_id, employee_code, role, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(token, userRow.id, userRow.employee_code, userRow.role, now.toISOString(), expiresAt);

  return {
    user: {
      id: userRow.id,
      employeeCode: userRow.employee_code,
      email: userRow.email,
      name: userRow.name,
      role: userRow.role,
      scopes: JSON.parse(userRow.scopes_json || '{}'),
      department: userRow.department,
      designation: userRow.designation,
    },
    token,
  };
}

/**
 * Validate active session token.
 */
export function validateSessionToken(token: string): AuthenticatedUser | null {
  if (!token) return null;
  const db = getDatabase();
  const nowIso = new Date().toISOString();

  const session = db.prepare(`
    SELECT s.token, s.expires_at, u.*
    FROM user_sessions s
    JOIN users u ON s.user_id = u.id
    WHERE s.token = ? AND s.expires_at > ? AND u.is_active = 1
  `).get(token, nowIso) as any;

  if (!session) return null;

  return {
    id: session.id,
    employeeCode: session.employee_code,
    email: session.email,
    name: session.name,
    role: session.role,
    scopes: JSON.parse(session.scopes_json || '{}'),
    department: session.department,
    designation: session.designation,
  };
}

export function revokeSessionToken(token: string): void {
  const db = getDatabase();
  db.prepare('DELETE FROM user_sessions WHERE token = ?').run(token);
}

// -----------------------------------------------------------------------------
// EXPRESS MIDDLEWARES
// -----------------------------------------------------------------------------

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  sessionToken?: string;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : (req.headers['x-session-token'] as string);

  if (!token) {
    res.status(401).json({ success: false, error: 'Authentication required. Missing Bearer token.' });
    return;
  }

  const user = validateSessionToken(token);
  if (!user) {
    res.status(401).json({ success: false, error: 'Invalid or expired session token.' });
    return;
  }

  req.user = user;
  req.sessionToken = token;
  next();
}

export function requireRole(allowedRoles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }
    if (req.user.role === 'ADMIN' || allowedRoles.includes(req.user.role)) {
      next();
      return;
    }
    res.status(403).json({ success: false, error: `Forbidden: Requires one of roles: [${allowedRoles.join(', ')}]` });
  };
}
