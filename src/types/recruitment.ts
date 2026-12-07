export type RequisitionStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'OPEN'
  | 'INTERVIEWING'
  | 'ON_HOLD'
  | 'FILLED'
  | 'CANCELLED';

export type RequisitionPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type EmploymentType = 'FULL_TIME' | 'CONTRACT' | 'INTERN' | 'REMOTE';

export type CandidateStage =
  | 'SOURCED'
  | 'SCREENING'
  | 'TECHNICAL_INTERVIEW'
  | 'MANAGERIAL_ROUND'
  | 'OFFER_STAGE'
  | 'HIRED'
  | 'REJECTED';

export type CandidateSource =
  | 'LINKEDIN'
  | 'EMPLOYEE_REFERRAL'
  | 'CAREER_PORTAL'
  | 'CAMPUS'
  | 'RECRUITMENT_AGENCY'
  | 'DIRECT';

export type ScorecardRecommendation =
  | 'STRONG_HIRE'
  | 'HIRE'
  | 'HOLD'
  | 'REJECT'
  | 'STRONG_REJECT';

export type OfferStatus =
  | 'NOT_INITIATED'
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'SENT_TO_CANDIDATE'
  | 'ACCEPTED'
  | 'DECLINED'
  | 'ENROLLED_TO_PAYROLL';

export type RecruitmentRole =
  | 'TA_HEAD'
  | 'HR_RECRUITER'
  | 'HIRING_MANAGER'
  | 'COMP_BENEFITS'
  | 'AUDITOR';

export interface RecruitmentRoleResponsibility {
  role: RecruitmentRole;
  title: string;
  badge: string;
  badgeColor: string;
  department: string;
  description: string;
  keyResponsibilities: string[];
  permissions: {
    canCreateRequisition: boolean;
    canApproveRequisition: boolean;
    canViewAllCandidates: boolean;
    canMoveCandidateStage: boolean;
    canScheduleInterview: boolean;
    canSubmitScorecard: boolean;
    canDraftOffer: boolean;
    canApproveOfferCTC: boolean;
    canEnrollToPayroll: boolean;
    canExportRecruitmentData: boolean;
    canOverrideSalaryBands: boolean;
    canManageRecruitmentRBAC: boolean;
  };
}

export interface JobRequisition {
  id: string;
  requisitionCode: string; // e.g. REQ-ENG-2026-001
  title: string;
  department: string;
  hiringManager: string;
  hiringManagerEmail: string;
  assignedRecruiter: string;
  openings: number;
  filledCount: number;
  experienceYears: string; // e.g. "3 - 5 Years"
  location: string;
  workMode: 'On-Site' | 'Hybrid' | 'Remote';
  employmentType: EmploymentType;
  budgetMinCTC: number; // in INR
  budgetMaxCTC: number; // in INR
  targetJoiningDate: string; // YYYY-MM-DD
  status: RequisitionStatus;
  priority: RequisitionPriority;
  jobDescription: string;
  requiredSkills: string[];
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
}

export interface InterviewScorecard {
  id: string;
  candidateId: string;
  interviewerName: string;
  interviewerRole: string;
  roundName: string; // e.g. "Technical Coding Round 1", "Managerial & Culture Fit"
  scheduledDate: string;
  scheduledTime: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  meetLink?: string;
  locationMode?: 'GOOGLE_MEET' | 'TEAMS' | 'IN_PERSON' | 'PHONE';
  ratings: {
    technicalSkills: number; // 1-5
    problemSolving: number; // 1-5
    communication: number; // 1-5
    cultureFit: number; // 1-5
  };
  recommendation?: ScorecardRecommendation;
  feedbackNotes: string;
  submittedAt?: string;
}

export interface OfferBreakdown {
  annualCTC: number;
  monthlyGross: number;
  basicSalary: number; // >= 50% of gross
  hra: number;
  specialAllowance: number;
  employerPFMonthly: number;
  employeePFMonthly: number;
  projectedMonthlyTDS: number;
  estimatedNetTakeHome: number;
  isLabourCodeCompliant: boolean;
  joiningBonus?: number;
  targetJoiningDate: string;
  offerReleaseDate: string;
  acceptanceDeadline: string;
  offerStatus: OfferStatus;
  approvedByComp?: string;
  approvedByTAHead?: string;
  enrolledJoineeId?: string;
}

export interface CandidateApplication {
  id: string;
  candidateCode: string; // e.g. CAND-1001
  name: string;
  email: string;
  phone: string;
  requisitionId: string;
  appliedRole: string;
  department: string;
  currentCompany: string;
  currentDesignation: string;
  totalExperienceYears: number;
  currentCTC: number; // in INR
  expectedCTC: number; // in INR
  noticePeriodDays: number;
  source: CandidateSource;
  stage: CandidateStage;
  stageStatus?: string; // e.g. "Screening: Passed", "Technical Round 1: Scheduled", "Offer Approved"
  rating: number; // 1-5
  skills: string[];
  assignedRecruiter: string;
  currentLocation: string;
  preferredLocation: string;
  resumeUrl?: string;
  scorecards: InterviewScorecard[];
  nextInterview?: {
    roundName: string;
    scheduledDate: string;
    scheduledTime: string;
    interviewerName: string;
    interviewerRole?: string;
    meetLink?: string;
    locationMode?: 'GOOGLE_MEET' | 'TEAMS' | 'IN_PERSON' | 'PHONE';
  };
  nextFollowUpAction?: string;
  offer?: OfferBreakdown;
  rejectionReason?: string;
  appliedDate: string;
  lastUpdated: string;
  notes: string[];
}

export interface RecruitmentAuditLog {
  id: string;
  timestamp: string;
  performedBy: string;
  performerRole: RecruitmentRole;
  action: string;
  targetType: 'REQUISITION' | 'CANDIDATE' | 'SCORECARD' | 'OFFER' | 'PAYROLL_ENROLL';
  targetId: string;
  summary: string;
  details: string;
}

export interface RecruitmentDashboardMetrics {
  totalOpenRequisitions: number;
  activeCandidatesPipeline: number;
  interviewsScheduledThisWeek: number;
  offersReleased: number;
  offersAccepted: number;
  hiredThisMonth: number;
  avgTimeToHireDays: number;
  offerAcceptanceRatePct: number;
  sourceEfficiency: { source: string; count: number; hires: number }[];
}
