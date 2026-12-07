import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  User,
  DollarSign,
  FileText,
  Calendar,
  Clock,
  Palmtree as Tree,
  Shield,
  HeartPulse,
  Bot,
  Bell,
  BookOpen,
  Settings,
  LogOut,
  ChevronRight,
  Eye,
  EyeOff,
  Printer,
  Download,
  Send,
  Plus,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
  MapPin,
  Building2,
  ShieldCheck,
  CreditCard,
  Briefcase,
  Layers,
  ArrowRight,
  ArrowLeft,
  X,
  Search,
  Sun,
  Moon,
} from 'lucide-react';
import { useRedTheme } from '../context/RedThemeContext';
import { MasterPayrollRow, PFConfig } from '../types/payroll';
import { AuthSession, EmployeeProfile, HRTicket, LeaveApplication } from '../types/auth';
import { createProfileFromPayrollRow, numberToIndianWords } from '../utils/employeePortalUtils';
import { downloadCSV } from '../utils/exportUtils';
import { CompanyHRConfig } from '../utils/dashboardDiscrepancyEngine';
import { EmployeeCTCView } from './EmployeeCTCView';
import { RegularizationRequest } from '../types/timeManagement';
import { SAMPLE_REGULARIZATIONS } from '../data/sampleTimeManagementData';
import {
  getEmployeeLeaveBalances,
  getLeaveApplications,
  applyForLeave,
  cancelLeaveApplication,
  subscribeToLeaveUpdates,
  calculateLeaveDays,
} from '../utils/leaveStorage';
import {
  isAuthSessionRemembered,
  loadAuthSession,
  saveAuthSession,
} from '../utils/authSessionStorage';

export type EmployeeNavTab =
  | 'home'
  | 'profile'
  | 'salary'
  | 'ctc-statement'
  | 'payslips'
  | 'attendance'
  | 'attendance-regularization'
  | 'leave'
  | 'pf'
  | 'esi'
  | 'ask-hr'
  | 'notifications'
  | 'policies'
  | 'settings';

interface EmployeePortalViewProps {
  session: AuthSession;
  allPayrollRows: MasterPayrollRow[];
  currentMonth: string;
  companyConfig?: CompanyHRConfig;
  pfConfig?: PFConfig;
  onLogout: () => void;
  onSwitchToAdmin?: () => void;
  canSwitchCandidate?: boolean;
}

interface ChatMessage {
  id: string;
  sender: 'AI' | 'USER';
  text: string;
  timestamp: string;
  citedPolicy?: string;
}

export const EmployeePortalView: React.FC<EmployeePortalViewProps> = ({
  session,
  allPayrollRows,
  currentMonth,
  companyConfig,
  pfConfig,
  onLogout,
  onSwitchToAdmin,
  canSwitchCandidate = false,
}) => {
  const { isDarkMode, toggleDarkMode } = useRedTheme();
  const [activeTab, setActiveTab] = useState<EmployeeNavTab>('home');
  const [showMaskedBank, setShowMaskedBank] = useState(false);
  const [showMaskedPan, setShowMaskedPan] = useState(false);

  // Selected Month for Payslip / Attendance History
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [selectedFY, setSelectedFY] = useState<string>('FY 2026-27');

  // Modals
  const [isApplyLeaveOpen, setIsApplyLeaveOpen] = useState(false);
  const [isApplyLeaveDropdownOpen, setIsApplyLeaveDropdownOpen] = useState(false);
  const [isCreateTicketOpen, setIsCreateTicketOpen] = useState(false);
  const [isPrintPayslipOpen, setIsPrintPayslipOpen] = useState(false);
  const [payslipTheme, setPayslipTheme] = useState<'corporate' | 'modern' | 'statutory'>('corporate');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [wishModalPerson, setWishModalPerson] = useState<{ name: string; role: string; type: 'birthday' | 'anniversary' | 'joinee'; avatarBg: string } | null>(null);
  const [customWishText, setCustomWishText] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const [regularizationRequests, setRegularizationRequests] = useState<RegularizationRequest[]>(SAMPLE_REGULARIZATIONS);
  const [isRegModalOpen, setIsRegModalOpen] = useState(false);
  const [regAttendanceDate, setRegAttendanceDate] = useState('2026-10-12');
  const [regType, setRegType] = useState<RegularizationRequest['regularizationType']>('MISSED_FINAL_OUT');
  const [regRequestedCorrection, setRegRequestedCorrection] = useState('');
  const [regReason, setRegReason] = useState('');
  const [regAttachment, setRegAttachment] = useState('');

  const handleCreateRegularization = (e: React.FormEvent) => {
    e.preventDefault();
    const newReq: RegularizationRequest = {
      id: `REG-${Date.now()}`,
      employeeCode: profile.employeeCode || 'EMP-101',
      employeeName: profile.name || 'Employee',
      department: profile.department || 'Engineering',
      attendanceDate: regAttendanceDate,
      regularizationType: regType,
      originalPunchDetails: 'First In: 09:30 AM | Final Out: MISSING',
      requestedCorrection: regRequestedCorrection,
      reason: regReason,
      attachmentName: regAttachment || undefined,
      submissionDate: new Date().toLocaleString(),
      status: 'PENDING_MANAGER',
    };
    setRegularizationRequests([newReq, ...regularizationRequests]);
    setIsRegModalOpen(false);
    setRegRequestedCorrection('');
    setRegReason('');
    setRegAttachment('');
    showToast('Attendance Regularization request submitted successfully for manager review.');
  };

  const handleUpdateRegStatus = (id: string, status: 'APPROVED' | 'REJECTED' | 'RETURNED') => {
    setRegularizationRequests((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              status,
              approverName: profile.reportingManager || 'Manager',
              approvalTimestamp: new Date().toLocaleString(),
              managerRemarks: status === 'APPROVED' ? 'Approved after attendance log verification.' : 'Returned / Rejected for review.',
            }
          : r
      )
    );
    showToast(`Request ${status.toLowerCase()} successfully.`);
  };

  // Active Candidate Selection State (Admins only when previewing ESS; locked to session for Employees)
  const [activeEmployeeCode, setActiveEmployeeCode] = useState<string>(() => {
    return session?.employeeCode || session?.employeeProfile?.employeeCode || allPayrollRows[0]?.Employee_Code || 'EMP1001';
  });

  // Keep activeEmployeeCode strictly aligned when session changes
  useEffect(() => {
    if (session?.employeeCode && session.employeeCode !== activeEmployeeCode) {
      setActiveEmployeeCode(session.employeeCode);
    }
  }, [session?.employeeCode]);

  const effectiveEmployeeCode = canSwitchCandidate
    ? activeEmployeeCode
    : session?.employeeCode || session?.employeeProfile?.employeeCode || activeEmployeeCode;

  // Resolve Active Payroll Row for logged-in employee (Strict Data Isolation)
  const matchedRow = useMemo(() => {
    const code = String(effectiveEmployeeCode || '').trim().toLowerCase();
    const found = allPayrollRows.find((r) => {
      const rCode = String(r?.Employee_Code || '').trim().toLowerCase();
      return rCode === code;
    });
    return found || allPayrollRows[0] || ({} as MasterPayrollRow);
  }, [allPayrollRows, effectiveEmployeeCode]);

  // Resolve Profile directly from matched row to guarantee 100% data fidelity for logged-in employee
  const profile: EmployeeProfile = useMemo(() => {
    if (matchedRow?.Employee_Code) {
      return createProfileFromPayrollRow(matchedRow);
    }
    return session?.employeeProfile || createProfileFromPayrollRow(matchedRow);
  }, [matchedRow, session?.employeeProfile]);

  const handleSwitchCandidate = (newCode: string) => {
    if (!canSwitchCandidate) return;
    setActiveEmployeeCode(newCode);
    const targetRow = allPayrollRows.find((r) => r.Employee_Code === newCode) || allPayrollRows[0];
    const newProfile = createProfileFromPayrollRow(targetRow);
    try {
      const prevSession = loadAuthSession() || ({} as AuthSession);
      const updatedSession: AuthSession = {
        ...prevSession,
        employeeCode: newProfile.employeeCode,
        displayName: prevSession.userType === 'ADMIN' ? prevSession.displayName : newProfile.name,
        email: prevSession.userType === 'ADMIN' ? prevSession.email : newProfile.email,
        department: newProfile.department || targetRow.Department,
        designation: newProfile.designation || targetRow.Designation,
        employeeProfile: newProfile,
        loginTime: prevSession.loginTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      saveAuthSession(updatedSession, isAuthSessionRemembered());
    } catch (e) {
      // ignore
    }
    showToast(`Switched preview to ${newProfile.name} (${newProfile.employeeCode})`);
  };

  // Salary calculations
  const basic = Number(matchedRow.BASIC_SALARY) || Math.round(Number(matchedRow.Gross_Salary || 50000) * 0.5);
  const hra = Number(matchedRow.HOUSE_RENT_ALLOWANCE) || Math.round(basic * 0.5);
  const conveyance = Number(matchedRow.CONVEYANCE_ALLOWANCE) || 3000;
  const allowances = Number(matchedRow.OTHER_ALLOWANCE) || Math.max(0, Number(matchedRow.Gross_Salary || 0) - basic - hra - conveyance);
  const incentives = 0;
  const arrears = 0;
  const otherEarnings = 0;
  const grossSalary = Number(matchedRow.Gross_Salary) || (basic + hra + conveyance + allowances);

  // Statutory PF Threshold Limit: Enhanced to ₹25,000 under Code on Social Security 2026 (New Labour Code)
  const pfWageCeiling = pfConfig?.statutoryWageCeiling || companyConfig?.pfStatutoryWageCeiling || 25000;
  const applicablePfWage = Math.min(basic, pfWageCeiling);
  const statutoryPf = Math.round(applicablePfWage * 0.12);

  // If matchedRow.PF_ded is explicitly set and not the legacy 1800 from 15k limit, respect it; otherwise use updated 25k limit
  const pfDeduction = (Number(matchedRow.PF_ded) && Number(matchedRow.PF_ded) !== 1800)
    ? Number(matchedRow.PF_ded)
    : statutoryPf;

  const employerEpfShare = Math.round(pfDeduction * (3.67 / 12));
  const employerEpsShare = pfDeduction - employerEpfShare;
  const totalPfContribution = pfDeduction + employerEpfShare + employerEpsShare;

  const esiDeduction = Number(matchedRow.ESI_ded) || (grossSalary <= 21000 ? Math.round(grossSalary * 0.0075) : 0);
  const ptDeduction = Number(matchedRow.PT_ded) || 200;
  const tdsDeduction = Number(matchedRow.TDS_ded) || 0;
  const otherDeduction = 0;
  const totalDeductions = pfDeduction + esiDeduction + ptDeduction + tdsDeduction + otherDeduction;
  const netSalary = Math.max(0, grossSalary - totalDeductions);

  // Dynamic Greeting based on time
  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good Morning';
    if (hr < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  // Leave balances state synced with central leaveStorage
  const [leaveBalances, setLeaveBalances] = useState(() =>
    getEmployeeLeaveBalances(profile.employeeCode || 'EMP1001')
  );

  // Leave applications history synced with central leaveStorage
  const [leaveHistory, setLeaveHistory] = useState<LeaveApplication[]>(() =>
    getLeaveApplications().filter(
      (a) => !a.employeeCode || a.employeeCode === (profile.employeeCode || 'EMP1001')
    )
  );

  // Sync effect for real-time leave storage updates
  useEffect(() => {
    const syncLeaves = () => {
      const code = profile.employeeCode || 'EMP1001';
      setLeaveBalances(getEmployeeLeaveBalances(code));
      setLeaveHistory(
        getLeaveApplications().filter((a) => !a.employeeCode || a.employeeCode === code)
      );
    };
    syncLeaves();
    const unsub = subscribeToLeaveUpdates(syncLeaves);
    return () => unsub();
  }, [profile.employeeCode]);

  // Leave form state
  const [newLeaveType, setNewLeaveType] = useState<
    'Annual Leave' | 'Sick Leave' | 'Casual Leave' | 'Compensatory Off' | 'Maternity / Paternity'
  >('Casual Leave');
  const [newLeaveFrom, setNewLeaveFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [newLeaveTo, setNewLeaveTo] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [newLeaveReason, setNewLeaveReason] = useState('');

  const calculatedLeaveDays = useMemo(() => {
    return calculateLeaveDays(newLeaveFrom, newLeaveTo);
  }, [newLeaveFrom, newLeaveTo]);

  const handleApplyLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const app = applyForLeave({
      employeeCode: profile.employeeCode || 'EMP1001',
      employeeName: profile.name,
      department: profile.department,
      leaveType: newLeaveType,
      fromDate: newLeaveFrom,
      toDate: newLeaveTo,
      reason: newLeaveReason || 'Personal work',
    });
    setIsApplyLeaveOpen(false);
    setNewLeaveReason('');
    showToast(
      `Leave application submitted for ${newLeaveType} (${app.days} days). HR can approve or reject in Approvals Desk!`
    );
  };

  // HR Tickets state
  const [tickets, setTickets] = useState<HRTicket[]>([
    {
      id: 'TICK-1029',
      employee: profile.name,
      employeeId: profile.employeeCode,
      query: 'Query regarding Section 80C declaration proof submission deadline',
      category: 'Tax / TDS',
      priority: 'MEDIUM',
      date: '2026-09-18',
      status: 'RESOLVED',
      hrComments: 'Submitted proofs have been verified. Tax deduction updated for Q3.',
    },
  ]);

  const [ticketQuery, setTicketQuery] = useState('');
  const [ticketCategory, setTicketCategory] = useState<HRTicket['category']>('Salary / Payslip');
  const [ticketPriority, setTicketPriority] = useState<HRTicket['priority']>('MEDIUM');

  const handleCreateTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketQuery.trim()) return;
    const newT: HRTicket = {
      id: `TICK-${Math.floor(1000 + Math.random() * 9000)}`,
      employee: profile.name,
      employeeId: profile.employeeCode,
      query: ticketQuery,
      category: ticketCategory,
      priority: ticketPriority,
      date: new Date().toISOString().split('T')[0],
      status: 'OPEN',
    };
    setTickets((prev) => [newT, ...prev]);
    setTicketQuery('');
    setIsCreateTicketOpen(false);
    showToast(`HR Ticket #${newT.id} created. Assigned to HR Support.`);
  };

  // Web Clock state for Attendance
  const [todayClockIn, setTodayClockIn] = useState<string | null>('09:28 AM');
  const [todayClockOut, setTodayClockOut] = useState<string | null>(null);

  const handleClockAction = (type: 'IN' | 'OUT') => {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (type === 'IN') {
      setTodayClockIn(timeStr);
      showToast(`Clock-In recorded at ${timeStr}. Status: On-Time.`);
    } else {
      setTodayClockOut(timeStr);
      showToast(`Clock-Out recorded at ${timeStr}. Daily hours calculated.`);
    }
  };

  // AI HR Chatbot State (Strictly isolated to authorized employee data)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'AI-INIT',
      sender: 'AI',
      text: `Hello ${profile.name}! I am your AI HR Assistant. I can help answer questions about your ${currentMonth} salary, PF contribution, leave balance, attendance logs, and company policies. How may I help you today?`,
      timestamp: 'Just now',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === 'ask-hr') {
      chatScrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isAiTyping, activeTab]);

  const handleSendQuery = (textQuery?: string) => {
    const query = textQuery || chatInput;
    if (!query.trim()) return;

    const userMsg: ChatMessage = {
      id: `USER-${Date.now()}`,
      sender: 'USER',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setChatInput('');
    setIsAiTyping(true);

    setTimeout(() => {
      const q = query.toLowerCase();
      let response = '';
      let policy = '';

      if (q.includes('different') || q.includes('variance') || q.includes('salary different') || q.includes('why is my salary')) {
        response = `Hello ${profile.name},\n\nYour net take-home salary for ${currentMonth} is ₹${netSalary.toLocaleString('en-IN')}.\n\n• Gross Earnings: ₹${grossSalary.toLocaleString('en-IN')} (Basic: ₹${basic.toLocaleString('en-IN')}, HRA: ₹${hra.toLocaleString('en-IN')})\n• Total Deductions: ₹${totalDeductions.toLocaleString('en-IN')} (PF: ₹${pfDeduction.toLocaleString('en-IN')}, PT: ₹${ptDeduction}, TDS: ₹${tdsDeduction.toLocaleString('en-IN')})\n• Paid Days: 30 days. No Loss of Pay (LOP) was applied to your account this month.\n\nAny slight variation from previous months is typically due to TDS tax recalculation or dynamic allowance adjustments under the New Labour Code 50% basic rule.`;
        policy = 'NexGen Payroll Policy (POL-PAY-01)';
      } else if (q.includes('pf') || q.includes('provident fund') || q.includes('threshold') || q.includes('ceiling') || q.includes('epfo')) {
        response = `Under EPFO statutory guidelines and the updated Code on Social Security 2026:\n\n• Statutory Wage Ceiling: ₹25,000 per month (Enhanced from legacy ₹15,000 threshold limit).\n• Your Applicable PF Wage: ₹${applicablePfWage.toLocaleString('en-IN')} (Basic salary capped at ₹25,000 threshold limit).\n• Employee PF Deduction (12%): ₹${pfDeduction.toLocaleString('en-IN')}/month (Max ₹3,000/month vs legacy ₹1,800 under 15k limit).\n• Matching Employer Contribution (12%): ₹${pfDeduction.toLocaleString('en-IN')} (Employer EPF 3.67%: ₹${employerEpfShare.toLocaleString('en-IN')} + EPS Pension Fund 8.33%: ₹${employerEpsShare.toLocaleString('en-IN')}).\n• Total Monthly Deposit to EPFO: ₹${totalPfContribution.toLocaleString('en-IN')}.\n• Linked UAN: ${profile.uan || '100902837461'}.\n\nBoth employee and employer contributions are automatically reconciled and deposited with EPFO.`;
        policy = 'Employees Provident Funds & MP Act 1952 (Code on Social Security 2026)';
      } else if (q.includes('leave') || q.includes('balance') || q.includes('vacation')) {
        response = `Here is your current available leave balance:\n\n• Annual / Earned Leave: ${leaveBalances.annual} Days\n• Sick Leave: ${leaveBalances.sick} Days\n• Casual Leave: ${leaveBalances.casual} Days\n• Other / Special Leave: ${leaveBalances.other} Days\n\nTotal Available: ${leaveBalances.annual + leaveBalances.sick + leaveBalances.casual + leaveBalances.other} Days.\nYou can apply for leave directly using the "Apply Leave" button in your portal.`;
        policy = 'NexGen Leave & Attendance Policy (POL-HR-04)';
      } else if (q.includes('lop') || q.includes('loss of pay')) {
        response = `Your attendance record for ${currentMonth} shows 0 days of Loss of Pay (LOP). Your full 30 days of salary have been credited without attendance penalties.`;
        policy = 'Attendance & Punctuality Norms';
      } else if (q.includes('payslip') || q.includes('download')) {
        response = `You can view or download your official PDF payslip anytime by heading to the "My Payslips" or "My Salary" section on your sidebar, and clicking "Download PDF" or "Print". Payslips are permanently archived for your reference.`;
        policy = 'Employee Self-Service Guidelines';
      } else if (q.includes('notice') || q.includes('resignation')) {
        response = `According to your employment agreement as ${profile.designation} (${profile.grade || 'L3'}), the notice period is 60 calendar days upon written resignation submitted to your reporting manager (${profile.reportingManager || 'Management'}).`;
        policy = 'Terms of Employment & Separation Policy';
      } else if (q.includes('credit') || q.includes('credited') || q.includes('when')) {
        response = `Company salaries are disbursed on the final working day of each calendar month. For ${currentMonth}, salary was transmitted to your ${profile.bankName || 'bank'} account ending in ${String(profile.bankAccount).slice(-4)} on 30-Sep-2026.`;
        policy = 'Disbursement Schedule';
      } else {
        response = `Thank you for your question, ${profile.name}. Based on company records, your profile is in good standing with 100% statutory and attendance compliance. If you need dedicated personal support, you can also click "Create HR Ticket" below to reach our HR Helpdesk directly.`;
        policy = 'NexGen Employee Handbook 2026';
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `AI-${Date.now()}`,
          sender: 'AI',
          text: response,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          citedPolicy: policy,
        },
      ]);
      setIsAiTyping(false);
    }, 600);
  };

  // Masking helpers
  const maskedBankAccount = useMemo(() => {
    const acct = String(profile.bankAccount || '5010049281726');
    if (showMaskedBank) return acct;
    return 'XXXX XXXX ' + acct.slice(-4);
  }, [profile.bankAccount, showMaskedBank]);

  const maskedPan = useMemo(() => {
    const pan = String(profile.pan || 'ABCDE1234F');
    if (showMaskedPan) return pan;
    if (pan.length >= 10) {
      return pan.slice(0, 5) + 'XXXX' + pan.slice(-1);
    }
    return 'XXXXX1234X';
  }, [profile.pan, showMaskedPan]);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center space-x-2 text-xs font-semibold animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <header className={`sticky top-0 z-40 px-4 sm:px-6 py-3 border-b transition-colors duration-200 ${
        isDarkMode
          ? 'bg-slate-900 text-white border-slate-800'
          : 'bg-white text-slate-900 border-slate-200 shadow-2xs'
      }`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-teal-500 flex items-center justify-center font-extrabold text-white text-xs tracking-wider shadow-sm">
              ESS
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className={`font-bold text-sm tracking-wide flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  <span>EMPLOYEE</span>
                  <span>PORTAL</span>
                </span>
                <span className={`text-[10px] border px-2 py-0.5 rounded-full font-mono font-bold ${
                  isDarkMode
                    ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                }`}>
                  {profile.employeeCode}
                </span>
              </div>
              <p className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Employee Self Service • {profile.name} • {profile.company}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-xs">
            {/* Employee Switcher only shown for Admin preview mode; strictly hidden for Employees */}
            {canSwitchCandidate && allPayrollRows.length > 0 ? (
              <div className={`flex items-center space-x-1.5 border rounded-xl px-2.5 py-1.5 text-xs transition ${
                isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-750 border-slate-700'
                  : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
              }`}>
                <User className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span className={`text-[11px] font-medium hidden lg:inline ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Preview Employee:</span>
                <select
                  aria-label="Preview Employee Profile"
                  value={effectiveEmployeeCode}
                  onChange={(e) => handleSwitchCandidate(e.target.value)}
                  className={`bg-transparent font-bold text-xs focus:outline-none cursor-pointer pr-1 max-w-[130px] sm:max-w-[170px] truncate ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {allPayrollRows.map((r) => (
                    <option key={r.Employee_Code} value={r.Employee_Code} className={isDarkMode ? 'bg-slate-900 text-white font-medium' : 'bg-white text-slate-900 font-medium'}>
                      {r.Employee_Code} — {r.Employee_Name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className={`hidden sm:flex items-center space-x-1.5 border rounded-xl px-2.5 py-1.5 text-xs ${
                isDarkMode
                  ? 'bg-slate-800/80 border-slate-700 text-slate-200'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}>
                <User className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                <span className="font-semibold truncate max-w-[170px]">{profile.name}</span>
                <span className={`text-[10px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>({profile.employeeCode})</span>
              </div>
            )}

            <button
              type="button"
              onClick={toggleDarkMode}
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className={`p-1.5 rounded-lg border transition cursor-pointer flex items-center justify-center mr-1 ${
                isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border-slate-200'
              }`}
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>
            {onSwitchToAdmin && (
              <button
                type="button"
                onClick={onSwitchToAdmin}
                className={`hidden sm:flex items-center px-3 py-1.5 rounded-lg border transition cursor-pointer font-medium ${
                  isDarkMode
                    ? 'bg-slate-800 hover:bg-slate-700 text-indigo-300 border-slate-700'
                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 mr-1 text-indigo-500" />
                <span>HR / Admin Console</span>
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              className={`flex items-center px-3 py-1.5 rounded-lg border transition cursor-pointer font-medium ${
                isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-700 text-rose-300 border-slate-700'
                  : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
              }`}
            >
              <LogOut className="w-3.5 h-3.5 mr-1 text-rose-500" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Layout with Sidebar & Content */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1 flex flex-col md:flex-row gap-6">
        {/* SIDEBAR NAVIGATION (Section 7) */}
        <aside className="w-full md:w-64 shrink-0">
          <div className={`rounded-2xl border p-4 shadow-sm sticky top-20 transition-colors ${
            isDarkMode ? 'bg-[#0F172A] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            {/* Employee User Card */}
            <div className={`pb-3 mb-3 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-600 via-blue-600 to-teal-500 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                  {profile.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className={`font-bold text-xs truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{profile.name}</h3>
                  <p className={`text-[11px] truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>{profile.designation}</p>
                  <span className={`inline-block text-[10px] font-mono px-1.5 py-0.2 rounded mt-0.5 ${
                    isDarkMode ? 'text-sky-300 bg-sky-500/15 border border-sky-500/30' : 'text-indigo-600 bg-indigo-50'
                  }`}>
                    {profile.employeeCode}
                  </span>
                </div>
              </div>

              {/* Admin Preview Switcher in Sidebar (Hidden for Employees) */}
              {canSwitchCandidate && allPayrollRows.length > 1 && (
                <div className={`mt-3 pt-2.5 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Preview Employee
                    </span>
                    <span className={`text-[9.5px] font-mono px-1 rounded ${
                      isDarkMode ? 'text-sky-300 bg-sky-500/15' : 'text-indigo-600 bg-indigo-50'
                    }`}>
                      {allPayrollRows.length} total
                    </span>
                  </div>
                  <select
                    aria-label="Preview Employee from Sidebar"
                    value={effectiveEmployeeCode}
                    onChange={(e) => handleSwitchCandidate(e.target.value)}
                    className={`w-full border rounded-lg px-2 py-1.5 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer ${
                      isDarkMode
                        ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                    }`}
                  >
                    {allPayrollRows.map((r) => (
                      <option key={r.Employee_Code} value={r.Employee_Code} className={isDarkMode ? 'bg-slate-900 text-white' : ''}>
                        {r.Employee_Code} — {r.Employee_Name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Navigation Menu */}
            <nav className="space-y-1">
              {[
                { id: 'home', label: 'Home', icon: <Building2 className="w-4 h-4" /> },
                { id: 'profile', label: 'My Profile', icon: <User className="w-4 h-4" /> },
                { id: 'salary', label: 'My Salary', icon: <DollarSign className="w-4 h-4" /> },
                { id: 'ctc-statement', label: 'My CTC Statement', icon: <Briefcase className="w-4 h-4 text-emerald-600" /> },
                { id: 'payslips', label: 'My Payslips', icon: <FileText className="w-4 h-4" /> },
                { id: 'attendance', label: 'My Attendance', icon: <Clock className="w-4 h-4" /> },
                { id: 'attendance-regularization', label: 'Attendance Regularization', icon: <CheckCircle2 className="w-4 h-4 text-purple-600" /> },
                { id: 'leave', label: 'My Leave', icon: <Tree className="w-4 h-4" /> },
                { id: 'pf', label: 'My PF', icon: <Shield className="w-4 h-4" /> },
                { id: 'esi', label: 'My ESI', icon: <HeartPulse className="w-4 h-4" /> },
                { id: 'ask-hr', label: 'Ask HR (AI)', icon: <Bot className="w-4 h-4 text-indigo-600" /> },
                { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
                { id: 'policies', label: 'HR Policies', icon: <BookOpen className="w-4 h-4" /> },
                { id: 'settings', label: 'My Settings', icon: <Settings className="w-4 h-4" /> },
              ].map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id as EmployeeNavTab)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-500'
                        : isDarkMode
                          ? 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <span className={isActive ? 'text-white' : isDarkMode ? 'text-slate-400' : 'text-slate-500'}>{item.icon}</span>
                      <span>{item.label}</span>
                    </div>
                    {isActive && <ChevronRight className="w-3.5 h-3.5 text-white/70" />}
                  </button>
                );
              })}

              <div className={`pt-2 mt-2 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                <button
                  type="button"
                  onClick={onLogout}
                  className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    isDarkMode ? 'text-rose-400 hover:bg-rose-950/40' : 'text-rose-600 hover:bg-rose-50'
                  }`}
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </nav>
          </div>
        </aside>

        {/* MAIN BODY AREA */}
        <main className="flex-1 min-w-0">
          {/* TAB 1: HOME (Section 5 & 6) */}
          {activeTab === 'home' && (
            <div className="space-y-6">
              {/* Welcome Banner */}
              <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-indigo-800 text-white rounded-3xl p-6 sm:p-8 shadow-lg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs uppercase font-bold tracking-wider text-indigo-200">
                      EMPLOYEE SELF-SERVICE
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 tracking-tight">
                      {greeting}, {profile.name}
                    </h1>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-xs text-indigo-100">
                      <span><strong>ID:</strong> {profile.employeeCode}</span>
                      <span>•</span>
                      <span><strong>Department:</strong> {profile.department}</span>
                      <span>•</span>
                      <span><strong>Designation:</strong> {profile.designation}</span>
                      <span>•</span>
                      <span><strong>Location:</strong> {profile.location}</span>
                    </div>
                  </div>

                  <div className="bg-white/10 backdrop-blur-sm border border-white/20 p-3.5 rounded-2xl shrink-0 text-center">
                    <div className="text-[11px] text-indigo-200">Current Pay Cycle</div>
                    <div className="text-base font-bold text-white mt-0.5">{currentMonth}</div>
                    <div className="text-[10px] text-emerald-300 font-semibold mt-0.5">● Disbursed</div>
                  </div>
                </div>
              </div>

              {/* 6 EMPLOYEE DASHBOARD CARDS (Section 6) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* 1. MY SALARY */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">💰 My Salary</span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        {currentMonth}
                      </span>
                    </div>
                    <div className="text-2xl font-black text-slate-900">
                      ₹{netSalary.toLocaleString('en-IN')}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Current month net take-home salary after PF, PT &amp; TDS deductions.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('payslips')}
                    className="mt-4 w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold py-2 rounded-xl text-xs transition flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <span>View Payslip</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 2. MY ATTENDANCE */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">📅 My Attendance</span>
                      <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full">
                        30 Paid Days
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 text-center py-1">
                      <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                        <div className="text-[10px] text-slate-400 font-bold">Present</div>
                        <div className="text-sm font-black text-emerald-600">22</div>
                      </div>
                      <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                        <div className="text-[10px] text-slate-400 font-bold">Leave</div>
                        <div className="text-sm font-black text-indigo-600">1</div>
                      </div>
                      <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                        <div className="text-[10px] text-slate-400 font-bold">LOP</div>
                        <div className="text-sm font-black text-slate-700">0</div>
                      </div>
                      <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                        <div className="text-[10px] text-slate-400 font-bold">Days</div>
                        <div className="text-sm font-black text-slate-900">30</div>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                      Zero LOP recorded. Attendance status: 100% compliant.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('attendance')}
                    className="mt-4 w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2 rounded-xl text-xs transition flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <span>View Attendance</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 3. MY LEAVE */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">🌴 My Leave</span>
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                        Active Balance
                      </span>
                    </div>
                    <div className="text-2xl font-black text-slate-900">
                      {leaveBalances.annual + leaveBalances.sick + leaveBalances.casual + leaveBalances.other}{' '}
                      <span className="text-xs font-normal text-slate-500">Days Available</span>
                    </div>
                    <div className="flex items-center space-x-2 text-[11px] text-slate-500 mt-1">
                      <span>Annual: <strong>{leaveBalances.annual}</strong></span>
                      <span>•</span>
                      <span>Sick: <strong>{leaveBalances.sick}</strong></span>
                      <span>•</span>
                      <span>Casual: <strong>{leaveBalances.casual}</strong></span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('leave');
                      setIsApplyLeaveOpen(true);
                    }}
                    className="mt-4 w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold py-2 rounded-xl text-xs transition flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 mr-0.5" />
                    <span>Apply Leave</span>
                  </button>
                </div>

                {/* 4. MY PF */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">🏦 My PF</span>
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                        ₹25K Limit Active
                      </span>
                    </div>
                    <div className="text-2xl font-black text-slate-900">
                      ₹{pfDeduction.toLocaleString('en-IN')}{' '}
                      <span className="text-xs font-normal text-slate-500">/ month</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      12% calculated on ₹{applicablePfWage.toLocaleString('en-IN')} PF wage base (₹25,000 statutory limit). Equal 12% employer match.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('pf')}
                    className="mt-4 w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2 rounded-xl text-xs transition flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <span>View PF Statement</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 5. MY ESI */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">🏥 My ESI</span>
                      <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                        {grossSalary <= 21000 ? 'Covered' : 'Exempt'}
                      </span>
                    </div>
                    <div className="text-2xl font-black text-slate-900">
                      {grossSalary <= 21000 ? `₹${esiDeduction.toLocaleString('en-IN')}` : 'Exempt'}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {grossSalary <= 21000
                        ? 'ESIC medical & maternity benefits active.'
                        : 'Exempt from ESIC due to gross wage > ₹21,000 threshold.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('esi')}
                    className="mt-4 w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2 rounded-xl text-xs transition flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <span>View ESI Details</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 6. ASK HR */}
                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-900 dark:text-indigo-200 flex items-center">
                        <Bot className="w-3.5 h-3.5 mr-1 text-indigo-600 dark:text-indigo-400" />
                        🤖 Ask HR Mitra
                      </span>
                      <span className="text-[10px] font-bold text-indigo-700 bg-white dark:bg-slate-800 dark:text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-700">
                        AI Powered
                      </span>
                    </div>
                    <div className="text-base font-bold text-slate-900 dark:text-white">
                      Have a question?
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      Ask about your salary breakdown, PF deduction, notice period, or leave entitlement.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ask-hr')}
                    className="mt-4 w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 rounded-xl text-xs transition flex items-center justify-center space-x-1 shadow-sm cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 mr-1 text-amber-300" />
                    <span>Ask HR Assistant</span>
                  </button>
                </div>
              </div>

              {/* Quick Today's Web Clock Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">Today's Web Clock Attendance</h3>
                    <p className="text-xs text-slate-500">
                      Clock-In: <strong>{todayClockIn || 'Not Clocked In'}</strong> • Clock-Out: <strong>{todayClockOut || '--'}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => handleClockAction('IN')}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs transition active:scale-95 cursor-pointer"
                  >
                    Clock In
                  </button>
                  <button
                    type="button"
                    onClick={() => handleClockAction('OUT')}
                    className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs transition active:scale-95 cursor-pointer"
                  >
                    Clock Out
                  </button>
                </div>
              </div>

              {/* Celebrations & Wishes Widget */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center space-x-2">
                    <span className="text-base">🎉</span>
                    <h3 className="text-sm font-bold text-slate-900">Colleague Celebrations, Birthdays &amp; New Joinees</h3>
                  </div>
                  <span className="text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full font-bold border border-amber-200">
                    Send Joyful Wishes
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Birthday Card */}
                  <div className="p-3.5 bg-gradient-to-br from-pink-50 to-rose-50 dark:from-pink-950/30 dark:to-rose-950/30 rounded-xl border border-pink-200 dark:border-pink-900/50 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-pink-700 bg-pink-100 dark:bg-pink-950/60 dark:text-pink-300 px-2 py-0.5 rounded-full uppercase">🎂 Birthday Today</span>
                        <span className="text-xs">🎈</span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white mt-1">Priya Nair</h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">Payroll Specialist • Finance</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setWishModalPerson({
                          name: 'Priya Nair',
                          role: 'Payroll Specialist',
                          type: 'birthday',
                          avatarBg: 'bg-pink-600',
                        });
                        setCustomWishText('Happy Birthday, Priya! Wishing you a wonderful year ahead filled with joy and success! 🎂✨');
                      }}
                      className="mt-3 w-full bg-pink-600 hover:bg-pink-500 text-white font-bold py-1.5 rounded-lg text-[11px] transition cursor-pointer shadow-xs flex items-center justify-center space-x-1"
                    >
                      <span>🎉 Send Birthday Wish</span>
                    </button>
                  </div>

                  {/* Work Anniversary Card */}
                  <div className="p-3.5 bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-amber-950/30 dark:to-yellow-950/30 rounded-xl border border-amber-200 dark:border-amber-900/50 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 px-2 py-0.5 rounded-full uppercase">⭐ Work Anniversary</span>
                        <span className="text-xs">🏆</span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white mt-1">Rahul Sharma</h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">Senior Goldsmith • 3 Years</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setWishModalPerson({
                          name: 'Rahul Sharma',
                          role: 'Senior Goldsmith (3 Years)',
                          type: 'anniversary',
                          avatarBg: 'bg-amber-600',
                        });
                        setCustomWishText('Happy 3rd Work Anniversary, Rahul! Thank you for your exceptional craftsmanship and dedication! 🌟');
                      }}
                      className="mt-3 w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-1.5 rounded-lg text-[11px] transition cursor-pointer shadow-xs flex items-center justify-center space-x-1"
                    >
                      <span>🥂 Send Anniversary Cheers</span>
                    </button>
                  </div>

                  {/* New Joinee Card */}
                  <div className="p-3.5 bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-950/30 dark:to-blue-950/30 rounded-xl border border-indigo-200 dark:border-indigo-900/50 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-indigo-800 bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 px-2 py-0.5 rounded-full uppercase">👋 New Joinee</span>
                        <span className="text-xs">🚀</span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white mt-1">Ananya Gupta</h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">Senior Software Engineer</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setWishModalPerson({
                          name: 'Ananya Gupta',
                          role: 'Senior Software Engineer',
                          type: 'joinee',
                          avatarBg: 'bg-indigo-600',
                        });
                        setCustomWishText('Welcome to the NexGen Technologies family, Ananya! We are thrilled to have you onboard! 🚀');
                      }}
                      className="mt-3 w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-1.5 rounded-lg text-[11px] transition cursor-pointer shadow-xs flex items-center justify-center space-x-1"
                    >
                      <span>👋 Welcome to Team</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MY PROFILE (Section 8) */}
          {activeTab === 'profile' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">My Employee Profile</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Official employee master record. Sensitive identification numbers are masked.
                  </p>
                </div>
                <span className="text-xs bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full font-bold">
                  {profile.employmentStatus || 'Confirmed / Active'}
                </span>
              </div>

              {/* 1. Personal Information */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-3 flex items-center">
                  <User className="w-3.5 h-3.5 mr-1.5" />
                  Personal Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Employee Name</span>
                    <strong className="text-slate-900 text-sm">{profile.name}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Employee ID</span>
                    <strong className="text-slate-900 font-mono text-sm">{profile.employeeCode}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Date of Birth</span>
                    <strong className="text-slate-900">{profile.dob}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Gender</span>
                    <strong className="text-slate-900">{profile.gender || 'Not specified'}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Contact Phone</span>
                    <strong className="text-slate-900">{profile.phone || '+91 98765 43210'}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Official Work Email</span>
                    <strong className="text-slate-900 truncate block">{profile.email}</strong>
                  </div>
                </div>
              </div>

              {/* 2. Employment Information */}
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-3 flex items-center">
                  <Briefcase className="w-3.5 h-3.5 mr-1.5" />
                  Employment Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Date of Joining</span>
                    <strong className="text-slate-900">{profile.doj}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Department</span>
                    <strong className="text-slate-900">{profile.department}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Designation</span>
                    <strong className="text-slate-900">{profile.designation}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Job Grade</span>
                    <strong className="text-slate-900">{profile.grade || 'L3 - Senior Professional'}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Work Location</span>
                    <strong className="text-slate-900">{profile.location}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Reporting Manager</span>
                    <strong className="text-slate-900">{profile.reportingManager || 'Vikram Malhotra'}</strong>
                  </div>
                </div>
              </div>

              {/* 3. Statutory Information */}
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-3 flex items-center">
                  <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
                  Statutory Compliance Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 relative">
                    <span className="text-slate-400 block text-[11px]">Permanent Account Number (PAN)</span>
                    <div className="flex items-center justify-between mt-1">
                      <strong className="text-slate-900 font-mono">{maskedPan}</strong>
                      <button
                        type="button"
                        onClick={() => setShowMaskedPan(!showMaskedPan)}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showMaskedPan ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Universal Account Number (UAN)</span>
                    <strong className="text-slate-900 font-mono mt-1 block">{profile.uan || '100902837461'}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">ESIC Insurance Number</span>
                    <strong className="text-slate-900 font-mono mt-1 block">{profile.esicNo || 'Exempt (> ₹21,000)'}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Professional Tax (PT) State</span>
                    <strong className="text-slate-900 mt-1 block">{profile.ptState || 'Karnataka'}</strong>
                  </div>
                </div>
              </div>

              {/* 4. Bank Information */}
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-3 flex items-center">
                  <CreditCard className="w-3.5 h-3.5 mr-1.5" />
                  Salary Bank Account (Direct Credit)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Bank Name</span>
                    <strong className="text-slate-900 text-sm mt-0.5 block">{profile.bankName || 'HDFC Bank Ltd'}</strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Account Number</span>
                    <div className="flex items-center justify-between mt-1">
                      <strong className="text-slate-900 font-mono text-sm">{maskedBankAccount}</strong>
                      <button
                        type="button"
                        onClick={() => setShowMaskedBank(!showMaskedBank)}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showMaskedBank ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">IFSC Code</span>
                    <strong className="text-slate-900 font-mono text-sm mt-0.5 block">{profile.ifsc || 'HDFC0000240'}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MY SALARY (Section 9) */}
          {activeTab === 'salary' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">My Salary Breakdown</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Itemized earnings and statutory deductions for {currentMonth}.
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsPrintPayslipOpen(true)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs flex items-center space-x-1.5 shadow-sm transition active:scale-95 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>VIEW PAYSLIP</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPrintPayslipOpen(true);
                      setTimeout(() => window.print(), 300);
                    }}
                    className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs flex items-center space-x-1.5 transition active:scale-95 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>DOWNLOAD PAYSLIP</span>
                  </button>
                </div>
              </div>

              {/* 3 Top Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">Gross Salary</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">₹{grossSalary.toLocaleString('en-IN')}</div>
                  <div className="text-[11px] text-slate-400 mt-1">Total Monthly Earnings</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">Total Deductions</div>
                  <div className="text-2xl font-black text-rose-600 mt-1">₹{totalDeductions.toLocaleString('en-IN')}</div>
                  <div className="text-[11px] text-slate-400 mt-1">PF, ESI, PT &amp; TDS</div>
                </div>
                <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-200">
                  <div className="text-xs text-indigo-700 font-semibold">Net Disbursable Salary</div>
                  <div className="text-2xl font-black text-indigo-900 mt-1">₹{netSalary.toLocaleString('en-IN')}</div>
                  <div className="text-[11px] text-indigo-600 mt-1">Direct Bank Credit</div>
                </div>
              </div>

              {/* Side-by-Side Earnings and Deductions Tables */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {/* Earnings Table */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 font-bold text-xs text-slate-800 flex justify-between">
                    <span>Earnings Component</span>
                    <span>Amount (₹)</span>
                  </div>
                  <table className="w-full text-xs">
                    <tbody className="divide-y divide-slate-100">
                      <tr><td className="py-2.5 px-4 text-slate-600">Basic Salary</td><td className="py-2.5 px-4 text-right font-medium text-slate-900">{basic.toLocaleString('en-IN')}</td></tr>
                      <tr><td className="py-2.5 px-4 text-slate-600">House Rent Allowance (HRA)</td><td className="py-2.5 px-4 text-right font-medium text-slate-900">{hra.toLocaleString('en-IN')}</td></tr>
                      <tr><td className="py-2.5 px-4 text-slate-600">Conveyance Allowance</td><td className="py-2.5 px-4 text-right font-medium text-slate-900">{conveyance.toLocaleString('en-IN')}</td></tr>
                      <tr><td className="py-2.5 px-4 text-slate-600">Special / Other Allowances</td><td className="py-2.5 px-4 text-right font-medium text-slate-900">{allowances.toLocaleString('en-IN')}</td></tr>
                      <tr><td className="py-2.5 px-4 text-slate-600">Incentives / Performance Bonus</td><td className="py-2.5 px-4 text-right font-medium text-slate-900">{incentives}</td></tr>
                      <tr><td className="py-2.5 px-4 text-slate-600">Arrears</td><td className="py-2.5 px-4 text-right font-medium text-slate-900">{arrears}</td></tr>
                      <tr><td className="py-2.5 px-4 text-slate-600">Other Earnings</td><td className="py-2.5 px-4 text-right font-medium text-slate-900">{otherEarnings}</td></tr>
                    </tbody>
                    <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900">
                      <tr><td className="py-3 px-4">Gross Salary</td><td className="py-3 px-4 text-right text-emerald-700">₹{grossSalary.toLocaleString('en-IN')}</td></tr>
                    </tfoot>
                  </table>
                </div>

                {/* Deductions Table */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 font-bold text-xs text-slate-800 flex justify-between">
                    <span>Deduction Component</span>
                    <span>Amount (₹)</span>
                  </div>
                  <table className="w-full text-xs">
                    <tbody className="divide-y divide-slate-100">
                      <tr><td className="py-2.5 px-4 text-slate-600">Provident Fund (PF Employee 12%)</td><td className="py-2.5 px-4 text-right font-medium text-slate-900">{pfDeduction.toLocaleString('en-IN')}</td></tr>
                      <tr><td className="py-2.5 px-4 text-slate-600">Employee State Insurance (ESI 0.75%)</td><td className="py-2.5 px-4 text-right font-medium text-slate-900">{esiDeduction.toLocaleString('en-IN')}</td></tr>
                      <tr><td className="py-2.5 px-4 text-slate-600">Professional Tax (PT)</td><td className="py-2.5 px-4 text-right font-medium text-slate-900">{ptDeduction.toLocaleString('en-IN')}</td></tr>
                      <tr><td className="py-2.5 px-4 text-slate-600">Income Tax (TDS Section 192)</td><td className="py-2.5 px-4 text-right font-medium text-slate-900">{tdsDeduction.toLocaleString('en-IN')}</td></tr>
                      <tr><td className="py-2.5 px-4 text-slate-600">Other Deduction</td><td className="py-2.5 px-4 text-right font-medium text-slate-900">{otherDeduction}</td></tr>
                      <tr className="invisible"><td className="py-2.5 px-4">-</td><td className="py-2.5 px-4">-</td></tr>
                      <tr className="invisible"><td className="py-2.5 px-4">-</td><td className="py-2.5 px-4">-</td></tr>
                    </tbody>
                    <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900">
                      <tr><td className="py-3 px-4">Total Deduction</td><td className="py-3 px-4 text-right text-rose-700">₹{totalDeductions.toLocaleString('en-IN')}</td></tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Net Payout Callout */}
              <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-emerald-100 uppercase tracking-wider">NET DISBURSABLE SALARY</div>
                  <div className="text-3xl font-black mt-1">₹{netSalary.toLocaleString('en-IN')}</div>
                  <div className="text-xs text-emerald-100 mt-1">
                    {numberToIndianWords(netSalary)}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsPrintPayslipOpen(true)}
                    className="bg-white text-emerald-900 hover:bg-emerald-50 font-bold px-4 py-2 rounded-xl text-xs transition shadow-sm cursor-pointer"
                  >
                    View Official Payslip
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB: MY CTC STATEMENT (Cost to Company) */}
          {activeTab === 'ctc-statement' && (
            <EmployeeCTCView
              session={{
                ...session,
                employeeCode: profile.employeeCode,
                displayName: profile.name,
                employeeProfile: profile,
              }}
              allPayrollRows={canSwitchCandidate ? allPayrollRows : matchedRow?.Employee_Code ? [matchedRow] : allPayrollRows}
              currentMonth={currentMonth}
              companyConfig={companyConfig}
              pfConfig={pfConfig}
              onBack={() => setActiveTab('home')}
            />
          )}

          {/* TAB 4: MY PAYSLIPS & HISTORY (Section 10 & 11) */}
          {activeTab === 'payslips' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">My Payslip History</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Access and download your historical monthly salary slips.
                  </p>
                </div>

                <div className="flex items-center space-x-3 text-xs">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-slate-500 font-medium">Financial Year:</span>
                    <select
                      value={selectedFY}
                      onChange={(e) => setSelectedFY(e.target.value)}
                      className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 font-semibold text-slate-800"
                    >
                      <option value="FY 2026-27">FY 2026-27</option>
                      <option value="FY 2025-26">FY 2025-26</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* History Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Pay Month</th>
                      <th className="py-3 px-4 text-right">Gross Salary</th>
                      <th className="py-3 px-4 text-right">Deductions</th>
                      <th className="py-3 px-4 text-right">Net Salary</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {[
                      { month: 'Sep-2026', gross: grossSalary, ded: totalDeductions, net: netSalary },
                      { month: 'Aug-2026', gross: grossSalary, ded: totalDeductions, net: netSalary },
                      { month: 'Jul-2026', gross: grossSalary, ded: totalDeductions, net: netSalary },
                      { month: 'Jun-2026', gross: grossSalary, ded: totalDeductions, net: netSalary },
                    ].map((row) => (
                      <tr key={row.month} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-bold text-slate-900">{row.month}</td>
                        <td className="py-3 px-4 text-right text-slate-700">₹{row.gross.toLocaleString('en-IN')}</td>
                        <td className="py-3 px-4 text-right text-rose-600">₹{row.ded.toLocaleString('en-IN')}</td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-600">₹{row.net.toLocaleString('en-IN')}</td>
                        <td className="py-3 px-4 text-center">
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                            Disbursed
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMonth(row.month);
                              setIsPrintPayslipOpen(true);
                            }}
                            className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-3 py-1 rounded-lg text-xs transition"
                          >
                            View / Print
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: MY ATTENDANCE (Section 12) */}
          {activeTab === 'attendance' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">My Attendance</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Monthly punch logs, grace period usage, and working days summary for {currentMonth}.
                  </p>
                </div>
                <div className="text-xs text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
                  Shift: <strong>09:30 AM – 06:30 PM (6 Grace Days)</strong>
                </div>
              </div>

              {/* Monthly Summary Cards (Section 12) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-center text-xs">
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-slate-400 text-[10px] font-bold block">Working Days</span>
                  <strong className="text-slate-900 text-base">30</strong>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-slate-400 text-[10px] font-bold block">Present</span>
                  <strong className="text-emerald-600 text-base">22</strong>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-slate-400 text-[10px] font-bold block">Leave</span>
                  <strong className="text-indigo-600 text-base">1</strong>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-slate-400 text-[10px] font-bold block">Absent</span>
                  <strong className="text-slate-700 text-base">0</strong>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-slate-400 text-[10px] font-bold block">LOP</span>
                  <strong className="text-slate-700 text-base">0</strong>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-slate-400 text-[10px] font-bold block">Holiday</span>
                  <strong className="text-amber-600 text-base">1</strong>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-slate-400 text-[10px] font-bold block">Week Off</span>
                  <strong className="text-purple-600 text-base">6</strong>
                </div>
              </div>

              {/* Monthly Interactive Calendar View */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">
                  Attendance Calendar Grid ({currentMonth})
                </h3>
                <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div key={d} className="font-bold text-slate-400 py-1 text-[11px] uppercase">
                      {d}
                    </div>
                  ))}
                  {Array.from({ length: 30 }).map((_, idx) => {
                    const day = idx + 1;
                    const isSunday = (day % 7) === 0;
                    const isSaturday = (day % 7) === 6;
                    const isLeave = day === 18;
                    const isHoliday = day === 2;

                    let bg = 'bg-emerald-50 text-emerald-800 border-emerald-200';
                    let label = 'P';
                    if (isSunday || isSaturday) {
                      bg = 'bg-slate-100 text-slate-500 border-slate-200';
                      label = 'WO';
                    } else if (isLeave) {
                      bg = 'bg-indigo-50 text-indigo-800 border-indigo-200';
                      label = 'LV';
                    } else if (isHoliday) {
                      bg = 'bg-amber-50 text-amber-800 border-amber-200';
                      label = 'HOL';
                    }

                    return (
                      <div
                        key={day}
                        className={`p-2 rounded-xl border ${bg} flex flex-col items-center justify-between min-h-[52px]`}
                      >
                        <span className="font-bold text-[11px]">{day}</span>
                        <span className="text-[10px] font-bold tracking-tight">{label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB: ATTENDANCE REGULARIZATION */}
          {activeTab === 'attendance-regularization' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
                    <CheckCircle2 className="w-5 h-5 text-purple-600" />
                    <span>Attendance Regularization Portal</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Submit corrections for missed First In, Final Out, lunch, tea, or outside office punches. Workflow: Employee Submission → Manager Review → HR Approval.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRegModalOpen(true)}
                  className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2 rounded-xl text-xs transition active:scale-95 flex items-center space-x-1.5 shadow-sm cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Request Regularization</span>
                </button>
              </div>

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <span className="text-slate-400 text-[10px] font-bold block">Total Requests</span>
                  <span className="text-lg font-black text-slate-900">{regularizationRequests.length}</span>
                </div>
                <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
                  <span className="text-amber-700 text-[10px] font-bold block">Pending Review</span>
                  <span className="text-lg font-black text-amber-800">
                    {regularizationRequests.filter((r) => r.status.includes('PENDING')).length}
                  </span>
                </div>
                <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
                  <span className="text-emerald-700 text-[10px] font-bold block">Approved</span>
                  <span className="text-lg font-black text-emerald-800">
                    {regularizationRequests.filter((r) => r.status === 'APPROVED').length}
                  </span>
                </div>
                <div className="bg-rose-50 p-4 rounded-xl border border-rose-200">
                  <span className="text-rose-700 text-[10px] font-bold block">Rejected / Returned</span>
                  <span className="text-lg font-black text-rose-800">
                    {regularizationRequests.filter((r) => r.status === 'REJECTED' || r.status === 'RETURNED').length}
                  </span>
                </div>
              </div>

              {/* Requests List Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-3">Request ID & Date</th>
                      <th className="p-3">Employee</th>
                      <th className="p-3">Regularization Type</th>
                      <th className="p-3">Requested Correction & Reason</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Review &amp; Workflow Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {regularizationRequests.map((reg) => (
                      <tr key={reg.id} className="hover:bg-slate-50">
                        <td className="p-3">
                          <span className="font-bold text-slate-900 block">{reg.id}</span>
                          <span className="text-[10px] text-slate-500">{reg.attendanceDate}</span>
                        </td>
                        <td className="p-3">
                          <span className="font-semibold text-slate-900 block">{reg.employeeName}</span>
                          <span className="text-[10px] text-slate-400">{reg.employeeCode}</span>
                        </td>
                        <td className="p-3">
                          <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded-md font-semibold text-[10px]">
                            {reg.regularizationType}
                          </span>
                        </td>
                        <td className="p-3 max-w-xs">
                          <span className="font-bold text-slate-800 block">{reg.requestedCorrection}</span>
                          <span className="text-slate-500 text-[11px] truncate block">{reg.reason}</span>
                          {reg.managerRemarks && (
                            <span className="text-indigo-600 text-[10px] block mt-1">Remark: {reg.managerRemarks}</span>
                          )}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              reg.status === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : reg.status === 'REJECTED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {reg.status}
                          </span>
                        </td>
                        <td className="p-3">
                          {reg.status.includes('PENDING') ? (
                            <span className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                              <Clock className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                              <span>Pending Manager Review</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center space-x-1 text-[11px] font-medium text-slate-500">
                              <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                              <span>Processed</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6: MY LEAVE (Section 13) */}
          {activeTab === 'leave' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">My Leave Quotas &amp; Applications</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Check live leave quotas, submit requests, and track real-time HR approval statuses with automatic balance sync.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('attendance-regularization')}
                    className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-3.5 py-2 rounded-xl text-xs transition active:scale-95 flex items-center space-x-1.5 shadow-sm cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Regularization</span>
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsApplyLeaveOpen(true)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-xl text-xs transition active:scale-95 flex items-center space-x-1.5 shadow-sm cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Apply Leave</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 4 Leave Balances */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">Annual Leave Balance</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">{leaveBalances.annual} Days</div>
                  <div className="text-[11px] text-slate-400 mt-1">Automatically updated upon HR approval</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">Sick Leave Balance</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">{leaveBalances.sick} Days</div>
                  <div className="text-[11px] text-slate-400 mt-1">Medical leaves quota</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">Casual Leave Balance</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">{leaveBalances.casual} Days</div>
                  <div className="text-[11px] text-slate-400 mt-1">For personal exigencies</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">Other Leave Balance</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">{leaveBalances.other} Days</div>
                  <div className="text-[11px] text-slate-400 mt-1">Comp-off / Bereavement</div>
                </div>
              </div>

              {/* Leave History Table (Section 13) */}
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    My Leave Applications History &amp; Status
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Applications are reviewed and approved by HR Operations
                  </span>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Applied Date</th>
                        <th className="py-3 px-4">Leave Type</th>
                        <th className="py-3 px-4">From</th>
                        <th className="py-3 px-4">To</th>
                        <th className="py-3 px-4 text-center">Days</th>
                        <th className="py-3 px-4">Reason / Notes</th>
                        <th className="py-3 px-4 text-center">Status</th>
                        <th className="py-3 px-4 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {leaveHistory.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-slate-400">
                            No leave applications submitted yet. Click "+ Apply Leave" to request time off.
                          </td>
                        </tr>
                      ) : (
                        leaveHistory.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/80 transition">
                            <td className="py-3 px-4 font-bold text-slate-800">{item.appliedDate}</td>
                            <td className="py-3 px-4 text-slate-900 font-semibold">{item.leaveType}</td>
                            <td className="py-3 px-4 text-slate-600">{item.fromDate}</td>
                            <td className="py-3 px-4 text-slate-600">{item.toDate}</td>
                            <td className="py-3 px-4 text-center font-bold text-emerald-600">{item.days}</td>
                            <td className="py-3 px-4 text-slate-500 max-w-xs">
                              <div className="truncate">{item.reason}</div>
                              {item.hrRemarks && (
                                <div className="text-[10px] text-slate-400 italic mt-0.5">
                                  HR Note: {item.hrRemarks}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span
                                className={`text-[10px] font-bold px-2.5 py-1 rounded-full inline-flex items-center space-x-1 ${
                                  item.status === 'APPROVED'
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                    : item.status === 'REJECTED'
                                    ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                    : 'bg-amber-100 text-amber-800 border border-amber-200 animate-pulse'
                                }`}
                              >
                                <span>{item.status === 'PENDING' ? '⏳ PENDING HR APPROVAL' : item.status}</span>
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center">
                              {item.status === 'PENDING' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm('Are you sure you want to withdraw this pending leave request?')) {
                                      const res = cancelLeaveApplication(item.id);
                                      showToast(res.message);
                                    }
                                  }}
                                  className="text-[10px] font-semibold text-rose-600 hover:text-rose-800 hover:underline cursor-pointer"
                                >
                                  Withdraw
                                </button>
                              ) : (
                                <span className="text-[10px] text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: MY PF (Section 14) */}
          {activeTab === 'pf' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <h2 className="text-lg font-bold text-slate-900">My Provident Fund (PF)</h2>
                    <span className="text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      ★ ₹25,000 Threshold Limit Active
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Official employee and matching employer contributions deposited with EPFO under the updated ₹25,000 statutory wage ceiling.
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-mono font-bold bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-200">
                    UAN: {profile.uan || '100902837461'}
                  </span>
                </div>
              </div>

              {/* Statutory Threshold Alert Banner */}
              <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 flex items-start space-x-3 text-xs text-emerald-950">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <strong className="text-emerald-900 font-bold text-sm">
                      EPFO Statutory Wage Ceiling Enhanced: ₹25,000 / Month
                    </strong>
                    <span className="text-[10px] font-bold bg-emerald-200/70 text-emerald-800 px-2 py-0.5 rounded-full">
                      New Labour Code 2026
                    </span>
                  </div>
                  <p className="text-emerald-900/90 leading-relaxed">
                    Under the Code on Social Security 2026, the statutory EPF wage ceiling is officially updated from legacy <strong>₹15,000</strong> to <strong>₹25,000 per month</strong>.
                    Employee deduction is calculated at 12% on your applicable PF wage base of <strong>₹{applicablePfWage.toLocaleString('en-IN')}</strong> (maximum ₹3,000/month vs legacy ₹1,800/month).
                  </p>
                </div>
              </div>

              {/* UAN & Member Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[11px]">Universal Account Number (UAN)</span>
                  <strong className="text-slate-900 font-mono text-sm mt-0.5 block">{profile.uan || '100902837461'}</strong>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[11px]">PF Member ID</span>
                  <strong className="text-slate-900 font-mono text-sm mt-0.5 block">
                    KN/BNG/0048291/000/{profile.employeeCode.replace(/\D/g, '') || '1001'}
                  </strong>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[11px]">EPFO Regional Office</span>
                  <strong className="text-slate-900 text-sm mt-0.5 block">Bengaluru (Karnataka)</strong>
                </div>
                <div className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-200">
                  <span className="text-emerald-700 block text-[11px] font-semibold">Statutory Ceiling Status</span>
                  <strong className="text-emerald-900 text-sm mt-0.5 block font-bold">₹25,000 / mo (Active)</strong>
                </div>
              </div>

              {/* Contribution Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">Statutory Ceiling</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">₹{pfWageCeiling.toLocaleString('en-IN')}</div>
                  <div className="text-[11px] text-emerald-600 font-semibold mt-1">Updated from ₹15K</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">Applicable PF Wages</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">₹{applicablePfWage.toLocaleString('en-IN')}</div>
                  <div className="text-[11px] text-slate-400 mt-1">Basic capped at ceiling</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">Employee Share (12%)</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">₹{pfDeduction.toLocaleString('en-IN')}</div>
                  <div className="text-[11px] text-slate-400 mt-1">Deducted from salary</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">Employer PF (12%)</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">
                    ₹{pfDeduction.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">EPF ₹{employerEpfShare} + EPS ₹{employerEpsShare}</div>
                </div>
                <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-200 col-span-2 sm:col-span-1">
                  <div className="text-xs text-indigo-700 font-semibold">Total Deposit</div>
                  <div className="text-2xl font-black text-indigo-900 mt-1">
                    ₹{totalPfContribution.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-indigo-600 mt-1">Employee + Employer</div>
                </div>
              </div>

              {/* Month-wise Contribution Table */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Month-wise PF Deposit History (₹25,000 Wage Ceiling)
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Wage Base: ₹{applicablePfWage.toLocaleString('en-IN')} / month
                  </span>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Wage Month</th>
                        <th className="py-3 px-4 text-right">PF Wages</th>
                        <th className="py-3 px-4 text-right">Employee Share (12%)</th>
                        <th className="py-3 px-4 text-right">Employer EPF (3.67%)</th>
                        <th className="py-3 px-4 text-right">Employer EPS (8.33%)</th>
                        <th className="py-3 px-4 text-right">Total Deposited</th>
                        <th className="py-3 px-4 text-center">EPFO ECR Challan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {['Sep-2026', 'Aug-2026', 'Jul-2026', 'Jun-2026'].map((m) => (
                        <tr key={m} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-4 font-bold text-slate-900">{m}</td>
                          <td className="py-3 px-4 text-right font-medium text-slate-700">₹{applicablePfWage.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 text-right font-bold text-slate-800">₹{pfDeduction.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 text-right text-slate-600">₹{employerEpfShare.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 text-right text-slate-600">₹{employerEpsShare.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 text-right font-bold text-indigo-600">₹{totalPfContribution.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 text-center">
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                              Remitted
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: MY ESI (Section 15) */}
          {activeTab === 'esi' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">My Employee State Insurance (ESI)</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Medical and healthcare coverage under Employees' State Insurance Act.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full border border-emerald-200">
                  {grossSalary <= 21000 ? 'ESIC Active' : 'Exempt (Salary > ₹21k)'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[11px]">ESIC Number</span>
                  <strong className="text-slate-900 font-mono text-sm mt-0.5 block">
                    {grossSalary <= 21000 ? '31009827360010999' : 'Exempt (> ₹21,000 threshold)'}
                  </strong>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[11px]">ESI Applicable</span>
                  <strong className="text-slate-900 text-sm mt-0.5 block">
                    {grossSalary <= 21000 ? 'Yes (Applicable)' : 'No (Exempt)'}
                  </strong>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[11px]">Employee Contribution (0.75%)</span>
                  <strong className="text-slate-900 text-sm mt-0.5 block">
                    ₹{esiDeduction.toLocaleString('en-IN')}
                  </strong>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[11px]">Employer Contribution (3.25%)</span>
                  <strong className="text-slate-900 text-sm mt-0.5 block">
                    ₹{grossSalary <= 21000 ? Math.round(grossSalary * 0.0325).toLocaleString('en-IN') : '0'}
                  </strong>
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-xs text-slate-700">
                <h4 className="font-bold text-slate-900 mb-1">ESIC Coverage Guidelines:</h4>
                <p className="leading-relaxed text-slate-600">
                  Under the ESI Act, employees with a monthly gross salary up to ₹21,000 are covered for comprehensive medical benefits at ESIC dispensaries, maternity benefits, and disability protections. Employees earning above ₹21,000 are covered under the company's private group health insurance policy.
                </p>
              </div>
            </div>
          )}

          {/* TAB 9: ASK HR (AI HR & HR TICKETS) (Section 16) */}
          {activeTab === 'ask-hr' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
                    <Bot className="w-5 h-5 text-indigo-600" />
                    <span>Ask HR • Your AI-Powered HR Assistant</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Grounded securely in your authorized records, attendance, and official company policies.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateTicketOpen(true)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs flex items-center space-x-1.5 shadow-sm transition active:scale-95 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>CREATE HR TICKET</span>
                </button>
              </div>

              {/* Chat Message Window */}
              <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/70 h-[380px] overflow-y-auto space-y-3 scrollbar-thin">
                {messages.map((m) => {
                  const isAi = m.sender === 'AI';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isAi ? 'items-start' : 'items-end'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl p-3.5 text-xs shadow-2xs leading-relaxed whitespace-pre-wrap ${
                          isAi
                            ? 'bg-white text-slate-800 border border-slate-200'
                            : 'bg-indigo-600 text-white'
                        }`}
                      >
                        {m.text}
                        {m.citedPolicy && (
                          <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-400 font-semibold flex items-center">
                            <BookOpen className="w-3 h-3 mr-1 text-indigo-400" />
                            <span>Source: {m.citedPolicy}</span>
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 px-1">
                        {m.timestamp}
                      </span>
                    </div>
                  );
                })}
                {isAiTyping && (
                  <div className="flex items-center space-x-1.5 bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs text-slate-500 max-w-max">
                    <span className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" />
                    <span className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce [animation-delay:0.2s]" />
                    <span className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce [animation-delay:0.4s]" />
                    <span className="text-[11px] ml-1">Sneha (AI HR) is typing...</span>
                  </div>
                )}
                <div ref={chatScrollRef} />
              </div>

              {/* Prompt Suggestions */}
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Sample Frequent Questions:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Why is my salary different this month?',
                    'Why was PF deducted?',
                    'How much leave do I have?',
                    'Why was LOP deducted?',
                    'How can I download my payslip?',
                    'What is my notice period?',
                    'When will salary be credited?',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleSendQuery(chip)}
                      className="text-[11px] bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 font-medium px-2.5 py-1 rounded-lg border border-slate-200 transition cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat Input Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendQuery();
                }}
                className="flex items-center space-x-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask a question about your payslip, attendance, leave, or HR policy..."
                  className="flex-1 bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim()}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-1.5 transition active:scale-95 cursor-pointer shadow-sm shrink-0"
                >
                  <span>Send</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>

              {/* Active HR Tickets Section (Section 16) */}
              <div className="pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center">
                    <FileText className="w-3.5 h-3.5 mr-1 text-slate-500" />
                    My HR Support Tickets
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsCreateTicketOpen(true)}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-bold"
                  >
                    + Raise New Ticket
                  </button>
                </div>

                <div className="space-y-2">
                  {tickets.map((t) => (
                    <div key={t.id} className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-bold text-slate-900">{t.id}</span>
                          <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded font-semibold">
                            {t.category}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            t.status === 'RESOLVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <p className="text-slate-800 mt-1 font-medium">{t.query}</p>
                      {t.hrComments && (
                        <div className="mt-2 bg-white p-2 rounded-lg border border-slate-200 text-[11px] text-slate-600">
                          <strong>HR Response:</strong> {t.hrComments}
                        </div>
                      )}
                      <div className="mt-1 text-[10px] text-slate-400">Raised on: {t.date}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 10: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="pb-3 border-b border-slate-100">
                <h2 className="text-lg font-bold text-slate-900">Notifications &amp; Announcements</h2>
                <p className="text-xs text-slate-500">Official company alerts and status updates.</p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start space-x-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-emerald-950 block">EPFO Statutory Wage Ceiling Enhanced to ₹25,000</strong>
                    <span className="text-emerald-800 text-[11px] mt-0.5 block">
                      Under Code on Social Security 2026, employee PF is calculated up to the updated ₹25,000 threshold limit (Max ₹3,000/mo vs legacy ₹1,800).
                    </span>
                    <span className="text-[10px] text-emerald-600 mt-1 block">30-Sep-2026</span>
                  </div>
                </div>

                <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl flex items-start space-x-3">
                  <Sparkles className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-indigo-950 block">New Labour Code 2026 50% Basic Mandate Applied</strong>
                    <span className="text-indigo-800 text-[11px] mt-0.5 block">
                      Your salary structure has been reviewed to ensure Basic salary complies with the 50% statutory threshold.
                    </span>
                    <span className="text-[10px] text-indigo-600 mt-1 block">28-Sep-2026</span>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start space-x-3">
                  <Calendar className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 block">Upcoming Holiday: Gandhi Jayanti</strong>
                    <span className="text-slate-600 text-[11px] mt-0.5 block">
                      Company offices will remain closed on Friday, 02-Oct-2026.
                    </span>
                    <span className="text-[10px] text-slate-400 mt-1 block">25-Sep-2026</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 11: HR POLICIES */}
          {activeTab === 'policies' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="pb-3 border-b border-slate-100">
                <h2 className="text-lg font-bold text-slate-900">Company HR Policies &amp; Handbook</h2>
                <p className="text-xs text-slate-500">Official guidelines and employee service rules.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {[
                  {
                    title: 'Leave & Attendance Policy (POL-001)',
                    desc: 'Annual, sick and casual leave entitlement, carry-over limits, and 6 monthly grace instances for Front-End shifts.',
                  },
                  {
                    title: 'Code on Wages & Salary Policy (POL-002)',
                    desc: '50% minimum Basic salary rule, updated ₹25,000 EPF statutory wage ceiling (₹3,000/mo max), ESI, PT state slabs, and monthly disbursement schedule.',
                  },
                  {
                    title: 'Code of Conduct & Ethics (POL-003)',
                    desc: 'Professional workplace standards, data confidentiality, anti-bribery, and conflict of interest guidelines.',
                  },
                  {
                    title: 'POSH (Prevention of Sexual Harassment)',
                    desc: 'Zero-tolerance policy against harassment, Internal Complaints Committee (ICC) contacts, and redressal mechanisms.',
                  },
                  {
                    title: 'Travel & Business Expense Policy',
                    desc: 'Domestic and international per diem allowances, travel bookings, and reimbursement claim approval workflow.',
                  },
                  {
                    title: 'Separation & Notice Period Policy',
                    desc: 'Notice period norms (60 days), handover protocol, final settlement (FnF), and relieving documentation.',
                  },
                ].map((pol) => (
                  <div key={pol.title} className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900 text-xs flex items-center">
                        <BookOpen className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
                        {pol.title}
                      </h3>
                      <p className="text-slate-600 text-[11px] mt-1 leading-relaxed">{pol.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => showToast(`Policy document "${pol.title}" requested.`)}
                      className="mt-3 text-indigo-600 hover:text-indigo-800 text-[11px] font-bold text-left"
                    >
                      Read Complete Document →
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 12: SETTINGS */}
          {activeTab === 'settings' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="pb-3 border-b border-slate-100">
                <h2 className="text-lg font-bold text-slate-900">My Settings &amp; Preferences</h2>
                <p className="text-xs text-slate-500">Manage portal notifications and account security.</p>
              </div>

              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <div>
                    <strong className="text-slate-900 block">Email Payslip Delivery</strong>
                    <span className="text-slate-500 text-[11px]">Send password-protected PDF payslips to work email upon release</span>
                  </div>
                  <input type="checkbox" defaultChecked className="w-4 h-4 text-indigo-600 rounded" />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <div>
                    <strong className="text-slate-900 block">Attendance &amp; Grace Alerts</strong>
                    <span className="text-slate-500 text-[11px]">Notify when approaching 6 monthly grace instances</span>
                  </div>
                  <input type="checkbox" defaultChecked className="w-4 h-4 text-indigo-600 rounded" />
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <strong className="text-slate-900 block text-xs mb-2">Change Password</strong>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
                    <input
                      type="password"
                      placeholder="Current Password"
                      className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800"
                    />
                    <input
                      type="password"
                      placeholder="New Password"
                      className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => showToast('Password updated successfully.')}
                    className="mt-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3.5 py-1.5 rounded-lg text-xs"
                  >
                    Update Password
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* MODAL: APPLY LEAVE (Section 13) */}
      {isApplyLeaveOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center">
                <Tree className="w-4 h-4 mr-2 text-emerald-600" />
                Apply for Leave
              </h3>
              <button
                type="button"
                onClick={() => setIsApplyLeaveOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplyLeaveSubmit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Leave Type</label>
                <select
                  value={newLeaveType}
                  onChange={(e) => setNewLeaveType(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-medium"
                >
                  <option value="Casual Leave">Casual Leave (Available: {leaveBalances.casual} Days)</option>
                  <option value="Sick Leave">Sick Leave (Available: {leaveBalances.sick} Days)</option>
                  <option value="Annual Leave">Annual Leave (Available: {leaveBalances.annual} Days)</option>
                  <option value="Compensatory Off">Compensatory Off (Available: {leaveBalances.other} Days)</option>
                  <option value="Maternity / Paternity">Maternity / Paternity Leave</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">From Date</label>
                  <input
                    type="date"
                    value={newLeaveFrom}
                    onChange={(e) => setNewLeaveFrom(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-medium"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">To Date</label>
                  <input
                    type="date"
                    value={newLeaveTo}
                    onChange={(e) => setNewLeaveTo(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-medium"
                    required
                  />
                </div>
              </div>

              {/* Dynamic Duration Badge */}
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between text-xs">
                <span className="text-emerald-800 font-medium">Calculated Leave Duration:</span>
                <span className="font-bold text-emerald-900 bg-white px-2.5 py-1 rounded-lg border border-emerald-200 font-mono">
                  {calculatedLeaveDays} {calculatedLeaveDays === 1 ? 'Working Day' : 'Working Days'}
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason for Leave</label>
                <textarea
                  value={newLeaveReason}
                  onChange={(e) => setNewLeaveReason(e.target.value)}
                  placeholder="Provide details for your manager & HR approval..."
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-900 focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsApplyLeaveOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-xl transition shadow-sm cursor-pointer"
                >
                  Submit Leave Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE HR TICKET (Section 16) */}
      {isCreateTicketOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center">
                <FileText className="w-4 h-4 mr-2 text-indigo-600" />
                CREATE HR TICKET
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateTicketOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTicketSubmit} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-semibold">Employee</span>
                  <strong className="text-slate-900 text-xs">{profile.name}</strong>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-semibold">Employee ID</span>
                  <strong className="text-slate-900 text-xs font-mono">{profile.employeeCode}</strong>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-medium"
                >
                  <option value="Salary / Payslip">Salary / Payslip Variance</option>
                  <option value="Leave & Attendance">Leave &amp; Attendance</option>
                  <option value="PF / ESI / Statutory">PF / ESI / Statutory</option>
                  <option value="Tax / TDS">Tax / TDS Regime &amp; Proofs</option>
                  <option value="HR Policy / General">HR Policy / General</option>
                  <option value="Other">Other Issues</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Priority</label>
                <select
                  value={ticketPriority}
                  onChange={(e) => setTicketPriority(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-medium"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Query / Issue Description</label>
                <textarea
                  value={ticketQuery}
                  onChange={(e) => setTicketQuery(e.target.value)}
                  placeholder="Detail your question or discrepancy clearly so HR can resolve it..."
                  rows={4}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-900 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateTicketOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl transition shadow-sm cursor-pointer"
                >
                  Submit Ticket to HR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PRINTABLE PAYSLIP (Section 10) */}
      {isPrintPayslipOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 my-8">
            {/* Action Bar */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Official Printable Salary Payslip
              </span>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center space-x-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center space-x-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintPayslipOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* WOW Feature: Executive Payslip Template Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-100 p-2.5 rounded-xl border border-slate-200 mt-4 text-xs">
              <span className="font-semibold text-slate-700 ml-1">Payslip Design:</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPayslipTheme('corporate')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer text-xs ${
                    payslipTheme === 'corporate'
                      ? 'bg-indigo-600 text-white shadow-sm font-bold'
                      : 'bg-white text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  🏛️ Executive Classic
                </button>
                <button
                  type="button"
                  onClick={() => setPayslipTheme('modern')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer text-xs ${
                    payslipTheme === 'modern'
                      ? 'bg-indigo-600 text-white shadow-sm font-bold'
                      : 'bg-white text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  ⚡ Modern Minimal
                </button>
                <button
                  type="button"
                  onClick={() => setPayslipTheme('statutory')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer text-xs ${
                    payslipTheme === 'statutory'
                      ? 'bg-indigo-600 text-white shadow-sm font-bold'
                      : 'bg-white text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  📋 Form XII Standard
                </button>
              </div>
            </div>

            {/* Printable Payslip Body (Section 10) */}
            <div className="pt-6 space-y-5 text-xs text-slate-800" id="printable-payslip">
              {/* Header: Company Logo, Company Name, Address */}
              <div className="text-center pb-4 border-b border-slate-200">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-indigo-600 text-white font-black text-xl mb-2">
                  NX
                </div>
                <h1 className="text-base font-black text-slate-900 uppercase tracking-tight">
                  {profile.company}
                </h1>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Tech Park Hub, Marathahalli-Sarjapur Outer Ring Road, Bengaluru, Karnataka 560103
                </p>
                <div className="mt-2 inline-block bg-slate-100 text-slate-800 font-bold px-3 py-1 rounded-full text-[11px]">
                  PAYSLIP FOR THE MONTH OF {selectedMonth.toUpperCase()}
                </div>
              </div>

              {/* Employee Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">Employee Name</span>
                  <strong className="text-slate-900">{profile.name}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Employee ID</span>
                  <strong className="text-slate-900 font-mono">{profile.employeeCode}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Department</span>
                  <strong className="text-slate-900">{profile.department}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Designation</span>
                  <strong className="text-slate-900">{profile.designation}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Bank Name</span>
                  <strong className="text-slate-900">{profile.bankName || 'HDFC Bank'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Bank Account</span>
                  <strong className="text-slate-900 font-mono">XXXX {String(profile.bankAccount).slice(-4)}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">UAN</span>
                  <strong className="text-slate-900 font-mono">{profile.uan || '100902837461'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Paid Days</span>
                  <strong className="text-slate-900">30 Days (LOP: 0)</strong>
                </div>
              </div>

              {/* Earnings & Deductions Tables */}
              <div className="grid grid-cols-2 gap-4 border border-slate-200 rounded-xl overflow-hidden">
                <div>
                  <div className="bg-slate-100 p-2 font-bold text-slate-800 border-b border-slate-200 flex justify-between">
                    <span>Earnings</span>
                    <span>Amount (₹)</span>
                  </div>
                  <div className="p-2 space-y-1 text-[11px]">
                    <div className="flex justify-between"><span>Basic</span><span>{basic.toLocaleString('en-IN')}</span></div>
                    <div className="flex justify-between"><span>HRA</span><span>{hra.toLocaleString('en-IN')}</span></div>
                    <div className="flex justify-between"><span>Conveyance</span><span>{conveyance.toLocaleString('en-IN')}</span></div>
                    <div className="flex justify-between"><span>Allowances</span><span>{allowances.toLocaleString('en-IN')}</span></div>
                  </div>
                </div>

                <div className="border-l border-slate-200">
                  <div className="bg-slate-100 p-2 font-bold text-slate-800 border-b border-slate-200 flex justify-between">
                    <span>Deductions</span>
                    <span>Amount (₹)</span>
                  </div>
                  <div className="p-2 space-y-1 text-[11px]">
                    <div className="flex justify-between"><span>Provident Fund (PF)</span><span>{pfDeduction.toLocaleString('en-IN')}</span></div>
                    <div className="flex justify-between"><span>ESI</span><span>{esiDeduction.toLocaleString('en-IN')}</span></div>
                    <div className="flex justify-between"><span>Professional Tax (PT)</span><span>{ptDeduction.toLocaleString('en-IN')}</span></div>
                    <div className="flex justify-between"><span>TDS (Income Tax)</span><span>{tdsDeduction.toLocaleString('en-IN')}</span></div>
                  </div>
                </div>
              </div>

              {/* Bottom Summary */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs font-bold">
                <div>Gross Salary: <span className="text-emerald-700">₹{grossSalary.toLocaleString('en-IN')}</span></div>
                <div>Total Deductions: <span className="text-rose-700">₹{totalDeductions.toLocaleString('en-IN')}</span></div>
                <div className="text-indigo-900 text-sm">Net Salary: ₹{netSalary.toLocaleString('en-IN')}</div>
              </div>

              <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-slate-100">
                This is a computer-generated payslip issued by NexGen Technologies India Pvt Ltd and does not require a physical signature.
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Wish Sending Modal */}
      {wishModalPerson && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-xs text-slate-700 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className={`w-9 h-9 rounded-xl ${wishModalPerson.avatarBg} text-white flex items-center justify-center font-bold text-sm`}>
                  {wishModalPerson.type === 'birthday' ? '🎂' : wishModalPerson.type === 'anniversary' ? '⭐' : '👋'}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Send {wishModalPerson.type === 'birthday' ? 'Birthday Wish' : wishModalPerson.type === 'anniversary' ? 'Anniversary Cheers' : 'Welcome Message'}
                  </h3>
                  <p className="text-[11px] text-slate-500">To: <strong>{wishModalPerson.name}</strong> ({wishModalPerson.role})</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWishModalPerson(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Celebratory Greeting Message</label>
                <textarea
                  rows={3}
                  value={customWishText}
                  onChange={(e) => setCustomWishText(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center space-x-2 bg-amber-50 border border-amber-200 p-2.5 rounded-xl text-[11px] text-amber-800">
                <span>✨ Your wish will be broadcasted to {wishModalPerson.name} with instant email &amp; portal notification!</span>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setWishModalPerson(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  showToast(`🎉 Successfully sent wish to ${wishModalPerson.name}!`);
                  setWishModalPerson(null);
                }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl transition cursor-pointer shadow-sm flex items-center space-x-1"
              >
                <span>Send Wish Now</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Request Regularization */}
      {isRegModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-purple-600" />
                <span>Submit Attendance Regularization</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsRegModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRegularization} className="space-y-3 text-xs">
              {/* Auto-populated Identity Box */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block">Employee ID & Name:</span>
                  <strong className="text-slate-800">{profile.employeeCode} - {profile.name}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Department & Manager:</span>
                  <strong className="text-slate-800">{profile.department} ({profile.reportingManager || 'Management'})</strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Attendance Date</label>
                  <input
                    type="date"
                    required
                    value={regAttendanceDate}
                    onChange={(e) => setRegAttendanceDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Regularization Type</label>
                  <select
                    value={regType}
                    onChange={(e) => setRegType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                  >
                    <option value="MISSED_FIRST_IN">Missed First In</option>
                    <option value="MISSED_FINAL_OUT">Missed Final Out</option>
                    <option value="MISSED_LUNCH">Missed Lunch Punch</option>
                    <option value="MISSED_TEA">Missed Tea Punch</option>
                    <option value="MISSED_OUTSIDE_OFFICE">Missed Outside Office</option>
                    <option value="INCORRECT_TIMESTAMP">Incorrect Timestamp</option>
                    <option value="OUTDOOR_DUTY_CORRECTION">Outdoor Duty Correction</option>
                    <option value="OTHER_EXCEPTION">Other Attendance Exception</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Requested Correction Details</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Set Final Out to 06:30 PM due to client call"
                  value={regRequestedCorrection}
                  onChange={(e) => setRegRequestedCorrection(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason for Missing or Incorrect Punch</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Provide detailed reason for audit compliance..."
                  value={regReason}
                  onChange={(e) => setRegReason(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Supporting Document / Note (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. manager_approval_email.pdf"
                  value={regAttachment}
                  onChange={(e) => setRegAttachment(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRegModalOpen(false)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2 rounded-xl font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-xl font-bold shadow-sm transition active:scale-95 cursor-pointer"
                >
                  Submit Regularization Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dedicated ESS Footer */}
      <footer className="mt-auto py-3.5 text-xs border-t border-slate-200/80 dark:border-slate-800/80 text-slate-500 dark:text-slate-400 bg-white/70 dark:bg-[#0C111D] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="text-slate-600 dark:text-slate-300 font-medium">
            Employee Self-Service (ESS) Portal • {profile.company}
          </span>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 hidden sm:inline">
              Corporate Governance &amp; Statutory Transparency
            </span>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>
            <span className="font-semibold text-slate-800 dark:text-emerald-400">
              Sharath
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
