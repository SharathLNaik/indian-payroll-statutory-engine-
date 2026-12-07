import React, { useState, useMemo } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Search,
  Wrench,
  DownloadCloud,
  FileSpreadsheet,
  ChevronDown,
  ChevronUp,
  Info,
  ShieldAlert,
  ArrowRight,
  Clock,
  Briefcase,
  IndianRupee,
  Building,
} from 'lucide-react';
import {
  DiscrepancyItem,
  DiscrepancyCategory,
  DiscrepancySeverity,
} from '../types/companyDashboard';
import { exportDiscrepanciesCSV } from '../utils/dashboardDiscrepancyEngine';

interface DiscrepancyActionCenterProps {
  discrepancies: DiscrepancyItem[];
  onAutoFixOne: (id: string) => void;
  onAutoFixAll: () => void;
  onExemptOne: (id: string, note: string) => void;
  currentMonth: string;
}

export const DiscrepancyActionCenter: React.FC<DiscrepancyActionCenterProps> = ({
  discrepancies,
  onAutoFixOne,
  onAutoFixAll,
  onExemptOne,
  currentMonth,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<DiscrepancyCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | DiscrepancySeverity>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [exemptingId, setExemptingId] = useState<string | null>(null);
  const [exemptNote, setExemptNote] = useState('');

  // Filtered discrepancies
  const filteredItems = useMemo(() => {
    return discrepancies.filter((item) => {
      // Category filter
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) {
        return false;
      }
      // Severity filter
      if (severityFilter !== 'ALL' && item.severity !== severityFilter) {
        return false;
      }
      // Search filter
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchesEmp =
          String(item.employeeCode || '').toLowerCase().includes(q) ||
          String(item.employeeName || '').toLowerCase().includes(q) ||
          String(item.department || '').toLowerCase().includes(q) ||
          String(item.title || '').toLowerCase().includes(q) ||
          String(item.description || '').toLowerCase().includes(q);
        if (!matchesEmp) return false;
      }
      return true;
    });
  }, [discrepancies, selectedCategory, severityFilter, searchQuery]);

  // Counts by category
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: discrepancies.length,
      ARITHMETIC_MISMATCH: 0,
      ROSTER_FRONT_END: 0,
      ROSTER_BACK_END: 0,
      LABOUR_CODE_50: 0,
      STATUTORY_COMPLIANCE: 0,
      KYC_BANKING: 0,
    };
    discrepancies.forEach((d) => {
      if (counts[d.category] !== undefined) counts[d.category]++;
    });
    return counts;
  }, [discrepancies]);

  // Counts by severity
  const criticalCount = discrepancies.filter((d) => d.severity === 'CRITICAL' && d.status === 'OPEN').length;
  const highCount = discrepancies.filter((d) => d.severity === 'HIGH' && d.status === 'OPEN').length;
  const mediumCount = discrepancies.filter((d) => d.severity === 'MEDIUM' && d.status === 'OPEN').length;
  const resolvedCount = discrepancies.filter((d) => d.status === 'RESOLVED' || d.status === 'EXEMPTED').length;

  const handleExemptSubmit = (id: string) => {
    if (!exemptNote.trim()) return;
    onExemptOne(id, exemptNote);
    setExemptingId(null);
    setExemptNote('');
  };

  const getSeverityBadge = (severity: DiscrepancySeverity) => {
    switch (severity) {
      case 'CRITICAL':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
            CRITICAL
          </span>
        );
      case 'HIGH':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            HIGH
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
            MEDIUM
          </span>
        );
      case 'ADVISORY':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
            ADVISORY
          </span>
        );
    }
  };

  const getCategoryIcon = (category: DiscrepancyCategory) => {
    switch (category) {
      case 'ARITHMETIC_MISMATCH':
        return <IndianRupee className="w-3.5 h-3.5 text-rose-600" />;
      case 'ROSTER_FRONT_END':
        return <Clock className="w-3.5 h-3.5 text-indigo-600" />;
      case 'ROSTER_BACK_END':
        return <Briefcase className="w-3.5 h-3.5 text-emerald-600" />;
      case 'LABOUR_CODE_50':
        return <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />;
      case 'STATUTORY_COMPLIANCE':
        return <ShieldAlert className="w-3.5 h-3.5 text-purple-600" />;
      case 'KYC_BANKING':
      default:
        return <Building className="w-3.5 h-3.5 text-slate-600" />;
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* 1. Header with Controls */}
      <div className="p-5 border-b border-slate-200 bg-slate-50/50">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-rose-600 text-xs font-bold uppercase tracking-wider mb-1">
              <AlertOctagon className="w-4 h-4" />
              <span>Live Discrepancy Resolution &amp; Audit Center</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              Discrepancy Action Center &amp; Reconciliation Table
            </h3>
            <p className="text-slate-500 text-xs mt-0.5">
              Identifies arithmetic gaps, Front-End 6-grace breaches, Back-End 48h shortfall, Labour Code 50% wage deficit, and bank KYC blockers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={onAutoFixAll}
              className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs transition active:scale-95"
            >
              <Wrench className="w-3.5 h-3.5 mr-1.5" />
              1-Click Auto-Fix &amp; Balance All
            </button>

            <button
              onClick={() => exportDiscrepanciesCSV(discrepancies, currentMonth)}
              className="flex items-center bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 px-3 py-2 rounded-xl text-xs font-semibold transition"
            >
              <DownloadCloud className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
              Export Audit CSV
            </button>
          </div>
        </div>

        {/* Highlight Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-200/80 text-xs">
          <div className="bg-white p-2.5 rounded-xl border border-rose-200/70 shadow-2xs">
            <div className="text-[11px] font-semibold text-rose-700">Critical Disbursement Blockers</div>
            <div className="text-xl font-bold text-rose-900 mt-0.5">{criticalCount}</div>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-amber-200/70 shadow-2xs">
            <div className="text-[11px] font-semibold text-amber-700">High Statutory / Wage Code Flags</div>
            <div className="text-xl font-bold text-amber-900 mt-0.5">{highCount}</div>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-blue-200/70 shadow-2xs">
            <div className="text-[11px] font-semibold text-blue-700">Attendance &amp; Roster Shortfalls</div>
            <div className="text-xl font-bold text-blue-900 mt-0.5">{mediumCount}</div>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-emerald-200/70 shadow-2xs">
            <div className="text-[11px] font-semibold text-emerald-700">Resolved / Exempted Clean</div>
            <div className="text-xl font-bold text-emerald-900 mt-0.5">{resolvedCount}</div>
          </div>
        </div>

        {/* 2. Category Filter Tabs */}
        <div className="flex items-center space-x-1 mt-4 overflow-x-auto pb-1 text-xs">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition ${
              selectedCategory === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            All Discrepancies ({categoryCounts.ALL})
          </button>

          <button
            onClick={() => setSelectedCategory('ARITHMETIC_MISMATCH')}
            className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition ${
              selectedCategory === 'ARITHMETIC_MISMATCH'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            Arithmetic ({categoryCounts.ARITHMETIC_MISMATCH})
          </button>

          <button
            onClick={() => setSelectedCategory('ROSTER_FRONT_END')}
            className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition ${
              selectedCategory === 'ROSTER_FRONT_END'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            Front-End Grace ({categoryCounts.ROSTER_FRONT_END})
          </button>

          <button
            onClick={() => setSelectedCategory('ROSTER_BACK_END')}
            className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition ${
              selectedCategory === 'ROSTER_BACK_END'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            Back-End 48h ({categoryCounts.ROSTER_BACK_END})
          </button>

          <button
            onClick={() => setSelectedCategory('LABOUR_CODE_50')}
            className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition ${
              selectedCategory === 'LABOUR_CODE_50'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            Wage Code 50% ({categoryCounts.LABOUR_CODE_50})
          </button>

          <button
            onClick={() => setSelectedCategory('STATUTORY_COMPLIANCE')}
            className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition ${
              selectedCategory === 'STATUTORY_COMPLIANCE'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            Statutory PF/ESI ({categoryCounts.STATUTORY_COMPLIANCE})
          </button>

          <button
            onClick={() => setSelectedCategory('KYC_BANKING')}
            className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition ${
              selectedCategory === 'KYC_BANKING'
                ? 'bg-slate-700 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            KYC &amp; Bank ({categoryCounts.KYC_BANKING})
          </button>
        </div>

        {/* 3. Search & Severity Filter Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-3 pt-3 border-t border-slate-200">
          <div className="relative w-full sm:w-80">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by name, emp code, or issue..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center space-x-2 self-end sm:self-auto text-xs">
            <span className="text-slate-500 font-medium">Severity:</span>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as any)}
              className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs text-slate-800 font-medium focus:outline-hidden focus:border-indigo-500"
            >
              <option value="ALL">All Severities</option>
              <option value="CRITICAL">Critical Only</option>
              <option value="HIGH">High Only</option>
              <option value="MEDIUM">Medium Only</option>
              <option value="ADVISORY">Advisory Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4. Table of Discrepancies */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-xs">
          <thead className="bg-slate-100 text-slate-600 uppercase font-semibold tracking-wider">
            <tr>
              <th className="py-3 px-4 text-left">Employee</th>
              <th className="py-3 px-3 text-left">Category &amp; Severity</th>
              <th className="py-3 px-4 text-left">Discrepancy Detail</th>
              <th className="py-3 px-3 text-left">Variance</th>
              <th className="py-3 px-3 text-left">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <p className="font-semibold text-slate-800">No Discrepancies Found in Filter</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    All records in this category match required company and statutory parameters.
                  </p>
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => {
                const isExpanded = expandedId === item.id;
                const isExempting = exemptingId === item.id;

                return (
                  <React.Fragment key={item.id}>
                    <tr
                      className={`hover:bg-slate-50 transition cursor-pointer ${
                        item.status === 'RESOLVED' || item.status === 'EXEMPTED'
                          ? 'bg-slate-50/50 opacity-70'
                          : ''
                      }`}
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{item.employeeName}</div>
                        <div className="text-slate-500 text-[11px] flex items-center space-x-1.5 mt-0.5">
                          <span className="font-mono">{item.employeeCode}</span>
                          <span>•</span>
                          <span>{item.department}</span>
                          <span>•</span>
                          <span
                            className={`font-semibold px-1 rounded text-[10px] ${
                              item.rosterType === 'FRONT_END'
                                ? 'bg-indigo-50 text-indigo-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {item.rosterType === 'FRONT_END' ? 'Front-End' : 'Back-End'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center space-x-1.5 mb-1">
                          {getCategoryIcon(item.category)}
                          <span className="font-semibold text-slate-700 text-[11px]">
                            {item.category.replace(/_/g, ' ')}
                          </span>
                        </div>
                        {getSeverityBadge(item.severity)}
                      </td>

                      <td className="py-3 px-4 max-w-xs sm:max-w-md">
                        <div className="font-semibold text-slate-900">{item.title}</div>
                        <div className="text-slate-500 text-[11px] mt-0.5 line-clamp-1">
                          {item.description}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-mono font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
                          {item.variance}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        {item.status === 'RESOLVED' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Resolved
                          </span>
                        ) : item.status === 'EXEMPTED' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-800">
                            Exempted
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            Pending
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end space-x-2">
                          {item.canAutoFix && item.status === 'OPEN' && (
                            <button
                              onClick={() => onAutoFixOne(item.id)}
                              className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-[11px] transition active:scale-95 shadow-2xs"
                              title="1-Click Auto-Fix"
                            >
                              Auto-Fix
                            </button>
                          )}

                          {item.status === 'OPEN' && (
                            <button
                              onClick={() => {
                                setExemptingId(isExempting ? null : item.id);
                                setExemptNote('');
                              }}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg font-semibold text-[11px] transition"
                            >
                              Exempt
                            </button>
                          )}

                          <button
                            onClick={() => setExpandedId(isExpanded ? null : item.id)}
                            className="p-1 text-slate-400 hover:text-slate-600 rounded transition"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Exemption Input Bar */}
                    {isExempting && (
                      <tr className="bg-amber-50/50">
                        <td colSpan={6} className="p-3 border-t border-amber-200">
                          <div className="flex items-center space-x-2 max-w-xl">
                            <input
                              type="text"
                              placeholder="Enter HR exemption audit note (e.g. Approved by HR VP for special assignment)..."
                              value={exemptNote}
                              onChange={(e) => setExemptNote(e.target.value)}
                              className="flex-1 bg-white border border-amber-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-hidden focus:border-amber-500"
                            />
                            <button
                              onClick={() => handleExemptSubmit(item.id)}
                              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs transition"
                            >
                              Confirm Exemption
                            </button>
                            <button
                              onClick={() => setExemptingId(null)}
                              className="px-2.5 py-1.5 text-slate-600 hover:text-slate-800 text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}

                    {/* Expanded Detail Panel */}
                    {isExpanded && (
                      <tr className="bg-slate-50/70">
                        <td colSpan={6} className="p-4 border-t border-slate-200 text-xs">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                            <div>
                              <div className="text-slate-500 font-semibold mb-1">Expected vs Actual Values</div>
                              <div className="space-y-1">
                                <div className="flex justify-between py-1 border-b border-slate-100">
                                  <span className="text-slate-600">Expected Value:</span>
                                  <span className="font-bold text-emerald-700 font-mono">
                                    {item.expectedValue}
                                  </span>
                                </div>
                                <div className="flex justify-between py-1 border-b border-slate-100">
                                  <span className="text-slate-600">Actual Value:</span>
                                  <span className="font-bold text-rose-700 font-mono">
                                    {item.actualValue}
                                  </span>
                                </div>
                                <div className="flex justify-between py-1">
                                  <span className="text-slate-600">Net Variance:</span>
                                  <span className="font-bold text-rose-800 font-mono">
                                    {item.variance}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div>
                              <div className="text-slate-500 font-semibold mb-1">Root Cause &amp; Statutory Basis</div>
                              <p className="text-slate-700 leading-relaxed mb-2">{item.rootCause}</p>
                              {item.statutoryReference && (
                                <div className="inline-flex items-center text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                                  <ShieldAlert className="w-3 h-3 mr-1" />
                                  {item.statutoryReference}
                                </div>
                              )}
                            </div>

                            <div>
                              <div className="text-slate-500 font-semibold mb-1">Recommended Resolution</div>
                              <p className="text-slate-800 font-medium leading-relaxed mb-3">
                                {item.recommendedAction}
                              </p>
                              {item.canAutoFix && item.status === 'OPEN' && (
                                <button
                                  onClick={() => onAutoFixOne(item.id)}
                                  className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs transition flex items-center justify-center space-x-1 shadow-xs"
                                >
                                  <Wrench className="w-3.5 h-3.5 mr-1" />
                                  <span>Apply Recommended Auto-Fix</span>
                                </button>
                              )}
                              {item.auditNote && (
                                <div className="mt-2 text-[11px] bg-amber-50 text-amber-900 p-2 rounded border border-amber-200">
                                  <strong>Audit Note:</strong> {item.auditNote}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
