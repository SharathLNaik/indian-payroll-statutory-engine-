import { jsPDF } from 'jspdf';
import fs from 'fs';
import path from 'path';

// Output PDF path
const OUTPUT_PDF_PATH = path.resolve('PAYROLL_MASTER_SYSTEM_DOCUMENTATION.pdf');

const doc = new jsPDF({
  orientation: 'portrait',
  unit: 'mm',
  format: 'a4',
});

// A4 Dimensions: 210mm x 297mm
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN_LEFT = 14;
const MARGIN_RIGHT = 14;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT; // 182mm
const MARGIN_TOP = 18;
const MARGIN_BOTTOM = 16;

let y = MARGIN_TOP;

// Color Palette
const COLORS = {
  navyDark: [15, 23, 42],       // #0F172A Slate 900
  slate800: [30, 41, 59],       // #1E293B Slate 800
  slate700: [51, 65, 85],       // #334155 Slate 700
  slate600: [71, 85, 105],      // #475569 Slate 600
  slate500: [100, 116, 139],    // #64748B Slate 500
  slate200: [226, 232, 240],    // #E2E8F0 Slate 200
  slate100: [241, 245, 249],    // #F1F5F9 Slate 100
  slate50: [248, 250, 252],     // #F8FAFC Slate 50
  sky600: [2, 132, 199],        // #0284C7 Sky 600
  sky700: [3, 105, 161],        // #0369A1 Sky 700
  sky100: [224, 242, 254],      // Sky 100
  emerald600: [5, 150, 105],    // #059669 Emerald 600
  emerald50: [236, 253, 245],   // Emerald 50
  emerald200: [167, 243, 208],  // Emerald 200
  amber600: [217, 119, 6],      // #D97706 Amber 600
  amber50: [255, 251, 235],     // Amber 50
  amber200: [253, 230, 138],    // Amber 200
  rose600: [225, 29, 72],       // #E11D48 Rose 600
  rose50: [255, 241, 242],      // Rose 50
  white: [255, 255, 255],
};

// -----------------------------------------------------------------------------
// HELPER DRAWING FUNCTIONS
// -----------------------------------------------------------------------------

function renderSectionHeader(num: string, title: string, category: string) {
  y = MARGIN_TOP;

  // Category Pill
  doc.setFillColor(COLORS.sky100[0], COLORS.sky100[1], COLORS.sky100[2]);
  doc.roundedRect(MARGIN_LEFT, y, 46, 5.2, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(COLORS.sky700[0], COLORS.sky700[1], COLORS.sky700[2]);
  doc.text(category.toUpperCase(), MARGIN_LEFT + 3, y + 3.6);

  y += 7.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.text(`${num}. ${title}`, MARGIN_LEFT, y);

  // Underline
  y += 2.2;
  doc.setDrawColor(COLORS.sky600[0], COLORS.sky600[1], COLORS.sky600[2]);
  doc.setLineWidth(0.8);
  doc.line(MARGIN_LEFT, y, MARGIN_LEFT + 32, y);
  doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
  doc.setLineWidth(0.3);
  doc.line(MARGIN_LEFT + 32, y, MARGIN_LEFT + CONTENT_WIDTH, y);

  y += 5.5;
}

function renderParagraph(text: string, spaceAfter = 3.5) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(COLORS.slate700[0], COLORS.slate700[1], COLORS.slate700[2]);
  const lines = doc.splitTextToSize(text, CONTENT_WIDTH);
  lines.forEach((l: string) => {
    doc.text(l, MARGIN_LEFT, y);
    y += 4.0;
  });
  y += spaceAfter;
}

function renderSubheading(title: string, spaceBefore = 2.5) {
  y += spaceBefore;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.setTextColor(COLORS.slate800[0], COLORS.slate800[1], COLORS.slate800[2]);
  doc.text(title, MARGIN_LEFT, y);
  y += 4.8;
}

function renderBullet(title: string, desc: string, indent = 0) {
  const bulletX = MARGIN_LEFT + indent;
  doc.setFillColor(COLORS.sky600[0], COLORS.sky600[1], COLORS.sky600[2]);
  doc.circle(bulletX + 1.8, y - 1, 0.9, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.text(title, bulletX + 4.5, y);

  const titleW = doc.getTextWidth(title);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(COLORS.slate700[0], COLORS.slate700[1], COLORS.slate700[2]);

  const descLines = doc.splitTextToSize(`: ${desc}`, CONTENT_WIDTH - (indent + 4.5 + titleW));
  if (descLines.length === 1) {
    doc.text(`: ${desc}`, bulletX + 4.5 + titleW, y);
    y += 4.2;
  } else {
    // Multi-line wrap
    const fullDescLines = doc.splitTextToSize(desc, CONTENT_WIDTH - (indent + 4.5));
    doc.text(`: ${fullDescLines[0]}`, bulletX + 4.5 + titleW, y);
    y += 3.8;
    for (let i = 1; i < fullDescLines.length; i++) {
      doc.text(fullDescLines[i], bulletX + 4.5, y);
      y += 3.8;
    }
    y += 0.8;
  }
}

function renderCallout(title: string, text: string, type: 'info' | 'success' | 'warning' = 'info') {
  const lines = doc.splitTextToSize(text, CONTENT_WIDTH - 14);
  const boxHeight = lines.length * 3.8 + 11;

  let bg = COLORS.sky100;
  let border = [186, 230, 253];
  let bar = COLORS.sky600;
  let titleCol = COLORS.sky700;

  if (type === 'success') {
    bg = COLORS.emerald50;
    border = COLORS.emerald200;
    bar = COLORS.emerald600;
    titleCol = COLORS.emerald600;
  } else if (type === 'warning') {
    bg = COLORS.amber50;
    border = COLORS.amber200;
    bar = COLORS.amber600;
    titleCol = COLORS.amber600;
  }

  doc.setFillColor(bg[0], bg[1], bg[2]);
  doc.setDrawColor(border[0], border[1], border[2]);
  doc.roundedRect(MARGIN_LEFT, y, CONTENT_WIDTH, boxHeight, 1.8, 1.8, 'FD');

  // Left accent bar
  doc.setFillColor(bar[0], bar[1], bar[2]);
  doc.rect(MARGIN_LEFT, y, 2.2, boxHeight, 'F');

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(titleCol[0], titleCol[1], titleCol[2]);
  doc.text(title.toUpperCase(), MARGIN_LEFT + 5.5, y + 5.2);

  // Content
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(COLORS.slate700[0], COLORS.slate700[1], COLORS.slate700[2]);
  let textY = y + 9.2;
  lines.forEach((l: string) => {
    doc.text(l, MARGIN_LEFT + 5.5, textY);
    textY += 3.8;
  });

  y += boxHeight + 3.5;
}

function renderTable(headers: string[], rows: string[][], colWidths: number[], rowHeight = 5.8) {
  // Header row
  doc.setFillColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.rect(MARGIN_LEFT, y, CONTENT_WIDTH, 6.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(255, 255, 255);

  let curX = MARGIN_LEFT;
  headers.forEach((h, i) => {
    doc.text(h, curX + 2, y + 4.5);
    curX += colWidths[i];
  });
  y += 6.5;

  // Data rows
  rows.forEach((row, rIdx) => {
    doc.setFillColor(rIdx % 2 === 0 ? 255 : 248, rIdx % 2 === 0 ? 255 : 250, rIdx % 2 === 0 ? 255 : 252);
    doc.rect(MARGIN_LEFT, y, CONTENT_WIDTH, rowHeight, 'F');

    doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
    doc.setLineWidth(0.2);
    doc.line(MARGIN_LEFT, y + rowHeight, MARGIN_LEFT + CONTENT_WIDTH, y + rowHeight);

    doc.setFontSize(7.0);
    doc.setTextColor(COLORS.slate800[0], COLORS.slate800[1], COLORS.slate800[2]);

    let cellX = MARGIN_LEFT;
    row.forEach((cell, cIdx) => {
      if (cIdx === 0) doc.setFont('helvetica', 'bold');
      else doc.setFont('helvetica', 'normal');

      const truncated = doc.splitTextToSize(cell, colWidths[cIdx] - 3.5)[0] || '';
      doc.text(truncated, cellX + 2, y + (rowHeight - 1.8));
      cellX += colWidths[cIdx];
    });
    y += rowHeight;
  });

  y += 3.2;
}

// -----------------------------------------------------------------------------
// PAGE GENERATORS (EACH SECTION IN DEDICATED PAGE)
// -----------------------------------------------------------------------------

// =============================================================================
// PAGE 1: COVER PAGE
// =============================================================================
function renderPage1_Cover() {
  // Top Banner
  doc.setFillColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.rect(0, 0, PAGE_WIDTH, 70, 'F');

  // Accent Line
  doc.setFillColor(COLORS.sky600[0], COLORS.sky600[1], COLORS.sky600[2]);
  doc.rect(0, 70, PAGE_WIDTH, 3.5, 'F');

  // Cover Titles
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(21);
  doc.setTextColor(255, 255, 255);
  doc.text('PAYROLL REGISTER MASTER PROCESSOR', MARGIN_LEFT, 28);

  doc.setFontSize(13);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(186, 230, 253);
  doc.text('Enterprise Architecture, Operational Lifecycle & Comprehensive User Manual', MARGIN_LEFT, 38);

  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text('Code on Wages 2019 (50% Basic) | Section 192 TDS | EPFO ECR | ESIC | State PT | Self-Service Portal', MARGIN_LEFT, 50);

  // System Specifications Card
  y = 86;
  doc.setFillColor(COLORS.slate50[0], COLORS.slate50[1], COLORS.slate50[2]);
  doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
  doc.roundedRect(MARGIN_LEFT, y, CONTENT_WIDTH, 42, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.text('SYSTEM SPECIFICATIONS & DOCUMENT CONTROL', MARGIN_LEFT + 5, y + 7.5);

  const specs = [
    ['Platform Release', 'Enterprise HRMS & Master Register Processor v2.6.4 (Production Grade)'],
    ['Compliance Framework', 'Code on Wages 2019, EPFO Unified Portal Format, ESIC Act, Section 192 Income Tax'],
    ['Audience & Scope', 'Managing Directors, HR Administrators, Payroll Executives, Auditors & Employees'],
    ['Financial Period', 'FY 2026-27 Active Cycle | Dual-Regime Tax Computation Enabled'],
  ];

  doc.setFontSize(8.0);
  let specY = y + 15;
  specs.forEach(([label, val]) => {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(COLORS.slate600[0], COLORS.slate600[1], COLORS.slate600[2]);
    doc.text(`${label}:`, MARGIN_LEFT + 5, specY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
    doc.text(val, MARGIN_LEFT + 42, specY);
    specY += 6.0;
  });

  // Table of Contents
  y = 138;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.text('DOCUMENT TABLE OF CONTENTS (DEDICATED SECTIONS)', MARGIN_LEFT, y);

  const toc = [
    ['PAGE 2', 'SECTION 1', 'Executive Overview & The 3-Layer Immutable Processing Pipeline'],
    ['PAGE 3', 'SECTION 2', 'End-to-End Operational Workflow & Methodology (Upload to Payout)'],
    ['PAGE 4', 'SECTION 3', 'Codebase Navigation & Architecture Map ("Where is What?")'],
    ['PAGE 5', 'SECTION 4', 'Organizational Roles: Exact Work & Functions of Every Person'],
    ['PAGE 6', 'SECTION 5', 'Dedicated Employee Self-Service Portal Guide (All 12 Modules)'],
    ['PAGE 7', 'SECTION 6', 'Statutory Formulas Cheat Sheet & Troubleshooting Matrix'],
  ];

  y += 5.5;
  toc.forEach(([page, sec, title], idx) => {
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.rect(MARGIN_LEFT, y, CONTENT_WIDTH, 9.5, 'F');
    doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_LEFT, y + 9.5, MARGIN_LEFT + CONTENT_WIDTH, y + 9.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(COLORS.sky700[0], COLORS.sky700[1], COLORS.sky700[2]);
    doc.text(page, MARGIN_LEFT + 3.5, y + 6.2);

    doc.setTextColor(COLORS.slate600[0], COLORS.slate600[1], COLORS.slate600[2]);
    doc.text(sec, MARGIN_LEFT + 22, y + 6.2);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
    doc.text(title, MARGIN_LEFT + 46, y + 6.2);
    y += 9.5;
  });

  // Callout Box
  y = 216;
  renderCallout(
    'MANDATORY REGULATORY COMPLIANCE OVERVIEW',
    'This platform automatically guarantees strict compliance with Indian labour enactments: the Code on Wages 2019 (Basic + DA must equal at least 50% of monthly CTC), EPFO ECR return format with #~# delimiters, ESIC statutory gross ceiling (Rs 21,000), state-specific Professional Tax schedules, and Section 192 dual-regime tax withholding with Section 206AA Non-PAN protection.',
    'info'
  );
}

// =============================================================================
// PAGE 2: SECTION 1 - EXECUTIVE OVERVIEW & 3-LAYER ARCHITECTURE
// =============================================================================
function renderPage2_Architecture() {
  doc.addPage();
  renderSectionHeader('1', 'Executive Overview & 3-Layer Processing Philosophy', 'System Architecture');

  renderParagraph(
    'The Master Payroll Register Processor & HRMS Portal is an enterprise solution designed to manage complex Indian corporate payroll operations. It integrates biometric attendance sync, shift scheduling, wage restructuring, statutory deduction generation, multi-regime TDS tax computations, and bank disbursements into a unified, secure system.'
  );

  renderSubheading('The Immutable 3-Layer Processing Philosophy');
  renderParagraph(
    'To guarantee zero data loss, audit transparency, and safe re-computations without corrupting original records, the platform isolates processing into three distinct, unidirectional architectural layers:'
  );

  // 3-Layer Cards
  const layers = [
    {
      name: 'Layer 1: Immutable Raw Input Register',
      badge: 'INPUT & INGESTION',
      color: COLORS.sky600,
      bg: COLORS.sky100,
      desc: 'Ingests uploaded client spreadsheets (.xlsx / .csv) and locks original headers, cell values, formatting, and row order. This layer is completely read-only and immutable. It guarantees that client master files are never damaged or altered.',
    },
    {
      name: 'Layer 2: Mathematical Audit & Statutory Engine',
      badge: 'COMPUTATION & AUDIT',
      color: COLORS.emerald600,
      bg: COLORS.emerald50,
      desc: 'Executes real-time mathematical derivations: validates earnings math, tests the 50% Wage Code rule, checks attendance/LOP rates, computes PF (12% EE, 8.33% EPS, 3.67% EPF), ESI (0.75%), State PT, and Section 192 TDS.',
    },
    {
      name: 'Layer 3: Executive Filings, Bank Files & Master Package',
      badge: 'FILINGS & DISBURSEMENT',
      color: COLORS.amber600,
      bg: COLORS.amber50,
      desc: 'Generates final official government returns and bank payment files: EPFO Unified Portal ECR (#~# delimited text), ESIC monthly schedules, Corporate HDFC Bank NEFT/RTGS batch sheets, and downloadable ZIP archives.',
    },
  ];

  layers.forEach((l) => {
    doc.setFillColor(COLORS.slate50[0], COLORS.slate50[1], COLORS.slate50[2]);
    doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
    doc.roundedRect(MARGIN_LEFT, y, CONTENT_WIDTH, 23.5, 2, 2, 'FD');

    // Left accent strip
    doc.setFillColor(l.color[0], l.color[1], l.color[2]);
    doc.rect(MARGIN_LEFT, y, 2.5, 23.5, 'F');

    // Title & Badge
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
    doc.text(l.name, MARGIN_LEFT + 6, y + 6);

    // Pill
    doc.setFillColor(l.bg[0], l.bg[1], l.bg[2]);
    doc.roundedRect(MARGIN_LEFT + CONTENT_WIDTH - 42, y + 2.5, 38, 4.5, 1.2, 1.2, 'F');
    doc.setFontSize(6.5);
    doc.setTextColor(l.color[0], l.color[1], l.color[2]);
    doc.text(l.badge, MARGIN_LEFT + CONTENT_WIDTH - 40, y + 5.7);

    // Description
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(COLORS.slate700[0], COLORS.slate700[1], COLORS.slate700[2]);
    const lines = doc.splitTextToSize(l.desc, CONTENT_WIDTH - 12);
    let descY = y + 10.5;
    lines.forEach((line: string) => {
      doc.text(line, MARGIN_LEFT + 6, descY);
      descY += 3.8;
    });

    y += 26.5;
  });

  renderSubheading('Summary of Architectural Guarantees');
  renderBullet('Zero Data Loss Guarantee', 'Because Layer 1 is never modified, users can adjust column mappings or re-run statutory rules at any time without re-uploading the source spreadsheet.');
  renderBullet('Paisa-Accurate Cross-Verification', 'Every line item is validated across 100% of employees. Any rounding or calculation discrepancy is surfaced in the Discrepancy Center.');
  renderBullet('Audit Trail Logging', 'Every permission change, configuration edit, and statutory recalculation is permanently preserved with operator identity and timestamp.');

  y += 2.5;
  renderCallout(
    'ISOLATION & MODULAR COMPUTATION',
    'Calculation engines run completely client-side in TypeScript with zero server latency, backed by Node.js Express microservices for intensive Section 192 tax simulations and AI HR policy assistance.',
    'success'
  );
}

// =============================================================================
// PAGE 3: SECTION 2 - END-TO-END OPERATIONAL WORKFLOW
// =============================================================================
function renderPage3_Workflow() {
  doc.addPage();
  renderSectionHeader('2', 'End-to-End Operational Lifecycle & Methodology', 'Operational Workflow');

  renderParagraph(
    'Monthly payroll follows a 6-stage core stepper tracked across the top header of the application. The stepper guides the payroll team through file ingestion, mathematical validation, statutory generation, reconciliation, and package export:'
  );

  renderTable(
    ['Stage #', 'Workflow Step Name', 'Core Actions & Operations', 'Key Artifacts Produced'],
    [
      ['Stage 1', 'SELECT MONTH & FY', 'Select financial year (e.g. FY 2026-27) & cycle month.', 'Global payroll state initialized in context'],
      ['Stage 2', 'UPLOAD REGISTER', 'Drag & drop Excel/CSV; fuzzy engine auto-maps 48 headers.', '48-column mapped master stored in Layer 1'],
      ['Stage 3', 'VALIDATE PAYROLL', 'Runs integrity equations, 50% basic rule & LOP checks.', 'Discrepancy flags & audit resolution center'],
      ['Stage 4', 'GENERATE ALL', 'One-click computation of PF, ESI, PT, and Section 192 TDS.', 'Statutory return lines & challan schedules'],
      ['Stage 5', 'RECONCILIATION', 'Compares uploaded client totals against audited derivations.', 'Side-by-side variance matrix & audit report'],
      ['Stage 6', 'DOWNLOAD PACKAGE', 'Final executive sign-off, bank disbursement & ZIP download.', 'Corporate NEFT CSV, ECR.txt & ZIP Package'],
    ],
    [16, 38, 72, 56],
    6.2
  );

  renderSubheading('Core Mathematical Verification Equations (Executed at Stage 3)');
  renderBullet('Gross Earnings Formula', 'Basic Salary + HRA + Allowances + Overtime + Bonuses == Gross Salary (to the exact paisa).');
  renderBullet('Deductions Formula', 'PF (12%) + ESI (0.75%) + PT + TDS + Voluntary PF + Other Deductions == Total Deductions.');
  renderBullet('Net Take-Home Formula', 'Net Salary == Gross Salary - Total Deductions (Protected by hard zero-floor check).');
  renderBullet('LOP Loss-of-Pay Formula', 'LOP Deduction == (Gross Salary / Month Working Days) * LOP Days.');
  renderBullet('Code on Wages 50% Rule', '(Basic Salary + DA) >= 50% of total Gross CTC. Surpluses deemed into statutory wage.');

  renderSubheading('Extended 9-Step Processing Wizard (Detailed Enterprise Track)');
  renderParagraph(
    'For complex enterprises with multiple branches, the system provides a 9-step wizard: 1. Scope & Period -> 2. Headcount Verification -> 3. Attendance Sync -> 4. Run Wage Engine -> 5. Run Validation -> 6. Review Salary -> 7. Salary Statement -> 8. Generate Bank File -> 9. Statutory Reports & Package Export.'
  );

  renderCallout(
    'AUTOMATED DISBURSEMENT READINESS CHECK',
    'Before reaching Stage 6 (Download Package), the system audits all 12 pre-disbursement criteria: zero negative net payouts, valid 10-digit PANs, 11-character IFSC codes, matched biometric attendance, and executive management sign-off.',
    'warning'
  );
}

// =============================================================================
// PAGE 4: SECTION 3 - CODEBASE ARCHITECTURE & DIRECTORY MAP
// =============================================================================
function renderPage4_Codebase() {
  doc.addPage();
  renderSectionHeader('3', 'Codebase Navigation & Architecture Map', 'File Structure');

  renderParagraph(
    'The project is structured into clear, decoupled TypeScript modules for the UI views, computation engines, seed data, and backend services:'
  );

  renderTable(
    ['Path / Directory', 'Role in Application', 'Key Files Located Inside'],
    [
      ['src/components/', 'User Interface views, modals & steppers', 'AppSidebar, LoginPortalView, EmployeePortalView, WorkflowStepper'],
      ['src/services/', 'TDS calculations & GenAI service layers', 'tdsCalculationService.ts, aiHRChatbotService.ts'],
      ['src/utils/', 'Mathematical calculation & export engines', 'pfEngine.ts, esiEngine.ts, ptEngine.ts, exportUtils.ts, leaveStorage.ts'],
      ['src/data/', 'Seed data, mock profiles & documentation', 'samplePayrollData.ts, sampleAccessControlData.ts, userManualData.ts'],
      ['src/types/', 'TypeScript type contracts & interfaces', 'payroll.ts, auth.ts, rosterBiometric.ts, accessControl.ts'],
      ['server.ts', 'Node.js Express backend & API endpoints', 'API routes: /api/tds/calculate, /api/health, /api/tds/config'],
      ['dist/', 'Production-ready build outputs', 'dist/index.html (client bundle) and dist/server.cjs (API bundle)'],
    ],
    [36, 58, 88],
    6.0
  );

  renderSubheading('Core Calculation Utilities Breakdown (src/utils/)');
  renderBullet('pfEngine.ts', 'Calculates EPF (12%), EPS (8.33% capped at Rs 2,083), EDLI (0.5%), and generates EPFO ECR #~# text files.');
  renderBullet('esiEngine.ts', 'Enforces statutory Rs 21,000 gross limit; calculates 0.75% employee & 3.25% employer contributions.');
  renderBullet('ptEngine.ts', 'Configures multi-state Professional Tax slabs (Karnataka, Maharashtra, Telangana, Delhi, etc.).');
  renderBullet('tdsCalculationService.ts', 'Implements Section 192 dual-regime tax forecasting, 87A rebate, cess, and marginal relief.');
  renderBullet('dashboardDiscrepancyEngine.ts', 'Detects salary anomalies and exports Corporate CMS NEFT/RTGS CSV batch files.');
  renderBullet('leaveStorage.ts', 'Local storage adapter managing annual, sick, and casual leave quotas, applications, and approvals.');
  renderBullet('exportUtils.ts', 'Exports client-side Excel files via SheetJS, zip packages via JSZip, and printable payslip PDFs.');

  renderSubheading('Backend Server & API Endpoints (server.ts)');
  renderBullet('GET /api/health', 'System health status and engine version telemetry.');
  renderBullet('GET & PUT /api/tds/config', 'Retrieves and updates active tax slab configurations and standard deduction rates.');
  renderBullet('POST /api/tds/calculate', 'Executes Section 192 monthly TDS calculations with complete audit trail notes.');

  renderCallout(
    'PRODUCTION COMPILATION INTEGRITY',
    'The codebase is verified with strict TypeScript compilation (tsc --noEmit: 0 errors). The frontend is bundled with Vite 6 into dist/index.html, and the server is bundled with esbuild into dist/server.cjs.',
    'info'
  );
}

// =============================================================================
// PAGE 5: SECTION 4 - ORGANIZATIONAL ROLES & WORK BREAKDOWN
// =============================================================================
function renderPage5_Roles() {
  doc.addPage();
  renderSectionHeader('4', 'Organizational Roles: Work & Functions of Each Person', 'Role Specifications');

  renderParagraph(
    'The platform implements strict Role-Based Access Control (RBAC). Dedicated dashboards and gated permissions are provided for five administrative personas, ensuring clear segregation of duties:'
  );

  // 5 Role Cards
  const roles = [
    {
      role: 'Managing Director & CEO',
      preset: 'MANAGEMENT_VIEW / ADMIN',
      color: COLORS.amber600,
      tasks: [
        'Strategic Payroll Oversight: High-level visibility into enterprise wage bills, headcount trends, and department distributions.',
        'Compliance Health Scorecard: Monitors compliance percentages across PF, ESI, PT, and TDS filing deadlines.',
        'Executive Disbursement Authorization: Grants final management sign-off before treasury initiates bank payout.',
      ],
    },
    {
      role: 'HR Super Administrator',
      preset: 'ADMIN (Full Control)',
      color: COLORS.rose600,
      tasks: [
        'Master Company Setup: Configures CIN, TAN, PAN, GSTIN, EPFO establishment code, and disbursement bank accounts.',
        'RBAC Delegation: Manages user accounts, delegates operational scopes (Attendance, Payroll, Statutory, Payslips).',
        'Session Impersonation: Tests the platform from the perspective of any HR specialist or employee to audit boundaries.',
      ],
    },
    {
      role: 'Payroll Executive / Specialist',
      preset: 'PAYROLL_EXEC',
      color: COLORS.sky600,
      tasks: [
        'Register Upload & Validation: Ingests client Excel registers, validates fuzzy column matches, and audits arithmetic.',
        'Discrepancy Remediation: Resolves negative net payouts, missing PAN flags, and LOP deduction mismatches.',
        'New Joinee Enrollment: Onboards mid-month joiners, computes 50% compliant basic salaries, and auto-generates CTC structures.',
      ],
    },
    {
      role: 'Attendance & Roster HR Specialist',
      preset: 'ATTENDANCE_HR',
      color: COLORS.emerald600,
      tasks: [
        'Shift Rule Management: Enforces Front-End fixed shifts (09:30-18:30) and Back-End flexible windows (08:00-20:00).',
        '6 Grace Instances Policy: Tracks late arrivals. The 7th late arrival triggers an automated 0.5 LOP salary deduction.',
        '48-Hour Saturday Off Tracking: Tracks cumulative Mon-Fri work hours; staff logging >= 48 hours earn paid Saturday off.',
        'Regularization Approvals: Reviews and sanctions employee attendance regularization requests for client on-duty visits.',
      ],
    },
    {
      role: 'Finance Auditor & Compliance Officer',
      preset: 'FINANCE_AUDITOR (Read-Only)',
      color: COLORS.slate700,
      tasks: [
        'Read-Only Statutory Audit: Audits salary registers without permission to modify cell values or tamper with calculations.',
        'Treasury Verification: Cross-checks Corporate NEFT batch payment totals against audited net salary figures.',
        'Challan Validation: Verifies that EPFO Accounts 1, 2, 10, 21, and 22 match the #~# ECR return summary before filing.',
      ],
    },
  ];

  roles.forEach((r) => {
    doc.setFillColor(COLORS.slate50[0], COLORS.slate50[1], COLORS.slate50[2]);
    doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
    doc.roundedRect(MARGIN_LEFT, y, CONTENT_WIDTH, 23.0, 1.8, 1.8, 'FD');

    // Left accent strip
    doc.setFillColor(r.color[0], r.color[1], r.color[2]);
    doc.rect(MARGIN_LEFT, y, 2.2, 23.0, 'F');

    // Title & Preset Badge
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
    doc.text(r.role, MARGIN_LEFT + 5.5, y + 5.2);

    doc.setFontSize(6.8);
    doc.setTextColor(r.color[0], r.color[1], r.color[2]);
    doc.text(`[${r.preset}]`, MARGIN_LEFT + doc.getTextWidth(r.role) + 8, y + 5.2);

    // Bullet tasks
    let taskY = y + 9.5;
    r.tasks.forEach((task: string) => {
      doc.setFillColor(r.color[0], r.color[1], r.color[2]);
      doc.circle(MARGIN_LEFT + 6.5, taskY - 0.8, 0.7, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.1);
      doc.setTextColor(COLORS.slate700[0], COLORS.slate700[1], COLORS.slate700[2]);
      const taskLines = doc.splitTextToSize(task, CONTENT_WIDTH - 12);
      doc.text(taskLines[0], MARGIN_LEFT + 9.5, taskY);
      taskY += 4.0;
    });

    y += 25.5;
  });

  y += 1.5;
  renderCallout(
    'STRICT ZERO PRIVILEGE ESCALATION',
    'Restricted users attempting to access unauthorized modules receive explicit permission denial prompts explaining the required RBAC scopes. Impersonation events and permission adjustments are logged in the immutable audit trail.',
    'info'
  );
}

// =============================================================================
// PAGE 6: SECTION 5 - DEDICATED EMPLOYEE SELF-SERVICE PORTAL GUIDE
// =============================================================================
function renderPage6_EmployeePortal() {
  doc.addPage();
  renderSectionHeader('5', 'Dedicated Employee Self-Service Portal Guide', 'Employee Manual');

  renderParagraph(
    'Every employee has private access to their personal Employee Self-Service Portal (EmployeePortalView.tsx). This portal allows employees to access their compensation, attendance, leaves, tax declarations, and HR assistance independently.'
  );

  renderSubheading('Comprehensive Inventory of the 12 Employee Self-Service Modules');

  const modules = [
    ['1. Home Overview', 'Summary card of current month take-home pay, working days, leave balance & quick actions.'],
    ['2. 360° Profile', 'Personal demographics, Date of Joining, designation, PAN, UAN, ESIC IP number & bank account.'],
    ['3. Salary Structure', 'Interactive earnings & deductions breakdown (Basic, HRA, Allowances, PF, ESI, PT, TDS).'],
    ['4. CTC Annual Statement', 'Cost-to-Company overview detailing employer retirement contributions & monthly take-home.'],
    ['5. Digital Payslips', 'Download official payslip PDFs with Indian number words and tamper-evident verification QR code.'],
    ['6. Attendance & Punches', 'Daily first-in, last-out timestamps, 60-min lunch deduction, grace marks used & Saturday off status.'],
    ['7. Attendance Regularization', 'Submit regularization requests for biometric hardware errors or external client assignments.'],
    ['8. Leave Management', 'Real-time Annual, Sick, and Casual leave balances; submit requests, track supervisor approvals.'],
    ['9. PF Passbook & UAN', 'Details monthly 12% employee PF savings and employer pension (EPS 8.33%) & EPF (3.67%) allocations.'],
    ['10. ESIC Health Card', 'Medical benefit eligibility, IP number, and dispensary details for employees earning <= Rs 21,000.'],
    ['11. AI HR Policy Assistant', 'Instant AI assistance citing company policies on leave, maternity, travel claims, and POSH rules.'],
    ['12. Support & Helpdesk', 'Lodge formalized payroll or attendance grievance tickets with SLA tracking and admin resolution.'],
  ];

  renderTable(
    ['Module Name', 'Core Employee Capability & Actions Available'],
    modules,
    [54, 128],
    5.6
  );

  renderSubheading('Step-by-Step Instructions for Frequent Employee Tasks');
  renderBullet('How to Download Payslip', 'Navigate to "Digital Payslips" -> Select Month & Year -> Click "Download Payslip PDF" (Includes QR code).');
  renderBullet('How to Apply for Leave', 'Navigate to "Leave Management" -> Click "Apply for Leave" -> Select Leave Type & Dates -> Submit for Approval.');
  renderBullet('How to Request Attendance Regularization', 'Navigate to "Attendance Regularization" -> Select date with missing punch -> Enter reason -> Submit.');
  renderBullet('How to Check Saturday Off Status', 'Navigate to "Attendance & Punches" -> Check weekly cumulative hours. >= 48 hours earns Paid Saturday Off.');

  renderCallout(
    'DATA PRIVACY & STRICT ISOLATION',
    'Employee sessions are cryptographically restricted to their personal Employee_Code. An employee can never access other employees\' records or administrative configuration tabs.',
    'warning'
  );
}

// =============================================================================
// PAGE 7: SECTION 6 - STATUTORY FORMULAS & TROUBLESHOOTING
// =============================================================================
function renderPage7_StatutoryAndTroubleshooting() {
  doc.addPage();
  renderSectionHeader('6', 'Statutory Formulas Cheat Sheet & Troubleshooting', 'Regulatory Reference');

  renderParagraph(
    'Quick-reference guide to Indian statutory calculation equations, contribution thresholds, and resolution steps for common payroll audit discrepancies:'
  );

  renderTable(
    ['Statutory Component', 'Statutory Rule / Mathematical Formula', 'Statutory Wage Cap / Threshold'],
    [
      ['EPF Employee Share', '12% of (Basic Salary + Deemed Wages)', 'Capped at Rs 3,000/month (Rs 25,000 ceiling)'],
      ['EPF Employer Share', '3.67% directed to EPF Account 01', 'Calculated on EPF Wages (Max Rs 918/month)'],
      ['EPS Pension Share', '8.33% directed to Pension Fund Acc 10', 'Capped strictly at Rs 2,083/month'],
      ['EDLI & Admin Charges', '0.50% EDLI (Acc 21) + 0.50% Admin (Acc 02)', 'Capped at statutory ceiling (Rs 125 each)'],
      ['ESIC Employee', '0.75% of Gross Wages (rounded up to next Re)', 'Applies only if Gross <= Rs 21,000/month'],
      ['ESIC Employer', '3.25% of Gross Wages (rounded up to next Re)', 'Total monthly remittance = 4.00% of Gross'],
      ['Professional Tax (KA)', 'Rs 200/month if Gross >= Rs 25,000', 'Gross < Rs 25,000 is Nil (Exempt)'],
      ['Professional Tax (MH)', 'Rs 200/month (Feb: Rs 300) if Gross > 10,000', 'Rs 175/month if Gross between 7,501 - 10,000'],
      ['Section 192 TDS (New)', 'Revised Slabs (Budget 2025/26) + 4% Cess', 'Full 87A rebate if Taxable Income <= 12 Lakhs'],
      ['Section 206AA Non-PAN', 'Penal flat deduction at 20%', 'Triggered automatically if PAN is missing/invalid'],
    ],
    [38, 76, 68],
    5.6
  );

  renderSubheading('Troubleshooting Common Payroll Discrepancies');
  renderBullet(
    'Discrepancy: "Negative Net Salary Detected"',
    'Occurs when LOP or deductions exceed gross pay. Resolution: Review LOP days or defer loan deduction in the Discrepancy Action Center.'
  );
  renderBullet(
    'Discrepancy: "Missing or Invalid PAN Format"',
    'Regex check ([A-Z]{5}[0-9]{4}[A-Z]{1}) failed. Section 206AA penal 20% tax is automatically held until corrected in the employee master.'
  );
  renderBullet(
    'Discrepancy: "7th Grace Mark Exceeded in Front-End Shift"',
    'Front-End staff are permitted 6 late arrivals per month. The 7th instance triggers an automated 0.5 LOP salary deduction in attendance sync.'
  );
  renderBullet(
    'Discrepancy: "Back-End Weekly Work Shortfall (< 48 Hours)"',
    'Back-End staff must log >= 48 hours Mon-Fri to earn Saturday off. Staff with shortfalls must either punch on Saturday or apply for leave.'
  );
  renderBullet(
    'Discrepancy: "Bank IFSC Code Length != 11 Characters"',
    'NEFT batch export rejects invalid IFSC strings. Update the bank branch IFSC in the Employee Master before generating the NEFT file.'
  );

  y += 2.0;
  renderCallout(
    'FINAL RELEASE SIGN-OFF CHECKLIST',
    'Before executing Stage 6 (Download Package), verify that: 1. All discrepancies are resolved; 2. ECR text return matches EPFO Account total; 3. Corporate NEFT total matches audited net salary; 4. Management authorization is signed.',
    'success'
  );
}

// -----------------------------------------------------------------------------
// FOOTERS AND RUNNING HEADERS ACROSS ALL PAGES
// -----------------------------------------------------------------------------
function drawAllPageDecorations() {
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);

    // Skip running header on cover page (Page 1)
    if (p > 1) {
      doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
      doc.setLineWidth(0.3);
      doc.line(MARGIN_LEFT, 11.5, PAGE_WIDTH - MARGIN_RIGHT, 11.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(COLORS.slate500[0], COLORS.slate500[1], COLORS.slate500[2]);
      doc.text('PAYROLL REGISTER MASTER PROCESSOR & HRMS ENTERPRISE PLATFORM', MARGIN_LEFT, 9.5);
      doc.text('ENTERPRISE USER MANUAL & SPECIFICATIONS', PAGE_WIDTH - MARGIN_RIGHT, 9.5, { align: 'right' });
    }

    // Running footer on all pages
    doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
    doc.setLineWidth(0.3);
    doc.line(MARGIN_LEFT, PAGE_HEIGHT - 11.5, PAGE_WIDTH - MARGIN_RIGHT, PAGE_HEIGHT - 11.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(COLORS.slate500[0], COLORS.slate500[1], COLORS.slate500[2]);
    doc.text('NexGen Technologies India Pvt Ltd © 2026-27 | Indian Payroll & Statutory Compliance System', MARGIN_LEFT, PAGE_HEIGHT - 7.5);
    doc.text(`Page ${p} of ${totalPages}`, PAGE_WIDTH - MARGIN_RIGHT, PAGE_HEIGHT - 7.5, { align: 'right' });
  }
}

// -----------------------------------------------------------------------------
// EXECUTE GENERATION
// -----------------------------------------------------------------------------
console.log('Generating structured 7-page enterprise documentation PDF...');

renderPage1_Cover();
renderPage2_Architecture();
renderPage3_Workflow();
renderPage4_Codebase();
renderPage5_Roles();
renderPage6_EmployeePortal();
renderPage7_StatutoryAndTroubleshooting();

drawAllPageDecorations();

const pdfBytes = doc.output('arraybuffer');
fs.writeFileSync(OUTPUT_PDF_PATH, Buffer.from(pdfBytes));

console.log(`\n=========================================================`);
console.log(` SUCCESS: 7-Page Dedicated Section PDF Generated!`);
console.log(` Path: ${OUTPUT_PDF_PATH}`);
console.log(` Total Dedicated Pages: ${doc.getNumberOfPages()}`);
console.log(` File Size: ${Math.round(pdfBytes.byteLength / 1024)} KB`);
console.log(`=========================================================\n`);
