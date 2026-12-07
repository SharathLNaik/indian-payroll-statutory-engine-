import React, { useState } from 'react';
import {
  Building2,
  X,
  Upload,
  CheckCircle2,
  ShieldCheck,
  Landmark,
  MapPin,
  Briefcase,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { CompanyHRConfig } from '../types/companyDashboard';

interface CompanyRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: CompanyHRConfig;
  onSaveConfig: (updated: CompanyHRConfig) => void;
  isFirstTimeRegistration?: boolean;
}

export const CompanyRegistrationModal: React.FC<CompanyRegistrationModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  isFirstTimeRegistration = false,
}) => {
  const [step, setStep] = useState<number>(1);
  const [form, setForm] = useState<CompanyHRConfig & { logoUrl?: string; address?: string; email?: string; phone?: string; website?: string }>({
    ...config,
    logoUrl: (config as any).logoUrl || '',
    address: (config as any).address || '100, RMZ Infinity, Outer Ring Road, Bangalore - 560016',
    email: (config as any).email || 'payroll@company.com',
    phone: (config as any).phone || '+91 80 4567 8900',
    website: (config as any).website || 'https://www.company.com',
  });
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleChange = (field: string, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleLogoUploadMock = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        if (uploadEvent.target?.result) {
          handleChange('logoUrl', uploadEvent.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCompleteRegistration = () => {
    onSaveConfig(form);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 text-white px-6 py-5 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center space-x-2">
                <span>{isFirstTimeRegistration ? '🎉 Company Registration & Setup' : 'Add / Register New Company Entity'}</span>
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Configure legal entity identifiers, registered address, statutory IDs, and official company logo.
              </p>
            </div>
          </div>
          {!isFirstTimeRegistration && (
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/10 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Step Indicator */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 flex items-center justify-between text-xs font-semibold text-slate-600 shrink-0">
          <div className="flex items-center space-x-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${step === 1 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>1</span>
            <span className={step === 1 ? 'text-blue-900 font-bold' : ''}>Entity Details</span>
          </div>
          <span className="text-slate-300">›</span>
          <div className="flex items-center space-x-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${step === 2 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>2</span>
            <span className={step === 2 ? 'text-blue-900 font-bold' : ''}>Address &amp; Contact</span>
          </div>
          <span className="text-slate-300">›</span>
          <div className="flex items-center space-x-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${step === 3 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>3</span>
            <span className={step === 3 ? 'text-blue-900 font-bold' : ''}>Statutory &amp; Bank</span>
          </div>
          <span className="text-slate-300">›</span>
          <div className="flex items-center space-x-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${step === 4 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>4</span>
            <span className={step === 4 ? 'text-blue-900 font-bold' : ''}>Logo &amp; Branding</span>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {savedSuccess && (
            <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 flex items-center space-x-3 text-emerald-800 animate-fadeIn">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              <div>
                <div className="font-bold text-sm">Company Registration Saved Successfully!</div>
                <div className="text-xs text-emerald-700">Updating payroll registry, payslips, and statutory headers...</div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4 animate-fadeIn">
              <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-3.5 flex items-start space-x-3">
                <Sparkles className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div className="text-xs text-blue-900">
                  Enter your official corporate entity names. These will automatically appear across employee payslips, EPFO ECR files, ESIC returns, and management reports.
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Company Trade Name / Brand Name *</label>
                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) => handleChange('companyName', e.target.value)}
                  placeholder="e.g. NexGen Technologies India Pvt Ltd"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-medium focus:bg-white focus:border-blue-500 focus:outline-none shadow-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">CIN / Registration Number</label>
                  <input
                    type="text"
                    value={form.cinNumber}
                    onChange={(e) => handleChange('cinNumber', e.target.value)}
                    placeholder="U72900KA2026PTC000000"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono font-medium focus:bg-white focus:border-blue-500 focus:outline-none shadow-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">TAN Number</label>
                  <input
                    type="text"
                    value={form.tanNumber}
                    onChange={(e) => handleChange('tanNumber', e.target.value)}
                    placeholder="BLRN09876E"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono font-medium focus:bg-white focus:border-blue-500 focus:outline-none shadow-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-fadeIn">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Registered Office Address *</label>
                <textarea
                  rows={3}
                  value={form.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  placeholder="Enter building, street, city, state and postal PIN code..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-800 font-medium focus:bg-white focus:border-blue-500 focus:outline-none shadow-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Official Email ID</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    placeholder="payroll@company.com"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-medium focus:bg-white focus:border-blue-500 focus:outline-none shadow-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    placeholder="+91 80 4567 8900"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-medium focus:bg-white focus:border-blue-500 focus:outline-none shadow-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Corporate Website</label>
                <input
                  type="text"
                  value={form.website}
                  onChange={(e) => handleChange('website', e.target.value)}
                  placeholder="https://www.company.com"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-medium focus:bg-white focus:border-blue-500 focus:outline-none shadow-xs"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-fadeIn">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">GSTIN Number</label>
                  <input
                    type="text"
                    value={form.gstinNumber}
                    onChange={(e) => handleChange('gstinNumber', e.target.value)}
                    placeholder="29AABCN1234F1Z5"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono font-medium focus:bg-white focus:border-blue-500 focus:outline-none shadow-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">PAN Number</label>
                  <input
                    type="text"
                    value={form.panNumber}
                    onChange={(e) => handleChange('panNumber', e.target.value)}
                    placeholder="AABCN1234F"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono font-medium focus:bg-white focus:border-blue-500 focus:outline-none shadow-xs"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">Disbursement Bank Account</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={form.disbursementBankName}
                      onChange={(e) => handleChange('disbursementBankName', e.target.value)}
                      placeholder="HDFC Bank"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Account Number</label>
                    <input
                      type="text"
                      value={form.disbursementAccountNumber}
                      onChange={(e) => handleChange('disbursementAccountNumber', e.target.value)}
                      placeholder="50200000000000"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">IFSC Code</label>
                    <input
                      type="text"
                      value={form.disbursementIfsc}
                      onChange={(e) => handleChange('disbursementIfsc', e.target.value)}
                      placeholder="HDFC0000123"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4 animate-fadeIn">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Company Logo &amp; Branding</h4>
              <div className="flex items-center space-x-6 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center text-white font-black text-xl shadow-md border border-cyan-300 overflow-hidden shrink-0">
                  {form.logoUrl ? (
                    <img src={form.logoUrl} alt="Logo Preview" className="w-full h-full object-cover" />
                  ) : (
                    <span>{form.companyName ? form.companyName.slice(0, 2).toUpperCase() : 'HP'}</span>
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <div className="text-xs font-semibold text-slate-800">Upload Company Logo (PNG, JPG, SVG)</div>
                  <div className="text-[11px] text-slate-500">Recommended size: 200x200px. Appears on all payslips, statutory returns, and dashboard header.</div>
                  <label className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer shadow-xs">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Logo File</span>
                    <input type="file" accept="image/*" onChange={handleLogoUploadMock} className="hidden" />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Or Provide Image Logo URL</label>
                <input
                  type="text"
                  value={form.logoUrl}
                  onChange={(e) => handleChange('logoUrl', e.target.value)}
                  placeholder="https://example.com/logo.png"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium focus:bg-white focus:border-blue-500 focus:outline-none shadow-xs"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between shrink-0">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="flex items-center space-x-1 px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <div></div>
          )}

          <div className="flex items-center space-x-3">
            {!isFirstTimeRegistration && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-200 text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer shadow-md"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCompleteRegistration}
                className="flex items-center space-x-1.5 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer shadow-md"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isFirstTimeRegistration ? 'Complete Setup & Launch Suite' : 'Save Company Registration'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
