import React, { useState, useEffect } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Compass,
  ArrowRight,
  Download,
  Printer,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  TrendingUp,
  Layers,
  ShieldCheck,
  Building2,
  Users,
  Clock,
  FileSpreadsheet,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  MANAGEMENT_TOUR_STOPS,
  ManagementTourStop,
  generateManagementTourBriefingMarkdown,
} from '../data/managementTourData';

export interface ManagementTourModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab?: (tab: string) => void;
  currentMonth: string;
  initialStepIndex?: number;
}

export const ManagementTourModal: React.FC<ManagementTourModalProps> = ({
  isOpen,
  onClose,
  onNavigateTab,
  currentMonth,
  initialStepIndex = 0,
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(initialStepIndex);

  // Sync initial step index when opening
  useEffect(() => {
    if (isOpen) {
      setCurrentStepIndex(Math.max(0, Math.min(initialStepIndex, MANAGEMENT_TOUR_STOPS.length - 1)));
    }
  }, [isOpen, initialStepIndex]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        setCurrentStepIndex((prev) => Math.min(prev + 1, MANAGEMENT_TOUR_STOPS.length - 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setCurrentStepIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentStop: ManagementTourStop = MANAGEMENT_TOUR_STOPS[currentStepIndex];
  const progressPercent = Math.round(((currentStepIndex + 1) / MANAGEMENT_TOUR_STOPS.length) * 100);

  const handleNext = () => {
    if (currentStepIndex < MANAGEMENT_TOUR_STOPS.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  const handleJumpToLiveModule = () => {
    if (onNavigateTab && currentStop.targetTab) {
      onNavigateTab(currentStop.targetTab);
      onClose();
    }
  };

  const handleDownloadBriefing = () => {
    const md = generateManagementTourBriefingMarkdown(currentMonth);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Executive_Management_App_Tour_${currentMonth.replace(/\s+/g, '_')}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getCategoryBadgeClass = (category: ManagementTourStop['category']) => {
    switch (category) {
      case 'FINANCE':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'COMPLIANCE':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'OPERATIONS':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'PEOPLE':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'GOVERNANCE':
      default:
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    }
  };

  return (
    <div
      id="management-tour-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn"
    >
      <div
        id="management-tour-modal-container"
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Top Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-indigo-600 to-cyan-500 rounded-xl text-white shadow-md">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold">Executive Application Tour</h2>
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 text-[10px] font-bold uppercase tracking-wider">
                  For Leadership &amp; CFO
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Strategic overview of the 3-Layer Single Source of Truth architecture and executive modules
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadBriefing}
              title="Download executive briefing (.md / text)"
              className="text-xs hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Brief</span>
            </button>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-100 h-1.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-indigo-600 via-blue-500 to-cyan-400 h-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Sub-Header: Step Navigation Pills */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-2.5 flex items-center justify-between overflow-x-auto gap-2">
          <div className="flex items-center gap-1.5">
            {MANAGEMENT_TOUR_STOPS.map((stop, idx) => (
              <button
                key={stop.id}
                onClick={() => setCurrentStepIndex(idx)}
                className={`w-7 h-7 rounded-lg text-xs font-bold transition flex items-center justify-center cursor-pointer ${
                  idx === currentStepIndex
                    ? 'bg-indigo-600 text-white shadow-xs scale-105'
                    : idx < currentStepIndex
                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                }`}
                title={`Step ${stop.step}: ${stop.title}`}
              >
                {idx < currentStepIndex ? '✓' : stop.step}
              </button>
            ))}
          </div>

          <div className="text-xs font-medium text-slate-500 shrink-0">
            Tour Stop <strong className="text-slate-900">{currentStepIndex + 1}</strong> of{' '}
            <strong>{MANAGEMENT_TOUR_STOPS.length}</strong>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Card Title & Category Tag */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${getCategoryBadgeClass(
                    currentStop.category
                  )}`}
                >
                  {currentStop.category}
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  {currentStop.subtitle}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
                {currentStop.title}
              </h3>
            </div>

            <button
              onClick={handleJumpToLiveModule}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition shadow-2xs self-start sm:self-center cursor-pointer"
            >
              <span>{currentStop.tabLabel}</span>
              <ExternalLink className="w-3.5 h-3.5 text-indigo-600" />
            </button>
          </div>

          {/* Executive Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <strong className="text-slate-900 font-semibold block mb-1">Executive Summary:</strong>
            {currentStop.executiveSummary}
          </div>

          {/* Key Metrics Strip */}
          <div>
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Key Metrics &amp; Strategic Significance
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {currentStop.keyMetrics.map((km, i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs flex flex-col justify-between"
                >
                  <div className="text-[11px] font-medium text-slate-500">{km.label}</div>
                  <div className="text-lg font-black text-indigo-600 mt-1">{km.value}</div>
                  <div className="text-[11px] text-slate-500 mt-1">{km.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Core Capabilities */}
          <div>
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Enterprise Capabilities
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {currentStop.coreCapabilities.map((cap, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 bg-slate-50/70 border border-slate-200 p-2.5 rounded-lg text-slate-700"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{cap}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Questions Answered for Leadership */}
          <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-4 space-y-2">
            <div className="text-xs font-bold text-blue-950 uppercase tracking-wider flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-blue-600" />
              <span>Questions Answered for Leadership</span>
            </div>
            <ul className="space-y-1.5 text-xs text-blue-900">
              {currentStop.executiveQuestionsAnswered.map((q, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-bold text-blue-600">•</span>
                  <span>{q}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Actionable Pro-Tip */}
          <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-amber-950">Leadership Action &amp; Tip: </span>
              {currentStop.leadershipAction} <em className="opacity-90">{currentStop.proTip}</em>
            </div>
          </div>
        </div>

        {/* Modal Bottom Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              disabled={currentStepIndex === 0}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none rounded-xl border border-slate-300 transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <button
              onClick={handleJumpToLiveModule}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 rounded-xl transition cursor-pointer"
            >
              <span>Explore {currentStop.tabLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 text-indigo-600" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 rounded-xl transition cursor-pointer"
            >
              Exit Tour
            </button>

            <button
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition cursor-pointer"
            >
              <span>{currentStepIndex === MANAGEMENT_TOUR_STOPS.length - 1 ? 'Finish Tour' : 'Next Stop'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
