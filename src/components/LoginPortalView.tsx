import React, { useState } from 'react';
import {
  Lock,
  User,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  FileText,
  Clock,
  Bot,
  Calendar,
  Building2,
  CheckCircle2,
  HelpCircle,
  KeyRound,
  Eye,
  EyeOff,
  Briefcase,
  Layers,
  ChevronRight,
  DollarSign,
  TrendingUp,
  Landmark,
  X,
  Play,
  Award,
  Zap,
  Copy,
  Check,
  AlertCircle,
  Key,
  Shield,
  Fingerprint,
  Sun,
  Moon,
  ChevronDown,
} from 'lucide-react';
import { MasterPayrollRow } from '../types/payroll';
import { HRPersonnelUser } from '../types/accessControl';
import { createProfileFromPayrollRow } from '../utils/employeePortalUtils';
import { AuthSession, PortalRole } from '../types/auth';
import { DirectorForgotPasswordModal } from './DirectorForgotPasswordModal';
import { useRedTheme } from '../context/RedThemeContext';

interface LoginPortalViewProps {
  payrollRows: MasterPayrollRow[];
  personnelList: HRPersonnelUser[];
  onLoginSuccess: (session: AuthSession, rememberDevice?: boolean) => void;
  currentMonth: string;
}

export const LoginPortalView: React.FC<LoginPortalViewProps> = ({
  payrollRows,
  personnelList,
  onLoginSuccess,
  currentMonth,
}) => {
  const { isDarkMode, toggleDarkMode } = useRedTheme();
  const [identifier, setIdentifier] = useState('EMP1001');
  const [selectedCandidateCode, setSelectedCandidateCode] = useState<string>(
    payrollRows.find((r) => r.Employee_Code === 'EMP1001')?.Employee_Code ||
      payrollRows[0]?.Employee_Code ||
      'EMP1001'
  );
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<PortalRole>('EMPLOYEE');
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [isQuickDemoExpanded, setIsQuickDemoExpanded] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const ROLE_EMAIL_ALIASES: Record<string, string> = {
    'director@company.com': 'rajeshwari.iyer@company.com',
    'payroll@company.com': 'priya.nair@company.com',
    'attendance@company.com': 'sneha.iyer@company.com',
    'auditor@company.com': 'divya.nambiar@company.com',
  };

  const findPersonnelByIdentifier = (searchKey: string): HRPersonnelUser | undefined => {
    if (!searchKey) return undefined;
    const normalizedKey = ROLE_EMAIL_ALIASES[searchKey] || searchKey;
    return personnelList.find(
      (p) =>
        String(p?.email || '').toLowerCase() === normalizedKey ||
        String(p?.employeeCode || '').toLowerCase() === normalizedKey ||
        String(p?.name || '').toLowerCase().includes(searchKey)
    );
  };

  const buildAdminSession = (
    user: HRPersonnelUser,
    role: PortalRole,
    overrides?: Partial<AuthSession>
  ): AuthSession => ({
    userType: 'ADMIN',
    role,
    employeeCode: user.employeeCode,
    email: user.email,
    displayName: user.name,
    department: overrides?.department || user.department,
    designation: overrides?.designation || user.designation,
    rolePreset: overrides?.rolePreset || user.rolePreset || 'ADMIN',
    loginTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  });

  // Authenticate user based on identifier and role
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoading(true);

    setTimeout(() => {
      const searchKey = identifier.trim().toLowerCase();

      // 1. If role is EMPLOYEE
      if (selectedRole === 'EMPLOYEE') {
        const matchedRow = payrollRows.find((r) => {
          if (!searchKey) return false;
          const code = String(r?.Employee_Code || '').toLowerCase().trim();
          const name = String(r?.Employee_Name || '').toLowerCase().trim();
          const pan = String(r?.PAN || '').toLowerCase().trim();
          const emailPrefix = name ? name.replace(/\s+/g, '.') : '';
          const email = emailPrefix ? `${emailPrefix}@company.com` : '';
          return (
            (code && code === searchKey) ||
            (name && (name === searchKey || name.includes(searchKey) || (name.length >= 3 && searchKey.includes(name)))) ||
            (pan && pan === searchKey) ||
            (email && (email === searchKey || searchKey.includes(emailPrefix)))
          );
        });

        if (!matchedRow) {
          setIsLoading(false);
          setLoginError(`Employee "${identifier}" not found in current payroll register. Please choose a candidate from the dropdown list or enter a valid Employee Code (e.g., EMP1002).`);
          return;
        }

        const profile = createProfileFromPayrollRow(matchedRow);

        const session: AuthSession = {
          userType: 'EMPLOYEE',
          role: 'EMPLOYEE',
          employeeCode: profile.employeeCode,
          email: profile.email,
          displayName: profile.name,
          department: profile.department || matchedRow.Department || 'Engineering & Technology',
          designation: profile.designation || matchedRow.Designation || 'Software Engineer',
          employeeProfile: profile,
          loginTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

        setIsLoading(false);
        onLoginSuccess(session, rememberMe);
        return;
      }

      // 2. If role is MANAGEMENT (Directors / Board Members)
      if (selectedRole === 'MANAGEMENT') {
        const matchedDirector = findPersonnelByIdentifier(searchKey);
        if (!matchedDirector && searchKey) {
          setIsLoading(false);
          setLoginError(`Executive / Management account "${identifier}" not found in Access Control directory.`);
          return;
        }

        const defaultDirector =
          personnelList.find((p) => p.email.toLowerCase() === 'rajeshwari.iyer@company.com') ||
          personnelList.find(
            (p) =>
              p.designation?.toLowerCase().includes('director') ||
              p.department?.toLowerCase().includes('board')
          ) ||
          personnelList[0];

        const activeDirector = matchedDirector || defaultDirector;
        const targetEmail = activeDirector.email.toLowerCase();

        const savedPwd = localStorage.getItem(`director_pwd_${targetEmail}`);
        if (savedPwd && password && password !== savedPwd && password !== 'password123' && password !== 'admin123') {
          setIsLoading(false);
          setLoginError('Incorrect password for this Director account. Please use your newly reset password or click Forgot Password.');
          return;
        }

        const session = buildAdminSession(activeDirector, 'MANAGEMENT', {
          department: activeDirector.department || 'Board of Directors & Executive Treasury',
          designation: activeDirector.designation || 'Managing Director & Partner',
          rolePreset: 'ADMIN',
        });

        setIsLoading(false);
        onLoginSuccess(session, rememberMe);
        return;
      }

      // 3. Admin / HR / Payroll / Finance
      const matchedUser = findPersonnelByIdentifier(searchKey);
      if (!matchedUser) {
        setIsLoading(false);
        setLoginError(`User "${identifier}" not found in HR & Payroll directory. Check the email/employee code or switch Workspace / Role.`);
        return;
      }

      const session = buildAdminSession(matchedUser, selectedRole);

      setIsLoading(false);
      onLoginSuccess(session, rememberMe);
    }, 400);
  };

  // 1-Click Role Login for instant access
  const handleQuickRoleLogin = (role: PortalRole) => {
    setLoginError(null);
    setIsLoading(true);
    setTimeout(() => {
      if (role === 'EMPLOYEE') {
        const key = (selectedCandidateCode || identifier).trim().toLowerCase();
        const row =
          payrollRows.find((r) => r.Employee_Code.toLowerCase() === key) ||
          payrollRows.find((r) => r.Employee_Code === selectedCandidateCode) ||
          payrollRows[0];
        const profile = createProfileFromPayrollRow(row);
        setIsLoading(false);
        onLoginSuccess({
          userType: 'EMPLOYEE',
          role: 'EMPLOYEE',
          employeeCode: profile.employeeCode,
          email: profile.email,
          displayName: profile.name,
          department: profile.department || row.Department || 'Engineering & Technology',
          designation: profile.designation || row.Designation || 'Senior Software Engineer',
          employeeProfile: profile,
          loginTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }, rememberMe);
        return;
      }

      const roleDefaults: Record<Exclude<PortalRole, 'EMPLOYEE'>, () => HRPersonnelUser> = {
        MANAGEMENT: () =>
          personnelList.find((p) => p.email.toLowerCase() === 'rajeshwari.iyer@company.com') ||
          personnelList.find((p) => p.department?.toLowerCase().includes('board')) ||
          personnelList[0],
        HR: () =>
          personnelList.find((p) => p.email.toLowerCase() === 'priyanka.s@company.com') ||
          personnelList.find((p) => p.department.includes('People Operations') || p.department.includes('HR')) ||
          personnelList[0],
        PAYROLL: () =>
          personnelList.find((p) => p.email.toLowerCase() === 'priya.nair@company.com') ||
          personnelList.find((p) => p.department.includes('Payroll')) ||
          personnelList[0],
        FINANCE: () =>
          personnelList.find((p) => p.email.toLowerCase() === 'siddharth.m@company.com') ||
          personnelList.find((p) => p.department.includes('Finance')) ||
          personnelList[0],
        ADMINISTRATOR: () =>
          personnelList.find((p) => p.email.toLowerCase() === 'admin@company.com') ||
          personnelList.find((p) => p.rolePreset === 'ADMIN') ||
          personnelList[0],
      };

      const targetUser = roleDefaults[role]();
      const session = buildAdminSession(targetUser, role);
      setIsLoading(false);
      onLoginSuccess(session, rememberMe);
    }, 300);
  };

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-[#0B0F19] text-slate-100' : 'bg-[#F7F7F9] text-[#242424]'} flex flex-col lg:flex-row font-sans antialiased selection:bg-[#B71C2C] selection:text-white overflow-x-hidden`}>
      
      {/* LEFT SIDE — BRANDING PANEL */}
      <div className="lg:w-5/12 xl:w-1/2 bg-gradient-to-br from-[#8E1524] to-[#B71C2C] text-white p-8 lg:p-12 xl:p-16 flex flex-col justify-between relative overflow-hidden shrink-0">
        {/* Subtle abstract geometric decorations */}
        <div className="absolute top-[-20%] right-[-10%] w-96 h-96 rounded-full bg-white/5 blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-10%] left-[-10%] w-80 h-80 rounded-full bg-black/10 blur-3xl pointer-events-none" />

        {/* Top: Logo & Branding Header */}
        <div className="relative z-10 flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white text-[#B71C2C] flex items-center justify-center font-black text-xl shadow-xl border border-white/20">
            NX
          </div>
          <div>
            <div className="text-lg font-black tracking-tight text-white">
              NexGen Enterprise
            </div>
            <div className="text-xs text-white/80 font-medium">
              HRMS &amp; Payroll Suite
            </div>
          </div>
        </div>

        {/* Center: Hero Heading & Abstract Illustration Cards */}
        <div className="relative z-10 my-auto py-10 space-y-8 max-w-lg">
          <div className="space-y-4">
            <span className="inline-flex items-center space-x-2 bg-white/10 text-white text-xs font-semibold px-3.5 py-1.5 rounded-full border border-white/20 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Enterprise Grade Compliance</span>
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Smart Payroll. <br />
              Simplified.
            </h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed font-normal">
              Your complete workforce and payroll management solution. Streamline attendance, 50% wage code calculations, and Indian statutory returns effortlessly.
            </p>
          </div>

          {/* Abstract Professional Feature Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 shadow-sm">
              <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center text-white mb-2.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold text-white">100% Statutory Ready</div>
              <p className="text-[11px] text-white/75 mt-0.5">EPFO ECR, ESIC Form 5, PT &amp; TDS Form 24Q.</p>
            </div>

            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 shadow-sm">
              <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center text-white mb-2.5">
                <Clock className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold text-white">Biometric &amp; Attendance</div>
              <p className="text-[11px] text-white/75 mt-0.5">Automatic LOP, shift rosters &amp; punch logs.</p>
            </div>
          </div>

          {/* Collapsible Quick Persona Test-Drive Switcher for Desktop */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setIsQuickDemoExpanded((prev) => !prev)}
              aria-expanded={isQuickDemoExpanded}
              className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] uppercase tracking-wider text-white/85 font-bold transition border border-white/15 cursor-pointer"
            >
              <span>Quick Test-Drive Personas</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isQuickDemoExpanded ? 'rotate-180' : ''}`} />
            </button>
            {isQuickDemoExpanded && (
              <div className="flex flex-wrap gap-2 mt-2.5">
                <button
                  type="button"
                  onClick={() => handleQuickRoleLogin('EMPLOYEE')}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition border border-white/20 cursor-pointer"
                >
                  👤 Employee ESS
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickRoleLogin('HR')}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition border border-white/20 cursor-pointer"
                >
                  📋 HR Manager
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickRoleLogin('PAYROLL')}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition border border-white/20 cursor-pointer"
                >
                  💰 Payroll Lead
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickRoleLogin('MANAGEMENT')}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition border border-white/20 cursor-pointer"
                >
                  📈 Executive CXO
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom: Footer */}
        <div className="relative z-10 pt-6 border-t border-white/15 flex items-center justify-between text-xs text-white/80 font-medium">
          <span>Secure • Reliable • Efficient</span>
          <span className="font-mono text-[11px] text-white/70">Period: {currentMonth}</span>
        </div>
      </div>

      {/* RIGHT SIDE — LOGIN PANEL */}
      <div className={`lg:w-7/12 xl:w-1/2 ${isDarkMode ? 'bg-[#0B0F19]' : 'bg-[#F7F7F9]'} p-6 sm:p-10 lg:p-16 flex flex-col justify-between transition-colors`}>
        
        {/* Top Mobile & Theme Bar */}
        <div className={`flex items-center justify-between lg:justify-end mb-6 lg:mb-2 pb-4 lg:pb-0 border-b lg:border-b-0 ${isDarkMode ? 'border-slate-800' : 'border-[#E2E5E9]'}`}>
          <div className="flex lg:hidden items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-teal-500 text-white flex items-center justify-center font-black text-sm shadow-sm">
              NX
            </div>
            <span className={`font-extrabold text-sm ${isDarkMode ? 'text-white' : 'text-[#242424]'}`}>NexGen Payroll</span>
          </div>
          <div className="flex items-center space-x-2.5">
            <span className={`text-xs font-mono lg:hidden ${isDarkMode ? 'text-slate-400' : 'text-[#6B7280]'}`}>{currentMonth}</span>
            <button
              type="button"
              onClick={toggleDarkMode}
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-800/80 hover:bg-slate-700 border-slate-700 text-amber-300'
                  : 'bg-white hover:bg-slate-100 border-[#E2E5E9] text-slate-700 shadow-2xs'
              }`}
            >
              {isDarkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDarkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>

        {/* Center Login Card */}
        <div className={`w-full max-w-md mx-auto my-auto ${isDarkMode ? 'bg-[#0F172A] border-slate-700/80 text-white shadow-2xl' : 'bg-white border-[#E2E5E9]/80 text-[#242424] shadow-xl'} rounded-3xl p-8 sm:p-10 border transition-all`}>
          <div className="mb-8">
            <div className="w-10 h-1.5 rounded-full bg-[#B71C2C] mb-3" />
            <h2 className={`text-2xl font-extrabold ${isDarkMode ? 'text-white' : 'text-[#242424]'} tracking-tight`}>
              Welcome Back
            </h2>
            <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6B7280]'} mt-1.5 leading-relaxed`}>
              Sign in to access your payroll dashboard and workspace.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
            {/* Persona / Workspace Selector */}
            <div>
              <label className={`block font-bold ${isDarkMode ? 'text-slate-200' : 'text-[#242424]'} mb-1.5`}>
                Workspace / Role
              </label>
              <select
                value={selectedRole}
                onChange={(e) => {
                  const r = e.target.value as PortalRole;
                  setSelectedRole(r);
                  setLoginError(null);
                  if (r === 'EMPLOYEE') {
                    setIdentifier(selectedCandidateCode || 'EMP1001');
                  }
                  else if (r === 'MANAGEMENT') setIdentifier('rajeshwari.iyer@company.com');
                  else if (r === 'HR') setIdentifier('priyanka.s@company.com');
                  else if (r === 'PAYROLL') setIdentifier('priya.nair@company.com');
                  else if (r === 'FINANCE') setIdentifier('siddharth.m@company.com');
                  else setIdentifier('admin@company.com');
                }}
                className={`w-full ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white focus:bg-slate-900' : 'bg-[#F7F7F9] border-[#E2E5E9] text-[#242424] focus:bg-white'} border rounded-xl px-3.5 py-3 text-xs font-semibold focus:outline-none focus:border-[#B71C2C] focus:ring-2 focus:ring-[#B71C2C]/15 cursor-pointer transition`}
              >
                <option value="EMPLOYEE" className={isDarkMode ? 'bg-slate-900 text-white' : ''}>👤 Employee (ESS Payslips &amp; Leaves)</option>
                <option value="HR" className={isDarkMode ? 'bg-slate-900 text-white' : ''}>📋 HR Operations (Attendance &amp; Onboarding)</option>
                <option value="PAYROLL" className={isDarkMode ? 'bg-slate-900 text-white' : ''}>💰 Payroll Specialist (Monthly Salary Run)</option>
                <option value="FINANCE" className={isDarkMode ? 'bg-slate-900 text-white' : ''}>🏛️ Finance Controller (Statutory &amp; Treasury)</option>
                <option value="MANAGEMENT" className={isDarkMode ? 'bg-slate-900 text-white' : ''}>📈 Management (Executive BI &amp; Sign-off)</option>
                <option value="ADMINISTRATOR" className={isDarkMode ? 'bg-slate-900 text-white' : ''}>🛡️ Administrator (Full Control Console)</option>
              </select>
            </div>

            {/* Candidate / Employee Selection (When Role is Employee) */}
            {selectedRole === 'EMPLOYEE' && payrollRows.length > 0 && (
              <div className={`${isDarkMode ? 'bg-rose-950/30 border-rose-900/60' : 'bg-rose-50/70 border-[#B71C2C]/25'} border p-3.5 rounded-2xl animate-fadeIn space-y-1.5`}>
                <div className="flex items-center justify-between">
                  <label className={`block font-bold ${isDarkMode ? 'text-rose-300' : 'text-[#8E1524]'} text-xs`}>
                    Choose Candidate to Log In
                  </label>
                  <span className={`text-[10px] ${isDarkMode ? 'text-rose-300 bg-rose-950/60 border-rose-800' : 'text-[#B71C2C] bg-white border-rose-200'} font-bold px-2 py-0.5 rounded-full border`}>
                    {payrollRows.length} Candidates
                  </span>
                </div>
                <select
                  value={selectedCandidateCode}
                  onChange={(e) => {
                    const code = e.target.value;
                    setSelectedCandidateCode(code);
                    setIdentifier(code);
                    setLoginError(null);
                  }}
                  className={`w-full ${isDarkMode ? 'bg-slate-900 border-rose-900/70 text-white' : 'bg-white border-[#B71C2C]/30 text-[#242424]'} border rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:border-[#B71C2C] focus:ring-2 focus:ring-[#B71C2C]/15 cursor-pointer shadow-2xs`}
                >
                  {payrollRows.map((row) => (
                    <option key={row.Employee_Code} value={row.Employee_Code} className={isDarkMode ? 'bg-slate-900 text-white' : ''}>
                      {row.Employee_Code} — {row.Employee_Name} ({row.Designation || row.Department || 'Employee'})
                    </option>
                  ))}
                </select>
                <p className={`text-[10.5px] ${isDarkMode ? 'text-slate-400' : 'text-[#6B7280]'} leading-relaxed`}>
                  Select any candidate from above to auto-populate their credentials and inspect their specific employee portal.
                </p>
              </div>
            )}

            {/* Username / Email / Employee Code */}
            <div>
              <label className={`block font-bold ${isDarkMode ? 'text-slate-200' : 'text-[#242424]'} mb-1.5`}>
                Username or Work Email
              </label>
              <div className="relative">
                <User className={`w-4 h-4 ${isDarkMode ? 'text-slate-400' : 'text-[#6B7280]'} absolute left-3.5 top-1/2 -translate-y-1/2`} />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => {
                    const next = e.target.value;
                    setIdentifier(next);
                    if (selectedRole === 'EMPLOYEE') {
                      const exact = payrollRows.find(
                        (r) => String(r.Employee_Code || '').toLowerCase() === next.trim().toLowerCase()
                      );
                      if (exact) setSelectedCandidateCode(exact.Employee_Code);
                    }
                  }}
                  placeholder="e.g. EMP1001 or name@company.com"
                  className={`w-full ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500 focus:bg-slate-900' : 'bg-[#F7F7F9] border-[#E2E5E9] text-[#242424] placeholder-[#6B7280] focus:bg-white'} border rounded-xl pl-10 pr-4 py-3 text-xs focus:outline-none focus:border-[#B71C2C] focus:ring-2 focus:ring-[#B71C2C]/15 font-mono transition`}
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-[#242424]'}`}>
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setIsForgotPasswordOpen(true)}
                  className="text-[11px] text-[#B71C2C] hover:text-[#8E1524] dark:text-rose-400 dark:hover:text-rose-300 font-semibold cursor-pointer transition"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <KeyRound className={`w-4 h-4 ${isDarkMode ? 'text-slate-400' : 'text-[#6B7280]'} absolute left-3.5 top-1/2 -translate-y-1/2`} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white focus:bg-slate-900' : 'bg-[#F7F7F9] border-[#E2E5E9] text-[#242424] focus:bg-white'} border rounded-xl pl-10 pr-10 py-3 text-xs focus:outline-none focus:border-[#B71C2C] focus:ring-2 focus:ring-[#B71C2C]/15 transition`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute right-3.5 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#6B7280] hover:text-[#242424]'} cursor-pointer`}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-[#B71C2C] border-[#E2E5E9] dark:border-slate-700 focus:ring-[#B71C2C] cursor-pointer"
                />
                <span className={`text-xs ${isDarkMode ? 'text-slate-300' : 'text-[#6B7280]'} font-medium`}>Remember this device</span>
              </label>
            </div>

            {/* Authentication Error */}
            {loginError && (
              <div className="bg-red-50 dark:bg-rose-950/50 border border-red-200 dark:border-rose-900/60 text-[#B71C2C] dark:text-rose-300 p-3 rounded-xl flex items-center space-x-2.5 text-[11px] animate-fadeIn font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#B71C2C] dark:text-rose-400" />
                <span>{loginError}</span>
              </div>
            )}

            {/* Prominent Red Sign In Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#B71C2C] hover:bg-[#8E1524] text-white font-extrabold py-3.5 px-4 rounded-xl shadow-lg shadow-[#B71C2C]/25 transition-all duration-300 flex items-center justify-center space-x-2 cursor-pointer mt-3 active:scale-98 disabled:opacity-70"
            >
              {isLoading ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Authenticating...</span>
                </div>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Collapsible Mobile Quick Persona Switcher */}
          <div className={`mt-6 pt-5 border-t ${isDarkMode ? 'border-slate-800' : 'border-[#E2E5E9]'} block lg:hidden text-center`}>
            <button
              type="button"
              onClick={() => setIsQuickDemoExpanded((prev) => !prev)}
              aria-expanded={isQuickDemoExpanded}
              className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition ${
                isDarkMode
                  ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white'
                  : 'bg-[#F7F7F9] border-[#E2E5E9] text-[#6B7280] hover:text-[#242424]'
              }`}
            >
              <span>Quick Test-Drive Personas</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isQuickDemoExpanded ? 'rotate-180' : ''}`} />
            </button>
            {isQuickDemoExpanded && (
              <div className="flex flex-wrap justify-center gap-1.5 mt-3">
                <button
                  type="button"
                  onClick={() => handleQuickRoleLogin('EMPLOYEE')}
                  className={`px-2.5 py-1 ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-[#F7F7F9] border-[#E2E5E9] text-[#242424]'} border text-[10px] rounded-lg font-semibold`}
                >
                  👤 Employee
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickRoleLogin('HR')}
                  className={`px-2.5 py-1 ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-[#F7F7F9] border-[#E2E5E9] text-[#242424]'} border text-[10px] rounded-lg font-semibold`}
                >
                  📋 HR
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickRoleLogin('PAYROLL')}
                  className={`px-2.5 py-1 ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-[#F7F7F9] border-[#E2E5E9] text-[#242424]'} border text-[10px] rounded-lg font-semibold`}
                >
                  💰 Payroll
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickRoleLogin('MANAGEMENT')}
                  className={`px-2.5 py-1 ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-[#F7F7F9] border-[#E2E5E9] text-[#242424]'} border text-[10px] rounded-lg font-semibold`}
                >
                  📈 CXO
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer App Name & Version */}
        <div className={`pt-8 text-center text-xs ${isDarkMode ? 'text-slate-500' : 'text-[#6B7280]'}`}>
          NexGen Enterprise Payroll Suite v4.2 • Powered by Google GenAI
        </div>
      </div>

      {/* Forgot Password Modal */}
      <DirectorForgotPasswordModal
        isOpen={isForgotPasswordOpen}
        onClose={() => setIsForgotPasswordOpen(false)}
        personnelList={personnelList}
        defaultEmail={identifier.includes('@') ? identifier : 'rajeshwari.iyer@company.com'}
        onPasswordResetSuccess={(directorEmail, newPwd) => {
          setSelectedRole('MANAGEMENT');
          setIdentifier(directorEmail);
          setPassword(newPwd);
          setLoginError(null);
        }}
      />
    </div>
  );
};
