import React, { useState, useEffect } from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  Search,
  Filter,
  Pin,
  Download,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Heart,
  MessageCircle,
  Share2,
  Shield,
  Sparkles,
  Award,
  Clock,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Eye,
  Send,
  Lock,
  Globe,
  Sliders,
  Check,
  Building,
  UserCheck,
  Info,
  RefreshCw,
} from 'lucide-react';
import {
  CompanyNotice,
  CompanyPolicy,
  CelebrationCard,
  NoticeCategory,
  PolicyCategory,
  CelebrationType,
  EmployeeDPDPConsent,
  FeedComment,
} from '../../types/companyHub';
import {
  getCompanyNotices,
  getCompanyPolicies,
  getCelebrationCards,
  getEmployeeDPDPConsent,
  saveEmployeeDPDPConsent,
  markNoticeAsRead,
  acknowledgePolicy,
  toggleCardReaction,
  postCardComment,
  filterNoticesForEmployee,
  getHubSettings,
  runDailyCelebrationSyncJob,
} from '../../utils/companyHubStorage';
import { SAMPLE_PAYROLL_REGISTER } from '../../data/samplePayrollData';
import { MasterPayrollRow } from '../../types/payroll';
import { WishCelebrationModal } from './WishCelebrationModal';
import { ShareableGreetingCardModal } from './ShareableGreetingCardModal';

interface CompanyHubEmployeeViewProps {
  currentUser?: {
    employeeCode: string;
    name: string;
    department: string;
    designation: string;
    avatar: string;
    location: string;
  };
  initialSubTab?: 'feed' | 'notices' | 'policies' | 'privacy';
  initialTab?: 'feed' | 'notices' | 'policies' | 'privacy';
  onTabChange?: (tab: 'feed' | 'notices' | 'policies' | 'privacy') => void;
  allPayrollRows?: MasterPayrollRow[];
}

export const CompanyHubEmployeeView: React.FC<CompanyHubEmployeeViewProps> = ({
  currentUser: userProp,
  initialSubTab,
  initialTab,
  onTabChange,
  allPayrollRows = SAMPLE_PAYROLL_REGISTER,
}) => {
  const activeUser = userProp || {
    employeeCode: 'EMP1001',
    name: 'Aarav Sharma',
    department: 'Engineering',
    designation: 'Lead Software Engineer',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=EMP1001',
    location: 'Bengaluru',
  };

  const [subTab, setSubTab] = useState<'feed' | 'notices' | 'policies' | 'privacy'>(
    initialSubTab || initialTab || 'feed'
  );

  // Synchronize when initialSubTab or initialTab changes from external navigation
  useEffect(() => {
    const target = initialSubTab || initialTab;
    if (target) {
      setSubTab(target);
    }
  }, [initialSubTab, initialTab]);

  const handleSwitchTab = (newTab: 'feed' | 'notices' | 'policies' | 'privacy') => {
    setSubTab(newTab);
    if (onTabChange) {
      onTabChange(newTab);
    }
  };

  // Data States
  const [notices, setNotices] = useState<CompanyNotice[]>([]);
  const [policies, setPolicies] = useState<CompanyPolicy[]>([]);
  const [celebrations, setCelebrations] = useState<CelebrationCard[]>([]);
  const [dpdpConsent, setDpdpConsent] = useState<EmployeeDPDPConsent>({
    employeeCode: activeUser.employeeCode,
    showBirthdayInFeed: true,
    showAnniversaryInFeed: true,
    showPhotoInFeed: true,
    updatedAt: new Date().toISOString(),
  });
  const [consentSavedMsg, setConsentSavedMsg] = useState(false);
  const [syncFeedbackMsg, setSyncFeedbackMsg] = useState<string | null>(null);

  // Modals & Drawers
  const [selectedNotice, setSelectedNotice] = useState<CompanyNotice | null>(null);
  const [selectedPolicyForPreview, setSelectedPolicyForPreview] = useState<CompanyPolicy | null>(null);
  const [selectedPolicyHistory, setSelectedPolicyHistory] = useState<CompanyPolicy | null>(null);
  const [wishModalCard, setWishModalCard] = useState<CelebrationCard | null>(null);
  const [shareCardModalData, setShareCardModalData] = useState<{
    card: CelebrationCard;
    msg: string;
  } | null>(null);

  // Filters & Search States
  const [noticeSearch, setNoticeSearch] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<string>('ALL');
  const [showArchivedNotices, setShowArchivedNotices] = useState(false);

  const [policySearch, setPolicySearch] = useState('');
  const [policyCategory, setPolicyCategory] = useState<string>('ALL');

  const [celebrationFilter, setCelebrationFilter] = useState<
    'ALL' | 'BIRTHDAYS' | 'ANNIVERSARIES' | 'NEW_JOINEES' | 'UPCOMING' | 'MY_WISHES'
  >('ALL');

  // Inline Comment / Wish Inputs
  const [activeCommentCardId, setActiveCommentCardId] = useState<string | null>(null);
  const [inlineCommentText, setInlineCommentText] = useState('');
  const [inlineIsPrivate, setInlineIsPrivate] = useState(false);
  const [inlineEmoji, setInlineEmoji] = useState('🎉');

  // Load initial data and run daily celebration sync from payroll records
  useEffect(() => {
    loadAllData();
  }, [activeUser.employeeCode, allPayrollRows]);

  const loadAllData = () => {
    // Generate cards from Payroll Register & HR Master Data
    const syncedCards = runDailyCelebrationSyncJob(allPayrollRows || SAMPLE_PAYROLL_REGISTER);
    const rawNotices = getCompanyNotices();
    const rawPolicies = getCompanyPolicies();
    const consent = getEmployeeDPDPConsent(activeUser.employeeCode);

    setNotices(rawNotices);
    setPolicies(rawPolicies);
    setCelebrations(syncedCards);
    setDpdpConsent(consent);
  };

  const handleManualSyncFeed = () => {
    const syncedCards = runDailyCelebrationSyncJob(allPayrollRows || SAMPLE_PAYROLL_REGISTER);
    setCelebrations(syncedCards);
    setSyncFeedbackMsg(`Feed updated! Synced ${syncedCards.length} celebration cards from Payroll Register & HR Master Data.`);
    setTimeout(() => setSyncFeedbackMsg(null), 3500);
  };

  // --------------------------------------------------------------------------
  // NOTICE ACTIONS
  // --------------------------------------------------------------------------
  const handleOpenNotice = (notice: CompanyNotice) => {
    setSelectedNotice(notice);
    // Mark as read receipt
    markNoticeAsRead(notice.id, activeUser.employeeCode, activeUser.name, activeUser.department);
    // Refresh local list
    setNotices(getCompanyNotices());
  };

  const filteredNotices = notices.filter((n) => {
    // Expiry check
    const isExpired = n.expiryDate && n.expiryDate < '2026-09-21';
    if (!showArchivedNotices && isExpired) return false;
    if (showArchivedNotices && !isExpired) return false;

    // Search filter
    if (
      noticeSearch &&
      !n.title.toLowerCase().includes(noticeSearch.toLowerCase()) &&
      !n.body.toLowerCase().includes(noticeSearch.toLowerCase())
    ) {
      return false;
    }

    // Category filter
    if (noticeCategory !== 'ALL' && n.category !== noticeCategory) {
      return false;
    }

    // Targeting filter
    if (n.targetAudience === 'DEPARTMENT') {
      if (n.targetValues.length > 0 && !n.targetValues.includes(activeUser.department)) {
        return false;
      }
    }
    if (n.targetAudience === 'LOCATION') {
      if (n.targetValues.length > 0 && !n.targetValues.includes(activeUser.location)) {
        return false;
      }
    }

    return true;
  });

  // --------------------------------------------------------------------------
  // POLICY ACTIONS
  // --------------------------------------------------------------------------
  const handleAcknowledgePolicy = (policyId: string) => {
    acknowledgePolicy(policyId, activeUser.employeeCode, activeUser.name, activeUser.department);
    setPolicies(getCompanyPolicies());
  };

  const filteredPolicies = policies.filter((p) => {
    if (
      policySearch &&
      !p.name.toLowerCase().includes(policySearch.toLowerCase()) &&
      !p.summaryOfChanges.toLowerCase().includes(policySearch.toLowerCase())
    ) {
      return false;
    }
    if (policyCategory !== 'ALL' && p.category !== policyCategory) {
      return false;
    }
    return true;
  });

  // --------------------------------------------------------------------------
  // CELEBRATION ACTIONS
  // --------------------------------------------------------------------------
  const handleToggleReaction = (cardId: string, reactionType: 'LIKE' | 'CELEBRATE' | 'APPLAUD' | 'HEART') => {
    toggleCardReaction(cardId, activeUser.employeeCode, activeUser.name, reactionType);
    setCelebrations(getCelebrationCards());
  };

  const handlePostInlineComment = (cardId: string) => {
    if (!inlineCommentText.trim()) return;
    postCardComment(cardId, {
      cardId,
      senderCode: activeUser.employeeCode,
      senderName: activeUser.name,
      senderAvatar: activeUser.avatar,
      senderDepartment: activeUser.department,
      message: inlineCommentText.trim(),
      emoji: inlineEmoji,
      isPrivate: inlineIsPrivate,
    });
    setInlineCommentText('');
    setActiveCommentCardId(null);
    setInlineIsPrivate(false);
    setCelebrations(getCelebrationCards());
  };

  const filteredCelebrations = celebrations.filter((c) => {
    if (!c.isApprovedByHR) return false; // Show only HR-approved cards
    if (celebrationFilter === 'BIRTHDAYS') return c.type === 'BIRTHDAY' && !c.isUpcoming;
    if (celebrationFilter === 'ANNIVERSARIES') return c.type === 'ANNIVERSARY' && !c.isUpcoming;
    if (celebrationFilter === 'NEW_JOINEES') return c.type === 'NEW_JOINEE';
    if (celebrationFilter === 'UPCOMING') return !!c.isUpcoming;
    if (celebrationFilter === 'MY_WISHES') {
      return (
        c.employeeCode === activeUser.employeeCode ||
        c.comments.some((comm) => comm.senderCode === activeUser.employeeCode)
      );
    }
    return true;
  });

  // --------------------------------------------------------------------------
  // DPDP CONSENT TOGGLE
  // --------------------------------------------------------------------------
  const handleSaveConsent = (updated: Partial<EmployeeDPDPConsent>) => {
    const newConsent: EmployeeDPDPConsent = {
      ...dpdpConsent,
      ...updated,
      updatedAt: new Date().toISOString(),
    };
    setDpdpConsent(newConsent);
    saveEmployeeDPDPConsent(newConsent);
    setConsentSavedMsg(true);
    setTimeout(() => setConsentSavedMsg(false), 2500);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. PORTAL HUB HEADER */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-md text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              Company Hub Portal
            </span>
            <span className="text-xs text-slate-400">
              NexGen Technologies Internal Intranet
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center space-x-2">
            <span>Corporate Notices, Policies &amp; Daily Updates</span>
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Stay connected with real-time enterprise announcements, download governance policies, and celebrate colleague milestones in strict compliance with the DPDP Act.
          </p>
        </div>

        {/* Sub-Tabs Nav Pill */}
        <div className="flex flex-wrap items-center bg-slate-950/80 p-1 rounded-xl border border-slate-800 text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('feed')}
            className={`px-3.5 py-2 rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
              subTab === 'feed'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Daily Feed</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('notices')}
            className={`px-3.5 py-2 rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
              subTab === 'notices'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Notice Board</span>
            {notices.some((n) => n.priority === 'Urgent') && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSubTab('policies')}
            className={`px-3.5 py-2 rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
              subTab === 'policies'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Policy Library</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('privacy')}
            className={`px-3.5 py-2 rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
              subTab === 'privacy'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>DPDP Consent</span>
          </button>
        </div>
      </div>

      {/* ====================================================================
          TAB 1: DAILY UPDATES FEED & CELEBRATIONS
          ==================================================================== */}
      {subTab === 'feed' && (
        <div className="space-y-6">
          {/* Feed Filter & Sync Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-900/80 p-3.5 rounded-xl border border-slate-800 text-xs shadow-xs">
            <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 lg:pb-0">
              {[
                { id: 'ALL', label: `All Updates (${celebrations.filter((c) => c.isApprovedByHR).length})` },
                { id: 'BIRTHDAYS', label: '🎂 Birthdays Today' },
                { id: 'ANNIVERSARIES', label: '🏆 Work Anniversaries' },
                { id: 'NEW_JOINEES', label: '🌟 New Joinees' },
                { id: 'UPCOMING', label: '📅 Upcoming (7 Days)' },
                { id: 'MY_WISHES', label: '📬 My Received Wishes' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setCelebrationFilter(f.id as any)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap ${
                    celebrationFilter === f.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                type="button"
                onClick={handleManualSyncFeed}
                className="px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 font-bold transition cursor-pointer flex items-center space-x-1.5"
                title="Synchronize feed with Payroll Register and HR records"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sync with Payroll</span>
              </button>

              <div className="text-[11px] text-slate-400 hidden xl:flex items-center space-x-1.5 bg-slate-950/60 px-2.5 py-1 rounded-lg border border-slate-800">
                <Info className="w-3.5 h-3.5 text-indigo-400" />
                <span>DPDP 2023 Compliant • Birth year redacted</span>
              </div>
            </div>
          </div>

          {/* Sync feedback notification */}
          {syncFeedbackMsg && (
            <div className="bg-emerald-500/15 border border-emerald-500/30 rounded-xl p-3 text-xs text-emerald-300 flex items-center justify-between animate-fadeIn">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-medium">{syncFeedbackMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setSyncFeedbackMsg(null)}
                className="text-emerald-400 hover:text-emerald-200 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Celebration Cards Grid */}
          {filteredCelebrations.length === 0 ? (
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
              <Sparkles className="w-10 h-10 mx-auto text-slate-600 mb-2" />
              <h3 className="text-base font-bold text-slate-300">No Celebrations in this category</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                No active employee records matched this filter. You can try selecting "All Updates" or trigger "Sync with Payroll" to refresh against master data.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredCelebrations.map((card) => {
                const hasReactedHeart = card.reactions.some(
                  (r) => r.senderCode === activeUser.employeeCode && r.type === 'HEART'
                );
                const hasReactedCelebrate = card.reactions.some(
                  (r) => r.senderCode === activeUser.employeeCode && r.type === 'CELEBRATE'
                );
                const isCommentOpen = activeCommentCardId === card.id;

                // Quick occasion templates for inline drafting
                const quickTemplates =
                  card.type === 'BIRTHDAY'
                    ? [
                        '🎂 Happy Birthday! Wishing you a wonderful year ahead!',
                        '🎉 Have a fantastic day filled with happiness!',
                        '🌟 Best wishes on your special day!',
                      ]
                    : card.type === 'ANNIVERSARY'
                    ? [
                        `🏆 Congratulations on your ${card.milestoneYears || ''} year milestone!`,
                        '🎉 Happy Work Anniversary! Proud to work alongside you!',
                        '🌟 Cheering for many more successful years together!',
                      ]
                    : [
                        '🌟 Warm welcome to the NexGen team!',
                        '🚀 Super excited to collaborate with you!',
                        '🤝 Welcome aboard! Have a great journey ahead!',
                      ];

                return (
                  <div
                    key={card.id}
                    className="bg-slate-900/90 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-5 shadow-sm flex flex-col justify-between transition-all"
                  >
                    <div>
                      {/* Card Header & Badge */}
                      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border ${
                              card.type === 'BIRTHDAY'
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                                : card.type === 'ANNIVERSARY'
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                            }`}
                          >
                            {card.type === 'BIRTHDAY'
                              ? 'Birthday'
                              : card.type === 'ANNIVERSARY'
                              ? `${card.milestoneYears}y Milestone`
                              : 'New Colleague'}
                          </span>

                          <span className="text-xs text-slate-400 font-medium">
                            {card.dateStr}
                          </span>

                          {card.isUpcoming && (
                            <span className="px-2 py-0.2 rounded-full text-[9px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                              Upcoming ({card.daysUntil}d)
                            </span>
                          )}

                          {card.isWeekendShifted && (
                            <span className="text-[10px] text-slate-500 font-medium hidden sm:inline">
                              (Observed on Friday)
                            </span>
                          )}
                        </div>

                        {card.badgeLabel && (
                          <span className="text-[11px] font-bold text-amber-400 flex items-center space-x-1">
                            <Award className="w-3.5 h-3.5" />
                            <span>{card.badgeLabel}</span>
                          </span>
                        )}
                      </div>

                      {/* Main Employee Profile Row */}
                      <div className="flex items-start space-x-4 mt-4">
                        <div className="relative shrink-0">
                          <img
                            src={
                              card.employeeAvatar ||
                              `https://api.dicebear.com/7.x/avataaars/svg?seed=${card.employeeCode}`
                            }
                            alt={card.employeeName}
                            className="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-500/30 bg-slate-800 shadow-md"
                          />
                          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center text-xs">
                            {card.type === 'BIRTHDAY' ? '🎂' : card.type === 'ANNIVERSARY' ? '🏆' : '🌟'}
                          </div>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <h3 className="text-base font-bold text-white tracking-tight truncate">
                              {card.employeeName}
                            </h3>
                            <span className="text-[10px] font-mono text-slate-500">
                              {card.employeeCode}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 font-medium">
                            {card.designation}
                          </p>
                          <p className="text-xs text-indigo-400 mt-0.5">
                            {card.department} • {card.location}
                          </p>
                          <div className="mt-2 text-xs font-semibold text-amber-300">
                            {card.occasionTitle}
                          </div>
                        </div>
                      </div>

                      {/* Reactions & Interaction Counters */}
                      <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-1.5 text-slate-400">
                          <span className="flex -space-x-1 overflow-hidden">
                            <span className="w-5 h-5 rounded-full bg-rose-500/20 text-rose-300 flex items-center justify-center text-[10px] border border-rose-500/30">
                              ❤️
                            </span>
                            <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px] border border-amber-500/30">
                              🎉
                            </span>
                          </span>
                          <span className="text-[11px] font-bold text-slate-300">
                            {card.reactions.length}
                          </span>
                          <span className="text-[11px]">
                            • {card.comments.length} wishes
                            {card.comments.some((c) => c.isPrivate) && (
                              <span className="text-amber-400/90 ml-1">
                                ({card.comments.filter((c) => c.isPrivate).length} private)
                              </span>
                            )}
                          </span>
                        </div>

                        {/* Quick Action Buttons */}
                        <div className="flex items-center space-x-1.5">
                          {/* Celebrate Reaction Button */}
                          <button
                            type="button"
                            onClick={() => handleToggleReaction(card.id, 'CELEBRATE')}
                            className={`px-2 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1 border ${
                              hasReactedCelebrate
                                ? 'bg-amber-500/30 text-amber-300 border-amber-500/40'
                                : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 border-slate-700/80'
                            }`}
                            title="React with celebration"
                          >
                            <span>🎉</span>
                            <span className="text-[10px]">Celebrate</span>
                          </button>

                          {/* Heart Reaction Button */}
                          <button
                            type="button"
                            onClick={() => handleToggleReaction(card.id, 'HEART')}
                            className={`px-2 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1 border ${
                              hasReactedHeart
                                ? 'bg-rose-500/30 text-rose-300 border-rose-500/40'
                                : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 border-slate-700/80'
                            }`}
                            title="React with heart"
                          >
                            <span>❤️</span>
                          </button>

                          {/* 1-Click Wish Modal / Composer */}
                          <button
                            type="button"
                            onClick={() => {
                              setActiveCommentCardId(card.id);
                              setInlineCommentText('');
                            }}
                            className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition cursor-pointer flex items-center space-x-1 shadow-xs"
                            title="Send greeting with public or private options"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>{card.type === 'NEW_JOINEE' ? 'Welcome' : 'Wish'}</span>
                          </button>

                          {/* Share Graphic Card */}
                          <button
                            type="button"
                            onClick={() =>
                              setShareCardModalData({
                                card,
                                msg:
                                  card.type === 'BIRTHDAY'
                                    ? 'Happy Birthday! Wishing you joy and success!'
                                    : 'Warmest congratulations on your milestone!',
                              })
                            }
                            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700/80 transition cursor-pointer"
                            title="Generate and Share Graphic Card"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Comments & Wishes Thread */}
                      {card.comments.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-800/60 space-y-2">
                          {card.comments
                            .filter(
                              (c) =>
                                !c.isPrivate ||
                                c.senderCode === activeUser.employeeCode ||
                                card.employeeCode === activeUser.employeeCode
                            )
                            .map((comm) => {
                              const isSentByMe = comm.senderCode === activeUser.employeeCode;
                              const isRecipientMe = card.employeeCode === activeUser.employeeCode;

                              return (
                                <div
                                  key={comm.id}
                                  className={`rounded-xl p-2.5 border text-xs flex items-start space-x-2.5 transition ${
                                    comm.isPrivate
                                      ? 'bg-amber-950/20 border-amber-500/30'
                                      : 'bg-slate-950/60 border-slate-800/60'
                                  }`}
                                >
                                  <img
                                    src={
                                      comm.senderAvatar ||
                                      `https://api.dicebear.com/7.x/avataaars/svg?seed=${comm.senderCode}`
                                    }
                                    alt={comm.senderName}
                                    className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5 bg-slate-800"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center space-x-1.5 truncate">
                                        <span className="font-bold text-slate-200">
                                          {comm.senderName}
                                        </span>
                                        {comm.senderDepartment && (
                                          <span className="text-[10px] text-slate-500">
                                            ({comm.senderDepartment})
                                          </span>
                                        )}
                                      </div>
                                      <span className="text-[10px] text-slate-500 font-mono shrink-0">
                                        {new Date(comm.createdAt).toLocaleTimeString([], {
                                          hour: '2-digit',
                                          minute: '2-digit',
                                        })}
                                      </span>
                                    </div>

                                    <p className="text-slate-300 mt-1 leading-relaxed text-[11px] flex items-center space-x-1">
                                      <span>{comm.emoji}</span>
                                      <span>{comm.message}</span>
                                    </p>

                                    {comm.isPrivate && (
                                      <div className="mt-1.5 flex items-center space-x-1">
                                        {isRecipientMe ? (
                                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center space-x-1">
                                            <Lock className="w-2.5 h-2.5" />
                                            <span>Private Wish to You (Confidential)</span>
                                          </span>
                                        ) : isSentByMe ? (
                                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center space-x-1">
                                            <Lock className="w-2.5 h-2.5" />
                                            <span>Sent Privately by You (Hidden from public feed)</span>
                                          </span>
                                        ) : (
                                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-slate-800 text-slate-400">
                                            🔒 Private
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      )}

                      {/* Comprehensive Inline Wish Composer */}
                      <div className="mt-3 pt-2">
                        {isCommentOpen ? (
                          <div className="bg-slate-950/90 border border-indigo-500/30 rounded-xl p-3 space-y-2.5 animate-fadeIn">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-200 flex items-center space-x-1">
                                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                                <span>Send greeting to {card.employeeName}</span>
                              </span>

                              {/* Public vs Private Delivery Mode Toggle */}
                              <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[10px]">
                                <button
                                  type="button"
                                  onClick={() => setInlineIsPrivate(false)}
                                  className={`px-2.5 py-1 rounded-md font-bold transition cursor-pointer flex items-center space-x-1 ${
                                    !inlineIsPrivate
                                      ? 'bg-indigo-600 text-white shadow-xs'
                                      : 'text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  <Globe className="w-2.5 h-2.5" />
                                  <span>Public Wish</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setInlineIsPrivate(true)}
                                  className={`px-2.5 py-1 rounded-md font-bold transition cursor-pointer flex items-center space-x-1 ${
                                    inlineIsPrivate
                                      ? 'bg-amber-600 text-white shadow-xs'
                                      : 'text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  <Lock className="w-2.5 h-2.5" />
                                  <span>Private Wish</span>
                                </button>
                              </div>
                            </div>

                            {/* Privacy explanation label */}
                            <p className="text-[10px] text-slate-400">
                              {!inlineIsPrivate
                                ? '🌐 Public wish: Visible to everyone on this celebration card.'
                                : `🔒 Private wish: Confidential. Visible strictly to you and ${card.employeeName}.`}
                            </p>

                            {/* 1-Click Quick Template Chips */}
                            <div className="flex flex-wrap gap-1.5">
                              {quickTemplates.map((tmpl, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setInlineCommentText(tmpl)}
                                  className="text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white px-2 py-1 rounded-lg border border-slate-800 transition cursor-pointer text-left"
                                >
                                  {tmpl}
                                </button>
                              ))}
                            </div>

                            {/* Emoji Palette */}
                            <div className="flex items-center space-x-1 text-sm overflow-x-auto py-0.5">
                              {['🎉', '🎂', '🏆', '🌟', '💐', '❤️', '👏', '🚀'].map((em) => (
                                <button
                                  key={em}
                                  type="button"
                                  onClick={() => setInlineEmoji(em)}
                                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
                                    inlineEmoji === em
                                      ? 'bg-indigo-500/30 border border-indigo-400'
                                      : 'bg-slate-900 hover:bg-slate-800'
                                  }`}
                                >
                                  {em}
                                </button>
                              ))}
                            </div>

                            {/* Text Input & Submit */}
                            <div className="flex items-center space-x-2">
                              <input
                                type="text"
                                value={inlineCommentText}
                                onChange={(e) => setInlineCommentText(e.target.value)}
                                placeholder={`Write a personalized wish for ${card.employeeName}...`}
                                className="flex-1 bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-lg px-3 py-2 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handlePostInlineComment(card.id);
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => handlePostInlineComment(card.id)}
                                disabled={!inlineCommentText.trim()}
                                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1 shadow-xs ${
                                  !inlineCommentText.trim()
                                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                    : inlineIsPrivate
                                    ? 'bg-amber-600 hover:bg-amber-500 text-white'
                                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                                }`}
                              >
                                <span>{inlineIsPrivate ? 'Send Private' : 'Post Public'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveCommentCardId(null);
                                  setInlineCommentText('');
                                }}
                                className="px-2.5 py-2 text-slate-400 hover:text-slate-200 text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>

                            {/* Option to open full graphic card designer */}
                            <div className="pt-1 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setWishModalCard(card);
                                  setActiveCommentCardId(null);
                                }}
                                className="text-[11px] text-indigo-400 hover:text-indigo-300 font-medium underline cursor-pointer"
                              >
                                Open Full Graphic Wish Studio →
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveCommentCardId(card.id);
                                setInlineCommentText('');
                              }}
                              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center space-x-1 cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Post public or send private wish...</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setWishModalCard(card)}
                              className="text-[11px] text-slate-400 hover:text-slate-300 cursor-pointer"
                            >
                              Open Wish Studio
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          TAB 2: NOTICE BOARD
          ==================================================================== */}
      {subTab === 'notices' && (
        <div className="space-y-6">
          {/* Search, Filter & Toggle Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
            <div className="flex flex-1 items-center space-x-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={noticeSearch}
                  onChange={(e) => setNoticeSearch(e.target.value)}
                  placeholder="Search notices by keyword, title or compliance topic..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Category Filter dropdown */}
              <select
                value={noticeCategory}
                onChange={(e) => setNoticeCategory(e.target.value)}
                className="bg-slate-950 border border-slate-700 text-xs text-slate-300 rounded-lg px-3 py-2 focus:ring-1 focus:ring-indigo-500"
              >
                <option value="ALL">All Categories</option>
                <option value="Urgent">Urgent</option>
                <option value="Payroll">Payroll</option>
                <option value="Compliance">Compliance</option>
                <option value="Holiday">Holiday</option>
                <option value="Event">Event</option>
                <option value="General">General</option>
              </select>
            </div>

            {/* Active vs Archived Toggle */}
            <div className="flex items-center space-x-2 text-xs">
              <button
                type="button"
                onClick={() => setShowArchivedNotices(false)}
                className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                  !showArchivedNotices
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                Active Notices ({notices.filter((n) => !n.expiryDate || n.expiryDate >= '2026-09-21').length})
              </button>
              <button
                type="button"
                onClick={() => setShowArchivedNotices(true)}
                className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                  showArchivedNotices
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                Archived ({notices.filter((n) => n.expiryDate && n.expiryDate < '2026-09-21').length})
              </button>
            </div>
          </div>

          {/* Notices List */}
          {filteredNotices.length === 0 ? (
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
              <Bell className="w-10 h-10 mx-auto text-slate-600 mb-2" />
              <h3 className="text-base font-bold text-slate-300">No notices found</h3>
              <p className="text-xs text-slate-500 mt-1">
                Try adjusting your search filters or check back later for enterprise updates.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredNotices.map((notice) => {
                const isRead = notice.readReceipts.some(
                  (r) => r.employeeCode === activeUser.employeeCode
                );

                return (
                  <div
                    key={notice.id}
                    onClick={() => handleOpenNotice(notice)}
                    className={`p-5 rounded-2xl border transition cursor-pointer ${
                      notice.priority === 'Urgent'
                        ? 'bg-gradient-to-r from-amber-950/30 via-slate-900 to-slate-900 border-amber-500/40 hover:border-amber-500/70'
                        : notice.isPinned
                        ? 'bg-slate-900/90 border-indigo-500/40 hover:border-indigo-500/70'
                        : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          {notice.isPinned && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center space-x-1">
                              <Pin className="w-3 h-3" />
                              <span>Pinned</span>
                            </span>
                          )}

                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border ${
                              notice.priority === 'Urgent'
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            {notice.category}
                          </span>

                          <span className="text-[11px] text-slate-400 font-mono">
                            Published: {notice.publishDate}
                          </span>

                          {notice.expiryDate && (
                            <span className="text-[11px] text-slate-400 font-mono">
                              • Expires: {notice.expiryDate}
                            </span>
                          )}

                          {isRead ? (
                            <span className="text-[10px] text-emerald-400 font-semibold flex items-center space-x-1 ml-auto">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Read</span>
                            </span>
                          ) : (
                            <span className="text-[10px] text-indigo-400 font-semibold flex items-center space-x-1 ml-auto">
                              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
                              <span>Unread</span>
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-bold text-white tracking-tight">
                          {notice.title}
                        </h3>

                        <p className="text-xs text-slate-300 mt-2 leading-relaxed line-clamp-2">
                          {notice.body}
                        </p>

                        {/* Attachments & Author tag */}
                        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span>
                            By <strong className="text-slate-200">{notice.authorName}</strong> (
                            {notice.authorRole})
                          </span>

                          {notice.attachments.length > 0 && (
                            <span className="flex items-center space-x-1 text-indigo-400 font-medium">
                              <Download className="w-3.5 h-3.5" />
                              <span>{notice.attachments.length} attachment(s)</span>
                            </span>
                          )}

                          <span className="text-slate-500 font-mono text-[11px]">
                            {notice.targetAudience === 'ALL'
                              ? 'Target: All Personnel'
                              : `Target: ${notice.targetValues.join(', ')}`}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0 flex sm:flex-col items-center justify-between sm:justify-start">
                        <button
                          type="button"
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center space-x-1"
                        >
                          <span>View Notice</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          TAB 3: POLICY LIBRARY
          ==================================================================== */}
      {subTab === 'policies' && (
        <div className="space-y-6">
          {/* Policy Search & Category Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
            <div className="flex flex-1 items-center space-x-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={policySearch}
                  onChange={(e) => setPolicySearch(e.target.value)}
                  placeholder="Search policies by name, code, or keyword..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <select
                value={policyCategory}
                onChange={(e) => setPolicyCategory(e.target.value)}
                className="bg-slate-950 border border-slate-700 text-xs text-slate-300 rounded-lg px-3 py-2 focus:ring-1 focus:ring-indigo-500"
              >
                <option value="ALL">All Categories</option>
                <option value="HR & Conduct">HR &amp; Conduct</option>
                <option value="Leave & Attendance">Leave &amp; Attendance</option>
                <option value="Payroll & Compensation">Payroll &amp; Compensation</option>
                <option value="IT & Data Security">IT &amp; Data Security</option>
                <option value="Statutory & Compliance">Statutory &amp; Compliance</option>
              </select>
            </div>

            <div className="text-xs text-slate-400 flex items-center space-x-2">
              <BookOpen className="w-4 h-4 text-indigo-400" />
              <span>{policies.length} Registered Enterprise Policies</span>
            </div>
          </div>

          {/* Policies Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredPolicies.map((policy) => {
              const userAck = policy.acknowledgements.find(
                (a) => a.employeeCode === activeUser.employeeCode
              );
              const isAcknowledged = Boolean(userAck);

              return (
                <div
                  key={policy.id}
                  className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    {/* Category & Version */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {policy.category}
                      </span>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-mono font-bold text-amber-400">
                          {policy.currentVersion}
                        </span>
                        <span className="text-xs text-slate-500">
                          • Effective {policy.effectiveDate}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-base font-bold text-white tracking-tight mt-3">
                      {policy.name}
                    </h3>

                    <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                      {policy.summaryOfChanges}
                    </p>

                    {/* File Attachment & Version Link */}
                    <div className="mt-4 p-3 bg-slate-950/70 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2 truncate">
                        <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                        <span className="text-slate-300 font-medium truncate">
                          {policy.fileName}
                        </span>
                        <span className="text-slate-500 font-mono text-[11px]">
                          ({policy.fileSize})
                        </span>
                      </div>

                      <div className="flex items-center space-x-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedPolicyForPreview(policy)}
                          className="text-xs text-indigo-400 hover:text-indigo-300 font-bold flex items-center space-x-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedPolicyHistory(policy)}
                          className="text-xs text-slate-400 hover:text-slate-200 font-medium cursor-pointer"
                          title="View prior versions changelog"
                        >
                          History ({policy.versions.length})
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Acknowledgement Status & Action */}
                  <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                    {policy.isAcknowledgementRequired ? (
                      isAcknowledged ? (
                        <div className="flex items-center space-x-1.5 text-xs text-emerald-400 font-bold">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            Acknowledged {policy.currentVersion} on{' '}
                            {new Date(userAck!.acknowledgedAt).toLocaleDateString()}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-1.5 text-xs text-amber-400 font-bold">
                          <AlertTriangle className="w-4 h-4" />
                          <span>Acknowledgement Pending</span>
                        </div>
                      )
                    ) : (
                      <span className="text-xs text-slate-500">
                        Informational Policy (No signature required)
                      </span>
                    )}

                    {policy.isAcknowledgementRequired && !isAcknowledged && (
                      <button
                        type="button"
                        onClick={() => handleAcknowledgePolicy(policy.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition cursor-pointer flex items-center space-x-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>I have read and agree</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 4: DPDP PRIVACY & CONSENT MANAGEMENT
          ==================================================================== */}
      {subTab === 'privacy' && (
        <div className="max-w-3xl mx-auto bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex items-start space-x-3 pb-4 border-b border-slate-800">
            <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Digital Personal Data Protection (DPDP) Privacy &amp; Feed Consent
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Under the India Digital Personal Data Protection Act, 2023, you maintain complete self-service authority over whether personal milestones are broadcasted across company celebration feeds.
              </p>
            </div>
          </div>

          {consentSavedMsg && (
            <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-xs font-bold text-emerald-300 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Your privacy preferences have been updated immediately!</span>
            </div>
          )}

          <div className="space-y-4">
            {/* Toggle 1: Birthday */}
            <div className="flex items-center justify-between p-4 bg-slate-950 rounded-xl border border-slate-800">
              <div>
                <h4 className="text-sm font-bold text-white">
                  Show Birthday in Company Daily Updates Feed
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  When enabled, colleagues see a celebration card on your birthday (day and month only). Your year of birth and age are strictly protected and never shown.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
                <input
                  type="checkbox"
                  checked={dpdpConsent.showBirthdayInFeed}
                  onChange={(e) => handleSaveConsent({ showBirthdayInFeed: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>

            {/* Toggle 2: Work Anniversary */}
            <div className="flex items-center justify-between p-4 bg-slate-950 rounded-xl border border-slate-800">
              <div>
                <h4 className="text-sm font-bold text-white">
                  Show Work Anniversary in Daily Updates Feed
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Recognizes your service milestones (1, 3, 5, 10+ years) and allows colleagues to cheer your tenure.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
                <input
                  type="checkbox"
                  checked={dpdpConsent.showAnniversaryInFeed}
                  onChange={(e) => handleSaveConsent({ showAnniversaryInFeed: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>

            {/* Toggle 3: Photo / Avatar */}
            <div className="flex items-center justify-between p-4 bg-slate-950 rounded-xl border border-slate-800">
              <div>
                <h4 className="text-sm font-bold text-white">
                  Display Profile Photo / Avatar on Celebration Cards
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  If disabled, celebration cards will display a generic silhouette avatar instead of your corporate profile picture.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
                <input
                  type="checkbox"
                  checked={dpdpConsent.showPhotoInFeed}
                  onChange={(e) => handleSaveConsent({ showPhotoInFeed: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
          </div>

          {/* Statutory DPDP Privacy Guarantee Box */}
          <div className="p-4 bg-indigo-950/30 border border-indigo-500/30 rounded-xl text-xs text-slate-300 space-y-2">
            <h5 className="font-bold text-indigo-300 flex items-center space-x-1.5">
              <Lock className="w-4 h-4" />
              <span>Data Minimization Guarantee</span>
            </h5>
            <p className="text-[11px] leading-relaxed text-slate-400">
              The Company Hub strictly implements data minimization: salary amounts, Aadhaar/PAN numbers, bank accounts, performance ratings, and date of birth years are hardcoded out of public feed models. External social network sharing is disabled by default.
            </p>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: NOTICE DETAIL & READ RECEIPT VIEWER
          ==================================================================== */}
      {selectedNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col text-slate-200 shadow-2xl">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                    selectedNotice.priority === 'Urgent'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  {selectedNotice.category} Notice
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  Published: {selectedNotice.publishDate}
                </span>
              </div>
              <button
                onClick={() => setSelectedNotice(null)}
                className="text-slate-400 hover:text-white transition cursor-pointer text-xs font-bold"
              >
                ✕ Close
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <h2 className="text-lg font-bold text-white tracking-tight">
                {selectedNotice.title}
              </h2>

              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 leading-relaxed text-slate-300 whitespace-pre-line text-xs">
                {selectedNotice.body}
              </div>

              {/* Attachments */}
              {selectedNotice.attachments.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-300 mb-2">
                    Official Documents &amp; Attachments:
                  </h4>
                  <div className="space-y-2">
                    {selectedNotice.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between p-3 bg-slate-950 rounded-xl border border-slate-800"
                      >
                        <div className="flex items-center space-x-2">
                          <FileText className="w-4 h-4 text-indigo-400" />
                          <span className="font-semibold text-white">{att.name}</span>
                          <span className="text-slate-500 text-[11px]">({att.size})</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            alert(`Simulating secure download for document: ${att.name}`)
                          }
                          className="px-3 py-1 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 rounded-lg font-bold text-xs transition cursor-pointer flex items-center space-x-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Notice Metadata */}
              <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
                <span>
                  Issued by <strong className="text-slate-300">{selectedNotice.authorName}</strong> (
                  {selectedNotice.authorRole})
                </span>
                <span className="text-emerald-400 font-bold">
                  ✓ Read receipt logged for {activeUser.name}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: POLICY DOCUMENT PREVIEW
          ==================================================================== */}
      {selectedPolicyForPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col text-slate-200 shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4 text-indigo-400" />
                <span className="font-bold text-sm text-white">
                  Document Preview: {selectedPolicyForPreview.fileName}
                </span>
              </div>
              <button
                onClick={() => setSelectedPolicyForPreview(null)}
                className="text-slate-400 hover:text-white transition cursor-pointer text-xs font-bold"
              >
                ✕ Close
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <div>
                  <span className="text-[10px] uppercase font-bold text-indigo-400">
                    {selectedPolicyForPreview.category}
                  </span>
                  <h3 className="text-sm font-bold text-white">
                    {selectedPolicyForPreview.name}
                  </h3>
                </div>
                <span className="text-xs font-mono font-bold text-amber-400 px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/30">
                  {selectedPolicyForPreview.currentVersion}
                </span>
              </div>

              <div className="p-5 bg-slate-950 rounded-xl border border-slate-800 leading-relaxed text-slate-300 font-mono text-[11px] whitespace-pre-line max-h-80 overflow-y-auto">
                {selectedPolicyForPreview.documentText}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() =>
                    alert(`Downloading ${selectedPolicyForPreview.fileName} (${selectedPolicyForPreview.fileSize})`)
                  }
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Document ({selectedPolicyForPreview.fileType})</span>
                </button>

                {selectedPolicyForPreview.isAcknowledgementRequired && (
                  <button
                    type="button"
                    onClick={() => {
                      handleAcknowledgePolicy(selectedPolicyForPreview.id);
                      setSelectedPolicyForPreview(null);
                    }}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition cursor-pointer flex items-center space-x-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>I Have Read &amp; Agree</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: POLICY VERSION HISTORY
          ==================================================================== */}
      {selectedPolicyHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full max-h-[85vh] overflow-hidden flex flex-col text-slate-200 shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-sm text-white">
                Version History: {selectedPolicyHistory.name}
              </h3>
              <button
                onClick={() => setSelectedPolicyHistory(null)}
                className="text-slate-400 hover:text-white cursor-pointer text-xs"
              >
                ✕ Close
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3 text-xs">
              {selectedPolicyHistory.versions.map((ver, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs"
                >
                  <div className="flex items-center justify-between font-bold text-white">
                    <span className="font-mono text-indigo-400">{ver.version}</span>
                    <span className="text-[11px] text-slate-400 font-normal">
                      Effective {ver.effectiveDate}
                    </span>
                  </div>
                  <p className="text-slate-300 mt-1 text-[11px]">{ver.summaryOfChanges}</p>
                  <div className="mt-2 text-[10px] text-slate-500">
                    Uploaded by {ver.uploadedBy} on {new Date(ver.uploadedAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* WISH CELEBRATION MODAL */}
      {wishModalCard && (
        <WishCelebrationModal
          card={wishModalCard}
          currentUser={activeUser}
          isOpen={true}
          onClose={() => setWishModalCard(null)}
          onCommentPosted={() => setCelebrations(getCelebrationCards())}
          onOpenShareCard={(card, msg) => {
            setWishModalCard(null);
            setShareCardModalData({ card, msg });
          }}
        />
      )}

      {/* SHAREABLE GRAPHIC CARD MODAL */}
      {shareCardModalData && (
        <ShareableGreetingCardModal
          card={shareCardModalData.card}
          senderName={activeUser.name}
          senderDepartment={activeUser.department}
          initialMessage={shareCardModalData.msg}
          isOpen={true}
          onClose={() => setShareCardModalData(null)}
          onPostToFeed={(msg) => {
            postCardComment(shareCardModalData.card.id, {
              cardId: shareCardModalData.card.id,
              senderCode: activeUser.employeeCode,
              senderName: activeUser.name,
              senderAvatar: activeUser.avatar,
              senderDepartment: activeUser.department,
              message: msg,
              emoji: '🌟',
              isPrivate: false,
            });
            setCelebrations(getCelebrationCards());
          }}
        />
      )}
    </div>
  );
};
