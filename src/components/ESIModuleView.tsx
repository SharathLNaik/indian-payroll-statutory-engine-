import React, { useState } from 'react';
import {
  HeartPulse,
  Download,
  AlertTriangle,
  CheckCircle2,
  Sliders,
  Search,
  Users,
  Building2,
  FileCheck,
} from 'lucide-react';
import { ESIConfig, ValidatedRecord } from '../types/payroll';
import { downloadCSV, downloadExcel, exportESIExcel } from '../utils/exportUtils';
import { ModuleExportDropdown } from './ModuleExportDropdown';

interface ESIModuleViewProps {
  records: ValidatedRecord[];
  esiConfig: ESIConfig;
  onUpdateConfig: (config: ESIConfig) => void;
  currentMonth: string;
  onDownloadPackage?: () => void;
}

export const ESIModuleView: React.FC<ESIModuleViewProps> = ({
  records,
  esiConfig,
  onUpdateConfig,
  currentMonth,
  onDownloadPackage,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'employee' | 'department' | 'exceptions' | 'summary'>('employee');
  const [searchTerm, setSearchTerm] = useState('');
  const [showConfigModal, setShowConfigModal] = useState(false);

  const esiRows = records.map((r) => r.esi);
  const eligibleRows = esiRows.filter((r) => r.isEligible);
  const exceptionRows = esiRows.filter((r) => !!r.exceptionNotice);

  // Department-wise grouping
  const deptMap = new Map<string, { totalEmployees: number; eligibleEmployees: number; totalWages: number; eeShare: number; erShare: number; totalRemittance: number }>();
  esiRows.forEach((r) => {
    const ex = deptMap.get(r.department) || {
      totalEmployees: 0,
      eligibleEmployees: 0,
      totalWages: 0,
      eeShare: 0,
      erShare: 0,
      totalRemittance: 0,
    };
    ex.totalEmployees += 1;
    if (r.isEligible) {
      ex.eligibleEmployees += 1;
      ex.totalWages += r.esiWages;
      ex.eeShare += r.eeContribution;
      ex.erShare += r.erContribution;
      ex.totalRemittance += r.totalContribution;
    }
    deptMap.set(r.department, ex);
  });
  const deptList = Array.from(deptMap.entries()).map(([dept, data]) => ({ department: dept, ...data }));

  // Totals
  const totalEligibleCount = eligibleRows.length;
  const totalEsiWages = eligibleRows.reduce((sum, r) => sum + r.esiWages, 0);
  const totalEeShare = eligibleRows.reduce((sum, r) => sum + r.eeContribution, 0);
  const totalErShare = eligibleRows.reduce((sum, r) => sum + r.erContribution, 0);
  const grandTotalEsi = totalEeShare + totalErShare;

  const filteredEmployees = esiRows.filter((r) => {
    const term = (searchTerm || '').trim().toLowerCase();
    const matches =
      !term ||
      String(r.employeeCode || '').toLowerCase().includes(term) ||
      String(r.employeeName || '').toLowerCase().includes(term) ||
      String(r.department || '').toLowerCase().includes(term);
    return matches;
  });

  const handleExportExcel = () => {
    const data = esiRows.map((r) => ({
      Employee_Code: r.employeeCode,
      Employee_Name: r.employeeName,
      Department: r.department,
      Location: r.location,
      State: r.state,
      Gross_Salary: r.grossSalary,
      ESI_Eligibility: r.isEligible ? 'ELIGIBLE' : 'EXEMPT',
      ESI_Wages: r.esiWages,
      EE_Share_0_75Pct: r.eeContribution,
      ER_Share_3_25Pct: r.erContribution,
      Total_Contribution: r.totalContribution,
      Exception_Notice: r.exceptionNotice || 'None',
    }));
    downloadExcel(`ESI_Report_${currentMonth}`, 'ESI_Statutory', data);
  };

  const handleExportCSV = () => {
    const data = eligibleRows.map((r) => ({
      Employee_Code: r.employeeCode,
      Employee_Name: r.employeeName,
      Department: r.department,
      Gross_Salary: r.grossSalary,
      ESI_Wages: r.esiWages,
      EE_Contribution: r.eeContribution,
      ER_Contribution: r.erContribution,
      Total: r.totalContribution,
    }));
    downloadCSV(`ESI_Eligible_${currentMonth}.csv`, data);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-lg bg-rose-50 border border-rose-100 flex items-center justify-center shrink-0 text-rose-600 mt-0.5">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                ESIC Statutory Compliance & Contribution Engine
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically identifies employees with gross ≤ ₹{esiConfig.wageCeiling.toLocaleString()} and computes employee (0.75%) and employer (3.25%) shares.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowConfigModal(true)}
              className="flex items-center text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg border border-slate-200 transition"
            >
              <Sliders className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
              Ceiling (₹{esiConfig.wageCeiling.toLocaleString()})
            </button>

            {/* Dropdown Button for Generating & Exporting ESI Reports */}
            <ModuleExportDropdown
              label="Generate & Export ESI Reports"
              variant="emerald"
              onDownloadZip={onDownloadPackage}
              options={[
                {
                  label: 'ESI Monthly Statutory Schedule',
                  sublabel: 'Eligible wages, 0.75% EE and 3.25% ER contributions',
                  formatBadge: '.xlsx',
                  isHighlight: true,
                  onClick: handleExportExcel,
                },
                {
                  label: 'ESI Contribution Monthly Roster',
                  sublabel: 'Raw tabular register for ESIC filing reconciliation',
                  formatBadge: '.csv',
                  onClick: handleExportCSV,
                },
                {
                  label: 'Department-wise ESI Summary',
                  sublabel: 'Aggregate department cost centers and eligible headcounts',
                  formatBadge: '.xlsx',
                  onClick: () => {
                    const data = Array.from(deptMap.entries()).map(([dept, data]) => ({
                      Department: dept,
                      Total_Employees: data.totalEmployees,
                      Eligible_Employees: data.eligibleEmployees,
                      ESI_Wages: data.totalWages,
                      EE_Contribution_0_75Pct: data.eeShare,
                      ER_Contribution_3_25Pct: data.erShare,
                      Total_Remittance: data.totalRemittance,
                    }));
                    downloadExcel(`ESI_Department_Summary_${currentMonth}`, 'ESI_Dept_Summary', data);
                  },
                },
                {
                  label: 'ESIC Exceptions & Missing IP Audit',
                  sublabel: 'Employees with absent IP numbers or wage ceiling anomalies',
                  formatBadge: '.xlsx',
                  onClick: () => {
                    const data = exceptionRows.map((r) => ({
                      Employee_Code: r.employeeCode,
                      Employee_Name: r.employeeName,
                      Department: r.department,
                      Gross_Salary: r.grossSalary,
                      ESI_Wages: r.esiWages,
                      Exception_Notice: r.exceptionNotice,
                      IP_Number: r.ipNumber || 'MISSING',
                    }));
                    downloadExcel(`ESI_Exceptions_${currentMonth}`, 'ESI_Exceptions', data.length ? data : [{ Remarks: 'Zero ESI exceptions found' }]);
                  },
                },
              ]}
            />
          </div>
        </div>

        {/* Sub-tab Navigation */}
        <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-100 text-xs">
          <button
            onClick={() => setActiveSubTab('employee')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeSubTab === 'employee'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Employee-wise ESI ({eligibleRows.length} Eligible)
          </button>
          <button
            onClick={() => setActiveSubTab('department')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeSubTab === 'department'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Department-wise ESI
          </button>
          <button
            onClick={() => setActiveSubTab('summary')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeSubTab === 'summary'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            ESI Remittance Summary
          </button>
          <button
            onClick={() => setActiveSubTab('exceptions')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center ${
              activeSubTab === 'exceptions'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Exception Report
            {exceptionRows.length > 0 && (
              <span className="ml-1.5 bg-rose-100 text-rose-800 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                {exceptionRows.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Eligible Workers</div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {totalEligibleCount}{' '}
            <span className="text-xs text-slate-400 font-normal">of {records.length}</span>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Total ESI Wages</div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            ₹{totalEsiWages.toLocaleString()}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">EE Contribution (0.75%)</div>
          <div className="text-xl font-bold text-rose-600 mt-1">
            ₹{totalEeShare.toLocaleString()}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Total ESIC Remittance</div>
          <div className="text-xl font-extrabold text-indigo-700 mt-1">
            ₹{grandTotalEsi.toLocaleString()}
          </div>
        </div>
      </div>

      {/* View 1: Employee-wise ESI */}
      {activeSubTab === 'employee' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search employee, code, dept..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>
            <span className="text-xs text-slate-500">
              Showing {filteredEmployees.length} records
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-3">Employee</th>
                    <th className="py-3 px-3">Department</th>
                    <th className="py-3 px-3 text-right">Gross Salary</th>
                    <th className="py-3 px-3 text-center">Eligibility (≤ ₹{esiConfig.wageCeiling})</th>
                    <th className="py-3 px-3 text-right">ESI Wages</th>
                    <th className="py-3 px-3 text-right font-bold">EE Share (0.75%)</th>
                    <th className="py-3 px-3 text-right font-bold">ER Share (3.25%)</th>
                    <th className="py-3 px-3 text-right font-extrabold text-indigo-700">Total Contribution</th>
                    <th className="py-3 px-3">Exception Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {filteredEmployees.map((r) => (
                    <tr
                      key={r.employeeCode}
                      className={`hover:bg-slate-50 ${
                        r.isEligible ? 'bg-rose-50/20' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 font-sans">
                        <div className="font-bold text-slate-900">{r.employeeName}</div>
                        <div className="font-mono text-slate-500 text-[10px]">{r.employeeCode}</div>
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-600">{r.department}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-800">
                        ₹{r.grossSalary.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-center font-sans">
                        {r.isEligible ? (
                          <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                            ELIGIBLE
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                            EXEMPT (&gt; 21k)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {r.isEligible ? `₹${r.esiWages.toLocaleString()}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-rose-600">
                        {r.isEligible ? `₹${r.eeContribution.toLocaleString()}` : '₹0'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-800">
                        {r.isEligible ? `₹${r.erContribution.toLocaleString()}` : '₹0'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-extrabold text-indigo-700">
                        {r.isEligible ? `₹${r.totalContribution.toLocaleString()}` : '₹0'}
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-500 text-[10px]">
                        {r.exceptionNotice ? (
                          <span className="text-amber-700 font-semibold">{r.exceptionNotice}</span>
                        ) : (
                          '—'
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

      {/* View 2: Department-wise ESI */}
      {activeSubTab === 'department' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4 text-center">Total Staff</th>
                <th className="py-3 px-4 text-center">Eligible Workers</th>
                <th className="py-3 px-4 text-right">Total ESI Wages</th>
                <th className="py-3 px-4 text-right font-bold">EE Contribution</th>
                <th className="py-3 px-4 text-right font-bold">ER Contribution</th>
                <th className="py-3 px-4 text-right font-extrabold text-indigo-700">Total Remittance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {deptList.map((d) => (
                <tr key={d.department} className="hover:bg-slate-50 font-sans">
                  <td className="py-3 px-4 font-bold text-slate-900">{d.department}</td>
                  <td className="py-3 px-4 text-center text-slate-600">{d.totalEmployees}</td>
                  <td className="py-3 px-4 text-center">
                    <span className="font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                      {d.eligibleEmployees}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono">₹{d.totalWages.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">
                    ₹{d.eeShare.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                    ₹{d.erShare.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-extrabold text-indigo-700">
                    ₹{d.totalRemittance.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* View 3: Exceptions */}
      {activeSubTab === 'exceptions' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h4 className="text-sm font-bold text-slate-900">
              ESI Statutory Exception Report
            </h4>
            <p className="text-xs text-slate-500">
              Scans for statutory boundary anomalies such as high-income earners with manual deductions or missing insurance numbers.
            </p>
          </div>

          {exceptionRows.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <div className="font-bold text-slate-800">Zero ESI Exceptions Found</div>
              <div>All eligible employees meet statutory wage criteria without conflicting deductions.</div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {exceptionRows.map((r) => (
                <div key={r.employeeCode} className="p-4 flex items-center justify-between text-xs hover:bg-slate-50">
                  <div>
                    <div className="font-bold text-slate-900">
                      {r.employeeName} ({r.employeeCode})
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      Gross: ₹{r.grossSalary.toLocaleString()} • Department: {r.department}
                    </div>
                  </div>
                  <span className="text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-lg font-semibold">
                    {r.exceptionNotice}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* View 4: Remittance Summary */}
      {activeSubTab === 'summary' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 max-w-xl space-y-4">
          <h4 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            Monthly ESIC Challan / Bank Payment Summary
          </h4>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Total Covered Employees:</span>
              <span className="font-bold text-slate-900">{totalEligibleCount} members</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Total Covered Gross Wages:</span>
              <span className="font-mono font-bold text-slate-900">₹{totalEsiWages.toLocaleString()}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Employee Contribution (0.75%):</span>
              <span className="font-mono font-bold text-rose-600">₹{totalEeShare.toLocaleString()}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Employer Contribution (3.25%):</span>
              <span className="font-mono font-bold text-slate-900">₹{totalErShare.toLocaleString()}</span>
            </div>
            <div className="flex justify-between py-3 bg-indigo-50 px-3 rounded-lg font-bold text-indigo-900">
              <span>Total Payable to ESIC:</span>
              <span className="font-mono text-base">₹{grandTotalEsi.toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}

      {/* Config Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <h4 className="text-base font-bold text-slate-900">
              Configure ESI Statutory Thresholds
            </h4>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Statutory Monthly Gross Ceiling (₹)
                </label>
                <input
                  type="number"
                  value={esiConfig.wageCeiling}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...esiConfig,
                      wageCeiling: parseFloat(e.target.value) || 21000,
                    })
                  }
                  className="w-full border border-slate-300 rounded-lg p-2"
                />
                <span className="text-[11px] text-slate-400">
                  Standard ESIC ceiling is ₹21,000/month (₹25,000 for persons with disability).
                </span>
              </div>
            </div>
            <div className="flex justify-end pt-3 border-t border-slate-100">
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
