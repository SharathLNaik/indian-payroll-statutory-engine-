import React, { useState } from 'react';
import {
  Shield,
  Download,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Building2,
  MapPin,
  Users,
  FileText,
  Search,
  Filter,
} from 'lucide-react';
import { PFConfig, StatutoryPFRow, ValidatedRecord } from '../types/payroll';
import { computePFChallanWorking, generateECRText } from '../utils/pfEngine';
import {
  downloadCSV,
  downloadExcel,
  downloadText,
  exportEmployerPFWorkingExcel,
  exportPFChallan,
  exportPFECR,
  exportPFExcel,
} from '../utils/exportUtils';
import { ModuleExportDropdown } from './ModuleExportDropdown';

interface PFModuleViewProps {
  records: ValidatedRecord[];
  pfConfig: PFConfig;
  onUpdateConfig: (config: PFConfig) => void;
  currentMonth: string;
  onDownloadPackage?: () => void;
}

export const PFModuleView: React.FC<PFModuleViewProps> = ({
  records,
  pfConfig,
  onUpdateConfig,
  currentMonth,
  onDownloadPackage,
}) => {
  const [activePFSubTab, setActivePFSubTab] = useState<
    'employee' | 'department' | 'location' | 'challan' | 'reconciliation' | 'employerPf'
  >('employee');
  const [searchTerm, setSearchTerm] = useState('');
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showOnlyMismatches, setShowOnlyMismatches] = useState(false);

  const pfRows = records.map((r) => r.pf);
  const challanWorking = computePFChallanWorking(pfRows, pfConfig);

  // Group by Department
  const deptMap = new Map<string, { employees: number; epfWages: number; eeShare: number; erShare: number; total: number }>();
  pfRows.forEach((r) => {
    const existing = deptMap.get(r.department) || { employees: 0, epfWages: 0, eeShare: 0, erShare: 0, total: 0 };
    existing.employees += 1;
    existing.epfWages += r.epfWages;
    existing.eeShare += r.eeShare + r.vpf + r.arrearPf;
    existing.erShare += r.erEpsShare + r.erEpfShare;
    existing.total += r.totalPfDeposit;
    deptMap.set(r.department, existing);
  });
  const deptList = Array.from(deptMap.entries()).map(([dept, data]) => ({ department: dept, ...data }));

  // Group by Location
  const locMap = new Map<string, { employees: number; epfWages: number; eeShare: number; erShare: number; total: number }>();
  pfRows.forEach((r) => {
    const existing = locMap.get(r.location) || { employees: 0, epfWages: 0, eeShare: 0, erShare: 0, total: 0 };
    existing.employees += 1;
    existing.epfWages += r.epfWages;
    existing.eeShare += r.eeShare + r.vpf + r.arrearPf;
    existing.erShare += r.erEpsShare + r.erEpfShare;
    existing.total += r.totalPfDeposit;
    locMap.set(r.location, existing);
  });
  const locList = Array.from(locMap.entries()).map(([loc, data]) => ({ location: loc, ...data }));

  // Filtered employees
  const filteredPFRows = pfRows.filter((r) => {
    const term = (searchTerm || '').trim().toLowerCase();
    const matches =
      !term ||
      String(r.employeeCode || '').toLowerCase().includes(term) ||
      String(r.employeeName || '').toLowerCase().includes(term) ||
      String(r.uan || '').toLowerCase().includes(term) ||
      String(r.department || '').toLowerCase().includes(term);

    if (!matches) return false;
    if (showOnlyMismatches) return r.status === 'MISMATCH';
    return true;
  });

  const handleDownloadECR = () => {
    const text = generateECRText(pfRows, pfConfig.ecrDelimiter);
    downloadText(`EPFO_ECR_${currentMonth.replace(/\s+/g, '_')}.txt`, text);
  };

  const handleDownloadExcel = () => {
    const data = pfRows.map((r) => ({
      Employee_Code: r.employeeCode,
      Employee_Name: r.employeeName,
      UAN: r.uan,
      Department: r.department,
      Location: r.location,
      Days_Worked: r.daysWorked,
      NCP_Days: r.ncpDays,
      Gross_Salary: r.grossSalary,
      EPF_Wages: r.epfWages,
      EPS_Wages: r.epsWages,
      EE_Share_12Pct: r.eeShare,
      ER_EPS_Share: r.erEpsShare,
      ER_EPF_Share: r.erEpfShare,
      VPF: r.vpf,
      Arrear_PF: r.arrearPf,
      Total_PF_Deposit: r.totalPfDeposit,
      Register_PF_ded: r.uploadedPf,
      Difference: r.difference,
      Status: r.status,
    }));
    downloadExcel(`PF_Report_${currentMonth}`, 'PF_Statutory', data);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Stats & ECR Button */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 text-indigo-600 mt-0.5">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                EPFO Statutory PF Module & Unified Portal ECR Generator
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically calculates EPF (12%), EPS (8.33%), ER EPF (3.67%), Admin & EDLI
                charges directly from Basic + Arrear salary.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowConfigModal(true)}
              className="flex items-center text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg border border-slate-200 transition"
            >
              <Sliders className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
              Ceiling & Settings
            </button>

            {/* Dropdown Button for Generating & Exporting PF Reports */}
            <ModuleExportDropdown
              label="Generate & Export PF Reports"
              variant="indigo"
              onDownloadZip={onDownloadPackage}
              options={[
                {
                  label: 'EPFO Unified Portal ECR File',
                  sublabel: `Delimited by ${pfConfig.ecrDelimiter} (Unified Portal format)`,
                  formatBadge: '.txt',
                  isHighlight: true,
                  icon: <FileText className="w-4 h-4 text-indigo-600" />,
                  onClick: handleDownloadECR,
                },
                {
                  label: 'PF Monthly Statutory Schedule',
                  sublabel: 'Full EPF & EPS wages, 12% EE & ER splits',
                  formatBadge: '.xlsx',
                  onClick: handleDownloadExcel,
                },
                {
                  label: 'PF Challan Working (Challan 01, 02, 10, 21)',
                  sublabel: 'EPFO remittance statement with admin charges',
                  formatBadge: '.xlsx',
                  onClick: () => exportPFChallan(records, currentMonth),
                },
                {
                  label: 'Employee PF Roster',
                  sublabel: 'Raw tabular breakdown of EPF contributions',
                  formatBadge: '.csv',
                  onClick: () => {
                    const csvData = records.map((r) => ({
                      UAN: r.pf.uan,
                      Member_Name: r.pf.employeeName,
                      Gross_Wages: r.pf.grossSalary,
                      EPF_Wages: r.pf.epfWages,
                      EPS_Wages: r.pf.epsWages,
                      EDLI_Wages: r.pf.edliWages,
                      EE_Share: r.pf.eeShare,
                      EPS_Share: r.pf.erEpsShare,
                      ER_Share: r.pf.erEpfShare,
                      NCP_Days: r.pf.ncpDays,
                      Refund_Of_Advances: r.pf.refundOfAdvances,
                    }));
                    downloadCSV(`PF_Roster_${currentMonth}.csv`, csvData);
                  },
                },
              ]}
            />
          </div>
        </div>

        {/* Sub-tab Pills */}
        <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-100 text-xs">
          <button
            onClick={() => setActivePFSubTab('employee')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activePFSubTab === 'employee'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Employee-wise PF Report
          </button>
          <button
            onClick={() => setActivePFSubTab('department')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activePFSubTab === 'department'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Department-wise PF
          </button>
          <button
            onClick={() => setActivePFSubTab('location')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activePFSubTab === 'location'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Location-wise PF
          </button>
          <button
            onClick={() => setActivePFSubTab('challan')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activePFSubTab === 'challan'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            PF Challan Working (A/c 1, 2, 10, 21)
          </button>
          <button
            onClick={() => setActivePFSubTab('reconciliation')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activePFSubTab === 'reconciliation'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            PF Reconciliation (Register vs Calc)
          </button>
          <button
            onClick={() => setActivePFSubTab('employerPf')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${
              activePFSubTab === 'employerPf'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Employer PF Working File</span>
          </button>
        </div>
      </div>

      {/* View 1: Employee-wise PF Table */}
      {activePFSubTab === 'employee' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search UAN, name, code, dept..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex items-center space-x-3 text-xs">
              <button
                onClick={() => setShowOnlyMismatches(!showOnlyMismatches)}
                className={`px-3 py-1.5 rounded-lg border font-semibold ${
                  showOnlyMismatches
                    ? 'bg-rose-50 text-rose-700 border-rose-300'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {showOnlyMismatches ? 'Showing Mismatches' : 'Filter Mismatches'}
              </button>
              <span className="text-slate-500">
                {filteredPFRows.length} employees listed
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-3">UAN & Employee</th>
                    <th className="py-3 px-3">Department</th>
                    <th className="py-3 px-3 text-right">EPF Wages</th>
                    <th className="py-3 px-3 text-right">EPS Wages</th>
                    <th className="py-3 px-3 text-right font-bold text-slate-900">
                      EE Share (12%)
                    </th>
                    <th className="py-3 px-3 text-right">ER EPS (8.33%)</th>
                    <th className="py-3 px-3 text-right">ER EPF (3.67%)</th>
                    <th className="py-3 px-3 text-right">VPF/ArrPF</th>
                    <th className="py-3 px-3 text-right font-bold text-indigo-700">
                      Total Deposit
                    </th>
                    <th className="py-3 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {filteredPFRows.map((r) => (
                    <tr key={r.employeeCode} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-sans">
                        <div className="font-bold text-slate-900">{r.employeeName}</div>
                        <div className="font-mono text-slate-500 text-[10px]">
                          UAN: {r.uan || 'MISSING'} • {r.employeeCode}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-600">{r.department}</td>
                      <td className="py-2.5 px-3 text-right">₹{r.epfWages.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right">₹{r.epsWages.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                        ₹{r.eeShare.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right">₹{r.erEpsShare.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right">₹{r.erEpfShare.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right text-slate-500">
                        {r.vpf + r.arrearPf > 0 ? `₹${(r.vpf + r.arrearPf).toLocaleString()}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-indigo-700">
                        ₹{r.totalPfDeposit.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-center font-sans">
                        {r.status === 'MATCH' ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            MATCH
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                            DIFF ₹{r.difference}
                          </span>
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

      {/* View 2: Department-wise PF */}
      {activePFSubTab === 'department' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4 text-center">Headcount</th>
                <th className="py-3 px-4 text-right">Total EPF Wages</th>
                <th className="py-3 px-4 text-right font-bold">EE Contribution</th>
                <th className="py-3 px-4 text-right font-bold">ER Contribution</th>
                <th className="py-3 px-4 text-right font-extrabold text-indigo-700">
                  Total Remittance
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {deptList.map((d) => (
                <tr key={d.department} className="hover:bg-slate-50 font-sans">
                  <td className="py-3 px-4 font-bold text-slate-900">{d.department}</td>
                  <td className="py-3 px-4 text-center text-slate-600">{d.employees}</td>
                  <td className="py-3 px-4 text-right font-mono">₹{d.epfWages.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                    ₹{d.eeShare.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                    ₹{d.erShare.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-extrabold text-indigo-700">
                    ₹{d.total.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* View 3: Location-wise PF */}
      {activePFSubTab === 'location' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4 text-center">Employees</th>
                <th className="py-3 px-4 text-right">Total EPF Wages</th>
                <th className="py-3 px-4 text-right font-bold">EE Share</th>
                <th className="py-3 px-4 text-right font-bold">ER Share</th>
                <th className="py-3 px-4 text-right font-extrabold text-indigo-700">Total Deposit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {locList.map((l) => (
                <tr key={l.location} className="hover:bg-slate-50 font-sans">
                  <td className="py-3 px-4 font-bold text-slate-900">{l.location}</td>
                  <td className="py-3 px-4 text-center text-slate-600">{l.employees}</td>
                  <td className="py-3 px-4 text-right font-mono">₹{l.epfWages.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold">₹{l.eeShare.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold">₹{l.erShare.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right font-mono font-extrabold text-indigo-700">
                    ₹{l.total.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* View 4: PF Challan Working */}
      {activePFSubTab === 'challan' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs max-w-4xl space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h4 className="text-base font-bold text-slate-900">
              Monthly PF Challan Working & Account-wise Dues
            </h4>
            <p className="text-xs text-slate-500">
              Breakdown required for monthly bank payment on the EPFO Unified Portal.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[11px] text-slate-500 font-medium">Total Wages (EPF)</div>
              <div className="text-base font-bold text-slate-900 mt-0.5">
                ₹{challanWorking.totalEpfWages.toLocaleString()}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[11px] text-slate-500 font-medium">Total Wages (EPS)</div>
              <div className="text-base font-bold text-slate-900 mt-0.5">
                ₹{challanWorking.totalEpsWages.toLocaleString()}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[11px] text-slate-500 font-medium">Total Wages (EDLI)</div>
              <div className="text-base font-bold text-slate-900 mt-0.5">
                ₹{challanWorking.totalEdliWages.toLocaleString()}
              </div>
            </div>
            <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-200">
              <div className="text-[11px] text-indigo-700 font-semibold">Total Challan Amount</div>
              <div className="text-base font-extrabold text-indigo-900 mt-0.5">
                ₹{challanWorking.totalChallanAmount.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Account Code</th>
                  <th className="py-2.5 px-4">Particulars</th>
                  <th className="py-2.5 px-4 text-right">Applicable Rate / Basis</th>
                  <th className="py-2.5 px-4 text-right font-bold">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-800">Account No. 01</td>
                  <td className="py-2.5 px-4">Employees' Provident Fund (EE Share)</td>
                  <td className="py-2.5 px-4 text-right font-mono">12% on EPF Wages</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                    ₹{challanWorking.account01EE.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-800">Account No. 01</td>
                  <td className="py-2.5 px-4">Employer's EPF Contribution (ER Share)</td>
                  <td className="py-2.5 px-4 text-right font-mono">3.67% on EPF Wages</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                    ₹{challanWorking.account01ER.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-800">Account No. 02</td>
                  <td className="py-2.5 px-4">EPF Administrative Charges</td>
                  <td className="py-2.5 px-4 text-right font-mono">0.50% (Min ₹500)</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                    ₹{challanWorking.account02Admin.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-800">Account No. 10</td>
                  <td className="py-2.5 px-4">Employees' Pension Scheme (EPS ER Share)</td>
                  <td className="py-2.5 px-4 text-right font-mono">8.33% (Capped at ₹1250)</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                    ₹{challanWorking.account10EPS.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-800">Account No. 21</td>
                  <td className="py-2.5 px-4">Employees' Deposit-Linked Insurance (EDLI)</td>
                  <td className="py-2.5 px-4 text-right font-mono">0.50% (Min ₹200)</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                    ₹{challanWorking.account21EDLI.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-800">Account No. 22</td>
                  <td className="py-2.5 px-4">EDLI Administrative Charges</td>
                  <td className="py-2.5 px-4 text-right font-mono">0% (Waived by EPFO)</td>
                  <td className="py-2.5 px-4 text-right font-mono text-slate-400">₹0</td>
                </tr>
                <tr className="bg-slate-100 font-bold">
                  <td className="py-3 px-4" colSpan={3}>
                    TOTAL CHALLAN AMOUNT PAYABLE (REMITTANCE)
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-indigo-700 text-sm">
                    ₹{challanWorking.totalChallanAmount.toLocaleString()}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View 5: PF Reconciliation */}
      {activePFSubTab === 'reconciliation' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h4 className="text-sm font-bold text-slate-900">
              PF Deduction vs System Calculation Reconciliation
            </h4>
            <p className="text-xs text-slate-500">
              Validates that the deduction inside your payroll register (`PF_ded`) matches the statutory 12% calculated contribution.
            </p>
          </div>
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4 text-right">EPF Wages</th>
                <th className="py-3 px-4 text-right font-bold">Payroll Register PF_ded</th>
                <th className="py-3 px-4 text-right font-bold">System Calculated EE Share</th>
                <th className="py-3 px-4 text-right">Difference</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {pfRows.map((r) => (
                <tr key={r.employeeCode} className="hover:bg-slate-50 font-sans">
                  <td className="py-2.5 px-4">
                    <span className="font-bold text-slate-900">{r.employeeName}</span>
                    <span className="text-slate-500 font-mono ml-2">({r.employeeCode})</span>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono">₹{r.epfWages.toLocaleString()}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-800">
                    ₹{r.uploadedPf.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-indigo-700">
                    ₹{r.eeShare.toLocaleString()}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono font-bold ${
                      r.difference !== 0 ? 'text-rose-600' : 'text-slate-400'
                    }`}
                  >
                    {r.difference !== 0 ? `₹${r.difference}` : '0'}
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    {r.status === 'MATCH' ? (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        MATCH
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                        MISMATCH
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* View 6: Employer PF Working File (Cost-to-Company & Statutory Remittance Breakdown) */}
      {activePFSubTab === 'employerPf' && (
        <div className="space-y-4">
          {/* Header Bar with quick stats and action */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span>Employer PF Working Schedule & Contribution Matrix</span>
                <span className="text-xs bg-indigo-100 text-indigo-800 font-semibold px-2 py-0.5 rounded-full">
                  Statutory Working
                </span>
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Full breakdown of Employer EPF (3.67%), EPS (8.33%), EDLI (0.50%), and EPF Admin (0.50%) charges per employee.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => exportEmployerPFWorkingExcel(records, currentMonth)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Export Working File (.xlsx)</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Total EPF Wages</div>
              <div className="text-base font-bold text-slate-900 mt-1 font-mono">
                ₹{records.reduce((acc, r) => acc + (r.employerPfWorking?.epfWages || 0), 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                Statutory base capped at ₹{pfConfig.statutoryWageCeiling.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">EE Share (12%)</div>
              <div className="text-base font-bold text-indigo-700 mt-1 font-mono">
                ₹{records.reduce((acc, r) => acc + (r.employerPfWorking?.eeShare || 0), 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">A/c 01 Employee deduction</div>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Employer Cost (ER)</div>
              <div className="text-base font-bold text-amber-600 mt-1 font-mono">
                ₹{records.reduce((acc, r) => acc + (r.employerPfWorking?.totalEmployerCost || 0), 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">A/c 01 (ER) + 10 + 21 + 02</div>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Total EPFO Remittance</div>
              <div className="text-base font-bold text-emerald-700 mt-1 font-mono">
                ₹{records.reduce((acc, r) => acc + (r.employerPfWorking?.totalRemittance || 0), 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Grand total payable on portal</div>
            </div>
          </div>

          {/* Employer Working Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-3">Employee</th>
                  <th className="py-3 px-3">Company Entity</th>
                  <th className="py-3 px-3">UAN</th>
                  <th className="py-3 px-3 text-right">Gross Salary</th>
                  <th className="py-3 px-3 text-right">EPF Wages</th>
                  <th className="py-3 px-3 text-right">EE Share (12%)</th>
                  <th className="py-3 px-3 text-right">ER EPS (8.33%)</th>
                  <th className="py-3 px-3 text-right">ER EPF (3.67%)</th>
                  <th className="py-3 px-3 text-right">EDLI (0.50%)</th>
                  <th className="py-3 px-3 text-right">Admin (0.50%)</th>
                  <th className="py-3 px-3 text-right font-bold text-amber-700">Total ER Cost</th>
                  <th className="py-3 px-3 text-right font-bold text-emerald-700">Total Remittance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {records.map((r) => {
                  const w = r.employerPfWorking;
                  return (
                    <tr key={r.employeeCode} className="hover:bg-slate-50 font-sans text-xs">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{r.employeeName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{r.employeeCode}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="text-[11px] font-medium text-slate-700">{r.company}</span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                        {r.uan || 'N/A'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                        ₹{r.uploadedGross.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-medium text-slate-800">
                        ₹{(w?.epfWages || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-indigo-700">
                        ₹{(w?.eeShare || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                        ₹{(w?.erEpsShare || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                        ₹{(w?.erEpfShare || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                        ₹{(w?.edliContribution || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                        ₹{(w?.adminCharges || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-700 bg-amber-50/30">
                        ₹{(w?.totalEmployerCost || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-800 bg-emerald-50/30">
                        ₹{(w?.totalRemittance || 0).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300 font-mono text-xs">
                  <td colSpan={3} className="py-3 px-3 font-sans uppercase text-[11px]">
                    Grand Total ({records.length} Employees)
                  </td>
                  <td className="py-3 px-3 text-right">
                    ₹{records.reduce((acc, r) => acc + r.uploadedGross, 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right">
                    ₹{records.reduce((acc, r) => acc + (r.employerPfWorking?.epfWages || 0), 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right text-indigo-800">
                    ₹{records.reduce((acc, r) => acc + (r.employerPfWorking?.eeShare || 0), 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right">
                    ₹{records.reduce((acc, r) => acc + (r.employerPfWorking?.erEpsShare || 0), 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right">
                    ₹{records.reduce((acc, r) => acc + (r.employerPfWorking?.erEpfShare || 0), 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right">
                    ₹{records.reduce((acc, r) => acc + (r.employerPfWorking?.edliContribution || 0), 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right">
                    ₹{records.reduce((acc, r) => acc + (r.employerPfWorking?.adminCharges || 0), 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right text-amber-800 bg-amber-100/50">
                    ₹{records.reduce((acc, r) => acc + (r.employerPfWorking?.totalEmployerCost || 0), 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right text-emerald-800 bg-emerald-100/50">
                    ₹{records.reduce((acc, r) => acc + (r.employerPfWorking?.totalRemittance || 0), 0).toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* PF Configuration Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <h4 className="text-base font-bold text-slate-900">
              Configure PF Statutory Rates & EPFO Upload Format
            </h4>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  EPFO Portal Delimiter
                </label>
                <input
                  type="text"
                  value={pfConfig.ecrDelimiter}
                  onChange={(e) => onUpdateConfig({ ...pfConfig, ecrDelimiter: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg p-2 font-mono"
                  placeholder="#~#"
                />
                <span className="text-[11px] text-slate-400">
                  Default EPFO format uses `#~#` between fields.
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-slate-700 font-semibold">
                    Statutory Wage Ceiling (₹)
                  </label>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    New Labour Code: ₹25,000
                  </span>
                </div>
                <div className="flex items-center space-x-2 mb-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateConfig({
                        ...pfConfig,
                        statutoryWageCeiling: 25000,
                        edliCeiling: 25000,
                      })
                    }
                    className={`text-xs px-2.5 py-1 rounded-lg border font-semibold transition ${
                      pfConfig.statutoryWageCeiling === 25000
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    ★ ₹25,000 (New Labour Code 2026)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateConfig({
                        ...pfConfig,
                        statutoryWageCeiling: 15000,
                        edliCeiling: 15000,
                      })
                    }
                    className={`text-xs px-2.5 py-1 rounded-lg border font-semibold transition ${
                      pfConfig.statutoryWageCeiling === 15000
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    ₹15,000 (Legacy Ceiling)
                  </button>
                </div>
                <input
                  type="number"
                  value={pfConfig.statutoryWageCeiling}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...pfConfig,
                      statutoryWageCeiling: parseFloat(e.target.value) || 25000,
                      edliCeiling: parseFloat(e.target.value) || 25000,
                    })
                  }
                  className="w-full border border-slate-300 rounded-lg p-2"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Under the Code on Social Security 2026, the EPF statutory ceiling is enhanced to ₹25,000. Maximum EE share is ₹3,000/month (12% of ₹25,000).
                </span>
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="wageCeilingToggle"
                  checked={pfConfig.applyWageCeiling}
                  onChange={(e) =>
                    onUpdateConfig({ ...pfConfig, applyWageCeiling: e.target.checked })
                  }
                  className="rounded border-slate-300 text-indigo-600"
                />
                <label htmlFor="wageCeilingToggle" className="text-slate-700 font-medium text-xs">
                  Enforce ₹{pfConfig.statutoryWageCeiling.toLocaleString('en-IN')} statutory ceiling on basic salary (Uncheck to deduct on actual full basic)
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">EE Share Rate (%)</label>
                  <input
                    type="number"
                    value={pfConfig.eeRate}
                    onChange={(e) =>
                      onUpdateConfig({ ...pfConfig, eeRate: parseFloat(e.target.value) || 12 })
                    }
                    className="w-full border border-slate-300 rounded-lg p-2"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">EPS Share Rate (%)</label>
                  <input
                    type="number"
                    value={pfConfig.erEpsRate}
                    onChange={(e) =>
                      onUpdateConfig({ ...pfConfig, erEpsRate: parseFloat(e.target.value) || 8.33 })
                    }
                    className="w-full border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <button
                onClick={() => setShowConfigModal(false)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-lg"
              >
                Apply & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
