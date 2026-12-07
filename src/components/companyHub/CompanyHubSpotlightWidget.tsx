import React, { useState } from 'react';
import {
  Bell,
  Sparkles,
  Calendar,
  AlertTriangle,
  FileCheck,
  ChevronRight,
  Heart,
  MessageCircle,
  Share2,
  Users,
  Award,
  ArrowRight,
} from 'lucide-react';
import {
  CelebrationCard,
  CompanyNotice,
  CompanyPolicy,
} from '../../types/companyHub';
import {
  getCompanyNotices,
  getCompanyPolicies,
  getCelebrationCards,
  filterNoticesForEmployee,
  acknowledgePolicy,
} from '../../utils/companyHubStorage';
import { WishCelebrationModal } from './WishCelebrationModal';
import { ShareableGreetingCardModal } from './ShareableGreetingCardModal';

interface CompanyHubSpotlightWidgetProps {
  currentUser?: {
    employeeCode: string;
    name: string;
    department: string;
    designation: string;
    avatar: string;
    location: string;
  };
  onNavigateToHub: (subTab?: 'feed' | 'notices' | 'policies' | 'privacy') => void;
}

export const CompanyHubSpotlightWidget: React.FC<CompanyHubSpotlightWidgetProps> = ({
  currentUser: userProp,
  onNavigateToHub,
}) => {
  const currentUser = userProp || {
    employeeCode: 'EMP1001',
    name: 'Aarav Sharma',
    department: 'Engineering',
    designation: 'Lead Software Engineer',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=EMP1001',
    location: 'Bengaluru',
  };

  const notices = getCompanyNotices();
  const policies = getCompanyPolicies();
  const celebrations = getCelebrationCards();

  // Filter urgent & pinned notices
  const filteredNotices = filterNoticesForEmployee(
    notices,
    currentUser.department,
    currentUser.location
  );
  const urgentNotice = filteredNotices.find((n) => n.priority === 'Urgent' || n.isPinned);

  // Filter pending policies requiring acknowledgement
  const pendingPolicies = policies.filter((p) => {
    if (!p.isAcknowledgementRequired) return false;
    // Check department filter
    if (p.targetDepartments.length > 0 && !p.targetDepartments.includes(currentUser.department)) {
      return false;
    }
    // Check if user already acknowledged
    return !p.acknowledgements.some((a) => a.employeeCode === currentUser.employeeCode);
  });

  // Today's celebrations
  const activeCelebrations = celebrations.filter((c) => c.isApprovedByHR);

  // Modal states for wishing & sharing
  const [selectedCardForWish, setSelectedCardForWish] = useState<CelebrationCard | null>(null);
  const [selectedCardForShare, setSelectedCardForShare] = useState<{
    card: CelebrationCard;
    msg: string;
  } | null>(null);

  // Quick 1-click policy acknowledgement state
  const [acknowledgingId, setAcknowledgingId] = useState<string | null>(null);
  const [acknowledgedSuccessId, setAcknowledgedSuccessId] = useState<string | null>(null);

  const handleQuickAcknowledge = (policyId: string) => {
    setAcknowledgingId(policyId);
    setTimeout(() => {
      acknowledgePolicy(policyId, currentUser.employeeCode, currentUser.name, currentUser.department);
      setAcknowledgingId(null);
      setAcknowledgedSuccessId(policyId);
      setTimeout(() => setAcknowledgedSuccessId(null), 3000);
    }, 400);
  };

  return (
    <div className="space-y-4 mb-6">
      {/* 1. URGENT / PINNED NOTICE BANNER */}
      {urgentNotice && (
        <div className="bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-transparent border-l-4 border-amber-500 rounded-r-xl p-3.5 sm:p-4 text-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-start space-x-3">
            <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {urgentNotice.category} Notice
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  Expires {urgentNotice.expiryDate}
                </span>
              </div>
              <h4 className="text-sm font-bold text-white mt-1">
                {urgentNotice.title}
              </h4>
              <p className="text-xs text-slate-300 mt-1 line-clamp-1">
                {urgentNotice.body}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToHub('notices')}
            className="self-end sm:self-center shrink-0 px-3.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5"
          >
            <span>Read Notice Details</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. MAIN SPOTLIGHT ROW: Celebrations & Policy Callouts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left 2 Cols: Today's Celebrations & Greetings Carousel */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Today&apos;s Celebrations &amp; Work Updates
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Connect, congratulate colleagues, and build team camaraderie
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateToHub('feed')}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center space-x-1 cursor-pointer"
              >
                <span>Full Feed</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {/* Celebrations horizontal list */}
            {activeCelebrations.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-500">
                No celebrations scheduled for today. Check back tomorrow!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeCelebrations.slice(0, 2).map((item) => (
                  <div
                    key={item.id}
                    className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-3.5 flex flex-col justify-between hover:border-slate-700 transition"
                  >
                    <div className="flex items-start space-x-3">
                      <div className="relative shrink-0">
                        <img
                          src={
                            item.employeeAvatar ||
                            `https://api.dicebear.com/7.x/avataaars/svg?seed=${item.employeeCode}`
                          }
                          alt={item.employeeName}
                          className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500/30 bg-slate-800"
                        />
                        <span className="absolute -bottom-1 -right-1 text-xs">
                          {item.type === 'BIRTHDAY' ? '🎂' : item.type === 'ANNIVERSARY' ? '🏆' : '🌟'}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                            {item.badgeLabel || item.occasionTitle}
                          </span>
                          <span className="text-[10px] text-slate-400">{item.dateStr}</span>
                        </div>
                        <h4 className="text-xs font-bold text-white truncate mt-0.5">
                          {item.employeeName}
                        </h4>
                        <p className="text-[11px] text-slate-400 truncate">
                          {item.designation} • {item.department}
                        </p>
                      </div>
                    </div>

                    {/* Quick Action Buttons */}
                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs">
                      <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                        <Heart className="w-3 h-3 text-rose-400 inline" />
                        <span>{item.reactions.length} reactions</span>
                      </span>

                      <div className="flex items-center space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedCardForWish(item)}
                          className="px-2.5 py-1 rounded-md bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 text-[11px] font-semibold transition cursor-pointer flex items-center space-x-1"
                          title="Wish colleague in under 3 clicks"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>Wish</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCardForShare({
                              card: item,
                              msg:
                                item.type === 'BIRTHDAY'
                                  ? 'Happy Birthday! Wishing you joy and success!'
                                  : 'Warmest congratulations on your milestone!',
                            })
                          }
                          className="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition cursor-pointer"
                          title="Share graphic celebration card"
                        >
                          <Share2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              DPDP Privacy: Date of birth years are strictly redacted across company feeds.
            </span>
            <button
              onClick={() => onNavigateToHub('privacy')}
              className="text-indigo-400 hover:underline cursor-pointer"
            >
              Consent Settings
            </button>
          </div>
        </div>

        {/* Right Col: Pending Policy Acknowledgements & Hub Quick Access */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-800/80 mb-3">
              <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                <FileCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Statutory Policy Compliance
                </h3>
                <p className="text-[11px] text-slate-400">
                  Read &amp; Acknowledge company guidelines
                </p>
              </div>
            </div>

            {pendingPolicies.length === 0 ? (
              <div className="bg-emerald-950/30 border border-emerald-800/40 rounded-xl p-3.5 text-center my-2">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-1.5">
                  ✓
                </div>
                <p className="text-xs font-bold text-emerald-300">
                  All Policies Acknowledged
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  You are 100% compliant with all current corporate governance standards.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-amber-400 font-bold flex items-center space-x-1">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                    <span>Action Required ({pendingPolicies.length} Pending)</span>
                  </span>
                  <button
                    onClick={() => onNavigateToHub('policies')}
                    className="text-[11px] text-slate-400 hover:text-white"
                  >
                    View All
                  </button>
                </div>

                {pendingPolicies.slice(0, 1).map((pol) => (
                  <div
                    key={pol.id}
                    className="bg-slate-950/80 border border-amber-500/40 rounded-xl p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
                        {pol.currentVersion}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Effective {pol.effectiveDate}
                      </span>
                    </div>
                    <h5 className="font-bold text-white mt-1.5 line-clamp-2">
                      {pol.name}
                    </h5>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                      {pol.summaryOfChanges}
                    </p>

                    <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => onNavigateToHub('policies')}
                        className="text-[11px] text-indigo-400 hover:underline cursor-pointer"
                      >
                        Read Document
                      </button>

                      <button
                        type="button"
                        disabled={acknowledgingId === pol.id || acknowledgedSuccessId === pol.id}
                        onClick={() => handleQuickAcknowledge(pol.id)}
                        className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-[11px] transition cursor-pointer"
                      >
                        {acknowledgedSuccessId === pol.id
                          ? 'Acknowledged ✓'
                          : acknowledgingId === pol.id
                          ? 'Saving...'
                          : 'I Read & Agree'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3 pt-3 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => onNavigateToHub()}
              className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 font-bold text-xs flex items-center justify-center space-x-2 transition cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-indigo-400" />
              <span>Explore Company Hub (Notices, Library &amp; Feed)</span>
              <ChevronRight className="w-3.5 h-3.5 ml-auto" />
            </button>
          </div>
        </div>
      </div>

      {/* Modals for Wishing and Sharing */}
      {selectedCardForWish && (
        <WishCelebrationModal
          card={selectedCardForWish}
          currentUser={currentUser}
          isOpen={true}
          onClose={() => setSelectedCardForWish(null)}
          onOpenShareCard={(card, msg) => {
            setSelectedCardForWish(null);
            setSelectedCardForShare({ card, msg });
          }}
        />
      )}

      {selectedCardForShare && (
        <ShareableGreetingCardModal
          card={selectedCardForShare.card}
          senderName={currentUser.name}
          senderDepartment={currentUser.department}
          initialMessage={selectedCardForShare.msg}
          isOpen={true}
          onClose={() => setSelectedCardForShare(null)}
        />
      )}
    </div>
  );
};
