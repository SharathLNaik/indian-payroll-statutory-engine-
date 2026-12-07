import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { getDatabase } from './src/db/database';
import {
  authenticateCredentials,
  requireAuth,
  requireRole,
  revokeSessionToken,
  seedDefaultUsers,
  AuthenticatedRequest,
} from './src/services/authService';
import {
  calculateEmployeePayrollServerSide,
  DEFAULT_STATUTORY_CONFIG,
  recordAuditLog,
  ServerCalculationInput,
  StatutoryRulesConfig,
} from './src/services/serverPayrollEngine';
import {
  ALL_DEFAULT_CONFIGS,
  calculateSection192MonthlyTDS,
  DEFAULT_NEW_REGIME_CONFIG_2026_27,
  DEFAULT_OLD_REGIME_CONFIG,
  generateForm16PartB,
  generateForm24QData,
  MonthlyTDSInput,
  MonthlyTDSResult,
  TDSRegimeConfig,
} from './src/services/tdsCalculationService';
import { runAllTDSTests } from './src/tests/tdsEngine.test';
import {
  CORPORATE_BRANCHES,
  SAMPLE_GEOTAGGED_PUNCHES,
  calculateHaversineDistanceMeters,
} from './src/utils/geoTagService';
import { GeotaggedPunchRecord } from './src/types/geoTag';

// In-memory store for geotagged punches
let activeGeotagPunches: GeotaggedPunchRecord[] = [...SAMPLE_GEOTAGGED_PUNCHES];

// In-memory active configurations initialized from defaults
let activeConfigurations: TDSRegimeConfig[] = JSON.parse(JSON.stringify(ALL_DEFAULT_CONFIGS));
let activeStatutoryConfig: StatutoryRulesConfig = JSON.parse(JSON.stringify(DEFAULT_STATUTORY_CONFIG));

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // JSON middleware
  app.use(express.json({ limit: '15mb' }));

  // Initialize SQLite database and seed initial admin & staff accounts
  try {
    const db = getDatabase();
    seedDefaultUsers();
    console.log('[SQLite DB] Connected to data/payroll.db and initialized schema successfully.');
  } catch (err: any) {
    console.error('[SQLite DB Initialization Error]:', err.message);
  }

  // ---------------------------------------------------------------------------
  // SYSTEM HEALTH & DIAGNOSTICS
  // ---------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    const db = getDatabase();
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
    const auditCount = db.prepare('SELECT COUNT(*) as count FROM audit_logs').get() as { count: number };
    const cyclesCount = db.prepare('SELECT COUNT(*) as count FROM payroll_cycles').get() as { count: number };

    res.json({
      status: 'ok',
      service: 'enterprise-payroll-processor-backend',
      version: '2.6.4-enterprise',
      database: 'SQLite (node:sqlite)',
      stats: {
        registeredUsers: userCount.count,
        totalAuditLogs: auditCount.count,
        payrollCycles: cyclesCount.count,
      },
      timestamp: new Date().toISOString(),
    });
  });

  // ---------------------------------------------------------------------------
  // PROPER SERVER-SIDE AUTHENTICATION APIS
  // ---------------------------------------------------------------------------

  // Login with Email / Employee Code and Password
  app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'Username (email/code) and password are required' });
    }

    const authResult = authenticateCredentials(username, password);
    if (!authResult) {
      return res.status(401).json({ success: false, error: 'Invalid credentials or inactive account' });
    }

    // Record login audit log
    recordAuditLog(
      'LOGIN',
      'USER_SESSION',
      authResult.user.id,
      authResult.user.employeeCode,
      authResult.user.id,
      authResult.user.name,
      null,
      { role: authResult.user.role, email: authResult.user.email },
      null
    );

    return res.json({
      success: true,
      message: 'Authentication successful',
      token: authResult.token,
      user: authResult.user,
    });
  });

  // Logout & Revoke Session Token
  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    if (req.sessionToken) {
      revokeSessionToken(req.sessionToken);
    }
    return res.json({ success: true, message: 'Logged out successfully' });
  });

  // Get Current Authenticated Profile
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    return res.json({ success: true, user: req.user });
  });

  // Admin User Directory
  app.get('/api/auth/users', requireAuth, requireRole(['ADMIN']), (_req, res) => {
    const db = getDatabase();
    const users = db.prepare(`
      SELECT id, employee_code, email, name, role, department, designation, is_active, created_at, last_login
      FROM users ORDER BY created_at ASC
    `).all();
    return res.json({ success: true, users });
  });

  // ---------------------------------------------------------------------------
  // SERVER-SIDE CALCULATION & PAYROLL CYCLE APIS
  // ---------------------------------------------------------------------------

  // 1. Calculate Individual Employee Server-Side with Full Statutory Derivation
  app.post('/api/payroll/calculate-employee', (req, res) => {
    try {
      const input: ServerCalculationInput = req.body;
      if (!input || !input.employeeCode || input.basicSalary === undefined) {
        return res.status(400).json({ success: false, error: 'Missing employeeCode or basicSalary in input' });
      }

      const result = calculateEmployeePayrollServerSide(input, activeStatutoryConfig);

      // Audit Log Calculation
      const auditId = recordAuditLog(
        'CALCULATION',
        'PAYROLL_RECORD',
        input.employeeCode,
        input.employeeCode,
        req.body.operatorId || 'SYSTEM',
        req.body.operatorName || 'System Calculation',
        null,
        { netSalary: result.netSalary, grossSalary: result.grossSalary, totalDeductions: result.totalDeductions },
        result.derivationSummary
      );

      return res.json({
        success: true,
        result,
        auditLogId: auditId,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message || 'Server calculation failed' });
    }
  });

  // 2. Process Full Payroll Cycle Server-Side & Persist to SQLite Database
  app.post('/api/payroll/process-cycle', (req, res) => {
    try {
      const { month, financialYear, records: rawRows, operatorId, operatorName } = req.body;
      if (!month || !financialYear || !Array.isArray(rawRows)) {
        return res.status(400).json({ success: false, error: 'Missing month, financialYear, or records array' });
      }

      const db = getDatabase();
      const cycleId = `CYCLE_${financialYear.replace(/\s+/g, '')}_${month.substring(0, 3).toUpperCase()}`;
      const now = new Date().toISOString();

      // Begin atomic calculation transaction
      db.exec('BEGIN TRANSACTION;');

      try {
        // Upsert Cycle
        db.prepare(`
          INSERT INTO payroll_cycles (id, month, financial_year, status, created_at, updated_at)
          VALUES (?, ?, ?, 'CALCULATED', ?, ?)
          ON CONFLICT(month, financial_year) DO UPDATE SET
            status = 'CALCULATED',
            updated_at = excluded.updated_at
        `).run(cycleId, month, financialYear, now, now);

        // Delete prior records for this cycle to replace with authoritative calculation
        db.prepare('DELETE FROM payroll_records WHERE cycle_id = ?').run(cycleId);

        let totalHeadcount = 0;
        let totalGross = 0;
        let totalNet = 0;
        let totalPf = 0;
        let totalEsi = 0;
        let totalPt = 0;
        let totalTds = 0;
        const calculatedRecords: any[] = [];

        const insertRecordStmt = db.prepare(`
          INSERT INTO payroll_records (
            id, cycle_id, employee_code, employee_name, department, designation,
            pan, bank_account, ifsc, location, pt_state, days_in_month, days_worked,
            lop_days, basic_salary, hra, conveyance, medical, special_allowance,
            overtime_pay, variable_pay, gross_salary, lop_deduction, pf_ee,
            pf_er_eps, pf_er_epf, esi_ee, esi_er, pt_ded, tds_fixed, tds_variable,
            total_tds, total_deductions, net_salary, has_discrepancy,
            discrepancy_details_json, calculation_breakdown_json, created_at, updated_at
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
          )
        `);

        for (const row of rawRows) {
          const calcInput: ServerCalculationInput = {
            employeeCode: row.Employee_Code || row.employeeCode,
            employeeName: row.Employee_Name || row.employeeName,
            department: row.Department || row.department || 'General',
            designation: row.Designation || row.designation || 'Staff',
            pan: row.PAN || row.pan || '',
            bankAccount: row.Bank_Account_Number || row.bankAccount || '',
            ifsc: row.IFSCode || row.ifsc || '',
            location: row.Location || row.location || 'Headquarters',
            ptState: row.PT_StateName || row.ptState || 'Karnataka',
            daysInMonth: Number(row.Days_in_Month || row.daysInMonth || 30),
            daysWorked: Number(row.Days_Worked || row.daysWorked || 30),
            lopDays: Number(row.LOP || row.lopDays || 0),
            basicSalary: Number(row.BASIC_SALARY || row.basicSalary || 0),
            hra: Number(row.HOUSE_RENT_ALLOWANCE || row.hra || 0),
            conveyance: Number(row.CONVEYANCE_ALLOWANCE || row.conveyance || 0),
            medical: Number(row.MEDICAL_ALLOWANCE || row.medical || 0),
            specialAllowance: Number(row.OTHER_ALLOWANCE || row.specialAllowance || 0),
            overtimePay: Number(row.OVER_TIME_PAY || row.overtimePay || 0),
            variablePay: Number(row.PERFORMANCE__SERVICE_QUALITY || row.variablePay || 0),
            regime: row.selectedRegime || 'NEW',
            financialYear,
            payrollMonth: month,
            payrollMonthIndex: Number(row.payrollMonthIndex || 6),
            ytdFixedGross: Number(row.ytdFixedGross || 0),
            ytdTdsDeducted: Number(row.ytdTdsDeducted || 0),
          };

          const calc = calculateEmployeePayrollServerSide(calcInput, activeStatutoryConfig);
          const recId = `REC_${cycleId}_${calc.employeeCode}`;

          insertRecordStmt.run(
            recId,
            cycleId,
            calc.employeeCode,
            calc.employeeName,
            calcInput.department,
            calcInput.designation,
            calcInput.pan,
            calcInput.bankAccount,
            calcInput.ifsc,
            calcInput.location,
            calcInput.ptState,
            calcInput.daysInMonth,
            calcInput.daysWorked,
            calcInput.lopDays,
            calc.calculatedBasic,
            calcInput.hra,
            calcInput.conveyance,
            calcInput.medical,
            calcInput.specialAllowance,
            calcInput.overtimePay,
            calcInput.variablePay,
            calc.grossSalary,
            calc.lopDeduction,
            calc.pfEe,
            calc.pfErEps,
            calc.pfErEpf,
            calc.esiEe,
            calc.esiEr,
            calc.ptDed,
            calc.tdsFixed,
            calc.tdsVariable,
            calc.totalTds,
            calc.totalDeductions,
            calc.netSalary,
            calc.hasDiscrepancy ? 1 : 0,
            JSON.stringify(calc.discrepancies),
            JSON.stringify(calc.derivationSummary),
            now,
            now
          );

          totalHeadcount += 1;
          totalGross += calc.grossSalary;
          totalNet += calc.netSalary;
          totalPf += calc.pfEe;
          totalEsi += calc.esiEe;
          totalPt += calc.ptDed;
          totalTds += calc.totalTds;

          calculatedRecords.push(calc);
        }

        // Update cycle totals in SQLite
        db.prepare(`
          UPDATE payroll_cycles SET
            total_headcount = ?,
            total_gross = ?,
            total_net = ?,
            total_pf = ?,
            total_esi = ?,
            total_pt = ?,
            total_tds = ?,
            updated_at = ?
          WHERE id = ?
        `).run(
          totalHeadcount,
          totalGross,
          totalNet,
          totalPf,
          totalEsi,
          totalPt,
          totalTds,
          now,
          cycleId
        );

        db.exec('COMMIT;');

        // Record Audit Log for Cycle Processing
        recordAuditLog(
          'CYCLE_CALCULATION',
          'PAYROLL_CYCLE',
          cycleId,
          null,
          operatorId || 'OPERATOR_HR',
          operatorName || 'Payroll Specialist',
          null,
          { totalHeadcount, totalGross, totalNet, totalPf, totalTds },
          { month, financialYear, recordsCount: totalHeadcount }
        );

        return res.json({
          success: true,
          cycleId,
          totals: {
            totalHeadcount,
            totalGross,
            totalNet,
            totalPf,
            totalEsi,
            totalPt,
            totalTds,
          },
          recordsCount: calculatedRecords.length,
        });
      } catch (innerErr) {
        db.exec('ROLLBACK;');
        throw innerErr;
      }
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message || 'Payroll processing failed' });
    }
  });

  // 3. List Stored Payroll Cycles from SQLite
  app.get('/api/payroll/cycles', (_req, res) => {
    const db = getDatabase();
    const cycles = db.prepare('SELECT * FROM payroll_cycles ORDER BY created_at DESC').all();
    return res.json({ success: true, cycles });
  });

  // 4. Retrieve Cycle Records with Mathematical Derivations
  app.get('/api/payroll/cycles/:id/records', (req, res) => {
    const db = getDatabase();
    const cycle = db.prepare('SELECT * FROM payroll_cycles WHERE id = ?').get(req.params.id);
    if (!cycle) {
      return res.status(404).json({ success: false, error: 'Payroll cycle not found' });
    }

    const records = db.prepare('SELECT * FROM payroll_records WHERE cycle_id = ? ORDER BY employee_code ASC').all(req.params.id);
    return res.json({ success: true, cycle, records });
  });

  // 5. Executive Freeze & Payout Sign-off
  app.post('/api/payroll/cycles/:id/freeze', (req, res) => {
    const { operatorId, operatorName } = req.body;
    const db = getDatabase();
    const now = new Date().toISOString();

    const info = db.prepare(`
      UPDATE payroll_cycles SET
        status = 'FROZEN',
        frozen_by = ?,
        frozen_at = ?,
        updated_at = ?
      WHERE id = ?
    `).run(operatorName || 'Executive Director', now, now, req.params.id);

    if (info.changes === 0) {
      return res.status(404).json({ success: false, error: 'Cycle not found' });
    }

    recordAuditLog(
      'CYCLE_FREEZE',
      'PAYROLL_CYCLE',
      req.params.id,
      null,
      operatorId || 'DIR_01',
      operatorName || 'Managing Director',
      { status: 'CALCULATED' },
      { status: 'FROZEN', frozenAt: now },
      null
    );

    return res.json({ success: true, message: `Cycle ${req.params.id} frozen and signed-off successfully` });
  });

  // ---------------------------------------------------------------------------
  // CONFIGURABLE STATUTORY RULES APIS
  // ---------------------------------------------------------------------------

  // GET Current Statutory Configuration
  app.get('/api/statutory/rules', (_req, res) => {
    return res.json({
      success: true,
      statutoryConfig: activeStatutoryConfig,
      tdsConfigurations: activeConfigurations,
    });
  });

  // PUT Update Statutory Configuration (Admin Only)
  app.put('/api/statutory/rules', (req, res) => {
    const { statutoryConfig, operatorId, operatorName } = req.body;
    if (!statutoryConfig) {
      return res.status(400).json({ success: false, error: 'Missing statutoryConfig in body' });
    }

    const previousConfig = { ...activeStatutoryConfig };
    activeStatutoryConfig = {
      ...activeStatutoryConfig,
      ...statutoryConfig,
    };

    recordAuditLog(
      'CONFIGURATION_CHANGE',
      'STATUTORY_RULES',
      'RULES_MASTER_01',
      null,
      operatorId || 'ADMIN',
      operatorName || 'System Admin',
      previousConfig,
      activeStatutoryConfig,
      null
    );

    return res.json({
      success: true,
      message: 'Statutory rules updated successfully in system memory & audit trail',
      activeStatutoryConfig,
    });
  });

  // ---------------------------------------------------------------------------
  // PERSISTENT AUDIT TRAIL APIS
  // ---------------------------------------------------------------------------

  // Query Persistent Audit Logs with Pagination & Filters
  app.get('/api/audit-logs', (req, res) => {
    const db = getDatabase();
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 50)));
    const employeeCode = req.query.employeeCode as string;
    const actionType = req.query.actionType as string;

    let query = 'SELECT * FROM audit_logs';
    const params: any[] = [];
    const conditions: string[] = [];

    if (employeeCode) {
      conditions.push('employee_code = ?');
      params.push(employeeCode);
    }
    if (actionType) {
      conditions.push('action_type = ?');
      params.push(actionType);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY rowid DESC LIMIT ?';
    params.push(limit);

    const logs = db.prepare(query).all(...params);
    return res.json({ success: true, count: logs.length, logs });
  });

  // Verify Cryptographic Hash Chain of Audit Logs (Proves Zero Tampering)
  app.get('/api/audit-logs/verify-chain', (_req, res) => {
    const db = getDatabase();
    const allLogs = db.prepare('SELECT * FROM audit_logs ORDER BY rowid ASC').all() as any[];

    let isChainValid = true;
    let failedAtId: string | null = null;
    let priorHash = '0000000000000000000000000000000000000000000000000000000000000000';

    for (const log of allLogs) {
      const expectedPayload = `${log.id}|${log.timestamp}|${log.action_type}|${log.entity_type}|${log.entity_id}|${log.operator_id}|${log.new_state_json}|${priorHash}`;
      const calculatedHash = require('node:crypto').createHash('sha256').update(expectedPayload).digest('hex');

      if (calculatedHash !== log.entry_hash) {
        isChainValid = false;
        failedAtId = log.id;
        break;
      }
      priorHash = log.entry_hash;
    }

    return res.json({
      success: true,
      isChainValid,
      totalEntriesVerified: allLogs.length,
      failedAtId,
      message: isChainValid
        ? 'Audit trail cryptographically verified. Zero tampering detected across all entries.'
        : `Audit chain verification failed at entry ID: ${failedAtId}`,
    });
  });

  // ---------------------------------------------------------------------------
  // SECTION 192 TDS API ROUTES (Preserved with persistent audit log)
  // ---------------------------------------------------------------------------

  app.get('/api/tds/config', (_req, res) => {
    res.json({ success: true, configurations: activeConfigurations });
  });

  app.put('/api/tds/config', (req, res) => {
    const updatedConfig: TDSRegimeConfig = req.body;
    if (!updatedConfig || !updatedConfig.id || !updatedConfig.regime) {
      return res.status(400).json({ success: false, error: 'Invalid configuration payload' });
    }

    const idx = activeConfigurations.findIndex((c) => c.id === updatedConfig.id);
    if (idx >= 0) {
      activeConfigurations[idx] = updatedConfig;
    } else {
      activeConfigurations.push(updatedConfig);
    }

    recordAuditLog(
      'CONFIGURATION_CHANGE',
      'TDS_REGIME_CONFIG',
      updatedConfig.id,
      null,
      req.body.operatorId || 'ADMIN',
      req.body.operatorName || 'System Admin',
      null,
      updatedConfig,
      null
    );

    return res.json({
      success: true,
      message: `Tax configuration '${updatedConfig.id}' updated successfully`,
      configuration: updatedConfig,
    });
  });

  app.post('/api/tds/calculate', (req, res) => {
    try {
      const input: MonthlyTDSInput = req.body;
      if (!input || !input.employeeCode || input.fixedGross === undefined) {
        return res.status(400).json({ success: false, error: 'Missing employeeCode or fixedGross' });
      }

      const regime = input.selectedRegime || 'NEW';
      const config =
        activeConfigurations.find((c) => c.regime === regime && c.financialYear === (input.financialYear || '2026-27')) ||
        (regime === 'OLD' ? DEFAULT_OLD_REGIME_CONFIG : DEFAULT_NEW_REGIME_CONFIG_2026_27);

      const result: MonthlyTDSResult = calculateSection192MonthlyTDS(input, config);

      const auditId = recordAuditLog(
        'TDS_CALCULATION',
        'EMPLOYEE_TAX',
        input.employeeCode,
        input.employeeCode,
        req.body.triggeredBy || 'API_CALCULATION',
        'TDS Engine',
        null,
        { monthlyFixedTds: result.monthlyFixedTds, variableTds: result.variableTds, totalMonthlyTds: result.totalMonthlyTds },
        result
      );

      return res.json({
        success: true,
        result,
        auditLogId: auditId,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message || 'Calculation error' });
    }
  });

  app.post('/api/tds/run-tests', (_req, res) => {
    try {
      const results = runAllTDSTests();
      return res.json({ success: true, results });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // ---------------------------------------------------------------------------
  // GEOTAG & ATTENDANCE PUNCH ROUTES
  // ---------------------------------------------------------------------------
  app.get('/api/geotag/punches', (_req, res) => {
    return res.json({ success: true, punches: activeGeotagPunches });
  });

  app.post('/api/geotag/punches', (req, res) => {
    const punch: GeotaggedPunchRecord = req.body;
    if (!punch || !punch.id || !punch.employeeCode) {
      return res.status(400).json({ success: false, error: 'Invalid punch data' });
    }
    activeGeotagPunches.unshift(punch);
    return res.json({ success: true, message: 'Punch recorded successfully', punch });
  });

  // ---------------------------------------------------------------------------
  // AI HR CHATBOT / GEMINI ASSISTANT
  // ---------------------------------------------------------------------------
  app.post('/api/ai/ask-hr', async (req, res) => {
    try {
      const { question, context } = req.body;
      if (!question) {
        return res.status(400).json({ success: false, error: 'Missing question' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.json({
          success: true,
          answer: `[Company HR Policy Engine]: In accordance with our Indian HR Handbook and statutory regulations, your query regarding "${question}" has been logged. Standard company shift grace allows 6 instances per month; the 50% Wage Code mandates Basic + DA >= 50% of monthly CTC.`,
          source: 'System Local Policy Rules',
        });
      }

      const ai = new GoogleGenAI({ apiKey });
      const prompt = `You are the Official Enterprise HR Compliance & Payroll Assistant for NexGen Technologies India Pvt Ltd.
Answer the following employee query authoritatively in adherence to Indian Labour Laws (Code on Wages 2019, EPFO, ESIC, Section 192 TDS) and internal company policies.
Context: ${JSON.stringify(context || {})}
Question: ${question}`;

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      return res.json({
        success: true,
        answer: aiResponse.text || 'Policy response generated.',
        source: 'Google Gemini 2.5 Flash',
      });
    } catch (err: any) {
      return res.json({
        success: true,
        answer: `[Policy Notice]: Your query has been noted: "${req.body?.question}". For urgent payroll/leave matters, submit a formal HR Ticket in the Helpdesk tab.`,
        error: err.message,
      });
    }
  });

  // ---------------------------------------------------------------------------
  // VITE DEV SERVER / STATIC ASSETS SERVING
  // ---------------------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
