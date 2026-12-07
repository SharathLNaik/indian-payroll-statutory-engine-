import React, { useState } from 'react';
import {
  X,
  Sliders,
  Clock,
  Briefcase,
  ShieldCheck,
  Building2,
  CheckCircle2,
  RotateCcw,
  Save,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { CompanyHRConfig } from '../types/companyDashboard';
import { DEFAULT_COMPANY_HR_CONFIG } from '../utils/dashboardDiscrepancyEngine';

interface CompanyHRConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: CompanyHRConfig;
  onSaveConfig: (updated: CompanyHRConfig) => void;
  initialTab?: 'FRONT_END' | 'BACK_END' | 'LABOUR_CODE' | 'STATUTORY' | 'COMPANY';
}

export const CompanyHRConfigModal: React.FC<CompanyHRConfigModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  initialTab = 'FRONT_END',
}) => {
  const [activeTab, setActiveTab] = useState<
    'FRONT_END' | 'BACK_END' | 'LABOUR_CODE' | 'STATUTORY' | 'COMPANY'
  >(initialTab);

  React.useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  const [form, setForm] = useState<CompanyHRConfig>({ ...config });
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleChange = (field: keyof CompanyHRConfig, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    onSaveConfig(form);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 900);
  };

  const handleReset = () => {
    setForm({ ...DEFAULT_COMPANY_HR_CONFIG });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-400/30 flex items-center justify-center text-indigo-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center">
                Company HR Policy & System Configuration
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Configure Front-End & Back-End shifts, Labour Code 50% rules, Statutory caps, and Bank disbursement parameters.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50/80 px-6 pt-3 gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('FRONT_END')}
            className={`pb-3 px-3 text-xs font-semibold border-b-2 flex items-center space-x-1.5 transition whitespace-nowrap ${
              activeTab === 'FRONT_END'
                ? 'border-indigo-600 text-indigo-700 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>1. Front-End Shift & Grace</span>
          </button>

          <button
            onClick={() => setActiveTab('BACK_END')}
            className={`pb-3 px-3 text-xs font-semibold border-b-2 flex items-center space-x-1.5 transition whitespace-nowrap ${
              activeTab === 'BACK_END'
                ? 'border-indigo-600 text-indigo-700 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>2. Back-End Flexi & 48h Target</span>
          </button>

          <button
            onClick={() => setActiveTab('LABOUR_CODE')}
            className={`pb-3 px-3 text-xs font-semibold border-b-2 flex items-center space-x-1.5 transition whitespace-nowrap ${
              activeTab === 'LABOUR_CODE'
                ? 'border-indigo-600 text-indigo-700 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>3. Labour Code 2026 (50% Rule)</span>
          </button>

          <button
            onClick={() => setActiveTab('STATUTORY')}
            className={`pb-3 px-3 text-xs font-semibold border-b-2 flex items-center space-x-1.5 transition whitespace-nowrap ${
              activeTab === 'STATUTORY'
                ? 'border-indigo-600 text-indigo-700 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>4. PF, ESI, PT & TDS Caps</span>
          </button>

          <button
            onClick={() => setActiveTab('COMPANY')}
            className={`pb-3 px-3 text-xs font-semibold border-b-2 flex items-center space-x-1.5 transition whitespace-nowrap ${
              activeTab === 'COMPANY'
                ? 'border-indigo-600 text-indigo-700 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>5. Company & NEFT Master</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 text-xs space-y-6">
          {/* TAB 1: FRONT-END CONFIGURATION */}
          {activeTab === 'FRONT_END' && (
            <div className="space-y-5">
              <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3.5 flex items-start space-x-2.5">
                <Clock className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <p className="text-indigo-900">
                  <strong>Front-End Operations Policy:</strong> Fixed shift working hours for customer-facing and operational roles. Punch-ins between 09:30 and 09:45 consume from the 6 monthly grace instances. The 7th+ late arrival incurs a Loss of Pay (LOP) penalty.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Front-End Shift Start Time (Fixed)
                  </label>
                  <input
                    type="time"
                    value={form.frontEndShiftStart}
                    onChange={(e) => handleChange('frontEndShiftStart', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">Default: 09:30 AM</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Front-End Shift End Time (Fixed)
                  </label>
                  <input
                    type="time"
                    value={form.frontEndShiftEnd}
                    onChange={(e) => handleChange('frontEndShiftEnd', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">Default: 18:30 PM (9.0h shift)</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Grace Late Arrival Window (Minutes)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="60"
                    value={form.frontEndGraceMinutes}
                    onChange={(e) => handleChange('frontEndGraceMinutes', Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Default: 15 mins (punches up to 09:45 AM allowed under grace)
                  </span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Max Allowed Grace Instances (Per Month)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={form.frontEndMaxGraceInstances}
                    onChange={(e) =>
                      handleChange('frontEndMaxGraceInstances', Number(e.target.value))
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Default: 6 instances/month as specified in company roster policy
                  </span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Penalty on 7th+ Late Arrival
                  </label>
                  <select
                    value={form.frontEndPenaltyPolicy}
                    onChange={(e) =>
                      handleChange('frontEndPenaltyPolicy', e.target.value as any)
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="HALF_DAY_LOP">0.5 Day Loss of Pay (Half-Day LOP)</option>
                    <option value="FULL_DAY_LOP">1.0 Day Loss of Pay (Full-Day LOP)</option>
                    <option value="WARNING_NOTICE">HR Formal Advisory Notice (No Salary Cut)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Front-End Saturday Working Policy
                  </label>
                  <select
                    value={form.frontEndSaturdayPolicy}
                    onChange={(e) =>
                      handleChange('frontEndSaturdayPolicy', e.target.value as any)
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="HALF_DAY_SHIFT">Half-Day Shift (09:30 AM - 02:00 PM)</option>
                    <option value="FULL_SHIFT">Full Shift (09:30 AM - 06:30 PM)</option>
                    <option value="ROTATING_OFF">Alternate / Rotating Saturday Off</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BACK-END CONFIGURATION */}
          {activeTab === 'BACK_END' && (
            <div className="space-y-5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-start space-x-2.5">
                <Briefcase className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-emerald-900">
                  <strong>Back-End Flexi Operations Policy:</strong> Flexible work window between 08:00 AM and 08:00 PM. Employees must log 9.0 hours daily (including 1.0 hour automatic lunch deduction = 8.0h net productive). Logging &ge; 48.0 productive hours Mon&ndash;Fri qualifies for Saturday Week-Off with zero LOP.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Earliest Punch-In Window (Start)
                  </label>
                  <input
                    type="time"
                    value={form.backEndWindowStart}
                    onChange={(e) => handleChange('backEndWindowStart', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">Default: 08:00 AM</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Latest Punch-Out Window (End)
                  </label>
                  <input
                    type="time"
                    value={form.backEndWindowEnd}
                    onChange={(e) => handleChange('backEndWindowEnd', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">Default: 20:00 PM (8:00 PM)</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Daily In-Office Hours (Gross incl. Lunch)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="7"
                    max="12"
                    value={form.backEndDailyHoursInclLunch}
                    onChange={(e) =>
                      handleChange('backEndDailyHoursInclLunch', Number(e.target.value))
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">Default: 9.0 hours daily</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Mandatory Lunch Break Deduction (Minutes)
                  </label>
                  <input
                    type="number"
                    min="30"
                    max="90"
                    value={form.backEndLunchMinutes}
                    onChange={(e) => handleChange('backEndLunchMinutes', Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Default: 60 mins (Auto-deducted to compute net productive hours)
                  </span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Weekly Hours Target for Saturday Week-Off
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="40"
                    max="60"
                    value={form.backEndWeeklyHoursThresholdForSatOff}
                    onChange={(e) =>
                      handleChange(
                        'backEndWeeklyHoursThresholdForSatOff',
                        Number(e.target.value)
                      )
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Default: 48.0 hours net work between Monday &amp; Friday
                  </span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Action if Weekly Hours &lt; 48.0 Hours
                  </label>
                  <select
                    value={form.backEndShortfallPolicy}
                    onChange={(e) =>
                      handleChange('backEndShortfallPolicy', e.target.value as any)
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="REQUIRE_SATURDAY_SHIFT">
                      Require Saturday Half-Day Shift to Compensate
                    </option>
                    <option value="DEDUCT_1_LOP">
                      Deduct 1.0 Day Loss of Pay (LOP) from Payroll
                    </option>
                    <option value="SUPERVISOR_DISCRETION">
                      Supervisor / Team Lead Discretionary Regularization
                    </option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LABOUR CODE 2026 (50% WAGE RULE) */}
          {activeTab === 'LABOUR_CODE' && (
            <div className="space-y-5">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start space-x-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-amber-900">
                  <strong>Indian Labour Code 2026 (Wage Code 50% Rule):</strong> Section 2(y) stipulates that Wages (Basic + DA + Retaining Allowance) must constitute at least 50% of Total Remuneration (CTC / Gross). If allowances exceed 50%, the surplus is deemed as wages for PF, ESIC, and Gratuity liability computations.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Minimum Basic Wage Ratio (% of Gross)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="1"
                      min="40"
                      max="70"
                      value={form.minimumBasicWagePct}
                      onChange={(e) =>
                        handleChange('minimumBasicWagePct', Number(e.target.value))
                      }
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 pr-8 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                    />
                    <span className="absolute right-3 top-2 text-slate-500 font-bold">%</span>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Statutory threshold: 50.0%
                  </span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Wage Code Compliance Mode
                  </label>
                  <select
                    value={form.wageCodeEnforcementMode}
                    onChange={(e) =>
                      handleChange('wageCodeEnforcementMode', e.target.value as any)
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="STRICT_AUTO_DEEM">
                      Strict Mode: Auto-Deem excess allowances into Wages &amp; PF
                    </option>
                    <option value="ADVISORY_FLAG">
                      Advisory Mode: Flag shortfall in Dashboard audit without modifying take-home
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Gratuity Annual Accrual Rate
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      value={form.gratuityAccrualPct}
                      onChange={(e) =>
                        handleChange('gratuityAccrualPct', Number(e.target.value))
                      }
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 pr-8 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                    />
                    <span className="absolute right-3 top-2 text-slate-500 font-bold">%</span>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Standard formula: 15 days out of 26 = 4.81% of Basic statutory wage
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: STATUTORY CAPS & TAXATION */}
          {activeTab === 'STATUTORY' && (
            <div className="space-y-5">
              <div className="bg-slate-100 border border-slate-200 rounded-xl p-3.5 flex items-start space-x-2.5">
                <ShieldCheck className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                <p className="text-slate-700">
                  <strong>Statutory Ceilings &amp; Tax Defaults:</strong> Controls EPFO ECR calculations, ESIC ₹21,000 gross qualification rules, state-level Professional Tax (PT), and Section 206AA penal rate enforcement.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-700">
                      EPF Statutory Wage Ceiling (₹)
                    </label>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-sm border border-emerald-200">
                      New Labour Code
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 mb-1.5">
                    <button
                      type="button"
                      onClick={() => handleChange('pfStatutoryWageCeiling', 25000)}
                      className={`text-[11px] px-2 py-0.5 rounded font-bold border transition ${
                        form.pfStatutoryWageCeiling === 25000
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      ₹25,000 (New Code)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChange('pfStatutoryWageCeiling', 15000)}
                      className={`text-[11px] px-2 py-0.5 rounded font-bold border transition ${
                        form.pfStatutoryWageCeiling === 15000
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      ₹15,000 (Legacy)
                    </button>
                  </div>
                  <input
                    type="number"
                    step="500"
                    value={form.pfStatutoryWageCeiling}
                    onChange={(e) =>
                      handleChange('pfStatutoryWageCeiling', Number(e.target.value))
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Under Code on Social Security 2026, threshold is enhanced to ₹25,000 (Max EE share = ₹3,000/mo)
                  </span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Apply PF Wage Ceiling Cap
                  </label>
                  <select
                    value={form.applyPfWageCeiling ? 'YES' : 'NO'}
                    onChange={(e) =>
                      handleChange('applyPfWageCeiling', e.target.value === 'YES')
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="YES">
                      Yes - Cap PF Wages at ₹{form.pfStatutoryWageCeiling?.toLocaleString('en-IN') || '25,000'} (Max ₹{(form.pfStatutoryWageCeiling * 0.12).toLocaleString('en-IN')}/mo)
                    </option>
                    <option value="NO">No - Calculate 12% on Actual Full Basic Wage</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    ESIC Gross Monthly Wage Threshold (₹)
                  </label>
                  <input
                    type="number"
                    step="500"
                    value={form.esiGrossThreshold}
                    onChange={(e) =>
                      handleChange('esiGrossThreshold', Number(e.target.value))
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    ESIC statutory coverage limit: ₹21,000/month (EE 0.75%, ER 3.25%)
                  </span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Default Professional Tax (PT) State
                  </label>
                  <select
                    value={form.defaultPtState}
                    onChange={(e) => handleChange('defaultPtState', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="Karnataka">Karnataka (₹200 for Gross &gt; ₹15,000)</option>
                    <option value="Maharashtra">Maharashtra (₹200 / ₹300 Feb)</option>
                    <option value="Telangana">Telangana (₹150 - ₹200)</option>
                    <option value="Delhi">Delhi (Exempt / No PT)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Default Employee Income Tax Regime
                  </label>
                  <select
                    value={form.defaultTaxRegime}
                    onChange={(e) =>
                      handleChange('defaultTaxRegime', e.target.value as any)
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="NEW_REGIME_115BAC">
                      New Tax Regime (Section 115BAC - ₹75k Standard Deduction)
                    </option>
                    <option value="OLD_REGIME">
                      Old Tax Regime (Section 80C, 80D &amp; HRA Exemptions)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Section 206AA Penal Rate Enforcement (Missing PAN)
                  </label>
                  <select
                    value={form.enforceSection206AA ? 'YES' : 'NO'}
                    onChange={(e) =>
                      handleChange('enforceSection206AA', e.target.value === 'YES')
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="YES">
                      Enforce: Deduct Flat 20.00% TDS if PAN is Missing / Invalid
                    </option>
                    <option value="NO">Allow Normal Slab Deduction (Warning Only)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: COMPANY MASTER & NEFT CREDENTIALS */}
          {activeTab === 'COMPANY' && (
            <div className="space-y-5">
              <div className="bg-slate-100 border border-slate-200 rounded-xl p-3.5 flex items-start space-x-2.5">
                <Building2 className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                <p className="text-slate-700">
                  <strong>Company Master &amp; Disbursement Bank:</strong> Identifiers used in corporate payslips, government challans (EPFO ECR, ESIC Monthly Return), and bank NEFT payment files.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Company Registered Entity Name
                  </label>
                  <input
                    type="text"
                    value={form.companyName}
                    onChange={(e) => handleChange('companyName', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Corporate CIN</label>
                  <input
                    type="text"
                    value={form.cinNumber}
                    onChange={(e) => handleChange('cinNumber', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Income Tax TAN</label>
                  <input
                    type="text"
                    value={form.tanNumber}
                    onChange={(e) => handleChange('tanNumber', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">GSTIN Number</label>
                  <input
                    type="text"
                    value={form.gstinNumber}
                    onChange={(e) => handleChange('gstinNumber', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Primary Corporate Payout Bank
                  </label>
                  <input
                    type="text"
                    value={form.disbursementBankName}
                    onChange={(e) => handleChange('disbursementBankName', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Corporate Debit Account Number
                  </label>
                  <input
                    type="text"
                    value={form.disbursementAccountNumber}
                    onChange={(e) =>
                      handleChange('disbursementAccountNumber', e.target.value)
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Debit Account IFSC Code
                  </label>
                  <input
                    type="text"
                    value={form.disbursementIfsc}
                    onChange={(e) => handleChange('disbursementIfsc', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Disbursement Channel
                  </label>
                  <select
                    value={form.disbursementPaymentMode}
                    onChange={(e) =>
                      handleChange('disbursementPaymentMode', e.target.value as any)
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="CORPORATE_NEFT">Corporate NEFT / RTGS (Batch File)</option>
                    <option value="H2H_SFTP">Host-to-Host (H2H) SFTP Direct Integration</option>
                    <option value="CMS_BATCH">Bank CMS Batch Upload</option>
                  </select>
                </div>
              </div>

              {/* MONTHLY PAYROLL TIMELINE & CRITICAL PROCESSING DATES */}
              <div className="mt-6 pt-5 border-t border-slate-200">
                <div className="flex items-center space-x-2 text-xs font-bold text-indigo-900 mb-1">
                  <span>MONTHLY PAYROLL TIMELINE &amp; CRITICAL PROCESSING DATES</span>
                </div>
                <p className="text-[11px] text-slate-500 mb-3">
                  Configures the critical cycle milestones displayed on the Dashboard Payroll Timeline: new hire cutoff, attendance lock, salary disbursement, and statutory remittance dates.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 text-[11px]">
                      Cutoff for New Hires (Day of Month)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={form.newHireCutoffDate ?? 22}
                        onChange={(e) =>
                          handleChange('newHireCutoffDate', parseInt(e.target.value) || 22)
                        }
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                      />
                      <span className="absolute right-3 top-2 text-[10px] text-slate-400">th of month</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Joinees after this date process in next pay run.
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 text-[11px]">
                      Attendance &amp; Payroll Cutoff Date
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={form.payrollCutoffDate}
                        onChange={(e) =>
                          handleChange('payrollCutoffDate', parseInt(e.target.value) || 25)
                        }
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                      />
                      <span className="absolute right-3 top-2 text-[10px] text-slate-400">th of month</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Biometric punch &amp; leave freeze day.
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 text-[11px]">
                      Final Pay Disbursement Date
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={form.salaryCreditDate}
                        onChange={(e) =>
                          handleChange('salaryCreditDate', parseInt(e.target.value) || 30)
                        }
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                      />
                      <span className="absolute right-3 top-2 text-[10px] text-slate-400">th of month</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Corporate NEFT salary credit date.
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 text-[11px]">
                      Statutory Submission (EPFO / ESIC)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={form.statutorySubmissionDate ?? 15}
                        onChange={(e) =>
                          handleChange('statutorySubmissionDate', parseInt(e.target.value) || 15)
                        }
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                      />
                      <span className="absolute right-3 top-2 text-[10px] text-slate-400">th next mo</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Statutory EPFO ECR &amp; ESIC Challan due date.
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 text-[11px]">
                      TDS Remittance Deadline (ITNS 281)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={form.tdsSubmissionDate ?? 7}
                        onChange={(e) =>
                          handleChange('tdsSubmissionDate', parseInt(e.target.value) || 7)
                        }
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                      />
                      <span className="absolute right-3 top-2 text-[10px] text-slate-400">th next mo</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Income Tax Section 192 TDS deposit deadline.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            onClick={handleReset}
            className="flex items-center text-slate-600 hover:text-slate-900 text-xs font-semibold px-3 py-2 rounded-lg hover:bg-slate-200/60 transition"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset to Standard Defaults
          </button>

          <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition"
            >
              Cancel
            </button>

            <button
              onClick={handleSave}
              className="flex items-center justify-center px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition active:scale-95"
            >
              {savedSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-1.5 text-white" />
                  Saved &amp; Applied!
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-1.5" />
                  Save &amp; Apply to System
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
