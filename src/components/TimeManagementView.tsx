import React, { useState, useMemo, useEffect } from 'react';
import {
  Clock,
  Calendar,
  Coffee,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  PlusCircle,
  Shield,
  User,
  Building2,
  ArrowRight,
  RefreshCw,
  Search,
  Filter,
  Check,
  X,
  Play,
  Briefcase,
  Sliders,
  Award,
  AlertCircle,
  FileText,
} from 'lucide-react';
import {
  DailyAttendanceRecord,
  TemporaryExitRequest,
  OutdoorDutyRequest,
  RegularizationRequest,
  TimeManagementConfig,
  PunchType,
  PunchSource,
  ApprovalMappingRecord,
  ApprovalMappingAuditLog,
} from '../types/timeManagement';
import {
  DEFAULT_TIME_MANAGEMENT_CONFIG,
  SAMPLE_DAILY_ATTENDANCE,
  SAMPLE_TEMPORARY_EXITS,
  SAMPLE_OUTDOOR_DUTIES,
  SAMPLE_REGULARIZATIONS,
  SAMPLE_APPROVAL_MAPPINGS,
  SAMPLE_APPROVAL_AUDIT_LOGS,
} from '../data/sampleTimeManagementData';
import * as XLSX from 'xlsx';
import { AttendanceApprovalMappingView } from './AttendanceApprovalMappingView';

import { HRLeaveApprovalsView } from './HRLeaveApprovalsView';

interface TimeManagementViewProps {
  currentMonth: string;
  initialSubTab?:
    | 'daily-desk'
    | 'breaks'
    | 'temp-exits'
    | 'outdoor-duty'
    | 'regularization'
    | 'leave-approvals'
    | 'reports'
    | 'hr-settings'
    | 'approval-mapping';
}

export const TimeManagementView: React.FC<TimeManagementViewProps> = ({ currentMonth, initialSubTab }) => {
  // Active sub-tab state
  const [subTab, setSubTab] = useState<
    | 'daily-desk'
    | 'breaks'
    | 'temp-exits'
    | 'outdoor-duty'
    | 'regularization'
    | 'leave-approvals'
    | 'reports'
    | 'hr-settings'
    | 'approval-mapping'
  >(initialSubTab || 'leave-approvals');

  const STORAGE_KEY_APPROVAL = `payroll_approval_mappings_${currentMonth}`;
  const STORAGE_KEY_ATTENDANCE = `payroll_daily_attendance_${currentMonth}`;
  const STORAGE_KEY_REGULARIZATIONS = `payroll_regularizations_${currentMonth}`;
  const STORAGE_KEY_OUTDOOR = `payroll_outdoor_duties_${currentMonth}`;
  const STORAGE_KEY_EXITS = `payroll_temp_exits_${currentMonth}`;
  const STORAGE_KEY_CONFIG = `payroll_time_config_${currentMonth}`;

  // Approval Mapping states with persistent storage
  const [approvalMappings, setApprovalMappings] = useState<ApprovalMappingRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_APPROVAL);
      return saved ? JSON.parse(saved) : SAMPLE_APPROVAL_MAPPINGS;
    } catch {
      return SAMPLE_APPROVAL_MAPPINGS;
    }
  });

  const [approvalAuditLogs, setApprovalAuditLogs] = useState<ApprovalMappingAuditLog[]>(SAMPLE_APPROVAL_AUDIT_LOGS);


  // Main state with persistent storage
  const [attendanceRecords, setAttendanceRecords] = useState<DailyAttendanceRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ATTENDANCE);
      return saved ? JSON.parse(saved) : SAMPLE_DAILY_ATTENDANCE;
    } catch {
      return SAMPLE_DAILY_ATTENDANCE;
    }
  });

  const [tempExits, setTempExits] = useState<TemporaryExitRequest[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_EXITS);
      return saved ? JSON.parse(saved) : SAMPLE_TEMPORARY_EXITS;
    } catch {
      return SAMPLE_TEMPORARY_EXITS;
    }
  });

  const [outdoorDuties, setOutdoorDuties] = useState<OutdoorDutyRequest[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_OUTDOOR);
      return saved ? JSON.parse(saved) : SAMPLE_OUTDOOR_DUTIES;
    } catch {
      return SAMPLE_OUTDOOR_DUTIES;
    }
  });

  const [regularizations, setRegularizations] = useState<RegularizationRequest[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_REGULARIZATIONS);
      return saved ? JSON.parse(saved) : SAMPLE_REGULARIZATIONS;
    } catch {
      return SAMPLE_REGULARIZATIONS;
    }
  });

  const [config, setConfig] = useState<TimeManagementConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CONFIG);
      return saved ? JSON.parse(saved) : DEFAULT_TIME_MANAGEMENT_CONFIG;
    } catch {
      return DEFAULT_TIME_MANAGEMENT_CONFIG;
    }
  });

  // Persistent sync via useEffect
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_APPROVAL, JSON.stringify(approvalMappings));
    } catch (e) {
      console.warn('Error saving approval mappings', e);
    }
  }, [approvalMappings, STORAGE_KEY_APPROVAL]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ATTENDANCE, JSON.stringify(attendanceRecords));
    } catch (e) {
      console.warn('Error saving attendance records', e);
    }
  }, [attendanceRecords, STORAGE_KEY_ATTENDANCE]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_EXITS, JSON.stringify(tempExits));
    } catch (e) {
      console.warn('Error saving temp exits', e);
    }
  }, [tempExits, STORAGE_KEY_EXITS]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_OUTDOOR, JSON.stringify(outdoorDuties));
    } catch (e) {
      console.warn('Error saving outdoor duties', e);
    }
  }, [outdoorDuties, STORAGE_KEY_OUTDOOR]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_REGULARIZATIONS, JSON.stringify(regularizations));
    } catch (e) {
      console.warn('Error saving regularizations', e);
    }
  }, [regularizations, STORAGE_KEY_REGULARIZATIONS]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
    } catch (e) {
      console.warn('Error saving time config', e);
    }
  }, [config, STORAGE_KEY_CONFIG]);

  // Selected employee for Daily Desk simulation (Default: Aarav Sharma EMP-101)
  const [selectedEmployeeCode, setSelectedEmployeeCode] = useState<string>('EMP-101');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDepartmentFilter, setSelectedDepartmentFilter] = useState<string>('ALL');

  // New Outdoor Duty Modal State
  const [isOutdoorModalOpen, setIsOutdoorModalOpen] = useState(false);
  const [newOdDestination, setNewOdDestination] = useState('');
  const [newOdPurpose, setNewOdPurpose] = useState('');
  const [newOdDate, setNewOdDate] = useState('2026-10-13');
  const [newOdStart, setNewOdStart] = useState('09:30 AM');
  const [newOdEnd, setNewOdEnd] = useState('01:30 PM');
  const [newOdUrgent, setNewOdUrgent] = useState(false);

  // New Regularization Modal State
  const [isRegModalOpen, setIsRegModalOpen] = useState(false);
  const [regType, setRegType] = useState<RegularizationRequest['regularizationType']>('MISSED_FINAL_OUT');
  const [regDate, setRegDate] = useState('2026-10-12');
  const [regCorrection, setRegCorrection] = useState('');
  const [regReason, setRegReason] = useState('');

  // Apply Regularization Modal (matching reference image)
  const [isApplyRegModalOpen, setIsApplyRegModalOpen] = useState(false);
  const [applyRegSelectedDate, setApplyRegSelectedDate] = useState<number>(10);
  const [applyRegAction, setApplyRegAction] = useState('Regularization');
  const [applyRegReason, setApplyRegReason] = useState('Forgot to Punch');
  const [applyRegInTime, setApplyRegInTime] = useState('08:00');
  const [applyRegOutTime, setApplyRegOutTime] = useState('20:00');
  const [applyRegDescription, setApplyRegDescription] = useState('');
  const [applyRegApproverOpen, setApplyRegApproverOpen] = useState(true);

  const handleApplyRegularizationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formattedDate = `2026-10-${String(applyRegSelectedDate).padStart(2, '0')}`;
    const newReq: RegularizationRequest = {
      id: `REG-${Date.now()}`,
      employeeCode: currentRecord.employeeCode,
      employeeName: currentRecord.employeeName,
      department: currentRecord.department || 'Engineering',
      attendanceDate: formattedDate,
      regularizationType: 'MISSED_FINAL_OUT',
      originalPunchDetails: '00:00 to 00:00 (Missing)',
      requestedCorrection: `In: ${applyRegInTime}, Out: ${applyRegOutTime} (${applyRegAction})`,
      reason: `${applyRegReason}: ${applyRegDescription || 'No additional notes'}`,
      submissionDate: new Date().toISOString().substring(0, 10),
      status: 'PENDING_MANAGER',
      approverName: 'Vikram Malhotra',
    };
    setRegularizations([newReq, ...regularizations]);
    setIsApplyRegModalOpen(false);
    alert(`Regularization request submitted successfully for ${applyRegSelectedDate}th Oct 2026!`);
  };

  // New Temporary Exit Modal
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);
  const [exitReason, setExitReason] = useState('');
  const [exitDestination, setExitDestination] = useState('');
  const [exitType, setExitType] = useState<'PERSONAL' | 'OFFICIAL'>('PERSONAL');

  const currentRecord = useMemo(() => {
    return (
      attendanceRecords.find((r) => r.employeeCode === selectedEmployeeCode) ||
      attendanceRecords[0]
    );
  }, [attendanceRecords, selectedEmployeeCode]);

  // Handle Punch Action
  const handlePerformPunch = (punchType: PunchType) => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const timestampIso = now.toISOString();

    setAttendanceRecords((prev) =>
      prev.map((rec) => {
        if (rec.employeeCode === selectedEmployeeCode) {
          const newPunch = {
            id: `P-${Date.now()}`,
            timestamp: timestampIso,
            time: timeStr,
            punchType,
            source: 'WEB_PORTAL' as PunchSource,
          };
          const updatedPunches = [...rec.punches, newPunch];

          let firstIn = rec.firstIn;
          let finalOut = rec.finalOut;
          let lunchOut = rec.lunchOut;
          let lunchIn = rec.lunchIn;
          let teaOut = rec.teaOut;
          let teaIn = rec.teaIn;
          let outsideOut = rec.outsideOut;
          let outsideIn = rec.outsideIn;

          if (punchType === 'FIRST_IN') firstIn = timeStr;
          if (punchType === 'FINAL_OUT') finalOut = timeStr;
          if (punchType === 'LUNCH_OUT') lunchOut = timeStr;
          if (punchType === 'LUNCH_IN') lunchIn = timeStr;
          if (punchType === 'TEA_OUT') teaOut = timeStr;
          if (punchType === 'TEA_IN') teaIn = timeStr;
          if (punchType === 'OUTSIDE_OUT') outsideOut = timeStr;
          if (punchType === 'OUTSIDE_IN') outsideIn = timeStr;

          // Determine next valid punch
          let nextValid: PunchType | 'COMPLETED' = 'COMPLETED';
          if (punchType === 'FIRST_IN') nextValid = 'LUNCH_OUT';
          else if (punchType === 'LUNCH_OUT') nextValid = 'LUNCH_IN';
          else if (punchType === 'LUNCH_IN') nextValid = 'TEA_OUT';
          else if (punchType === 'TEA_OUT') nextValid = 'TEA_IN';
          else if (punchType === 'TEA_IN') nextValid = 'FINAL_OUT';
          else if (punchType === 'FINAL_OUT') nextValid = 'COMPLETED';

          const netProd = 480; // recalculated simplified
          return {
            ...rec,
            firstIn,
            finalOut,
            lunchOut,
            lunchIn,
            teaOut,
            teaIn,
            outsideOut,
            outsideIn,
            status: finalOut ? 'PRESENT' : 'INCOMPLETE_PUNCH',
            nextValidPunch: nextValid,
            punches: updatedPunches,
            netProductiveMinutes: netProd,
          };
        }
        return rec;
      })
    );
  };

  // Submit Outdoor Duty
  const handleCreateOutdoorDuty = (e: React.FormEvent) => {
    e.preventDefault();
    const newOd: OutdoorDutyRequest = {
      id: `OD-${Date.now()}`,
      employeeCode: currentRecord.employeeCode,
      employeeName: currentRecord.employeeName,
      department: currentRecord.department,
      dutyDate: newOdDate,
      plannedStartTime: newOdStart,
      plannedEndTime: newOdEnd,
      destination: newOdDestination,
      purpose: newOdPurpose,
      reportingManager: currentRecord.reportingManager,
      submissionTimestamp: new Date().toLocaleString(),
      status: newOdUrgent ? 'URGENT_REVIEW' : 'PENDING',
      creditedMinutes: 0,
    };
    setOutdoorDuties([newOd, ...outdoorDuties]);
    setIsOutdoorModalOpen(false);
    setNewOdDestination('');
    setNewOdPurpose('');
  };

  // Submit Regularization
  const handleCreateRegularization = (e: React.FormEvent) => {
    e.preventDefault();
    const newReg: RegularizationRequest = {
      id: `REG-${Date.now()}`,
      employeeCode: currentRecord.employeeCode,
      employeeName: currentRecord.employeeName,
      department: currentRecord.department,
      attendanceDate: regDate,
      regularizationType: regType,
      originalPunchDetails: `First In: ${currentRecord.firstIn || 'N/A'} | Final Out: ${currentRecord.finalOut || 'N/A'}`,
      requestedCorrection: regCorrection,
      reason: regReason,
      submissionDate: new Date().toLocaleString(),
      status: 'PENDING_MANAGER',
    };
    setRegularizations([newReg, ...regularizations]);
    setIsRegModalOpen(false);
    setRegCorrection('');
    setRegReason('');
  };

  // Submit Temporary Exit
  const handleCreateTempExit = (e: React.FormEvent) => {
    e.preventDefault();
    const newExit: TemporaryExitRequest = {
      id: `EXT-${Date.now()}`,
      employeeCode: currentRecord.employeeCode,
      employeeName: currentRecord.employeeName,
      department: currentRecord.department,
      date: new Date().toISOString().split('T')[0],
      outTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      reason: exitReason,
      destination: exitDestination,
      expectedReturnTime: '1 Hour',
      exitType,
      status: 'OUT_NOW',
    };
    setTempExits([newExit, ...tempExits]);
    setIsExitModalOpen(false);
    setExitReason('');
    setExitDestination('');
  };

  // Approve / Reject Regularization
  const handleUpdateRegStatus = (id: string, status: 'APPROVED' | 'REJECTED') => {
    setRegularizations((prev) =>
      prev.map((reg) =>
        reg.id === id
          ? {
              ...reg,
              status,
              approverName: currentRecord.reportingManager,
              approvalTimestamp: new Date().toLocaleString(),
            }
          : reg
      )
    );
  };

  // Export Reports to Excel
  const handleExportExcel = () => {
    const dataToExport = attendanceRecords.map((r) => ({
      'Employee Code': r.employeeCode,
      'Employee Name': r.employeeName,
      'Department': r.department,
      'Designation': r.designation,
      'Date': r.attendanceDate,
      'Status': r.status,
      'First In': r.firstIn || '-',
      'Final Out': r.finalOut || '-',
      'Lunch Duration (Mins)': r.lunchDurationMinutes,
      'Tea Duration (Mins)': r.teaDurationMinutes,
      'Net Productive (Hrs)': (r.netProductiveMinutes / 60).toFixed(2),
      'Shortfall (Mins)': r.shortfallMinutes,
      'Overtime (Mins)': r.overtimeMinutes,
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Attendance & Time');
    XLSX.writeFile(wb, `Time_Management_Report_${currentMonth}.xlsx`);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Advanced Time Management & Attendance Module
              </h2>
              <span className="bg-emerald-100 text-emerald-800 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-emerald-200">
                Enterprise Active
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-3xl">
              Complete shift management, real-time punch validation, lunch & tea break controls, personal office exits, outdoor duty approvals, regularization workflows, and 8-hour productive time compliance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportExcel}
              className="flex items-center bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg shadow-xs transition active:scale-95 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5" />
              Export Attendance .xlsx
            </button>
            <button
              onClick={() => setIsRegModalOpen(true)}
              className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg shadow-xs transition active:scale-95 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5 mr-1.5" />
              Request Regularization
            </button>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 mt-6 pt-4 border-t border-slate-100">
          {[
            { id: 'leave-approvals', label: 'Leave Requests & Approvals', icon: Calendar, badge: 'Live Sync' },
            { id: 'daily-desk', label: 'Daily Time Desk & Punches', icon: Clock },
            { id: 'breaks', label: 'Lunch & Tea Breaks', icon: Coffee },
            { id: 'temp-exits', label: 'Temporary Exits', icon: MapPin },
            { id: 'outdoor-duty', label: 'Outdoor Duty', icon: Briefcase },
            { id: 'regularization', label: 'Regularization', icon: CheckCircle2 },
            { id: 'approval-mapping', label: 'Attendance Approval Mapping', icon: Shield, badge: '2-Level Rules' },
            { id: 'reports', label: 'Reports & Analytics', icon: FileText },
            { id: 'hr-settings', label: 'HR Rules & Config', icon: Sliders },
          ].map((tab: any) => {
            const Icon = tab.icon;
            const isActive = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id as any)}
                className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ml-1 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-indigo-100 text-indigo-800'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* --- SUB-TAB: LEAVE REQUESTS & APPROVALS DESK --- */}
      {subTab === 'leave-approvals' && (
        <HRLeaveApprovalsView />
      )}

      {/* --- SUB-TAB 1: DAILY TIME DESK & LIVE PUNCHES --- */}
      {subTab === 'daily-desk' && (
        <div className="space-y-6">
          {/* Employee Selector & Quick Punch Box */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs lg:col-span-1 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center">
                <User className="w-4 h-4 mr-1.5 text-indigo-600" />
                Select Active Employee Identity
              </h3>
              <p className="text-xs text-slate-500">
                Simulating logged-in user context to record trusted punches and view personal time details.
              </p>
              <select
                value={selectedEmployeeCode}
                onChange={(e) => setSelectedEmployeeCode(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500"
              >
                {attendanceRecords.map((r) => (
                  <option key={r.employeeCode} value={r.employeeCode}>
                    {r.employeeName} ({r.employeeCode}) - {r.department}
                  </option>
                ))}
              </select>

              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Designation:</span>
                  <span className="font-semibold text-slate-800">{currentRecord.designation}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Department:</span>
                  <span className="font-semibold text-slate-800">{currentRecord.department}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Reporting Manager:</span>
                  <span className="font-semibold text-slate-800">{currentRecord.reportingManager}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Today Status:</span>
                  <span className="font-bold text-emerald-600">{currentRecord.status}</span>
                </div>
              </div>
            </div>

            {/* Punch Action Control Center */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center">
                    <Clock className="w-4 h-4 mr-1.5 text-indigo-600" />
                    Trusted Server Punch Console
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Record live office punches using server timestamp. Next suggested action:{' '}
                    <span className="font-bold text-indigo-600 uppercase">{currentRecord.nextValidPunch}</span>
                  </p>
                </div>
                <span className="bg-blue-50 text-blue-700 text-xs font-semibold px-2.5 py-1 rounded-md border border-blue-200">
                  Required: {currentRecord.requiredProductiveMinutes / 60} Hrs
                </span>
              </div>

              {/* Punch Buttons Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                {[
                  { type: 'FIRST_IN', label: '1. First In', icon: Play, color: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
                  { type: 'LUNCH_OUT', label: '2. Lunch Out', icon: Coffee, color: 'bg-amber-600 hover:bg-amber-700 text-white' },
                  { type: 'LUNCH_IN', label: '3. Lunch In', icon: Coffee, color: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
                  { type: 'TEA_OUT', label: '4. Tea Out', icon: Coffee, color: 'bg-amber-600 hover:bg-amber-700 text-white' },
                  { type: 'TEA_IN', label: '5. Tea In', icon: Coffee, color: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
                  { type: 'OUTSIDE_OUT', label: '6. Outside Out', icon: MapPin, color: 'bg-purple-600 hover:bg-purple-700 text-white' },
                  { type: 'OUTSIDE_IN', label: '7. Outside In', icon: MapPin, color: 'bg-purple-600 hover:bg-purple-700 text-white' },
                  { type: 'FINAL_OUT', label: '8. Final Out', icon: CheckCircle2, color: 'bg-slate-800 hover:bg-slate-700 text-white' },
                ].map((btn) => {
                  const Icon = btn.icon;
                  return (
                    <button
                      key={btn.type}
                      onClick={() => handlePerformPunch(btn.type as PunchType)}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl font-semibold text-xs transition active:scale-95 shadow-xs cursor-pointer ${btn.color}`}
                    >
                      <Icon className="w-4 h-4 mb-1" />
                      <span>{btn.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Today's Metrics Breakdown */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block">First In / Final Out</span>
                  <span className="font-bold text-slate-800 text-sm">
                    {currentRecord.firstIn || '--'} → {currentRecord.finalOut || '--'}
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block">Lunch / Tea Duration</span>
                  <span className="font-bold text-slate-800 text-sm">
                    {currentRecord.lunchDurationMinutes}m / {currentRecord.teaDurationMinutes}m
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block">Net Productive Hours</span>
                  <span className="font-bold text-emerald-600 text-sm">
                    {(currentRecord.netProductiveMinutes / 60).toFixed(2)} Hrs
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block">Shortfall / Overtime</span>
                  <span className="font-bold text-slate-800 text-sm">
                    {currentRecord.shortfallMinutes > 0 ? `${currentRecord.shortfallMinutes}m Short` : `+${currentRecord.overtimeMinutes}m OT`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* All Employees Daily Attendance Table */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">
                Daily Attendance Register ({currentRecord.attendanceDate})
              </h3>
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search employee..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-3">Employee</th>
                    <th className="p-3">Department</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">First In</th>
                    <th className="p-3">Final Out</th>
                    <th className="p-3">Lunch Dur.</th>
                    <th className="p-3">Net Productive</th>
                    <th className="p-3">Shortfall</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {attendanceRecords
                    .filter((r) => !searchQuery || r.employeeName.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50">
                        <td className="p-3 font-semibold text-slate-900">
                          {rec.employeeName}
                          <span className="block text-[10px] text-slate-400">{rec.employeeCode}</span>
                        </td>
                        <td className="p-3 text-slate-600">{rec.department}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              rec.status === 'PRESENT'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {rec.status}
                          </span>
                        </td>
                        <td className="p-3 font-mono">{rec.firstIn || '--'}</td>
                        <td className="p-3 font-mono">{rec.finalOut || '--'}</td>
                        <td className="p-3">{rec.lunchDurationMinutes} mins</td>
                        <td className="p-3 font-bold text-slate-900">
                          {(rec.netProductiveMinutes / 60).toFixed(2)} hrs
                        </td>
                        <td className="p-3 text-rose-600 font-semibold">
                          {rec.shortfallMinutes > 0 ? `${rec.shortfallMinutes}m` : '-'}
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() => setSelectedEmployeeCode(rec.employeeCode)}
                            className="text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
                          >
                            Inspect Desk
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --- SUB-TAB 2: LUNCH & TEA BREAK MANAGEMENT --- */}
      {subTab === 'breaks' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center">
              <Coffee className="w-4 h-4 mr-1.5 text-amber-600" />
              Configured Break Rules & Excess Break Tracking
            </h3>
            <p className="text-xs text-slate-500">
              Company-wide break parameters configured by HR/Admin. Actual durations are calculated from paired Out/In punches.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <span className="text-xs text-slate-500 block font-semibold">Lunch Break Allowance</span>
                <span className="text-xl font-bold text-slate-900">
                  {config.breakConfig.lunchAllowedMinutes} Minutes
                </span>
                <span className="block text-[11px] text-amber-700">
                  Status: {config.breakConfig.lunchPaid ? 'Paid' : 'Unpaid (Deducted)'}
                </span>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <span className="text-xs text-slate-500 block font-semibold">Tea Break Allowance</span>
                <span className="text-xl font-bold text-slate-900">
                  {config.breakConfig.teaAllowedMinutes} Minutes / Day
                </span>
                <span className="block text-[11px] text-emerald-700">
                  Max Permitted: {config.breakConfig.maxTeaBreaks} sessions (Paid)
                </span>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <span className="text-xs text-slate-500 block font-semibold">Grace Buffer</span>
                <span className="text-xl font-bold text-slate-900">
                  {config.breakConfig.graceMinutes} Minutes
                </span>
                <span className="block text-[11px] text-slate-500">No double deduction applied</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- SUB-TAB 3: TEMPORARY OFFICE EXITS --- */}
      {subTab === 'temp-exits' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-900 flex items-center">
                <MapPin className="w-4 h-4 mr-1.5 text-purple-600" />
                Temporary Office Exits & Personal Outings
              </h3>
              <button
                onClick={() => setIsExitModalOpen(true)}
                className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg cursor-pointer"
              >
                Log Temporary Exit
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-3">Employee</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Out Time</th>
                    <th className="p-3">Destination</th>
                    <th className="p-3">Reason</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {tempExits.map((ext) => (
                    <tr key={ext.id} className="hover:bg-slate-50">
                      <td className="p-3 font-semibold text-slate-900">
                        {ext.employeeName}
                        <span className="block text-[10px] text-slate-400">{ext.employeeCode}</span>
                      </td>
                      <td className="p-3">{ext.date}</td>
                      <td className="p-3 font-mono">{ext.outTime}</td>
                      <td className="p-3 text-slate-700">{ext.destination}</td>
                      <td className="p-3 text-slate-600">{ext.reason}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800">
                          {ext.exitType}
                        </span>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            ext.status === 'OUT_NOW'
                              ? 'bg-amber-100 text-amber-800 animate-pulse'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {ext.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --- SUB-TAB 4: OUTDOOR DUTY APPLICATION --- */}
      {subTab === 'outdoor-duty' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-900 flex items-center">
                <Briefcase className="w-4 h-4 mr-1.5 text-indigo-600" />
                Outdoor Duty Applications & Client Visits
              </h3>
              <button
                onClick={() => setIsOutdoorModalOpen(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg cursor-pointer"
              >
                Apply Outdoor Duty
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-3">Employee</th>
                    <th className="p-3">Duty Date</th>
                    <th className="p-3">Destination</th>
                    <th className="p-3">Purpose</th>
                    <th className="p-3">Manager</th>
                    <th className="p-3">Credited Hrs</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {outdoorDuties.map((od) => (
                    <tr key={od.id} className="hover:bg-slate-50">
                      <td className="p-3 font-semibold text-slate-900">
                        {od.employeeName}
                        <span className="block text-[10px] text-slate-400">{od.employeeCode}</span>
                      </td>
                      <td className="p-3">{od.dutyDate}</td>
                      <td className="p-3 text-slate-800 font-medium">{od.destination}</td>
                      <td className="p-3 text-slate-600">{od.purpose}</td>
                      <td className="p-3 text-slate-700">{od.reportingManager}</td>
                      <td className="p-3 font-bold text-emerald-600">
                        {(od.creditedMinutes / 60).toFixed(1)} hrs
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            od.status === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : od.status === 'URGENT_REVIEW'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {od.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --- SUB-TAB 5: ATTENDANCE REGULARIZATION --- */}
      {subTab === 'regularization' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center">
                  <CheckCircle2 className="w-4 h-4 mr-1.5 text-indigo-600" />
                  Attendance Regularization Tracker & Manager Approvals
                </h3>
                <p className="text-xs text-slate-500">
                  Review and approve employee requests for missed punches, incorrect timestamps, or attendance exceptions.
                </p>
              </div>
              <button
                onClick={() => setIsApplyRegModalOpen(true)}
                className="bg-red-700 hover:bg-red-800 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer flex items-center space-x-1.5 shadow-xs"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Apply Regularization</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-3">Employee</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Requested Correction & Reason</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {regularizations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-slate-50">
                      <td className="p-3 font-semibold text-slate-900">
                        {reg.employeeName}
                        <span className="block text-[10px] text-slate-400">{reg.employeeCode}</span>
                      </td>
                      <td className="p-3">{reg.attendanceDate}</td>
                      <td className="p-3">
                        <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md font-semibold text-[10px]">
                          {reg.regularizationType}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="font-bold text-slate-800 block">{reg.requestedCorrection}</span>
                        <span className="text-slate-500 text-[11px]">{reg.reason}</span>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            reg.status === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : reg.status === 'REJECTED'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {reg.status}
                        </span>
                      </td>
                      <td className="p-3">
                        {reg.status.includes('PENDING') ? (
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleUpdateRegStatus(reg.id, 'APPROVED')}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded-md text-[10px] font-semibold cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleUpdateRegStatus(reg.id, 'REJECTED')}
                              className="bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 rounded-md text-[10px] font-semibold cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400 font-medium">Processed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --- SUB-TAB 6: REPORTS & ANALYTICS --- */}
      {subTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Time Management & 8-Hour Compliance Reports</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <h4 className="text-xs font-bold text-slate-800">Daily Attendance Summary</h4>
                <p className="text-xs text-slate-500">View complete present, absent, shortfall, and overtime counts for today.</p>
                <button onClick={handleExportExcel} className="text-xs text-indigo-600 font-semibold hover:underline cursor-pointer">
                  Download Report (.xlsx) →
                </button>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <h4 className="text-xs font-bold text-slate-800">Shortfall & Excess Hours</h4>
                <p className="text-xs text-slate-500">Track employees falling below 8 hours productive time per day.</p>
                <button onClick={handleExportExcel} className="text-xs text-indigo-600 font-semibold hover:underline cursor-pointer">
                  Download Report (.xlsx) →
                </button>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <h4 className="text-xs font-bold text-slate-800">Outdoor Duty & Travel Report</h4>
                <p className="text-xs text-slate-500">Approved outdoor duty hours and client visit compliance.</p>
                <button onClick={handleExportExcel} className="text-xs text-indigo-600 font-semibold hover:underline cursor-pointer">
                  Download Report (.xlsx) →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- SUB-TAB 7: HR SETTINGS --- */}
      {subTab === 'hr-settings' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4 max-w-2xl">
            <h3 className="text-sm font-bold text-slate-900">HR Productive Time & Break Rules Configuration</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Required Productive Minutes per Day</label>
                <input
                  type="number"
                  value={config.defaultRequiredMinutes}
                  onChange={(e) => setConfig({ ...config, defaultRequiredMinutes: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Lunch Break Allowed Minutes</label>
                <input
                  type="number"
                  value={config.breakConfig.lunchAllowedMinutes}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      breakConfig: { ...config.breakConfig, lunchAllowedMinutes: Number(e.target.value) },
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
              <button
                onClick={() => alert('HR Time Management Rules Saved Successfully!')}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-lg cursor-pointer"
              >
                Save Configuration
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- SUB-TAB: ATTENDANCE APPROVAL MAPPING --- */}
      {subTab === 'approval-mapping' && (
        <AttendanceApprovalMappingView
          currentMonth={currentMonth}
          mappings={approvalMappings}
          onUpdateMappings={setApprovalMappings}
          auditLogs={approvalAuditLogs}
          onUpdateAuditLogs={setApprovalAuditLogs}
        />
      )}

      {/* MODAL: Outdoor Duty Application */}
      {isOutdoorModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Apply for Outdoor Duty / Client Visit</h3>
            <form onSubmit={handleCreateOutdoorDuty} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Destination / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Client Site - DLF Phase 3"
                  value={newOdDestination}
                  onChange={(e) => setNewOdDestination(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Purpose / Work Details</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Quarterly audit presentation"
                  value={newOdPurpose}
                  onChange={(e) => setNewOdPurpose(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>
              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="urgent"
                  checked={newOdUrgent}
                  onChange={(e) => setNewOdUrgent(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <label htmlFor="urgent" className="font-semibold text-slate-700">
                  Flag as Urgent / Emergency Request (Requires Manager Review)
                </label>
              </div>
              <div className="flex justify-end space-x-2 pt-4">
                <button
                  type="button"
                  onClick={() => setIsOutdoorModalOpen(false)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-semibold cursor-pointer"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Regularization Request */}
      {isRegModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Submit Attendance Regularization</h3>
            <form onSubmit={handleCreateRegularization} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Regularization Type</label>
                <select
                  value={regType}
                  onChange={(e) => setRegType(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                >
                  <option value="MISSED_FIRST_IN">Missed First In</option>
                  <option value="MISSED_FINAL_OUT">Missed Final Out</option>
                  <option value="MISSED_LUNCH">Missed Lunch Punch</option>
                  <option value="INCORRECT_TIMESTAMP">Incorrect Timestamp</option>
                  <option value="OTHER_EXCEPTION">Other Exception</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Requested Correction Details</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Set Final Out to 06:30 PM"
                  value={regCorrection}
                  onChange={(e) => setRegCorrection(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Explain why correction is needed..."
                  value={regReason}
                  onChange={(e) => setRegReason(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4">
                <button
                  type="button"
                  onClick={() => setIsRegModalOpen(false)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-semibold cursor-pointer"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Temporary Exit */}
      {isExitModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Log Temporary Office Exit</h3>
            <form onSubmit={handleCreateTempExit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Exit Type</label>
                <select
                  value={exitType}
                  onChange={(e) => setExitType(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                >
                  <option value="PERSONAL">Personal Exit</option>
                  <option value="OFFICIAL">Official Work (Short Outing)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Destination</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bank / Post Office / Client"
                  value={exitDestination}
                  onChange={(e) => setExitDestination(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Urgent documentation"
                  value={exitReason}
                  onChange={(e) => setExitReason(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4">
                <button
                  type="button"
                  onClick={() => setIsExitModalOpen(false)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-semibold cursor-pointer"
                >
                  Confirm Exit Out
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Apply Regularization (Matching Attached Design) */}
      {isApplyRegModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            {/* Red Title Bar */}
            <div className="bg-red-700 text-white px-6 py-4 flex items-center justify-between shrink-0">
              <h2 className="text-base font-bold tracking-wide">Apply Regularization</h2>
              <button
                onClick={() => setIsApplyRegModalOpen(false)}
                className="text-white hover:text-red-200 text-xl font-bold cursor-pointer p-1"
                title="Close"
              >
                ×
              </button>
            </div>

            {/* Modal Body: Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
              {/* Left Column: Calendar Date Picker & Status Legend */}
              <div className="lg:col-span-5 p-6 space-y-6 flex flex-col justify-between bg-slate-50/50">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-sm">Select dates</h3>
                    <span className="text-slate-400 text-xs">⌄</span>
                  </div>

                  {/* Calendar Month Navigation */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
                    <div className="flex items-center justify-between font-bold text-red-600 px-2">
                      <button type="button" className="p-1 hover:bg-red-50 rounded-lg cursor-pointer">
                        ‹
                      </button>
                      <span className="text-slate-800 text-sm">October 2026</span>
                      <button type="button" className="p-1 hover:bg-red-50 rounded-lg cursor-pointer">
                        ›
                      </button>
                    </div>

                    {/* Weekday headers */}
                    <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-400 uppercase">
                      <div>Sun</div>
                      <div>Mon</div>
                      <div>Tue</div>
                      <div>Wed</div>
                      <div>Thu</div>
                      <div>Fri</div>
                      <div>Sat</div>
                    </div>

                    {/* Days Grid */}
                    <div className="grid grid-cols-7 gap-y-3 text-center text-xs">
                      {/* Blank offset for Oct 2026 start */}
                      <div className="text-slate-300">27</div>
                      <div className="text-slate-300">28</div>
                      <div className="text-slate-300">29</div>
                      <div className="text-slate-300">30</div>
                      {/* Days 1 to 31 */}
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                        const isSelected = applyRegSelectedDate === day;
                        let dotColor = 'bg-emerald-500';
                        if (day === 4 || day === 11 || day === 18 || day === 25) dotColor = 'bg-slate-400';
                        else if (day === 6) dotColor = 'bg-amber-500';
                        else if (day === 21) dotColor = 'bg-purple-600';

                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => setApplyRegSelectedDate(day)}
                            className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition cursor-pointer ${
                              isSelected
                                ? 'bg-lime-500 text-white font-bold ring-2 ring-lime-600 ring-offset-2'
                                : 'hover:bg-slate-100 text-slate-800 font-medium'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full mb-0.5 ${dotColor}`} />
                            <span>{day}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Status Legend */}
                  <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-[11px] text-slate-600 pt-2 px-1">
                    <div className="flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-red-600" />
                      <span>Absent</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-600" />
                      <span>Present</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-slate-400" />
                      <span>Leave Applied</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-purple-600" />
                      <span>Leave Approved</span>
                    </div>
                    <div className="ml-auto text-slate-400 font-bold">•••</div>
                  </div>
                </div>

                {/* Left Footer Buttons */}
                <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsApplyRegModalOpen(false)}
                    className="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsApplyRegModalOpen(false)}
                    className="bg-red-700 hover:bg-red-800 text-white px-6 py-2 rounded-xl text-xs font-semibold cursor-pointer shadow-xs"
                  >
                    Proceed
                  </button>
                </div>
              </div>

              {/* Right Column: Regularization Form for Selected Date */}
              <div className="lg:col-span-7 p-6 space-y-6 flex flex-col justify-between bg-white">
                <form onSubmit={handleApplyRegularizationSubmit} className="space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h3 className="font-bold text-slate-900 text-sm">Regularization for selected dates</h3>
                    <span className="text-slate-400 text-xs">∧</span>
                  </div>

                  {/* Date & Shift Info Grid */}
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-slate-500 font-medium block">Date</span>
                      <strong className="text-red-600 text-sm font-bold">
                        {applyRegSelectedDate}th Oct 2026
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 font-medium block">Scheduled</span>
                      <span className="text-slate-900 font-semibold font-mono">08:00 am to 08:00 pm</span>
                    </div>
                    <div>
                      <span className="text-slate-500 font-medium block">Actual</span>
                      <span className="text-slate-900 font-semibold font-mono">00:00 to 00:00</span>
                    </div>
                    <div>
                      <span className="text-slate-500 font-medium block">Pre-post time</span>
                      <span className="text-slate-900 font-semibold font-mono">05:00 am to 04:00 am</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-500 font-medium block">Shift Name</span>
                      <span className="text-slate-900 font-bold">NON-SALES (Mon to Sat)</span>
                    </div>
                    <div>
                      <span className="text-slate-500 font-medium block">Total Hours</span>
                      <span className="text-slate-900 font-mono font-bold">12:00</span>
                    </div>
                  </div>

                  {/* Input Fields Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-slate-100">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Select Action <span className="text-red-600">*</span>
                      </label>
                      <select
                        value={applyRegAction}
                        onChange={(e) => setApplyRegAction(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-red-500"
                      >
                        <option value="Regularization">Regularization</option>
                        <option value="Shift Change">Shift Change</option>
                        <option value="Duty Off">Duty Off</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Select Reason <span className="text-red-600">*</span>
                      </label>
                      <select
                        value={applyRegReason}
                        onChange={(e) => setApplyRegReason(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 font-medium focus:ring-2 focus:ring-red-500"
                      >
                        <option value="Forgot to Punch">Forgot to Punch</option>
                        <option value="Official Duty">Official Duty</option>
                        <option value="Client Visit">Client Visit</option>
                        <option value="System Issue">System Issue / Biometric Failure</option>
                        <option value="Transport Delay">Transport Delay</option>
                        <option value="Medical Emergency">Medical Emergency</option>
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block font-semibold text-slate-700">
                          Regularize In Time <span className="text-red-600">*</span>
                        </label>
                        <span className="text-[10px] text-slate-400">Select or enter time</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={applyRegInTime}
                          onChange={(e) => setApplyRegInTime(e.target.value)}
                          className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-slate-800 font-medium font-mono text-xs focus:ring-2 focus:ring-red-500"
                        >
                          <option value="06:00">06:00 AM</option>
                          <option value="07:00">07:00 AM</option>
                          <option value="08:00">08:00 AM (Shift Start)</option>
                          <option value="08:30">08:30 AM</option>
                          <option value="09:00">09:00 AM</option>
                          <option value="09:30">09:30 AM</option>
                          <option value="10:00">10:00 AM</option>
                          <option value="11:00">11:00 AM</option>
                          <option value="12:00">12:00 PM (Midday)</option>
                          <option value="13:00">01:00 PM</option>
                          <option value="14:00">02:00 PM</option>
                          <option value="18:00">06:00 PM</option>
                        </select>
                        <input
                          type="text"
                          required
                          placeholder="HH:MM (e.g. 08:00)"
                          value={applyRegInTime}
                          onChange={(e) => setApplyRegInTime(e.target.value)}
                          className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-slate-800 font-medium font-mono text-xs focus:ring-2 focus:ring-red-500"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block font-semibold text-slate-700">
                          Regularize Out Time <span className="text-red-600">*</span>
                        </label>
                        <span className="text-[10px] text-slate-400">Select or enter time</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={applyRegOutTime}
                          onChange={(e) => setApplyRegOutTime(e.target.value)}
                          className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-slate-800 font-medium font-mono text-xs focus:ring-2 focus:ring-red-500"
                        >
                          <option value="13:00">01:00 PM (Half Day)</option>
                          <option value="14:00">02:00 PM</option>
                          <option value="17:00">05:00 PM</option>
                          <option value="18:00">06:00 PM</option>
                          <option value="19:00">07:00 PM</option>
                          <option value="20:00">08:00 PM (Shift End)</option>
                          <option value="20:30">08:30 PM</option>
                          <option value="21:00">09:00 PM</option>
                          <option value="21:30">09:30 PM</option>
                          <option value="22:00">10:00 PM</option>
                          <option value="23:00">11:00 PM</option>
                        </select>
                        <input
                          type="text"
                          required
                          placeholder="HH:MM (e.g. 20:00)"
                          value={applyRegOutTime}
                          onChange={(e) => setApplyRegOutTime(e.target.value)}
                          className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-slate-800 font-medium font-mono text-xs focus:ring-2 focus:ring-red-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Description</label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      placeholder="Enter your message here(max 500 characters)"
                      value={applyRegDescription}
                      onChange={(e) => setApplyRegDescription(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 text-xs focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <p className="text-[11px] text-slate-500 italic">
                    Actual hours worked and Attendance Status will reflect after Attendance Processing.
                  </p>

                  {/* Approver Accordion */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setApplyRegApproverOpen(!applyRegApproverOpen)}
                      className="w-full bg-slate-50 px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                    >
                      <span>Approver</span>
                      <span>{applyRegApproverOpen ? '∧' : '⌄'}</span>
                    </button>
                    {applyRegApproverOpen && (
                      <div className="p-3 bg-white space-y-2 text-xs border-t border-slate-200">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">Level 1 (Reporting Manager):</span>
                          <span className="font-bold text-indigo-900">Vikram Malhotra (VP of Engineering)</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">Level 2 (Reviewing HOD):</span>
                          <span className="font-bold text-purple-900">Sunita Rao (Head of HR & People Ops)</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Footer Buttons */}
                  <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setIsApplyRegModalOpen(false)}
                      className="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 px-6 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-red-700 hover:bg-red-800 text-white px-8 py-2.5 rounded-xl text-xs font-bold cursor-pointer shadow-md"
                    >
                      Apply
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
