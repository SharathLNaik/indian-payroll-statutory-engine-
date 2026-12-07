import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Download,
  Upload,
  FileSpreadsheet,
  Plus,
  Search,
  Filter,
  Edit3,
  Eye,
  History,
  AlertTriangle,
  CheckCircle2,
  X,
  Save,
  FileText,
  DollarSign,
  Users,
  Building2,
  Calendar,
  Layers,
  HelpCircle,
  RefreshCw,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { MasterPayrollRow, PFConfig } from '../types/payroll';
import { CompanyHRConfig } from '../types/companyDashboard';

interface CTCManagerViewProps {
  allPayrollRows: MasterPayrollRow[];
  onUpdatePayrollRows: (rows: MasterPayrollRow[]) => void;
  pfConfig?: PFConfig;
  companyConfig?: CompanyHRConfig;
  currentMonth: string;
}

interface ComponentConfig {
  code: string;
  name: string;
  type: 'Earning' | 'Employer Contribution' | 'Employer Benefit' | 'Employee Deduction' | 'Reimbursement';
  frequency: 'Monthly' | 'Annual';
  calcMethod: 'Fixed' | 'Percentage' | 'Formula';
  includeInCtc: 'Yes' | 'No';
  includeInGross: 'Yes' | 'No';
  includeInNet: 'Yes' | 'No';
  prorationRequired: 'Yes' | 'No';
  status: 'Active' | 'Inactive';
}

interface CTCRevisionRecord {
  id: string;
  employeeCode: string;
  employeeName: string;
  effectiveDate: string;
  previousCtc: number;
  revisedCtc: number;
  difference: number;
  changePercentage: number;
  reason: string;
  changedBy: string;
  timestamp: string;
}

const DEFAULT_COMPONENTS: ComponentConfig[] = [
  { code: 'BASIC', name: 'Basic Salary', type: 'Earning', frequency: 'Monthly', calcMethod: 'Percentage', includeInCtc: 'Yes', includeInGross: 'Yes', includeInNet: 'Yes', prorationRequired: 'Yes', status: 'Active' },
  { code: 'HRA', name: 'House Rent Allowance', type: 'Earning', frequency: 'Monthly', calcMethod: 'Percentage', includeInCtc: 'Yes', includeInGross: 'Yes', includeInNet: 'Yes', prorationRequired: 'Yes', status: 'Active' },
  { code: 'CONV', name: 'Conveyance Allowance', type: 'Earning', frequency: 'Monthly', calcMethod: 'Fixed', includeInCtc: 'Yes', includeInGross: 'Yes', includeInNet: 'Yes', prorationRequired: 'Yes', status: 'Active' },
  { code: 'SPECIAL', name: 'Special Allowance', type: 'Earning', frequency: 'Monthly', calcMethod: 'Formula', includeInCtc: 'Yes', includeInGross: 'Yes', includeInNet: 'Yes', prorationRequired: 'Yes', status: 'Active' },
  { code: 'PF_EMP', name: 'Employee PF Contribution', type: 'Employee Deduction', frequency: 'Monthly', calcMethod: 'Percentage', includeInCtc: 'No', includeInGross: 'No', includeInNet: 'Yes', prorationRequired: 'No', status: 'Active' },
  { code: 'PF_EMPR', name: 'Employer PF Contribution', type: 'Employer Contribution', frequency: 'Monthly', calcMethod: 'Percentage', includeInCtc: 'Yes', includeInGross: 'No', includeInNet: 'No', prorationRequired: 'No', status: 'Active' },
  { code: 'ESI_EMPR', name: 'Employer ESI Contribution', type: 'Employer Contribution', frequency: 'Monthly', calcMethod: 'Percentage', includeInCtc: 'Yes', includeInGross: 'No', includeInNet: 'No', prorationRequired: 'No', status: 'Active' },
  { code: 'GRATUITY', name: 'Gratuity Provision', type: 'Employer Benefit', frequency: 'Annual', calcMethod: 'Formula', includeInCtc: 'Yes', includeInGross: 'No', includeInNet: 'No', prorationRequired: 'No', status: 'Active' },
];

export const CTCManagerView: React.FC<CTCManagerViewProps> = ({
  allPayrollRows,
  onUpdatePayrollRows,
  pfConfig,
  companyConfig,
  currentMonth,
}) => {
  const [activeTab, setActiveTab] = useState<'master' | 'components' | 'upload' | 'history' | 'calculator'>('master');
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [gradeFilter, setGradeFilter] = useState('ALL');
  
  // Component Master state
  const [componentsList, setComponentsList] = useState<ComponentConfig[]>(DEFAULT_COMPONENTS);
  const [isAddComponentOpen, setIsAddComponentOpen] = useState(false);
  const [newComp, setNewComp] = useState<ComponentConfig>({
    code: '',
    name: '',
    type: 'Earning',
    frequency: 'Monthly',
    calcMethod: 'Fixed',
    includeInCtc: 'Yes',
    includeInGross: 'Yes',
    includeInNet: 'Yes',
    prorationRequired: 'Yes',
    status: 'Active',
  });

  // Edit Employee CTC Modal
  const [editingRow, setEditingRow] = useState<MasterPayrollRow | null>(null);
  const [viewingRow, setViewingRow] = useState<MasterPayrollRow | null>(null);

  // Working day calculator state
  const [calcWorkingDays, setCalcWorkingDays] = useState(26);
  const [calcPresentDays, setCalcPresentDays] = useState(26);

  // Upload state
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadPreviewRows, setUploadPreviewRows] = useState<any[]>([]);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  // Revision history
  const [revisions, setRevisions] = useState<CTCRevisionRecord[]>([
    {
      id: 'REV-001',
      employeeCode: allPayrollRows[0]?.Employee_Code || 'EMP1001',
      employeeName: allPayrollRows[0]?.Employee_Name || 'Aarav Sharma',
      effectiveDate: '2026-04-01',
      previousCtc: 900000,
      revisedCtc: 1050000,
      difference: 150000,
      changePercentage: 16.6,
      reason: 'Annual Performance Merit Revision & Promotion',
      changedBy: 'HR Admin (Sharath)',
      timestamp: '2026-04-01 10:30 AM',
    },
  ]);

  // Filtered rows for Master table
  const filteredRows = useMemo(() => {
    return allPayrollRows.filter((r) => {
      const code = String(r.Employee_Code || '').toLowerCase();
      const name = String(r.Employee_Name || '').toLowerCase();
      const dept = String(r.Department || '');
      const query = searchQuery.toLowerCase();
      
      const matchesSearch = code.includes(query) || name.includes(query);
      const matchesDept = departmentFilter === 'ALL' || dept === departmentFilter;
      const matchesGrade = gradeFilter === 'ALL' || (r.Grade || 'L3') === gradeFilter;

      return matchesSearch && matchesDept && matchesGrade;
    });
  }, [allPayrollRows, searchQuery, departmentFilter, gradeFilter]);

  const departments = useMemo(() => {
    const set = new Set<string>();
    allPayrollRows.forEach((r) => {
      if (r.Department) set.add(r.Department);
    });
    return Array.from(set);
  }, [allPayrollRows]);

  // Handler for Excel Template Download with 3 Sheets
  const handleDownloadTemplate = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Employee CTC Input Sample
    const sampleInput = allPayrollRows.slice(0, 5).map((r) => ({
      'Company ID': 'COMP01',
      'Employee ID': r.Employee_Code || 'EMP1001',
      'Employee Name': r.Employee_Name || 'Sample Employee',
      'Department': r.Department || 'Engineering',
      'Designation': r.Designation || 'Senior Engineer',
      'Location': r.Location_Branch || 'Bengaluru',
      'Grade': r.Grade || 'L4',
      'Employment Type': r.Employment_Type || 'Permanent',
      'Salary Effective From': '2026-04-01',
      'Salary Effective To': '2027-03-31',
      'Salary Frequency': 'Monthly',
      'CTC Type': 'Annual',
      'Annual CTC': Number(r.Gross_Salary || 50000) * 12 * 1.25,
      'Monthly CTC': Number(r.Gross_Salary || 50000) * 1.25,
      'Basic Salary': Number(r.BASIC_SALARY) || 25000,
      'House Rent Allowance': Number(r.HOUSE_RENT_ALLOWANCE) || 12500,
      'Conveyance Allowance': 3000,
      'Special Allowance': 9500,
      'Employer PF Contribution': 1800,
      'Employer ESI Contribution': 0,
      'Gratuity Provision': 1200,
      'Employee PF Contribution': 1800,
      'Professional Tax': 200,
      'TDS': 1500,
    }));

    const ws1 = XLSX.utils.json_to_sheet(sampleInput);
    XLSX.utils.book_append_sheet(wb, ws1, 'Employee CTC Input');

    // Sheet 2: Component Configuration
    const compConfigData = componentsList.map((c) => ({
      'Component Code': c.code,
      'Component Name': c.name,
      'Component Type': c.type,
      'Frequency': c.frequency,
      'Calculation Method': c.calcMethod,
      'Include in CTC': c.includeInCtc,
      'Include in Gross': c.includeInGross,
      'Include in Net': c.includeInNet,
      'Proration Required': c.prorationRequired,
      'Status': c.status,
    }));

    const ws2 = XLSX.utils.json_to_sheet(compConfigData);
    XLSX.utils.book_append_sheet(wb, ws2, 'Component Configuration');

    // Sheet 3: Instructions and Examples
    const instructions = [
      { Step: 1, Title: 'Fill Employee Information', Description: 'Enter valid Employee ID, Name, Department and Grade matching existing Master records.' },
      { Step: 2, Title: 'Specify CTC & Components', Description: 'Enter Annual or Monthly CTC along with breakdown components (Basic, HRA, Allowances).' },
      { Step: 3, Title: 'Effective Dates', Description: 'Ensure Effective From date is in YYYY-MM-DD format (e.g. 2026-04-01).' },
      { Step: 4, Title: 'Upload and Validate', Description: 'Save the workbook as .xlsx and upload via the CTC Master Upload tab for instant validation.' },
    ];
    const ws3 = XLSX.utils.json_to_sheet(instructions);
    XLSX.utils.book_append_sheet(wb, ws3, 'Instructions and Examples');

    XLSX.writeFile(wb, 'Employee_CTC_Master_Template.xlsx');
  };

  // Export Existing CTC Master
  const handleExportCtcMaster = () => {
    const wb = XLSX.utils.book_new();
    const exportData = allPayrollRows.map((r) => {
      const gross = Number(r.Gross_Salary) || 50000;
      const basic = Number(r.BASIC_SALARY) || Math.round(gross * 0.5);
      const hra = Number(r.HOUSE_RENT_ALLOWANCE) || Math.round(basic * 0.5);
      const annualCtc = gross * 12 * 1.25;
      return {
        'Employee ID': r.Employee_Code,
        'Employee Name': r.Employee_Name,
        'Department': r.Department,
        'Designation': r.Designation,
        'Location': r.Location_Branch || 'Bengaluru',
        'Grade': r.Grade || 'L3',
        'Monthly Gross': gross,
        'Basic Salary': basic,
        'HRA': hra,
        'Annual CTC': annualCtc,
        'Effective From': '2026-04-01',
        'Status': 'Active',
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportData);
    XLSX.utils.book_append_sheet(wb, ws, 'CTC_Master');
    XLSX.writeFile(wb, `Employee_CTC_Master_${currentMonth}.xlsx`);
  };

  // Handle file upload for bulk import
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    setIsUploading(true);
    setUploadErrors([]);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json<any>(ws);

        // Validation pass
        const errors: string[] = [];
        data.forEach((row, idx) => {
          const empId = row['Employee ID'] || row['Employee_Code'];
          const empName = row['Employee Name'] || row['Employee_Name'];
          if (!empId) {
            errors.push(`Row ${idx + 2}: Missing Employee ID.`);
          }
          if (!empName) {
            errors.push(`Row ${idx + 2}: Missing Employee Name.`);
          }
        });

        setUploadPreviewRows(data);
        setUploadErrors(errors);
        setIsUploading(false);
      } catch (err) {
        setUploadErrors(['Failed to parse Excel file. Please use the provided template.']);
        setIsUploading(false);
      }
    };
    reader.readAsBinaryString(file);
  };

  // Save uploaded CTC data to master
  const handleSaveUpload = () => {
    if (uploadErrors.length > 0) return;

    // Merge uploaded data into allPayrollRows
    const updated = allPayrollRows.map((r) => {
      const match = uploadPreviewRows.find(
        (u) =>
          String(u['Employee ID'] || u['Employee_Code'] || '').trim().toLowerCase() ===
          String(r.Employee_Code || '').trim().toLowerCase()
      );
      if (match) {
        const newGross = Number(match['Monthly CTC'] || match['Monthly_CTC'] || match['Gross_Salary'] || r.Gross_Salary);
        const newBasic = Number(match['Basic Salary'] || match['BASIC_SALARY'] || Math.round(newGross * 0.5));
        return {
          ...r,
          Gross_Salary: newGross,
          BASIC_SALARY: newBasic,
          HOUSE_RENT_ALLOWANCE: Number(match['House Rent Allowance'] || match['HOUSE_RENT_ALLOWANCE'] || Math.round(newBasic * 0.5)),
        };
      }
      return r;
    });

    onUpdatePayrollRows(updated);
    alert('Successfully saved and updated Employee CTC Master!');
    setActiveTab('master');
  };

  return (
    <div className="bg-white rounded-3xl border border-[#E2E5E9] p-6 sm:p-8 shadow-sm space-y-6 font-sans text-[#242424]">
      {/* Header & Navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E5E9]">
        <div>
          <div className="inline-flex items-center space-x-1.5 bg-red-50 text-[#B71C2C] text-[11px] font-bold px-3 py-1 rounded-full mb-2 border border-red-200">
            <ShieldCheck className="w-3.5 h-3.5 text-[#B71C2C]" />
            <span>Payroll Management → CTC Master &amp; Salary Structures</span>
          </div>
          <h2 className="text-2xl font-black text-[#242424] tracking-tight">Employee CTC Master &amp; Salary Structures</h2>
          <p className="text-xs text-[#6B7280] mt-1">
            Manage employee compensation structures, component configuration, bulk Excel upload, and working-day-based salary calculation.
          </p>
        </div>
        <div className="flex items-center space-x-2.5">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="bg-[#F7F7F9] hover:bg-[#E2E5E9] text-[#242424] font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 border border-[#E2E5E9] transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#B71C2C]" />
            <span>Download CTC Template</span>
          </button>
          <button
            type="button"
            onClick={handleExportCtcMaster}
            className="bg-[#B71C2C] hover:bg-[#8E1524] text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 shadow-md shadow-[#B71C2C]/20 transition active:scale-95 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-white" />
            <span>Export CTC Master</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex items-center space-x-2 border-b border-[#E2E5E9] pb-3 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('master')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
            activeTab === 'master'
              ? 'bg-[#B71C2C] text-white shadow-sm'
              : 'bg-[#F7F7F9] text-[#6B7280] hover:bg-[#E2E5E9] hover:text-[#242424]'
          }`}
        >
          Employee CTC Directory ({allPayrollRows.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('components')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
            activeTab === 'components'
              ? 'bg-[#B71C2C] text-white shadow-sm'
              : 'bg-[#F7F7F9] text-[#6B7280] hover:bg-[#E2E5E9] hover:text-[#242424]'
          }`}
        >
          Salary Component Configuration ({componentsList.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('upload')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
            activeTab === 'upload'
              ? 'bg-[#B71C2C] text-white shadow-sm'
              : 'bg-[#F7F7F9] text-[#6B7280] hover:bg-[#E2E5E9] hover:text-[#242424]'
          }`}
        >
          Bulk Excel Upload &amp; Validation
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('calculator')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
            activeTab === 'calculator'
              ? 'bg-[#B71C2C] text-white shadow-sm'
              : 'bg-[#F7F7F9] text-[#6B7280] hover:bg-[#E2E5E9] hover:text-[#242424]'
          }`}
        >
          Working-Day Salary Calculator
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
            activeTab === 'history'
              ? 'bg-[#B71C2C] text-white shadow-sm'
              : 'bg-[#F7F7F9] text-[#6B7280] hover:bg-[#E2E5E9] hover:text-[#242424]'
          }`}
        >
          CTC Revision History ({revisions.length})
        </button>
      </div>

      {/* Tab 1: Employee CTC Directory */}
      {activeTab === 'master' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search by Employee ID or Name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-[#F7F7F9] border border-[#E2E5E9] rounded-xl text-xs focus:outline-none focus:border-[#B71C2C]"
                />
              </div>
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="bg-[#F7F7F9] border border-[#E2E5E9] rounded-xl px-3 py-2 text-xs font-medium text-[#242424] focus:outline-none focus:border-[#B71C2C]"
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <select
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value)}
                className="bg-[#F7F7F9] border border-[#E2E5E9] rounded-xl px-3 py-2 text-xs font-medium text-[#242424] focus:outline-none focus:border-[#B71C2C]"
              >
                <option value="ALL">All Grades</option>
                <option value="L1">L1 - Entry</option>
                <option value="L2">L2 - Associate</option>
                <option value="L3">L3 - Manager</option>
                <option value="L4">L4 - Senior Specialist</option>
                <option value="L5">L5 - Director / VP</option>
              </select>
            </div>
            <div className="text-xs text-[#6B7280] font-medium">
              Showing {filteredRows.length} of {allPayrollRows.length} employees
            </div>
          </div>

          <div className="border border-[#E2E5E9] rounded-2xl overflow-hidden shadow-2xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F7F7F9] text-[#242424] font-bold border-b border-[#E2E5E9]">
                  <th className="py-3.5 px-4">Employee ID &amp; Name</th>
                  <th className="py-3.5 px-4">Department &amp; Grade</th>
                  <th className="py-3.5 px-4 text-right">Monthly Gross (₹)</th>
                  <th className="py-3.5 px-4 text-right">Basic Salary (₹)</th>
                  <th className="py-3.5 px-4 text-right">Estimated Annual CTC (₹)</th>
                  <th className="py-3.5 px-4">Effective Date</th>
                  <th className="py-3.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E5E9] text-[#242424] font-medium">
                {filteredRows.slice(0, 15).map((r, idx) => {
                  const gross = Number(r.Gross_Salary) || 50000;
                  const basic = Number(r.BASIC_SALARY) || Math.round(gross * 0.5);
                  const annualCtc = gross * 12 * 1.25;
                  return (
                    <tr key={idx} className="hover:bg-[#F7F7F9]/50">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#242424]">{r.Employee_Name}</div>
                        <div className="font-mono text-[11px] text-[#B71C2C]">{r.Employee_Code}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-[#242424]">{r.Department || 'Engineering'}</div>
                        <div className="text-[11px] text-[#6B7280]">Grade: {r.Grade || 'L4'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold">₹{gross.toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 text-right font-mono">₹{basic.toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 text-right font-mono text-[#B71C2C] font-bold">₹{annualCtc.toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-[#6B7280]">01-Apr-2026</td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            type="button"
                            onClick={() => setViewingRow(r)}
                            className="p-1.5 bg-gray-100 hover:bg-gray-200 text-[#242424] rounded-lg transition cursor-pointer"
                            title="View CTC Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingRow(r)}
                            className="p-1.5 bg-red-50 hover:bg-red-100 text-[#B71C2C] rounded-lg transition cursor-pointer"
                            title="Edit CTC"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Salary Component Configuration */}
      {activeTab === 'components' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#242424]">Configurable Salary Components Master</h3>
              <p className="text-xs text-[#6B7280]">Add or modify earnings, employer contributions, statutory deductions, and benefits without changing code.</p>
            </div>
            <button
              type="button"
              onClick={() => setIsAddComponentOpen(true)}
              className="bg-[#B71C2C] hover:bg-[#8E1524] text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 shadow-md transition cursor-pointer"
            >
              <Plus className="w-4 h-4 text-white" />
              <span>Add New Component</span>
            </button>
          </div>

          <div className="border border-[#E2E5E9] rounded-2xl overflow-hidden shadow-2xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F7F7F9] text-[#242424] font-bold border-b border-[#E2E5E9]">
                  <th className="py-3.5 px-4">Component Code &amp; Name</th>
                  <th className="py-3.5 px-4">Component Type</th>
                  <th className="py-3.5 px-4">Frequency</th>
                  <th className="py-3.5 px-4">Calculation Method</th>
                  <th className="py-3.5 px-4 text-center">Include in CTC</th>
                  <th className="py-3.5 px-4 text-center">Include in Gross</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E5E9] text-[#242424] font-medium">
                {componentsList.map((c, idx) => (
                  <tr key={idx} className="hover:bg-[#F7F7F9]/50">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#242424]">{c.name}</div>
                      <div className="font-mono text-[11px] text-[#B71C2C]">{c.code}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-gray-100 text-[#242424] border border-gray-200">
                        {c.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">{c.frequency}</td>
                    <td className="py-3.5 px-4">{c.calcMethod}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.includeInCtc === 'Yes' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-gray-100 text-gray-600'}`}>
                        {c.includeInCtc}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.includeInGross === 'Yes' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-gray-100 text-gray-600'}`}>
                        {c.includeInGross}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Bulk Excel Upload & Validation */}
      {activeTab === 'upload' && (
        <div className="space-y-6">
          <div className="bg-[#F7F7F9] border border-[#E2E5E9] rounded-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 bg-red-50 text-[#B71C2C] rounded-2xl mx-auto flex items-center justify-center border border-red-200">
              <Upload className="w-6 h-6 text-[#B71C2C]" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#242424]">Upload Employee CTC Excel Workbook</h3>
              <p className="text-xs text-[#6B7280] mt-1">
                Download the template, fill employee CTC and components, and upload here for instant validation and saving.
              </p>
            </div>
            <div className="flex items-center justify-center space-x-3">
              <label className="bg-[#B71C2C] hover:bg-[#8E1524] text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-md cursor-pointer transition active:scale-95 inline-flex items-center space-x-2">
                <FileSpreadsheet className="w-4 h-4 text-white" />
                <span>Browse Excel File (.xlsx)</span>
                <input type="file" accept=".xlsx, .xls" onChange={handleFileUpload} className="hidden" />
              </label>
              {uploadedFileName && (
                <span className="text-xs font-mono text-[#242424] bg-white px-3 py-2 rounded-xl border border-[#E2E5E9]">
                  {uploadedFileName}
                </span>
              )}
            </div>
          </div>

          {/* Upload Validation Results */}
          {uploadedFileName && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-[#242424]">Validation Summary &amp; Preview</h4>
                {uploadErrors.length === 0 ? (
                  <span className="inline-flex items-center space-x-1 text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Validation Passed ({uploadPreviewRows.length} records)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center space-x-1 text-xs font-bold text-red-800 bg-red-50 px-3 py-1 rounded-full border border-red-200">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#B71C2C]" />
                    <span>{uploadErrors.length} Errors Found</span>
                  </span>
                )}
              </div>

              {uploadErrors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 space-y-2 text-xs">
                  <div className="font-bold text-[#8E1524]">Import Errors Detected:</div>
                  <ul className="list-disc pl-5 space-y-1 text-red-800">
                    {uploadErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {uploadErrors.length === 0 && uploadPreviewRows.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveUpload}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs shadow-md transition cursor-pointer inline-flex items-center space-x-2"
                  >
                    <Save className="w-4 h-4 text-white" />
                    <span>Confirm &amp; Save CTC Master</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Working-Day-Based Salary Calculator */}
      {activeTab === 'calculator' && (
        <div className="space-y-6">
          <div className="bg-[#F7F7F9] border border-[#E2E5E9] rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-extrabold text-[#242424]">Working-Day-Based Salary Calculation Engine</h3>
            <p className="text-xs text-[#6B7280]">
              Simulate monthly salary calculations adjusted for actual working days vs present days (Loss of Pay calculation).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="text-xs font-bold text-[#242424] block mb-1">Total Working Days in Month</label>
                <input
                  type="number"
                  value={calcWorkingDays}
                  onChange={(e) => setCalcWorkingDays(Number(e.target.value))}
                  className="w-full bg-white border border-[#E2E5E9] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[#242424]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#242424] block mb-1">Employee Present Days</label>
                <input
                  type="number"
                  value={calcPresentDays}
                  onChange={(e) => setCalcPresentDays(Number(e.target.value))}
                  className="w-full bg-white border border-[#E2E5E9] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[#242424]"
                />
              </div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-[#E2E5E9] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Standard Monthly Gross:</span>
                <span className="font-mono font-bold text-[#242424]">₹50,000</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Attendance Factor:</span>
                <span className="font-mono font-bold text-indigo-700">{(calcPresentDays / calcWorkingDays).toFixed(4)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E2E5E9]">
                <span className="font-bold text-[#242424]">Adjusted Payable Gross:</span>
                <span className="font-mono font-black text-[#B71C2C] text-sm">
                  ₹{Math.round(50000 * (calcPresentDays / calcWorkingDays)).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: CTC Revision History */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <h3 className="text-sm font-extrabold text-[#242424]">Audit Trail of CTC Revisions &amp; Approvals</h3>
          <div className="border border-[#E2E5E9] rounded-2xl overflow-hidden shadow-2xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F7F7F9] text-[#242424] font-bold border-b border-[#E2E5E9]">
                  <th className="py-3.5 px-4">Effective Date</th>
                  <th className="py-3.5 px-4">Employee ID &amp; Name</th>
                  <th className="py-3.5 px-4 text-right">Previous CTC (₹)</th>
                  <th className="py-3.5 px-4 text-right">Revised CTC (₹)</th>
                  <th className="py-3.5 px-4 text-right">Difference &amp; %</th>
                  <th className="py-3.5 px-4">Revision Reason</th>
                  <th className="py-3.5 px-4">Changed By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E5E9] text-[#242424] font-medium">
                {revisions.map((rev) => (
                  <tr key={rev.id} className="hover:bg-[#F7F7F9]/50">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#B71C2C]">{rev.effectiveDate}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#242424]">{rev.employeeName}</div>
                      <div className="font-mono text-[11px] text-[#6B7280]">{rev.employeeCode}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono">₹{rev.previousCtc.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold">₹{rev.revisedCtc.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-4 text-right font-mono text-emerald-700 font-bold">
                      +₹{rev.difference.toLocaleString('en-IN')} (+{rev.changePercentage}%)
                    </td>
                    <td className="py-3.5 px-4 text-[#6B7280]">{rev.reason}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#242424]">{rev.changedBy}</div>
                      <div className="text-[10px] text-[#6B7280]">{rev.timestamp}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewingRow && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-[#E2E5E9] animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E5E9]">
              <div>
                <h3 className="text-lg font-black text-[#242424]">Employee CTC Details</h3>
                <p className="text-xs text-[#6B7280]">{viewingRow.Employee_Name} ({viewingRow.Employee_Code})</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingRow(null)}
                className="p-2 hover:bg-gray-100 rounded-full text-[#6B7280] cursor-pointer transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-[#F7F7F9] p-4 rounded-xl border border-[#E2E5E9]">
                <div>
                  <span className="text-[#6B7280] block">Department</span>
                  <strong className="text-[#242424]">{viewingRow.Department || 'Engineering'}</strong>
                </div>
                <div>
                  <span className="text-[#6B7280] block">Grade &amp; Designation</span>
                  <strong className="text-[#242424]">{viewingRow.Grade || 'L4'} - {viewingRow.Designation || 'Engineer'}</strong>
                </div>
                <div>
                  <span className="text-[#6B7280] block">Monthly Gross</span>
                  <strong className="text-[#B71C2C] font-mono">₹{Number(viewingRow.Gross_Salary || 50000).toLocaleString('en-IN')}</strong>
                </div>
                <div>
                  <span className="text-[#6B7280] block">Estimated Annual CTC</span>
                  <strong className="text-[#242424] font-mono">₹{(Number(viewingRow.Gross_Salary || 50000) * 12 * 1.25).toLocaleString('en-IN')}</strong>
                </div>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setViewingRow(null)}
                className="bg-[#242424] text-white font-bold px-5 py-2 rounded-xl text-xs cursor-pointer hover:bg-black transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Component Modal */}
      {isAddComponentOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl border border-[#E2E5E9]">
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E5E9]">
              <h3 className="text-lg font-black text-[#242424]">Add New Salary Component</h3>
              <button
                type="button"
                onClick={() => setIsAddComponentOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-full text-[#6B7280] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-[#242424] block mb-1">Component Code (e.g. PERF_BONUS)</label>
                <input
                  type="text"
                  value={newComp.code}
                  onChange={(e) => setNewComp({ ...newComp, code: e.target.value.toUpperCase() })}
                  className="w-full bg-[#F7F7F9] border border-[#E2E5E9] rounded-xl px-3 py-2 font-mono font-bold text-[#242424]"
                  placeholder="PERF_BONUS"
                />
              </div>
              <div>
                <label className="font-bold text-[#242424] block mb-1">Component Display Name</label>
                <input
                  type="text"
                  value={newComp.name}
                  onChange={(e) => setNewComp({ ...newComp, name: e.target.value })}
                  className="w-full bg-[#F7F7F9] border border-[#E2E5E9] rounded-xl px-3 py-2 text-[#242424]"
                  placeholder="Performance Bonus"
                />
              </div>
              <div>
                <label className="font-bold text-[#242424] block mb-1">Component Type</label>
                <select
                  value={newComp.type}
                  onChange={(e) => setNewComp({ ...newComp, type: e.target.value as any })}
                  className="w-full bg-[#F7F7F9] border border-[#E2E5E9] rounded-xl px-3 py-2 text-[#242424]"
                >
                  <option value="Earning">Earning</option>
                  <option value="Employer Contribution">Employer Contribution</option>
                  <option value="Employer Benefit">Employer Benefit</option>
                  <option value="Employee Deduction">Employee Deduction</option>
                  <option value="Reimbursement">Reimbursement</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setIsAddComponentOpen(false)}
                className="bg-[#F7F7F9] text-[#242424] font-bold px-4 py-2 rounded-xl text-xs cursor-pointer border border-[#E2E5E9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!newComp.code || !newComp.name) {
                    alert('Please enter component code and name.');
                    return;
                  }
                  setComponentsList([...componentsList, newComp]);
                  setIsAddComponentOpen(false);
                  setNewComp({
                    code: '',
                    name: '',
                    type: 'Earning',
                    frequency: 'Monthly',
                    calcMethod: 'Fixed',
                    includeInCtc: 'Yes',
                    includeInGross: 'Yes',
                    includeInNet: 'Yes',
                    prorationRequired: 'Yes',
                    status: 'Active',
                  });
                }}
                className="bg-[#B71C2C] text-white font-bold px-5 py-2 rounded-xl text-xs cursor-pointer hover:bg-[#8E1524]"
              >
                Save Component
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
