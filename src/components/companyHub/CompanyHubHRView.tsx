import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  Users,
  CheckCircle2,
  AlertTriangle,
  Send,
  Sliders,
  Shield,
  Search,
  Sparkles,
  BarChart3,
  Calendar,
  Lock,
  Clock,
  Eye,
  FileText,
  UserCheck,
  RefreshCw,
  X,
  Check,
  CheckCheck,
  Info,
  Layers,
} from 'lucide-react';
import {
  CompanyNotice,
  CompanyPolicy,
  CelebrationCard,
  CompanyHubSettings,
  NoticeCategory,
  NoticePriority,
  PolicyCategory,
} from '../../types/companyHub';
import {
  getCompanyNotices,
  saveCompanyNotices,
  getCompanyPolicies,
  saveCompanyPolicies,
  getCelebrationCards,
  saveCelebrationCards,
  getHubSettings,
  saveHubSettings,
  runDailyCelebrationSyncJob,
} from '../../utils/companyHubStorage';
import { SAMPLE_PAYROLL_REGISTER } from '../../data/samplePayrollData';
import { useRedTheme } from '../../context/RedThemeContext';

export const CompanyHubHRView: React.FC = () => {
  const { isDarkMode } = useRedTheme();
  const [activeTab, setActiveTab] = useState<
    'notices' | 'policies' | 'joinees' | 'moderation' | 'operations'
  >('notices');

  const [notices, setNotices] = useState<CompanyNotice[]>(getCompanyNotices());
  const [policies, setPolicies] = useState<CompanyPolicy[]>(getCompanyPolicies());
  const [celebrations, setCelebrations] = useState<CelebrationCard[]>(getCelebrationCards());
  const [settings, setSettings] = useState<CompanyHubSettings>(getHubSettings());

  // Notice Form Modal
  const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<CompanyNotice | null>(null);
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    body: '',
    category: 'General' as NoticeCategory,
    priority: 'Normal' as NoticePriority,
    isPinned: false,
    publishDate: '2026-09-21',
    expiryDate: '2026-10-21',
    targetAudience: 'ALL' as 'ALL' | 'DEPARTMENT' | 'LOCATION',
    targetValues: '' as string,
  });

  // Policy Form Modal
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [policyForm, setPolicyForm] = useState({
    name: '',
    category: 'HR & Conduct' as PolicyCategory,
    version: 'v1.0',
    effectiveDate: '2026-10-01',
    summaryOfChanges: '',
    fileName: '',
    fileSize: '450 KB',
    isAcknowledgementRequired: true,
    targetDepartments: '',
    documentText: '',
  });

  // Drill-down Modals
  const [selectedNoticeForReceipts, setSelectedNoticeForReceipts] = useState<CompanyNotice | null>(null);
  const [selectedPolicyForAcks, setSelectedPolicyForAcks] = useState<CompanyPolicy | null>(null);
  const [reminderSentMsg, setReminderSentMsg] = useState<string | null>(null);
  const [syncJobSuccessMsg, setSyncJobSuccessMsg] = useState<string | null>(null);

  // Keyword input
  const [newKeyword, setNewKeyword] = useState('');

  // --------------------------------------------------------------------------
  // NOTICE ACTIONS
  // --------------------------------------------------------------------------
  const handleOpenCreateNotice = () => {
    setEditingNotice(null);
    setNoticeForm({
      title: '',
      body: '',
      category: 'General',
      priority: 'Normal',
      isPinned: false,
      publishDate: '2026-09-21',
      expiryDate: '2026-10-21',
      targetAudience: 'ALL',
      targetValues: '',
    });
    setIsNoticeModalOpen(true);
  };

  const handleOpenEditNotice = (notice: CompanyNotice) => {
    setEditingNotice(notice);
    setNoticeForm({
      title: notice.title,
      body: notice.body,
      category: notice.category,
      priority: notice.priority,
      isPinned: notice.isPinned,
      publishDate: notice.publishDate,
      expiryDate: notice.expiryDate,
      targetAudience: notice.targetAudience as any,
      targetValues: notice.targetValues.join(', '),
    });
    setIsNoticeModalOpen(true);
  };

  const handleSaveNotice = (e: React.FormEvent) => {
    e.preventDefault();
    const targetArr = noticeForm.targetValues
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingNotice) {
      const updated = notices.map((n) => {
        if (n.id === editingNotice.id) {
          return {
            ...n,
            ...noticeForm,
            targetValues: targetArr,
            updatedAt: new Date().toISOString(),
            editHistory: [
              ...n.editHistory,
              {
                version: n.editHistory.length + 1,
                editedBy: 'HR Admin (Operations)',
                editedAt: new Date().toISOString(),
                changesSummary: 'Revised content & scheduling',
              },
            ],
          };
        }
        return n;
      });
      setNotices(updated);
      saveCompanyNotices(updated);
    } else {
      const newNotice: CompanyNotice = {
        id: `NOTICE-${Date.now()}`,
        title: noticeForm.title,
        body: noticeForm.body,
        category: noticeForm.category,
        priority: noticeForm.priority,
        isPinned: noticeForm.isPinned,
        publishDate: noticeForm.publishDate,
        expiryDate: noticeForm.expiryDate,
        targetAudience: noticeForm.targetAudience,
        targetValues: targetArr,
        attachments: [],
        authorName: 'HR Central Governance',
        authorRole: 'HR Operations Lead',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        editHistory: [],
        readReceipts: [],
      };
      const updated = [newNotice, ...notices];
      setNotices(updated);
      saveCompanyNotices(updated);
    }
    setIsNoticeModalOpen(false);
  };

  const handleDeleteNotice = (id: string) => {
    if (confirm('Are you sure you want to delete this notice?')) {
      const updated = notices.filter((n) => n.id !== id);
      setNotices(updated);
      saveCompanyNotices(updated);
    }
  };

  // --------------------------------------------------------------------------
  // POLICY ACTIONS
  // --------------------------------------------------------------------------
  const handleSavePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    const deptArr = policyForm.targetDepartments
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const newPolicy: CompanyPolicy = {
      id: `POL-${Date.now()}`,
      name: policyForm.name,
      category: policyForm.category,
      currentVersion: policyForm.version,
      effectiveDate: policyForm.effectiveDate,
      summaryOfChanges: policyForm.summaryOfChanges || 'Initial publication.',
      fileName: policyForm.fileName || `${policyForm.name.replace(/\s+/g, '_')}.pdf`,
      fileSize: policyForm.fileSize,
      fileType: 'PDF',
      isAcknowledgementRequired: policyForm.isAcknowledgementRequired,
      targetDepartments: deptArr,
      documentText:
        policyForm.documentText ||
        `1. Standard Operational Guidelines & Conduct.\n2. Scope applies to all designated personnel.\n3. Breaches will be investigated under corporate statutory frameworks.`,
      versions: [
        {
          version: policyForm.version,
          effectiveDate: policyForm.effectiveDate,
          summaryOfChanges: policyForm.summaryOfChanges || 'Initial Release',
          uploadedBy: 'HR Operations',
          uploadedAt: new Date().toISOString(),
          fileName: policyForm.fileName || `${policyForm.name.replace(/\s+/g, '_')}.pdf`,
          fileSize: policyForm.fileSize,
        },
      ],
      acknowledgements: [],
    };

    const updated = [newPolicy, ...policies];
    setPolicies(updated);
    saveCompanyPolicies(updated);
    setIsPolicyModalOpen(false);
  };

  const handleSendPolicyReminder = (policy: CompanyPolicy) => {
    const updated = policies.map((p) => {
      if (p.id === policy.id) {
        return {
          ...p,
          remindersSentCount: (p.remindersSentCount || 0) + 1,
          lastReminderSentAt: new Date().toISOString(),
        };
      }
      return p;
    });
    setPolicies(updated);
    saveCompanyPolicies(updated);
    setReminderSentMsg(`Automated reminder dispatched to pending employees for ${policy.name}`);
    setTimeout(() => setReminderSentMsg(null), 3000);
  };

  // --------------------------------------------------------------------------
  // NEW JOINEE APPROVALS
  // --------------------------------------------------------------------------
  const handleApproveJoinee = (cardId: string) => {
    const updated = celebrations.map((c) => {
      if (c.id === cardId) {
        return {
          ...c,
          isApprovedByHR: true,
          badgeLabel: 'New Joinee',
        };
      }
      return c;
    });
    setCelebrations(updated);
    saveCelebrationCards(updated);
  };

  const handleTriggerDailySync = () => {
    const freshCards = runDailyCelebrationSyncJob();
    setCelebrations(freshCards);
    setSyncJobSuccessMsg(
      `Daily Sync Job executed successfully! Updated ${freshCards.length} celebration records in feed.`
    );
    setTimeout(() => setSyncJobSuccessMsg(null), 3500);
  };

  // --------------------------------------------------------------------------
  // MODERATION ACTIONS
  // --------------------------------------------------------------------------
  const handleAddBlockedKeyword = () => {
    if (!newKeyword.trim()) return;
    const word = newKeyword.trim().toLowerCase();
    if (!settings.blockedKeywords.includes(word)) {
      const updated = {
        ...settings,
        blockedKeywords: [...settings.blockedKeywords, word],
      };
      setSettings(updated);
      saveHubSettings(updated);
      setNewKeyword('');
    }
  };

  const handleRemoveBlockedKeyword = (word: string) => {
    const updated = {
      ...settings,
      blockedKeywords: settings.blockedKeywords.filter((w) => w !== word),
    };
    setSettings(updated);
    saveHubSettings(updated);
  };

  const handleToggleCommentsSetting = (val: boolean) => {
    const updated = { ...settings, allowComments: val };
    setSettings(updated);
    saveHubSettings(updated);
  };

  const handleToggleExternalShare = (val: boolean) => {
    const updated = { ...settings, allowExternalSharing: val };
    setSettings(updated);
    saveHubSettings(updated);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. TOP HEADER BANNER */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 rounded-2xl p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
              Corporate HR Governance Console
            </span>
            <span className="text-xs text-slate-400">
              Company Hub Administration &amp; Operations
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center space-x-2">
            <span>Company Hub Management &amp; Engagement</span>
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Publish notices with targeting &amp; read receipts, upload version-controlled policies with mandatory acknowledgement tracking, approve new joinees, and moderate celebration feeds.
          </p>
        </div>

        {/* Global Action: Trigger Daily Sync Job */}
        <button
          type="button"
          onClick={handleTriggerDailySync}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer flex items-center space-x-2 shrink-0"
          title="Executes scheduled daily worker logic immediately"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Run Daily Feed Sync</span>
        </button>
      </div>

      {syncJobSuccessMsg && (
        <div className={`p-3 rounded-xl text-xs font-bold flex items-center space-x-2 border ${
          isDarkMode
            ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          <CheckCheck className={`w-4 h-4 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
          <span>{syncJobSuccessMsg}</span>
        </div>
      )}

      {reminderSentMsg && (
        <div className={`p-3 rounded-xl text-xs font-bold flex items-center space-x-2 border ${
          isDarkMode
            ? 'bg-indigo-950/40 border-indigo-500/40 text-indigo-300'
            : 'bg-indigo-50 border-indigo-200 text-indigo-800'
        }`}>
          <Send className={`w-4 h-4 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`} />
          <span>{reminderSentMsg}</span>
        </div>
      )}

      {/* 2. NAVIGATION SUB-TABS */}
      <div className={`flex flex-wrap items-center p-1.5 rounded-2xl border text-xs font-bold gap-1 ${
        isDarkMode
          ? 'bg-slate-900/80 border-slate-800'
          : 'bg-white border-slate-200 shadow-xs'
      }`}>
        <button
          onClick={() => setActiveTab('notices')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center space-x-2 ${
            activeTab === 'notices'
              ? 'bg-indigo-600 text-white shadow-xs'
              : isDarkMode
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Notices Management ({notices.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('policies')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center space-x-2 ${
            activeTab === 'policies'
              ? 'bg-indigo-600 text-white shadow-xs'
              : isDarkMode
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Policies &amp; Compliance ({policies.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('joinees')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center space-x-2 ${
            activeTab === 'joinees'
              ? 'bg-indigo-600 text-white shadow-xs'
              : isDarkMode
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>New Joinee Approvals</span>
          {celebrations.filter((c) => c.type === 'NEW_JOINEE' && !c.isApprovedByHR).length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
              {celebrations.filter((c) => c.type === 'NEW_JOINEE' && !c.isApprovedByHR).length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('moderation')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center space-x-2 ${
            activeTab === 'moderation'
              ? 'bg-indigo-600 text-white shadow-xs'
              : isDarkMode
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Feed Moderation</span>
        </button>

        <button
          onClick={() => setActiveTab('operations')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center space-x-2 ${
            activeTab === 'operations'
              ? 'bg-indigo-600 text-white shadow-xs'
              : isDarkMode
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Operations &amp; Analytics</span>
        </button>
      </div>

      {/* ====================================================================
          SUB-TAB 1: NOTICES MANAGEMENT
          ==================================================================== */}
      {activeTab === 'notices' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-800">
              Company Notice Board Master
            </h3>
            <button
              onClick={handleOpenCreateNotice}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Notice</span>
            </button>
          </div>

          {/* Notices Master Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[11px] border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Notice Title</th>
                    <th className="px-4 py-3">Category &amp; Priority</th>
                    <th className="px-4 py-3">Schedule Window</th>
                    <th className="px-4 py-3">Target Audience</th>
                    <th className="px-4 py-3">Read Receipts</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {notices.map((notice) => {
                    const readCount = notice.readReceipts.length;
                    const totalTargeted = SAMPLE_PAYROLL_REGISTER.length;
                    const readPct = Math.round((readCount / totalTargeted) * 100);

                    return (
                      <tr key={notice.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-4 py-3.5 font-medium text-slate-900 max-w-xs">
                          <div className="flex items-center space-x-2">
                            {notice.isPinned && (
                              <span className="text-indigo-600" title="Pinned to top">
                                📌
                              </span>
                            )}
                            <span className="font-bold truncate">{notice.title}</span>
                          </div>
                          <span className="text-[11px] text-slate-400 block truncate mt-0.5">
                            {notice.body}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex items-center space-x-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                notice.priority === 'Urgent'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {notice.priority}
                            </span>
                            <span className="text-slate-500">• {notice.category}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 font-mono text-[11px]">
                          <div>From: {notice.publishDate}</div>
                          <div className="text-slate-400">To: {notice.expiryDate}</div>
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="font-semibold text-slate-700">
                            {notice.targetAudience === 'ALL'
                              ? 'All Employees'
                              : `${notice.targetAudience}: ${notice.targetValues.join(', ')}`}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => setSelectedNoticeForReceipts(notice)}
                            className="text-left group cursor-pointer"
                          >
                            <div className="flex items-center space-x-1.5 font-bold text-indigo-600 group-hover:underline">
                              <span>
                                {readCount} / {totalTargeted} Read ({readPct}%)
                              </span>
                              <Eye className="w-3.5 h-3.5" />
                            </div>
                            <div className="w-24 bg-slate-200 h-1.5 rounded-full mt-1 overflow-hidden">
                              <div
                                className="bg-indigo-600 h-full rounded-full"
                                style={{ width: `${readPct}%` }}
                              />
                            </div>
                          </button>
                        </td>

                        <td className="px-4 py-3.5 text-right space-x-2">
                          <button
                            onClick={() => handleOpenEditNotice(notice)}
                            className="p-1 rounded-md text-slate-500 hover:text-indigo-600 hover:bg-slate-100 cursor-pointer"
                            title="Edit Notice"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteNotice(notice.id)}
                            className="p-1 rounded-md text-slate-500 hover:text-rose-600 hover:bg-slate-100 cursor-pointer"
                            title="Delete Notice"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 2: POLICIES & COMPLIANCE
          ==================================================================== */}
      {activeTab === 'policies' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-800">
              Statutory Policies &amp; Acknowledgement Tracking
            </h3>
            <button
              onClick={() => setIsPolicyModalOpen(true)}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Upload / Add Policy</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[11px] border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Policy Document</th>
                    <th className="px-4 py-3">Category &amp; Version</th>
                    <th className="px-4 py-3">Effective Date</th>
                    <th className="px-4 py-3">Target Scope</th>
                    <th className="px-4 py-3">Acknowledgement Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {policies.map((policy) => {
                    const ackCount = policy.acknowledgements.length;
                    const totalTargeted = SAMPLE_PAYROLL_REGISTER.length;
                    const ackPct = Math.round((ackCount / totalTargeted) * 100);

                    return (
                      <tr key={policy.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-4 py-3.5 font-bold text-slate-900 max-w-xs">
                          <div>{policy.name}</div>
                          <span className="text-[11px] text-slate-400 font-normal">
                            {policy.fileName} ({policy.fileSize})
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="font-semibold text-slate-700 block">
                            {policy.category}
                          </span>
                          <span className="font-mono text-indigo-600 font-bold">
                            {policy.currentVersion}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 font-mono text-[11px]">
                          {policy.effectiveDate}
                        </td>

                        <td className="px-4 py-3.5 text-slate-700">
                          {policy.targetDepartments.length === 0
                            ? 'All Departments'
                            : policy.targetDepartments.join(', ')}
                        </td>

                        <td className="px-4 py-3.5">
                          {policy.isAcknowledgementRequired ? (
                            <button
                              type="button"
                              onClick={() => setSelectedPolicyForAcks(policy)}
                              className="text-left group cursor-pointer"
                            >
                              <div className="flex items-center space-x-1.5 font-bold text-emerald-600 group-hover:underline">
                                <span>
                                  {ackCount} / {totalTargeted} Signed ({ackPct}%)
                                </span>
                                <Eye className="w-3.5 h-3.5" />
                              </div>
                              <div className="w-24 bg-slate-200 h-1.5 rounded-full mt-1 overflow-hidden">
                                <div
                                  className="bg-emerald-600 h-full rounded-full"
                                  style={{ width: `${ackPct}%` }}
                                />
                              </div>
                            </button>
                          ) : (
                            <span className="text-slate-400 text-[11px]">
                              No Sign Required
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-right space-x-2">
                          {policy.isAcknowledgementRequired && (
                            <button
                              onClick={() => handleSendPolicyReminder(policy)}
                              className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-md font-bold text-[11px] transition cursor-pointer flex items-center space-x-1 inline-flex"
                              title="Send reminder to all pending employees"
                            >
                              <Send className="w-3 h-3" />
                              <span>Send Reminder</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 3: NEW JOINEE APPROVAL QUEUE
          ==================================================================== */}
      {activeTab === 'joinees' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-800">
                New Joinee Card Approval Queue
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Rule: In compliance with enterprise policy, new joinee introduction cards appear in company feeds only after HR verification and explicit approval.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {celebrations
              .filter((c) => c.type === 'NEW_JOINEE')
              .map((card) => (
                <div
                  key={card.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
                >
                  <div className="flex items-start space-x-3.5">
                    <img
                      src={
                        card.employeeAvatar ||
                        `https://api.dicebear.com/7.x/avataaars/svg?seed=${card.employeeCode}`
                      }
                      alt={card.employeeName}
                      className="w-14 h-14 rounded-full object-cover border-2 border-indigo-200 bg-slate-100 shrink-0"
                    />
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="text-sm font-bold text-slate-900">
                          {card.employeeName}
                        </h4>
                        <span className="font-mono text-xs text-indigo-600 font-bold">
                          {card.employeeCode}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {card.designation} • {card.department}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Location: {card.location} | Date: {card.dateStr}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    {card.isApprovedByHR ? (
                      <span className="text-xs font-bold text-emerald-600 flex items-center space-x-1">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approved &amp; Live on Feed</span>
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-amber-600 flex items-center space-x-1">
                        <Clock className="w-4 h-4" />
                        <span>Awaiting HR Approval</span>
                      </span>
                    )}

                    {!card.isApprovedByHR && (
                      <button
                        type="button"
                        onClick={() => handleApproveJoinee(card.id)}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition cursor-pointer flex items-center space-x-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve &amp; Publish</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 4: FEED MODERATION & PROFANITY FILTER
          ==================================================================== */}
      {activeTab === 'moderation' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
            <h3 className="text-base font-bold text-slate-900">
              Community Moderation &amp; Social Sharing Controls
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Allow Comments */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800">
                    Enable Public Wishes &amp; Comments
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Allow colleagues to post public congratulatory notes on celebration cards.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer ml-3">
                  <input
                    type="checkbox"
                    checked={settings.allowComments}
                    onChange={(e) => handleToggleCommentsSetting(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              {/* External Share Toggle */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800">
                    External Sharing to Social Media
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Controls whether greeting cards can be dispatched directly to LinkedIn/WhatsApp. (DPDP Guard)
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer ml-3">
                  <input
                    type="checkbox"
                    checked={settings.allowExternalSharing}
                    onChange={(e) => handleToggleExternalShare(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>
            </div>

            {/* Blocked Profanity Keywords */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Automated Profanity &amp; Keyword Moderation Filter:
              </label>
              <div className="flex items-center space-x-2 mb-3">
                <input
                  type="text"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  placeholder="Add word to ban from comments..."
                  className="text-xs p-2.5 rounded-lg border border-slate-300 flex-1 focus:ring-1 focus:ring-indigo-500"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddBlockedKeyword();
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddBlockedKeyword}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  Add Word
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {settings.blockedKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium flex items-center space-x-1.5 border border-slate-200"
                  >
                    <span>{kw}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveBlockedKeyword(kw)}
                      className="text-slate-400 hover:text-rose-600 font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 5: OPERATIONS & ENGAGEMENT ANALYTICS
          ==================================================================== */}
      {activeTab === 'operations' && (
        <div className="space-y-6">
          {/* KPI Dashboard */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500">Notice Read Ratio</span>
              <div className="text-2xl font-black text-slate-900 mt-1">84.2%</div>
              <span className="text-[11px] text-emerald-600 font-bold">
                ↑ 6.4% from last month
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500">Mandatory Policy Sign-off</span>
              <div className="text-2xl font-black text-emerald-600 mt-1">91.8%</div>
              <span className="text-[11px] text-slate-500">
                100% compliant in Engineering
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500">Total Peer Greetings</span>
              <div className="text-2xl font-black text-indigo-600 mt-1">328</div>
              <span className="text-[11px] text-indigo-600 font-bold">
                Wishes &amp; Graphic Cards
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500">DPDP Privacy Compliance</span>
              <div className="text-2xl font-black text-purple-600 mt-1">100%</div>
              <span className="text-[11px] text-slate-500">
                0 birth years exposed
              </span>
            </div>
          </div>

          {/* Daily Schedule Worker Config */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h4 className="text-sm font-bold text-slate-900">
              Automated Daily Celebration Worker Parameters
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-500 font-semibold block">Schedule Time Zone</span>
                <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                  {settings.timezone}
                </span>
                <span className="text-[11px] text-slate-400">Trigger: {settings.dailyJobRunTime}</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-500 font-semibold block">New Joinee Display Envelope</span>
                <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                  {settings.newJoineeDisplayDays} Days
                </span>
                <span className="text-[11px] text-slate-400">Active tenure after joining date</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-500 font-semibold block">Weekend Shift Rule</span>
                <span className="font-bold text-emerald-600 text-sm mt-0.5 block">
                  Enabled
                </span>
                <span className="text-[11px] text-slate-400">
                  Broadcasts on prior working Friday
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREATE / EDIT NOTICE */}
      {isNoticeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 text-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">
                {editingNotice ? 'Edit Enterprise Notice' : 'Draft New Company Notice'}
              </h3>
              <button
                onClick={() => setIsNoticeModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveNotice} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Notice Title:</label>
                <input
                  type="text"
                  required
                  value={noticeForm.title}
                  onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-1 focus:ring-indigo-500"
                  placeholder="e.g., Section 192 TDS Declaration Deadline"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Category:</label>
                  <select
                    value={noticeForm.category}
                    onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value as any })}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  >
                    <option value="General">General</option>
                    <option value="Payroll">Payroll</option>
                    <option value="Holiday">Holiday</option>
                    <option value="Compliance">Compliance</option>
                    <option value="Event">Event</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Priority:</label>
                  <select
                    value={noticeForm.priority}
                    onChange={(e) => setNoticeForm({ ...noticeForm, priority: e.target.value as any })}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Publish Date:</label>
                  <input
                    type="date"
                    value={noticeForm.publishDate}
                    onChange={(e) => setNoticeForm({ ...noticeForm, publishDate: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Expiry Date:</label>
                  <input
                    type="date"
                    value={noticeForm.expiryDate}
                    onChange={(e) => setNoticeForm({ ...noticeForm, expiryDate: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Target Audience:</label>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {(['ALL', 'DEPARTMENT', 'LOCATION'] as const).map((aud) => (
                    <button
                      key={aud}
                      type="button"
                      onClick={() => setNoticeForm({ ...noticeForm, targetAudience: aud })}
                      className={`p-1.5 text-center rounded-lg border font-bold ${
                        noticeForm.targetAudience === aud
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      {aud}
                    </button>
                  ))}
                </div>
                {noticeForm.targetAudience !== 'ALL' && (
                  <input
                    type="text"
                    value={noticeForm.targetValues}
                    onChange={(e) => setNoticeForm({ ...noticeForm, targetValues: e.target.value })}
                    placeholder="Comma-separated values, e.g. Engineering, Operations"
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                )}
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Notice Body:</label>
                <textarea
                  rows={4}
                  required
                  value={noticeForm.body}
                  onChange={(e) => setNoticeForm({ ...noticeForm, body: e.target.value })}
                  placeholder="Compose notice announcement body..."
                  className="w-full p-2.5 rounded-lg border border-slate-300 resize-none"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="isPinned"
                  checked={noticeForm.isPinned}
                  onChange={(e) => setNoticeForm({ ...noticeForm, isPinned: e.target.checked })}
                  className="rounded text-indigo-600"
                />
                <label htmlFor="isPinned" className="text-slate-700 font-semibold cursor-pointer">
                  Pin to top of employee home page
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsNoticeModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-xs"
                >
                  {editingNotice ? 'Update Notice' : 'Publish Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE / UPLOAD POLICY */}
      {isPolicyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 text-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">
                Upload New Statutory Policy
              </h3>
              <button
                onClick={() => setIsPolicyModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePolicy} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Policy Title:</label>
                <input
                  type="text"
                  required
                  value={policyForm.name}
                  onChange={(e) => setPolicyForm({ ...policyForm, name: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300"
                  placeholder="e.g. Leave & Attendance Policy"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Category:</label>
                  <select
                    value={policyForm.category}
                    onChange={(e) => setPolicyForm({ ...policyForm, category: e.target.value as any })}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  >
                    <option value="HR & Conduct">HR &amp; Conduct</option>
                    <option value="Leave & Attendance">Leave &amp; Attendance</option>
                    <option value="Payroll & Compensation">Payroll &amp; Compensation</option>
                    <option value="IT & Data Security">IT &amp; Data Security</option>
                    <option value="Statutory & Compliance">Statutory &amp; Compliance</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Version Number:</label>
                  <input
                    type="text"
                    required
                    value={policyForm.version}
                    onChange={(e) => setPolicyForm({ ...policyForm, version: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    placeholder="e.g. v2.0"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Effective Date:</label>
                  <input
                    type="date"
                    value={policyForm.effectiveDate}
                    onChange={(e) => setPolicyForm({ ...policyForm, effectiveDate: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Target Departments:</label>
                  <input
                    type="text"
                    value={policyForm.targetDepartments}
                    onChange={(e) => setPolicyForm({ ...policyForm, targetDepartments: e.target.value })}
                    placeholder="Blank for All"
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Change Summary:</label>
                <input
                  type="text"
                  value={policyForm.summaryOfChanges}
                  onChange={(e) => setPolicyForm({ ...policyForm, summaryOfChanges: e.target.value })}
                  placeholder="Key changes in this version..."
                  className="w-full p-2 rounded-lg border border-slate-300"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="reqAck"
                  checked={policyForm.isAcknowledgementRequired}
                  onChange={(e) => setPolicyForm({ ...policyForm, isAcknowledgementRequired: e.target.checked })}
                  className="rounded text-indigo-600"
                />
                <label htmlFor="reqAck" className="text-slate-700 font-semibold cursor-pointer">
                  Mandatory &quot;I have read and agree&quot; Acknowledgement Required
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsPolicyModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-xs"
                >
                  Save Policy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: READ RECEIPTS TRACKER */}
      {selectedNoticeForReceipts && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-hidden flex flex-col p-6 shadow-2xl border border-slate-200 text-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-base text-slate-900">Notice Read Receipts</h3>
                <p className="text-xs text-slate-500 truncate max-w-sm">
                  {selectedNoticeForReceipts.title}
                </p>
              </div>
              <button
                onClick={() => setSelectedNoticeForReceipts(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl my-4 text-xs flex items-center justify-between">
              <span>
                Total Read: <strong>{selectedNoticeForReceipts.readReceipts.length}</strong> / {SAMPLE_PAYROLL_REGISTER.length}
              </span>
              <span className="font-bold text-indigo-600">
                {Math.round((selectedNoticeForReceipts.readReceipts.length / SAMPLE_PAYROLL_REGISTER.length) * 100)}% Read
              </span>
            </div>

            <div className="overflow-y-auto space-y-2 flex-1 text-xs">
              <h5 className="font-bold text-slate-700">Employees Who Have Read:</h5>
              {selectedNoticeForReceipts.readReceipts.length === 0 ? (
                <div className="text-slate-400 py-4 text-center">No read receipts logged yet.</div>
              ) : (
                selectedNoticeForReceipts.readReceipts.map((r, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-slate-800">{r.employeeName}</span>
                      <span className="text-slate-400 ml-1">({r.department})</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">
                      {new Date(r.readAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: POLICY ACKNOWLEDGEMENTS TRACKER */}
      {selectedPolicyForAcks && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-hidden flex flex-col p-6 shadow-2xl border border-slate-200 text-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-base text-slate-900">Policy Completion Dashboard</h3>
                <p className="text-xs text-slate-500 truncate max-w-sm">
                  {selectedPolicyForAcks.name} ({selectedPolicyForAcks.currentVersion})
                </p>
              </div>
              <button
                onClick={() => setSelectedPolicyForAcks(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl my-4 text-xs flex items-center justify-between">
              <span>
                Completed: <strong>{selectedPolicyForAcks.acknowledgements.length}</strong> / {SAMPLE_PAYROLL_REGISTER.length}
              </span>
              <span className="font-bold text-emerald-600">
                {Math.round((selectedPolicyForAcks.acknowledgements.length / SAMPLE_PAYROLL_REGISTER.length) * 100)}% Compliant
              </span>
            </div>

            <div className="overflow-y-auto space-y-2 flex-1 text-xs">
              <h5 className="font-bold text-slate-700">Signed Acknowledgements:</h5>
              {selectedPolicyForAcks.acknowledgements.length === 0 ? (
                <div className="text-slate-400 py-4 text-center">No acknowledgements signed yet.</div>
              ) : (
                selectedPolicyForAcks.acknowledgements.map((a, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-slate-800">{a.employeeName}</span>
                      <span className="text-slate-400 ml-1 font-mono text-[11px]">[{a.versionAcknowledged}]</span>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-600">
                      ✓ {new Date(a.acknowledgedAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
