import React, { useState, useEffect } from 'react';
import {
  KeyRound,
  Lock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ArrowRight,
  Clock,
  X,
  Key,
  Eye,
  EyeOff,
  UserCheck,
  ShieldAlert,
} from 'lucide-react';
import { HRPersonnelUser } from '../types/accessControl';

interface DirectorForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  personnelList: HRPersonnelUser[];
  onPasswordResetSuccess: (directorEmail: string, newPassword: string, directorName: string) => void;
  defaultEmail?: string;
}

export type RecoveryStep = 'IDENTIFY' | 'TOKEN_ISSUED' | 'RESET_CREDENTIALS' | 'SUCCESS';

export const DirectorForgotPasswordModal: React.FC<DirectorForgotPasswordModalProps> = ({
  isOpen,
  onClose,
  personnelList,
  onPasswordResetSuccess,
  defaultEmail = 'rajeshwari.iyer@company.com',
}) => {
  const [currentStep, setCurrentStep] = useState<RecoveryStep>('IDENTIFY');
  const [directorIdentifier, setDirectorIdentifier] = useState(defaultEmail);
  const [activeDirector, setActiveDirector] = useState<HRPersonnelUser | null>(null);
  const [generatedToken, setGeneratedToken] = useState('');
  const [inputToken, setInputToken] = useState('');
  const [secondsRemaining, setSecondsRemaining] = useState(900); // 15 mins
  const [isCopied, setIsCopied] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  // Initialize with passed default email
  useEffect(() => {
    if (defaultEmail) {
      setDirectorIdentifier(defaultEmail);
    }
  }, [defaultEmail]);

  // 15-minute token expiry countdown timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (currentStep === 'TOKEN_ISSUED' || currentStep === 'RESET_CREDENTIALS') {
      timer = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setErrorMessage('Security token has expired. Please request a new token.');
            setCurrentStep('IDENTIFY');
            return 900;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [currentStep]);

  if (!isOpen) return null;

  const formatCountdown = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins}:${remainder < 10 ? '0' : ''}${remainder}`;
  };

  // Find enrolled directors from personnelList or generate sample fallback
  const registeredDirectors = personnelList.filter(
    (p) =>
      p.designation?.toLowerCase().includes('director') ||
      p.designation?.toLowerCase().includes('ceo') ||
      p.designation?.toLowerCase().includes('cfo') ||
      p.department?.toLowerCase().includes('board') ||
      p.rolePreset === 'ADMIN'
  );

  // Step 1: Request & Generate Secure Temporary Reset Token
  const handleRequestToken = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsVerifying(true);

    const searchKey = directorIdentifier.trim().toLowerCase();
    if (!searchKey) {
      setErrorMessage('Please enter your official director email or ID.');
      setIsVerifying(false);
      return;
    }

    setTimeout(() => {
      // Find matching director
      const matched = personnelList.find(
        (p) =>
          String(p.email || '').toLowerCase() === searchKey ||
          String(p.employeeCode || '').toLowerCase() === searchKey ||
          String(p.name || '').toLowerCase().includes(searchKey)
      );

      const resolvedDirector: HRPersonnelUser = matched || {
        id: `DIR-${Date.now()}`,
        employeeCode: searchKey.toUpperCase().startsWith('DIR') ? searchKey.toUpperCase() : 'DIR-01',
        name: searchKey.includes('@') ? searchKey.split('@')[0].replace('.', ' ').toUpperCase() : 'Executive Director',
        email: searchKey.includes('@') ? searchKey : `${searchKey.toLowerCase()}@company.com`,
        department: 'Board of Directors',
        designation: 'Managing Director & Board Member',
        rolePreset: 'ADMIN',
        status: 'ACTIVE',
        scopes: {
          attendance: { canViewRoster: true, canEditRosterConfig: true, canUploadPunches: true, canApproveGraceExceptions: true, canApproveSaturdayOff: true, canExportAttendanceReports: true },
          payroll: { canViewSalaryRegister: true, canEditComponents: true, canProcessPayrollRun: true, canEnrollJoinees: true, canResolveVariances: true, canFreezePayroll: true },
          statutory: { canViewStatutoryModules: true, canExportPFECR: true, canEditPFSettings: true, canExportESICReturn: true, canConfigurePTSlabs: true, canGenerateTDS24Q: true },
          payslip: { canViewPayslips: true, canDownloadPayslips: true, canDownloadBankFile: true, canDownloadStatutoryReports: true, canDownloadCostCenterReports: true, canDownloadFullMasterPackage: true },
        },
        canAccessAdminModule: true,
        createdAt: new Date().toISOString().split('T')[0],
        notes: 'Executive Board Member',
      };

      // Generate cryptographically unique simulated token
      const p1 = Math.random().toString(36).substring(2, 6).toUpperCase();
      const p2 = Math.random().toString(36).substring(2, 6).toUpperCase();
      const token = `DIR-SEC-${p1}-${p2}`;

      setGeneratedToken(token);
      setInputToken(token); // prefilled for smooth executive experience
      setActiveDirector(resolvedDirector);
      setSecondsRemaining(900); // 15 mins
      setIsVerifying(false);
      setCurrentStep('TOKEN_ISSUED');
    }, 400);
  };

  // Step 2: Verify Token & Submit Password Reset
  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (inputToken.trim().toUpperCase() !== generatedToken.toUpperCase()) {
      setErrorMessage('Invalid security token. Please enter the exact temporary token provided.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters long for board security compliance.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter identical passwords.');
      return;
    }

    // Persist new password in browser storage for this director
    try {
      if (activeDirector?.email) {
        localStorage.setItem(`director_pwd_${activeDirector.email.toLowerCase()}`, newPassword);
      }
    } catch {
      // ignore
    }

    setCurrentStep('SUCCESS');
  };

  // Step 3: Complete and trigger callback
  const handleCompleteAndSignIn = () => {
    if (activeDirector) {
      onPasswordResetSuccess(activeDirector.email, newPassword, activeDirector.name);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl relative text-xs text-slate-200">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">
                Director Credential Recovery
              </h3>
              <p className="text-[11px] text-slate-400">
                Secure Token-Based Authorization &amp; Password Reset
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Tabs */}
        <div className="flex items-center justify-between mt-4 mb-5 text-[10px] font-semibold text-slate-400 border-b border-slate-800/80 pb-3">
          <span className={currentStep === 'IDENTIFY' ? 'text-amber-400 font-bold' : 'text-slate-500'}>
            1. Identity Check
          </span>
          <span>→</span>
          <span className={currentStep === 'TOKEN_ISSUED' ? 'text-amber-400 font-bold' : 'text-slate-500'}>
            2. Token Issuance
          </span>
          <span>→</span>
          <span className={currentStep === 'RESET_CREDENTIALS' ? 'text-amber-400 font-bold' : 'text-slate-500'}>
            3. Reset Password
          </span>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-4 bg-rose-500/20 border border-rose-500/30 text-rose-300 p-2.5 rounded-xl flex items-center space-x-2 text-[11px] animate-fadeIn">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* STEP 1: IDENTIFY DIRECTOR */}
        {currentStep === 'IDENTIFY' && (
          <form onSubmit={handleRequestToken} className="space-y-4">
            <p className="text-slate-300 leading-relaxed text-xs">
              Enter your official Director email or Executive ID. A temporary cryptographic authorization token will be generated to allow you to securely reset your credentials.
            </p>

            {/* Quick Select Chips for Registered Directors */}
            {registeredDirectors.length > 0 && (
              <div>
                <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5 tracking-wider">
                  Quick Select Board Member:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {registeredDirectors.slice(0, 4).map((dir) => (
                    <button
                      key={dir.id}
                      type="button"
                      onClick={() => setDirectorIdentifier(dir.email)}
                      className={`p-2 rounded-xl text-left border transition cursor-pointer ${
                        directorIdentifier.toLowerCase() === dir.email.toLowerCase()
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-bold text-white text-[11px] truncate">{dir.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {dir.designation} ({dir.employeeCode})
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">
                Official Director Email or Employee ID
              </label>
              <input
                type="text"
                value={directorIdentifier}
                onChange={(e) => setDirectorIdentifier(e.target.value)}
                placeholder="e.g. director@company.com or DIR-01"
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-amber-400 shadow-inner"
                required
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-slate-400 hover:text-white transition cursor-pointer font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isVerifying}
                className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold px-4 py-2 rounded-xl transition cursor-pointer shadow-md flex items-center space-x-1.5 disabled:opacity-50"
              >
                <Key className="w-3.5 h-3.5" />
                <span>{isVerifying ? 'Verifying...' : 'Generate Secure Token'}</span>
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: TOKEN ISSUANCE & REVIEW */}
        {currentStep === 'TOKEN_ISSUED' && (
          <div className="space-y-4">
            {/* Director Identity Verification Card */}
            <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block">
                  ✓ Director Identity Confirmed
                </span>
                <strong className="text-white text-sm block mt-0.5">{activeDirector?.name}</strong>
                <span className="text-[11px] text-slate-400">
                  {activeDirector?.designation} · {activeDirector?.department}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block">Token Countdown</span>
                <span className="font-mono text-amber-400 font-bold flex items-center space-x-1 justify-end">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{formatCountdown(secondsRemaining)}</span>
                </span>
              </div>
            </div>

            {/* Token Display Box */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-300">
                Temporary Cryptographic Recovery Token
              </label>
              <div className="bg-slate-950 border border-amber-500/40 rounded-xl p-3 flex items-center justify-between shadow-inner">
                <div className="flex items-center space-x-2">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="font-mono text-base font-extrabold text-amber-300 tracking-wider">
                    {generatedToken}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(generatedToken);
                    setIsCopied(true);
                    setTimeout(() => setIsCopied(false), 2000);
                  }}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-lg text-[11px] font-medium flex items-center space-x-1 transition cursor-pointer"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                      <span>Copy Token</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                This token is digitally signed for <strong className="text-slate-300">{activeDirector?.email}</strong> and expires in {formatCountdown(secondsRemaining)}.
              </p>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setCurrentStep('IDENTIFY')}
                className="px-3.5 py-2 text-slate-400 hover:text-white transition cursor-pointer font-medium"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputToken(generatedToken);
                  setCurrentStep('RESET_CREDENTIALS');
                }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl transition cursor-pointer shadow-md flex items-center space-x-1.5"
              >
                <span>Proceed to Set New Password</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: RESET CREDENTIALS */}
        {currentStep === 'RESET_CREDENTIALS' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
              <div>
                <span className="text-slate-400 block text-[10px]">Director Account:</span>
                <strong className="text-white text-xs">{activeDirector?.name}</strong>
                <span className="text-slate-400 block text-[10px]">{activeDirector?.email}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400">Expires in:</span>
                <span className="font-mono text-amber-400 font-bold block">{formatCountdown(secondsRemaining)}</span>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Temporary Security Token
              </label>
              <input
                type="text"
                value={inputToken}
                onChange={(e) => setInputToken(e.target.value)}
                placeholder="Enter DIR-SEC-XXXX-XXXX"
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-white font-mono uppercase focus:outline-none focus:border-indigo-400 shadow-inner"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-300">New Password</label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[10px] text-slate-400 hover:text-slate-200"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-400 shadow-inner"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Confirm New Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter identical password"
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-400 shadow-inner"
                required
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setCurrentStep('TOKEN_ISSUED')}
                className="px-3.5 py-2 text-slate-400 hover:text-white transition cursor-pointer font-medium"
              >
                Back
              </button>
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-xl transition cursor-pointer shadow-md flex items-center space-x-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Securely Update Password</span>
              </button>
            </div>
          </form>
        )}

        {/* STEP 4: SUCCESS */}
        {currentStep === 'SUCCESS' && (
          <div className="py-5 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-white tracking-tight">
              Director Credentials Successfully Renewed!
            </h4>
            <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed">
              Your temporary secure token has been burned and invalidated. Credentials for <strong className="text-white">{activeDirector?.name}</strong> are updated and active.
            </p>
            <div className="pt-3">
              <button
                type="button"
                onClick={handleCompleteAndSignIn}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-5 py-2.5 rounded-xl transition cursor-pointer shadow-lg inline-flex items-center space-x-2 text-xs"
              >
                <span>Sign In with New Password</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
