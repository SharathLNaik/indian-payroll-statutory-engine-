import React, { useState } from 'react';
import {
  UserPlus,
  Upload,
  FileSpreadsheet,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Users,
  Check,
  Building2,
  Landmark,
  FileCheck,
  Lock,
  Unlock,
  Percent,
} from 'lucide-react';
import {
  HRRole,
  NewJoineeMaster,
  RolePermission,
  RosterType,
} from '../types/rosterBiometric';
import { HR_ROLE_PERMISSIONS } from '../data/sampleRosterBiometricData';
import * as XLSX from 'xlsx';

interface NewJoineeMasterViewProps {
  enrolledJoinees: NewJoineeMaster[];
  onAddJoinee: (joinee: NewJoineeMaster) => void;
  onBulkAddJoinees: (joinees: NewJoineeMaster[]) => void;
  activeRole: HRRole;
  onChangeActiveRole: (role: HRRole) => void;
  currentMonth: string;
  onOpenAdminAccess?: () => void;
  allowRbacControl?: boolean;
}

export const NewJoineeMasterView: React.FC<NewJoineeMasterViewProps> = ({
  enrolledJoinees,
  onAddJoinee,
  onBulkAddJoinees,
  activeRole,
  onChangeActiveRole,
  currentMonth,
  onOpenAdminAccess,
  allowRbacControl = true,
}) => {
  const [activeSection, setActiveSection] = useState<'ENROLLMENT' | 'RBAC'>('ENROLLMENT');
  const [entryMode, setEntryMode] = useState<'ONLINE_FORM' | 'BULK_UPLOAD'>('ONLINE_FORM');

  // Single Entry Form State
  const [formData, setFormData] = useState({
    employeeCode: `EMP0${enrolledJoinees.length + 13}`,
    employeeName: '',
    gender: 'Male',
    department: 'Engineering',
    designation: 'Software Engineer',
    dateOfJoining: '2026-09-01',
    pan: '',
    uan: '',
    bankName: 'HDFC Bank',
    bankAccountNumber: '',
    ifscCode: 'HDFC0000240',
    rosterType: 'FRONT_END' as RosterType,
    annualCTC: 600000,
    monthlyGross: 50000,
    basicSalary: 25000, // 50%
    hra: 12500,
    specialAllowance: 12500,
  });

  const [formSuccess, setFormSuccess] = useState(false);
  const [bulkSuccessCount, setBulkSuccessCount] = useState<number | null>(null);

  // Auto-calculate CTC breakdown when annualCTC changes
  const handleAnnualCTCChange = (annual: number) => {
    const monthly = Math.round(annual / 12);
    const basic = Math.round(monthly * 0.5); // 50% New Labour Code rule
    const hra = Math.round(monthly * 0.25);
    const special = Math.max(0, monthly - basic - hra);

    setFormData((prev) => ({
      ...prev,
      annualCTC: annual,
      monthlyGross: monthly,
      basicSalary: basic,
      hra,
      specialAllowance: special,
    }));
  };

  // Submit Online Single Entry
  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.employeeName.trim() || !formData.employeeCode.trim()) return;

    const isCompliant = formData.basicSalary / formData.monthlyGross >= 0.5;

    const newJoinee: NewJoineeMaster = {
      id: `NJ-${Date.now()}`,
      employeeCode: formData.employeeCode,
      employeeName: formData.employeeName,
      gender: formData.gender,
      department: formData.department,
      designation: formData.designation,
      dateOfJoining: formData.dateOfJoining,
      pan: formData.pan.toUpperCase() || 'ABCDE1234F',
      uan: formData.uan || '101928374650',
      bankName: formData.bankName,
      bankAccountNumber: formData.bankAccountNumber || '123456789012',
      ifscCode: formData.ifscCode.toUpperCase() || 'HDFC0000240',
      rosterType: formData.rosterType,
      annualCTC: formData.annualCTC,
      monthlyGross: formData.monthlyGross,
      basicSalary: formData.basicSalary,
      hra: formData.hra,
      specialAllowance: formData.specialAllowance,
      isCompliant50Rule: isCompliant,
      enrolledDate: new Date().toISOString().split('T')[0],
      enrollmentSource: 'ONLINE_FORM',
    };

    onAddJoinee(newJoinee);
    setFormSuccess(true);
    setTimeout(() => setFormSuccess(false), 3500);

    // Reset next code
    setFormData((prev) => ({
      ...prev,
      employeeCode: `EMP0${enrolledJoinees.length + 14}`,
      employeeName: '',
      pan: '',
      uan: '',
      bankAccountNumber: '',
    }));
  };

  // Download Bulk Joinee Template
  const handleDownloadBulkTemplate = () => {
    const headers = [
      {
        'Employee_Code': 'EMP020',
        'Employee_Name': 'Karan Malhotra',
        'Gender': 'Male',
        'Department': 'Operations',
        'Designation': 'Process Analyst',
        'Date_Of_Joining': '2026-09-01',
        'Roster_Type': 'BACK_END',
        'Annual_CTC': 540000,
        'Monthly_Gross': 45000,
        'Basic_Salary': 22500,
        'HRA': 11250,
        'Special_Allowance': 11250,
        'PAN': 'ABCDK9988L',
        'UAN_No': '101992837461',
        'Bank_Name': 'State Bank of India',
        'Bank_Account_Number': '30091823746',
        'IFSC_Code': 'SBIN0001234',
      },
      {
        'Employee_Code': 'EMP021',
        'Employee_Name': 'Shalini Gupta',
        'Gender': 'Female',
        'Department': 'Support',
        'Designation': 'Support Executive',
        'Date_Of_Joining': '2026-09-05',
        'Roster_Type': 'FRONT_END',
        'Annual_CTC': 420000,
        'Monthly_Gross': 35000,
        'Basic_Salary': 17500,
        'HRA': 8750,
        'Special_Allowance': 8750,
        'PAN': 'EFGHM5544N',
        'UAN_No': '101992837462',
        'Bank_Name': 'ICICI Bank',
        'Bank_Account_Number': '001105098234',
        'IFSC_Code': 'ICIC0000011',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(headers);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'New Joinee Template');
    XLSX.writeFile(wb, 'New_Joinee_Bulk_Upload_Template.xlsx');
  };

  // Handle Bulk Excel File Upload
  const handleBulkFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const firstSheetName = wb.SheetNames[0];
        const rows: any[] = XLSX.utils.sheet_to_json(wb.Sheets[firstSheetName]);

        const parsed: NewJoineeMaster[] = rows.map((r, i) => {
          const gross = parseFloat(r.Monthly_Gross || r.Gross_Salary || 0) || 50000;
          const basic = parseFloat(r.Basic_Salary || r.BASIC_SALARY || 0) || gross * 0.5;
          const annual = parseFloat(r.Annual_CTC || 0) || gross * 12;

          return {
            id: `NJ-BULK-${Date.now()}-${i}`,
            employeeCode: String(r.Employee_Code || `EMP0${enrolledJoinees.length + i + 20}`),
            employeeName: String(r.Employee_Name || `Joinee ${i + 1}`),
            gender: String(r.Gender || 'Male'),
            department: String(r.Department || 'Operations'),
            designation: String(r.Designation || 'Executive'),
            dateOfJoining: String(r.Date_Of_Joining || '2026-09-01'),
            pan: String(r.PAN || 'ABCDE1234F'),
            uan: String(r.UAN_No || r.UAN || '101928374650'),
            bankName: String(r.Bank_Name || 'HDFC Bank'),
            bankAccountNumber: String(r.Bank_Account_Number || '1234567890'),
            ifscCode: String(r.IFSC_Code || 'HDFC0000240'),
            rosterType: (r.Roster_Type === 'BACK_END' ? 'BACK_END' : 'FRONT_END') as RosterType,
            annualCTC: annual,
            monthlyGross: gross,
            basicSalary: basic,
            hra: parseFloat(r.HRA || 0) || gross * 0.25,
            specialAllowance: parseFloat(r.Special_Allowance || 0) || gross * 0.25,
            isCompliant50Rule: basic / gross >= 0.5,
            enrolledDate: new Date().toISOString().split('T')[0],
            enrollmentSource: 'BULK_UPLOAD',
          };
        });

        onBulkAddJoinees(parsed);
        setBulkSuccessCount(parsed.length);
        setTimeout(() => setBulkSuccessCount(null), 4000);
      } catch (err) {
        console.error('Failed to parse bulk file', err);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Section Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                {allowRbacControl ? 'New Joinee Master & Admin RBAC Control' : 'New Joinee Master & Onboarding KYC'}
              </h2>
              <span className="bg-indigo-100 text-indigo-800 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-indigo-200">
                {enrolledJoinees.length} Joinees Enrolled
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              {allowRbacControl
                ? 'Enroll single or bulk employees with New Labour Code 50% Basic CTC compliance. Administrator can exercise full control and manage role-specific permissions for HR personnel.'
                : 'Enroll single or bulk new joinees, verify bank/PAN/UAN KYC details, and configure initial CTC structures.'}
            </p>
          </div>

          {allowRbacControl && (
          <div className="flex rounded-lg border border-slate-300 overflow-hidden bg-slate-50 text-xs font-semibold">
            <button
              onClick={() => setActiveSection('ENROLLMENT')}
              className={`px-4 py-2 cursor-pointer transition ${
                activeSection === 'ENROLLMENT'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Joinee &amp; CTC Enrollment
            </button>
            <button
              onClick={() => setActiveSection('RBAC')}
              className={`px-4 py-2 cursor-pointer transition ${
                activeSection === 'RBAC'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Admin &amp; HR Permissions (RBAC)
            </button>
          </div>
          )}
        </div>
      </div>

      {(activeSection === 'ENROLLMENT' || !allowRbacControl) && (
        <div className="space-y-6">
          {/* Sub-mode Selection */}
          <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
            <div className="flex items-center space-x-2 font-semibold text-slate-800">
              <span>Enrollment Method:</span>
              <button
                onClick={() => setEntryMode('ONLINE_FORM')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  entryMode === 'ONLINE_FORM'
                    ? 'bg-white text-indigo-700 shadow-xs border border-slate-200 font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Online Form (1-2 Employees)
              </button>
              <button
                onClick={() => setEntryMode('BULK_UPLOAD')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  entryMode === 'BULK_UPLOAD'
                    ? 'bg-white text-indigo-700 shadow-xs border border-slate-200 font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bulk Excel / CSV Upload
              </button>
            </div>

            <button
              onClick={handleDownloadBulkTemplate}
              className="flex items-center bg-white hover:bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 shadow-xs font-semibold cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
              Download Bulk Template .xlsx
            </button>
          </div>

          {/* Online Single Entry Form */}
          {entryMode === 'ONLINE_FORM' && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-5">
                <div className="flex items-center space-x-2">
                  <UserPlus className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Online Single Employee Enrollment & CTC Structuring
                  </h3>
                </div>
                <span className="text-[11px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-200 font-medium">
                  Auto-50% Basic Formula Applied
                </span>
              </div>

              {formSuccess && (
                <div className="mb-5 bg-emerald-50 border border-emerald-300 text-emerald-800 px-4 py-2.5 rounded-lg text-xs flex items-center space-x-2 animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    <strong>Employee Enrolled Successfully!</strong> Record added to master database with compliant New Labour Code structure.
                  </span>
                </div>
              )}

              <form onSubmit={handleSingleSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-slate-600 font-medium mb-1">Employee Code *</label>
                    <input
                      type="text"
                      required
                      value={formData.employeeCode}
                      onChange={(e) => setFormData({ ...formData, employeeCode: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-semibold focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 font-medium mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Kumar"
                      value={formData.employeeName}
                      onChange={(e) => setFormData({ ...formData, employeeName: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-semibold focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 font-medium mb-1">Department</label>
                    <select
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-semibold focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    >
                      <option value="Engineering">Engineering</option>
                      <option value="Operations">Operations</option>
                      <option value="Support">Support</option>
                      <option value="Finance">Finance</option>
                      <option value="HR">HR</option>
                      <option value="Sales">Sales</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-600 font-medium mb-1">Designation</label>
                    <input
                      type="text"
                      value={formData.designation}
                      onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-semibold focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-slate-600 font-medium mb-1">Date of Joining</label>
                    <input
                      type="date"
                      value={formData.dateOfJoining}
                      onChange={(e) => setFormData({ ...formData, dateOfJoining: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-semibold focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 font-medium mb-1">
                      Assigned Roster Stream *
                    </label>
                    <select
                      value={formData.rosterType}
                      onChange={(e) =>
                        setFormData({ ...formData, rosterType: e.target.value as RosterType })
                      }
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-semibold focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    >
                      <option value="FRONT_END">Front-End (Fixed 09:30 - 18:30, 6 Grace)</option>
                      <option value="BACK_END">Back-End (8am-8pm Flexi 9h, Sat Off eligible)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-600 font-medium mb-1">PAN Card Number</label>
                    <input
                      type="text"
                      maxLength={10}
                      placeholder="ABCDE1234F"
                      value={formData.pan}
                      onChange={(e) => setFormData({ ...formData, pan: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-mono text-xs uppercase focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 font-medium mb-1">UAN Number (12 digits)</label>
                    <input
                      type="text"
                      maxLength={12}
                      placeholder="101928374650"
                      value={formData.uan}
                      onChange={(e) => setFormData({ ...formData, uan: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-mono text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Salary & CTC Breakdown according to New Labour Code 50% Rule */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mt-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 flex items-center">
                      <Percent className="w-3.5 h-3.5 text-emerald-600 mr-1.5" />
                      CTC & Wage Code Structure (50% Basic Rule)
                    </span>
                    <span className="text-[11px] font-mono text-emerald-700 font-bold bg-emerald-100/70 px-2 py-0.5 rounded">
                      Basic: {Math.round((formData.basicSalary / formData.monthlyGross) * 100)}% of Gross
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div>
                      <label className="block text-slate-600 mb-1 font-medium">Annual CTC (₹)</label>
                      <input
                        type="number"
                        step="10000"
                        value={formData.annualCTC}
                        onChange={(e) => handleAnnualCTCChange(parseFloat(e.target.value) || 0)}
                        className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-bold text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 mb-1 font-medium">Monthly Gross (₹)</label>
                      <input
                        type="number"
                        disabled
                        value={formData.monthlyGross}
                        className="w-full bg-slate-100 border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-700 font-mono text-xs cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 mb-1 font-medium">
                        Basic Salary (≥50%)
                      </label>
                      <input
                        type="number"
                        value={formData.basicSalary}
                        onChange={(e) =>
                          setFormData({ ...formData, basicSalary: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full bg-white border border-emerald-400 rounded-md px-2.5 py-1.5 text-emerald-800 font-bold text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 mb-1 font-medium">HRA (₹)</label>
                      <input
                        type="number"
                        value={formData.hra}
                        onChange={(e) =>
                          setFormData({ ...formData, hra: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-mono text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 mb-1 font-medium">Special Allowance</label>
                      <input
                        type="number"
                        value={formData.specialAllowance}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            specialAllowance: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2 rounded-lg shadow-xs transition active:scale-95 cursor-pointer text-xs"
                  >
                    <UserPlus className="w-3.5 h-3.5 mr-1.5" />
                    Enroll Joinee to Master Register
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Bulk Upload Option */}
          {entryMode === 'BULK_UPLOAD' && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs text-center">
              <div className="max-w-xl mx-auto py-6">
                <div className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center mx-auto mb-3 text-indigo-600">
                  <Upload className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Upload Bulk New Joinees & CTC File
                </h3>
                <p className="text-xs text-slate-500 mt-1 mb-5">
                  Upload populated Excel (.xlsx) or CSV file with employee demographic, bank, UAN, and CTC components.
                </p>

                {bulkSuccessCount !== null && (
                  <div className="mb-4 bg-emerald-50 border border-emerald-300 text-emerald-800 px-4 py-2.5 rounded-lg text-xs flex items-center justify-center space-x-2 animate-fadeIn">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Successfully enrolled <strong>{bulkSuccessCount} new joiners</strong> into the active database!
                    </span>
                  </div>
                )}

                <label className="inline-flex items-center bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-5 py-2.5 rounded-lg shadow-xs transition active:scale-95 cursor-pointer">
                  <Upload className="w-4 h-4 mr-2" />
                  Select Excel File (.xlsx / .csv)
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleBulkFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Table of Enrolled New Joinees */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center justify-between">
              <span>Recently Enrolled Joinees Master ({enrolledJoinees.length})</span>
              <span className="text-xs text-slate-400 font-normal">
                Synchronized with Master Register
              </span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Employee Name</th>
                    <th className="py-2.5 px-3">Department</th>
                    <th className="py-2.5 px-3">Roster</th>
                    <th className="py-2.5 px-3">DOJ</th>
                    <th className="py-2.5 px-3">Monthly Gross</th>
                    <th className="py-2.5 px-3">Basic (50%)</th>
                    <th className="py-2.5 px-3">Wage Code Status</th>
                    <th className="py-2.5 px-3">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {enrolledJoinees.map((j) => (
                    <tr key={j.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-semibold text-slate-800">{j.employeeCode}</td>
                      <td className="py-2 px-3 font-sans font-medium text-slate-900">{j.employeeName}</td>
                      <td className="py-2 px-3 font-sans text-slate-600">{j.department}</td>
                      <td className="py-2 px-3 font-sans">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300">
                          {j.rosterType === 'FRONT_END' ? 'Front-End' : 'Back-End Flexi'}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-600">{j.dateOfJoining}</td>
                      <td className="py-2 px-3 font-bold text-slate-900">₹{j.monthlyGross.toLocaleString('en-IN')}</td>
                      <td className="py-2 px-3 text-emerald-700 font-bold">₹{j.basicSalary.toLocaleString('en-IN')}</td>
                      <td className="py-2 px-3 font-sans">
                        {j.isCompliant50Rule ? (
                          <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
                            Compliant (≥50%)
                          </span>
                        ) : (
                          <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded font-semibold">
                            Needs Revision
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 font-sans text-[11px] text-slate-500">
                        {j.enrollmentSource === 'ONLINE_FORM' ? 'Online Form' : 'Bulk Excel'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* RBAC Section */}
      {activeSection === 'RBAC' && (
        <div className="space-y-6">
          {/* Administrator Full Control Banner */}
          <div className="bg-slate-900 text-white rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <Shield className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">
                  Administrator Role-Based Access Control (RBAC)
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                As the system administrator, you have full control over all modules and can delegate segregated scopes of work to each HR staff member (Attendance, Payroll, Statutory, Payslips).
              </p>
            </div>

            {/* Persona Switcher & Admin Portal Shortcut */}
            <div className="flex flex-wrap items-center gap-2.5">
              {onOpenAdminAccess && (
                <button
                  type="button"
                  onClick={onOpenAdminAccess}
                  className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs shadow-xs cursor-pointer transition"
                >
                  <Shield className="w-3.5 h-3.5 mr-1.5" />
                  <span>Open Full Admin Access Portal</span>
                </button>
              )}

              <div className="flex items-center space-x-2 bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg text-xs">
                <span className="text-slate-400 font-medium">Current Role:</span>
                <select
                  value={activeRole}
                  onChange={(e) => onChangeActiveRole(e.target.value as HRRole)}
                  className="bg-transparent text-indigo-300 font-bold focus:outline-none cursor-pointer"
                >
                  {HR_ROLE_PERMISSIONS.map((p) => (
                    <option key={p.role} value={p.role} className="bg-slate-800 text-white">
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Cards for each HR Role */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {HR_ROLE_PERMISSIONS.map((perm) => {
              const isCurrent = activeRole === perm.role;
              return (
                <div
                  key={perm.role}
                  className={`bg-white rounded-xl border p-5 shadow-xs transition flex flex-col justify-between ${
                    isCurrent ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-bold text-slate-900">{perm.title}</h4>
                      {isCurrent && (
                        <span className="bg-indigo-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
                          Active User
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mb-3">{perm.description}</p>

                    <div className="space-y-1.5 pt-2 border-t border-slate-100 text-[11px]">
                      <div className="font-semibold text-slate-700 mb-1">Assigned Scope of Work:</div>
                      {perm.scopeOfWork.map((scope, idx) => (
                        <div key={idx} className="flex items-start space-x-1.5 text-slate-600">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{scope}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => onChangeActiveRole(perm.role)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer ${
                        isCurrent
                          ? 'bg-slate-100 text-slate-400 cursor-default'
                          : 'bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white'
                      }`}
                    >
                      {isCurrent ? 'Currently Acting as this Role' : 'Switch to this Role'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
