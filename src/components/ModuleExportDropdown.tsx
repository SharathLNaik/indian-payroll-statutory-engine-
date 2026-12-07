import React, { useState, useRef, useEffect } from 'react';
import { DownloadCloud, ChevronDown, FileSpreadsheet, FileText } from 'lucide-react';

export interface ModuleExportOption {
  label: string;
  sublabel?: string;
  icon?: React.ReactNode;
  formatBadge?: string;
  onClick: () => void | Promise<void>;
  isHighlight?: boolean;
  disabled?: boolean;
}

export interface ModuleExportDropdownProps {
  label?: string;
  options: ModuleExportOption[];
  onDownloadZip?: () => void | Promise<void>;
  variant?: 'emerald' | 'indigo' | 'slate' | 'outline';
  align?: 'left' | 'right';
  className?: string;
}

export const ModuleExportDropdown: React.FC<ModuleExportDropdownProps> = ({
  label = 'Export & Download',
  options,
  onDownloadZip,
  variant = 'emerald',
  align = 'right',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (action: () => void | Promise<void>) => {
    setIsOpen(false);
    action();
  };

  const getButtonStyles = () => {
    switch (variant) {
      case 'indigo':
        return 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm';
      case 'slate':
        return 'bg-slate-800 hover:bg-slate-700 text-white shadow-sm';
      case 'outline':
        return 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-xs';
      case 'emerald':
      default:
        return 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm';
    }
  };

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center justify-between gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${getButtonStyles()}`}
        aria-expanded={isOpen}
      >
        <DownloadCloud className="w-3.5 h-3.5 mr-1 text-current shrink-0" />
        <span>{label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 text-current opacity-80 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          className={`absolute z-50 mt-1.5 w-72 rounded-xl bg-white shadow-xl border border-slate-200 overflow-hidden ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-100 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="p-1.5 space-y-1 text-xs">
            {options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={opt.disabled}
                onClick={() => handleSelect(opt.onClick)}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition ${
                  opt.disabled
                    ? 'opacity-40 cursor-not-allowed text-slate-400'
                    : opt.isHighlight
                    ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-bold'
                    : 'hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <div className="text-slate-500 shrink-0">
                    {opt.icon || <FileSpreadsheet className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{opt.label}</div>
                    {opt.sublabel && (
                      <div className="text-[10px] text-slate-500 truncate">{opt.sublabel}</div>
                    )}
                  </div>
                </div>

                {opt.formatBadge && (
                  <span
                    className={`ml-2 text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                      opt.isHighlight
                        ? 'bg-indigo-100 text-indigo-800 font-bold'
                        : 'bg-slate-100 text-slate-600 font-medium'
                    }`}
                  >
                    {opt.formatBadge}
                  </span>
                )}
              </button>
            ))}

            {onDownloadZip && (
              <>
                <div className="border-t border-slate-100 my-1"></div>
                <button
                  type="button"
                  onClick={() => handleSelect(onDownloadZip)}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-emerald-50 text-emerald-950 transition font-bold"
                >
                  <div className="flex items-center space-x-2">
                    <DownloadCloud className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <div className="text-xs">Download All (Complete ZIP)</div>
                      <div className="text-[10px] text-slate-500 font-normal">All 10 payroll files</div>
                    </div>
                  </div>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-mono">
                    .ZIP
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
