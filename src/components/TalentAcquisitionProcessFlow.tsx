import React, { useState } from 'react';
import {
  Briefcase,
  Users,
  UserCheck,
  UserPlus,
  ShieldCheck,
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
  FileText,
  Calendar,
  Sparkles,
  ExternalLink,
  Edit3,
  Eye,
  Mail,
  MessageSquare,
  Send,
  RotateCcw,
  Check,
  X,
  Layers,
  Award,
  ArrowRight,
} from 'lucide-react';

export interface TalentAcquisitionProcessFlowProps {
  currentMonth: string;
  onOpenNewRequisition?: () => void;
  onOpenNewCandidate?: () => void;
  onNavigateSubTab?: (tab: string) => void;
}

export const TalentAcquisitionProcessFlow: React.FC<TalentAcquisitionProcessFlowProps> = ({
  currentMonth,
  onOpenNewRequisition,
  onOpenNewCandidate,
  onNavigateSubTab,
}) => {
  // Interactive Modal States for Editing / Configuring each Workflow Block
  const [activeModalBlock, setActiveModalBlock] = useState<string | null>(null);
  const [modalItemName, setModalItemName] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Reminder Broadcast State
  const [reminderTarget, setReminderTarget] = useState<string>('CANDIDATE');
  const [reminderChannel, setReminderChannel] = useState<'MAIL' | 'SMS' | 'BOTH'>('BOTH');
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleOpenBlockEditor = (blockTitle: string, itemName: string) => {
    setActiveModalBlock(blockTitle);
    setModalItemName(itemName);
  };

  const handleSendReminderBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    setIsReminderModalOpen(false);
    showToast(`Automated ${reminderChannel} reminder successfully broadcasted to ${reminderTarget}s across active recruitment loops.`);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-200" />
            <span>{toastMsg}</span>
          </div>
          <button onClick={() => setToastMsg(null)} className="text-white hover:text-emerald-100 font-bold">×</button>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Talent Acquisition Process Flow &amp; Lifecycle Management
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Interactive workflow mapping matching enterprise recruitment stages. Click any action item to edit parameters, configure dropdowns, or trigger automated mail/SMS reminders.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsReminderModalOpen(true)}
            className="flex items-center bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer shadow-xs"
          >
            <Mail className="w-3.5 h-3.5 mr-1.5 text-indigo-400" />
            TA Reminders (Mail / SMS)
          </button>
          <button
            type="button"
            onClick={onOpenNewRequisition}
            className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            New Requisition
          </button>
        </div>
      </div>

      {/* 4 STAGE WORKFLOW CARDS GRID (Matching user reference image) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* BLOCK 1: VACANCY MANAGEMENT */}
        <div className="bg-gradient-to-br from-cyan-500/10 via-sky-500/5 to-white rounded-2xl border border-cyan-200 p-4 space-y-3.5 shadow-2xs hover:shadow-md transition">
          <div className="flex items-center justify-between pb-2.5 border-b border-cyan-200/60">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-cyan-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
                01
              </div>
              <h3 className="text-sm font-bold text-slate-900">Vacancy Management</h3>
            </div>
            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 border border-cyan-200">
              Planning
            </span>
          </div>

          <p className="text-[11px] text-slate-600">
            Define role profiles, gain line manager approvals, and publish job requisitions across portals.
          </p>

          <div className="space-y-1.5 bg-white/80 p-2.5 rounded-xl border border-cyan-100 text-xs">
            {[
              'Function Profile',
              'Manage Positions',
              'MPR - Line Manager',
              'MPR - Role Player',
              'Re-post & Re-publish Vacancy',
            ].map((item) => (
              <div
                key={item}
                onClick={() => handleOpenBlockEditor('Vacancy Management', item)}
                className="group flex items-center justify-between p-2 rounded-lg hover:bg-cyan-50 transition cursor-pointer border border-transparent hover:border-cyan-200"
              >
                <div className="flex items-center space-x-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-500"></span>
                  <span className="font-semibold text-slate-800 text-xs group-hover:text-cyan-900">{item}</span>
                </div>
                <div className="flex items-center space-x-1 opacity-60 group-hover:opacity-100 transition">
                  <Edit3 className="w-3 h-3 text-cyan-700" />
                  <ChevronRight className="w-3 h-3 text-cyan-700" />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenNewRequisition}
              className="w-full py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1 cursor-pointer shadow-2xs"
            >
              <span>Manage Requisitions</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>
        </div>

        {/* BLOCK 2: INTERVIEW MANAGEMENT */}
        <div className="bg-gradient-to-br from-rose-500/10 via-pink-500/5 to-white rounded-2xl border border-rose-200 p-4 space-y-3.5 shadow-2xs hover:shadow-md transition">
          <div className="flex items-center justify-between pb-2.5 border-b border-rose-200/60">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
                02
              </div>
              <h3 className="text-sm font-bold text-slate-900">Interview Management</h3>
            </div>
            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
              Evaluation
            </span>
          </div>

          <p className="text-[11px] text-slate-600">
            Shortlist resumes, run advance candidate searches, schedule interview panels, and record scorecards.
          </p>

          <div className="space-y-1.5 bg-white/80 p-2.5 rounded-xl border border-rose-100 text-xs">
            {[
              'Add / Edit Profile',
              'Resume Advance Search',
              'Resume Shortlist',
              'Pre-screening by Manager',
              'Schedule Interview',
              'Interview Feedback',
            ].map((item) => (
              <div
                key={item}
                onClick={() => handleOpenBlockEditor('Interview Management', item)}
                className="group flex items-center justify-between p-2 rounded-lg hover:bg-rose-50 transition cursor-pointer border border-transparent hover:border-rose-200"
              >
                <div className="flex items-center space-x-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                  <span className="font-semibold text-slate-800 text-xs group-hover:text-rose-900">{item}</span>
                </div>
                <div className="flex items-center space-x-1 opacity-60 group-hover:opacity-100 transition">
                  <Edit3 className="w-3 h-3 text-rose-700" />
                  <ChevronRight className="w-3 h-3 text-rose-700" />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigateSubTab?.('INTERVIEW_PIPELINE')}
              className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1 cursor-pointer shadow-2xs"
            >
              <span>View Interview Pipeline</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>
        </div>

        {/* BLOCK 3: CANDIDATE MANAGEMENT */}
        <div className="bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-white rounded-2xl border border-emerald-200 p-4 space-y-3.5 shadow-2xs hover:shadow-md transition">
          <div className="flex items-center justify-between pb-2.5 border-b border-emerald-200/60">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
                03
              </div>
              <h3 className="text-sm font-bold text-slate-900">Candidate Management</h3>
            </div>
            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
              Engagement
            </span>
          </div>

          <p className="text-[11px] text-slate-600">
            Candidate registration, document uploads, job application tracking, and pre-joining onboarding activities.
          </p>

          <div className="space-y-1.5 bg-white/80 p-2.5 rounded-xl border border-emerald-100 text-xs">
            {[
              'Candidate Registration',
              'Edit Profile',
              'View & Apply for jobs',
              'Upload Documents',
              'Acceptance Offer',
              'Pre-Joining Activities',
            ].map((item) => (
              <div
                key={item}
                onClick={() => handleOpenBlockEditor('Candidate Management', item)}
                className="group flex items-center justify-between p-2 rounded-lg hover:bg-emerald-50 transition cursor-pointer border border-transparent hover:border-emerald-200"
              >
                <div className="flex items-center space-x-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  <span className="font-semibold text-slate-800 text-xs group-hover:text-emerald-900">{item}</span>
                </div>
                <div className="flex items-center space-x-1 opacity-60 group-hover:opacity-100 transition">
                  <Edit3 className="w-3 h-3 text-emerald-700" />
                  <ChevronRight className="w-3 h-3 text-emerald-700" />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenNewCandidate}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1 cursor-pointer shadow-2xs"
            >
              <span>Register Candidate</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>
        </div>

        {/* BLOCK 4: OFFER MANAGEMENT */}
        <div className="bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-white rounded-2xl border border-amber-200 p-4 space-y-3.5 shadow-2xs hover:shadow-md transition">
          <div className="flex items-center justify-between pb-2.5 border-b border-amber-200/60">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
                04
              </div>
              <h3 className="text-sm font-bold text-slate-900">Offer Management</h3>
            </div>
            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
              Disbursal &amp; Join
            </span>
          </div>

          <p className="text-[11px] text-slate-600">
            Model 50% Basic CTC, verify offer document checklists, generate appointment letters, and 1-click payroll creation.
          </p>

          <div className="space-y-1.5 bg-white/80 p-2.5 rounded-xl border border-amber-100 text-xs">
            {[
              'Make Offer',
              'Offer Acceptance',
              'Offer Document Checklist',
              'Employee Creation',
              'Generate Appointment Letter',
            ].map((item) => (
              <div
                key={item}
                onClick={() => handleOpenBlockEditor('Offer Management', item)}
                className="group flex items-center justify-between p-2 rounded-lg hover:bg-amber-50 transition cursor-pointer border border-transparent hover:border-amber-200"
              >
                <div className="flex items-center space-x-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                  <span className="font-semibold text-slate-800 text-xs group-hover:text-amber-900">{item}</span>
                </div>
                <div className="flex items-center space-x-1 opacity-60 group-hover:opacity-100 transition">
                  <Edit3 className="w-3 h-3 text-amber-700" />
                  <ChevronRight className="w-3 h-3 text-amber-700" />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigateSubTab?.('OFFERS_CTC')}
              className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1 cursor-pointer shadow-2xs"
            >
              <span>Manage Offers &amp; CTC</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>
        </div>

      </div>

      {/* FOOTER STRIP: TALENT ACQUISITION REMINDER (MAIL / SMS) */}
      <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 border border-slate-800 shadow-xs">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-indigo-600/30 text-indigo-300 rounded-xl border border-indigo-500/30">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest block">
              Automated Notification Engine
            </span>
            <h4 className="text-sm font-bold text-white">Talent Acquisition — Reminders (Mail / SMS)</h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Targeted automated reminders for Candidates, Interviewers, Recruiter Team, Line Managers, and External Consultants.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <select
            value={reminderTarget}
            onChange={(e) => setReminderTarget(e.target.value)}
            className="bg-slate-800 text-white border border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-hidden"
          >
            <option value="CANDIDATE">Candidate Reminders</option>
            <option value="INTERVIEWER">Interviewer Panel Reminders</option>
            <option value="RECRUITER">Recruiter Task Reminders</option>
            <option value="LINE_MANAGER">Line Manager Approvals</option>
            <option value="CONSULTANT">Consultant Agency Updates</option>
          </select>

          <button
            type="button"
            onClick={() => setIsReminderModalOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-xs shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send Reminder</span>
          </button>
        </div>
      </div>

      {/* MODAL: BLOCK CONFIGURATION & EDIT */}
      {activeModalBlock && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-100 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">{activeModalBlock}</span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">Configure: {modalItemName}</h3>
              </div>
              <button
                onClick={() => setActiveModalBlock(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg"
              >
                ×
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Workflow Stage Parameter Name</label>
                <input
                  type="text"
                  defaultValue={modalItemName}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-semibold text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned Ownership Role / Department</label>
                <select className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-medium">
                  <option>TA Head &amp; Recruitment Operations</option>
                  <option>Hiring Manager / Tech Lead</option>
                  <option>Comp &amp; Benefits Controller</option>
                  <option>External Recruitment Agency</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Automation &amp; Reminder SLA</label>
                <select className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800">
                  <option>Automatic Notification on Status Change (Immediate Mail/SMS)</option>
                  <option>Daily Digest Reminder at 09:00 AM</option>
                  <option>Manual Trigger Only</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Configuration Notes &amp; Policy</label>
                <textarea
                  rows={3}
                  defaultValue={`Standard operating procedure for ${modalItemName} under Labour Code 2026 guidelines.`}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveModalBlock(null)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold px-4 py-2 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  showToast(`Successfully updated configuration for "${modalItemName}"!`);
                  setActiveModalBlock(null);
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2 rounded-xl transition cursor-pointer shadow-xs"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: BROADCAST REMINDER */}
      {isReminderModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-100 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Mail className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Send TA Reminder (Mail / SMS)</h3>
              </div>
              <button
                onClick={() => setIsReminderModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSendReminderBroadcast} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Recipient Category</label>
                <select
                  value={reminderTarget}
                  onChange={(e) => setReminderTarget(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-semibold text-slate-900"
                >
                  <option value="CANDIDATE">Candidate (Interview &amp; Offer Reminders)</option>
                  <option value="INTERVIEWER">Interviewer Panel (Feedback &amp; Schedule)</option>
                  <option value="RECRUITER">Recruiter Team (Pipeline Actions)</option>
                  <option value="LINE_MANAGER">Line Manager (MPR &amp; Shortlist Approval)</option>
                  <option value="CONSULTANT">Consultant Agency (Sourcing Status)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Delivery Channel</label>
                <select
                  value={reminderChannel}
                  onChange={(e) => setReminderChannel(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-semibold"
                >
                  <option value="BOTH">Both Email &amp; SMS Broadcast</option>
                  <option value="MAIL">Email Only (Rich HTML Template)</option>
                  <option value="SMS">SMS / WhatsApp Alert Only</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reminder Template / Message</label>
                <textarea
                  required
                  rows={3}
                  defaultValue={`Dear ${reminderTarget}, this is a reminder regarding pending actions in your Talent Acquisition workflow. Please log into the portal to complete review.`}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsReminderModalOpen(false)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold px-4 py-2 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2 rounded-xl transition cursor-pointer shadow-xs flex items-center space-x-1"
                >
                  <Send className="w-3.5 h-3.5 mr-1" />
                  <span>Broadcast Reminder</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TalentAcquisitionProcessFlow;
