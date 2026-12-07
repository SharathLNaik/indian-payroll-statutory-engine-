import React, { useState, useMemo } from 'react';
import {
  Users,
  Briefcase,
  UserCheck,
  UserPlus,
  ShieldCheck,
  ShieldAlert,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Download,
  Plus,
  Sliders,
  ChevronRight,
  ChevronDown,
  Building2,
  Landmark,
  IndianRupee,
  FileText,
  Calendar,
  Sparkles,
  ExternalLink,
  Lock,
  Unlock,
  Check,
  X,
  Eye,
  Edit3,
  Award,
  ArrowRight,
  TrendingUp,
  FileCheck2,
  CheckSquare,
  AlertCircle,
  HelpCircle,
  RotateCcw,
  Send,
  UserX,
  Video,
  Phone,
  Layers,
  Activity,
  ArrowLeft,
  CheckCircle,
  MessageSquare,
  CalendarDays,
} from 'lucide-react';
import {
  CandidateApplication,
  CandidateStage,
  JobRequisition,
  RecruitmentRole,
  RecruitmentAuditLog,
  InterviewScorecard,
  ScorecardRecommendation,
  OfferBreakdown,
} from '../types/recruitment';
import {
  RECRUITMENT_ROLE_RESPONSIBILITIES,
  SAMPLE_JOB_REQUISITIONS,
  SAMPLE_CANDIDATE_APPLICATIONS,
  SAMPLE_RECRUITMENT_AUDIT_LOGS,
  calculateCompliantCTC,
} from '../data/sampleRecruitmentData';
import { NewJoineeMaster } from '../types/rosterBiometric';
import { downloadCSV } from '../utils/exportUtils';
import { TalentAcquisitionProcessFlow } from './TalentAcquisitionProcessFlow';

interface RecruitmentModelViewProps {
  currentMonth: string;
  onEnrollJoinee?: (newJoinee: NewJoineeMaster) => void;
  onNavigateTab?: (tab: any) => void;
}

export const STAGE_STATUS_OPTIONS: Record<CandidateStage, string[]> = {
  SOURCED: [
    'Profile Sourced - Ready for HR Screening',
    'Profile Under Review by Recruiter',
    'Referred by Internal Employee',
    'Application Received via Portal',
  ],
  SCREENING: [
    'HR Screening Scheduled',
    'Screening In Progress',
    'Screening Passed - Advancing to Technical',
    'Screening On Hold (Notice Period Alignment)',
    'Salary Fitment Under Review',
    'Screening Dropped / Not Interested',
  ],
  TECHNICAL_INTERVIEW: [
    'Tech Round 1: Live Coding Scheduled',
    'Tech Round 2: System Architecture Scheduled',
    'Coding Assignment Under Review',
    'Tech Round 1 Cleared - Tech Round 2 Scheduled',
    'Tech Bar Cleared - Move to Managerial/Offer',
    'Technical Bar Not Met',
  ],
  MANAGERIAL_ROUND: [
    'Managerial & Values Round Scheduled',
    'Leadership Evaluation In Progress',
    'Bar Raiser Interview Cleared',
    'Managerial Round Cleared - Recommended for Offer',
    'Managerial Evaluation On Hold',
    'Managerial Rejection',
  ],
  OFFER_STAGE: [
    'CTC Modeling (Labour Code 50% Basic Rule)',
    'CTC Structure Verification Pending',
    'Pending Comp & Benefits Sign-off',
    'Offer Approved by TA Head',
    'Offer Approved - Ready to Issue',
    'Offer Approved - Awaiting Signature',
    'Offer Sent to Candidate',
    'Offer Accepted by Candidate',
    'Offer Under Renegotiation',
    'Offer Declined by Candidate',
  ],
  HIRED: [
    'Offer Accepted - Awaiting Joining Date',
    'Offer Accepted - Direct Enrolled to Payroll',
    'KYC & Statutory Verification Completed',
    'Onboarded - Master Employee Code Issued',
  ],
  REJECTED: [
    'Technical Bar Not Met',
    'Notice Period > 60 Days Non-Negotiable',
    'Budget CTC Exceeded',
    'Culture Fit Misaligned',
    'Withdrawn by Candidate',
  ],
};

export const RecruitmentModelView: React.FC<RecruitmentModelViewProps> = ({
  currentMonth,
  onEnrollJoinee,
  onNavigateTab,
}) => {
  // 1. Governance & Access Control State
  const [activeRole, setActiveRole] = useState<RecruitmentRole>('TA_HEAD');
  const roleConfig = RECRUITMENT_ROLE_RESPONSIBILITIES[activeRole];

  // 2. Main Sub-Tab State
  const [activeSubTab, setActiveSubTab] = useState<
    'INTERVIEW_PIPELINE' | 'PIPELINE' | 'SCHEDULE_TRACKER' | 'REQUISITIONS' | 'OFFERS_CTC' | 'CONTROL_RESPONSIBILITY'
  >('INTERVIEW_PIPELINE');

  // 3. Core Recruitment Entities State
  const [requisitions, setRequisitions] = useState<JobRequisition[]>(() => SAMPLE_JOB_REQUISITIONS);
  const [candidates, setCandidates] = useState<CandidateApplication[]>(
    () => SAMPLE_CANDIDATE_APPLICATIONS
  );
  const [auditLogs, setAuditLogs] = useState<RecruitmentAuditLog[]>(
    () => SAMPLE_RECRUITMENT_AUDIT_LOGS
  );

  // 4. Filters & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('ALL');
  const [selectedStageFilter, setSelectedStageFilter] = useState<string>('ALL');
  const [selectedReqFilter, setSelectedReqFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'KANBAN' | 'LIST'>('KANBAN');

  // 5. Selected Candidate Drawer & Action Modals
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateApplication | null>(null);
  const [isScorecardModalOpen, setIsScorecardModalOpen] = useState(false);
  const [isNewCandidateModalOpen, setIsNewCandidateModalOpen] = useState(false);
  const [isNewRequisitionModalOpen, setIsNewRequisitionModalOpen] = useState(false);
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);
  const [isRbacMatrixModalOpen, setIsRbacMatrixModalOpen] = useState(false);
  const [successNotification, setSuccessNotification] = useState<string | null>(null);

  // Status & Stage Update Modal State
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [statusModalCandidate, setStatusModalCandidate] = useState<CandidateApplication | null>(null);
  const [statusForm, setStatusForm] = useState({
    targetStage: 'SCREENING' as CandidateStage,
    stageStatus: '',
    rating: 4,
    recruiterNote: '',
    nextFollowUpAction: '',
    scheduleNextRound: false,
    roundName: 'Technical & Architecture Round',
    interviewerName: 'Sameer Joshi',
    interviewerRole: 'Staff Architect',
    scheduledDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    scheduledTime: '15:00',
    locationMode: 'GOOGLE_MEET' as 'GOOGLE_MEET' | 'TEAMS' | 'IN_PERSON' | 'PHONE',
    meetLink: 'https://meet.google.com/nex-interview-room',
    notifyCandidate: true,
  });

  // Dedicated Schedule Interview Modal State
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleModalCandidate, setScheduleModalCandidate] = useState<CandidateApplication | null>(null);
  const [scheduleForm, setScheduleForm] = useState({
    roundName: 'Round 1: Technical Problem Solving & Coding',
    interviewerName: 'Sameer Joshi',
    interviewerRole: 'Staff Architect',
    scheduledDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    scheduledTime: '16:00',
    locationMode: 'GOOGLE_MEET' as 'GOOGLE_MEET' | 'TEAMS' | 'IN_PERSON' | 'PHONE',
    meetLink: 'https://meet.google.com/nex-interview-room',
    notes: 'Focus on clean coding, algorithmic complexity, and architectural modularity.',
  });

  // Scorecard Form State
  const [scorecardForm, setScorecardForm] = useState({
    interviewerName: 'Current User',
    roundName: 'Technical & Architecture Round',
    technicalSkills: 4,
    problemSolving: 4,
    communication: 4,
    cultureFit: 4,
    recommendation: 'HIRE' as ScorecardRecommendation,
    feedbackNotes: '',
  });

  // Requisition Form State
  const [reqForm, setReqForm] = useState({
    title: '',
    department: 'Engineering',
    openings: 1,
    experienceYears: '3 - 5 Years',
    location: 'Bengaluru - Tech Park',
    workMode: 'Hybrid' as 'On-Site' | 'Hybrid' | 'Remote',
    budgetMinCTC: 1800000,
    budgetMaxCTC: 2500000,
    priority: 'HIGH' as 'CRITICAL' | 'HIGH' | 'MEDIUM',
    targetJoiningDate: '2026-11-01',
    jobDescription: '',
    requiredSkills: '',
  });

  // Offer Calculation Form State
  const [offerAnnualCTC, setOfferAnnualCTC] = useState<number>(2400000);

  // Format Currency
  const formatINR = (val: number) => {
    return '₹' + Math.round(val).toLocaleString('en-IN');
  };

  // Helper: Trigger Notification
  const triggerNotification = (msg: string) => {
    setSuccessNotification(msg);
    setTimeout(() => setSuccessNotification(null), 4000);
  };

  // Helper: Log Recruitment Audit Event
  const logAuditEvent = (
    action: string,
    targetType: RecruitmentAuditLog['targetType'],
    targetId: string,
    summary: string,
    details: string
  ) => {
    const newEntry: RecruitmentAuditLog = {
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      performedBy: `${roleConfig.title} (${roleConfig.role})`,
      performerRole: activeRole,
      action,
      targetType,
      targetId,
      summary,
      details,
    };
    setAuditLogs((prev) => [newEntry, ...prev]);
  };

  // Filtered Candidates
  const filteredCandidates = useMemo(() => {
    return candidates.filter((cand) => {
      const matchesSearch =
        cand.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cand.candidateCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cand.appliedRole.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cand.currentCompany.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cand.skills.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesDept = selectedDeptFilter === 'ALL' || cand.department === selectedDeptFilter;
      const matchesStage = selectedStageFilter === 'ALL' || cand.stage === selectedStageFilter;
      const matchesReq = selectedReqFilter === 'ALL' || cand.requisitionId === selectedReqFilter;

      // Role Access Restriction: HIRING_MANAGER can only see their department
      if (activeRole === 'HIRING_MANAGER' && cand.department !== 'Engineering') {
        return false;
      }

      return matchesSearch && matchesDept && matchesStage && matchesReq;
    });
  }, [candidates, searchQuery, selectedDeptFilter, selectedStageFilter, selectedReqFilter, activeRole]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const totalOpenReqs = requisitions.filter(
      (r) => r.status === 'OPEN' || r.status === 'INTERVIEWING'
    ).length;
    const activePipeline = candidates.filter(
      (c) => c.stage !== 'HIRED' && c.stage !== 'REJECTED'
    ).length;
    const offersReleased = candidates.filter((c) => c.offer && c.offer.offerStatus !== 'DRAFT').length;
    const hiredCount = candidates.filter((c) => c.stage === 'HIRED').length;
    const totalOffers = candidates.filter((c) => c.offer).length;
    const acceptanceRate =
      totalOffers > 0 ? Math.round((hiredCount / totalOffers) * 100) : 85;

    return {
      totalOpenReqs,
      activePipeline,
      offersReleased,
      hiredCount,
      acceptanceRate,
      avgTimeToHireDays: 24,
    };
  }, [requisitions, candidates]);

  // Pipeline Stages Definitions (Screening, Technical Round, Offer Management, etc.)
  const PIPELINE_STAGES: {
    id: CandidateStage;
    label: string;
    description: string;
    color: string;
    bg: string;
    border: string;
    badgeBg: string;
  }[] = [
    {
      id: 'SOURCED',
      label: 'Sourced & Applied',
      description: 'Incoming applicants & talent pool profiles',
      color: 'text-slate-700',
      bg: 'bg-slate-100',
      border: 'border-slate-300',
      badgeBg: 'bg-slate-200 text-slate-800',
    },
    {
      id: 'SCREENING',
      label: 'Screening',
      description: 'HR screening, culture & compensation fitment',
      color: 'text-blue-700',
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      badgeBg: 'bg-blue-100 text-blue-800',
    },
    {
      id: 'TECHNICAL_INTERVIEW',
      label: 'Technical Round',
      description: 'Live coding, architecture & domain problem solving',
      color: 'text-indigo-700',
      bg: 'bg-indigo-50',
      border: 'border-indigo-200',
      badgeBg: 'bg-indigo-100 text-indigo-800',
    },
    {
      id: 'MANAGERIAL_ROUND',
      label: 'Managerial & Culture',
      description: 'Values assessment & leadership bar raiser',
      color: 'text-purple-700',
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      badgeBg: 'bg-purple-100 text-purple-800',
    },
    {
      id: 'OFFER_STAGE',
      label: 'Offer Management',
      description: '50% Basic CTC modeling, approval & letter release',
      color: 'text-amber-700',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      badgeBg: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'HIRED',
      label: 'Hired & Ready for Payroll',
      description: 'Offer accepted, ready for 1-click payroll enrollment',
      color: 'text-emerald-700',
      bg: 'bg-emerald-50',
      border: 'border-emerald-300',
      badgeBg: 'bg-emerald-100 text-emerald-800',
    },
  ];

  // Upcoming Interviews List (Aggregated from active candidates & scorecards)
  const upcomingInterviews = useMemo(() => {
    const list: {
      candidate: CandidateApplication;
      roundName: string;
      scheduledDate: string;
      scheduledTime: string;
      interviewerName: string;
      interviewerRole?: string;
      locationMode?: string;
      meetLink?: string;
      status: 'SCHEDULED' | 'COMPLETED';
    }[] = [];

    candidates.forEach((cand) => {
      if (cand.nextInterview) {
        list.push({
          candidate: cand,
          roundName: cand.nextInterview.roundName,
          scheduledDate: cand.nextInterview.scheduledDate,
          scheduledTime: cand.nextInterview.scheduledTime,
          interviewerName: cand.nextInterview.interviewerName,
          interviewerRole: cand.nextInterview.interviewerRole,
          locationMode: cand.nextInterview.locationMode,
          meetLink: cand.nextInterview.meetLink,
          status: 'SCHEDULED',
        });
      }
      cand.scorecards.forEach((sc) => {
        if (
          sc.status === 'SCHEDULED' &&
          (!cand.nextInterview || sc.roundName !== cand.nextInterview.roundName)
        ) {
          list.push({
            candidate: cand,
            roundName: sc.roundName,
            scheduledDate: sc.scheduledDate,
            scheduledTime: sc.scheduledTime,
            interviewerName: sc.interviewerName,
            interviewerRole: sc.interviewerRole,
            locationMode: sc.locationMode,
            meetLink: sc.meetLink,
            status: 'SCHEDULED',
          });
        }
      });
    });

    return list.sort(
      (a, b) =>
        a.scheduledDate.localeCompare(b.scheduledDate) ||
        a.scheduledTime.localeCompare(b.scheduledTime)
    );
  }, [candidates]);

  // Handler: Move Candidate Stage (With RBAC check & automatic default status)
  const handleMoveCandidateStage = (
    candidateId: string,
    nextStage: CandidateStage,
    customStatus?: string
  ) => {
    if (!roleConfig.permissions.canMoveCandidateStage) {
      alert(`Access Restricted: Role "${roleConfig.title}" cannot advance candidates in pipeline.`);
      return;
    }

    const defaultStatus = customStatus || STAGE_STATUS_OPTIONS[nextStage]?.[0] || 'In Progress';

    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id === candidateId) {
          const updated = {
            ...c,
            stage: nextStage,
            stageStatus: defaultStatus,
            lastUpdated: new Date().toISOString().split('T')[0],
          };
          if (nextStage === 'OFFER_STAGE' && !updated.offer) {
            updated.offer = calculateCompliantCTC(c.expectedCTC || 2400000);
          }
          return updated;
        }
        return c;
      })
    );

    const cand = candidates.find((c) => c.id === candidateId);
    logAuditEvent(
      'STAGE_ADVANCE',
      'CANDIDATE',
      candidateId,
      `Candidate ${cand?.name} moved to ${nextStage}`,
      `Pipeline stage updated from ${cand?.stage} to ${nextStage} (${defaultStatus}) by ${roleConfig.role}.`
    );

    triggerNotification(`Candidate ${cand?.name} moved to ${nextStage.replace('_', ' ')}.`);

    if (selectedCandidate && selectedCandidate.id === candidateId) {
      setSelectedCandidate((prev) =>
        prev ? { ...prev, stage: nextStage, stageStatus: defaultStatus } : null
      );
    }
  };

  // Handler: Open Status & Stage Manager Modal
  const handleOpenStatusModal = (cand: CandidateApplication) => {
    setStatusModalCandidate(cand);
    const defaultOptions = STAGE_STATUS_OPTIONS[cand.stage] || [];
    setStatusForm({
      targetStage: cand.stage,
      stageStatus: cand.stageStatus || defaultOptions[0] || '',
      rating: cand.rating || 4,
      recruiterNote: '',
      nextFollowUpAction: cand.nextFollowUpAction || '',
      scheduleNextRound: false,
      roundName:
        cand.stage === 'SCREENING'
          ? 'Round 1: Core Technical Problem Solving & Coding'
          : cand.stage === 'TECHNICAL_INTERVIEW'
          ? 'Round 2: System Architecture & Distributed Systems'
          : 'Executive Values & Leadership Assessment',
      interviewerName: cand.assignedRecruiter || 'Priya Nambiar',
      interviewerRole: 'Senior Technical Recruiter',
      scheduledDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
      scheduledTime: '15:00',
      locationMode: 'GOOGLE_MEET',
      meetLink: 'https://meet.google.com/nex-interview-room',
      notifyCandidate: true,
    });
    setIsStatusModalOpen(true);
  };

  // Handler: Save Status & Stage Changes
  const handleSaveStatusModal = () => {
    if (!statusModalCandidate) return;
    if (!roleConfig.permissions.canMoveCandidateStage && statusForm.targetStage !== statusModalCandidate.stage) {
      alert(`Access Restricted: Role "${roleConfig.title}" cannot advance candidates in pipeline.`);
      return;
    }

    const previousStage = statusModalCandidate.stage;
    const newStage = statusForm.targetStage;
    const finalStatus = statusForm.stageStatus || STAGE_STATUS_OPTIONS[newStage][0];

    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id === statusModalCandidate.id) {
          const updated: CandidateApplication = {
            ...c,
            stage: newStage,
            stageStatus: finalStatus,
            rating: statusForm.rating,
            lastUpdated: new Date().toISOString().split('T')[0],
            nextFollowUpAction: statusForm.nextFollowUpAction || c.nextFollowUpAction,
            notes: statusForm.recruiterNote
              ? [
                  `[${new Date().toISOString().split('T')[0]} by ${roleConfig.title}]: ${statusForm.recruiterNote}`,
                  ...c.notes,
                ]
              : c.notes,
          };

          if (newStage === 'OFFER_STAGE' && !updated.offer) {
            updated.offer = calculateCompliantCTC(c.expectedCTC || 2400000);
          }

          if (statusForm.scheduleNextRound) {
            updated.nextInterview = {
              roundName: statusForm.roundName,
              scheduledDate: statusForm.scheduledDate,
              scheduledTime: statusForm.scheduledTime,
              interviewerName: statusForm.interviewerName,
              interviewerRole: statusForm.interviewerRole,
              locationMode: statusForm.locationMode,
              meetLink: statusForm.meetLink,
            };

            const scheduledScorecard: InterviewScorecard = {
              id: `sc-${Date.now()}`,
              candidateId: c.id,
              interviewerName: statusForm.interviewerName,
              interviewerRole: statusForm.interviewerRole,
              roundName: statusForm.roundName,
              scheduledDate: statusForm.scheduledDate,
              scheduledTime: statusForm.scheduledTime,
              status: 'SCHEDULED',
              locationMode: statusForm.locationMode,
              meetLink: statusForm.meetLink,
              ratings: {
                technicalSkills: 0,
                problemSolving: 0,
                communication: 0,
                cultureFit: 0,
              },
              feedbackNotes: 'Interview round scheduled; pending feedback submission.',
            };
            updated.scorecards = [scheduledScorecard, ...c.scorecards];
          }

          return updated;
        }
        return c;
      })
    );

    logAuditEvent(
      'UPDATE_STATUS',
      'CANDIDATE',
      statusModalCandidate.id,
      `Updated ${statusModalCandidate.name}: Stage -> ${newStage}, Status -> ${finalStatus}`,
      `Transitioned from ${previousStage} to ${newStage}. Notes: "${statusForm.recruiterNote || 'Status calibrated'}" by ${roleConfig.role}.`
    );

    triggerNotification(
      `Status updated for ${statusModalCandidate.name}: "${finalStatus}" in ${newStage.replace('_', ' ')}.`
    );

    if (selectedCandidate && selectedCandidate.id === statusModalCandidate.id) {
      setSelectedCandidate((prev) =>
        prev
          ? {
              ...prev,
              stage: newStage,
              stageStatus: finalStatus,
              rating: statusForm.rating,
              nextFollowUpAction: statusForm.nextFollowUpAction || prev.nextFollowUpAction,
            }
          : null
      );
    }

    setIsStatusModalOpen(false);
    setStatusModalCandidate(null);
  };

  // Handler: Open Dedicated Schedule Interview Modal
  const handleOpenScheduleModal = (cand: CandidateApplication) => {
    setScheduleModalCandidate(cand);
    setScheduleForm({
      roundName:
        cand.stage === 'SCREENING'
          ? 'Round 1: Core Technical Problem Solving & Coding'
          : cand.stage === 'TECHNICAL_INTERVIEW'
          ? 'Round 2: System Architecture & Distributed Systems'
          : 'Executive Values & Leadership Assessment',
      interviewerName: cand.department === 'Engineering' ? 'Sameer Joshi' : 'Ananya Deshmukh',
      interviewerRole: cand.department === 'Engineering' ? 'Staff Architect' : 'Head of People & TA',
      scheduledDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
      scheduledTime: '15:30',
      locationMode: 'GOOGLE_MEET',
      meetLink: `https://meet.google.com/nexgen-${cand.candidateCode.toLowerCase()}`,
      notes: 'Assess depth of statutory concepts, clean architecture, and team ownership.',
    });
    setIsScheduleModalOpen(true);
  };

  // Handler: Save Scheduled Interview
  const handleSaveScheduledInterview = () => {
    if (!scheduleModalCandidate) return;
    if (!roleConfig.permissions.canScheduleInterview) {
      alert(`Access Restricted: Role "${roleConfig.title}" cannot schedule interviews.`);
      return;
    }

    const newScorecard: InterviewScorecard = {
      id: `sc-${Date.now()}`,
      candidateId: scheduleModalCandidate.id,
      interviewerName: scheduleForm.interviewerName,
      interviewerRole: scheduleForm.interviewerRole,
      roundName: scheduleForm.roundName,
      scheduledDate: scheduleForm.scheduledDate,
      scheduledTime: scheduleForm.scheduledTime,
      status: 'SCHEDULED',
      locationMode: scheduleForm.locationMode,
      meetLink: scheduleForm.meetLink,
      ratings: {
        technicalSkills: 0,
        problemSolving: 0,
        communication: 0,
        cultureFit: 0,
      },
      feedbackNotes: scheduleForm.notes || 'Interview scheduled.',
    };

    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id === scheduleModalCandidate.id) {
          return {
            ...c,
            scorecards: [newScorecard, ...c.scorecards],
            stageStatus: `${scheduleForm.roundName} Scheduled`,
            nextInterview: {
              roundName: scheduleForm.roundName,
              scheduledDate: scheduleForm.scheduledDate,
              scheduledTime: scheduleForm.scheduledTime,
              interviewerName: scheduleForm.interviewerName,
              interviewerRole: scheduleForm.interviewerRole,
              locationMode: scheduleForm.locationMode,
              meetLink: scheduleForm.meetLink,
            },
            notes: [
              `[${new Date().toISOString().split('T')[0]}]: Scheduled ${scheduleForm.roundName} with ${scheduleForm.interviewerName} on ${scheduleForm.scheduledDate} at ${scheduleForm.scheduledTime}.`,
              ...c.notes,
            ],
          };
        }
        return c;
      })
    );

    logAuditEvent(
      'SCHEDULE_INTERVIEW',
      'SCORECARD',
      scheduleModalCandidate.id,
      `Scheduled ${scheduleForm.roundName} for ${scheduleModalCandidate.name}`,
      `Interviewer: ${scheduleForm.interviewerName} (${scheduleForm.interviewerRole}) on ${scheduleForm.scheduledDate} at ${scheduleForm.scheduledTime}.`
    );

    triggerNotification(
      `Interview "${scheduleForm.roundName}" scheduled for ${scheduleModalCandidate.name} on ${scheduleForm.scheduledDate}.`
    );

    setIsScheduleModalOpen(false);
    setScheduleModalCandidate(null);
  };

  // Handler: Submit Scorecard (Hiring Manager / Recruiter / TA Head)
  const handleSubmitScorecard = () => {
    if (!selectedCandidate) return;
    if (!roleConfig.permissions.canSubmitScorecard) {
      alert(`Access Restricted: Role "${roleConfig.title}" cannot submit interview scorecards.`);
      return;
    }

    const newScorecard: InterviewScorecard = {
      id: `sc-${Date.now()}`,
      candidateId: selectedCandidate.id,
      interviewerName: scorecardForm.interviewerName,
      interviewerRole: roleConfig.title,
      roundName: scorecardForm.roundName,
      scheduledDate: new Date().toISOString().split('T')[0],
      scheduledTime: '15:00',
      status: 'COMPLETED',
      ratings: {
        technicalSkills: scorecardForm.technicalSkills,
        problemSolving: scorecardForm.problemSolving,
        communication: scorecardForm.communication,
        cultureFit: scorecardForm.cultureFit,
      },
      recommendation: scorecardForm.recommendation,
      feedbackNotes: scorecardForm.feedbackNotes || 'Candidate demonstrated strong aptitude in domain concepts.',
      submittedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    };

    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id === selectedCandidate.id) {
          return {
            ...c,
            scorecards: [newScorecard, ...c.scorecards],
            rating: Math.round(
              (scorecardForm.technicalSkills +
                scorecardForm.problemSolving +
                scorecardForm.communication +
                scorecardForm.cultureFit) /
                4
            ),
          };
        }
        return c;
      })
    );

    logAuditEvent(
      'SUBMIT_SCORECARD',
      'SCORECARD',
      selectedCandidate.id,
      `Interview Scorecard submitted for ${selectedCandidate.name}`,
      `Recommendation: ${scorecardForm.recommendation}. Overall Rating: ${scorecardForm.technicalSkills}/5.`
    );

    triggerNotification(`Scorecard recorded with recommendation: ${scorecardForm.recommendation}`);
    setIsScorecardModalOpen(false);
  };

  // Handler: Approve Offer (Comp & Benefits / TA Head)
  const handleApproveOffer = (candidateId: string) => {
    if (!roleConfig.permissions.canApproveOfferCTC) {
      alert(`Access Restricted: Only Compensation Controller or TA Head can approve CTC packages.`);
      return;
    }

    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id === candidateId && c.offer) {
          return {
            ...c,
            offer: {
              ...c.offer,
              offerStatus: 'APPROVED',
              approvedByComp: `${roleConfig.title} (${roleConfig.role})`,
              approvedByTAHead: 'Ananya Deshmukh',
            },
          };
        }
        return c;
      })
    );

    const cand = candidates.find((c) => c.id === candidateId);
    logAuditEvent(
      'APPROVE_OFFER',
      'OFFER',
      candidateId,
      `Offer approved for ${cand?.name}`,
      `Certified Labour Code 2026 50% Basic Salary parity & Provident Fund liability.`
    );

    triggerNotification(`Offer approved for ${cand?.name}. Ready to send.`);
  };

  // Handler: 1-Click Direct Conversion to New Joinee Master & Payroll
  const handleDirectEnrollToPayroll = (cand: CandidateApplication) => {
    if (!roleConfig.permissions.canEnrollToPayroll) {
      alert(`Access Restricted: Role "${roleConfig.title}" cannot enroll candidates into Master Payroll.`);
      return;
    }

    if (!cand.offer) {
      alert('Cannot enroll candidate without an approved CTC breakdown.');
      return;
    }

    // Auto-generate realistic Indian statutory employee master fields
    const empCode = `EMP0${Math.floor(160 + Math.random() * 80)}`;
    const newJoinee: NewJoineeMaster = {
      id: `joinee-${Date.now()}`,
      employeeCode: empCode,
      employeeName: cand.name,
      gender: 'Male',
      department: cand.department,
      designation: cand.appliedRole,
      dateOfJoining: cand.offer.targetJoiningDate || '2026-10-01',
      pan: 'ABCDE' + Math.floor(1000 + Math.random() * 8999) + 'F',
      uan: '101' + Math.floor(100000000 + Math.random() * 899999999),
      bankName: 'HDFC Bank',
      bankAccountNumber: '50100' + Math.floor(10000000 + Math.random() * 89999999),
      ifscCode: 'HDFC0001234',
      rosterType: cand.department === 'Operations' ? 'FRONT_END' : 'BACK_END',
      annualCTC: cand.offer.annualCTC,
      monthlyGross: cand.offer.monthlyGross,
      basicSalary: cand.offer.basicSalary,
      hra: cand.offer.hra,
      specialAllowance: cand.offer.specialAllowance,
      isCompliant50Rule: cand.offer.isLabourCodeCompliant,
      enrolledDate: new Date().toISOString().split('T')[0],
      enrollmentSource: 'ONLINE_FORM',
    };

    // Callback to parent App state
    if (onEnrollJoinee) {
      onEnrollJoinee(newJoinee);
    }

    // Update candidate status to HIRED & mark enrolled
    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id === cand.id) {
          return {
            ...c,
            stage: 'HIRED',
            offer: c.offer
              ? {
                  ...c.offer,
                  offerStatus: 'ENROLLED_TO_PAYROLL',
                  enrolledJoineeId: empCode,
                }
              : undefined,
          };
        }
        return c;
      })
    );

    logAuditEvent(
      'DIRECT_ENROLL_PAYROLL',
      'PAYROLL_ENROLL',
      cand.id,
      `Candidate ${cand.name} direct-enrolled into Payroll Master as ${empCode}`,
      `Created New Joinee Master profile with CTC ${formatINR(cand.offer.annualCTC)}, Basic wage ${formatINR(cand.offer.basicSalary)}, and UAN auto-linked.`
    );

    triggerNotification(`Success! ${cand.name} enrolled into Payroll Master (${empCode}).`);
  };

  // Handler: Create Job Requisition (Hiring Manager / Recruiter / TA Head)
  const handleCreateRequisition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleConfig.permissions.canCreateRequisition) {
      alert(`Access Restricted: Role "${roleConfig.title}" cannot create requisitions.`);
      return;
    }

    const newReq: JobRequisition = {
      id: `req-${Date.now()}`,
      requisitionCode: `REQ-${reqForm.department.slice(0, 3).toUpperCase()}-2026-${Math.floor(100 + Math.random() * 899)}`,
      title: reqForm.title,
      department: reqForm.department,
      hiringManager: roleConfig.title,
      hiringManagerEmail: 'hiring.manager@nexgen.com',
      assignedRecruiter: 'Priya Nambiar',
      openings: reqForm.openings,
      filledCount: 0,
      experienceYears: reqForm.experienceYears,
      location: reqForm.location,
      workMode: reqForm.workMode,
      employmentType: 'FULL_TIME',
      budgetMinCTC: reqForm.budgetMinCTC,
      budgetMaxCTC: reqForm.budgetMaxCTC,
      targetJoiningDate: reqForm.targetJoiningDate,
      status: roleConfig.permissions.canApproveRequisition ? 'OPEN' : 'PENDING_APPROVAL',
      priority: reqForm.priority,
      jobDescription: reqForm.jobDescription || 'Key technical and operational contributor for scaling operations.',
      requiredSkills: reqForm.requiredSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      approvedBy: roleConfig.permissions.canApproveRequisition
        ? `${roleConfig.title} (${roleConfig.role})`
        : undefined,
      approvedAt: roleConfig.permissions.canApproveRequisition
        ? new Date().toISOString().split('T')[0]
        : undefined,
      createdAt: new Date().toISOString().split('T')[0],
    };

    setRequisitions((prev) => [newReq, ...prev]);
    logAuditEvent(
      'CREATE_REQUISITION',
      'REQUISITION',
      newReq.id,
      `Created Job Requisition ${newReq.requisitionCode} (${newReq.title})`,
      `Budget CTC: ${formatINR(newReq.budgetMinCTC)} - ${formatINR(newReq.budgetMaxCTC)}. Status: ${newReq.status}.`
    );

    triggerNotification(`Job Requisition ${newReq.requisitionCode} created!`);
    setIsNewRequisitionModalOpen(false);
  };

  // Handler: Export Candidate Pipeline CSV
  const handleExportCandidatesCSV = () => {
    const csvRows = filteredCandidates.map((c) => ({
      'Candidate Code': c.candidateCode,
      Name: c.name,
      Email: c.email,
      Phone: c.phone,
      Role: c.appliedRole,
      Department: c.department,
      'Current Company': c.currentCompany,
      'Experience (Years)': c.totalExperienceYears,
      'Current CTC (INR)': c.currentCTC,
      'Expected CTC (INR)': c.expectedCTC,
      'Notice Period (Days)': c.noticePeriodDays,
      Source: c.source,
      'Pipeline Stage': c.stage,
      'Interview Rating (1-5)': c.rating,
      'Offer Status': c.offer?.offerStatus || 'N/A',
      'Offered CTC (INR)': c.offer?.annualCTC || 'N/A',
      'Labour Code 50% Compliant': c.offer?.isLabourCodeCompliant ? 'YES' : 'N/A',
      'Assigned Recruiter': c.assignedRecruiter,
      'Applied Date': c.appliedDate,
    }));

    downloadCSV(`Recruitment_Pipeline_${currentMonth.replace(/\s+/g, '_')}.csv`, csvRows);
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP HEADER & ACCESS CONTROL RESPONSIBILITY TOOLBAR */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-5 text-white shadow-md border border-indigo-800/40">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5">
              <div className="p-2 bg-indigo-600/40 text-indigo-300 rounded-xl border border-indigo-400/30">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white flex items-center">
                  Talent Acquisition &amp; Recruitment Management Platform
                  <span className="ml-2.5 text-xs font-bold text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-500/40">
                    Labour Code 2026 Compliant
                  </span>
                </h1>
                <p className="text-xs text-indigo-200/80 mt-0.5">
                  End-to-end requisition planning, ATS pipeline, structured interview scorecards, and 1-click payroll enrollment with granular role-based governance.
                </p>
              </div>
            </div>
          </div>

          {/* ACTIVE RECRUITMENT ACTOR (RBAC CONTROL SWITCHER) */}
          <div className="bg-white/10 p-2.5 rounded-xl border border-white/15 flex flex-col sm:flex-row sm:items-center gap-3">
            <div>
              <div className="text-[10px] uppercase font-bold text-indigo-200 tracking-wider flex items-center">
                <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                Active Actor &amp; Control Responsibility:
              </div>
              <div className="flex items-center space-x-2 mt-1">
                <select
                  value={activeRole}
                  onChange={(e) => {
                    const newR = e.target.value as RecruitmentRole;
                    setActiveRole(newR);
                    triggerNotification(`Switched active control responsibility to: ${RECRUITMENT_ROLE_RESPONSIBILITIES[newR].title}`);
                  }}
                  className="bg-slate-900/90 text-white border border-indigo-400/40 rounded-lg px-2.5 py-1.5 text-xs font-bold focus:outline-hidden focus:ring-1 focus:ring-indigo-400 cursor-pointer"
                >
                  <option value="TA_HEAD">TA Head (Executive Authority)</option>
                  <option value="HR_RECRUITER">HR Recruiter (Pipeline Operations)</option>
                  <option value="HIRING_MANAGER">Hiring Manager (Tech Evaluation)</option>
                  <option value="COMP_BENEFITS">Comp &amp; Benefits (Statutory CTC)</option>
                  <option value="AUDITOR">Auditor (Read-Only Compliance)</option>
                </select>

                <button
                  type="button"
                  onClick={() => setIsRbacMatrixModalOpen(true)}
                  className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition flex items-center cursor-pointer shadow-2xs"
                  title="View Access & Control Responsibilities Matrix"
                >
                  <Sliders className="w-3.5 h-3.5 mr-1" />
                  Controls
                </button>
              </div>
            </div>

            <div className="hidden sm:block border-l border-white/20 pl-3">
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${roleConfig.badgeColor}`}>
                {roleConfig.badge}
              </span>
              <div className="text-[10px] text-indigo-200/70 mt-0.5 max-w-[200px] truncate">
                {roleConfig.department}
              </div>
            </div>
          </div>
        </div>

        {/* Global Recruitment KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-5 pt-4 border-t border-indigo-800/40 text-xs">
          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <span className="text-[10px] text-indigo-200 uppercase font-semibold">Open Requisitions</span>
            <div className="text-xl font-bold text-white mt-0.5">{metrics.totalOpenReqs} Positions</div>
            <span className="text-[10px] text-emerald-300">Across 4 departments</span>
          </div>

          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <span className="text-[10px] text-indigo-200 uppercase font-semibold">Active Pipeline</span>
            <div className="text-xl font-bold text-white mt-0.5">{metrics.activePipeline} Candidates</div>
            <span className="text-[10px] text-indigo-300">In interview loops</span>
          </div>

          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <span className="text-[10px] text-amber-200 uppercase font-semibold">Offers In-Flight</span>
            <div className="text-xl font-bold text-amber-300 mt-0.5">{metrics.offersReleased} Released</div>
            <span className="text-[10px] text-amber-200/80">Pending acceptance</span>
          </div>

          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <span className="text-[10px] text-emerald-200 uppercase font-semibold">Hired &amp; Ready</span>
            <div className="text-xl font-bold text-emerald-300 mt-0.5">{metrics.hiredCount} Onboarding</div>
            <span className="text-[10px] text-emerald-300/80">Enrolled to payroll</span>
          </div>

          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <span className="text-[10px] text-indigo-200 uppercase font-semibold">Acceptance Rate</span>
            <div className="text-xl font-bold text-white mt-0.5">{metrics.acceptanceRate}%</div>
            <span className="text-[10px] text-emerald-300">+5% vs Q2 benchmark</span>
          </div>

          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <span className="text-[10px] text-indigo-200 uppercase font-semibold">Avg Time-to-Hire</span>
            <div className="text-xl font-bold text-white mt-0.5">{metrics.avgTimeToHireDays} Days</div>
            <span className="text-[10px] text-indigo-300">Target: &le; 30 days</span>
          </div>
        </div>
      </div>

      {/* TALENT ACQUISITION PROCESS FLOW & LIFECYCLE MAPPING */}
      <TalentAcquisitionProcessFlow
        currentMonth={currentMonth}
        onOpenNewRequisition={() => setIsNewRequisitionModalOpen(true)}
        onOpenNewCandidate={() => setIsNewCandidateModalOpen(true)}
        onNavigateSubTab={(tab) => setActiveSubTab(tab as any)}
      />

      {/* SUCCESS NOTIFICATION TOAST */}
      {successNotification && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-semibold flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{successNotification}</span>
          </div>
          <button onClick={() => setSuccessNotification(null)} className="text-emerald-700 hover:text-emerald-950 font-bold">
            &times;
          </button>
        </div>
      )}

      {/* 2. SUB-NAVIGATION TABS */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex items-center space-x-1 overflow-x-auto text-xs">
          <button
            type="button"
            onClick={() => setActiveSubTab('INTERVIEW_PIPELINE')}
            className={`px-3.5 py-2 rounded-lg font-bold transition flex items-center space-x-1.5 cursor-pointer ${
              activeSubTab === 'INTERVIEW_PIPELINE' || activeSubTab === 'PIPELINE'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Interview Pipeline</span>
            <span className="ml-1 bg-white/20 text-white px-1.5 py-0.2 rounded-full text-[10px]">
              {filteredCandidates.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('SCHEDULE_TRACKER')}
            className={`px-3.5 py-2 rounded-lg font-bold transition flex items-center space-x-1.5 cursor-pointer ${
              activeSubTab === 'SCHEDULE_TRACKER'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Interview Schedule &amp; Cal</span>
            <span className="ml-1 bg-indigo-100 text-indigo-800 px-1.5 py-0.2 rounded-full text-[10px]">
              {upcomingInterviews.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('REQUISITIONS')}
            className={`px-3.5 py-2 rounded-lg font-bold transition flex items-center space-x-1.5 cursor-pointer ${
              activeSubTab === 'REQUISITIONS'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Job Requisitions &amp; Headcount</span>
            <span className="ml-1 bg-indigo-100 text-indigo-800 px-1.5 py-0.2 rounded-full text-[10px]">
              {requisitions.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('OFFERS_CTC')}
            className={`px-3.5 py-2 rounded-lg font-bold transition flex items-center space-x-1.5 cursor-pointer ${
              activeSubTab === 'OFFERS_CTC'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <IndianRupee className="w-4 h-4" />
            <span>Offer &amp; 50% Basic CTC Engine</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('CONTROL_RESPONSIBILITY')}
            className={`px-3.5 py-2 rounded-lg font-bold transition flex items-center space-x-1.5 cursor-pointer ${
              activeSubTab === 'CONTROL_RESPONSIBILITY'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Access &amp; Control Matrix</span>
            <span className="ml-1 bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-full text-[10px]">
              Governance
            </span>
          </button>
        </div>

        {/* Action Buttons Right */}
        <div className="flex items-center space-x-2">
          {(activeSubTab === 'INTERVIEW_PIPELINE' || activeSubTab === 'PIPELINE') && (
            <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('KANBAN')}
                className={`px-2.5 py-1 rounded-md font-semibold transition ${
                  viewMode === 'KANBAN' ? 'bg-white shadow-2xs text-indigo-700 font-bold' : 'text-slate-600'
                }`}
              >
                Kanban
              </button>
              <button
                type="button"
                onClick={() => setViewMode('LIST')}
                className={`px-2.5 py-1 rounded-md font-semibold transition ${
                  viewMode === 'LIST' ? 'bg-white shadow-2xs text-indigo-700 font-bold' : 'text-slate-600'
                }`}
              >
                Table List
              </button>
            </div>
          )}

          {roleConfig.permissions.canScheduleInterview && (
            <button
              type="button"
              onClick={() => {
                if (filteredCandidates.length > 0) {
                  handleOpenScheduleModal(filteredCandidates[0]);
                } else if (candidates.length > 0) {
                  handleOpenScheduleModal(candidates[0]);
                }
              }}
              className="inline-flex items-center px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition cursor-pointer shadow-2xs"
            >
              <Calendar className="w-3.5 h-3.5 mr-1 text-indigo-600" />
              Schedule Round
            </button>
          )}

          <button
            type="button"
            onClick={handleExportCandidatesCSV}
            className="inline-flex items-center px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition cursor-pointer shadow-2xs"
          >
            <Download className="w-3.5 h-3.5 mr-1 text-slate-600" />
            Export CSV
          </button>

          {roleConfig.permissions.canCreateRequisition && (
            <button
              type="button"
              onClick={() => setIsNewRequisitionModalOpen(true)}
              className="inline-flex items-center px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              New Requisition
            </button>
          )}
        </div>
      </div>

      {/* 3. SUB-TAB 1: INTERVIEW PIPELINE (KANBAN / TABLE WITH STAGE STATUS UPDATES) */}
      {(activeSubTab === 'INTERVIEW_PIPELINE' || activeSubTab === 'PIPELINE') && (
        <div className="space-y-4">
          {/* A. VISUAL STAGE PROGRESSION FUNNEL BANNER */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Candidate Interview Pipeline Journey
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Live candidate velocity through Screening, Technical Rounds, and Offer Management. Click any stage to filter.
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2 text-[11px]">
                <span className="text-slate-500 font-medium">Pipeline Conversion:</span>
                <span className="font-bold text-indigo-700">
                  {candidates.filter((c) => c.stage === 'HIRED').length} Hired / {candidates.length} Total ({Math.round((candidates.filter((c) => c.stage === 'HIRED').length / (candidates.length || 1)) * 100)}%)
                </span>
                {selectedStageFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setSelectedStageFilter('ALL')}
                    className="text-xs text-indigo-600 hover:underline font-bold ml-2"
                  >
                    Clear Filter
                  </button>
                )}
              </div>
            </div>

            {/* Stepper / Funnel Blocks */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mt-3 text-xs">
              {PIPELINE_STAGES.map((stg, idx) => {
                const count = candidates.filter((c) => c.stage === stg.id).length;
                const isSelected = selectedStageFilter === stg.id;

                return (
                  <div
                    key={stg.id}
                    onClick={() => setSelectedStageFilter(isSelected ? 'ALL' : stg.id)}
                    className={`p-2.5 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-indigo-50/90 border-indigo-400 ring-2 ring-indigo-500/20 shadow-2xs'
                        : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 font-mono">
                        0{idx + 1}
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${stg.badgeBg}`}>
                        {count}
                      </span>
                    </div>

                    <div className="mt-2">
                      <div className={`text-xs font-bold ${stg.color}`}>{stg.label}</div>
                      <div className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                        {stg.description}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* B. UPCOMING INTERVIEW ROUNDS RIBBON (TODAY & THIS WEEK) */}
          {upcomingInterviews.length > 0 && (
            <div className="bg-gradient-to-r from-indigo-50 via-blue-50 to-indigo-50 border border-indigo-200/80 rounded-2xl p-4 shadow-xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-indigo-100">
                <div className="flex items-center space-x-2">
                  <div className="p-1 bg-indigo-600 text-white rounded-md">
                    <CalendarDays className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-indigo-950 flex items-center">
                      Upcoming Interview Schedule (Next 7 Days)
                      <span className="ml-2 bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.2 rounded-full">
                        {upcomingInterviews.length} Scheduled
                      </span>
                    </h4>
                    <p className="text-[10px] text-indigo-800/80">
                      Real-time interview tracking with 1-click meeting join and scorecard evaluation submission.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSubTab('SCHEDULE_TRACKER')}
                  className="text-xs font-bold text-indigo-700 hover:text-indigo-950 transition flex items-center"
                >
                  View All in Cal &rarr;
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                {upcomingInterviews.slice(0, 3).map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-3 rounded-xl border border-indigo-200/60 shadow-2xs flex flex-col justify-between space-y-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-indigo-700 flex items-center">
                          <Clock className="w-3 h-3 mr-1 text-indigo-500" />
                          {item.scheduledDate} at {item.scheduledTime}
                        </span>
                        <span className="px-1.5 py-0.2 rounded font-mono font-bold bg-slate-100 text-slate-700">
                          {item.candidate.candidateCode}
                        </span>
                      </div>

                      <h5 className="font-bold text-slate-900 mt-1">{item.candidate.name}</h5>
                      <p className="text-[11px] text-slate-500 truncate">{item.roundName}</p>
                      <div className="text-[10px] text-slate-600 mt-1">
                        Panel: <strong>{item.interviewerName}</strong>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
                      {item.meetLink ? (
                        <a
                          href={item.meetLink}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[10px] flex items-center shadow-2xs transition"
                        >
                          <Video className="w-3 h-3 mr-1" />
                          Join Call
                        </a>
                      ) : (
                        <span className="text-[10px] text-slate-400">Phone Call</span>
                      )}

                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={() => handleOpenStatusModal(item.candidate)}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-[10px] transition"
                        >
                          Status
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCandidate(item.candidate);
                            setScorecardForm((prev) => ({
                              ...prev,
                              roundName: item.roundName,
                              interviewerName: item.interviewerName,
                            }));
                            setIsScorecardModalOpen(true);
                          }}
                          className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-bold text-[10px] transition"
                        >
                          Scorecard
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* C. FILTER & SEARCH TOOLBAR */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              {/* Search Bar */}
              <div className="relative min-w-[240px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search candidate name, code, role, status, skills..."
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              {/* Department Filter */}
              <div className="flex items-center space-x-1.5">
                <span className="text-slate-500 font-medium">Department:</span>
                <select
                  value={selectedDeptFilter}
                  onChange={(e) => setSelectedDeptFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-hidden"
                >
                  <option value="ALL">All Departments</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Operations">Operations</option>
                  <option value="Finance">Finance</option>
                  <option value="Human Resources">Human Resources</option>
                </select>
              </div>

              {/* Stage Filter Pills */}
              <div className="flex items-center space-x-1">
                <span className="text-slate-500 font-medium mr-1">Stage:</span>
                <select
                  value={selectedStageFilter}
                  onChange={(e) => setSelectedStageFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-hidden"
                >
                  <option value="ALL">All Stages ({candidates.length})</option>
                  <option value="SCREENING">Screening ({candidates.filter((c) => c.stage === 'SCREENING').length})</option>
                  <option value="TECHNICAL_INTERVIEW">Technical Round ({candidates.filter((c) => c.stage === 'TECHNICAL_INTERVIEW').length})</option>
                  <option value="MANAGERIAL_ROUND">Managerial Round ({candidates.filter((c) => c.stage === 'MANAGERIAL_ROUND').length})</option>
                  <option value="OFFER_STAGE">Offer Management ({candidates.filter((c) => c.stage === 'OFFER_STAGE').length})</option>
                  <option value="HIRED">Hired &amp; Payroll ({candidates.filter((c) => c.stage === 'HIRED').length})</option>
                  <option value="SOURCED">Sourced ({candidates.filter((c) => c.stage === 'SOURCED').length})</option>
                  <option value="REJECTED">Archived / Rejected ({candidates.filter((c) => c.stage === 'REJECTED').length})</option>
                </select>
              </div>

              {/* Job Requisition Filter */}
              <div className="flex items-center space-x-1.5">
                <span className="text-slate-500 font-medium">Requisition:</span>
                <select
                  value={selectedReqFilter}
                  onChange={(e) => setSelectedReqFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-hidden max-w-[180px] truncate"
                >
                  <option value="ALL">All Openings</option>
                  {requisitions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.requisitionCode} - {r.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Role Control Indicator */}
            <div className="flex items-center space-x-2 text-[11px] text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
              <span className="font-semibold text-slate-700">Active Role:</span>
              <span className="text-indigo-700 font-bold">{roleConfig.title}</span>
              {roleConfig.permissions.canMoveCandidateStage ? (
                <span className="text-emerald-700 font-bold flex items-center">
                  <Check className="w-3 h-3 mr-0.5 text-emerald-600" />
                  Full Stage &amp; Status Control
                </span>
              ) : (
                <span className="text-slate-400 flex items-center">
                  <Lock className="w-3 h-3 mr-0.5" />
                  Read-Only Pipeline
                </span>
              )}
            </div>
          </div>

          {/* D. KANBAN BOARD VIEW */}
          {viewMode === 'KANBAN' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 items-start">
              {PIPELINE_STAGES.map((stg) => {
                const stageCandidates = filteredCandidates.filter((c) => c.stage === stg.id);

                return (
                  <div
                    key={stg.id}
                    className="bg-slate-50/80 rounded-2xl border border-slate-200/90 p-3 flex flex-col min-h-[490px]"
                  >
                    {/* Column Header */}
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
                      <div className="flex items-center space-x-1.5">
                        <span className={`w-2.5 h-2.5 rounded-full ${stg.bg} border ${stg.border}`} />
                        <span className={`text-xs font-bold ${stg.color}`}>{stg.label}</span>
                      </div>
                      <span className="text-[11px] font-bold text-slate-600 bg-white border border-slate-200 px-1.5 py-0.2 rounded-full">
                        {stageCandidates.length}
                      </span>
                    </div>

                    {/* Candidate Cards Column */}
                    <div className="mt-3 space-y-2.5 flex-1 overflow-y-auto max-h-[660px] pr-0.5">
                      {stageCandidates.length === 0 ? (
                        <div className="py-8 text-center text-[11px] text-slate-400 italic">
                          No candidates in {stg.label.toLowerCase()}
                        </div>
                      ) : (
                        stageCandidates.map((cand) => (
                          <div
                            key={cand.id}
                            onClick={() => setSelectedCandidate(cand)}
                            className="bg-white p-3 rounded-xl border border-slate-200/90 hover:border-indigo-400 hover:shadow-xs transition cursor-pointer group flex flex-col justify-between space-y-2.5"
                          >
                            <div>
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-slate-400 font-mono">
                                  {cand.candidateCode}
                                </span>
                                <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded">
                                  {cand.source}
                                </span>
                              </div>

                              <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition mt-1">
                                {cand.name}
                              </h4>
                              <p className="text-[11px] text-slate-500 truncate">{cand.appliedRole}</p>

                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {cand.currentCompany} · {cand.totalExperienceYears}y exp
                              </div>

                              {/* PROMINENT STAGE STATUS BADGE */}
                              <div className="mt-2">
                                <span
                                  className="inline-flex items-center max-w-full truncate text-[10px] font-semibold text-indigo-800 bg-indigo-50/80 border border-indigo-200/70 px-2 py-0.5 rounded-md"
                                  title={cand.stageStatus || 'In Progress'}
                                >
                                  <Activity className="w-2.5 h-2.5 mr-1 text-indigo-600 shrink-0" />
                                  <span className="truncate">{cand.stageStatus || 'In Progress'}</span>
                                </span>
                              </div>

                              {/* NEXT SCHEDULED INTERVIEW STRIP */}
                              {cand.nextInterview && (
                                <div className="mt-2 p-1.5 bg-slate-50 rounded-lg border border-slate-200 text-[10px] text-slate-700 space-y-0.5">
                                  <div className="flex items-center justify-between font-semibold text-slate-800">
                                    <span className="flex items-center text-indigo-700 truncate">
                                      <Calendar className="w-3 h-3 mr-1 text-indigo-500 shrink-0" />
                                      {cand.nextInterview.scheduledDate} ({cand.nextInterview.scheduledTime})
                                    </span>
                                    {cand.nextInterview.meetLink && (
                                      <a
                                        href={cand.nextInterview.meetLink}
                                        target="_blank"
                                        rel="noreferrer"
                                        onClick={(e) => e.stopPropagation()}
                                        className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center ml-1 shrink-0"
                                      >
                                        <Video className="w-2.5 h-2.5 mr-0.5" />
                                        Join
                                      </a>
                                    )}
                                  </div>
                                  <div className="text-[9px] text-slate-500 truncate">
                                    {cand.nextInterview.roundName} &bull; {cand.nextInterview.interviewerName}
                                  </div>
                                </div>
                              )}

                              {/* Skills Tag Pills */}
                              <div className="flex flex-wrap gap-1 mt-2">
                                {cand.skills.slice(0, 3).map((s) => (
                                  <span
                                    key={s}
                                    className="text-[9px] font-medium bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded"
                                  >
                                    {s}
                                  </span>
                                ))}
                                {cand.skills.length > 3 && (
                                  <span className="text-[9px] text-slate-400">+{cand.skills.length - 3}</span>
                                )}
                              </div>
                            </div>

                            {/* Card Rating & Reviews */}
                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                              <div className="flex items-center text-amber-500 font-bold">
                                {'★'.repeat(cand.rating)}
                                <span className="text-slate-400 font-normal ml-1">({cand.scorecards.length} rev)</span>
                              </div>

                              <div className="text-[10px] text-slate-400 font-mono">
                                {formatINR(cand.expectedCTC)} CTC
                              </div>
                            </div>

                            {/* ACTION BUTTONS ROW: UPDATE STATUS, SCHEDULE & STAGE MOVER */}
                            <div
                              className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px]"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-center space-x-1">
                                <button
                                  type="button"
                                  onClick={() => handleOpenStatusModal(cand)}
                                  className="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded font-bold flex items-center cursor-pointer transition"
                                  title="Update Candidate Status & Stage"
                                >
                                  <Edit3 className="w-2.5 h-2.5 mr-0.5" />
                                  Status
                                </button>

                                {roleConfig.permissions.canScheduleInterview && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenScheduleModal(cand)}
                                    className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-semibold flex items-center cursor-pointer transition"
                                    title="Schedule Interview Round"
                                  >
                                    <Calendar className="w-2.5 h-2.5" />
                                  </button>
                                )}
                              </div>

                              {/* Quick Move Forward Button */}
                              {roleConfig.permissions.canMoveCandidateStage && (
                                <div className="flex items-center space-x-1">
                                  {stg.id === 'SOURCED' && (
                                    <button
                                      type="button"
                                      onClick={() => handleMoveCandidateStage(cand.id, 'SCREENING')}
                                      className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded hover:bg-blue-100 font-bold"
                                      title="Advance to Screening"
                                    >
                                      Screen &rarr;
                                    </button>
                                  )}
                                  {stg.id === 'SCREENING' && (
                                    <button
                                      type="button"
                                      onClick={() => handleMoveCandidateStage(cand.id, 'TECHNICAL_INTERVIEW')}
                                      className="px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded hover:bg-indigo-100 font-bold"
                                      title="Advance to Technical Round"
                                    >
                                      Tech &rarr;
                                    </button>
                                  )}
                                  {stg.id === 'TECHNICAL_INTERVIEW' && (
                                    <button
                                      type="button"
                                      onClick={() => handleMoveCandidateStage(cand.id, 'MANAGERIAL_ROUND')}
                                      className="px-1.5 py-0.5 bg-purple-50 text-purple-700 rounded hover:bg-purple-100 font-bold"
                                      title="Advance to Managerial Round"
                                    >
                                      Manager &rarr;
                                    </button>
                                  )}
                                  {stg.id === 'MANAGERIAL_ROUND' && (
                                    <button
                                      type="button"
                                      onClick={() => handleMoveCandidateStage(cand.id, 'OFFER_STAGE')}
                                      className="px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded hover:bg-amber-100 font-bold"
                                      title="Advance to Offer Management"
                                    >
                                      Offer &rarr;
                                    </button>
                                  )}
                                  {stg.id === 'OFFER_STAGE' && (
                                    <button
                                      type="button"
                                      onClick={() => handleMoveCandidateStage(cand.id, 'HIRED')}
                                      className="px-1.5 py-0.5 bg-emerald-50 text-emerald-800 rounded hover:bg-emerald-100 font-bold"
                                      title="Mark Hired"
                                    >
                                      Hire &rarr;
                                    </button>
                                  )}
                                  {stg.id === 'HIRED' && (
                                    <button
                                      type="button"
                                      onClick={() => handleDirectEnrollToPayroll(cand)}
                                      className="px-2 py-0.5 bg-emerald-600 text-white rounded hover:bg-emerald-700 font-bold text-[9px]"
                                      title="1-Click Enroll to Master Payroll"
                                    >
                                      &rarr; Payroll
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* E. TABLE LIST VIEW */}
          {viewMode === 'LIST' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Candidate</th>
                    <th className="py-3 px-3">Role &amp; Department</th>
                    <th className="py-3 px-3">Experience</th>
                    <th className="py-3 px-3">Stage &amp; Status</th>
                    <th className="py-3 px-3">Scheduled Interview</th>
                    <th className="py-3 px-3">Evaluation</th>
                    <th className="py-3 px-3">Offer Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {filteredCandidates.map((cand) => (
                    <tr
                      key={cand.id}
                      onClick={() => setSelectedCandidate(cand)}
                      className="hover:bg-slate-50/80 transition cursor-pointer"
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{cand.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {cand.candidateCode} · {cand.email}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{cand.appliedRole}</div>
                        <div className="text-[11px] text-slate-500">{cand.department}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div>{cand.totalExperienceYears} Years</div>
                        <div className="text-[10px] text-slate-400">{cand.currentCompany}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {cand.stage.replace('_', ' ')}
                        </span>
                        <div className="text-[10px] text-slate-600 font-medium mt-1 truncate max-w-[160px]">
                          {cand.stageStatus || 'In Progress'}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {cand.nextInterview ? (
                          <div>
                            <div className="font-semibold text-slate-900 text-[11px]">
                              {cand.nextInterview.scheduledDate} ({cand.nextInterview.scheduledTime})
                            </div>
                            <div className="text-[10px] text-slate-500 truncate max-w-[160px]">
                              {cand.nextInterview.roundName}
                            </div>
                            {cand.nextInterview.meetLink && (
                              <a
                                href={cand.nextInterview.meetLink}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-emerald-700 hover:underline font-bold text-[10px] flex items-center mt-0.5"
                              >
                                <Video className="w-2.5 h-2.5 mr-0.5" />
                                Join Call
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[10px]">No upcoming round</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-amber-500 font-bold">{'★'.repeat(cand.rating)}</div>
                        <div className="text-[10px] text-slate-500">
                          {cand.scorecards.length} Scorecards
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {cand.offer ? (
                          <div>
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {cand.offer.offerStatus}
                            </span>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {formatINR(cand.offer.annualCTC)} CTC
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[10px]">No Offer</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end space-x-1">
                          <button
                            type="button"
                            onClick={() => handleOpenStatusModal(cand)}
                            className="px-2 py-1 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition"
                          >
                            Status
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedCandidate(cand)}
                            className="px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition"
                          >
                            360&deg;
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 4. SUB-TAB 2: INTERVIEW ROUNDS & SCHEDULE TRACKER */}
      {activeSubTab === 'SCHEDULE_TRACKER' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center">
                  <Calendar className="w-4 h-4 mr-2 text-indigo-600" />
                  INTERVIEW PIPELINE SCHEDULE &amp; ROUND CALENDAR
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Track upcoming technical rounds, coding tests, managerial evaluations, and scorecard submissions.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-indigo-800 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200">
                  {upcomingInterviews.length} Scheduled Rounds
                </span>
                {roleConfig.permissions.canScheduleInterview && (
                  <button
                    type="button"
                    onClick={() => {
                      if (candidates.length > 0) {
                        handleOpenScheduleModal(candidates[0]);
                      }
                    }}
                    className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 transition"
                  >
                    + Schedule New Round
                  </button>
                )}
              </div>
            </div>

            {upcomingInterviews.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs italic">
                No active interview rounds scheduled currently. Use the button above to schedule a round.
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Date &amp; Time</th>
                      <th className="py-3 px-3">Candidate</th>
                      <th className="py-3 px-3">Round &amp; Topic</th>
                      <th className="py-3 px-3">Interviewer Panel</th>
                      <th className="py-3 px-3">Meeting Link</th>
                      <th className="py-3 px-3">Current Stage</th>
                      <th className="py-3 px-4 text-right">Evaluation Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {upcomingInterviews.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4">
                          <div className="font-bold text-indigo-900 flex items-center">
                            <Clock className="w-3.5 h-3.5 mr-1 text-indigo-600" />
                            {item.scheduledDate}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium">
                            {item.scheduledTime} IST
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900">{item.candidate.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {item.candidate.appliedRole} ({item.candidate.candidateCode})
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{item.roundName}</div>
                          <div className="text-[10px] text-slate-400">
                            {item.locationMode || 'GOOGLE_MEET'}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-800">{item.interviewerName}</div>
                          <div className="text-[10px] text-slate-500">{item.interviewerRole || 'Evaluator'}</div>
                        </td>
                        <td className="py-3 px-3">
                          {item.meetLink ? (
                            <a
                              href={item.meetLink}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center px-2 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded font-bold text-[10px] hover:bg-emerald-100 transition"
                            >
                              <Video className="w-3 h-3 mr-1 text-emerald-600" />
                              Join Google Meet
                            </a>
                          ) : (
                            <span className="text-slate-400 text-[10px]">Office / In-Person</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {item.candidate.stage.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end space-x-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenStatusModal(item.candidate)}
                              className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                            >
                              Update Status
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCandidate(item.candidate);
                                setScorecardForm((prev) => ({
                                  ...prev,
                                  roundName: item.roundName,
                                  interviewerName: item.interviewerName,
                                }));
                                setIsScorecardModalOpen(true);
                              }}
                              className="px-2.5 py-1 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition shadow-2xs"
                            >
                              Record Scorecard
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. SUB-TAB 2: JOB REQUISITIONS & HEADCOUNT BUDGETS */}
      {activeSubTab === 'REQUISITIONS' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {requisitions.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                      {req.requisitionCode}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        req.priority === 'CRITICAL'
                          ? 'bg-rose-100 text-rose-800'
                          : req.priority === 'HIGH'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {req.priority} Priority
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 mt-2.5">{req.title}</h3>
                  <div className="text-xs text-slate-500 mt-0.5 flex items-center space-x-2">
                    <span>{req.department}</span>
                    <span>&bull;</span>
                    <span>{req.location} ({req.workMode})</span>
                  </div>

                  <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                    {req.jobDescription}
                  </p>

                  {/* Compensation Band */}
                  <div className="mt-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs">
                    <div className="text-[10px] uppercase font-bold text-slate-500">
                      Sanctioned Budget CTC Band
                    </div>
                    <div className="font-extrabold text-slate-900 mt-0.5">
                      {formatINR(req.budgetMinCTC)} – {formatINR(req.budgetMaxCTC)}
                    </div>
                    <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                      &ge; 50% Basic Salary Mandated under Labour Code 2026
                    </div>
                  </div>

                  {/* Skills tags */}
                  <div className="flex flex-wrap gap-1 mt-3">
                    {req.requiredSkills.map((sk) => (
                      <span
                        key={sk}
                        className="text-[10px] bg-indigo-50/70 text-indigo-700 px-2 py-0.5 rounded-md font-medium"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-500 font-medium">Headcount Progress:</span>
                    <span className="font-bold text-slate-800">
                      {req.filledCount} of {req.openings} Filled
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-indigo-600 h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, (req.filledCount / req.openings) * 100)}%` }}
                    />
                  </div>

                  {/* Approval Action for TA Head */}
                  {req.status === 'PENDING_APPROVAL' && roleConfig.permissions.canApproveRequisition && (
                    <button
                      type="button"
                      onClick={() => {
                        setRequisitions((prev) =>
                          prev.map((r) =>
                            r.id === req.id
                              ? {
                                  ...r,
                                  status: 'OPEN',
                                  approvedBy: roleConfig.title,
                                  approvedAt: new Date().toISOString().split('T')[0],
                                }
                              : r
                          )
                        );
                        logAuditEvent(
                          'APPROVE_REQUISITION',
                          'REQUISITION',
                          req.id,
                          `Approved Requisition ${req.requisitionCode}`,
                          `Sanctioned headcount budget by ${roleConfig.role}.`
                        );
                        triggerNotification(`Requisition ${req.requisitionCode} approved.`);
                      }}
                      className="mt-3 w-full py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition"
                    >
                      Approve Requisition Budget
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. SUB-TAB 3: OFFER & 50% BASIC CTC STRUCTURING ENGINE */}
      {activeSubTab === 'OFFERS_CTC' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <div className="flex items-center space-x-2">
              <IndianRupee className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">
                Statutory CTC Breakup Simulator (Labour Code 2026 Mandate)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Ensures candidate offers comply with the mandatory 50% Basic Salary threshold under Indian Code on Wages, calculating statutory Provident Fund (EPFO), ESIC, and take-home pay.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Input Controls */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4 text-xs">
              <h4 className="font-bold text-slate-900 uppercase tracking-wide text-[11px]">
                Offer Parameters
              </h4>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Target Annual Cost to Company (CTC)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    step={50000}
                    value={offerAnnualCTC}
                    onChange={(e) => setOfferAnnualCTC(Number(e.target.value))}
                    className="w-full pl-8 pr-3 py-2 bg-white border border-slate-300 rounded-lg font-bold text-sm text-indigo-900"
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                  <span>₹12.0 LPA</span>
                  <span>₹24.0 LPA</span>
                  <span>₹45.0 LPA</span>
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-900">
                <div className="font-bold flex items-center">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                  Code on Wages 50% Rule Enforced
                </div>
                <p className="text-[11px] text-emerald-800 mt-1 leading-relaxed">
                  Basic wages set at exactly 50% of monthly gross. Eliminates retrospective wage penalties and ensures compliance with EPF Section 14B.
                </p>
              </div>

              <div className="pt-2">
                <span className="font-semibold text-slate-700">Governance Role Sign-off:</span>
                <div className="text-[11px] text-indigo-700 font-bold mt-0.5">
                  {roleConfig.title}
                </div>
                <div className="text-[10px] text-slate-500">
                  {roleConfig.permissions.canApproveOfferCTC
                    ? 'Authorized to certify statutory CTC structures.'
                    : 'Read-only simulator; approval requires Comp & Benefits or TA Head.'}
                </div>
              </div>
            </div>

            {/* Calculated Breakdown Display */}
            {(() => {
              const simulated = calculateCompliantCTC(offerAnnualCTC);

              return (
                <div className="lg:col-span-2 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="bg-indigo-50/60 p-3 rounded-xl border border-indigo-100">
                      <span className="text-[10px] text-indigo-700 font-semibold uppercase">Monthly Gross</span>
                      <div className="text-xl font-black text-indigo-950 mt-0.5">
                        {formatINR(simulated.monthlyGross)}
                      </div>
                      <span className="text-[10px] text-indigo-600">Total Monthly Earnings</span>
                    </div>

                    <div className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-100">
                      <span className="text-[10px] text-emerald-700 font-semibold uppercase">Basic Salary (50%)</span>
                      <div className="text-xl font-black text-emerald-950 mt-0.5">
                        {formatINR(simulated.basicSalary)}
                      </div>
                      <span className="text-[10px] text-emerald-700 font-bold">&ge; 50% Compliant</span>
                    </div>

                    <div className="bg-blue-50/60 p-3 rounded-xl border border-blue-100">
                      <span className="text-[10px] text-blue-700 font-semibold uppercase">PF Remittance</span>
                      <div className="text-xl font-black text-blue-950 mt-0.5">
                        {formatINR(simulated.employeePFMonthly + simulated.employerPFMonthly)}
                      </div>
                      <span className="text-[10px] text-blue-600">EE + ER combined</span>
                    </div>

                    <div className="bg-purple-50/60 p-3 rounded-xl border border-purple-100">
                      <span className="text-[10px] text-purple-700 font-semibold uppercase">Est. Take-Home</span>
                      <div className="text-xl font-black text-purple-950 mt-0.5">
                        {formatINR(simulated.estimatedNetTakeHome)}
                      </div>
                      <span className="text-[10px] text-purple-600">Net in-hand / mo</span>
                    </div>
                  </div>

                  {/* Detailed Salary Structure Table */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 font-bold text-slate-600 uppercase text-[10px]">
                        <tr>
                          <th className="py-2.5 px-3">Salary Component</th>
                          <th className="py-2.5 px-3">Monthly (INR)</th>
                          <th className="py-2.5 px-3">Annualized (INR)</th>
                          <th className="py-2.5 px-3">Statutory Guideline</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-800">
                        <tr>
                          <td className="py-2 px-3 font-semibold text-slate-900">Basic Salary (50%)</td>
                          <td className="py-2 px-3 font-mono font-bold text-emerald-700">{formatINR(simulated.basicSalary)}</td>
                          <td className="py-2 px-3 font-mono">{formatINR(simulated.basicSalary * 12)}</td>
                          <td className="py-2 px-3 text-[11px] text-slate-500">Mandatory 50% under Code on Wages</td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 font-semibold text-slate-900">House Rent Allowance (HRA)</td>
                          <td className="py-2 px-3 font-mono">{formatINR(simulated.hra)}</td>
                          <td className="py-2 px-3 font-mono">{formatINR(simulated.hra * 12)}</td>
                          <td className="py-2 px-3 text-[11px] text-slate-500">40% of Basic Salary</td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 font-semibold text-slate-900">Special Allowance</td>
                          <td className="py-2 px-3 font-mono">{formatINR(simulated.specialAllowance)}</td>
                          <td className="py-2 px-3 font-mono">{formatINR(simulated.specialAllowance * 12)}</td>
                          <td className="py-2 px-3 text-[11px] text-slate-500">Balancing taxable earnings component</td>
                        </tr>
                        <tr className="bg-slate-50/50">
                          <td className="py-2 px-3 font-bold text-slate-900">Gross Monthly Remuneration</td>
                          <td className="py-2 px-3 font-mono font-bold text-indigo-900">{formatINR(simulated.monthlyGross)}</td>
                          <td className="py-2 px-3 font-mono font-bold text-indigo-900">{formatINR(simulated.monthlyGross * 12)}</td>
                          <td className="py-2 px-3 text-[11px] font-semibold text-indigo-700">Gross Wage Base</td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 text-slate-600">Less: Provident Fund (EE Share 12%)</td>
                          <td className="py-2 px-3 font-mono text-rose-700">-{formatINR(simulated.employeePFMonthly)}</td>
                          <td className="py-2 px-3 font-mono text-rose-700">-{formatINR(simulated.employeePFMonthly * 12)}</td>
                          <td className="py-2 px-3 text-[11px] text-slate-500">EPFO A/c 01 (Cap ₹25,000 ceiling)</td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 text-slate-600">Less: Projected Monthly TDS (Sec 192)</td>
                          <td className="py-2 px-3 font-mono text-rose-700">-{formatINR(simulated.projectedMonthlyTDS)}</td>
                          <td className="py-2 px-3 font-mono text-rose-700">-{formatINR(simulated.projectedMonthlyTDS * 12)}</td>
                          <td className="py-2 px-3 text-[11px] text-slate-500">CBDT Section 115BAC New Tax Regime</td>
                        </tr>
                        <tr className="bg-emerald-50/60 font-bold text-emerald-950">
                          <td className="py-2 px-3">Net Estimated Take-Home Pay</td>
                          <td className="py-2 px-3 font-mono text-sm">{formatINR(simulated.estimatedNetTakeHome)}</td>
                          <td className="py-2 px-3 font-mono text-sm">{formatINR(simulated.estimatedNetTakeHome * 12)}</td>
                          <td className="py-2 px-3 text-[11px] text-emerald-800">Direct Bank Credit Estimate</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* 6. SUB-TAB 4: ACCESS & CONTROL RESPONSIBILITY MATRIX & AUDIT TRAIL */}
      {activeSubTab === 'CONTROL_RESPONSIBILITY' && (
        <div className="space-y-6">
          {/* Responsibility Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {Object.values(RECRUITMENT_ROLE_RESPONSIBILITIES).map((r) => (
              <div
                key={r.role}
                onClick={() => {
                  setActiveRole(r.role);
                  triggerNotification(`Switched active actor to: ${r.title}`);
                }}
                className={`p-4 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                  activeRole === r.role
                    ? 'bg-indigo-50/90 border-indigo-400 ring-2 ring-indigo-500/20 shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${r.badgeColor}`}>
                      {r.badge}
                    </span>
                    {activeRole === r.role && (
                      <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                    )}
                  </div>

                  <h4 className="text-xs font-bold text-slate-900 mt-2">{r.title}</h4>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{r.description}</p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 text-[10px] text-indigo-600 font-semibold flex items-center justify-between">
                  <span>{r.keyResponsibilities.length} Responsibilities</span>
                  <span className="text-slate-400">&rarr;</span>
                </div>
              </div>
            ))}
          </div>

          {/* Granular Responsibility Matrix Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center">
                  <ShieldCheck className="w-4 h-4 mr-2 text-indigo-600" />
                  RECRUITMENT GOVERNANCE &amp; PERMISSION CONTROL MATRIX
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Granular control boundary matrix across all recruitment roles.
                </p>
              </div>
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded-md border border-indigo-100">
                Active Actor: {roleConfig.title}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-bold text-slate-600 uppercase text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Operational Control &amp; Responsibility Head</th>
                    <th className="py-3 px-3 text-center">TA Head</th>
                    <th className="py-3 px-3 text-center">HR Recruiter</th>
                    <th className="py-3 px-3 text-center">Hiring Manager</th>
                    <th className="py-3 px-3 text-center">Comp &amp; Benefits</th>
                    <th className="py-3 px-3 text-center">Auditor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {[
                    {
                      head: 'Create New Job Requisition',
                      desc: 'Raise headcount opening and specification',
                      ta: true,
                      rec: true,
                      hm: true,
                      comp: false,
                      aud: false,
                    },
                    {
                      head: 'Approve Requisition Budget',
                      desc: 'Sanction CTC range & headcount quota',
                      ta: true,
                      rec: false,
                      hm: false,
                      comp: false,
                      aud: false,
                    },
                    {
                      head: 'View Full Company Pipeline',
                      desc: 'Cross-department candidate access',
                      ta: true,
                      rec: true,
                      hm: false,
                      comp: true,
                      aud: true,
                    },
                    {
                      head: 'Advance Candidate Pipeline Stage',
                      desc: 'Screening to Tech / Managerial / Offer',
                      ta: true,
                      rec: true,
                      hm: false,
                      comp: false,
                      aud: false,
                    },
                    {
                      head: 'Submit Interview Scorecard & Rating',
                      desc: 'Technical & cultural evaluation ratings',
                      ta: true,
                      rec: true,
                      hm: true,
                      comp: false,
                      aud: false,
                    },
                    {
                      head: 'Structure CTC & Verify 50% Basic Rule',
                      desc: 'Labour Code 2026 statutory audit',
                      ta: true,
                      rec: false,
                      hm: false,
                      comp: true,
                      aud: false,
                    },
                    {
                      head: 'Approve Final Offer Package',
                      desc: 'Sign-off on offer letter & bonus',
                      ta: true,
                      rec: false,
                      hm: false,
                      comp: true,
                      aud: false,
                    },
                    {
                      head: '1-Click Direct Enroll into Master Payroll',
                      desc: 'Create New Joinee Master profile & UAN link',
                      ta: true,
                      rec: false,
                      hm: false,
                      comp: false,
                      aud: false,
                    },
                    {
                      head: 'Export Candidate & Diversity Reports',
                      desc: 'CSV/Excel export of ATS dossiers',
                      ta: true,
                      rec: true,
                      hm: false,
                      comp: true,
                      aud: true,
                    },
                  ].map((row) => (
                    <tr key={row.head} className="hover:bg-slate-50/60 transition">
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-slate-900">{row.head}</div>
                        <div className="text-[10px] text-slate-500">{row.desc}</div>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {row.ta ? (
                          <span className="inline-block p-1 bg-emerald-100 text-emerald-800 rounded-full">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <span className="inline-block p-1 bg-slate-100 text-slate-400 rounded-full">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {row.rec ? (
                          <span className="inline-block p-1 bg-emerald-100 text-emerald-800 rounded-full">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <span className="inline-block p-1 bg-slate-100 text-slate-400 rounded-full">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {row.hm ? (
                          <span className="inline-block p-1 bg-emerald-100 text-emerald-800 rounded-full">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <span className="inline-block p-1 bg-slate-100 text-slate-400 rounded-full">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {row.comp ? (
                          <span className="inline-block p-1 bg-emerald-100 text-emerald-800 rounded-full">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <span className="inline-block p-1 bg-slate-100 text-slate-400 rounded-full">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {row.aud ? (
                          <span className="inline-block p-1 bg-emerald-100 text-emerald-800 rounded-full">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <span className="inline-block p-1 bg-slate-100 text-slate-400 rounded-full">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Real-time Recruitment Audit Trail */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  RECRUITMENT ACTIVITY &amp; CONTROL AUDIT TRAIL
                </h3>
              </div>
              <span className="text-xs text-slate-500">
                {auditLogs.length} Logged Governance Events
              </span>
            </div>

            <div className="space-y-2 text-xs">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-900">{log.summary}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {log.action}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{log.details}</div>
                  </div>

                  <div className="text-right sm:self-auto self-start text-[10px] text-slate-400 font-mono">
                    <div>By: {log.performedBy}</div>
                    <div>{log.timestamp}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 7. CANDIDATE 360 DRAWER / MODAL */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-base font-bold text-slate-900">{selectedCandidate.name}</h3>
                  <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                    {selectedCandidate.candidateCode}
                  </span>
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                    {selectedCandidate.stage.replace('_', ' ')}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {selectedCandidate.appliedRole} &bull; {selectedCandidate.department} &bull; Sourced via {selectedCandidate.source}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCandidate(null)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-5 text-xs">
              {/* Top Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Experience</span>
                  <div className="font-bold text-slate-900 text-sm mt-0.5">{selectedCandidate.totalExperienceYears} Years</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Current CTC</span>
                  <div className="font-bold text-slate-900 text-sm mt-0.5">{formatINR(selectedCandidate.currentCTC)}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Expected CTC</span>
                  <div className="font-bold text-indigo-700 text-sm mt-0.5">{formatINR(selectedCandidate.expectedCTC)}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Notice Period</span>
                  <div className="font-bold text-slate-900 text-sm mt-0.5">{selectedCandidate.noticePeriodDays} Days</div>
                </div>
              </div>

              {/* Skills & Contact */}
              <div className="space-y-2">
                <span className="font-bold text-slate-700">Verified Technical Skills:</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCandidate.skills.map((s) => (
                    <span key={s} className="px-2 py-1 bg-indigo-50 text-indigo-800 font-semibold rounded-lg text-xs">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Interview Scorecards List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm flex items-center">
                    <Award className="w-4 h-4 mr-1.5 text-amber-500" />
                    Interview Evaluations ({selectedCandidate.scorecards.length})
                  </span>
                  {roleConfig.permissions.canSubmitScorecard && (
                    <button
                      type="button"
                      onClick={() => setIsScorecardModalOpen(true)}
                      className="px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg font-bold text-xs transition"
                    >
                      + Record Scorecard
                    </button>
                  )}
                </div>

                {selectedCandidate.scorecards.length === 0 ? (
                  <div className="p-4 bg-slate-50 rounded-xl text-center text-slate-400 text-xs italic">
                    No interview rounds recorded yet. Use button above to record feedback.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedCandidate.scorecards.map((sc) => (
                      <div key={sc.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{sc.roundName}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              sc.recommendation === 'STRONG_HIRE' || sc.recommendation === 'HIRE'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {sc.recommendation}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Evaluator: <strong>{sc.interviewerName}</strong> ({sc.interviewerRole}) &bull; {sc.scheduledDate}
                        </div>
                        <p className="text-slate-700 text-xs leading-relaxed italic bg-white p-2 rounded-lg border border-slate-100">
                          &ldquo;{sc.feedbackNotes}&rdquo;
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Offer Details (If Present) */}
              {selectedCandidate.offer && (
                <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-950 text-sm flex items-center">
                      <IndianRupee className="w-4 h-4 mr-1 text-indigo-600" />
                      Statutory Offer Package
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {selectedCandidate.offer.offerStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500">Offered Annual CTC</span>
                      <div className="font-bold text-indigo-900 text-sm">{formatINR(selectedCandidate.offer.annualCTC)}</div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500">Monthly Basic (50%)</span>
                      <div className="font-bold text-emerald-700 text-sm">{formatINR(selectedCandidate.offer.basicSalary)}</div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500">Est. Take-Home</span>
                      <div className="font-bold text-slate-900 text-sm">{formatINR(selectedCandidate.offer.estimatedNetTakeHome)}</div>
                    </div>
                  </div>

                  {/* Actions for Offer */}
                  <div className="flex items-center space-x-2 pt-2 border-t border-indigo-100">
                    {selectedCandidate.offer.offerStatus === 'DRAFT' && roleConfig.permissions.canApproveOfferCTC && (
                      <button
                        type="button"
                        onClick={() => handleApproveOffer(selectedCandidate.id)}
                        className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-bold text-xs hover:bg-emerald-700 transition"
                      >
                        Approve Offer Package
                      </button>
                    )}

                    {selectedCandidate.stage === 'HIRED' && (
                      <button
                        type="button"
                        onClick={() => handleDirectEnrollToPayroll(selectedCandidate)}
                        className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg font-bold text-xs hover:bg-indigo-700 transition flex items-center"
                      >
                        <UserCheck className="w-3.5 h-3.5 mr-1" />
                        Direct Enroll to Master Payroll
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                Logged Actor: <strong>{roleConfig.title}</strong>
              </span>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    handleOpenStatusModal(selectedCandidate);
                  }}
                  className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg font-bold text-xs transition flex items-center"
                >
                  <Edit3 className="w-3.5 h-3.5 mr-1" />
                  Update Status
                </button>

                {roleConfig.permissions.canScheduleInterview && (
                  <button
                    type="button"
                    onClick={() => {
                      handleOpenScheduleModal(selectedCandidate);
                    }}
                    className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg font-semibold text-xs transition flex items-center"
                  >
                    <Calendar className="w-3.5 h-3.5 mr-1" />
                    Schedule Round
                  </button>
                )}

                {roleConfig.permissions.canMoveCandidateStage && selectedCandidate.stage !== 'HIRED' && (
                  <button
                    type="button"
                    onClick={() => {
                      const stages: CandidateStage[] = [
                        'SOURCED',
                        'SCREENING',
                        'TECHNICAL_INTERVIEW',
                        'MANAGERIAL_ROUND',
                        'OFFER_STAGE',
                        'HIRED',
                      ];
                      const curIdx = stages.indexOf(selectedCandidate.stage);
                      if (curIdx >= 0 && curIdx < stages.length - 1) {
                        handleMoveCandidateStage(selectedCandidate.id, stages[curIdx + 1]);
                      }
                    }}
                    className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg font-bold text-xs hover:bg-indigo-700 transition"
                  >
                    Advance to Next Stage &rarr;
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedCandidate(null)}
                  className="px-3 py-1.5 bg-slate-200 text-slate-700 rounded-lg font-semibold text-xs hover:bg-slate-300 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 8. MODAL: RECORD INTERVIEW SCORECARD */}
      {isScorecardModalOpen && selectedCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Submit Interview Scorecard: {selectedCandidate.name}
              </h3>
              <button onClick={() => setIsScorecardModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                &times;
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Interview Round</label>
                <input
                  type="text"
                  value={scorecardForm.roundName}
                  onChange={(e) => setScorecardForm({ ...scorecardForm, roundName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Technical Skills (1-5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={scorecardForm.technicalSkills}
                    onChange={(e) => setScorecardForm({ ...scorecardForm, technicalSkills: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Problem Solving (1-5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={scorecardForm.problemSolving}
                    onChange={(e) => setScorecardForm({ ...scorecardForm, problemSolving: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Final Recommendation</label>
                <select
                  value={scorecardForm.recommendation}
                  onChange={(e) => setScorecardForm({ ...scorecardForm, recommendation: e.target.value as ScorecardRecommendation })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold text-indigo-700"
                >
                  <option value="STRONG_HIRE">Strong Hire (Top 5%)</option>
                  <option value="HIRE">Hire (Meets Bar)</option>
                  <option value="HOLD">Hold (Needs Second Opinion)</option>
                  <option value="REJECT">Reject (Below Bar)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Detailed Technical Feedback</label>
                <textarea
                  rows={3}
                  value={scorecardForm.feedbackNotes}
                  onChange={(e) => setScorecardForm({ ...scorecardForm, feedbackNotes: e.target.value })}
                  placeholder="Specific architectural observations, coding strengths, or knowledge gaps..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsScorecardModalOpen(false)}
                className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitScorecard}
                className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg font-bold text-xs hover:bg-indigo-700"
              >
                Submit Scorecard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. MODAL: CREATE NEW JOB REQUISITION */}
      {isNewRequisitionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Raise New Job Requisition
              </h3>
              <button onClick={() => setIsNewRequisitionModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateRequisition} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Position / Job Title *</label>
                <input
                  type="text"
                  required
                  value={reqForm.title}
                  onChange={(e) => setReqForm({ ...reqForm, title: e.target.value })}
                  placeholder="e.g. Lead Cloud Infrastructure Engineer"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={reqForm.department}
                    onChange={(e) => setReqForm({ ...reqForm, department: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Operations">Operations</option>
                    <option value="Finance">Finance</option>
                    <option value="Human Resources">Human Resources</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Openings</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={reqForm.openings}
                    onChange={(e) => setReqForm({ ...reqForm, openings: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Budget Min CTC (INR)</label>
                  <input
                    type="number"
                    step={100000}
                    value={reqForm.budgetMinCTC}
                    onChange={(e) => setReqForm({ ...reqForm, budgetMinCTC: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Budget Max CTC (INR)</label>
                  <input
                    type="number"
                    step={100000}
                    value={reqForm.budgetMaxCTC}
                    onChange={(e) => setReqForm({ ...reqForm, budgetMaxCTC: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Required Skills (Comma-separated)</label>
                <input
                  type="text"
                  value={reqForm.requiredSkills}
                  onChange={(e) => setReqForm({ ...reqForm, requiredSkills: e.target.value })}
                  placeholder="Kubernetes, Terraform, AWS, Docker"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-medium"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewRequisitionModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg font-bold text-xs hover:bg-indigo-700"
                >
                  Submit Requisition
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 10. MODAL: RBAC MATRIX QUICK VIEW */}
      {isRbacMatrixModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Recruitment Control Responsibility Matrix
                </h3>
              </div>
              <button onClick={() => setIsRbacMatrixModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                &times;
              </button>
            </div>

            <div className="space-y-3 text-xs max-h-[60vh] overflow-y-auto">
              <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-100">
                <span className="font-bold text-indigo-950">Active Role: {roleConfig.title}</span>
                <p className="text-[11px] text-indigo-800 mt-1">{roleConfig.description}</p>
              </div>

              <div className="space-y-1.5">
                <span className="font-bold text-slate-700">Key Control Responsibilities:</span>
                <ul className="space-y-1 list-disc list-inside text-slate-600 text-[11px]">
                  {roleConfig.keyResponsibilities.map((resp, idx) => (
                    <li key={idx}>{resp}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsRbacMatrixModalOpen(false)}
                className="px-3.5 py-1.5 bg-slate-200 text-slate-800 rounded-lg text-xs font-bold hover:bg-slate-300"
              >
                Close Matrix
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. MODAL: UPDATE CANDIDATE STATUS & PIPELINE STAGE */}
      {isStatusModalOpen && statusModalCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center">
                  <Activity className="w-4 h-4 mr-1.5 text-indigo-600" />
                  Update Candidate Stage &amp; Pipeline Status
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {statusModalCandidate.name} ({statusModalCandidate.candidateCode}) &bull;{' '}
                  {statusModalCandidate.appliedRole}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsStatusModalOpen(false);
                  setStatusModalCandidate(null);
                }}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                &times;
              </button>
            </div>

            {/* Candidate Quick Stats Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-[11px]">
              <div>
                <span className="text-[10px] text-slate-400 uppercase">Department</span>
                <div className="font-bold text-slate-800">{statusModalCandidate.department}</div>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase">Experience</span>
                <div className="font-bold text-slate-800">{statusModalCandidate.totalExperienceYears} Years</div>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase">Expected CTC</span>
                <div className="font-bold text-indigo-700">{formatINR(statusModalCandidate.expectedCTC)}</div>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase">Notice Period</span>
                <div className="font-bold text-slate-800">{statusModalCandidate.noticePeriodDays} Days</div>
              </div>
            </div>

            {/* Current Stage Indicator */}
            <div className="p-2.5 bg-indigo-50/70 rounded-xl border border-indigo-100 text-xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-semibold text-indigo-700 uppercase">Currently In Stage:</span>
                <div className="font-bold text-indigo-950">
                  {statusModalCandidate.stage.replace('_', ' ')}
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-semibold text-indigo-700 uppercase">Current Status:</span>
                <div className="font-semibold text-slate-700 text-[11px]">
                  {statusModalCandidate.stageStatus || 'In Progress'}
                </div>
              </div>
            </div>

            {/* Form Body */}
            <div className="space-y-3.5 text-xs">
              {/* 1. Select Target Stage */}
              <div>
                <label className="block font-bold text-slate-800 mb-1.5 flex items-center justify-between">
                  <span>1. Advance / Select Pipeline Stage:</span>
                  <span className="text-[10px] font-normal text-slate-500">
                    Click stage to calibrate progress
                  </span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {PIPELINE_STAGES.map((stg) => {
                    const isSelected = statusForm.targetStage === stg.id;
                    return (
                      <button
                        key={stg.id}
                        type="button"
                        onClick={() => {
                          setStatusForm((prev) => ({
                            ...prev,
                            targetStage: stg.id,
                            stageStatus: STAGE_STATUS_OPTIONS[stg.id]?.[0] || '',
                          }));
                        }}
                        className={`p-2 rounded-lg text-left border transition cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'bg-indigo-600 text-white border-indigo-700 shadow-2xs font-bold'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold">{stg.label}</span>
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </div>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setStatusForm((prev) => ({
                        ...prev,
                        targetStage: 'REJECTED',
                        stageStatus: STAGE_STATUS_OPTIONS.REJECTED[0],
                      }));
                    }}
                    className={`p-2 rounded-lg text-left border transition cursor-pointer flex flex-col justify-between ${
                      statusForm.targetStage === 'REJECTED'
                        ? 'bg-rose-600 text-white border-rose-700 shadow-2xs font-bold'
                        : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold">Archived / Rejected</span>
                      {statusForm.targetStage === 'REJECTED' && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </button>
                </div>
              </div>

              {/* 2. Granular Stage Status Selector */}
              <div>
                <label className="block font-bold text-slate-800 mb-1 flex items-center justify-between">
                  <span>2. Stage Status Milestone:</span>
                  <span className="text-[10px] font-semibold text-indigo-600">
                    Preset for {statusForm.targetStage.replace('_', ' ')}
                  </span>
                </label>
                <select
                  value={statusForm.stageStatus}
                  onChange={(e) => setStatusForm({ ...statusForm, stageStatus: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 font-bold text-slate-900 focus:outline-hidden focus:border-indigo-500"
                >
                  {(STAGE_STATUS_OPTIONS[statusForm.targetStage] || []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                  <option value="Custom">Custom status...</option>
                </select>

                <div className="mt-1.5">
                  <input
                    type="text"
                    value={statusForm.stageStatus}
                    onChange={(e) => setStatusForm({ ...statusForm, stageStatus: e.target.value })}
                    placeholder="Or type custom status label..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                  />
                </div>
              </div>

              {/* 3. Next Action & Follow-Up */}
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  3. Next Action &amp; Follow-up Target:
                </label>
                <input
                  type="text"
                  value={statusForm.nextFollowUpAction}
                  onChange={(e) => setStatusForm({ ...statusForm, nextFollowUpAction: e.target.value })}
                  placeholder="e.g. Schedule Round 2 system architecture with Sameer Joshi by Oct 2"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-900"
                />
              </div>

              {/* 4. Candidate Rating */}
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  4. Evaluation Rating (1 - 5 Stars):
                </label>
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setStatusForm({ ...statusForm, rating: star })}
                      className={`text-lg p-1 transition cursor-pointer ${
                        star <= statusForm.rating ? 'text-amber-500' : 'text-slate-300 hover:text-amber-300'
                      }`}
                    >
                      ★
                    </button>
                  ))}
                  <span className="text-xs text-slate-600 font-semibold ml-2">
                    {statusForm.rating === 5
                      ? '5/5 - Strong Hire (Exceptional)'
                      : statusForm.rating === 4
                      ? '4/5 - Hire (Above Bar)'
                      : statusForm.rating === 3
                      ? '3/5 - Borderline / Hold'
                      : 'Below Bar'}
                  </span>
                </div>
              </div>

              {/* 5. Recruiter Notes */}
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  5. Recruiter Progress Notes &amp; Observations:
                </label>
                <textarea
                  rows={2}
                  value={statusForm.recruiterNote}
                  onChange={(e) => setStatusForm({ ...statusForm, recruiterNote: e.target.value })}
                  placeholder="Record immediate observations, interview feedback, notice buyout alignment, or compensation feedback..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs"
                />
              </div>

              {/* 6. Optional: Schedule Next Round Toggle */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={statusForm.scheduleNextRound}
                    onChange={(e) => setStatusForm({ ...statusForm, scheduleNextRound: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300"
                  />
                  <span className="font-bold text-slate-900 text-xs flex items-center">
                    <Calendar className="w-3.5 h-3.5 mr-1 text-indigo-600" />
                    Schedule Next Interview Round for this Candidate
                  </span>
                </label>

                {statusForm.scheduleNextRound && (
                  <div className="space-y-2.5 pt-2 border-t border-slate-200">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                        Round Topic / Name
                      </label>
                      <input
                        type="text"
                        value={statusForm.roundName}
                        onChange={(e) => setStatusForm({ ...statusForm, roundName: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                          Interviewer Panel
                        </label>
                        <input
                          type="text"
                          value={statusForm.interviewerName}
                          onChange={(e) => setStatusForm({ ...statusForm, interviewerName: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                          Interviewer Title
                        </label>
                        <input
                          type="text"
                          value={statusForm.interviewerRole}
                          onChange={(e) => setStatusForm({ ...statusForm, interviewerRole: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                          Scheduled Date
                        </label>
                        <input
                          type="date"
                          value={statusForm.scheduledDate}
                          onChange={(e) => setStatusForm({ ...statusForm, scheduledDate: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                          Scheduled Time
                        </label>
                        <input
                          type="time"
                          value={statusForm.scheduledTime}
                          onChange={(e) => setStatusForm({ ...statusForm, scheduledTime: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                          Interview Mode
                        </label>
                        <select
                          value={statusForm.locationMode}
                          onChange={(e) =>
                            setStatusForm({
                              ...statusForm,
                              locationMode: e.target.value as any,
                            })
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                        >
                          <option value="GOOGLE_MEET">Google Meet</option>
                          <option value="TEAMS">Microsoft Teams</option>
                          <option value="IN_PERSON">In-Person Office</option>
                          <option value="PHONE">Telephonic Screen</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                          Meeting Link / Room
                        </label>
                        <input
                          type="text"
                          value={statusForm.meetLink}
                          onChange={(e) => setStatusForm({ ...statusForm, meetLink: e.target.value })}
                          placeholder="https://meet.google.com/..."
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Notification Simulation Checkbox */}
              <label className="flex items-center space-x-2 text-slate-600 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={statusForm.notifyCandidate}
                  onChange={(e) => setStatusForm({ ...statusForm, notifyCandidate: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300"
                />
                <span>Simulate automated candidate notification email &amp; interviewer calendar invite</span>
              </label>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <span className="text-[11px] text-slate-500">
                Logged Actor: <strong>{roleConfig.title}</strong>
              </span>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsStatusModalOpen(false);
                    setStatusModalCandidate(null);
                  }}
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg font-semibold text-xs hover:bg-slate-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveStatusModal}
                  className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg font-bold text-xs hover:bg-indigo-700 shadow-2xs transition"
                >
                  Save &amp; Apply Status Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 12. MODAL: QUICK SCHEDULE INTERVIEW ROUND */}
      {isScheduleModalOpen && scheduleModalCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center">
                  <Calendar className="w-4 h-4 mr-1.5 text-indigo-600" />
                  Schedule Interview Round
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Candidate: <strong>{scheduleModalCandidate.name}</strong> ({scheduleModalCandidate.appliedRole})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsScheduleModalOpen(false);
                  setScheduleModalCandidate(null);
                }}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                &times;
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Interview Round Name *</label>
                <input
                  type="text"
                  value={scheduleForm.roundName}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, roundName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Interviewer Name *</label>
                  <input
                    type="text"
                    value={scheduleForm.interviewerName}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, interviewerName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Interviewer Role</label>
                  <input
                    type="text"
                    value={scheduleForm.interviewerRole}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, interviewerRole: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Scheduled Date *</label>
                  <input
                    type="date"
                    value={scheduleForm.scheduledDate}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, scheduledDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Scheduled Time *</label>
                  <input
                    type="time"
                    value={scheduleForm.scheduledTime}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, scheduledTime: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Interview Mode</label>
                  <select
                    value={scheduleForm.locationMode}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, locationMode: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-medium"
                  >
                    <option value="GOOGLE_MEET">Google Meet</option>
                    <option value="TEAMS">Microsoft Teams</option>
                    <option value="IN_PERSON">In-Person Office</option>
                    <option value="PHONE">Telephonic Screen</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Meeting Link</label>
                  <input
                    type="text"
                    value={scheduleForm.meetLink}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, meetLink: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-indigo-700"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Panel Evaluation Notes</label>
                <textarea
                  rows={2}
                  value={scheduleForm.notes}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, notes: e.target.value })}
                  placeholder="Instructions for the interviewer panel..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsScheduleModalOpen(false);
                  setScheduleModalCandidate(null);
                }}
                className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg font-semibold text-xs hover:bg-slate-200 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveScheduledInterview}
                className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg font-bold text-xs hover:bg-indigo-700 shadow-2xs transition"
              >
                Confirm &amp; Schedule Round
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
