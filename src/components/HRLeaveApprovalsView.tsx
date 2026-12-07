import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  User,
  Filter,
  Search,
  AlertCircle,
  FileText,
  Building2,
  ArrowRight,
  ShieldCheck,
  Check,
  X,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { LeaveApplication } from '../types/auth';
import {
  getLeaveApplications,
  getEmployeeLeaveBalances,
  approveLeave,
  rejectLeave,
  subscribeToLeaveUpdates,
  calculateLeaveDays,
} from '../utils/leaveStorage';
import { useRedTheme } from '../context/RedThemeContext';

interface HRLeaveApprovalsViewProps {
  onLeaveActionComplete?: () => void;
  filterEmployeeCode?: string;
}

export const HRLeaveApprovalsView: React.FC<HRLeaveApprovalsViewProps> = ({
  onLeaveActionComplete,
  filterEmployeeCode,
}) => {
  const { isDarkMode, themeConfig } = useRedTheme();
  const [applications, setApplications] = useState<LeaveApplication[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [selectedAppForAction, setSelectedAppForAction] = useState<LeaveApplication | null>(null);
  const [actionType, setActionType] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [actionRemark, setActionRemark] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadData = () => {
    setApplications(getLeaveApplications());
  };

  useEffect(() => {
    loadData();
    const unsubscribe = subscribeToLeaveUpdates(() => {
      loadData();
    });
    return () => unsubscribe();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      if (filterEmployeeCode && app.employeeCode !== filterEmployeeCode) {
        return false;
      }
      if (statusFilter !== 'ALL' && app.status !== statusFilter) {
        return false;
      }
      if (typeFilter !== 'ALL' && app.leaveType !== typeFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = (app.employeeName || '').toLowerCase().includes(q);
        const matchesCode = (app.employeeCode || '').toLowerCase().includes(q);
        const matchesReason = (app.reason || '').toLowerCase().includes(q);
        const matchesType = (app.leaveType || '').toLowerCase().includes(q);
        return matchesName || matchesCode || matchesReason || matchesType;
      }
      return true;
    });
  }, [applications, filterEmployeeCode, statusFilter, typeFilter, searchQuery]);

  const stats = useMemo(() => {
    const list = filterEmployeeCode
      ? applications.filter((a) => a.employeeCode === filterEmployeeCode)
      : applications;
    const pending = list.filter((a) => a.status === 'PENDING').length;
    const approved = list.filter((a) => a.status === 'APPROVED').length;
    const rejected = list.filter((a) => a.status === 'REJECTED').length;
    const totalDaysSanctioned = list
      .filter((a) => a.status === 'APPROVED')
      .reduce((sum, a) => sum + (a.days || 1), 0);

    return { pending, approved, rejected, totalDaysSanctioned };
  }, [applications, filterEmployeeCode]);

  const handleOpenActionModal = (app: LeaveApplication, type: 'APPROVE' | 'REJECT') => {
    setSelectedAppForAction(app);
    setActionType(type);
    setActionRemark(
      type === 'APPROVE'
        ? 'Approved by HR Operations team.'
        : 'Operational coverage required during requested period.'
    );
  };

  const handleConfirmAction = () => {
    if (!selectedAppForAction || !actionType) return;

    if (actionType === 'APPROVE') {
      const res = approveLeave(
        selectedAppForAction.id,
        actionRemark || 'Approved by HR Manager',
        'Sunita Rao (HR Director)'
      );
      if (res.success) {
        showToast(res.message);
        loadData();
        onLeaveActionComplete && onLeaveActionComplete();
      } else {
        showToast(res.message);
      }
    } else {
      const res = rejectLeave(
        selectedAppForAction.id,
        actionRemark || 'Declined due to scheduling constraints',
        'Sunita Rao (HR Director)'
      );
      if (res.success) {
        showToast(res.message);
        loadData();
        onLeaveActionComplete && onLeaveActionComplete();
      } else {
        showToast(res.message);
      }
    }

    setSelectedAppForAction(null);
    setActionType(null);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center space-x-2 px-4 py-3 rounded-xl shadow-2xl bg-emerald-600 text-white font-medium text-xs sm:text-sm animate-bounce border border-emerald-400">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 hover:opacity-75">
            ✕
          </button>
        </div>
      )}

      {/* Top Banner & Metrics Strip */}
      <div className={`p-4 sm:p-6 rounded-2xl border ${
        isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200'
      } shadow-xs`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                <Calendar className="w-5 h-5" />
              </span>
              <div>
                <h2 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  HR Leave Requests &amp; Approvals Desk
                </h2>
                <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Review employee leave applications. Approving immediately deducts the sanctioned days from the staff member&apos;s available quota.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={loadData}
              title="Refresh leave requests"
              className={`p-2 rounded-xl border text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 border-slate-700'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5 text-emerald-500" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Live Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className={`p-3 rounded-xl border ${
            isDarkMode ? 'bg-amber-950/20 border-amber-800/40' : 'bg-amber-50/80 border-amber-200'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Pending Approval
              </span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-black text-amber-600 dark:text-amber-300 mt-1">
              {stats.pending}
            </div>
            <div className="text-[10px] text-amber-700/80 dark:text-amber-400/80 mt-0.5">
              Requires HR / Manager Action
            </div>
          </div>

          <div className={`p-3 rounded-xl border ${
            isDarkMode ? 'bg-emerald-950/20 border-emerald-800/40' : 'bg-emerald-50/80 border-emerald-200'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Approved Leaves
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {stats.approved}
            </div>
            <div className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80 mt-0.5">
              Synced &amp; Quotas Debited
            </div>
          </div>

          <div className={`p-3 rounded-xl border ${
            isDarkMode ? 'bg-rose-950/20 border-rose-800/40' : 'bg-rose-50/80 border-rose-200'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Rejected
              </span>
              <XCircle className="w-4 h-4 text-rose-500" />
            </div>
            <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">
              {stats.rejected}
            </div>
            <div className="text-[10px] text-rose-700/80 dark:text-rose-400/80 mt-0.5">
              Balances Preserved
            </div>
          </div>

          <div className={`p-3 rounded-xl border ${
            isDarkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-100/80 border-slate-200'
          }`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Sanctioned Days
              </span>
              <Calendar className="w-4 h-4 text-blue-500" />
            </div>
            <div className={`text-2xl font-black mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              {stats.totalDaysSanctioned} <span className="text-xs font-normal text-slate-400">Days</span>
            </div>
            <div className={`text-[10px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Cumulative cycle leaves
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className={`p-3 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-3 ${
        isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200'
      }`}>
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          {/* Status Tabs */}
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                statusFilter === st
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : isDarkMode
                  ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {st === 'ALL' ? 'All Requests' : st.charAt(0) + st.slice(1).toLowerCase()}
              {st === 'PENDING' && stats.pending > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-400 text-slate-950 font-black">
                  {stats.pending}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto shrink-0">
          {/* Leave Type Select */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={`px-2.5 py-1.5 rounded-lg text-xs border font-medium cursor-pointer ${
              isDarkMode
                ? 'bg-slate-900 border-slate-700 text-slate-200'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <option value="ALL">All Leave Types</option>
            <option value="Casual Leave">Casual Leave</option>
            <option value="Sick Leave">Sick Leave</option>
            <option value="Annual Leave">Annual Leave</option>
            <option value="Compensatory Off">Compensatory Off</option>
          </select>

          {/* Search Box */}
          <div className="relative flex-1 sm:w-48">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search employee / reason..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-8 pr-3 py-1.5 rounded-lg text-xs border focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500'
                  : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Leave Applications List / Table */}
      <div className={`rounded-2xl border overflow-hidden ${
        isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200'
      } shadow-xs`}>
        {filteredApplications.length === 0 ? (
          <div className="p-12 text-center">
            <Calendar className="w-10 h-10 mx-auto text-slate-400 opacity-60 mb-2" />
            <h3 className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
              No leave requests found
            </h3>
            <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {statusFilter !== 'ALL'
                ? `There are no ${statusFilter.toLowerCase()} leave applications matching your filter.`
                : 'No employee leave applications have been submitted yet.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={`border-b ${
                isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
              } font-semibold uppercase text-[10px] tracking-wider`}>
                <tr>
                  <th className="py-3 px-4">Application ID</th>
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Leave Type</th>
                  <th className="py-3 px-4">Duration &amp; Days</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Current Quota</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">HR Action</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {filteredApplications.map((app) => {
                  const empCode = app.employeeCode || 'EMP1001';
                  const balances = getEmployeeLeaveBalances(empCode);
                  const isPending = app.status === 'PENDING';
                  const isApproved = app.status === 'APPROVED';
                  const isRejected = app.status === 'REJECTED';

                  return (
                    <tr
                      key={app.id}
                      className={`transition-colors ${
                        isPending
                          ? isDarkMode
                            ? 'bg-amber-950/10 hover:bg-amber-950/20'
                            : 'bg-amber-50/40 hover:bg-amber-50/70'
                          : isDarkMode
                          ? 'hover:bg-slate-800/40'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      {/* ID & Applied Date */}
                      <td className="py-3.5 px-4 font-mono font-bold">
                        <div className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>
                          {app.id}
                        </div>
                        <div className={`text-[10px] font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          Applied: {app.appliedDate}
                        </div>
                      </td>

                      {/* Employee Details */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-2">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-slate-700 to-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-slate-600">
                            {(app.employeeName || 'E').charAt(0)}
                          </div>
                          <div>
                            <div className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                              {app.employeeName || 'Employee'}
                            </div>
                            <div className={`text-[10.5px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                              {app.employeeCode || 'EMP1001'} • {app.department || 'Operations'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Leave Type */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-bold text-[10.5px] ${
                          app.leaveType === 'Sick Leave'
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                            : app.leaveType === 'Annual Leave'
                            ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                            : app.leaveType === 'Casual Leave'
                            ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                            : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                        }`}>
                          {app.leaveType}
                        </span>
                      </td>

                      {/* Duration */}
                      <td className="py-3.5 px-4">
                        <div className={`font-semibold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                          {app.fromDate} → {app.toDate}
                        </div>
                        <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          {app.days} {app.days === 1 ? 'Day' : 'Days'}
                        </div>
                      </td>

                      {/* Reason */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className={`truncate text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`} title={app.reason}>
                          {app.reason}
                        </div>
                        {app.hrRemarks && (
                          <div className={`text-[10px] mt-0.5 italic ${
                            isApproved
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}>
                            Note: {app.hrRemarks}
                          </div>
                        )}
                      </td>

                      {/* Current Leave Quota for Employee */}
                      <td className="py-3.5 px-4">
                        <div className="text-[11px] space-y-0.5 font-mono">
                          <div>
                            <span className="text-slate-400">Casual:</span>{' '}
                            <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>{balances.casual}d</strong>
                          </div>
                          <div>
                            <span className="text-slate-400">Sick:</span>{' '}
                            <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>{balances.sick}d</strong>
                          </div>
                          <div>
                            <span className="text-slate-400">Annual:</span>{' '}
                            <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>{balances.annual}d</strong>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {isPending && (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 animate-pulse">
                            <Clock className="w-3 h-3" />
                            <span>Pending</span>
                          </span>
                        )}
                        {isApproved && (
                          <div>
                            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Approved</span>
                            </span>
                            {app.reviewedBy && (
                              <div className="text-[9.5px] text-slate-400 mt-0.5">
                                By {app.reviewedBy.split(' ')[0]}
                              </div>
                            )}
                          </div>
                        )}
                        {isRejected && (
                          <div>
                            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                              <XCircle className="w-3 h-3" />
                              <span>Rejected</span>
                            </span>
                            {app.reviewedBy && (
                              <div className="text-[9.5px] text-slate-400 mt-0.5">
                                By {app.reviewedBy.split(' ')[0]}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        {isPending ? (
                          <div className="flex items-center justify-end space-x-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenActionModal(app, 'APPROVE')}
                              title="Approve Leave and Deduct Balance"
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-1 shadow-xs transition cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenActionModal(app, 'REJECT')}
                              title="Reject Leave Request"
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white font-bold text-xs flex items-center space-x-1 shadow-xs transition cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenActionModal(app, isApproved ? 'REJECT' : 'APPROVE')}
                            className={`px-2 py-1 rounded text-[10.5px] font-semibold border transition cursor-pointer ${
                              isDarkMode
                                ? 'bg-slate-800 text-slate-300 hover:text-white border-slate-700'
                                : 'bg-slate-100 text-slate-600 hover:text-slate-900 border-slate-200'
                            }`}
                          >
                            Change to {isApproved ? 'Reject' : 'Approve'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation / Remarks Modal */}
      {selectedAppForAction && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fadeIn">
          <div className={`w-full max-w-md rounded-2xl border shadow-2xl p-5 ${
            isDarkMode ? 'bg-[#0F172A] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className={`flex items-center justify-between pb-3 border-b ${
              isDarkMode ? 'border-slate-700/50' : 'border-slate-200'
            }`}>
              <div className="flex items-center space-x-2">
                <span className={`p-1.5 rounded-lg ${
                  actionType === 'APPROVE'
                    ? isDarkMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-700'
                    : isDarkMode ? 'bg-rose-500/20 text-rose-400' : 'bg-rose-100 text-rose-700'
                }`}>
                  {actionType === 'APPROVE' ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
                </span>
                <h3 className="font-bold text-sm sm:text-base">
                  {actionType === 'APPROVE' ? 'Approve Leave Request' : 'Reject Leave Request'}
                </h3>
              </div>
              <button
                onClick={() => setSelectedAppForAction(null)}
                className={isDarkMode ? 'text-slate-400 hover:text-white cursor-pointer' : 'text-slate-400 hover:text-slate-700 cursor-pointer'}
              >
                ✕
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div className={`p-3 rounded-xl border ${
                isDarkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between font-bold">
                  <span>{selectedAppForAction.employeeName} ({selectedAppForAction.employeeCode})</span>
                  <span className="text-emerald-500">{selectedAppForAction.days} Days</span>
                </div>
                <div className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  {selectedAppForAction.leaveType} • {selectedAppForAction.fromDate} to {selectedAppForAction.toDate}
                </div>
                <div className={`mt-2 italic p-2 rounded border ${
                  isDarkMode ? 'text-slate-300 bg-black/20 border-slate-700/60' : 'text-slate-700 bg-white border-slate-200'
                }`}>
                  &ldquo;{selectedAppForAction.reason}&rdquo;
                </div>
              </div>

              {actionType === 'APPROVE' ? (
                <div className={`p-3 rounded-xl border text-[11px] leading-relaxed ${
                  isDarkMode
                    ? 'bg-emerald-950/30 border-emerald-800/40 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}>
                  <strong>Automatic Sync Confirmation:</strong> Approving this request will immediately deduct{' '}
                  <span className="font-bold underline">{selectedAppForAction.days} days</span> from the employee&apos;s{' '}
                  <span className="font-bold">{selectedAppForAction.leaveType}</span> balance across the entire system.
                </div>
              ) : (
                <div className={`p-3 rounded-xl border text-[11px] leading-relaxed ${
                  isDarkMode
                    ? 'bg-rose-950/30 border-rose-800/40 text-rose-300'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                  <strong>Rejection Note:</strong> The leave application will be marked as REJECTED. No days will be deducted from employee balances.
                </div>
              )}

              <div>
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}>
                  HR Reviewer Remark / Notes:
                </label>
                <textarea
                  rows={2}
                  value={actionRemark}
                  onChange={(e) => setActionRemark(e.target.value)}
                  placeholder="Enter remarks for audit and employee notification..."
                  className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                    isDarkMode
                      ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500'
                      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                  }`}
                />
              </div>
            </div>

            <div className={`flex items-center justify-end space-x-2 pt-3 border-t ${
              isDarkMode ? 'border-slate-700/50' : 'border-slate-200'
            }`}>
              <button
                type="button"
                onClick={() => setSelectedAppForAction(null)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  isDarkMode ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className={`px-4 py-2 rounded-xl text-xs font-bold text-white shadow-md cursor-pointer transition ${
                  actionType === 'APPROVE'
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                {actionType === 'APPROVE' ? 'Confirm Approval & Deduct' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
