import { jsPDF } from 'jspdf';
import fs from 'fs';
import path from 'path';

// Output PDF path
const OUTPUT_PDF_PATH = path.resolve('PAYROLL_SYSTEM_USER_GUIDE.pdf');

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
  doc.roundedRect(MARGIN_LEFT, y, 50, 5.2, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(COLORS.sky700[0], COLORS.sky700[1], COLORS.sky700[2]);
  doc.text(category.toUpperCase(), MARGIN_LEFT + 3.2, y + 3.6);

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
  doc.setFontSize(8.3);
  doc.setTextColor(COLORS.slate700[0], COLORS.slate700[1], COLORS.slate700[2]);
  const lines = doc.splitTextToSize(text, CONTENT_WIDTH);
  lines.forEach((l: string) => {
    doc.text(l, MARGIN_LEFT, y);
    y += 3.9;
  });
  y += spaceAfter;
}

function renderSubheading(title: string, spaceBefore = 2.0) {
  y += spaceBefore;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(COLORS.slate800[0], COLORS.slate800[1], COLORS.slate800[2]);
  doc.text(title, MARGIN_LEFT, y);
  y += 4.5;
}

function renderStepItem(stepNum: string, title: string, instructions: string, whereToClick?: string) {
  doc.setFillColor(COLORS.slate50[0], COLORS.slate50[1], COLORS.slate50[2]);
  doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
  
  const textLines = doc.splitTextToSize(instructions, CONTENT_WIDTH - 30);
  const itemH = Math.max(12, textLines.length * 3.8 + (whereToClick ? 10 : 6));
  
  doc.roundedRect(MARGIN_LEFT, y, CONTENT_WIDTH, itemH, 1.8, 1.8, 'FD');

  // Step Number Badge
  doc.setFillColor(COLORS.sky600[0], COLORS.sky600[1], COLORS.sky600[2]);
  doc.roundedRect(MARGIN_LEFT + 2.5, y + 2.5, 16, 5.5, 1.2, 1.2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(255, 255, 255);
  doc.text(stepNum, MARGIN_LEFT + 4.2, y + 6.2);

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.text(title, MARGIN_LEFT + 21, y + 6.2);

  // Instructions
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(COLORS.slate700[0], COLORS.slate700[1], COLORS.slate700[2]);
  let lineY = y + 10.5;
  textLines.forEach((l: string) => {
    doc.text(l, MARGIN_LEFT + 21, lineY);
    lineY += 3.8;
  });

  if (whereToClick) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.0);
    doc.setTextColor(COLORS.emerald600[0], COLORS.emerald600[1], COLORS.emerald600[2]);
    doc.text(`Action Link: ${whereToClick}`, MARGIN_LEFT + 21, lineY + 0.5);
  }

  y += itemH + 2.5;
}

function renderBullet(title: string, desc: string, indent = 0) {
  const bulletX = MARGIN_LEFT + indent;
  doc.setFillColor(COLORS.sky600[0], COLORS.sky600[1], COLORS.sky600[2]);
  doc.circle(bulletX + 1.8, y - 0.9, 0.8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.0);
  doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.text(title, bulletX + 4.5, y);

  const titleW = doc.getTextWidth(title);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(COLORS.slate700[0], COLORS.slate700[1], COLORS.slate700[2]);

  const descLines = doc.splitTextToSize(`: ${desc}`, CONTENT_WIDTH - (indent + 4.5 + titleW));
  if (descLines.length === 1) {
    doc.text(`: ${desc}`, bulletX + 4.5 + titleW, y);
    y += 4.0;
  } else {
    const fullDescLines = doc.splitTextToSize(desc, CONTENT_WIDTH - (indent + 4.5));
    doc.text(`: ${fullDescLines[0]}`, bulletX + 4.5 + titleW, y);
    y += 3.6;
    for (let i = 1; i < fullDescLines.length; i++) {
      doc.text(fullDescLines[i], bulletX + 4.5, y);
      y += 3.6;
    }
    y += 0.8;
  }
}

function renderCallout(title: string, text: string, type: 'info' | 'success' | 'warning' = 'info') {
  const lines = doc.splitTextToSize(text, CONTENT_WIDTH - 14);
  const boxHeight = lines.length * 3.6 + 10;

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
  doc.setFontSize(7.6);
  doc.setTextColor(titleCol[0], titleCol[1], titleCol[2]);
  doc.text(title.toUpperCase(), MARGIN_LEFT + 5.5, y + 4.8);

  // Content
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(COLORS.slate700[0], COLORS.slate700[1], COLORS.slate700[2]);
  let textY = y + 8.5;
  lines.forEach((l: string) => {
    doc.text(l, MARGIN_LEFT + 5.5, textY);
    textY += 3.6;
  });

  y += boxHeight + 3.0;
}

function renderTable(headers: string[], rows: string[][], colWidths: number[], rowHeight = 5.6) {
  // Header row
  doc.setFillColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.rect(MARGIN_LEFT, y, CONTENT_WIDTH, 6.2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(255, 255, 255);

  let curX = MARGIN_LEFT;
  headers.forEach((h, i) => {
    doc.text(h, curX + 2, y + 4.3);
    curX += colWidths[i];
  });
  y += 6.2;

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

      const truncated = doc.splitTextToSize(cell, colWidths[cIdx] - 3.0)[0] || '';
      doc.text(truncated, cellX + 2, y + (rowHeight - 1.7));
      cellX += colWidths[cIdx];
    });
    y += rowHeight;
  });

  y += 3.0;
}

// -----------------------------------------------------------------------------
// DEDICATED PAGE BUILDERS
// -----------------------------------------------------------------------------

// =============================================================================
// PAGE 1: USER GUIDE COVER & ORIENTATION
// =============================================================================
function renderPage1_UserGuideCover() {
  // Top Banner
  doc.setFillColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.rect(0, 0, PAGE_WIDTH, 70, 'F');

  // Accent Line
  doc.setFillColor(COLORS.sky600[0], COLORS.sky600[1], COLORS.sky600[2]);
  doc.rect(0, 70, PAGE_WIDTH, 3.5, 'F');

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text('PAYROLL & HRMS PORTAL', MARGIN_LEFT, 28);

  doc.setFontSize(13);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(186, 230, 253);
  doc.text('Complete End-User Practical Operations Guide & Employee Manual', MARGIN_LEFT, 38);

  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text('Step-by-Step Operator Instructions for Administrators, HR Personnel, and Employees', MARGIN_LEFT, 49);

  // Quick Start Box
  y = 86;
  doc.setFillColor(COLORS.slate50[0], COLORS.slate50[1], COLORS.slate50[2]);
  doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
  doc.roundedRect(MARGIN_LEFT, y, CONTENT_WIDTH, 44, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.text('USER GUIDE PURPOSE & ROLE ORIENTATION', MARGIN_LEFT + 5, y + 7.5);

  const guideSpecs = [
    ['Document Goal', 'To provide clear, non-technical, step-by-step instructions on how to use every screen of this portal.'],
    ['For HR & Payroll', 'How to upload spreadsheets, fix flags, compute PF/ESI/TDS, track rosters, and download bank files.'],
    ['For Employees', 'How to download official payslips, check punch records, apply for leaves, and submit tickets.'],
    ['For Directors / CEO', 'How to review executive boardroom KPIs, verify statutory compliance health, and grant sign-offs.'],
  ];

  doc.setFontSize(8.0);
  let specY = y + 15;
  guideSpecs.forEach(([label, val]) => {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(COLORS.slate600[0], COLORS.slate600[1], COLORS.slate600[2]);
    doc.text(`${label}:`, MARGIN_LEFT + 5, specY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
    const valLines = doc.splitTextToSize(val, CONTENT_WIDTH - 42);
    doc.text(valLines[0], MARGIN_LEFT + 36, specY);
    specY += 6.5;
  });

  // Table of Contents
  y = 138;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
  doc.text('USER GUIDE CONTENTS (DEDICATED CHAPTER PER PAGE)', MARGIN_LEFT, y);

  const toc = [
    ['PAGE 2', 'CHAPTER 1', 'Login, Role Selection & Session Navigation Guide'],
    ['PAGE 3', 'CHAPTER 2', 'Step-by-Step Monthly Payroll Run (Upload to Reconciliation)'],
    ['PAGE 4', 'CHAPTER 3', 'Attendance, Shift Schedules & Biometric Punches Guide'],
    ['PAGE 5', 'CHAPTER 4', 'New Joinee Enrollment & 50% Basic CTC Structure Guide'],
    ['PAGE 6', 'CHAPTER 5', 'Dedicated Employee Self-Service Guide (All 12 Modules)'],
    ['PAGE 7', 'CHAPTER 6', 'Final Reports Center, Bank Payout & Troubleshooting FAQ'],
  ];

  y += 5.5;
  toc.forEach(([page, ch, title], idx) => {
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.rect(MARGIN_LEFT, y, CONTENT_WIDTH, 9.5, 'F');
    doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_LEFT, y + 9.5, MARGIN_LEFT + CONTENT_WIDTH, y + 9.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.0);
    doc.setTextColor(COLORS.sky700[0], COLORS.sky700[1], COLORS.sky700[2]);
    doc.text(page, MARGIN_LEFT + 3.5, y + 6.2);

    doc.setTextColor(COLORS.slate600[0], COLORS.slate600[1], COLORS.slate600[2]);
    doc.text(ch, MARGIN_LEFT + 22, y + 6.2);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(COLORS.navyDark[0], COLORS.navyDark[1], COLORS.navyDark[2]);
    doc.text(title, MARGIN_LEFT + 50, y + 6.2);
    y += 9.5;
  });

  y = 216;
  renderCallout(
    'OPERATIONAL BEST PRACTICE',
    'Before processing monthly payroll, always verify that your active month and financial year match the pay cycle. The system preserves all uploaded client files in an immutable raw state, so you can safely re-run validations without fear of losing data.',
    'info'
  );
}

// =============================================================================
// PAGE 2: CHAPTER 1 - LOGIN & SYSTEM NAVIGATION GUIDE
// =============================================================================
function renderPage2_LoginAndAccess() {
  doc.addPage();
  renderSectionHeader('1', 'Login, Role Selection & Session Navigation Guide', 'Access & Security');

  renderParagraph(
    'The system features a centralized multi-role authentication portal (LoginPortalView.tsx). Users can log into their designated operational workspaces with encrypted sessions:'
  );

  renderSubheading('1. Accessing Your Portal & Selecting Your Role');
  renderStepItem(
    'STEP 1',
    'Open the Portal in Modern Web Browser',
    'Navigate to the application URL in Google Chrome, Microsoft Edge, or Firefox. The login portal opens automatically.',
    'URL: http://localhost:3000'
  );

  renderStepItem(
    'STEP 2',
    'Select Your Designated Persona / Portal Card',
    'Click on your role card: "Director / Executive Board", "HR Super Administrator", "Payroll Executive", "Attendance Specialist", or "Employee Self-Service".',
    'Card Selection Screen'
  );

  renderStepItem(
    'STEP 3',
    'Enter Credentials & Sign In',
    'Enter your official corporate Email / Employee ID and Password. For demo evaluation, click any "Quick Sign-In" preset button to instantly load pre-authenticated test accounts.',
    'Blue "Sign In" Button'
  );

  renderSubheading('2. Available Portal Roles & Pre-Configured Test Accounts');
  renderTable(
    ['Role Name', 'Default Demo User', 'Operational Privileges Granted'],
    [
      ['Director / Board', 'Rajeshwari Iyer (Managing Director)', 'Executive Boardroom BI, wage bill charts & payout sign-off.'],
      ['HR Super Admin', 'Priyanka Sengupta (Head of People)', 'Master configuration, user delegation & full module access.'],
      ['Payroll Specialist', 'Vikramaditya Roy (Payroll Exec)', 'Register upload, anomaly fixing & statutory generation.'],
      ['Attendance HR', 'Ananya Sharma (Attendance Spec)', 'Roster shifts, 6 grace mark audits & Saturday off approvals.'],
      ['Finance Auditor', 'Siddharth Menon (Chief Auditor)', 'Read-only access to verify registers and bank NEFT batch files.'],
      ['Employee Portal', 'Aarav Sharma (EMP1001)', 'Personal payslip downloads, leave requests & punch records.'],
    ],
    [36, 62, 84],
    5.8
  );

  renderSubheading('3. Navigation Header & Active Session Switching');
  renderBullet('Header Navigation Bar', 'Use the top tabs to switch between Dashboard, Master Upload, Roster, Statutory PF/ESI/PT, and Reports.');
  renderBullet('Active Session Switcher', 'Administrators can click "Switch Active Session" in the header to view the portal from any employee or HR role.');
  renderBullet('Forgot Password', 'Click "Forgot Password" on the login screen to send a secure recovery link or trigger an administrative PIN reset.');

  renderCallout(
    'SECURITY NOTE: STRICT ROLE ISOLATION',
    'Employees logging into the portal can ONLY view their own personal profile, salary, leaves, and attendance logs. They can never view other employees\' compensation or access administrative tabs.',
    'warning'
  );
}

// =============================================================================
// PAGE 3: CHAPTER 2 - STEP-BY-STEP PAYROLL PROCESSING GUIDE
// =============================================================================
function renderPage3_PayrollRun() {
  doc.addPage();
  renderSectionHeader('2', 'Step-by-Step Monthly Payroll Run Guide', 'Payroll Operations');

  renderParagraph(
    'Follow the 6 sequential stages in the top Workflow Stepper to process the monthly payroll cycle with zero errors:'
  );

  renderStepItem(
    'STAGE 1',
    'Select Active Month & Financial Year',
    'Click the Month dropdown in the top header. Select your target payroll cycle (e.g. "September 2026") and Financial Year (e.g. "FY 2026-27"). All calculations bind to this cycle.',
    'Top Header -> Month Dropdown'
  );

  renderStepItem(
    'STAGE 2',
    'Upload Register & Auto-Map Columns',
    'Go to "Master Upload". Drag & drop your client Excel (.xlsx) or CSV spreadsheet. The smart fuzzy engine auto-maps your 48 column headers. Verify the mapping and click "Confirm Mapping".',
    'Workflow Step 2 -> "Upload Register"'
  );

  renderStepItem(
    'STAGE 3',
    'Validate Calculations & Review Flags',
    'Go to "Validate Payroll". The system checks: Gross == Basic + HRA + Allowances, Net == Gross - Deductions, and the 50% Basic salary rule. Review flagged rows in the Discrepancy Center.',
    'Workflow Step 3 -> "Validate Payroll"'
  );

  renderStepItem(
    'STAGE 4',
    '1-Click Generate All Statutory Returns',
    'Click "Generate All". In under one second, the engine derives EPF (12%), EPS (8.33%), EDLI (0.5%), ESIC (0.75%), State Professional Tax, and Section 192 TDS across all employees.',
    'Workflow Step 4 -> "Generate All"'
  );

  renderStepItem(
    'STAGE 5',
    'Period Reconciliation & Variance Audit',
    'Navigate to "Reconciliation". Compare previous month vs current month gross payouts, headcount shifts, and department cost centers. Ensure every variance is understood.',
    'Workflow Step 5 -> "Reconciliation"'
  );

  renderStepItem(
    'STAGE 6',
    'Final Sign-Off & Download Package',
    'Go to "Download Package". Verify the 12 disbursement readiness checks. Download the HDFC NEFT/RTGS payment CSV file, EPFO ECR .txt return, and the complete Master ZIP package.',
    'Workflow Step 6 -> "Download All"'
  );

  renderSubheading('How to Resolve Common Discrepancy Flags');
  renderBullet('Negative Net Salary', 'Flagged when LOP or deductions exceed gross earnings. Open employee row and adjust LOP days or defer loan deduction.');
  renderBullet('Missing PAN Format', 'Flagged if PAN does not match regex. Section 206AA 20% penal tax is held until updated in the Employee Master.');
  renderBullet('Basic < 50% of CTC', 'Surplus allowance is tagged as "Deemed Wages" and added to statutory EPF wage calculation automatically.');

  renderCallout(
    'INSTANT RE-CALCULATION',
    'If you adjust any employee attendance, salary component, or tax profile, click the green "1-Click Update" button in the top header to instantly recalculate all statutory schedules.',
    'success'
  );
}

// =============================================================================
// PAGE 4: CHAPTER 3 - ATTENDANCE, SHIFTS & BIOMETRIC PUNCHES GUIDE
// =============================================================================
function renderPage4_AttendanceAndRoster() {
  doc.addPage();
  renderSectionHeader('3', 'Attendance, Shift Schedules & Biometrics Guide', 'Time Management');

  renderParagraph(
    'The portal includes a dual-roster attendance engine that synchronizes biometric access terminal punches, tracks grace marks, and enforces Indian factory labour laws:'
  );

  renderSubheading('1. Front-End Shift Operations (Fixed Shift: 09:30 AM - 06:30 PM)');
  renderBullet('Fixed Timing', '09:30 AM arrival to 06:30 PM departure (total 9.0 hours on premises, including 1.0 hour lunch).');
  renderBullet('The 6 Grace Instances Quota', 'Employees are permitted up to 15 minutes arrival delay (until 09:45 AM) for a maximum of 6 times per month.');
  renderBullet('7th Late Arrival Penalty', 'Upon logging the 7th late punch in a single calendar month, an automated half-day loss-of-pay (0.5 LOP) is applied.');

  renderSubheading('2. Back-End Shift Operations (Flexible Window: 08:00 AM - 08:00 PM)');
  renderBullet('Flexible Arrival Band', 'Employees can punch in anytime between 08:00 AM and 11:00 AM, provided they complete 9 hours before 08:00 PM.');
  renderBullet('Daily Duration Mandate', 'Exactly 9.0 consecutive hours on premises (8.0 hours effective work + 60 minutes auto-deducted lunch).');
  renderBullet('The 48-Hour Saturday Week-Off Rule', 'Employees logging >= 48.0 effective hours Mon-Fri earn a Paid Saturday Off with zero LOP deducted.');

  renderSubheading('3. Biometric Punch Ingestion & Pairing Workflow');
  renderTable(
    ['Step #', 'Operator Action', 'Expected Result & Feedback'],
    [
      ['Step 1', 'Navigate to "Roster & Biometrics" tab.', 'Displays the daily attendance grid and punch status summary.'],
      ['Step 2', 'Click "Upload Biometric Punches (.xlsx / .csv)".', 'Opens file selector to import punch logs from ZKTeco, Essl, or Matrix.'],
      ['Step 3', 'Verify First In & Last Out pairings.', 'System auto-pairs punches, subtracts 60m lunch, and computes net hours.'],
      ['Step 4', 'Inspect Grace Marks & Saturday Off badges.', 'Green "Saturday Off" badge appears for staff with >= 48 weekly hours.'],
    ],
    [16, 78, 88],
    5.6
  );

  renderSubheading('4. Managing Attendance Regularization Requests');
  renderParagraph(
    'When employees miss a biometric punch due to kiosk errors or client outdoor duty, they submit a Regularization Request. HR can review, approve, or reject these requests with one click in the "Attendance Regularization" view.'
  );

  renderCallout(
    'AUTOMATED LOP TO PAYROLL SYNC',
    'All approved regularizations and penal LOP deductions synchronize automatically into the Master Salary Register. You do not need to manually calculate LOP rupee amounts.',
    'info'
  );
}

// =============================================================================
// PAGE 5: CHAPTER 4 - NEW JOINEE ENROLLMENT & CTC STRUCTURE GUIDE
// =============================================================================
function renderPage5_NewJoinees() {
  doc.addPage();
  renderSectionHeader('4', 'New Joinee Enrollment & 50% Basic CTC Guide', 'Onboarding & CTC');

  renderParagraph(
    'Enrolling new employees is handled through the New Joinee Master (NewJoineeMasterView.tsx). The system ensures that every salary structure complies with the Indian Code on Wages 2019:'
  );

  renderSubheading('Method A: Single Entry Online Form (1 to 2 New Hires)');
  renderStepItem(
    'STEP 1',
    'Open New Joinee Master Tab',
    'Click "New Joinees" in the top navigation tabs to open the interactive onboarding screen.',
    'Navigation Tabs -> "New Joinees"'
  );

  renderStepItem(
    'STEP 2',
    'Enter Demographic & Identity Details',
    'Fill in Employee Code, Full Name, Gender, Department, Designation, Date of Joining, and Location.',
    'Personal Details Section'
  );

  renderStepItem(
    'STEP 3',
    'Enter Statutory Identifiers & Bank Details',
    'Input PAN (10 chars), UAN (12 digits), Bank Name, Bank Account Number, and IFSC Code (11 chars).',
    'Bank & Statutory Section'
  );

  renderStepItem(
    'STEP 4',
    'Enter Annual CTC & Auto-Generate 50% Basic',
    'Enter annual package (e.g. Rs 12,00,000). The system automatically allocates Basic = 50%, HRA = 25%, and Special Allowance = 25%.',
    'CTC Simulator Card'
  );

  renderStepItem(
    'STEP 5',
    'Click "Enroll New Joinee" to Sync',
    'Click the blue "Enroll New Joinee" button. The new employee is immediately appended to the active register with zero LOP.',
    'Blue "Enroll New Joinee" Button'
  );

  renderSubheading('Method B: Bulk Excel Joinee Upload (10 to 100+ Hires)');
  renderBullet('Download Joinee Template', 'Click "Download Joinee Template (.xlsx)" to receive the pre-formatted mass onboarding spreadsheet.');
  renderBullet('Populate & Drop File', 'Fill in employee rows and drop the spreadsheet into the bulk upload dropzone.');
  renderBullet('Instant Register Sync', 'The platform parses all rows, verifies duplicate employee codes, checks PAN formats, and enlists all joinees in one click.');

  renderSubheading('The Indian Code on Wages 2019 (50% Basic Rule) Breakdown');
  renderParagraph(
    'Under statutory regulations, Basic Salary + DA must equal at least 50% of monthly CTC. If excluded allowances (HRA, Special Allowance) exceed 50%, the surplus is deemed as wages, protecting retirement savings (EPF and Gratuity).'
  );

  renderCallout(
    'INSTANT HEADCOUNT & WAGE BILL UPDATE',
    'Enrolling a new joiner automatically updates company headcount statistics, department budgets, and the next payroll cycle\'s statutory contribution projections.',
    'success'
  );
}

// =============================================================================
// PAGE 6: CHAPTER 5 - DEDICATED EMPLOYEE SELF-SERVICE USER GUIDE
// =============================================================================
function renderPage6_EmployeeGuide() {
  doc.addPage();
  renderSectionHeader('5', 'Dedicated Employee Self-Service User Guide', 'Employee Self-Service');

  renderParagraph(
    'Every regular employee has private access to their personal Employee Self-Service Portal (EmployeePortalView.tsx). This guide explains how employees can perform everyday HR tasks independently:'
  );

  renderSubheading('How to Use the 12 Employee Self-Service Modules');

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
    [48, 134],
    5.4
  );

  renderSubheading('Step-by-Step Instructions for Frequent Employee Tasks');
  renderBullet('How to Download Your Payslip', 'Click "Digital Payslips" -> Choose Month and Year -> Click the blue "Download Payslip PDF" button.');
  renderBullet('How to Apply for Leave', 'Click "Leave Management" -> Click "Apply for Leave" -> Select Casual/Sick/Annual -> Pick dates -> Enter reason -> Submit.');
  renderBullet('How to Submit Regularization', 'Click "Attendance Regularization" -> Select date with missed punch -> Enter check-in/out times -> Submit for HR approval.');
  renderBullet('How to Ask Policy Questions', 'Click "Ask HR Assistant" -> Type your question (e.g. "What is our maternity leave policy?") -> Receive instant policy citation.');

  renderCallout(
    'EMPLOYEE DATA PRIVACY GUARANTEE',
    'Your employee session is cryptographically restricted to your personal Employee ID. You can never view other employees\' salaries, attendance records, or administrative files.',
    'info'
  );
}

// =============================================================================
// PAGE 7: CHAPTER 6 - REPORTS, BANK PAYOUT & TROUBLESHOOTING FAQ
// =============================================================================
function renderPage7_ReportsAndFAQ() {
  doc.addPage();
  renderSectionHeader('6', 'Reports Center, Bank Payout & Troubleshooting', 'Reports & Help');

  renderParagraph(
    'The Centralized Reports Center generates 12 official enterprise documents for corporate disbursement, statutory filing, and management sign-off:'
  );

  renderSubheading('1. Downloading Final Payout & Statutory Filing Artifacts');
  renderBullet('Corporate NEFT Bank File', 'Click "Download Bank NEFT File" to export the official HDFC/Corporate CMS CSV batch payment sheet.');
  renderBullet('EPFO ECR Text Return', 'Click "Download ECR File" to export the government-mandated #~# delimited return for EPFO upload.');
  renderBullet('ESIC Monthly Schedule', 'Click "Download ESIC Schedule" for the monthly contribution return of employees with gross <= Rs 21,000.');
  renderBullet('Master Payroll ZIP Package', 'Click "Download Complete Package" to bundle all Excel registers, bank files, and payslip PDFs into one ZIP.');

  renderSubheading('2. Frequently Asked User Questions (FAQ)');
  renderTable(
    ['Question / Problem Scenario', 'System Cause & Recommended User Action'],
    [
      ['Why does an employee show 0.5 LOP?', 'Employee utilized all 6 grace marks in the Front-End shift; the 7th late punch incurred 0.5 LOP.'],
      ['Why was 20% TDS deducted?', 'Employee lacks a valid 10-character PAN. Section 206AA penal rate applies until PAN is updated.'],
      ['How do Back-End staff earn Saturday off?', 'They must log at least 48.0 effective hours Mon-Fri. The system auto-tags Saturday as Paid Off.'],
      ['What if an Excel column header changed?', 'Click "Map Columns" in the upload view. Adjust the mapping; the system remembers it for future cycles.'],
      ['How to reflect manual attendance edits?', 'Click the green "1-Click Update" button in the header to re-synchronize all statutory returns.'],
    ],
    [58, 124],
    5.8
  );

  renderSubheading('3. Global Keyboard Shortcuts for Fast Navigation');
  renderBullet('Ctrl + K (or Cmd + K)', 'Opens the Global Quick Action Command Palette for rapid navigation to any tab or employee.');
  renderBullet('Alt + 1 to Alt + 6', 'Direct hotkeys to jump through Workflow Steps 1 to 6 (Upload, Validation, Statutory, Reconciliation).');
  renderBullet('Esc', 'Closes any open modal (Column Mapping, New Joinee, Customization Request).');

  y += 1.5;
  renderCallout(
    'MONTHLY RELEASE SIGN-OFF CHECKLIST',
    'Before executing corporate bank transfer: 1. Ensure zero unresolved flags in Discrepancy Center; 2. Cross-verify bank file total with net salary; 3. Verify EPFO ECR total matches statutory challan; 4. Obtain Executive Director sign-off.',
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
      doc.text('PAYROLL & HRMS PORTAL - END-USER OPERATIONAL GUIDE', MARGIN_LEFT, 9.5);
      doc.text('PRACTICAL OPERATOR & EMPLOYEE MANUAL', PAGE_WIDTH - MARGIN_RIGHT, 9.5, { align: 'right' });
    }

    // Running footer on all pages
    doc.setDrawColor(COLORS.slate200[0], COLORS.slate200[1], COLORS.slate200[2]);
    doc.setLineWidth(0.3);
    doc.line(MARGIN_LEFT, PAGE_HEIGHT - 11.5, PAGE_WIDTH - MARGIN_RIGHT, PAGE_HEIGHT - 11.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(COLORS.slate500[0], COLORS.slate500[1], COLORS.slate500[2]);
    doc.text('NexGen Technologies India Pvt Ltd © 2026-27 | End-User Practical Operations Guide', MARGIN_LEFT, PAGE_HEIGHT - 7.5);
    doc.text(`Page ${p} of ${totalPages}`, PAGE_WIDTH - MARGIN_RIGHT, PAGE_HEIGHT - 7.5, { align: 'right' });
  }
}

// -----------------------------------------------------------------------------
// EXECUTE GENERATION
// -----------------------------------------------------------------------------
console.log('Generating 7-page practical End-User Guide PDF...');

renderPage1_UserGuideCover();
renderPage2_LoginAndAccess();
renderPage3_PayrollRun();
renderPage4_AttendanceAndRoster();
renderPage5_NewJoinees();
renderPage6_EmployeeGuide();
renderPage7_ReportsAndFAQ();

drawAllPageDecorations();

const pdfBytes = doc.output('arraybuffer');
fs.writeFileSync(OUTPUT_PDF_PATH, Buffer.from(pdfBytes));

console.log(`\n=========================================================`);
console.log(` SUCCESS: 7-Page Practical User Guide PDF Generated!`);
console.log(` Path: ${OUTPUT_PDF_PATH}`);
console.log(` Total Dedicated Pages: ${doc.getNumberOfPages()}`);
console.log(` File Size: ${Math.round(pdfBytes.byteLength / 1024)} KB`);
console.log(`=========================================================\n`);

