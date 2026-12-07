import React, { useState } from 'react';
import {
  X,
  Scale,
  ShieldCheck,
  Calendar,
  AlertTriangle,
  FileText,
  Sliders,
  ArrowUpRight,
  DownloadCloud,
  CheckCircle2,
  ExternalLink,
  BookOpen,
  Info,
} from 'lucide-react';
import { StatutoryModuleKey } from '../types/statutoryQuickActions';
import { STATUTORY_RULES_REGISTRY } from '../utils/statutoryRulesData';

interface StatutoryRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialModule?: StatutoryModuleKey;
  onNavigateTab: (tab: any) => void;
  onOpenConfig?: (tab?: any) => void;
  onDownloadChallan?: (moduleKey: StatutoryModuleKey) => void;
}

export const StatutoryRulesModal: React.FC<StatutoryRulesModalProps> = ({
  isOpen,
  onClose,
  initialModule = 'pf',
  onNavigateTab,
  onOpenConfig,
  onDownloadChallan,
}) => {
  const [activeKey, setActiveKey] = useState<StatutoryModuleKey>(initialModule);

  // Sync with initialModule when opening
  React.useEffect(() => {
    if (isOpen && initialModule) {
      setActiveKey(initialModule);
    }
  }, [isOpen, initialModule]);

  if (!isOpen) return null;

  const currentRule = STATUTORY_RULES_REGISTRY[activeKey] || STATUTORY_RULES_REGISTRY.pf;

  const navItems: { key: StatutoryModuleKey; label: string; badge: string; color: string }[] = [
    { key: 'pf', label: 'Provident Fund (EPFO)', badge: '12% + 12%', color: 'border-blue-500 text-blue-700' },
    { key: 'esi', label: 'ESIC (State Insurance)', badge: '0.75% + 3.25%', color: 'border-teal-500 text-teal-700' },
    { key: 'pt', label: 'Professional Tax (PT)', badge: 'State Slabs', color: 'border-emerald-500 text-emerald-700' },
    { key: 'tds', label: 'Income Tax TDS (Sec 192)', badge: '115BAC / Old', color: 'border-purple-500 text-purple-700' },
    { key: 'labour_code', label: 'Wage Code 2026 (50% Rule)', badge: 'Sec 2(y)', color: 'border-amber-500 text-amber-700' },
    { key: 'disbursement', label: 'NEFT Corporate Banking', badge: 'RBI Validated', color: 'border-indigo-500 text-indigo-700' },
    { key: 'total', label: 'Total Statutory Master', badge: 'Consolidated', color: 'border-slate-500 text-slate-700' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Top Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-white">
                  Statutory Regulations &amp; Legal Provisions
                </h2>
                <span className="text-[10px] font-bold bg-indigo-500/30 text-indigo-200 border border-indigo-400/40 px-2 py-0.5 rounded-full">
                  FY 2026–27
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Official regulatory formulas, contribution caps, penal provisions, and government submission criteria.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="Close Rules Window"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection Bar */}
        <div className="flex overflow-x-auto border-b border-slate-200 bg-slate-50/80 px-4 pt-2 gap-1.5 text-xs scrollbar-thin">
          {navItems.map((tab) => {
            const isActive = activeKey === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveKey(tab.key)}
                className={`px-3 py-2 rounded-t-xl font-bold whitespace-nowrap transition cursor-pointer flex items-center space-x-1.5 border-b-2 ${
                  isActive
                    ? 'bg-white text-indigo-950 border-indigo-600 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-100/70'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[10px] font-medium opacity-70 bg-slate-200/80 text-slate-700 px-1.5 py-0.2 rounded-full">
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-slate-800 text-xs">
          {/* Header Banner for Current Rule */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-extrabold uppercase text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                  {currentRule.shortName}
                </span>
                <span className="text-xs font-bold text-slate-500">
                  {currentRule.governingAct}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 mt-1.5">
                {currentRule.title}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Administered by: <strong>{currentRule.authority}</strong>
              </p>
            </div>

            {/* Quick Action Badges */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onDownloadChallan && (
                <button
                  onClick={() => onDownloadChallan(currentRule.moduleKey)}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold flex items-center space-x-1.5 transition cursor-pointer shadow-2xs"
                >
                  <DownloadCloud className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Download Challan</span>
                </button>
              )}

              {onOpenConfig && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenConfig(currentRule.configTab);
                  }}
                  className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg font-semibold flex items-center space-x-1.5 transition cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Adjust in Config</span>
                </button>
              )}

              <button
                onClick={() => {
                  onClose();
                  onNavigateTab(currentRule.navTab);
                }}
                className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg font-semibold flex items-center space-x-1.5 transition cursor-pointer"
              >
                <span>Open Module</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            </div>
          </div>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white p-3.5 rounded-xl border border-slate-200">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center">
                <Calendar className="w-3.5 h-3.5 mr-1 text-indigo-600" />
                Remittance Due Date
              </div>
              <div className="text-sm font-bold text-slate-900 mt-1">
                {currentRule.remittanceDueDate}
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center">
                <FileText className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                Statutory Return Form
              </div>
              <div className="text-sm font-bold text-slate-900 mt-1">
                {currentRule.statutoryForm}
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center">
                <Scale className="w-3.5 h-3.5 mr-1 text-blue-600" />
                Rate &amp; Split Structure
              </div>
              <div className="text-sm font-bold text-slate-900 mt-1">
                {currentRule.rateStructure}
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center">
                <ShieldCheck className="w-3.5 h-3.5 mr-1 text-amber-600" />
                Wage Ceiling / Slabs
              </div>
              <div className="text-sm font-bold text-slate-900 mt-1">
                {currentRule.wageCeiling}
              </div>
            </div>
          </div>

          {/* Penal Interest & Non-Compliance Warning Box */}
          <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-4">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-rose-900 text-xs uppercase tracking-wide">
                  Penal Interest &amp; Regulatory Consequences of Delayed Remittance
                </div>
                <div className="text-xs text-rose-800 mt-1 font-medium">
                  {currentRule.penalInterest}
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Legal Rules */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center">
              <BookOpen className="w-4 h-4 mr-1.5 text-indigo-600" />
              Statutory Provisions &amp; Implementation Details
            </h4>
            <div className="space-y-3">
              {currentRule.keyRules.map((r, idx) => (
                <div key={idx} className="bg-slate-50/70 border border-slate-200 rounded-xl p-3.5">
                  <div className="font-bold text-slate-900 text-xs">{r.heading}</div>
                  <p className="text-slate-600 mt-1 leading-relaxed text-xs">{r.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Critical Operational Conditions */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center">
              <CheckCircle2 className="w-4 h-4 mr-1.5 text-emerald-600" />
              Operational Compliance Checklist
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {currentRule.criticalConditions.map((cond, cIdx) => (
                <div
                  key={cIdx}
                  className="flex items-start space-x-2 bg-white border border-slate-200 p-2.5 rounded-xl"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0 mt-1.5" />
                  <span className="text-slate-700 text-xs font-medium">{cond}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs text-slate-500">
            <Info className="w-3.5 h-3.5 text-indigo-600" />
            <span>Updated in accordance with Indian Ministry of Labour &amp; CBDT guidelines for FY 2026–27.</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
