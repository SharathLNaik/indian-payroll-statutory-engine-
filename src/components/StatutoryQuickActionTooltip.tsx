import React, { useState, useRef, useEffect } from 'react';
import {
  DownloadCloud,
  Scale,
  Sliders,
  ArrowUpRight,
  Zap,
  Info,
  ChevronRight,
  ShieldCheck,
  Calendar,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';
import { StatutoryModuleKey, StatutoryQuickActionItem } from '../types/statutoryQuickActions';

export interface StatutoryQuickActionTooltipProps {
  children: React.ReactNode;
  moduleKey: StatutoryModuleKey;
  moduleName: string;
  subTitle?: string;
  currentLiability?: number | string;
  dueDateNotice?: string;
  statusBadge?: string;
  statusType?: 'success' | 'warning' | 'danger' | 'info';
  onDownloadChallan?: () => void;
  downloadLabel?: string;
  downloadSublabel?: string;
  onOpenRules?: (moduleKey: StatutoryModuleKey) => void;
  onAdjustThresholds?: (moduleKey: StatutoryModuleKey) => void;
  onNavigateModule?: () => void;
  navigateLabel?: string;
  customActions?: StatutoryQuickActionItem[];
  position?: 'top' | 'bottom' | 'auto';
  align?: 'left' | 'center' | 'right';
  className?: string;
  badgeOnly?: boolean;
}

export const StatutoryQuickActionTooltip: React.FC<StatutoryQuickActionTooltipProps> = ({
  children,
  moduleKey,
  moduleName,
  subTitle,
  currentLiability,
  dueDateNotice,
  statusBadge,
  statusType = 'info',
  onDownloadChallan,
  downloadLabel = 'Download Challan / Schedule',
  downloadSublabel = 'Official government format & working sheet',
  onOpenRules,
  onAdjustThresholds,
  onNavigateModule,
  navigateLabel = 'Inspect Full Module',
  customActions = [],
  position = 'top',
  align = 'center',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<any>(null);

  const handleMouseEnter = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 220); // 220ms buffer for seamless cursor traversal into popover
  };

  // Close on Escape or click outside
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Alignment classes for tooltip positioning
  const alignClass = {
    left: 'left-0',
    center: 'left-1/2 -translate-x-1/2',
    right: 'right-0',
  }[align];

  // Position classes
  const posClass =
    position === 'bottom'
      ? 'top-full mt-2'
      : position === 'top'
      ? 'bottom-full mb-2'
      : 'bottom-full mb-2'; // default top

  const arrowClass =
    position === 'bottom'
      ? 'top-0 -translate-y-1/2 border-t-0 border-l border-t bg-white'
      : 'bottom-0 translate-y-1/2 border-b-0 border-r border-b bg-white';

  const statusColors = {
    success: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    warning: 'bg-amber-100 text-amber-800 border-amber-200',
    danger: 'bg-rose-100 text-rose-800 border-rose-200',
    info: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  }[statusType];

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative group ${className}`}
    >
      {/* Target Wrapped Child Widget */}
      <div className="relative">
        {children}

        {/* Floating Quick Action Trigger Indicator in top-right or corner */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen((prev) => !prev);
          }}
          className="absolute top-2 right-2 p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/80 transition-all opacity-70 group-hover:opacity-100 z-10 cursor-pointer"
          title={`Click or hover to open Quick Actions for ${moduleName}`}
          aria-label={`Quick actions for ${moduleName}`}
        >
          <Zap className="w-3.5 h-3.5 text-indigo-500 fill-indigo-100/50" />
        </button>
      </div>

      {/* Interactive Tooltip Popover Menu */}
      {isOpen && (
        <div
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onClick={(e) => e.stopPropagation()}
          className={`absolute ${posClass} ${alignClass} z-50 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-slate-200/90 text-slate-800 p-0 overflow-hidden animate-fadeIn transition-all duration-150 ring-1 ring-black/5`}
          style={{ minWidth: '18rem' }}
        >
          {/* Tooltip Header */}
          <div className="p-3.5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between border-b border-indigo-950">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/25 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0">
                <Zap className="w-3.5 h-3.5 text-amber-300" />
              </div>
              <div className="overflow-hidden">
                <div className="flex items-center space-x-1.5">
                  <span className="text-xs font-bold text-white truncate">
                    {moduleName}
                  </span>
                </div>
                {subTitle && (
                  <div className="text-[10px] text-slate-300 truncate">
                    {subTitle}
                  </div>
                )}
              </div>
            </div>

            {statusBadge && (
              <span
                className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full uppercase border shrink-0 ${statusColors}`}
              >
                {statusBadge}
              </span>
            )}
          </div>

          {/* Quick Info Bar if liability or due date provided */}
          {(currentLiability !== undefined || dueDateNotice) && (
            <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px]">
              {currentLiability !== undefined && (
                <div className="text-slate-600">
                  Current Liability:{' '}
                  <strong className="text-slate-900">
                    {typeof currentLiability === 'number'
                      ? '₹' + Math.round(currentLiability).toLocaleString('en-IN')
                      : currentLiability}
                  </strong>
                </div>
              )}
              {dueDateNotice && (
                <div className="text-indigo-700 font-semibold flex items-center space-x-1">
                  <Calendar className="w-3 h-3 text-indigo-500" />
                  <span>{dueDateNotice}</span>
                </div>
              )}
            </div>
          )}

          {/* Quick Action List */}
          <div className="p-2 space-y-1 text-xs">
            {/* Action 1: Download Challan */}
            {onDownloadChallan && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onDownloadChallan();
                }}
                className="w-full text-left p-2 rounded-xl hover:bg-slate-100/90 transition flex items-center space-x-2.5 group/btn cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0 group-hover/btn:bg-emerald-600 group-hover/btn:text-white transition">
                  <DownloadCloud className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-900 text-xs flex items-center justify-between">
                    <span>{downloadLabel}</span>
                    <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.2 rounded">
                      Instant
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">
                    {downloadSublabel}
                  </div>
                </div>
              </button>
            )}

            {/* Action 2: Open Rules */}
            {onOpenRules && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenRules(moduleKey);
                }}
                className="w-full text-left p-2 rounded-xl hover:bg-slate-100/90 transition flex items-center space-x-2.5 group/btn cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0 group-hover/btn:bg-blue-600 group-hover/btn:text-white transition">
                  <Scale className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-900 text-xs flex items-center justify-between">
                    <span>Open Rules &amp; Legal Caps</span>
                    <ChevronRight className="w-3 h-3 text-slate-400 group-hover/btn:text-slate-700 transition" />
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">
                    Inspect statutory provisions, caps &amp; penal interest
                  </div>
                </div>
              </button>
            )}

            {/* Action 3: Adjust Thresholds */}
            {onAdjustThresholds && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onAdjustThresholds(moduleKey);
                }}
                className="w-full text-left p-2 rounded-xl hover:bg-slate-100/90 transition flex items-center space-x-2.5 group/btn cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0 group-hover/btn:bg-amber-600 group-hover/btn:text-white transition">
                  <Sliders className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-900 text-xs flex items-center justify-between">
                    <span>Adjust Thresholds</span>
                    <span className="text-[10px] text-amber-800 font-semibold bg-amber-50 px-1.5 py-0.2 rounded">
                      Policy
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">
                    Edit wage ceilings, contribution rates &amp; formulas
                  </div>
                </div>
              </button>
            )}

            {/* Custom Extra Actions */}
            {customActions.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  act.onClick();
                }}
                className="w-full text-left p-2 rounded-xl hover:bg-slate-100/90 transition flex items-center space-x-2.5 group/btn cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center shrink-0 group-hover/btn:bg-indigo-600 group-hover/btn:text-white transition">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-900 text-xs">
                    {act.label}
                  </div>
                  {act.sublabel && (
                    <div className="text-[10px] text-slate-500 truncate">
                      {act.sublabel}
                    </div>
                  )}
                </div>
              </button>
            ))}

            {/* Action 4: Navigate to Module */}
            {onNavigateModule && (
              <div className="pt-1 border-t border-slate-100 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onNavigateModule();
                  }}
                  className="w-full text-left p-2 rounded-xl bg-indigo-50/60 hover:bg-indigo-100/80 text-indigo-900 transition flex items-center justify-between group/nav cursor-pointer"
                >
                  <span className="font-bold text-xs">{navigateLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-indigo-600 group-hover/nav:translate-x-0.5 group-hover/nav:-translate-y-0.5 transition-transform" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
