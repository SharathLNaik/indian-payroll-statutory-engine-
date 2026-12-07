import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Compass,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Users,
  HelpCircle,
  Calculator,
  FileText,
  Sparkles,
  Layers,
  Zap,
} from 'lucide-react';

interface FresherGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab: (tab: string) => void;
}

export const FresherGuideModal: React.FC<FresherGuideModalProps> = ({
  isOpen,
  onClose,
  onNavigateTab,
}) => {
  const [activeTab, setActiveTab] = useState<'walkthrough' | 'formulas' | 'sop' | 'faq'>('walkthrough');

  if (!isOpen) return null;

  const steps = [
    {
      title: '1. Select Month & Ingest Data',
      desc: 'Pick your active payroll month and upload your monthly register or load sample demo data.',
      tab: 'upload',
      icon: <Compass className="w-5 h-5 text-blue-400" />,
    },
    {
      title: '2. Validate Gross & Deductions',
      desc: 'Run automated validation checks for PAN, Aadhaar, bank accounts, and 50% wage code compliance.',
      tab: 'validation',
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-400" />,
    },
    {
      title: '3. Statutory Calculations (PF, ESI, PT, TDS)',
      desc: 'Compute compliance liabilities under EPFO (₹25K ceiling), ESIC, professional tax slabs, and Section 192 TDS.',
      tab: 'pf',
      icon: <ShieldCheck className="w-5 h-5 text-purple-400" />,
    },
    {
      title: '4. Executive Reports & NEFT Payouts',
      desc: 'Review department cost summaries, bank transfer registers, and variance audit reports.',
      tab: 'reports',
      icon: <Users className="w-5 h-5 text-amber-400" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[88vh] text-slate-100">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shadow-inner">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-white tracking-tight">Fresher's Onboarding &amp; Quick Handbook</h3>
                <span className="text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full">
                  Zero Confusion Guide
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Step-by-step standard operating procedures &amp; formula cheat sheet for new HR &amp; Payroll members</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 border-b border-slate-800 bg-slate-950/60 flex space-x-2 overflow-x-auto text-xs font-semibold">
          {[
            { id: 'walkthrough', label: '🚀 3-Step Walkthrough' },
            { id: 'formulas', label: '📐 Formula Cheat Sheet' },
            { id: 'sop', label: '📋 Standard Operating Procedures' },
            { id: 'faq', label: '❓ Fresher FAQs' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`py-3 px-4 border-b-2 transition whitespace-nowrap cursor-pointer ${
                activeTab === t.id
                  ? 'border-amber-400 text-amber-300 bg-amber-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">

          {/* TAB 1: WALKTHROUGH */}
          {activeTab === 'walkthrough' && (
            <div className="space-y-4">
              <div className="bg-amber-500/15 border border-amber-500/30 rounded-2xl p-4 text-xs text-amber-200 leading-relaxed">
                <strong>Welcome Aboard!</strong> This platform manages complete monthly payroll processing, biometric attendance synchronization, 50% wage code checks, and statutory tax compliance (PF, ESI, PT, TDS) with a secure three-layer audit architecture.
              </div>

              <div className="space-y-3">
                {steps.map((s, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-amber-500/40 transition-all group gap-3"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 mt-0.5 shadow-inner">
                        {s.icon}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-100 group-hover:text-amber-300 transition-colors">
                          {s.title}
                        </h4>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{s.desc}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        onClose();
                        onNavigateTab(s.tab);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-md shrink-0"
                    >
                      <span>Go</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: FORMULA CHEAT SHEET */}
          {activeTab === 'formulas' && (
            <div className="space-y-4 text-xs">
              <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-amber-300 flex items-center space-x-1.5">
                  <Calculator className="w-4 h-4 text-amber-400" />
                  <span>1. 50% Wage Code Rule (Deemed Remuneration)</span>
                </h4>
                <p className="text-slate-300 leading-relaxed">
                  Basic + DA must constitute at least 50% of total remuneration (CTC). If basic is less than 50% of gross, the system automatically flags or adjusts the wage base for Provident Fund and Gratuity calculations.
                </p>
                <div className="font-mono bg-slate-900 p-2.5 rounded-xl text-cyan-300 border border-slate-800">
                  Minimum Basic = Gross Salary × 0.50
                </div>
              </div>

              <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-amber-300 flex items-center space-x-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>2. Provident Fund (EPF &amp; EPS)</span>
                </h4>
                <p className="text-slate-300 leading-relaxed">
                  Employee contribution is 12% of Basic wages. Under the 2026 Code on Social Security, the statutory wage ceiling is updated to <strong>₹25,000/month</strong> (or actual basic if lower).
                </p>
                <div className="font-mono bg-slate-900 p-2.5 rounded-xl text-cyan-300 border border-slate-800">
                  Employee PF = Min(Basic, ₹25,000) × 12%
                </div>
              </div>

              <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-amber-300 flex items-center space-x-1.5">
                  <FileText className="w-4 h-4 text-amber-400" />
                  <span>3. Income Tax TDS (Section 192)</span>
                </h4>
                <p className="text-slate-300 leading-relaxed">
                  Calculated monthly on projected annual taxable income after standard deduction (₹75,000 under New Tax Regime) and Chapter VI-A deductions (80C, 80D, etc.).
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: SOP */}
          {activeTab === 'sop' && (
            <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
              <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-amber-300">Monthly Payroll Processing Checklist</h4>
                <ul className="list-disc pl-4 space-y-1.5">
                  <li><strong>Day 1-3:</strong> Ingest attendance and biometric punch registers in the <em>Upload</em> module.</li>
                  <li><strong>Day 4-5:</strong> Review mismatch flags and verify LOP days in the <em>Validation</em> module.</li>
                  <li><strong>Day 6-7:</strong> Verify EPFO ECR and ESIC Form 5 calculations.</li>
                  <li><strong>Day 8:</strong> Generate bank NEFT payment file and distribute PDF payslips to employees.</li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 4: FAQ */}
          {activeTab === 'faq' && (
            <div className="space-y-3 text-xs">
              <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800">
                <strong className="text-white block mb-1">Q: What should I do if a gross salary mismatch is flagged?</strong>
                <p className="text-slate-400">A: Check whether allowances or arrears were updated in the raw register. You can use 1-click auto-fix in the Validation module.</p>
              </div>

              <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800">
                <strong className="text-white block mb-1">Q: How do I archive past payroll records?</strong>
                <p className="text-slate-400">A: Use the 5-Year Payroll Archive module to commit monthly registers into the JSON database and export immutable backup JSON files.</p>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4 text-amber-400" />
            <span>Need more help? Explore the User Manual &amp; SOP tab.</span>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition cursor-pointer"
          >
            Close Handbook
          </button>
        </div>

      </div>
    </div>
  );
};
