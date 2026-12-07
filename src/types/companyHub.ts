/**
 * ============================================================================
 * COMPANY HUB TYPES & INTERFACES (Notices, Policies, Daily Updates, DPDP)
 * Location: /src/types/companyHub.ts
 * ============================================================================
 */

export type NoticeCategory =
  | 'General'
  | 'Payroll'
  | 'Holiday'
  | 'Compliance'
  | 'Event'
  | 'Urgent';

export type NoticePriority = 'Urgent' | 'High' | 'Normal';

export interface NoticeAttachment {
  id: string;
  name: string;
  size: string;
  type: string;
  url?: string;
}

export interface NoticeReadReceipt {
  employeeCode: string;
  employeeName: string;
  department: string;
  readAt: string;
}

export interface NoticeEditHistory {
  version: number;
  editedBy: string;
  editedAt: string;
  changesSummary: string;
}

export interface CompanyNotice {
  id: string;
  title: string;
  body: string;
  category: NoticeCategory;
  priority: NoticePriority;
  isPinned: boolean;
  publishDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  targetAudience: 'ALL' | 'DEPARTMENT' | 'LOCATION' | 'GRADE';
  targetValues: string[]; // e.g., ['Engineering', 'Operations'] or ['Bengaluru']
  attachments: NoticeAttachment[];
  authorName: string;
  authorRole: string;
  createdAt: string;
  updatedAt: string;
  editHistory: NoticeEditHistory[];
  readReceipts: NoticeReadReceipt[];
}

export type PolicyCategory =
  | 'HR & Conduct'
  | 'Leave & Attendance'
  | 'Payroll & Compensation'
  | 'IT & Data Security'
  | 'Statutory & Compliance'
  | 'Health & Safety';

export interface PolicyVersionRecord {
  version: string; // e.g. "v1.0", "v2.0"
  effectiveDate: string;
  summaryOfChanges: string;
  uploadedBy: string;
  uploadedAt: string;
  fileName: string;
  fileSize: string;
  documentContent?: string;
}

export interface PolicyAcknowledgement {
  employeeCode: string;
  employeeName: string;
  department: string;
  versionAcknowledged: string;
  acknowledgedAt: string; // ISO timestamp
  ipAddress?: string;
}

export interface CompanyPolicy {
  id: string;
  name: string;
  category: PolicyCategory;
  currentVersion: string;
  effectiveDate: string;
  summaryOfChanges: string;
  fileName: string;
  fileSize: string;
  fileType: 'PDF' | 'DOCX';
  isAcknowledgementRequired: boolean;
  targetDepartments: string[]; // empty means all
  documentText: string;
  versions: PolicyVersionRecord[];
  acknowledgements: PolicyAcknowledgement[];
  remindersSentCount?: number;
  lastReminderSentAt?: string;
}

export type CelebrationType = 'BIRTHDAY' | 'ANNIVERSARY' | 'NEW_JOINEE' | 'HOLIDAY';

export interface FeedComment {
  id: string;
  cardId: string;
  senderCode: string;
  senderName: string;
  senderAvatar: string;
  senderDepartment: string;
  message: string;
  emoji?: string;
  isPrivate: boolean; // if true, visible only to celebrated employee
  createdAt: string;
  isFlagged?: boolean;
  isModerated?: boolean;
}

export interface FeedReaction {
  type: 'LIKE' | 'CELEBRATE' | 'APPLAUD' | 'HEART';
  senderCode: string;
  senderName: string;
}

export interface CelebrationCard {
  id: string;
  type: CelebrationType;
  employeeCode: string;
  employeeName: string;
  employeeAvatar: string;
  department: string;
  designation: string;
  location: string;
  dateStr: string; // Display date: Day and Month only (e.g. "21 September") - DOB year NEVER exposed
  occasionTitle: string; // e.g. "Birthday Today", "5th Work Anniversary", "Welcome to the Team"
  milestoneYears?: number; // 1, 3, 5, 10+
  badgeLabel?: string;
  joiningDate?: string;
  isApprovedByHR: boolean; // For new joinees, requires HR approval before feed display
  reactions: FeedReaction[];
  comments: FeedComment[];
  isOptedOut?: boolean;
  isUpcoming?: boolean;
  daysUntil?: number;
  sourceRecord?: 'PAYROLL_REGISTER' | 'HR_MASTER' | 'MANUAL';
  isWeekendShifted?: boolean;
}

export interface EmployeeDPDPConsent {
  employeeCode: string;
  showBirthdayInFeed: boolean;
  showAnniversaryInFeed: boolean;
  showPhotoInFeed: boolean;
  updatedAt: string;
}

export interface CompanyHubSettings {
  allowComments: boolean;
  allowExternalSharing: boolean; // Off by default
  timezone: string; // "Asia/Kolkata (IST)"
  dailyJobRunTime: string; // "07:00 AM IST"
  newJoineeDisplayDays: number; // 7 to 14 days
  excludeEmployeesOnNotice: boolean;
  excludeLeavers: boolean;
  shiftWeekendGreetingsToPreviousWorkingDay: boolean;
  profanityFilterEnabled: boolean;
  blockedKeywords: string[];
}

export interface ShareableCardPayload {
  recipientName: string;
  recipientPhoto: string;
  recipientDesignation: string;
  recipientDepartment: string;
  occasionTitle: string;
  senderName: string;
  senderDepartment: string;
  message: string;
  templateTheme: 'indigo' | 'emerald' | 'sunset' | 'royal' | 'gold';
  badge?: string;
}

export interface HubNotification {
  id: string;
  title: string;
  message: string;
  type: 'URGENT_NOTICE' | 'POLICY_ACK_PENDING' | 'WISH_RECEIVED' | 'NEW_JOINEE';
  linkTab?: string;
  timestamp: string;
  isRead: boolean;
}
