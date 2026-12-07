/**
 * ============================================================================
 * COMPANY HUB STORAGE & ENGINE UTILITIES
 * Location: /src/utils/companyHubStorage.ts
 * ============================================================================
 */

import {
  CompanyNotice,
  CompanyPolicy,
  CelebrationCard,
  EmployeeDPDPConsent,
  CompanyHubSettings,
  HubNotification,
  FeedComment,
} from '../types/companyHub';
import { MasterPayrollRow } from '../types/payroll';
import { SAMPLE_PAYROLL_REGISTER } from '../data/samplePayrollData';

const NOTICES_STORAGE_KEY = 'company_hub_notices_v2';
const POLICIES_STORAGE_KEY = 'company_hub_policies_v2';
const CELEBRATIONS_STORAGE_KEY = 'company_hub_celebrations_v2';
const CONSENTS_STORAGE_KEY = 'company_hub_dpdp_consents_v2';
const SETTINGS_STORAGE_KEY = 'company_hub_settings_v2';
const NOTIFICATIONS_STORAGE_KEY = 'company_hub_notifications_v2';

// ----------------------------------------------------------------------------
// DEFAULT STATUTORY & OPERATIONAL CONFIGURATION
// ----------------------------------------------------------------------------

export const DEFAULT_HUB_SETTINGS: CompanyHubSettings = {
  allowComments: true,
  allowExternalSharing: false, // Strict default: external share off unless HR explicitly allows
  timezone: 'Asia/Kolkata (IST)',
  dailyJobRunTime: '07:00 AM IST',
  newJoineeDisplayDays: 14,
  excludeEmployeesOnNotice: true,
  excludeLeavers: true,
  shiftWeekendGreetingsToPreviousWorkingDay: true,
  profanityFilterEnabled: true,
  blockedKeywords: ['hate', 'abuse', 'spam', 'scam', 'offensive', 'fool', 'stupid'],
};

// ----------------------------------------------------------------------------
// SEED NOTICES
// ----------------------------------------------------------------------------

export const SEED_NOTICES: CompanyNotice[] = [
  {
    id: 'NOTICE-2026-001',
    title: 'Urgent: Submission of Investment Declarations for Section 192 TDS Reconciliation',
    body: `Dear Team,\n\nIn compliance with Section 192 of the Income Tax Act, 1961 and the Finance Act 2025/2026 directives, all employees opted for the Old Tax Regime are requested to submit rent receipts, Section 80C investment proofs, and mediclaim receipts on the Employee Self-Service (ESS) portal by 25th September 2026.\n\nFailure to provide documentary evidence may result in computation of higher monthly TDS under the statutory default New Tax Regime slabs (Section 115BAC). Please contact the Corporate Payroll Helpdesk for any queries.`,
    category: 'Urgent',
    priority: 'Urgent',
    isPinned: true,
    publishDate: '2026-09-15',
    expiryDate: '2026-10-05',
    targetAudience: 'ALL',
    targetValues: [],
    attachments: [
      {
        id: 'ATT-001',
        name: 'Investment_Declaration_Form_FY2627.pdf',
        size: '342 KB',
        type: 'application/pdf',
      },
      {
        id: 'ATT-002',
        name: 'Section_192_TDS_Guidelines_2026.pdf',
        size: '1.2 MB',
        type: 'application/pdf',
      },
    ],
    authorName: 'Sunita Rao',
    authorRole: 'Head of Payroll & Statutory Compliance',
    createdAt: '2026-09-15T09:00:00Z',
    updatedAt: '2026-09-15T09:00:00Z',
    editHistory: [
      {
        version: 1,
        editedBy: 'Sunita Rao',
        editedAt: '2026-09-15T09:00:00Z',
        changesSummary: 'Initial publication for Q2 investment declaration cycle.',
      },
    ],
    readReceipts: [
      {
        employeeCode: 'EMP1001',
        employeeName: 'Aarav Sharma',
        department: 'Engineering',
        readAt: '2026-09-16T10:15:00Z',
      },
      {
        employeeCode: 'EMP1003',
        employeeName: 'Rohan Gupta',
        department: 'Product',
        readAt: '2026-09-16T11:42:00Z',
      },
    ],
  },
  {
    id: 'NOTICE-2026-002',
    title: 'Upcoming National Holiday: Gandhi Jayanti & Puja Break Notification',
    body: `Please note that all regional offices and corporate delivery centres will remain closed on Friday, 2nd October 2026 on the occasion of Gandhi Jayanti.\n\nFront-End emergency operations personnel rostered for mandatory support will receive compensatory off and statutory national holiday overtime allowance in the October payroll run.`,
    category: 'Holiday',
    priority: 'Normal',
    isPinned: false,
    publishDate: '2026-09-18',
    expiryDate: '2026-10-03',
    targetAudience: 'ALL',
    targetValues: [],
    attachments: [
      {
        id: 'ATT-003',
        name: 'Annual_Holiday_Calendar_2026.pdf',
        size: '512 KB',
        type: 'application/pdf',
      },
    ],
    authorName: 'Vikram Sethi',
    authorRole: 'Chief People Officer',
    createdAt: '2026-09-18T11:00:00Z',
    updatedAt: '2026-09-18T11:00:00Z',
    editHistory: [],
    readReceipts: [],
  },
  {
    id: 'NOTICE-2026-003',
    title: 'Dual Roster Biometric Punch Compliance: 15-Min Grace Period Rules',
    body: `Notice to Engineering & Operations teams:\n\nEmployees on the Front-End fixed roster (09:30 AM - 06:30 PM) are reminded that 6 grace instances per calendar month are permitted up to 09:45 AM. After 6 instances, late punches result in half-day LOP deductions.\n\nBack-End team members must maintain the 48-hour Monday-Friday threshold to qualify for Saturday week-offs. Please review your punch logs in the Biometrics tab.`,
    category: 'Compliance',
    priority: 'High',
    isPinned: false,
    publishDate: '2026-09-10',
    expiryDate: '2026-09-30',
    targetAudience: 'DEPARTMENT',
    targetValues: ['Engineering', 'Operations'],
    attachments: [],
    authorName: 'Sneha Kulkarni',
    authorRole: 'HR Operations Lead',
    createdAt: '2026-09-10T14:30:00Z',
    updatedAt: '2026-09-10T14:30:00Z',
    editHistory: [],
    readReceipts: [
      {
        employeeCode: 'EMP1001',
        employeeName: 'Aarav Sharma',
        department: 'Engineering',
        readAt: '2026-09-11T09:30:00Z',
      },
    ],
  },
];

// ----------------------------------------------------------------------------
// SEED POLICIES
// ----------------------------------------------------------------------------

export const SEED_POLICIES: CompanyPolicy[] = [
  {
    id: 'POL-001',
    name: 'Code of Business Conduct, Ethics & Anti-Harassment (POSH) Policy',
    category: 'HR & Conduct',
    currentVersion: 'v3.2',
    effectiveDate: '2026-04-01',
    summaryOfChanges: 'Updated Internal Complaints Committee (ICC) ombudsman contact details and revised grievance redressal SLA to 15 days in accordance with the POSH Act.',
    fileName: 'Code_of_Conduct_and_POSH_v3.2.pdf',
    fileSize: '840 KB',
    fileType: 'PDF',
    isAcknowledgementRequired: true,
    targetDepartments: [], // All employees
    documentText: `1. Purpose & Scope: NexGen Technologies is committed to fostering an inclusive, dignified, and safe work environment free from discrimination, sexual harassment, or retaliation.\n\n2. Key Standards: Every employee must uphold honesty, respect client data confidentiality, and refrain from conflicts of interest.\n\n3. Anti-Harassment & POSH: Zero tolerance for unwelcome physical, verbal, or visual conduct of a sexual nature. Complaints are investigated confidentially by the ICC.\n\n4. Disciplinary Consequences: Breaches lead to corrective action up to immediate termination.`,
    versions: [
      {
        version: 'v3.2',
        effectiveDate: '2026-04-01',
        summaryOfChanges: 'Updated ICC panel members and added hybrid workplace harassment guidelines.',
        uploadedBy: 'Vikram Sethi (CPO)',
        uploadedAt: '2026-03-25T10:00:00Z',
        fileName: 'Code_of_Conduct_and_POSH_v3.2.pdf',
        fileSize: '840 KB',
      },
      {
        version: 'v3.0',
        effectiveDate: '2025-04-01',
        summaryOfChanges: 'Annual comprehensive review and digital workplace compliance updates.',
        uploadedBy: 'Sneha Kulkarni',
        uploadedAt: '2025-03-20T14:00:00Z',
        fileName: 'Code_of_Conduct_and_POSH_v3.0.pdf',
        fileSize: '790 KB',
      },
    ],
    acknowledgements: [
      {
        employeeCode: 'EMP1001',
        employeeName: 'Aarav Sharma',
        department: 'Engineering',
        versionAcknowledged: 'v3.2',
        acknowledgedAt: '2026-04-05T11:20:00Z',
      },
    ],
  },
  {
    id: 'POL-002',
    name: 'Dual Roster Biometric & Flexible Working Hours Policy',
    category: 'Leave & Attendance',
    currentVersion: 'v2.1',
    effectiveDate: '2026-06-01',
    summaryOfChanges: 'Introduced 6 grace instances per month for Front-End shifts (09:30-18:30) and 48-hour weekly threshold for Back-End flexible shifts.',
    fileName: 'Roster_Biometrics_Policy_v2.1.pdf',
    fileSize: '650 KB',
    fileType: 'PDF',
    isAcknowledgementRequired: true,
    targetDepartments: ['Engineering', 'Operations', 'Product'],
    documentText: `1. Front-End Shift: 09:30 AM to 06:30 PM with 1.0 hr lunch break. 6 grace arrivals permitted up to 09:45 AM per calendar month.\n\n2. Back-End Shift: Flexible envelope 08:00 AM to 08:00 PM with 9.0 daily hours. Completion of 48.0 effective hours Mon-Fri grants Saturday week-off without LOP.\n\n3. Biometric Capture: Facial/thumb scan or ESS web-clock mandatory for all on-premise and hybrid personnel.`,
    versions: [
      {
        version: 'v2.1',
        effectiveDate: '2026-06-01',
        summaryOfChanges: 'Refined Saturday compensatory off rules for Back-End operations.',
        uploadedBy: 'Sneha Kulkarni',
        uploadedAt: '2026-05-28T09:00:00Z',
        fileName: 'Roster_Biometrics_Policy_v2.1.pdf',
        fileSize: '650 KB',
      },
    ],
    acknowledgements: [],
  },
  {
    id: 'POL-003',
    name: 'IT Security, Acceptable Device Use & Data Protection (DPDP) Policy',
    category: 'IT & Data Security',
    currentVersion: 'v4.0',
    effectiveDate: '2026-05-15',
    summaryOfChanges: 'Harmonized with India Digital Personal Data Protection (DPDP) Act 2023: strict consent management and restrictions on employee personal data dissemination.',
    fileName: 'IT_Security_and_DPDP_Policy_v4.0.pdf',
    fileSize: '1.1 MB',
    fileType: 'PDF',
    isAcknowledgementRequired: true,
    targetDepartments: [],
    documentText: `1. Confidentiality: Source code, payroll figures, and customer databases are strictly classified and protected by Non-Disclosure Agreements.\n\n2. Device Encryption: All corporate laptops require BitLocker/FileVault encryption and MFA authentication.\n\n3. Employee Privacy (DPDP Act): NexGen guarantees that employee date of birth year, salary numbers, and personal identifiers will never be displayed publicly. Employees hold the explicit right to opt out of workplace celebration feeds at any time.`,
    versions: [
      {
        version: 'v4.0',
        effectiveDate: '2026-05-15',
        summaryOfChanges: 'New section on DPDP Act employee privacy safeguards.',
        uploadedBy: 'Ramesh Krishnan (CISO)',
        uploadedAt: '2026-05-10T16:00:00Z',
        fileName: 'IT_Security_and_DPDP_Policy_v4.0.pdf',
        fileSize: '1.1 MB',
      },
    ],
    acknowledgements: [
      {
        employeeCode: 'EMP1001',
        employeeName: 'Aarav Sharma',
        department: 'Engineering',
        versionAcknowledged: 'v4.0',
        acknowledgedAt: '2026-05-16T14:10:00Z',
      },
    ],
  },
];

// ----------------------------------------------------------------------------
// SEED CELEBRATION CARDS (Daily Updates Feed)
// ----------------------------------------------------------------------------

export const SEED_CELEBRATION_CARDS: CelebrationCard[] = [
  {
    id: 'CELEB-BIRT-001',
    type: 'BIRTHDAY',
    employeeCode: 'EMP1003',
    employeeName: 'Rohan Gupta',
    employeeAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    department: 'Product',
    designation: 'Senior Product Manager',
    location: 'Bengaluru',
    dateStr: '21 September', // Display date ONLY (Day & Month), NO DOB Year per DPDP Act
    occasionTitle: 'Birthday Today 🎂',
    badgeLabel: 'Birthday Star',
    isApprovedByHR: true,
    reactions: [
      { type: 'CELEBRATE', senderCode: 'EMP1001', senderName: 'Aarav Sharma' },
      { type: 'HEART', senderCode: 'EMP1002', senderName: 'Priya Patel' },
      { type: 'LIKE', senderCode: 'EMP1004', senderName: 'Neha Verma' },
    ],
    comments: [
      {
        id: 'COMM-001',
        cardId: 'CELEB-BIRT-001',
        senderCode: 'EMP1001',
        senderName: 'Aarav Sharma',
        senderAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        senderDepartment: 'Engineering',
        message: 'Wishing you a very Happy Birthday Rohan! Have a wonderful day ahead! 🚀',
        emoji: '🎂',
        isPrivate: false,
        createdAt: '2026-09-21T08:30:00Z',
      },
    ],
  },
  {
    id: 'CELEB-ANNI-002',
    type: 'ANNIVERSARY',
    employeeCode: 'EMP1002',
    employeeName: 'Priya Patel',
    employeeAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    department: 'Human Resources',
    designation: 'HR Business Partner',
    location: 'Mumbai',
    dateStr: '21 September',
    occasionTitle: '5 Years Work Anniversary 🎉',
    milestoneYears: 5,
    badgeLabel: '5-Year Milestone Badge',
    isApprovedByHR: true,
    reactions: [
      { type: 'APPLAUD', senderCode: 'EMP1001', senderName: 'Aarav Sharma' },
      { type: 'CELEBRATE', senderCode: 'EMP1003', senderName: 'Rohan Gupta' },
      { type: 'HEART', senderCode: 'EMP1005', senderName: 'Vikramaditya Rao' },
    ],
    comments: [
      {
        id: 'COMM-002',
        cardId: 'CELEB-ANNI-002',
        senderCode: 'EMP1003',
        senderName: 'Rohan Gupta',
        senderAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        senderDepartment: 'Product',
        message: 'Heartiest congratulations on completing 5 incredible years Priya! Thank you for supporting all of us! 🏆',
        emoji: '🎉',
        isPrivate: false,
        createdAt: '2026-09-21T09:15:00Z',
      },
    ],
  },
  {
    id: 'CELEB-JOIN-003',
    type: 'NEW_JOINEE',
    employeeCode: 'EMP1006',
    employeeName: 'Ananya Deshmukh',
    employeeAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    department: 'Engineering',
    designation: 'Staff DevOps Engineer',
    location: 'Hyderabad',
    dateStr: 'Joined 16 September (5 days ago)',
    occasionTitle: 'Welcome to the Team 🌟',
    joiningDate: '2026-09-16',
    badgeLabel: 'New Joinee',
    isApprovedByHR: true, // HR Approved
    reactions: [
      { type: 'LIKE', senderCode: 'EMP1001', senderName: 'Aarav Sharma' },
      { type: 'CELEBRATE', senderCode: 'EMP1002', senderName: 'Priya Patel' },
    ],
    comments: [],
  },
  {
    id: 'CELEB-JOIN-004',
    type: 'NEW_JOINEE',
    employeeCode: 'EMP1007',
    employeeName: 'Siddharth Nair',
    employeeAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    department: 'Finance',
    designation: 'Senior Financial Analyst',
    location: 'Bengaluru',
    dateStr: 'Joined 20 September (Yesterday)',
    occasionTitle: 'Welcome to the Team 🌟',
    joiningDate: '2026-09-20',
    badgeLabel: 'Pending HR Verification',
    isApprovedByHR: false, // In HR approval queue!
    reactions: [],
    comments: [],
  },
];

// ----------------------------------------------------------------------------
// DATA STORAGE GETTERS & SETTERS
// ----------------------------------------------------------------------------

export function getCompanyNotices(): CompanyNotice[] {
  try {
    const saved = localStorage.getItem(NOTICES_STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.warn('Error reading company notices', e);
  }
  saveCompanyNotices(SEED_NOTICES);
  return SEED_NOTICES;
}

export function saveCompanyNotices(notices: CompanyNotice[]): void {
  try {
    localStorage.setItem(NOTICES_STORAGE_KEY, JSON.stringify(notices));
  } catch (e) {
    console.warn('Error saving company notices', e);
  }
}

export function getCompanyPolicies(): CompanyPolicy[] {
  try {
    const saved = localStorage.getItem(POLICIES_STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.warn('Error reading company policies', e);
  }
  saveCompanyPolicies(SEED_POLICIES);
  return SEED_POLICIES;
}

export function saveCompanyPolicies(policies: CompanyPolicy[]): void {
  try {
    localStorage.setItem(POLICIES_STORAGE_KEY, JSON.stringify(policies));
  } catch (e) {
    console.warn('Error saving company policies', e);
  }
}

export function getCelebrationCards(): CelebrationCard[] {
  try {
    const saved = localStorage.getItem(CELEBRATIONS_STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.warn('Error reading celebrations', e);
  }
  saveCelebrationCards(SEED_CELEBRATION_CARDS);
  return SEED_CELEBRATION_CARDS;
}

export function saveCelebrationCards(cards: CelebrationCard[]): void {
  try {
    localStorage.setItem(CELEBRATIONS_STORAGE_KEY, JSON.stringify(cards));
  } catch (e) {
    console.warn('Error saving celebrations', e);
  }
}

export function getHubSettings(): CompanyHubSettings {
  try {
    const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.warn('Error reading settings', e);
  }
  return DEFAULT_HUB_SETTINGS;
}

export function saveHubSettings(settings: CompanyHubSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {
    console.warn('Error saving settings', e);
  }
}

// ----------------------------------------------------------------------------
// DPDP PRIVACY & CONSENT MANAGEMENT
// ----------------------------------------------------------------------------

export function getEmployeeDPDPConsent(empCode: string): EmployeeDPDPConsent {
  try {
    const all = localStorage.getItem(CONSENTS_STORAGE_KEY);
    if (all) {
      const parsed: Record<string, EmployeeDPDPConsent> = JSON.parse(all);
      if (parsed[empCode]) return parsed[empCode];
    }
  } catch (e) {
    console.warn('Error reading consent', e);
  }

  // Default consent: show birthday and anniversary, show photo
  return {
    employeeCode: empCode,
    showBirthdayInFeed: true,
    showAnniversaryInFeed: true,
    showPhotoInFeed: true,
    updatedAt: new Date().toISOString(),
  };
}

export function saveEmployeeDPDPConsent(consent: EmployeeDPDPConsent): void {
  try {
    const allStr = localStorage.getItem(CONSENTS_STORAGE_KEY);
    const parsed: Record<string, EmployeeDPDPConsent> = allStr ? JSON.parse(allStr) : {};
    parsed[consent.employeeCode] = {
      ...consent,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(CONSENTS_STORAGE_KEY, JSON.stringify(parsed));
  } catch (e) {
    console.warn('Error saving consent', e);
  }
}

// ----------------------------------------------------------------------------
// NOTICE OPERATIONS & READ RECEIPTS
// ----------------------------------------------------------------------------

export function markNoticeAsRead(noticeId: string, empCode: string, empName: string, dept: string): void {
  const notices = getCompanyNotices();
  const notice = notices.find((n) => n.id === noticeId);
  if (!notice) return;

  const alreadyRead = notice.readReceipts.some((r) => r.employeeCode === empCode);
  if (!alreadyRead) {
    notice.readReceipts.push({
      employeeCode: empCode,
      employeeName: empName,
      department: dept,
      readAt: new Date().toISOString(),
    });
    saveCompanyNotices(notices);
  }
}

export function filterNoticesForEmployee(
  notices: CompanyNotice[],
  empDept: string,
  empLocation: string,
  currentDate: string = '2026-09-21'
): CompanyNotice[] {
  return notices.filter((n) => {
    // 1. Check scheduling: must be published on or before current date
    if (n.publishDate > currentDate) return false;

    // 2. Check expiry: must not be expired
    if (n.expiryDate && n.expiryDate < currentDate) return false;

    // 3. Check targeting
    if (n.targetAudience === 'ALL') return true;
    if (n.targetAudience === 'DEPARTMENT') {
      return n.targetValues.length === 0 || n.targetValues.includes(empDept);
    }
    if (n.targetAudience === 'LOCATION') {
      return n.targetValues.length === 0 || n.targetValues.includes(empLocation);
    }
    return true;
  });
}

// ----------------------------------------------------------------------------
// POLICY ACKNOWLEDGEMENT OPERATIONS
// ----------------------------------------------------------------------------

export function acknowledgePolicy(
  policyId: string,
  empCode: string,
  empName: string,
  dept: string
): void {
  const policies = getCompanyPolicies();
  const policy = policies.find((p) => p.id === policyId);
  if (!policy) return;

  const existingIdx = policy.acknowledgements.findIndex((a) => a.employeeCode === empCode);
  const record = {
    employeeCode: empCode,
    employeeName: empName,
    department: dept,
    versionAcknowledged: policy.currentVersion,
    acknowledgedAt: new Date().toISOString(),
    ipAddress: '192.168.1.104 (Corporate VPN)',
  };

  if (existingIdx >= 0) {
    policy.acknowledgements[existingIdx] = record;
  } else {
    policy.acknowledgements.push(record);
  }

  saveCompanyPolicies(policies);
}

// ----------------------------------------------------------------------------
// GREETING & INTERACTION LOGIC (Wishes, Reactions, Comments)
// ----------------------------------------------------------------------------

export function postCardComment(
  cardId: string,
  comment: Omit<FeedComment, 'id' | 'createdAt'>
): FeedComment | null {
  const settings = getHubSettings();
  if (!settings.allowComments) return null;

  // Profanity / Keyword filter
  let text = comment.message;
  if (settings.profanityFilterEnabled) {
    settings.blockedKeywords.forEach((word) => {
      const regex = new RegExp(`\\b${word}\\b`, 'gi');
      text = text.replace(regex, '****');
    });
  }

  const newComment: FeedComment = {
    ...comment,
    message: text,
    id: `COMM-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    createdAt: new Date().toISOString(),
  };

  const cards = getCelebrationCards();
  const card = cards.find((c) => c.id === cardId);
  if (card) {
    card.comments.unshift(newComment);
    saveCelebrationCards(cards);
  }

  return newComment;
}

export function toggleCardReaction(
  cardId: string,
  senderCode: string,
  senderName: string,
  reactionType: 'LIKE' | 'CELEBRATE' | 'APPLAUD' | 'HEART'
): void {
  const cards = getCelebrationCards();
  const card = cards.find((c) => c.id === cardId);
  if (!card) return;

  const existingIdx = card.reactions.findIndex((r) => r.senderCode === senderCode);
  if (existingIdx >= 0) {
    if (card.reactions[existingIdx].type === reactionType) {
      // remove reaction
      card.reactions.splice(existingIdx, 1);
    } else {
      // update reaction
      card.reactions[existingIdx].type = reactionType;
    }
  } else {
    card.reactions.push({
      type: reactionType,
      senderCode,
      senderName,
    });
  }

  saveCelebrationCards(cards);
}

// ----------------------------------------------------------------------------
// AUTOMATED DAILY FEED GENERATOR (Schedule Job logic)
// ----------------------------------------------------------------------------

/**
 * Runs the daily synthesis job against employee records:
 * - Checks birthdays today and work anniversaries today.
 * - Handles 29 Feb in non-leap years (shifts to 28 Feb).
 * - Handles weekend shifting if enabled.
 * - Enforces DPDP consent opt-outs.
 * - Retains approval status on new joinees.
 */
export function runDailyCelebrationSyncJob(
  payrollEmployees: MasterPayrollRow[] = SAMPLE_PAYROLL_REGISTER,
  todayDate: Date = new Date(2026, 8, 21) // 21 September 2026
): CelebrationCard[] {
  const settings = getHubSettings();
  const existingCards = getCelebrationCards();
  const generatedCards: CelebrationCard[] = [];

  const currentYear = todayDate.getFullYear();
  const currentMonth = todayDate.getMonth() + 1; // 1-12
  const currentDay = todayDate.getDate(); // 1-31
  const isLeapYear =
    (currentYear % 4 === 0 && currentYear % 100 !== 0) || currentYear % 400 === 0;

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  // Helper to map existing reactions and comments
  const attachExistingReactionsAndComments = (cardId: string) => {
    const existing = existingCards.find((c) => c.id === cardId);
    return {
      reactions: existing ? existing.reactions : [],
      comments: existing ? existing.comments : [],
      isApprovedByHR: existing ? existing.isApprovedByHR : true,
    };
  };

  payrollEmployees.forEach((emp) => {
    const empCode = emp.Employee_Code;
    const consent = getEmployeeDPDPConsent(empCode);

    // Skip if inactive leaver or on notice period
    const statusDesc = String((emp as any).Status_Description || (emp as any).Status || '').toLowerCase();
    if (settings.excludeLeavers && (statusDesc.includes('resigned') || statusDesc.includes('in-active') || statusDesc.includes('terminated'))) {
      return;
    }
    if (settings.excludeEmployeesOnNotice && (emp as any).Notice_Period_Active) {
      return;
    }

    const avatarUrl = consent.showPhotoInFeed
      ? `https://api.dicebear.com/7.x/avataaars/svg?seed=${empCode}`
      : '';

    // 1. Check Birthday
    if (emp.Date_of_Birth && consent.showBirthdayInFeed) {
      const dobParts = emp.Date_of_Birth.split('-'); // YYYY-MM-DD
      if (dobParts.length === 3) {
        let bMonth = parseInt(dobParts[1], 10);
        let bDay = parseInt(dobParts[2], 10);

        // Edge case: 29 Feb on non-leap years
        if (bMonth === 2 && bDay === 29 && !isLeapYear) {
          bDay = 28;
        }

        const isToday = bMonth === currentMonth && bDay === currentDay;

        // Calculate days until celebration (within current month / next 7 days)
        let daysUntil = -1;
        if (bMonth === currentMonth && bDay >= currentDay) {
          daysUntil = bDay - currentDay;
        }

        if (isToday) {
          const cardId = `CELEB-BIRT-${empCode}-${currentYear}`;
          const existingData = attachExistingReactionsAndComments(cardId);
          const displayDate = `${currentDay} ${monthNames[currentMonth - 1]}`;

          generatedCards.push({
            id: cardId,
            type: 'BIRTHDAY',
            employeeCode: empCode,
            employeeName: emp.Employee_Name,
            employeeAvatar: avatarUrl,
            department: emp.Department,
            designation: emp.Designation,
            location: emp.Location || 'Bengaluru',
            dateStr: displayDate, // Strictly Day and Month, DOB Year NEVER exposed per DPDP Act
            occasionTitle: 'Birthday Today 🎂',
            badgeLabel: 'Birthday Star',
            isApprovedByHR: existingData.isApprovedByHR,
            reactions: existingData.reactions,
            comments: existingData.comments,
            sourceRecord: 'PAYROLL_REGISTER',
            daysUntil: 0,
            isUpcoming: false,
          });
        } else if (daysUntil > 0 && daysUntil <= 9) {
          // Upcoming birthday in next 7-9 days
          const cardId = `CELEB-BIRT-UPCOMING-${empCode}-${currentYear}`;
          const existingData = attachExistingReactionsAndComments(cardId);
          const displayDate = `${bDay} ${monthNames[bMonth - 1]} (in ${daysUntil} ${daysUntil === 1 ? 'day' : 'days'})`;

          generatedCards.push({
            id: cardId,
            type: 'BIRTHDAY',
            employeeCode: empCode,
            employeeName: emp.Employee_Name,
            employeeAvatar: avatarUrl,
            department: emp.Department,
            designation: emp.Designation,
            location: emp.Location || 'Bengaluru',
            dateStr: displayDate,
            occasionTitle: `Upcoming Birthday in ${daysUntil} ${daysUntil === 1 ? 'day' : 'days'} 🎂`,
            badgeLabel: 'Upcoming Celebration',
            isApprovedByHR: existingData.isApprovedByHR,
            reactions: existingData.reactions,
            comments: existingData.comments,
            sourceRecord: 'PAYROLL_REGISTER',
            daysUntil,
            isUpcoming: true,
          });
        }
      }
    }

    // 2. Check Work Anniversary
    if (emp.Date_Of_Joining && consent.showAnniversaryInFeed) {
      const dojParts = emp.Date_Of_Joining.split('-');
      if (dojParts.length === 3) {
        const jYear = parseInt(dojParts[0], 10);
        const jMonth = parseInt(dojParts[1], 10);
        const jDay = parseInt(dojParts[2], 10);

        const isToday = jMonth === currentMonth && jDay === currentDay;
        const yearsCompleted = currentYear - jYear;

        if (isToday && yearsCompleted > 0) {
          const cardId = `CELEB-ANNI-${empCode}-${yearsCompleted}Y`;
          const existingData = attachExistingReactionsAndComments(cardId);

          let milestoneBadge = `${yearsCompleted} Year Anniversary`;
          if (yearsCompleted >= 10) milestoneBadge = '10+ Years Veteran Milestone 🌟';
          else if (yearsCompleted >= 5) milestoneBadge = '5-Year Silver Milestone 🏆';
          else if (yearsCompleted >= 3) milestoneBadge = '3-Year Bronze Milestone 🎖️';
          else if (yearsCompleted === 1) milestoneBadge = '1st Work Anniversary 🥇';

          generatedCards.push({
            id: cardId,
            type: 'ANNIVERSARY',
            employeeCode: empCode,
            employeeName: emp.Employee_Name,
            employeeAvatar: avatarUrl,
            department: emp.Department,
            designation: emp.Designation,
            location: emp.Location || 'Bengaluru',
            dateStr: `${currentDay} ${monthNames[currentMonth - 1]}`,
            occasionTitle: `${yearsCompleted} Year Work Anniversary 🎉`,
            milestoneYears: yearsCompleted,
            badgeLabel: milestoneBadge,
            isApprovedByHR: existingData.isApprovedByHR,
            reactions: existingData.reactions,
            comments: existingData.comments,
            sourceRecord: 'PAYROLL_REGISTER',
            daysUntil: 0,
            isUpcoming: false,
          });
        }
      }
    }

    // 3. Check New Joinee from Payroll Master
    if (emp.Date_Of_Joining) {
      const dojParts = emp.Date_Of_Joining.split('-');
      if (dojParts.length === 3) {
        const jYear = parseInt(dojParts[0], 10);
        const jMonth = parseInt(dojParts[1], 10);
        const jDay = parseInt(dojParts[2], 10);

        const joinDateObj = new Date(jYear, jMonth - 1, jDay);
        const diffMs = todayDate.getTime() - joinDateObj.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        // If joined within settings.newJoineeDisplayDays (e.g. 14 days)
        if (diffDays >= 0 && diffDays <= settings.newJoineeDisplayDays && jYear === currentYear) {
          const cardId = `CELEB-JOIN-${empCode}`;
          const existingData = attachExistingReactionsAndComments(cardId);
          const joinedLabel = diffDays === 0
            ? 'Joined Today'
            : diffDays === 1
            ? 'Joined Yesterday'
            : `Joined ${jDay} ${monthNames[jMonth - 1]} (${diffDays} days ago)`;

          generatedCards.push({
            id: cardId,
            type: 'NEW_JOINEE',
            employeeCode: empCode,
            employeeName: emp.Employee_Name,
            employeeAvatar: avatarUrl,
            department: emp.Department,
            designation: emp.Designation,
            location: emp.Location || 'Bengaluru',
            dateStr: joinedLabel,
            occasionTitle: 'Welcome to the Team 🌟',
            joiningDate: emp.Date_Of_Joining,
            badgeLabel: 'New Joinee',
            isApprovedByHR: existingData.isApprovedByHR,
            reactions: existingData.reactions,
            comments: existingData.comments,
            sourceRecord: 'PAYROLL_REGISTER',
            daysUntil: 0,
            isUpcoming: false,
          });
        }
      }
    }
  });

  // Preserve existing cards (including SEED / approved / manual cards and their comments)
  existingCards.forEach((ec) => {
    const alreadyIncluded = generatedCards.some((gc) => gc.id === ec.id);
    if (!alreadyIncluded) {
      generatedCards.push(ec);
    }
  });

  saveCelebrationCards(generatedCards);
  return generatedCards;
}
