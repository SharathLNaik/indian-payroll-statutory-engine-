import React, { useState } from 'react';
import {
  Users,
  Search,
  Download,
  Eye,
  User,
  Building,
  CreditCard,
  ShieldCheck,
  HeartPulse,
  Landmark,
  Receipt,
  Calendar,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { ValidatedRecord } from '../types/payroll';
import { downloadCSV, downloadExcel } from '../utils/exportUtils';
import { ModuleExportDropdown } from './ModuleExportDropdown';

interface EmployeeReportViewProps {
  records: ValidatedRecord[];
  currentMonth: string;
  onDownloadPackage?: () => void;
}

export const EmployeeReportView: React.FC<EmployeeReportViewProps> = ({
  records,
  currentMonth,
  onDownloadPackage,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<ValidatedRecord | null>(records[0] || null);

  const filteredRecords = records.filter((r) => {
    const term = (searchTerm || '').trim().toLowerCase();
    if (!term) return true;
    return (
      String(r.employeeCode || '').toLowerCase().includes(term) ||
      String(r.employeeName || '').toLowerCase().includes(term) ||
      String(r.uan || '').toLowerCase().includes(term) ||
      String(r.pan || '').toLowerCase().includes(term) ||
      String(r.department || '').toLowerCase().includes(term) ||
      String(r.location || '').toLowerCase().includes(term) ||
      String(r.company || '').toLowerCase().includes(term)
    );
  });

  const handleExportExcel = () => {
    const data = records.map((r) => ({
      Employee_Code: r.employeeCode,
      Employee_Name: r.employeeName,
      Department: r.department,
      Designation: r.designation,
      Company: r.company,
      Location: r.location,
      UAN: r.uan,
      PAN: r.pan,
      Bank_Name: r.bankName,
      Account_No: r.bankAccount,
      IFSC: r.ifsc,
      Days_Worked: r.daysWorked,
      LOP_Days: r.lop,
      Gross_Salary: r.uploadedGross,
      PF_ded: r.deductions.pf,
      PT_ded: r.deductions.pt,
      TDS_ded: r.deductions.tds,
      Total_Deduction: r.deductions.uploadedTotalDeductions,
      Net_Salary: r.uploadedNet,
    }));
    downloadExcel(`Employee_Master_Roster_${currentMonth}`, 'Employee_Roster', data);
  };

  const handleExportCSV = () => {
    const data = records.map((r) => ({
      Employee_Code: r.employeeCode,
      Employee_Name: r.employeeName,
      Department: r.department,
      Gross_Salary: r.uploadedGross,
      Total_Deductions: r.deductions.uploadedTotalDeductions,
      Net_Salary: r.uploadedNet,
    }));
    downloadCSV(`Employee_Roster_${currentMonth}.csv`, data);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start space-x-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 text-indigo-600 mt-0.5">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Employee 360° Master Dossier & Salary Ledger
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Instant search by Code, Name, UAN, PAN, Department, or Entity with complete 360° statutory breakdown.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Dropdown Button for Generating & Exporting Employee Reports */}
          <ModuleExportDropdown
            label="Generate & Export Employee Dossiers"
            variant="emerald"
            onDownloadZip={onDownloadPackage}
            options={[
              {
                label: 'All Employees Master Roster',
                sublabel: `All ${records.length} employees with complete salary, bank & statutory details`,
                formatBadge: '.xlsx',
                isHighlight: true,
                onClick: handleExportExcel,
              },
              {
                label: 'Employee Master Roster Data',
                sublabel: 'Standard comma-separated format for HRMS and payroll import',
                formatBadge: '.csv',
                onClick: handleExportCSV,
              },
              ...(selectedRecord
                ? [
                    {
                      label: `Selected: ${selectedRecord.employeeName} (${selectedRecord.employeeCode})`,
                      sublabel: 'Comprehensive 360° profile, statutory breakdown & earnings',
                      formatBadge: '.xlsx',
                      onClick: () => {
                        const data = [
                          { Attribute: 'Employee Code', Value: selectedRecord.employeeCode },
                          { Attribute: 'Employee Name', Value: selectedRecord.employeeName },
                          { Attribute: 'Father Name', Value: selectedRecord.fatherName },
                          { Attribute: 'Department', Value: selectedRecord.department },
                          { Attribute: 'Designation', Value: selectedRecord.designation },
                          { Attribute: 'Company', Value: selectedRecord.company },
                          { Attribute: 'Location', Value: selectedRecord.location },
                          { Attribute: 'PAN', Value: selectedRecord.pan },
                          { Attribute: 'UAN', Value: selectedRecord.uan },
                          { Attribute: 'Bank Name', Value: selectedRecord.bankName },
                          { Attribute: 'Bank Account Number', Value: selectedRecord.bankAccount },
                          { Attribute: 'IFSC Code', Value: selectedRecord.ifsc },
                          { Attribute: 'Days Worked', Value: selectedRecord.daysWorked },
                          { Attribute: 'Loss of Pay (LOP)', Value: selectedRecord.lop },
                          { Attribute: 'Calculated Gross', Value: selectedRecord.calculatedGross },
                          { Attribute: 'Uploaded Gross', Value: selectedRecord.uploadedGross },
                          { Attribute: 'EPF Wages', Value: selectedRecord.pf.epfWages },
                          { Attribute: 'Employee PF (12%)', Value: selectedRecord.pf.eeShare },
                          { Attribute: 'Employer EPS (8.33%)', Value: selectedRecord.pf.erEpsShare },
                          { Attribute: 'Employer EPF (3.67%)', Value: selectedRecord.pf.erEpfShare },
                          { Attribute: 'ESI Wages', Value: selectedRecord.esi.esiWages },
                          { Attribute: 'Employee ESI (0.75%)', Value: selectedRecord.esi.eeContribution },
                          { Attribute: 'Employer ESI (3.25%)', Value: selectedRecord.esi.erContribution },
                          { Attribute: 'State PT', Value: selectedRecord.pt.calculatedPt },
                          { Attribute: 'TDS Deduction', Value: selectedRecord.tds.totalTaxDeduction },
                          { Attribute: 'Total Deductions', Value: selectedRecord.deductions.uploadedTotalDeductions },
                          { Attribute: 'Net Salary Payable', Value: selectedRecord.uploadedNet },
                        ];
                        downloadExcel(`Employee_${selectedRecord.employeeCode}_Dossier_${currentMonth}`, 'Dossier', data);
                      },
                    },
                  ]
                : []),
            ]}
          />
        </div>
      </div>

      {/* Two-Column Layout: Left Search & Roster, Right 360° Profile View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Roster List (4 cols) */}
        <div className="lg:col-span-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search code, name, UAN, PAN, dept..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-indigo-500 shadow-xs"
            />
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden max-h-[680px] overflow-y-auto divide-y divide-slate-100">
            {filteredRecords.map((r) => {
              const isSelected = selectedRecord?.employeeCode === r.employeeCode;
              return (
                <div
                  key={r.employeeCode}
                  onClick={() => setSelectedRecord(r)}
                  className={`p-3.5 cursor-pointer transition text-xs ${
                    isSelected
                      ? 'bg-indigo-50/80 border-l-4 border-indigo-600'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{r.employeeName}</span>
                    <span className="font-mono text-[11px] text-slate-500 font-semibold">
                      {r.employeeCode}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {r.department} • {r.designation}
                  </div>
                  <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-slate-100 text-[11px]">
                    <span className="text-slate-500 font-medium">Net Payout:</span>
                    <span className="font-bold font-mono text-slate-800">
                      ₹{r.uploadedNet.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 360° Detailed Profile (8 cols) */}
        <div className="lg:col-span-8">
          {selectedRecord ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
              {/* Header profile card */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 gap-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                    {(selectedRecord.employeeName || 'E').charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {selectedRecord.employeeName}
                    </h3>
                    <div className="text-xs text-slate-500 flex items-center space-x-2 mt-0.5">
                      <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        {selectedRecord.employeeCode}
                      </span>
                      <span>•</span>
                      <span>{selectedRecord.designation}</span>
                      <span>•</span>
                      <span>{selectedRecord.department}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      String(selectedRecord?.statusDesc || selectedRecord?.status || '').toLowerCase().includes('active')
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {selectedRecord?.statusDesc || selectedRecord?.status || 'ACTIVE'}
                  </span>
                </div>
              </div>

              {/* Master Credentials Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 block text-[10px]">PAN NUMBER</span>
                  <span className="font-mono font-bold text-slate-800">
                    {selectedRecord.pan || 'NOT PROVIDED'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">EPFO UAN</span>
                  <span className="font-mono font-bold text-slate-800">
                    {selectedRecord.uan || 'NOT PROVIDED'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">BANK ACCOUNT</span>
                  <span className="font-mono font-bold text-slate-800 truncate block">
                    {selectedRecord.bankAccount || 'NOT PROVIDED'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">BANK & IFSC</span>
                  <span className="font-bold text-slate-800 truncate block">
                    {selectedRecord.bankName} ({selectedRecord.ifsc})
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">DATE OF JOINING</span>
                  <span className="font-medium text-slate-800">{selectedRecord.doj || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">PT STATE / LOCATION</span>
                  <span className="font-medium text-slate-800">
                    {selectedRecord.ptState} ({selectedRecord.location})
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">DAYS WORKED</span>
                  <span className="font-bold text-emerald-700 font-mono">
                    {selectedRecord.daysWorked} days
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">LOSS OF PAY (LOP)</span>
                  <span
                    className={`font-bold font-mono ${
                      selectedRecord.lop > 0 ? 'text-amber-700' : 'text-slate-700'
                    }`}
                  >
                    {selectedRecord.lop} days
                  </span>
                </div>
              </div>

              {/* Earnings vs Deductions Breakdown Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Earnings */}
                <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="font-bold text-slate-900 flex justify-between pb-2 border-b border-slate-100">
                    <span>Earnings (Regular + Arrears)</span>
                    <span className="font-mono text-emerald-700">
                      ₹{selectedRecord.calculatedGross.toLocaleString()}
                    </span>
                  </div>
                  <div className="space-y-1.5 text-slate-600 font-mono">
                    <div className="flex justify-between">
                      <span className="font-sans">Basic Salary:</span>
                      <span>₹{selectedRecord.regularEarnings.basic.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans">HRA:</span>
                      <span>₹{selectedRecord.regularEarnings.hra.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans">Conveyance:</span>
                      <span>₹{selectedRecord.regularEarnings.conveyance.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans">Medical Allowance:</span>
                      <span>₹{selectedRecord.regularEarnings.medical.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans">Other Allowances:</span>
                      <span>₹{selectedRecord.regularEarnings.otherAllowance.toLocaleString()}</span>
                    </div>
                    {selectedRecord.arrearsEarnings.totalArrears > 0 && (
                      <div className="flex justify-between text-blue-700 pt-1 border-t border-slate-100">
                        <span className="font-sans font-semibold">Total Arrears:</span>
                        <span className="font-bold">
                          ₹{selectedRecord.arrearsEarnings.totalArrears.toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                    <span>Gross Salary:</span>
                    <span className="font-mono text-emerald-700">
                      ₹{selectedRecord.uploadedGross.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Deductions */}
                <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="font-bold text-slate-900 flex justify-between pb-2 border-b border-slate-100">
                    <span>Deductions (Statutory & Other)</span>
                    <span className="font-mono text-rose-700">
                      -₹{selectedRecord.deductions.uploadedTotalDeductions.toLocaleString()}
                    </span>
                  </div>
                  <div className="space-y-1.5 text-slate-600 font-mono">
                    <div className="flex justify-between">
                      <span className="font-sans">Employee PF (12%):</span>
                      <span>₹{selectedRecord.deductions.pf.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans">Professional Tax (PT):</span>
                      <span>₹{selectedRecord.deductions.pt.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans">TDS (Income Tax):</span>
                      <span>₹{selectedRecord.deductions.tds.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans">Cess / Surcharge:</span>
                      <span>
                        ₹{(selectedRecord.deductions.cess + selectedRecord.deductions.surcharge).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans">Other / Voluntary (VPF/CMD):</span>
                      <span>
                        ₹{(selectedRecord.deductions.otherDeduction + selectedRecord.deductions.vpf + selectedRecord.deductions.cmd).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                    <span>Total Deductions:</span>
                    <span className="font-mono text-rose-600">
                      -₹{selectedRecord.deductions.uploadedTotalDeductions.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Statutory Derivations Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="flex items-center text-indigo-700 font-bold mb-1">
                    <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                    EPFO Status
                  </div>
                  <div className="text-slate-600">EPF Wages: ₹{selectedRecord.pf.epfWages.toLocaleString()}</div>
                  <div className="text-slate-600">EE Share: ₹{selectedRecord.pf.eeShare.toLocaleString()}</div>
                  <div className="text-slate-600">ER Share: ₹{(selectedRecord.pf.erEpsShare + selectedRecord.pf.erEpfShare).toLocaleString()}</div>
                </div>

                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="flex items-center text-rose-700 font-bold mb-1">
                    <HeartPulse className="w-3.5 h-3.5 mr-1" />
                    ESIC Status
                  </div>
                  <div className="text-slate-600">
                    Status:{' '}
                    {selectedRecord.esi.isEligible ? (
                      <span className="text-rose-700 font-bold">Eligible</span>
                    ) : (
                      'Exempt (>21k)'
                    )}
                  </div>
                  <div className="text-slate-600">EE Share: ₹{selectedRecord.esi.eeContribution}</div>
                  <div className="text-slate-600">ER Share: ₹{selectedRecord.esi.erContribution}</div>
                </div>

                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="flex items-center text-indigo-700 font-bold mb-1">
                    <Landmark className="w-3.5 h-3.5 mr-1" />
                    State PT
                  </div>
                  <div className="text-slate-600">State: {selectedRecord.pt.state}</div>
                  <div className="text-slate-600">Slab: {selectedRecord.pt.applicablePtSlab}</div>
                  <div className="font-bold text-slate-800">Tax: ₹{selectedRecord.pt.calculatedPt}</div>
                </div>

                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="flex items-center text-indigo-700 font-bold mb-1">
                    <Receipt className="w-3.5 h-3.5 mr-1" />
                    Income Tax TDS
                  </div>
                  <div className="text-slate-600">Monthly TDS: ₹{selectedRecord.tds.totalTaxDeduction.toLocaleString()}</div>
                  <div className="text-slate-600">Est Annual: ₹{selectedRecord.tds.annualizedTaxEst.toLocaleString()}</div>
                </div>
              </div>

              {/* Net Disbursable Banner */}
              <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-emerald-900">
                    Net Disbursable Salary (Take-Home)
                  </div>
                  <div className="text-xs text-emerald-700 mt-0.5">
                    Gross (₹{selectedRecord.uploadedGross.toLocaleString()}) − Total Deductions (₹{selectedRecord.deductions.uploadedTotalDeductions.toLocaleString()})
                  </div>
                </div>
                <div className="text-xl font-extrabold text-emerald-800 font-mono">
                  ₹{selectedRecord.uploadedNet.toLocaleString()}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
              Select an employee from the roster to view their complete 360° payroll profile.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
