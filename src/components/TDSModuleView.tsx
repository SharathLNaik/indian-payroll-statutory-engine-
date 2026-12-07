import React, { useState } from 'react';
import {
  Receipt,
  Download,
  Search,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Briefcase,
  TrendingUp,
  FileCheck,
  Calculator,
  BarChart3,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { StatutoryTDSRow, ValidatedRecord } from '../types/payroll';
import { downloadCSV, downloadExcel, exportTDS206AAAudit, exportTDSExcel } from '../utils/exportUtils';
import { ModuleExportDropdown } from './ModuleExportDropdown';
import { TDSTaxEstimator } from './tds/TDSTaxEstimator';
import { TDSBurdenDistributionChart } from './tds/TDSBurdenDistributionChart';

interface TDSModuleViewProps {
  records: ValidatedRecord[];
  currentMonth: string;
  onDownloadPackage?: () => void;
}

export const TDSModuleView: React.FC<TDSModuleViewProps> = ({
  records,
  currentMonth,
  onDownloadPackage,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<
    'employee' | 'estimator' | 'distribution' | 'department' | 'company' | 'summary' | 'panAudit'
  >('employee');
  const [searchTerm, setSearchTerm] = useState('');
  const [estimatorEmpCode, setEstimatorEmpCode] = useState<string>(records[0]?.employeeCode || '');

  const tdsRows = records.map((r) => r.tds);

  // Department-wise aggregation
  const deptMap = new Map<string, { employees: number; gross: number; tds: number; cess: number; surcharge: number; totalTax: number }>();
  tdsRows.forEach((r) => {
    const ex = deptMap.get(r.department) || { employees: 0, gross: 0, tds: 0, cess: 0, surcharge: 0, totalTax: 0 };
    ex.employees += 1;
    ex.gross += r.grossSalary;
    ex.tds += r.tds;
    ex.cess += r.cess;
    ex.surcharge += r.surcharge;
    ex.totalTax += r.totalTaxDeduction;
    deptMap.set(r.department, ex);
  });
  const deptList = Array.from(deptMap.entries()).map(([dept, data]) => ({ department: dept, ...data }));

  // Company-wise aggregation
  const companyMap = new Map<string, { employees: number; gross: number; totalTax: number }>();
  tdsRows.forEach((r) => {
    const ex = companyMap.get(r.company) || { employees: 0, gross: 0, totalTax: 0 };
    ex.employees += 1;
    ex.gross += r.grossSalary;
    ex.totalTax += r.totalTaxDeduction;
    companyMap.set(r.company, ex);
  });
  const companyList = Array.from(companyMap.entries()).map(([company, data]) => ({ company, ...data }));

  // PAN Audit
  const panAuditRows = tdsRows.filter((r) => {
    const panStr = String(r.pan || '').trim();
    return !panStr || panStr.length !== 10 || panStr === 'PANNOTAVBL';
  });

  // Summary figures
  const totalGross = tdsRows.reduce((sum, r) => sum + r.grossSalary, 0);
  const totalBaseTDS = tdsRows.reduce((sum, r) => sum + r.tds, 0);
  const totalCess = tdsRows.reduce((sum, r) => sum + r.cess, 0);
  const totalSurcharge = tdsRows.reduce((sum, r) => sum + r.surcharge, 0);
  const grandTotalTax = tdsRows.reduce((sum, r) => sum + r.totalTaxDeduction, 0);

  const filteredEmployees = tdsRows.filter((r) => {
    const term = (searchTerm || '').trim().toLowerCase();
    if (!term) return true;
    return (
      String(r.employeeCode || '').toLowerCase().includes(term) ||
      String(r.employeeName || '').toLowerCase().includes(term) ||
      String(r.pan || '').toLowerCase().includes(term) ||
      String(r.department || '').toLowerCase().includes(term)
    );
  });

  const handleExportExcel = () => {
    const data = tdsRows.map((r) => ({
      Employee_Code: r.employeeCode,
      Employee_Name: r.employeeName,
      PAN: r.pan,
      Department: r.department,
      Company: r.company,
      Monthly_Gross: r.grossSalary,
      Base_TDS: r.tds,
      Education_Cess: r.cess,
      Surcharge: r.surcharge,
      Total_Tax_Deducted: r.totalTaxDeduction,
      Annual_Gross_Estimate: r.annualizedGrossEst,
      Annual_Tax_Estimate: r.annualizedTaxEst,
    }));
    downloadExcel(`TDS_Report_${currentMonth}`, 'TDS_Statutory', data);
  };

  const handleExportCSV = () => {
    const data = tdsRows.map((r) => ({
      Employee_Code: r.employeeCode,
      Employee_Name: r.employeeName,
      PAN: r.pan,
      Gross: r.grossSalary,
      Base_TDS: r.tds,
      Cess: r.cess,
      Total_Tax: r.totalTaxDeduction,
    }));
    downloadCSV(`TDS_Report_${currentMonth}.csv`, data);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 text-indigo-600 mt-0.5">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Income Tax TDS Module & Section 206AA Audit
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Consolidates TDS_ded, Cess_ded, Surcharge_ded, and IT_ded across all departments and legal entities.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Dropdown Button for Generating & Exporting TDS Reports */}
            <ModuleExportDropdown
              label="Generate & Export TDS Reports"
              variant="emerald"
              onDownloadZip={onDownloadPackage}
              options={[
                {
                  label: 'TDS Monthly Statutory Schedule & Form 24Q',
                  sublabel: 'Full breakdown of TDS, Surcharge, Cess, and annual estimates',
                  formatBadge: '.xlsx',
                  isHighlight: true,
                  onClick: handleExportExcel,
                },
                {
                  label: 'Employee-wise TDS Deductions Roster',
                  sublabel: 'Tabular format for accounting entries and TRACES recon',
                  formatBadge: '.csv',
                  onClick: handleExportCSV,
                },
                {
                  label: 'Section 206AA Non-PAN Audit List',
                  sublabel: 'Employees with absent/invalid PAN subject to higher withholding',
                  formatBadge: '.xlsx',
                  onClick: () => exportTDS206AAAudit(records, currentMonth),
                },
                {
                  label: 'Department-wise TDS Summary',
                  sublabel: 'Aggregated tax withholding by internal cost centers',
                  formatBadge: '.xlsx',
                  onClick: () => {
                    const data = Array.from(deptMap.entries()).map(([dept, d]) => ({
                      Department: dept,
                      Total_Employees: d.employees,
                      Total_Gross: d.gross,
                      TDS_Base: d.tds,
                      Cess: d.cess,
                      Surcharge: d.surcharge,
                      Total_Tax: d.totalTax,
                    }));
                    downloadExcel(`TDS_Department_Summary_${currentMonth}`, 'TDS_Dept_Summary', data);
                  },
                },
              ]}
            />
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-100 text-xs">
          <button
            onClick={() => setActiveSubTab('employee')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeSubTab === 'employee'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Employee-wise TDS
          </button>
          <button
            onClick={() => setActiveSubTab('estimator')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center ${
              activeSubTab === 'estimator'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
            }`}
          >
            <Calculator className="w-3.5 h-3.5 mr-1.5" />
            Tax Liability Estimator
            <span className="ml-1.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
              Interactive
            </span>
          </button>
          <button
            onClick={() => setActiveSubTab('distribution')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center ${
              activeSubTab === 'distribution'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 mr-1.5" />
            Tax Burden Distribution
            <span className="ml-1.5 bg-indigo-100 text-indigo-800 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
              D3 Chart
            </span>
          </button>
          <button
            onClick={() => setActiveSubTab('department')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeSubTab === 'department'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Department-wise TDS
          </button>
          <button
            onClick={() => setActiveSubTab('company')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeSubTab === 'company'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Company / Entity-wise TDS
          </button>
          <button
            onClick={() => setActiveSubTab('summary')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeSubTab === 'summary'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Monthly Tax Summary
          </button>
          <button
            onClick={() => setActiveSubTab('panAudit')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center ${
              activeSubTab === 'panAudit'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Section 206AA Audit (Missing PAN)
            {panAuditRows.length > 0 && (
              <span className="ml-1.5 bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                {panAuditRows.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Base TDS Deducted</div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            ₹{totalBaseTDS.toLocaleString()}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Health & Edu Cess</div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            ₹{totalCess.toLocaleString()}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Surcharge</div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            ₹{totalSurcharge.toLocaleString()}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Total IT Remittance</div>
          <div className="text-xl font-extrabold text-indigo-700 mt-1">
            ₹{grandTotalTax.toLocaleString()}
          </div>
        </div>
      </div>

      {/* View 1: Employee-wise TDS */}
      {activeSubTab === 'employee' && (
        <div className="space-y-4">
          {/* Quick Launch Estimator & D3 Banner */}
          <div className="bg-gradient-to-r from-indigo-50 via-slate-50 to-indigo-50/50 rounded-xl border border-indigo-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Calculator className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-slate-900 block">
                  Interactive Tax Liability Estimator & Slab Visualizer Ready
                </span>
                <span className="text-slate-500">
                  Simulate Section 80C/80D declarations to see real-time net take-home salary and compare Old vs New regimes.
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveSubTab('estimator')}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition shadow-xs flex items-center"
              >
                <Sliders className="w-3.5 h-3.5 mr-1" />
                Launch Estimator
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab('distribution')}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold transition shadow-xs flex items-center"
              >
                <BarChart3 className="w-3.5 h-3.5 mr-1 text-indigo-600" />
                D3 Slab Chart
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search PAN, name, code, dept..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>
            <span className="text-xs text-slate-500">
              {filteredEmployees.length} employees listed
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-3">Employee</th>
                    <th className="py-3 px-3">PAN</th>
                    <th className="py-3 px-3">Department</th>
                    <th className="py-3 px-3 text-right">Monthly Gross</th>
                    <th className="py-3 px-3 text-right">Base TDS</th>
                    <th className="py-3 px-3 text-right">Cess (4%)</th>
                    <th className="py-3 px-3 text-right">Surcharge</th>
                    <th className="py-3 px-3 text-right font-extrabold text-indigo-700">Total Tax</th>
                    <th className="py-3 px-3 text-right text-slate-500">Est. Annual Tax</th>
                    <th className="py-3 px-3 text-center">Tax Estimator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {filteredEmployees.map((r) => (
                    <tr key={r.employeeCode} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-sans">
                        <div className="font-bold text-slate-900">{r.employeeName}</div>
                        <div className="text-slate-500 font-mono text-[10px]">{r.employeeCode}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-800">
                        {r.pan ? (
                          r.pan
                        ) : (
                          <span className="text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                            MISSING
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-600">{r.department}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-800">
                        ₹{r.grossSalary.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right">₹{r.tds.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right text-slate-600">
                        {r.cess > 0 ? `₹${r.cess.toLocaleString()}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-600">
                        {r.surcharge > 0 ? `₹${r.surcharge.toLocaleString()}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-extrabold text-indigo-700">
                        ₹{r.totalTaxDeduction.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-400">
                        ₹{r.annualizedTaxEst.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-center font-sans">
                        <button
                          type="button"
                          onClick={() => {
                            setEstimatorEmpCode(r.employeeCode);
                            setActiveSubTab('estimator');
                          }}
                          className="inline-flex items-center px-2 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] transition shadow-2xs"
                        >
                          <Calculator className="w-3 h-3 mr-1" />
                          Estimate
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

      {/* View: Tax Liability Estimator */}
      {activeSubTab === 'estimator' && (
        <TDSTaxEstimator
          records={records}
          initialSelectedEmpCode={estimatorEmpCode}
        />
      )}

      {/* View: Tax Burden Distribution Chart (D3) */}
      {activeSubTab === 'distribution' && (
        <TDSBurdenDistributionChart
          records={records}
          currentMonth={currentMonth}
        />
      )}

      {/* View 2: Department-wise TDS */}
      {activeSubTab === 'department' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4 text-center">Employees</th>
                <th className="py-3 px-4 text-right">Gross Salary</th>
                <th className="py-3 px-4 text-right">Base TDS</th>
                <th className="py-3 px-4 text-right">Cess</th>
                <th className="py-3 px-4 text-right font-extrabold text-indigo-700">Total Tax Deducted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {deptList.map((d) => (
                <tr key={d.department} className="hover:bg-slate-50 font-sans">
                  <td className="py-3 px-4 font-bold text-slate-900">{d.department}</td>
                  <td className="py-3 px-4 text-center text-slate-600">{d.employees}</td>
                  <td className="py-3 px-4 text-right font-mono">₹{d.gross.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right font-mono">₹{d.tds.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right font-mono">₹{d.cess.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right font-mono font-extrabold text-indigo-700">
                    ₹{d.totalTax.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* View 3: Company-wise TDS */}
      {activeSubTab === 'company' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Legal Entity / Company</th>
                <th className="py-3 px-4 text-center">Staff Count</th>
                <th className="py-3 px-4 text-right">Gross Salary</th>
                <th className="py-3 px-4 text-right font-extrabold text-indigo-700">Total TDS Remittance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {companyList.map((c) => (
                <tr key={c.company} className="hover:bg-slate-50 font-sans">
                  <td className="py-3 px-4 font-bold text-slate-900 flex items-center">
                    <Building2 className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
                    {c.company}
                  </td>
                  <td className="py-3 px-4 text-center text-slate-600">{c.employees}</td>
                  <td className="py-3 px-4 text-right font-mono">₹{c.gross.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right font-mono font-extrabold text-indigo-700">
                    ₹{c.totalTax.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* View 4: Summary */}
      {activeSubTab === 'summary' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 max-w-xl space-y-4">
          <h4 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            Monthly TDS Challan 281 Payment Working
          </h4>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Total Taxpayers / Deductees:</span>
              <span className="font-bold text-slate-900">
                {tdsRows.filter((r) => r.totalTaxDeduction > 0).length} employees
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Basic Income Tax (TDS):</span>
              <span className="font-mono font-bold text-slate-900">₹{totalBaseTDS.toLocaleString()}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Health & Education Cess (4%):</span>
              <span className="font-mono font-bold text-slate-900">₹{totalCess.toLocaleString()}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Surcharge:</span>
              <span className="font-mono font-bold text-slate-900">₹{totalSurcharge.toLocaleString()}</span>
            </div>
            <div className="flex justify-between py-3 bg-indigo-50 px-3 rounded-lg font-bold text-indigo-900">
              <span>Total Challan 281 Deposit:</span>
              <span className="font-mono text-base">₹{grandTotalTax.toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}

      {/* View 5: Section 206AA Audit */}
      {activeSubTab === 'panAudit' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h4 className="text-sm font-bold text-slate-900 flex items-center">
              <AlertTriangle className="w-4 h-4 mr-1.5 text-amber-600" />
              Section 206AA Non-PAN Compliance Audit
            </h4>
            <p className="text-xs text-slate-500">
              Under Section 206AA of the Income Tax Act, any person entitled to receive taxable salary without furnishing a valid 10-digit PAN is subject to higher TDS withholding (typically 20%).
            </p>
          </div>

          {panAuditRows.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <div className="font-bold text-slate-800">100% Valid PAN Compliance</div>
              <div>Every employee on this payroll register has an authenticated 10-character PAN record.</div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {panAuditRows.map((r) => (
                <div key={r.employeeCode} className="p-4 flex items-center justify-between text-xs hover:bg-slate-50">
                  <div>
                    <div className="font-bold text-slate-900">
                      {r.employeeName} ({r.employeeCode})
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      Department: {r.department} • Monthly Gross: ₹{r.grossSalary.toLocaleString()}
                    </div>
                  </div>
                  <span className="text-rose-800 bg-rose-50 border border-rose-200 px-3 py-1 rounded-lg font-bold">
                    PAN MISSING / INVALID
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
