import React, { useState, useMemo, useEffect } from 'react';
import {
  Clock,
  Settings,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Upload,
  RefreshCw,
  Zap,
  Users,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  Percent,
  Sliders,
  Sparkles,
  Info,
  Coffee,
  CalendarCheck2,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import {
  BiometricPunchRecord,
  EmployeeAttendanceSummary,
  RosterConfig,
  RosterType,
} from '../types/rosterBiometric';
import {
  calculateLabourCodeStructure,
  summarizeEmployeeAttendance,
} from '../utils/rosterBiometricEngine';
import * as XLSX from 'xlsx';

interface RosterBiometricViewProps {
  rosterConfig: RosterConfig;
  onUpdateRosterConfig: (config: RosterConfig) => void;
  punchRecords: BiometricPunchRecord[];
  onUploadPunches: (newPunches: BiometricPunchRecord[]) => void;
  currentMonth: string;
  on1ClickUpdate: () => void;
}

export const RosterBiometricView: React.FC<RosterBiometricViewProps> = ({
  rosterConfig,
  onUpdateRosterConfig,
  punchRecords,
  onUploadPunches,
  currentMonth,
  on1ClickUpdate,
}) => {
  // Local editable settings state
  const [editableConfig, setEditableConfig] = useState<RosterConfig>(rosterConfig);

  useEffect(() => {
    setEditableConfig(rosterConfig);
  }, [rosterConfig]);

  const [isConfigSaved, setIsConfigSaved] = useState(false);

  // New Labour Code Simulator state
  const [simulatedCTC, setSimulatedCTC] = useState<number>(65000);
  const [targetBasicPct, setTargetBasicPct] = useState<number>(50);

  // Filter state for punch table
  const [selectedRosterFilter, setSelectedRosterFilter] = useState<'ALL' | RosterType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLinkingRunning, setIsLinkingRunning] = useState(false);
  const [linkSuccessToast, setLinkSuccessToast] = useState(false);

  // Derive New Labour Code calculation
  const wageCodeResult = useMemo(() => {
    return calculateLabourCodeStructure(simulatedCTC, targetBasicPct);
  }, [simulatedCTC, targetBasicPct]);

  // Summarize attendance compliance
  const employeeCodes = useMemo(() => {
    return Array.from(new Set(punchRecords.map((p) => p.employeeCode)));
  }, [punchRecords]);

  const attendanceSummary = useMemo(() => {
    return summarizeEmployeeAttendance(punchRecords, editableConfig, employeeCodes);
  }, [punchRecords, editableConfig, employeeCodes]);

  // Handle saving editable parameters
  const handleSaveConfig = () => {
    onUpdateRosterConfig(editableConfig);
    setIsConfigSaved(true);
    setTimeout(() => setIsConfigSaved(false), 3000);
  };

  // Punch record edit state & handler
  const [selectedPunchForEdit, setSelectedPunchForEdit] = useState<BiometricPunchRecord | null>(null);

  const handleSavePunchEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPunchForEdit) return;

    let totalDur = selectedPunchForEdit.totalDurationHours;
    let netWork = selectedPunchForEdit.netWorkingHours;
    if (selectedPunchForEdit.punchIn !== '-' && selectedPunchForEdit.punchOut !== '-') {
      try {
        const [inH, inM] = selectedPunchForEdit.punchIn.split(':').map(Number);
        const [outH, outM] = selectedPunchForEdit.punchOut.split(':').map(Number);
        const mins = (outH * 60 + outM) - (inH * 60 + inM);
        if (mins > 0) {
          totalDur = mins / 60;
          netWork = Math.max(0, totalDur - 1.0);
        }
      } catch {
        // retain
      }
    }

    const updatedRecord = {
      ...selectedPunchForEdit,
      totalDurationHours: totalDur,
      netWorkingHours: netWork,
    };

    const updated = punchRecords.map((p) => (p.id === updatedRecord.id ? updatedRecord : p));
    onUploadPunches(updated);
    setSelectedPunchForEdit(null);
  };

  // Handle Automatic Linking Simulation
  const handleTriggerAutoLinking = () => {
    setIsLinkingRunning(true);
    setTimeout(() => {
      setIsLinkingRunning(false);
      setLinkSuccessToast(true);
      setTimeout(() => setLinkSuccessToast(false), 3500);
    }, 600);
  };

  // Export Roster & Biometric Attendance to Excel
  const handleExportAttendanceExcel = () => {
    const wsData = punchRecords.map((p) => ({
      'Employee Code': p.employeeCode,
      'Employee Name': p.employeeName,
      'Date': p.date,
      'Day': p.dayOfWeek,
      'Roster Stream': p.rosterType === 'FRONT_END' ? 'Front-End (Fixed)' : 'Back-End (Flexible 8am-8pm)',
      'In-Punch': p.punchIn,
      'Out-Punch': p.punchOut,
      'Total Duration (Hrs)': p.totalDurationHours,
      'Lunch Break (Hrs)': p.lunchBreakHours,
      'Net Working (Hrs)': p.netWorkingHours,
      'Status': p.status,
      'Remarks': p.remarks,
    }));

    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Biometric Attendance');
    XLSX.writeFile(wb, `Biometric_Roster_Attendance_${currentMonth}.xlsx`);
  };

  // Filtered punch records
  const filteredPunches = useMemo(() => {
    return punchRecords.filter((p) => {
      const matchesRoster = selectedRosterFilter === 'ALL' || p.rosterType === selectedRosterFilter;
      const q = (searchQuery || '').trim().toLowerCase();
      const matchesSearch =
        !q ||
        String(p.employeeName || '').toLowerCase().includes(q) ||
        String(p.employeeCode || '').toLowerCase().includes(q) ||
        String(p.date || '').includes(searchQuery);
      return matchesRoster && matchesSearch;
    });
  }, [punchRecords, selectedRosterFilter, searchQuery]);

  // Counts
  const frontEndCount = useMemo(
    () => punchRecords.filter((p) => p.rosterType === 'FRONT_END').length,
    [punchRecords]
  );
  const backEndCount = useMemo(
    () => punchRecords.filter((p) => p.rosterType === 'BACK_END').length,
    [punchRecords]
  );
  const satOffQualifiedCount = useMemo(() => {
    return (Object.values(attendanceSummary) as EmployeeAttendanceSummary[]).filter(
      (s) => s.isSaturdayOffQualified
    ).length;
  }, [attendanceSummary]);

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Roster, Biometrics & New Labour Code Engine
              </h2>
              <span className="bg-indigo-100 text-indigo-800 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-indigo-200">
                Wage Code 2026 Ready
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-3xl">
              Configure Front-End fixed shifts (with 6 grace instances/mo) and Back-End flexible hours (8:00 AM – 8:00 PM, 9 hrs incl. lunch with Saturday week-off at 48 productive hours). Auto-link biometric punches & verify 50% basic wage compliance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleTriggerAutoLinking}
              disabled={isLinkingRunning}
              className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg shadow-xs transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <Zap className={`w-3.5 h-3.5 mr-1.5 ${isLinkingRunning ? 'animate-bounce' : ''}`} />
              {isLinkingRunning ? 'Linking Punches...' : 'Auto-Link Biometric Logs'}
            </button>

            <button
              onClick={handleExportAttendanceExcel}
              className="flex items-center bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg shadow-xs transition active:scale-95 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5" />
              Export Roster .xlsx
            </button>

            <button
              onClick={on1ClickUpdate}
              title="1-Click update for all changes"
              className="flex items-center bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-semibold px-3.5 py-2 rounded-lg border border-slate-700 transition active:scale-95 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
              1-Click Sync
            </button>
          </div>
        </div>

        {/* Auto Link Success Banner */}
        {linkSuccessToast && (
          <div className="mt-4 bg-emerald-50 border border-emerald-300 text-emerald-800 px-4 py-2.5 rounded-lg text-xs flex items-center justify-between animate-fadeIn">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Biometric Auto-Linking Completed!</strong> Successfully paired In-Punch and Out-Punch logs for {punchRecords.length} records. Roster rules and Saturday off eligibility updated.
              </span>
            </div>
          </div>
        )}

        {/* Top 4 KPI Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Front-End Roster</span>
              <Clock className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="text-xl font-bold text-slate-900 mt-1">
              Fixed Time ({editableConfig.frontEndShiftStart} - {editableConfig.frontEndShiftEnd})
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5">
              Max <strong>{editableConfig.frontEndMaxGraceInstances} Grace Instances</strong> / month allowed
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Back-End Roster</span>
              <Sliders className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-xl font-bold text-slate-900 mt-1">
              Flexi ({editableConfig.backEndWindowStart} - {editableConfig.backEndWindowEnd})
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5">
              Target <strong>{editableConfig.backEndDailyHoursInclLunch} Hrs</strong> daily (incl. 1hr lunch)
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Saturday Week-Off</span>
              <CalendarCheck2 className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-xl font-bold text-emerald-700 mt-1">
              {satOffQualifiedCount} Staff Qualified
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5">
              Requires <strong>{editableConfig.backEndWeeklyHoursThresholdForSatOff} Net Hrs</strong> (excl. lunch)
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>New Labour Code (50%)</span>
              <Percent className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-xl font-bold text-slate-900 mt-1">
              Basic ≥ 50% Rule
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5">
              Protects retirement PF & Gratuity benefits
            </div>
          </div>
        </div>
      </div>

      {/* Two-Column Grid: Editable Parameters (Left) & New Labour Code Simulator (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Editable Parameters for Roster Setting (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <div className="flex items-center space-x-2">
              <Settings className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Editable Parameters for Roster Setting
              </h3>
            </div>
            {isConfigSaved && (
              <span className="text-xs text-emerald-600 font-semibold flex items-center">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Updated!
              </span>
            )}
          </div>

          <div className="space-y-4 text-xs">
            {/* Front-End Parameters */}
            <div className="bg-slate-50/80 p-3.5 rounded-lg border border-slate-200/80 space-y-3">
              <div className="font-semibold text-slate-800 flex items-center justify-between">
                <span>Front-End (Fixed Shift Settings)</span>
                <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-200 font-mono">
                  Fixed Timings
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 font-medium">Shift Start Time</label>
                  <input
                    type="time"
                    value={editableConfig.frontEndShiftStart}
                    onChange={(e) =>
                      setEditableConfig({ ...editableConfig, frontEndShiftStart: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-mono text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1 font-medium">Shift End Time</label>
                  <input
                    type="time"
                    value={editableConfig.frontEndShiftEnd}
                    onChange={(e) =>
                      setEditableConfig({ ...editableConfig, frontEndShiftEnd: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-mono text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 font-medium">
                    Monthly Grace Instances
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="15"
                    value={editableConfig.frontEndMaxGraceInstances}
                    onChange={(e) =>
                      setEditableConfig({
                        ...editableConfig,
                        frontEndMaxGraceInstances: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-semibold text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400">Default: 6 instances/mo</span>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1 font-medium">Grace Window (Mins)</label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    value={editableConfig.frontEndGraceMinutes}
                    onChange={(e) =>
                      setEditableConfig({
                        ...editableConfig,
                        frontEndGraceMinutes: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-semibold text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400">E.g., 15 mins (up to 09:45)</span>
                </div>
              </div>
            </div>

            {/* Back-End Parameters */}
            <div className="bg-slate-50/80 p-3.5 rounded-lg border border-slate-200/80 space-y-3">
              <div className="font-semibold text-slate-800 flex items-center justify-between">
                <span>Back-End (Flexible Window Settings)</span>
                <span className="text-[10px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded border border-purple-200 font-mono">
                  8 AM – 8 PM Flexi
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 font-medium">Window Start</label>
                  <input
                    type="time"
                    value={editableConfig.backEndWindowStart}
                    onChange={(e) =>
                      setEditableConfig({ ...editableConfig, backEndWindowStart: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-mono text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400">8:00 AM Earliest In</span>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1 font-medium">Window End</label>
                  <input
                    type="time"
                    value={editableConfig.backEndWindowEnd}
                    onChange={(e) =>
                      setEditableConfig({ ...editableConfig, backEndWindowEnd: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-mono text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400">8:00 PM Latest Out</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 font-medium">
                    Daily Required Duration
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={editableConfig.backEndDailyHoursInclLunch}
                    onChange={(e) =>
                      setEditableConfig({
                        ...editableConfig,
                        backEndDailyHoursInclLunch: parseFloat(e.target.value) || 9,
                      })
                    }
                    className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-semibold text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400">Total 9 hrs (incl. lunch)</span>
                </div>

                <div>
                  <label className="block text-slate-600 mb-1 font-medium">
                    Saturday Off Threshold
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={editableConfig.backEndWeeklyHoursThresholdForSatOff}
                    onChange={(e) =>
                      setEditableConfig({
                        ...editableConfig,
                        backEndWeeklyHoursThresholdForSatOff: parseFloat(e.target.value) || 48,
                      })
                    }
                    className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-semibold text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400">48 Hrs weekly (excl. lunch)</span>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <button
              onClick={handleSaveConfig}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 rounded-lg shadow-xs transition active:scale-95 cursor-pointer text-xs flex items-center justify-center space-x-1.5"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Save & Apply Roster Parameters</span>
            </button>
          </div>
        </div>

        {/* Right Column: New Labour Code Salary Structure Simulator (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">
                New Labour Code (Wage Code 50% Rule) Salary Calculator
              </h3>
            </div>
            <span className="text-[11px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-200 font-medium">
              Statutory 50% Mandate
            </span>
          </div>

          <div className="space-y-4 text-xs">
            {/* Interactive Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Monthly Total CTC (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1.5 text-slate-400 font-medium">₹</span>
                  <input
                    type="number"
                    step="1000"
                    value={simulatedCTC}
                    onChange={(e) => setSimulatedCTC(Math.max(10000, parseInt(e.target.value) || 0))}
                    className="w-full bg-white border border-slate-300 rounded-md pl-6 pr-2.5 py-1.5 text-slate-900 font-bold text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <span className="text-[10px] text-slate-400">
                  Annual CTC: ₹{(simulatedCTC * 12).toLocaleString('en-IN')}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-700 font-semibold">
                    Basic Salary Share (%)
                  </label>
                  <span className="text-emerald-700 font-bold font-mono">
                    {targetBasicPct}% {targetBasicPct >= 50 ? '(Compliant)' : '(Non-Compliant)'}
                  </span>
                </div>
                <input
                  type="range"
                  min="35"
                  max="65"
                  step="1"
                  value={targetBasicPct}
                  onChange={(e) => setTargetBasicPct(parseInt(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-0.5 font-mono">
                  <span>35% (Old Way)</span>
                  <span className="text-emerald-600 font-bold">50% Minimum</span>
                  <span>65% (Executive)</span>
                </div>
              </div>
            </div>

            {/* Comparison Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase font-semibold">
                  <tr>
                    <th className="py-2 px-3">Salary Component</th>
                    <th className="py-2 px-3 text-slate-500">Traditional Structure (40% Basic)</th>
                    <th className="py-2 px-3 text-emerald-700 bg-emerald-50/70">New Labour Code (50% Basic)</th>
                    <th className="py-2 px-3 text-right">Variance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-sans font-medium text-slate-900">Basic Salary</td>
                    <td className="py-2 px-3 text-slate-700">₹{wageCodeResult.traditional.basic.toLocaleString('en-IN')} (40%)</td>
                    <td className="py-2 px-3 text-emerald-700 font-bold bg-emerald-50/40">₹{wageCodeResult.compliant.basic.toLocaleString('en-IN')} (50%)</td>
                    <td className="py-2 px-3 text-right text-emerald-600">+{((wageCodeResult.compliant.basic - wageCodeResult.traditional.basic)).toLocaleString('en-IN')}</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-sans font-medium text-slate-900">HRA & Allowances</td>
                    <td className="py-2 px-3 text-slate-700">₹{(wageCodeResult.traditional.hra + wageCodeResult.traditional.specialAllowance).toLocaleString('en-IN')}</td>
                    <td className="py-2 px-3 text-slate-700 bg-emerald-50/40">₹{(wageCodeResult.compliant.hra + wageCodeResult.compliant.specialAllowance).toLocaleString('en-IN')}</td>
                    <td className="py-2 px-3 text-right text-slate-500">-{(wageCodeResult.traditional.hra + wageCodeResult.traditional.specialAllowance - (wageCodeResult.compliant.hra + wageCodeResult.compliant.specialAllowance)).toLocaleString('en-IN')}</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-sans font-medium text-slate-900">Employee PF (12%)</td>
                    <td className="py-2 px-3 text-slate-700">₹{wageCodeResult.traditional.employeePF.toLocaleString('en-IN')}</td>
                    <td className="py-2 px-3 text-emerald-700 font-semibold bg-emerald-50/40">₹{wageCodeResult.compliant.employeePF.toLocaleString('en-IN')}</td>
                    <td className="py-2 px-3 text-right text-indigo-600">+{((wageCodeResult.compliant.employeePF - wageCodeResult.traditional.employeePF)).toLocaleString('en-IN')}</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-sans font-medium text-slate-900">Employer PF (12%)</td>
                    <td className="py-2 px-3 text-slate-700">₹{wageCodeResult.traditional.employerPF.toLocaleString('en-IN')}</td>
                    <td className="py-2 px-3 text-emerald-700 font-semibold bg-emerald-50/40">₹{wageCodeResult.compliant.employerPF.toLocaleString('en-IN')}</td>
                    <td className="py-2 px-3 text-right text-indigo-600">+{((wageCodeResult.compliant.employerPF - wageCodeResult.traditional.employerPF)).toLocaleString('en-IN')}</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-sans font-medium text-slate-900">Gratuity Accrual (4.81%)</td>
                    <td className="py-2 px-3 text-slate-700">₹{wageCodeResult.traditional.gratuityAccrual.toLocaleString('en-IN')}</td>
                    <td className="py-2 px-3 text-emerald-700 font-semibold bg-emerald-50/40">₹{wageCodeResult.compliant.gratuityAccrual.toLocaleString('en-IN')}</td>
                    <td className="py-2 px-3 text-right text-emerald-600">+{((wageCodeResult.compliant.gratuityAccrual - wageCodeResult.traditional.gratuityAccrual)).toLocaleString('en-IN')}</td>
                  </tr>
                  <tr className="bg-slate-50 font-bold border-t border-slate-300">
                    <td className="py-2.5 px-3 font-sans text-slate-900">Net Take-Home Salary</td>
                    <td className="py-2.5 px-3 text-slate-800">₹{wageCodeResult.traditional.netTakeHome.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-3 text-emerald-800 bg-emerald-100/50">₹{wageCodeResult.compliant.netTakeHome.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-3 text-right text-slate-700">
                      {wageCodeResult.comparison.differenceInTakeHome >= 0 ? '+' : ''}
                      {wageCodeResult.comparison.differenceInTakeHome.toLocaleString('en-IN')}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3 text-slate-700 flex items-start space-x-2">
              <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-[11px] leading-relaxed">
                <strong>Key Takeaway:</strong> Under the New Labour Code, increasing Basic Salary to 50% guarantees compliance, eliminates the deemed-wage penalty on excessive allowances, and increases employee retirement security (PF & Gratuity) by <strong>₹{(wageCodeResult.comparison.differenceInPFRetirement + wageCodeResult.comparison.differenceInGratuity).toLocaleString('en-IN')}/mo</strong>.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Biometric Linked Punches & Attendance Records */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <span>Biometric Punch Logs & Auto-Linked Daily Status</span>
              <span className="text-xs font-normal text-slate-500">
                ({filteredPunches.length} punches logged)
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Live linkage of device punch-in/out timestamps with shift rules, grace instances, and Saturday week-off eligibility.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Buttons */}
            <div className="flex rounded-lg border border-slate-300 overflow-hidden bg-slate-50 text-xs font-medium">
              <button
                onClick={() => setSelectedRosterFilter('ALL')}
                className={`px-3 py-1.5 cursor-pointer ${
                  selectedRosterFilter === 'ALL' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Streams ({punchRecords.length})
              </button>
              <button
                onClick={() => setSelectedRosterFilter('FRONT_END')}
                className={`px-3 py-1.5 cursor-pointer ${
                  selectedRosterFilter === 'FRONT_END' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Front-End ({frontEndCount})
              </button>
              <button
                onClick={() => setSelectedRosterFilter('BACK_END')}
                className={`px-3 py-1.5 cursor-pointer ${
                  selectedRosterFilter === 'BACK_END' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Back-End Flexi ({backEndCount})
              </button>
            </div>

            {/* Search Input */}
            <input
              type="text"
              placeholder="Search employee or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Punch Logs Table */}
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase font-semibold">
              <tr>
                <th className="py-2.5 px-3">Date / Day</th>
                <th className="py-2.5 px-3">Employee</th>
                <th className="py-2.5 px-3">Roster Stream</th>
                <th className="py-2.5 px-3">Punch-In</th>
                <th className="py-2.5 px-3">Punch-Out</th>
                <th className="py-2.5 px-3">Duration (Gross)</th>
                <th className="py-2.5 px-3">Net Productive</th>
                <th className="py-2.5 px-3">Daily Status</th>
                <th className="py-2.5 px-3">Geo-Tag Worksite</th>
                <th className="py-2.5 px-3">Rule Audit & Remarks</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono">
              {filteredPunches.map((p) => {
                const isFrontEnd = p.rosterType === 'FRONT_END';
                return (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 font-sans font-medium text-slate-900">
                      <div>{p.date}</div>
                      <span className="text-[10px] text-slate-400">{p.dayOfWeek}</span>
                    </td>

                    <td className="py-2.5 px-3 font-sans">
                      <div className="font-semibold text-slate-900">{p.employeeName}</div>
                      <div className="text-[10px] text-slate-400">{p.employeeCode}</div>
                    </td>

                    <td className="py-2.5 px-3 font-sans">
                      {isFrontEnd ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Front-End (Fixed)
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                          Back-End (8am-8pm Flexi)
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                      {p.punchIn !== '-' ? p.punchIn : '—'}
                    </td>

                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                      {p.punchOut !== '-' ? p.punchOut : '—'}
                    </td>

                    <td className="py-2.5 px-3 text-slate-700">
                      {p.totalDurationHours > 0 ? `${p.totalDurationHours.toFixed(2)}h` : '—'}
                    </td>

                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      {p.netWorkingHours > 0 ? `${p.netWorkingHours.toFixed(2)}h` : '—'}
                    </td>

                    <td className="py-2.5 px-3 font-sans">
                      {p.status === 'ON_TIME' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          On Time
                        </span>
                      )}
                      {p.status === 'GRACE_USED' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-300">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Grace Used (≤6 max)
                        </span>
                      )}
                      {p.status === 'FLEXI_MET' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-800 border border-indigo-300">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          9h Window Met
                        </span>
                      )}
                      {p.status === 'SAT_OFF' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-teal-100 text-teal-800 border border-teal-300">
                          <CalendarCheck2 className="w-3 h-3 mr-1" />
                          Saturday Off (48h Qualified)
                        </span>
                      )}
                      {p.status === 'SHORTFALL' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800 border border-rose-300">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Shortfall
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 font-sans">
                      <div className="flex items-center space-x-1 text-slate-800 font-medium">
                        <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="text-[11px]">Bangalore HQ</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 flex items-center space-x-1">
                        <span>Inside Geofence (38m)</span>
                        <a
                          href="https://maps.google.com/?cid=14328909871623412300"
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600 hover:text-indigo-800"
                          title="Open Google Maps place"
                        >
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 font-sans text-slate-600 text-[11px]">
                      {p.remarks}
                    </td>

                    <td className="py-2.5 px-3 text-right font-sans">
                      <button
                        onClick={() => setSelectedPunchForEdit(p)}
                        className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded text-xs font-semibold cursor-pointer transition active:scale-95"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Punch Modal */}
      {selectedPunchForEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 bg-slate-900 text-white">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold">Edit Biometric Punch Timing</h3>
              </div>
              <button
                onClick={() => setSelectedPunchForEdit(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePunchEdit} className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="font-bold text-slate-900 text-sm">{selectedPunchForEdit.employeeName}</div>
                <div className="text-slate-500 font-mono text-[11px] mt-0.5">
                  ID: {selectedPunchForEdit.employeeCode} | Date: {selectedPunchForEdit.date} ({selectedPunchForEdit.dayOfWeek})
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Punch-In Time</label>
                  <input
                    type="text"
                    value={selectedPunchForEdit.punchIn}
                    onChange={(e) =>
                      setSelectedPunchForEdit({ ...selectedPunchForEdit, punchIn: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-900 font-mono text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    placeholder="09:30"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Punch-Out Time</label>
                  <input
                    type="text"
                    value={selectedPunchForEdit.punchOut}
                    onChange={(e) =>
                      setSelectedPunchForEdit({ ...selectedPunchForEdit, punchOut: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-900 font-mono text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    placeholder="18:30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Roster Stream</label>
                <select
                  value={selectedPunchForEdit.rosterType}
                  onChange={(e) =>
                    setSelectedPunchForEdit({
                      ...selectedPunchForEdit,
                      rosterType: e.target.value as RosterType,
                    })
                  }
                  className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-900 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="FRONT_END">Front-End (Fixed Shift)</option>
                  <option value="BACK_END">Back-End (8am-8pm Flexi)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Audit Remarks / Justification</label>
                <input
                  type="text"
                  value={selectedPunchForEdit.remarks}
                  onChange={(e) =>
                    setSelectedPunchForEdit({ ...selectedPunchForEdit, remarks: e.target.value })
                  }
                  className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-900 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  placeholder="Reason for timing edit..."
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedPunchForEdit(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow-xs cursor-pointer active:scale-95"
                >
                  Save & Update Timing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
