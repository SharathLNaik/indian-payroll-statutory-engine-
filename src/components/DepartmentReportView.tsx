import React, { useState, useMemo } from 'react';
import {
  Building2,
  Download,
  Filter,
  Search,
  Users,
  IndianRupee,
  Layers,
} from 'lucide-react';
import { ValidatedRecord } from '../types/payroll';
import { downloadCSV, downloadExcel } from '../utils/exportUtils';
import { ModuleExportDropdown } from './ModuleExportDropdown';

interface DepartmentReportViewProps {
  records: ValidatedRecord[];
  currentMonth: string;
  onDownloadPackage?: () => void;
}

export const DepartmentReportView: React.FC<DepartmentReportViewProps> = ({
  records,
  currentMonth,
  onDownloadPackage,
}) => {
  const [selectedCompany, setSelectedCompany] = useState<string>('ALL');
  const [selectedLocation, setSelectedLocation] = useState<string>('ALL');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Extract unique companies, locations, departments
  const companies = useMemo(() => Array.from(new Set(records.map((r) => r.company).filter(Boolean))), [records]);
  const locations = useMemo(() => Array.from(new Set(records.map((r) => r.location).filter(Boolean))), [records]);
  const departments = useMemo(() => Array.from(new Set(records.map((r) => r.department).filter(Boolean))), [records]);

  // Filtered records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (selectedCompany !== 'ALL' && r.company !== selectedCompany) return false;
      if (selectedLocation !== 'ALL' && r.location !== selectedLocation) return false;
      if (selectedDept !== 'ALL' && r.department !== selectedDept) return false;
      if (searchTerm && !String(r.department || '').toLowerCase().includes(searchTerm.toLowerCase())) return false;
      return true;
    });
  }, [records, selectedCompany, selectedLocation, selectedDept, searchTerm]);

  // Aggregate by department
  const deptSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        department: string;
        employees: number;
        basic: number;
        gross: number;
        pf: number;
        esi: number;
        pt: number;
        tds: number;
        deductions: number;
        net: number;
      }
    >();

    filteredRecords.forEach((r) => {
      const dept = r.department || 'Unassigned';
      const existing = map.get(dept) || {
        department: dept,
        employees: 0,
        basic: 0,
        gross: 0,
        pf: 0,
        esi: 0,
        pt: 0,
        tds: 0,
        deductions: 0,
        net: 0,
      };

      existing.employees += 1;
      existing.basic += r.regularEarnings.basic;
      existing.gross += r.calculatedGross;
      existing.pf += r.deductions.pf + r.deductions.arrearPf;
      existing.esi += r.esi.isEligible ? r.esi.eeContribution : 0;
      existing.pt += r.deductions.pt;
      existing.tds += r.tds.totalTaxDeduction;
      existing.deductions += r.deductions.uploadedTotalDeductions;
      existing.net += r.uploadedNet;

      map.set(dept, existing);
    });

    return Array.from(map.values());
  }, [filteredRecords]);

  // Grand totals
  const grandTotals = useMemo(() => {
    return deptSummaries.reduce(
      (acc, d) => {
        acc.employees += d.employees;
        acc.basic += d.basic;
        acc.gross += d.gross;
        acc.pf += d.pf;
        acc.esi += d.esi;
        acc.pt += d.pt;
        acc.tds += d.tds;
        acc.deductions += d.deductions;
        acc.net += d.net;
        return acc;
      },
      {
        employees: 0,
        basic: 0,
        gross: 0,
        pf: 0,
        esi: 0,
        pt: 0,
        tds: 0,
        deductions: 0,
        net: 0,
      }
    );
  }, [deptSummaries]);

  const handleExportExcel = () => {
    const data = deptSummaries.map((d) => ({
      Department: d.department,
      Employees: d.employees,
      Total_Basic: d.basic,
      Total_Gross: d.gross,
      Total_PF: d.pf,
      Total_ESI: d.esi,
      Total_PT: d.pt,
      Total_TDS: d.tds,
      Total_Deductions: d.deductions,
      Total_Net_Salary: d.net,
    }));
    downloadExcel(`Department_Payroll_Report_${currentMonth}`, 'Department_Summary', data);
  };

  const handleExportCSV = () => {
    const data = deptSummaries.map((d) => ({
      Department: d.department,
      Employees: d.employees,
      Basic: d.basic,
      Gross: d.gross,
      PF: d.pf,
      ESI: d.esi,
      PT: d.pt,
      TDS: d.tds,
      Net_Salary: d.net,
    }));
    downloadCSV(`Department_Summary_${currentMonth}.csv`, data);
  };

  const resetAllFilters = () => {
    setSelectedCompany('ALL');
    setSelectedLocation('ALL');
    setSelectedDept('ALL');
    setSearchTerm('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Export */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 text-indigo-600 mt-0.5">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Department-wise Statutory & Cost Center Payroll Reports
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Multi-level grouping by Month, Company, Location, and Department with automatic statutory breakdowns.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* Dropdown Button for Generating & Exporting Department Reports */}
            <ModuleExportDropdown
              label="Generate & Export Department Reports"
              variant="emerald"
              onDownloadZip={onDownloadPackage}
              options={[
                {
                  label: 'Department Cost Center Summary',
                  sublabel: 'Aggregated gross, statutory PF/ESI/PT/TDS, and net payout by department',
                  formatBadge: '.xlsx',
                  isHighlight: true,
                  onClick: handleExportExcel,
                },
                {
                  label: 'Department Summary Data',
                  sublabel: 'Tabular format for ERP integration and accounting',
                  formatBadge: '.csv',
                  onClick: handleExportCSV,
                },
                {
                  label: 'Department-filtered Employee Roster',
                  sublabel: `All ${filteredRecords.length} employees currently matching selected filters`,
                  formatBadge: '.xlsx',
                  onClick: () => {
                    const data = filteredRecords.map((r) => ({
                      Employee_Code: r.employeeCode,
                      Employee_Name: r.employeeName,
                      Department: r.department,
                      Designation: r.designation,
                      Company: r.company,
                      Location: r.location,
                      Gross_Salary: r.uploadedGross,
                      Total_Deductions: r.deductions.uploadedTotalDeductions,
                      Net_Salary: r.uploadedNet,
                    }));
                    downloadExcel(`Department_Employees_${currentMonth}`, 'Employees', data);
                  },
                },
              ]}
            />
          </div>
        </div>

        {/* Multi-Dimensional Filter Bar (Requirement 10) */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100 text-xs">
          {/* Company Filter */}
          <div>
            <label className="block text-slate-500 font-medium mb-1">Company / Entity</label>
            <select
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2 font-medium bg-slate-50"
            >
              <option value="ALL">All Companies ({companies.length})</option>
              {companies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Location Filter */}
          <div>
            <label className="block text-slate-500 font-medium mb-1">Location / City</label>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2 font-medium bg-slate-50"
            >
              <option value="ALL">All Locations ({locations.length})</option>
              {locations.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          {/* Department Filter */}
          <div>
            <label className="block text-slate-500 font-medium mb-1">Department Filter</label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2 font-medium bg-slate-50"
            >
              <option value="ALL">All Departments ({departments.length})</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* All Departments / Reset Button */}
          <div className="flex items-end">
            <button
              onClick={resetAllFilters}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold p-2 rounded-lg border border-slate-200 transition"
            >
              Reset Filters ("All Departments")
            </button>
          </div>
        </div>
      </div>

      {/* Main Department Summary Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3">Department</th>
                <th className="py-3 px-3 text-center">Employees</th>
                <th className="py-3 px-3 text-right">Total Basic</th>
                <th className="py-3 px-3 text-right font-bold text-slate-900">Total Gross</th>
                <th className="py-3 px-3 text-right">PF</th>
                <th className="py-3 px-3 text-right">ESI</th>
                <th className="py-3 px-3 text-right">PT</th>
                <th className="py-3 px-3 text-right">TDS / IT</th>
                <th className="py-3 px-3 text-right font-bold text-rose-600">Total Deductions</th>
                <th className="py-3 px-3 text-right font-extrabold text-indigo-700">Net Salary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
              {deptSummaries.map((d) => (
                <tr key={d.department} className="hover:bg-slate-50">
                  <td className="py-3 px-3 font-sans font-bold text-slate-900 flex items-center">
                    <Building2 className="w-3.5 h-3.5 mr-1.5 text-indigo-600 shrink-0" />
                    {d.department}
                  </td>
                  <td className="py-3 px-3 text-center font-sans font-semibold text-slate-700">
                    {d.employees}
                  </td>
                  <td className="py-3 px-3 text-right">₹{d.basic.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right font-bold text-slate-900">
                    ₹{d.gross.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right">₹{d.pf.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right">
                    {d.esi > 0 ? `₹${d.esi.toLocaleString()}` : '—'}
                  </td>
                  <td className="py-3 px-3 text-right">₹{d.pt.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right">₹{d.tds.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right font-bold text-rose-600">
                    -₹{d.deductions.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-extrabold text-indigo-700">
                    ₹{d.net.toLocaleString()}
                  </td>
                </tr>
              ))}

              {/* Grand Totals Footer */}
              <tr className="bg-slate-100 font-bold border-t-2 border-slate-300 text-slate-900">
                <td className="py-3.5 px-3 font-sans uppercase">GRAND TOTAL (ALL DEPTS)</td>
                <td className="py-3.5 px-3 text-center font-sans">{grandTotals.employees}</td>
                <td className="py-3.5 px-3 text-right">₹{grandTotals.basic.toLocaleString()}</td>
                <td className="py-3.5 px-3 text-right">₹{grandTotals.gross.toLocaleString()}</td>
                <td className="py-3.5 px-3 text-right">₹{grandTotals.pf.toLocaleString()}</td>
                <td className="py-3.5 px-3 text-right">₹{grandTotals.esi.toLocaleString()}</td>
                <td className="py-3.5 px-3 text-right">₹{grandTotals.pt.toLocaleString()}</td>
                <td className="py-3.5 px-3 text-right">₹{grandTotals.tds.toLocaleString()}</td>
                <td className="py-3.5 px-3 text-right text-rose-700">
                  -₹{grandTotals.deductions.toLocaleString()}
                </td>
                <td className="py-3.5 px-3 text-right text-indigo-800 text-xs font-extrabold">
                  ₹{grandTotals.net.toLocaleString()}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
