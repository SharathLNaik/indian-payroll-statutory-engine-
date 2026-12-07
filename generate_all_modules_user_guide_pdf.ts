import { jsPDF } from 'jspdf';
import fs from 'fs';
import path from 'path';

// Output PDF path
const OUTPUT_PDF_PATH = path.resolve('PAYROLL_MASTER_ALL_MODULES_USER_GUIDE.pdf');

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
  indigo600: [79, 70, 229],     // #4F46E5 Indigo 600
  indigo50: [238, 242, 255],    // Indigo 50
  purple600: [147, 51, 234],    // #9333EA Purple 600
  purple50: [250, 245, 255],    // Purple 50
  rose600: [225, 29, 72],       // #E11D48 Rose 600
  rose50: [255, 241, 242],      // Rose 50
  white: [255, 255, 255],
};

function renderPageHeader(title: string, category: string, moduleNum?: string) {
  y = MARGIN_TOP;

  // Category Pill
  doc.setFillColor(COLORS.sky100[0], COLORS.sky100[1], COLORS.sky100[2]);
  doc.roundedRect(MARGIN_LEFT, y, 52, 5.2, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.0);
  doc.setTextColor(COLORS.sky700[0], COLORS.sky700[1], COLORS.sky700[2]);
  doc.text(category.toUpperCase(), MARGIN_LEFT + 3.0, y + 3.6);

  y += 7.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  const fullTitle = moduleNum ? `${moduleNum}. ${title}` : title;
  doc.text(fullTitle, MARGIN_LEFT, y);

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
  doc.setFontSize(8.2);
  doc.setTextColor(COLORS.slate700[0], COLORS.slate700[1], COLORS.slate700[2]);
  const lines = doc.splitTextToSize(text, CONTENT_WIDTH);
  lines.forEach((l: string) => {
    doc.text(l, MARGIN_LEFT, y);
    y += 3.8;
  });
  y += spaceAfter;
}

function renderSubheading(title: string, spaceBefore = 2.0) {
  y += spaceBefore;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(COLORS.slate800[0], COLORS.slate800[1], COLORS.slate800[2]);
  doc.text(title, MARGIN_LEFT, y);
  y += 4.5;
}

function renderBullet(title: string, desc: string, indent = 0) {
  const bulletX = MARGIN_LEFT + indent;
  doc.setFillColor(COLORS.sky600[0], COLORS.sky600[1], COLORS.sky600[2]);
  doc.circle(bulletX + 1.8, y - 0.9, 0.8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.text(title, bulletX + 4.5, y);

  const titleW = doc.getTextWidth(title);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(COLORS.slate700[0], COLORS.slate700[1], COLORS.slate700[2]);

  const descLines = doc.splitTextToSize(`: ${desc}`, CONTENT_WIDTH - (indent + 4.5 + titleW));
  if (descLines.length === 1) {
    doc.text(`: ${desc}`, bulletX + 4.5 + titleW, y);
    y += 3.8;
  } else {
    const fullDescLines = doc.splitTextToSize(desc, CONTENT_WIDTH - (indent + 4.5));
    doc.text(`: ${fullDescLines[0]}`, bulletX + 4.5 + titleW, y);
    y += 3.5;
    for (let i = 1; i < fullDescLines.length; i++) {
      doc.text(fullDescLines[i], bulletX + 4.5, y);
      y += 3.5;
    }
    y += 0.8;
  }
}

function renderCallout(title: string, text: string, type: 'info' | 'success' | 'warning' = 'info') {
  const lines = doc.splitTextToSize(text, CONTENT_WIDTH - 14);
  const boxHeight = lines.length * 3.5 + 9.5;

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

  doc.setFillColor(bar[0], bar[1], bar[2]);
  doc.rect(MARGIN_LEFT, y, 2.2, boxHeight, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(titleCol[0], titleCol[1], titleCol[2]);
  doc.text(title.toUpperCase(), MARGIN_LEFT + 5.5, y + 4.6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(COLORS.slate700[0], COLORS.slate700[1], COLORS.slate700[2]);
  let textY = y + 8.2;
  lines.forEach((l: string) => {
    doc.text(l, MARGIN_LEFT + 5.5, textY);
    textY += 3.5;
  });

  y += boxHeight + 3.0;
}

function renderTable(headers: string[], rows: string[][], colWidths: number[], rowHeight = 5.4) {
  doc.setFillColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.rect(MARGIN_LEFT, y, CONTENT_WIDTH, 6.0, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.0);
  doc.setTextColor(255, 255, 255);

  let curX = MARGIN_LEFT;
  headers.forEach((h, i) => {
    doc.text(h, curX + 2, y + 4.2);
    curX += colWidths[i];
  });
  y += 6.0;

  rows.forEach((row, rIdx) => {
    doc.setFillColor(rIdx % 2 === 0 ? 255 : 248, rIdx % 2 === 0 ? 255 : 250, rIdx % 2 === 0 ? 255 : 252);
    doc.rect(MARGIN_LEFT, y, CONTENT_WIDTH, rowHeight, 'F');

    doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
    doc.setLineWidth(0.2);
    doc.line(MARGIN_LEFT, y + rowHeight, MARGIN_LEFT + CONTENT_WIDTH, y + rowHeight);

    doc.setFontSize(6.8);
    doc.setTextColor(COLORS.slate800[0], COLORS.slate800[1], COLORS.slate800[2]);

    let cellX = MARGIN_LEFT;
    row.forEach((cell, cIdx) => {
      if (cIdx === 0) doc.setFont('helvetica', 'bold');
      else doc.setFont('helvetica', 'normal');

      const truncated = doc.splitTextToSize(cell, colWidths[cIdx] - 3.0)[0] || '';
      doc.text(truncated, cellX + 2, y + (rowHeight - 1.6));
      cellX += colWidths[cIdx];
    });
    y += rowHeight;
  });

  y += 2.8;
}

function renderStepItem(stepNum: string, title: string, instructions: string, actionBadge?: string) {
  doc.setFillColor(COLORS.slate50[0], COLORS.slate50[1], COLORS.slate50[2]);
  doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
  
  const textLines = doc.splitTextToSize(instructions, CONTENT_WIDTH - 28);
  const itemH = Math.max(11, textLines.length * 3.6 + (actionBadge ? 9.5 : 5.5));
  
  doc.roundedRect(MARGIN_LEFT, y, CONTENT_WIDTH, itemH, 1.8, 1.8, 'FD');

  doc.setFillColor(COLORS.sky600[0], COLORS.sky600[1], COLORS.sky600[2]);
  doc.roundedRect(MARGIN_LEFT + 2.5, y + 2.2, 16, 5.0, 1.2, 1.2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(255, 255, 255);
  doc.text(stepNum, MARGIN_LEFT + 3.8, y + 5.7);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.0);
  doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.text(title, MARGIN_LEFT + 20, y + 5.7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(COLORS.slate700[0], COLORS.slate700[1], COLORS.slate700[2]);
  let lineY = y + 9.5;
  textLines.forEach((l: string) => {
    doc.text(l, MARGIN_LEFT + 20, lineY);
    lineY += 3.5;
  });

  if (actionBadge) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(COLORS.emerald600[0], COLORS.emerald600[1], COLORS.emerald600[2]);
    doc.text(`Action: ${actionBadge}`, MARGIN_LEFT + 20, lineY + 0.5);
  }

  y += itemH + 2.2;
}

// -----------------------------------------------------------------------------
// ALL 16 PAGES DEFINITION
// -----------------------------------------------------------------------------

// =============================================================================
// PAGE 1: COVER & ALL-MODULE MASTER INDEX
// =============================================================================
function renderP1_CoverAndIndex() {
  doc.setFillColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.rect(0, 0, PAGE_WIDTH, 65, 'F');

  doc.setFillColor(COLORS.sky600[0], COLORS.sky600[1], COLORS.sky600[2]);
  doc.rect(0, 65, PAGE_WIDTH, 3.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('PAYROLL & HRMS ENTERPRISE PLATFORM', MARGIN_LEFT, 26);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(186, 230, 253);
  doc.text('Complete Master Encyclopedia: All 21 Modules, Subsystems & Modals', MARGIN_LEFT, 35);

  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Comprehensive Operational Manual for Every Tab, Feature, Calculation Engine & Screen', MARGIN_LEFT, 46);

  y = 78;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.text('COMPLETE MASTER INDEX: EVERY MODULE IN THIS SYSTEM', MARGIN_LEFT, y);

  const allModulesIndex = [
    ['P.2', 'Mod 1', 'Control Dashboard & Executive KPI Overview'],
    ['P.3', 'Mod 2', 'Management BI Analytics & Executive Boardroom'],
    ['P.4', 'Mod 3 & 4', '5-Year Payroll Archive (JSON DB) & HR 9-Box PMS Matrix'],
    ['P.5', 'Mod 5 & 6', 'Master Register Upload, Smart Mapping & 50% Wage Simulator'],
    ['P.6', 'Mod 7', 'Time Management, Biometric Punches & GPS Geotagging'],
    ['P.7', 'Mod 8', 'Gross Earnings Validation & Discrepancy Action Center'],
    ['P.8', 'Mod 9 & 10', 'Recruitment & ATS Pipeline + Company Hub (Policies & Notices)'],
    ['P.9', 'Mod 11 & 12', 'New Joinee Master Enrollment & Employee CTC Master'],
    ['P.10', 'Mod 13', 'Admin Access Control, RBAC Delegation & Heatmap'],
    ['P.11', 'Mod 14 & 15', 'Statutory PF (EPFO ECR) & ESI Calculation Modules'],
    ['P.12', 'Mod 16 & 17', 'Statutory Professional Tax (PT) & Section 192 TDS Modules'],
    ['P.13', 'Mod 18 & 19', 'Department Cost Centers & Period Reconciliation Engine'],
    ['P.14', 'Mod 20 & 21', 'Centralized Reports Center, NEFT Payment File & Master ZIP'],
    ['P.15', 'Special', 'Dedicated Employee Self-Service Portal Guide (All 12 Modules)'],
    ['P.16', 'Modals', 'Specialized Modals, Keyboard Shortcuts & Master FAQ'],
  ];

  y += 5.0;
  allModulesIndex.forEach(([p, mod, title], idx) => {
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.rect(MARGIN_LEFT, y, CONTENT_WIDTH, 8.2, 'F');
    doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
    doc.line(MARGIN_LEFT, y + 8.2, MARGIN_LEFT + CONTENT_WIDTH, y + 8.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(COLORS.sky700[0], COLORS.sky700[1], COLORS.sky700[2]);
    doc.text(p, MARGIN_LEFT + 3.0, y + 5.5);

    doc.setTextColor(COLORS.slate600[0], COLORS.slate600[1], COLORS.slate600[2]);
    doc.text(mod, MARGIN_LEFT + 18, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
    doc.text(title, MARGIN_LEFT + 42, y + 5.5);
    y += 8.2;
  });

  y = 216;
  renderCallout(
    'TOTAL SYSTEM TRANSPARENCY GUARANTEE',
    'Every single screen, tab, modal, and calculation engine in this application is documented in this 16-page guide. You will find exact instructions on how to operate each module, what buttons to click, and what regulatory standards govern each feature.',
    'info'
  );
}

// =============================================================================
// PAGE 2: MODULE 1 - CONTROL DASHBOARD & EXECUTIVE KPI OVERVIEW
// =============================================================================
function renderP2_Dashboard() {
  doc.addPage();
  renderPageHeader('Control Dashboard & Executive KPI Overview', 'Core Operations', 'Module 1');

  renderParagraph(
    'The Control Dashboard (DashboardView.tsx) is the mission control center of the payroll processor. It provides real-time visibility into overall payroll health, gross payouts, and mathematical reconciliation metrics.'
  );

  renderSubheading('Key Metric Cards & Real-Time Telemetry');
  renderBullet('Total Headcount Card', 'Displays active employee headcount in the current pay cycle, categorized by permanent staff and probationers.');
  renderBullet('Gross Payout Metric', 'Total gross salary liability computed across all active employees, updated dynamically with shift and overtime data.');
  renderBullet('Total Deductions Metric', 'Sum of all statutory deductions (PF, ESI, PT, TDS) plus non-statutory deductions (VPF, loan recoveries).');
  renderBullet('Net Salary Disbursement', 'Total net salary to be transferred via Corporate Bank NEFT/RTGS batch files.');
  renderBullet('Reconciliation Health Badge', 'Color-coded indicator showing zero mathematical discrepancy status or active warning flags.');

  renderSubheading('Interactive Controls on the Control Dashboard');
  renderStepItem('STEP 1', 'Quick Financial Period Filter', 'Change active Financial Year and month to instantly load historical or forward-projected cycles.', 'Top Month Selector');
  renderStepItem('STEP 2', '1-Click Update Recalculation', 'Click the green "1-Click Update" button to synchronize new punches, LOP adjustments, or tax profiles.', 'Header Quick Action');
  renderStepItem('STEP 3', 'Discrepancy Quick Alert Tray', 'Click on any amber or red discrepancy badge to jump directly to the flagged employee row.', 'Dashboard Alert Banner');

  renderSubheading('Embedded Quick Navigation Tiles');
  renderParagraph(
    'From the Control Dashboard, users can jump directly into Master Upload, Roster Labour Code, Gross & Deductions, Statutory PF/ESI/PT, and the Centralized Reports Center without going through nested sub-menus.'
  );

  renderCallout(
    'REAL-TIME STATE SYNCHRONIZATION',
    'The Control Dashboard listens to all local storage and database changes. When a new joinee is enrolled or a leave is approved, dashboard metrics update immediately without requiring a full page refresh.',
    'success'
  );
}

// =============================================================================
// PAGE 3: MODULE 2 - MANAGEMENT BI ANALYTICS & EXECUTIVE BOARDROOM
// =============================================================================
function renderP3_ManagementBI() {
  doc.addPage();
  renderPageHeader('Management BI Analytics & Executive Boardroom', 'Executive Intelligence', 'Module 2');

  renderParagraph(
    'The Management BI & Analytics Module (ManagementBIModule.tsx & ExecutiveBoardroomModal.tsx) provides high-level executives, CFOs, and Managing Directors with multi-dimensional financial intelligence and headcount analytics.'
  );

  renderSubheading('The 6 Core Executive BI Modules');
  renderTable(
    ['BI Module Name', 'Strategic Purpose & Analytical Scope', 'Key Charts & Visuals'],
    [
      ['1. Executive KPI Summary', 'Enterprise wage bill, average salary, and overtime cost trends.', 'Total Gross, Net Take-Home, Variance %'],
      ['2. Department Cost Center', 'Headcount distribution and gross salary share by department.', 'Interactive Pie & Horizontal Bar Charts'],
      ['3. Statutory Compliance Health', 'Real-time tracking of PF, ESI, PT, and TDS filing health.', 'Statutory Gauge & Filing Schedule Heatmap'],
      ['4. Headcount & Turnover', 'Monthly joiner vs leaver ratios, attrition rate, and tenure.', 'Time-series Headcount Trend Lines'],
      ['5. Salary Band Distribution', 'Distribution of staff across CTC slabs (<3L, 3-6L, 6-12L, >12L).', 'Band Histograms & Wage Ratio Metrics'],
      ['6. Shift & Overtime Impact', 'Financial cost of night shift allowances and overtime pay.', 'Department Overtime Burden Bar Graphs'],
    ],
    [40, 78, 64],
    5.4
  );

  renderSubheading('Executive Boardroom View & Board Meeting Exports');
  renderBullet('One-Click Boardroom PDF Export', 'Generates an executive-ready, high-resolution PDF presentation summarizing enterprise payroll for board meetings.');
  renderBullet('Department Budget Variance', 'Compares budgeted payroll allocation against actual gross expenditure with variance alerts.');
  renderBullet('Executive Authorization Sign-off', 'Empowers the Managing Director to digitally sign off on the monthly payroll release.');

  renderCallout(
    'BOARD-LEVEL ACCESS SECURITY',
    'The Executive Boardroom view is restricted to MANAGEMENT_VIEW and ADMIN roles. Individual employee personal sensitive records are summarized into departmental totals to protect employee privacy.',
    'info'
  );
}

// =============================================================================
// PAGE 4: MODULES 3 & 4 - 5-YEAR ARCHIVE & HR 9-BOX PMS MATRIX
// =============================================================================
function renderP4_ArchiveAndHRMatrix() {
  doc.addPage();
  renderPageHeader('5-Year Payroll Archive & HR 9-Box PMS Matrix', 'Historical DB & PMS', 'Modules 3 & 4');

  renderSubheading('Module 3: 5-Year Historical Payroll Archive (PayrollArchiveModule.tsx)');
  renderParagraph(
    'The 5-Year Archive acts as an in-memory JSON database storing up to 60 historical monthly payroll runs for longitudinal auditing, statutory compliance inspections, and multi-year trend analysis.'
  );
  renderBullet('Historical Cycle Exploration', 'Select any past month/year (e.g. October 2024) to inspect exact payslips, gross registers, and statutory challans.');
  renderBullet('Longitudinal Comparison', 'Generates 12-month and 36-month trend lines showing wage inflation, headcount expansion, and statutory growth.');
  renderBullet('Immutable Historical Locking', 'Archived cycles are cryptographically frozen. Historical numbers cannot be accidentally overwritten.');

  renderSubheading('Module 4: HR 9-Box Performance & PMS Matrix (HRMatrixView.tsx)');
  renderParagraph(
    'The HR 9-Box Matrix maps performance evaluation scores against employee potential to govern annual increments, bonuses, and Performance Management System (PMS) salary multipliers.'
  );
  renderTable(
    ['PMS Factor Slabs', 'Evaluation Classification', 'Bonus / Variable Multiplier Applied'],
    [
      ['PMS Factor 1.50', 'Top Star / High Potential', '150% of targeted performance incentive + rapid track promotion'],
      ['PMS Factor 1.25', 'Exceeds Expectations', '125% incentive payout with merit wage increment'],
      ['PMS Factor 1.00', 'Meets Expectations', '100% standard baseline incentive payout'],
      ['PMS Factor 0.80', 'Needs Minor Guidance', '80% incentive payout with structured coaching plan'],
      ['PMS Factor 0.50', 'Performance Improvement (PIP)', '50% incentive payout; mandatory 90-day review period'],
    ],
    [34, 52, 96],
    5.2
  );

  renderBullet('Instant Register Integration', 'Adjusting PMS ratings directly updates the PERFORMANCE__SERVICE_QUALITY variable pay column in the Master Register.');

  renderCallout(
    'AUTOMATED RE-CALCULATION',
    'When PMS factors are adjusted in the HR Matrix, click "1-Click Update" to automatically re-compute incremental Section 192 TDS on variable pay.',
    'success'
  );
}

// =============================================================================
// PAGE 5: MODULES 5 & 6 - MASTER UPLOAD & 50% WAGE SIMULATOR
// =============================================================================
function renderP5_UploadAndWageCode() {
  doc.addPage();
  renderPageHeader('Master Upload, Column Mapping & 50% Wage Code', 'Ingestion & Wages', 'Modules 5 & 6');

  renderSubheading('Module 5: Master Register Upload & Smart Fuzzy Auto-Mapping');
  renderParagraph(
    'The Master Upload module (UploadView.tsx & ColumnMappingModal.tsx) ingests client spreadsheets with zero data loss, utilizing an intelligent fuzzy recognition engine.'
  );
  renderStepItem('STEP 1', 'Upload Spreadsheet', 'Drag & drop any .xlsx or .csv payroll spreadsheet into the dropzone, or click "Template .xlsx" to download our standard template.', 'Upload Dropzone');
  renderStepItem('STEP 2', 'Smart Fuzzy Auto-Mapping', 'The engine matches client headers to standard schema (e.g. "Emp Code", "Staff ID" -> Employee_Code; "Basic", "Basic Pay" -> BASIC_SALARY).', 'Mapping Modal');
  renderStepItem('STEP 3', 'Save Mapping Memory', 'Confirm the mapping. The platform remembers custom column mappings in browser storage for future months.', 'Confirm Button');

  renderSubheading('Module 6: Roster & Code on Wages 2019 (50% Basic Rule Simulator)');
  renderParagraph(
    'The Indian Code on Wages mandates that Basic Salary + DA must equal at least 50% of monthly CTC. Allowances cannot exceed 50% in aggregate. Any surplus is categorized as "Deemed Wages".'
  );
  renderTable(
    ['Wage Component', 'Statutory Cap / Rule', 'Impact on Employee Retirement Savings'],
    [
      ['Basic Salary + DA', 'Must equal >= 50% of total Gross CTC', 'Sets the base for EPF, Gratuity, and Leave Encashment'],
      ['Excluded Allowances', 'HRA, Special, Medical capped at <= 50%', 'Exempt from statutory deduction only up to the 50% cap'],
      ['Deemed Wage Surplus', 'Surplus = Total Allowances - (0.50 * Gross)', 'Surplus is treated as Basic for EPF & Gratuity calculation'],
    ],
    [38, 64, 80],
    5.4
  );

  renderBullet('Interactive Salary Simulator', 'Navigate to the Roster & Labour Code tab, enter any monthly CTC, and watch the simulator generate a compliant 50% Basic breakdown.');

  renderCallout(
    'RETENTION OF ORIGINAL FILE',
    'The uploaded file is stored in Layer 1 (Immutable Raw Storage). If you adjust column mappings, you can re-derive the entire register without re-uploading.',
    'info'
  );
}

// =============================================================================
// PAGE 6: MODULE 7 - TIME MANAGEMENT & GPS GEOTAGGING
// =============================================================================
function renderP6_TimeManagementAndGeoTag() {
  doc.addPage();
  renderPageHeader('Time Management, Attendance & GPS Geotagging', 'Attendance Engine', 'Module 7');

  renderParagraph(
    'The Time Management module (TimeManagementView.tsx & GeoTagDashboard.tsx) processes raw biometric punch logs, pairs arrival/departure timestamps, tracks grace marks, and enforces geofenced GPS punches.'
  );

  renderSubheading('1. Dual-Roster Shift Rules');
  renderBullet('Front-End Fixed Shifts (09:30 - 18:30)', '6 grace instances allowed (up to 09:45 AM). The 7th late arrival automatically applies 0.5 Loss-of-Pay (LOP).');
  renderBullet('Back-End Flexible Window (08:00 - 20:00)', '9-hour daily requirement (8h work + 60m lunch auto-deducted). Must log >= 48 hours Mon-Fri to earn Paid Saturday Off.');

  renderSubheading('2. GPS Geotagged Attendance & Haversine Distance Engine');
  renderParagraph(
    'For field staff and hybrid employees, the system verifies GPS punch coordinates against corporate branch offices using the Haversine spherical distance formula:'
  );
  renderTable(
    ['Corporate Branch Office', 'GPS Coordinates (Lat / Long)', 'Geofence Radius', 'Maps Verification Link'],
    [
      ['Bengaluru Tech HQ', '12.9279° N, 77.6908° E', '200 meters', 'Embedded Google Maps Place URI'],
      ['Mumbai Financial Centre', '19.0664° N, 72.8687° E', '250 meters', 'Bandra Kurla Complex Branch'],
      ['Gurugram Corporate Towers', '28.4947° N, 77.0887° E', '200 meters', 'DLF Cyber City Branch'],
      ['Hyderabad Cyber Gateway', '17.4483° N, 78.3742° E', '200 meters', 'HITEC City Phase II Branch'],
    ],
    [46, 48, 28, 60],
    5.2
  );

  renderSubheading('3. Attendance Regularization Approval Flow');
  renderParagraph(
    'Employees with missed punches or outdoor client visits submit regularization requests. Attendance HR reviews the timestamp, check-in rationale, and approves/rejects with a single click, instantly updating payroll days.'
  );

  renderCallout(
    'AUTOMATED NCP DAYS FOR EPFO',
    'Any unapproved absence or penal LOP automatically converts into Non-Contributory Period (NCP) Days for the EPFO ECR return text file.',
    'warning'
  );
}

// =============================================================================
// PAGE 7: MODULE 8 - VALIDATION VIEW & DISCREPANCY ACTION CENTER
// =============================================================================
function renderP7_ValidationAndDiscrepancies() {
  doc.addPage();
  renderPageHeader('Gross Validation & Discrepancy Action Center', 'Audit & Anomaly', 'Module 8');

  renderParagraph(
    'The Validation module (ValidationView.tsx & DiscrepancyActionCenter.tsx) performs row-by-row mathematical cross-verification across 100% of employees before payroll release.'
  );

  renderSubheading('Automated Audit Checks & Math Integrity Rules');
  renderBullet('Gross Salary Equation', 'Basic Salary + HRA + Allowances + Overtime + Bonuses must equal Gross Salary to the exact paisa.');
  renderBullet('Total Deductions Equation', 'PF + ESI + PT + TDS + Voluntary PF + Other Deductions must equal Total Deductions.');
  renderBullet('Net Take-Home Equation', 'Net Salary must equal Gross Salary minus Total Deductions (protected by hard zero-floor check).');
  renderBullet('LOP Loss-of-Pay Math', 'LOP Deduction must strictly equal: (Gross Salary / Month Working Days) * LOP Days.');

  renderSubheading('Discrepancy Severity Tiers & Remediation Actions');
  renderTable(
    ['Severity Tier', 'Visual Indicator', 'Trigger Condition', 'Required Remediation Action'],
    [
      ['CRITICAL ERROR', 'Rose Red Badge', 'Negative Net Salary, invalid IFSC, or Gross != sum of earnings.', 'Immediate correction required; blocks bank file export.'],
      ['WARNING FLAG', 'Amber Yellow Badge', 'Missing PAN, LOP rounding variance, or 7th grace mark used.', 'Review in Discrepancy Action Center; apply resolution.'],
      ['MATCHED / CLEAN', 'Emerald Green Badge', '100% mathematically reconciled across earnings and deductions.', 'Zero action required; ready for disbursement.'],
    ],
    [32, 34, 58, 58],
    5.4
  );

  renderSubheading('The Discrepancy Action Center');
  renderParagraph(
    'The Discrepancy Action Center groups all flagged records into actionable categories (PAN Flags, LOP Mismatches, Negative Payouts). HR can apply one-click batch fixes (e.g. defer loan installment, apply Section 206AA 20% tax, or recalibrate LOP).'
  );

  renderCallout(
    'DISBURSEMENT SAFETY GATE',
    'The system will not allow final Stage 6 export of the bank NEFT file while any "Critical Error" row remains unresolved in the Discrepancy Action Center.',
    'warning'
  );
}

// =============================================================================
// PAGE 8: MODULES 9 & 10 - RECRUITMENT ATS & COMPANY HUB
// =============================================================================
function renderP8_RecruitmentAndCompanyHub() {
  doc.addPage();
  renderPageHeader('Recruitment & ATS + Company Hub (Notices & Policies)', 'Talent & Policies', 'Modules 9 & 10');

  renderSubheading('Module 9: Recruitment & Applicant Tracking System (RecruitmentModelView.tsx)');
  renderParagraph(
    'The Recruitment & ATS module manages the corporate hiring pipeline, tracking candidates from job requisition and initial screening to technical evaluation, compensation modeling, and offer letter generation.'
  );
  renderTable(
    ['Recruitment Stage', 'Candidate Status & Actions', 'HR & Hiring Manager Actions'],
    [
      ['1. Requisition & Sourcing', 'Open vacancy, job descriptions, sourcing channels.', 'Post requisitions, set department hiring budget.'],
      ['2. Screening & Shortlisting', 'Resume parsing, initial screening, skill tagging.', 'Review applicant credentials, schedule interview.'],
      ['3. Technical Interviews', 'Panel interviews, coding assessments, scorecards.', 'Submit interview feedback, assign hiring rating.'],
      ['4. CTC Proposal & Offer', '50% Basic salary structuring, take-home simulation.', 'Generate official digital offer letter & annexure.'],
      ['5. Onboarding Handoff', 'Candidate accepted; auto-transferred to Joinee Master.', 'Single-click handoff to active payroll register.'],
    ],
    [38, 72, 72],
    5.2
  );

  renderSubheading('Module 10: Company Hub (Notices, Handbook & Policies)');
  renderParagraph(
    'The Company Hub (CompanyHubHRView.tsx) serves as the centralized corporate intranet for distributing official executive announcements, HR policies, and holiday calendars.'
  );
  renderBullet('Corporate Notices Board', 'Publishes executive announcements, payroll release alerts, town hall schedules, and festive greetings.');
  renderBullet('HR Policy Repository', 'Hosts the Employee Handbook, Code of Conduct, POSH Policy, Travel Claim Guidelines, and Medical Insurance schemes.');
  renderBullet('Holiday Calendar', 'Displays national, state, and optional festival holidays with automated shift week-off synchronization.');

  renderCallout(
    'SEAMLESS HIRING-TO-PAYROLL HANDOFF',
    'When a candidate accepts an offer in the Recruitment ATS, clicking "Transfer to Onboarding" automatically populates their profile in the New Joinee Master.',
    'success'
  );
}

// =============================================================================
// PAGE 9: MODULES 11 & 12 - NEW JOINEE MASTER & CTC MASTER
// =============================================================================
function renderP9_JoineesAndCTC() {
  doc.addPage();
  renderPageHeader('New Joinee Master & Employee CTC Structure Master', 'Compensation', 'Modules 11 & 12');

  renderSubheading('Module 11: New Joinee Master Enrollment (NewJoineeMasterView.tsx)');
  renderParagraph(
    'The New Joinee Master manages mid-month and cycle-start employee enrollments through both interactive single-entry forms and bulk Excel onboarding.'
  );
  renderStepItem('METHOD A', 'Single Online Entry Form', 'Fill in demographics, PAN, UAN, Bank Details, and Annual CTC. The system automatically structures 50% Basic, 25% HRA, and 25% Special Allowance.', 'Interactive Form');
  renderStepItem('METHOD B', 'Bulk Excel Spreadsheet Upload', 'Download the pre-formatted Joinee Template (.xlsx), populate 10 to 100+ new hires, and drag-and-drop to enroll all joinees simultaneously.', 'Bulk Dropzone');

  renderSubheading('Module 12: Employee CTC Master & Excel Template (CTCManagerView.tsx)');
  renderParagraph(
    'The CTC Master provides a 360-degree breakdown of annual Cost-to-Company (CTC) vs monthly Gross vs Net Take-Home for every employee in the enterprise:'
  );
  renderTable(
    ['Compensation Component', 'Annual CTC Composition %', 'Statutory Treatment & Retirement Benefit'],
    [
      ['Basic Salary', '50.0% of Annual CTC', 'Fixed base for EPF (12%), Gratuity (15/26 days), and Leave Encashment.'],
      ['House Rent Allowance (HRA)', '25.0% of Annual CTC', 'Eligible for tax exemption under Section 10(13A) (Old Regime).'],
      ['Special / Flexi Allowance', '25.0% of Annual CTC', 'Taxable allowance; surplus over 50% deemed into statutory basic.'],
      ['Employer EPF & EPS (12%)', 'Added to Annual CTC', '3.67% EPF Account 01 + 8.33% EPS Pension Fund (Capped at Rs 2,083).'],
      ['Gratuity Accrual (4.81%)', 'Added to Annual CTC', 'Statutory gratuity fund accrued under Payment of Gratuity Act 1972.'],
    ],
    [44, 46, 92],
    5.2
  );

  renderBullet('CTC Annexure Export', 'Generates individual employee CTC annexure sheets in PDF/Excel format for appointment letters.');

  renderCallout(
    'AUTOMATIC 50% BASIC COMPLIANCE',
    'The CTC Manager automatically guards against artificially low basic salaries, ensuring your organization never violates the Indian Code on Wages.',
    'info'
  );
}

// =============================================================================
// PAGE 10: MODULE 13 - ADMIN ACCESS CONTROL & PERMISSIONS HEATMAP
// =============================================================================
function renderP10_AdminAccess() {
  doc.addPage();
  renderPageHeader('Admin Access Control, RBAC & Permissions Heatmap', 'Security & RBAC', 'Module 13');

  renderParagraph(
    'The Admin Access Control module (AdminAccessControlView.tsx & PermissionsHeatmapView.tsx) gives the Super Administrator total control over user permissions, role presets, and security audit logs.'
  );

  renderSubheading('The 4 Segregated Operational Scopes');
  renderBullet('Attendance Scope', 'Roster shift editing, biometric punch upload, grace instance audits, and Saturday off approvals.');
  renderBullet('Payroll Scope', 'Salary register processing, component editing, new joinee enrollment, and variance resolution.');
  renderBullet('Statutory Scope', 'EPFO ECR text generation, PF rule settings, ESIC return exports, PT slabs, and TDS Form 24Q.');
  renderBullet('Payslip & Reports Scope', 'Employee payslip printing, bank NEFT disbursement files, and master ZIP package downloads.');

  renderSubheading('Role Presets & Scope Delegation Table');
  renderTable(
    ['Role Preset ID', 'Target Personnel', 'Attendance', 'Payroll', 'Statutory', 'Payslips', 'Admin View'],
    [
      ['ADMIN', 'Super Admin / Head of People', 'Full Edit', 'Full Edit', 'Full Edit', 'Full Edit', 'Full Access'],
      ['ATTENDANCE_HR', 'Roster / Timekeeper Specialist', 'Full Edit', 'Locked', 'Locked', 'Locked', 'Denied'],
      ['PAYROLL_EXEC', 'Payroll Processing Officer', 'View Only', 'Full Edit', 'Locked', 'View Only', 'Denied'],
      ['FINANCE_AUDITOR', 'Chief Financial Auditor', 'View Only', 'Locked', 'View Only', 'View Only', 'Denied'],
      ['MANAGEMENT_VIEW', 'Director / CEO / Board', 'View Only', 'View Only', 'View Only', 'View Only', 'Boardroom'],
    ],
    [32, 48, 20, 20, 20, 20, 22],
    5.2
  );

  renderSubheading('Permissions Heatmap & Session Impersonation Tester');
  renderBullet('Visual Heatmap Matrix', 'Provides an interactive green/red grid showing exact privileges for every HR user across all 21 application tabs.');
  renderBullet('Switch Active Session', 'Allows the Super Admin to test the application from the perspective of any HR user to verify security boundaries.');
  renderBullet('Immutable Security Audit Trail', 'Every permission adjustment, account suspension, or role preset change is logged with timestamp and operator ID.');

  renderCallout(
    'ZERO UNAUTHORIZED DATA EXPOSURE',
    'A user with ATTENDANCE_HR role can never access salary registers, bank account numbers, or TDS figures. The server enforces hard RBAC authorization.',
    'warning'
  );
}

// =============================================================================
// PAGE 11: MODULES 14 & 15 - STATUTORY PF & ESI MODULES
// =============================================================================
function renderP11_PFandESI() {
  doc.addPage();
  renderPageHeader('Statutory PF (EPFO ECR) & ESI Modules', 'Statutory Compliance', 'Modules 14 & 15');

  renderSubheading('Module 14: Employees Provident Fund (PFModuleView.tsx)');
  renderParagraph(
    'The PF Module manages EPFO compliance under the Employees Provident Funds Act 1952 and the Code on Social Security 2020, calculating employee and employer allocations:'
  );
  renderTable(
    ['EPFO Account / Component', 'Contribution Rate %', 'Statutory Ceiling / Cap', 'Remittance Purpose'],
    [
      ['Account 01: Employee EPF', '12.0% of EPF Wages', 'Capped at Rs 3,000/mo (Rs 25,000 ceiling)', 'Credited directly to Employee PF account'],
      ['Account 10: Employer EPS', '8.33% of EPS Wages', 'Capped strictly at Rs 2,083/month', 'Government Employees Pension Scheme'],
      ['Account 01: Employer EPF', '3.67% of EPF Wages', 'Calculated as: 12% EE share - 8.33% EPS', 'Employer contribution to Employee PF'],
      ['Account 02: Admin Charges', '0.50% of EPF Wages', 'Subject to minimum monthly charge of Rs 500', 'EPFO administrative costs'],
      ['Account 21: EDLI Insurance', '0.50% of EDLI Wages', 'Capped at Rs 125/month (Rs 25,000 ceiling)', 'Employees Deposit Linked Insurance'],
    ],
    [40, 36, 52, 54],
    5.0
  );

  renderBullet('Official EPFO ECR File Generation', 'Generates the official #~# delimited Electronic Challan cum Return text file for direct upload to the EPFO Unified Portal.');

  renderSubheading('Module 15: Employee State Insurance (ESIModuleView.tsx)');
  renderParagraph(
    'The ESI Module manages compliance under the Employees State Insurance Act 1948 for employees whose monthly Gross Salary does not exceed Rs 21,000 (Rs 25,000 for employees with disabilities):'
  );
  renderBullet('Employee Contribution (0.75%)', '0.75% of Gross Wages, rounded up to the next higher rupee.');
  renderBullet('Employer Contribution (3.25%)', '3.25% of Gross Wages, rounded up to the next higher rupee.');
  renderBullet('Total Monthly Remittance (4.00%)', 'Total 4% of covered gross salary pool; generates the ESIC monthly return spreadsheet.');

  renderCallout(
    'CODE ON SOCIAL SECURITY CEILING',
    'The platform supports the enhanced statutory wage ceiling of Rs 25,000 under the New Labour Code, configurable in PF Settings.',
    'info'
  );
}

// =============================================================================
// PAGE 12: MODULES 16 & 17 - STATUTORY PT & SECTION 192 TDS
// =============================================================================
function renderP12_PTandTDS() {
  doc.addPage();
  renderPageHeader('Statutory Professional Tax (PT) & Section 192 TDS', 'Tax & Statutory', 'Modules 16 & 17');

  renderSubheading('Module 16: Multi-State Professional Tax (PTModuleView.tsx)');
  renderParagraph(
    'The PT Module configures state-specific Professional Tax schedules and auto-applies slabs based on employee work location:'
  );
  renderTable(
    ['State Name', 'Gross Salary Slab', 'Monthly PT Rate', 'Special Month Rules'],
    [
      ['Karnataka', 'Gross < Rs 25,000\nGross >= Rs 25,000', 'Nil (Rs 0)\nRs 200 / month', 'Uniform Rs 200 per month throughout the year.'],
      ['Maharashtra', 'Gross <= Rs 7,500\nRs 7,501 to Rs 10,000\nGross > Rs 10,000', 'Nil (Rs 0)\nRs 175 / month\nRs 200 / month', 'February deduction is Rs 300 (Total Rs 2,500/yr).'],
      ['Telangana & AP', 'Gross <= Rs 15,000\nRs 15,001 to Rs 20,000\nGross > Rs 20,000', 'Nil (Rs 0)\nRs 150 / month\nRs 200 / month', 'Standard state slabs.'],
      ['Delhi & Haryana', 'All Gross Salary brackets', 'Nil (Rs 0)', 'No Professional Tax levied in Delhi / Haryana.'],
    ],
    [34, 46, 38, 64],
    5.4
  );

  renderSubheading('Module 17: Section 192 Monthly TDS Engine (TDSModuleView.tsx)');
  renderParagraph(
    'Implements Section 192 of the Income Tax Act, projecting 12-month annual fixed taxable income, standard deduction (Rs 75,000 New / Rs 50,000 Old), 87A rebate, and incremental taxation on variable pay:'
  );
  renderBullet('Budget 2025/26 Revised New Regime', '0-4L Nil, 4-8L 5%, 8-12L 10%, 12-16L 15%, 16-20L 20%, 20-24L 25%, >24L 30%.');
  renderBullet('Full 87A Rebate Threshold', 'Taxable income up to Rs 12,00,000 under New Regime receives full rebate (Zero Monthly TDS).');
  renderBullet('Section 206AA Penal Non-PAN Rate', 'Any employee without a valid PAN is automatically taxed at a flat 20% penal rate.');

  renderCallout(
    'INCREMENTAL VARIABLE PAY TAXATION',
    'Bonus and variable payouts are taxed incrementally at the employee\'s top marginal tax bracket without distorting fixed monthly TDS amortizations.',
    'success'
  );
}

// =============================================================================
// PAGE 13: MODULES 18 & 19 - DEPARTMENT REPORTS & RECONCILIATION
// =============================================================================
function renderP13_DepartmentAndReconciliation() {
  doc.addPage();
  renderPageHeader('Department Reports & Period Reconciliation Engine', 'Cost Centers & Audit', 'Modules 18 & 19');

  renderSubheading('Module 18: Department Reports & Cost Center Analysis (DepartmentReportView.tsx)');
  renderParagraph(
    'The Department Reports view organizes enterprise payroll data into cost centers for departmental budgeting, managerial accounting, and cost allocation:'
  );
  renderTable(
    ['Cost Center / Department', 'Headcount', 'Gross Salary Share', 'Employer Contributions', 'Net Disbursement'],
    [
      ['Core Engineering', '45 Employees', 'Rs 42,50,000 (48.5%)', 'Rs 5,10,000 (PF & Gratuity)', 'Rs 35,40,000'],
      ['Product Management', '12 Employees', 'Rs 14,80,000 (16.9%)', 'Rs 1,77,600 (PF & Gratuity)', 'Rs 12,28,400'],
      ['Quality Assurance (QA)', '18 Employees', 'Rs 12,60,000 (14.4%)', 'Rs 1,51,200 (PF & Gratuity)', 'Rs 10,71,000'],
      ['Operations & Support', '22 Employees', 'Rs 11,20,000 (12.8%)', 'Rs 1,34,400 (PF & ESI)', 'Rs 9,85,600'],
      ['Human Resources (HR)', '8 Employees', 'Rs 6,40,000 (7.4%)', 'Rs 76,800 (PF & Gratuity)', 'Rs 5,44,000'],
    ],
    [40, 26, 38, 42, 36],
    5.2
  );

  renderSubheading('Module 19: Period Reconciliation Engine (ReconciliationView.tsx)');
  renderParagraph(
    'The Reconciliation Engine performs period-over-period variance auditing, comparing current cycle figures against the prior month to highlight changes in wage liabilities:'
  );
  renderBullet('Headcount Movement Audit', 'Tracks Joinees (+) and Leavers (-) to account for net headcount change.');
  renderBullet('Gross Wage Variance Matrix', 'Details increments, new joiner salaries, overtime variances, and LOP deductions explaining total delta.');
  renderBullet('Statutory Challan Variance', 'Compares previous month PF/ESI challans against current remittances to detect unexpected spikes.');

  renderCallout(
    'DISCREPANCY VARIANCE EXPORT',
    'Click "Export Reconciliation Excel" to download a complete variance schedule ready for internal finance audit sign-off.',
    'info'
  );
}

// =============================================================================
// PAGE 14: MODULES 20 & 21 - REPORTS CENTER, NEFT & MASTER ZIP
// =============================================================================
function renderP14_ReportsCenterAndNEFT() {
  doc.addPage();
  renderPageHeader('Reports Center, Bank NEFT Payout & Master ZIP', 'Disbursement & Files', 'Modules 20 & 21');

  renderParagraph(
    'The Centralized Reports Center (ReportsView.tsx & DownloadPackageView.tsx) provides a single access point for all 12 operational reports, statutory returns, and bank payout files:'
  );

  renderSubheading('The 4 Core Reporting Suites');
  renderBullet('Suite A: Executive & Audit Summaries', 'Master Payroll Register (.xlsx), Department Cost Summary, Period Variance Matrix.');
  renderBullet('Suite B: Government Statutory Returns', 'EPFO ECR Text Return (#~# format), ESIC Monthly Schedule, State PT Challan, TDS Form 24Q.');
  renderBullet('Suite C: Treasury & Banking Payout', 'Corporate HDFC Bank NEFT/RTGS CSV batch transfer sheet, Check-disbursement list.');
  renderBullet('Suite D: Employee Deliverables', 'Printable employee PDF payslips with security verification QR codes, Form 16 Part B drafts.');

  renderSubheading('Corporate Bank NEFT / RTGS Batch File Specifications');
  renderTable(
    ['CSV Column Field', 'Standard Content Format', 'Validation Rules Applied'],
    [
      ['Beneficiary Name', 'Employee Full Name (as per bank records)', 'Special characters stripped.'],
      ['Beneficiary Account Number', 'Bank Account Number (9 to 18 digits)', 'Must match registered account.'],
      ['IFSC Code', '11-character alphanumeric code', 'Must match valid bank branch regex.'],
      ['Bank Name', 'Registered Bank Name (e.g. HDFC, ICICI, SBI)', 'Extracted from Employee Master.'],
      ['Amount (INR)', 'Net Take-Home Salary (Paisa accurate)', 'Must be positive; hard zero-floor check.'],
      ['Payment Reference', 'SAL-[MON]-[EMP_CODE] (e.g. SAL-SEP-EMP1001)', 'Unique transaction identifier.'],
      ['Debit Account Number', 'Company Corporate CMS Account Number', 'Configured in Company HR Config.'],
    ],
    [44, 68, 70],
    5.0
  );

  renderSubheading('Single-Click Master Payroll ZIP Package');
  renderParagraph(
    'Click "Download Complete Payroll Package (ZIP)" to bundle all reconciled Excel registers, statutory returns, bank NEFT CSV, and PDF payslips into a single organized archive for monthly corporate sign-off.'
  );

  renderCallout(
    'FINAL RELEASE SIGN-OFF CHECKLIST',
    'Verify that: 1. All discrepancies are resolved; 2. ECR total matches EPFO challan; 3. Bank NEFT total equals Net Salary; 4. Management authorization is signed.',
    'success'
  );
}

// =============================================================================
// PAGE 15: SPECIAL - DEDICATED EMPLOYEE SELF-SERVICE PORTAL MANUAL
// =============================================================================
function renderP15_EmployeePortalComplete() {
  doc.addPage();
  renderPageHeader('Dedicated Employee Self-Service Portal Guide', 'Employee Self-Service', 'Employee Portal');

  renderParagraph(
    'Every employee possesses private access to their personal Employee Self-Service Portal (EmployeePortalView.tsx). This guide explains how employees can perform everyday HR tasks independently:'
  );

  renderSubheading('Detailed Tour of the 12 Employee Self-Service Modules');
  renderTable(
    ['Module Name', 'How to Use It / Key Employee Actions Available'],
    [
      ['1. Home Dashboard', 'View your monthly net take-home pay, total worked days, and leave balance summary.'],
      ['2. 360° Profile', 'Verify your official Date of Joining, designation, PAN, UAN, and bank account details.'],
      ['3. Salary Breakdown', 'Inspect itemized earnings (Basic, HRA, Allowances) and deductions (PF, PT, TDS).'],
      ['4. CTC Statement', 'Review annual Cost-to-Company, employer retirement savings, and take-home simulator.'],
      ['5. Digital Payslips', 'Download official payslip PDFs featuring security QR codes and Indian number words.'],
      ['6. Attendance & Punches', 'Check daily first-in, last-out timestamps, 60m lunch deduction, and grace marks used.'],
      ['7. Regularization', 'Submit regularization requests for missed punches or outdoor client visits with reasons.'],
      ['8. Leave Management', 'Check remaining Annual, Sick, and Casual leave quotas; submit requests and track status.'],
      ['9. PF Passbook & UAN', 'Track monthly 12% employee PF savings and employer pension (EPS 8.33%) credits.'],
      ['10. ESIC Health Card', 'View medical benefit eligibility and dispensary details for employees earning <= Rs 21k.'],
      ['11. AI HR Assistant', 'Ask instant questions regarding maternity leaves, medical insurance, and POSH policies.'],
      ['12. Support & Helpdesk', 'Lodge formal payroll correction or attendance grievance tickets with SLA tracking.'],
    ],
    [46, 136],
    5.2
  );

  renderSubheading('Step-by-Step Instructions for Frequent Employee Tasks');
  renderBullet('How to Download Your Payslip', 'Click "Digital Payslips" -> Choose Month and Year -> Click the blue "Download Payslip PDF" button.');
  renderBullet('How to Apply for Leave', 'Click "Leave Management" -> Click "Apply for Leave" -> Select Casual/Sick/Annual -> Pick dates -> Enter reason -> Submit.');
  renderBullet('How to Submit Regularization', 'Click "Attendance Regularization" -> Select date with missed punch -> Enter check-in/out times -> Submit for HR approval.');
  renderBullet('How to Ask Policy Questions', 'Click "Ask HR Assistant" -> Type your question (e.g. "What is our maternity leave policy?") -> Receive instant policy citation.');

  renderCallout(
    'DATA PRIVACY & CRYPTOGRAPHIC ISOLATION',
    'Employee sessions are cryptographically restricted to their personal Employee ID. Employees can never view or access salary data or attendance records belonging to other staff members.',
    'warning'
  );
}

// =============================================================================
// PAGE 16: MODALS, SHORTCUTS & MASTER FAQ
// =============================================================================
function renderP16_ModalsAndFAQ() {
  doc.addPage();
  renderPageHeader('Specialized Modals, Shortcuts & Master FAQ', 'Reference & FAQ', 'System Reference');

  renderSubheading('Specialized Dialogs & Modals Overview');
  renderBullet('AI HR Chatbot Modal (AIHRChatbotModal.tsx)', 'GenAI assistant with Google GenAI SDK for HR admins and employees.');
  renderBullet('Company Registration Modal (CompanyRegistrationModal.tsx)', 'Setup multiple sister entities, branches, and legal company names.');
  renderBullet('Add-on Components Modal (AddonComponentsModal.tsx)', 'Configure custom allowances, bonuses, and medical reimbursements.');
  renderBullet('Data Dictionary Modal (DataDictionaryModal.tsx)', 'Complete reference of all 48 database columns, data types, and statutory tags.');
  renderBullet('Fresher Guide Modal (FresherGuideModal.tsx)', 'Interactive guided walkthrough for new HR trainees learning the platform.');

  renderSubheading('Global Keyboard Shortcuts (GlobalShortcutManager.tsx)');
  renderTable(
    ['Key Shortcut', 'Functional Action Triggered', 'Where Available'],
    [
      ['Ctrl + K (or Cmd + K)', 'Opens the Global Command Palette to search any tab, employee, or report.', 'Everywhere in Portal'],
      ['Alt + 1 to Alt + 6', 'Jump directly to Workflow Steps 1 to 6 (Upload, Validation, Statutory, etc.).', 'Admin / HR Views'],
      ['Esc', 'Closes any active modal dialog (Column Mapping, New Joinee, Customization).', 'Modal Windows'],
      ['Ctrl + Shift + U', 'Triggers instant 1-Click Update recalculation across all statutory returns.', 'Global Header'],
    ],
    [40, 96, 46],
    5.0
  );

  renderSubheading('Master Troubleshooting FAQ');
  renderTable(
    ['Operational Problem Scenario', 'Root Cause in System', 'Resolution Steps'],
    [
      ['Employee shows 0.5 LOP', 'Exceeded 6 grace instances in Front-End shift.', '7th late punch incurs 0.5 LOP; review in Roster.'],
      ['20% TDS deducted automatically', 'Employee lacks a valid 10-digit PAN card.', 'Section 206AA penal rate; update PAN in master.'],
      ['Saturday off not granted', 'Back-End employee logged < 48 hours Mon-Fri.', 'Must punch in on Saturday or apply for leave.'],
      ['Bank NEFT export blocked', 'One or more employees have Critical Discrepancy.', 'Fix negative salary or invalid IFSC in Action Center.'],
    ],
    [46, 68, 68],
    5.2
  );

  renderCallout(
    'CONGRATULATIONS: FULL SYSTEM MASTERY',
    'You now possess complete operational documentation for every single model, view, tab, calculation engine, and modal in the Payroll Register Master Processor & HRMS Portal!',
    'success'
  );
}

// -----------------------------------------------------------------------------
// FOOTERS AND RUNNING HEADERS ACROSS ALL 16 PAGES
// -----------------------------------------------------------------------------
function drawAllPageDecorations() {
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);

    if (p > 1) {
      doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
      doc.setLineWidth(0.3);
      doc.line(MARGIN_LEFT, 11.5, PAGE_WIDTH - MARGIN_RIGHT, 11.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.0);
      doc.setTextColor(COLORS.slate500[0], COLORS.slate500[1], COLORS.slate500[2]);
      doc.text('PAYROLL & HRMS ENTERPRISE PLATFORM - COMPLETE MASTER ENCYCLOPEDIA', MARGIN_LEFT, 9.5);
      doc.text('ALL 21 MODULES & SUBSYSTEMS', PAGE_WIDTH - MARGIN_RIGHT, 9.5, { align: 'right' });
    }

    doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
    doc.setLineWidth(0.3);
    doc.line(MARGIN_LEFT, PAGE_HEIGHT - 11.5, PAGE_WIDTH - MARGIN_RIGHT, PAGE_HEIGHT - 11.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.0);
    doc.setTextColor(COLORS.slate500[0], COLORS.slate500[1], COLORS.slate500[2]);
    doc.text('NexGen Technologies India Pvt Ltd © 2026-27 | Complete Enterprise Systems Manual', MARGIN_LEFT, PAGE_HEIGHT - 7.5);
    doc.text(`Page ${p} of ${totalPages}`, PAGE_WIDTH - MARGIN_RIGHT, PAGE_HEIGHT - 7.5, { align: 'right' });
  }
}

// -----------------------------------------------------------------------------
// RUN BUILD
// -----------------------------------------------------------------------------
console.log('Generating 16-Page All-Modules Master Encyclopedia PDF...');

renderP1_CoverAndIndex();
renderP2_Dashboard();
renderP3_ManagementBI();
renderP4_ArchiveAndHRMatrix();
renderP5_UploadAndWageCode();
renderP6_TimeManagementAndGeoTag();
renderP7_ValidationAndDiscrepancies();
renderP8_RecruitmentAndCompanyHub();
renderP9_JoineesAndCTC();
renderP10_AdminAccess();
renderP11_PFandESI();
renderP12_PTandTDS();
renderP13_DepartmentAndReconciliation();
renderP14_ReportsCenterAndNEFT();
renderP15_EmployeePortalComplete();
renderP16_ModalsAndFAQ();

drawAllPageDecorations();

const pdfBytes = doc.output('arraybuffer');
fs.writeFileSync(OUTPUT_PDF_PATH, Buffer.from(pdfBytes));

console.log(`\n=========================================================`);
console.log(` SUCCESS: 16-Page All-Modules Encyclopedia PDF Generated!`);
console.log(` Path: ${OUTPUT_PDF_PATH}`);
console.log(` Total Dedicated Pages: ${doc.getNumberOfPages()}`);
console.log(` File Size: ${Math.round(pdfBytes.byteLength / 1024)} KB`);
console.log(`=========================================================\n`);

