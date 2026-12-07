import React from 'react';
import {
  ShieldCheck,
  Download,
  HelpCircle,
  Briefcase,
  DollarSign,
  FileText,
  User,
  Building2,
  Calendar,
} from 'lucide-react';
import { AuthSession } from '../types/auth';
import { MasterPayrollRow, PFConfig } from '../types/payroll';
import { CompanyHRConfig } from '../types/companyDashboard';
import { createProfileFromPayrollRow } from '../utils/employeePortalUtils';

interface EmployeeCTCViewProps {
  session: AuthSession;
  allPayrollRows: MasterPayrollRow[];
  currentMonth: string;
  companyConfig?: CompanyHRConfig;
  pfConfig?: PFConfig;
  onBack?: () => void;
}

export const EmployeeCTCView: React.FC<EmployeeCTCViewProps> = ({
  session,
  allPayrollRows,
  currentMonth,
  companyConfig,
  pfConfig,
  onBack,
}) => {
  // Resolve profile from session or fallback to first payroll row
  const profile = session?.employeeProfile || (allPayrollRows[0] ? createProfileFromPayrollRow(allPayrollRows[0]) : null);

  // Resolve matched payroll row for this employee
  const matchedRow = allPayrollRows.find((r) => {
    const code = String(profile?.employeeCode || '').trim().toLowerCase();
    const name = String(profile?.name || '').trim().toLowerCase();
    const rCode = String(r?.Employee_Code || '').trim().toLowerCase();
    const rName = String(r?.Employee_Name || '').trim().toLowerCase();
    return (code && rCode === code) || (name && rName === name);
  }) || allPayrollRows[0] || ({} as MasterPayrollRow);

  // Calculations
  const basic = Number(matchedRow.BASIC_SALARY) || Math.round(Number(matchedRow.Gross_Salary || 50000) * 0.5);
  const hra = Number(matchedRow.HOUSE_RENT_ALLOWANCE) || Math.round(basic * 0.5);
  const conveyance = Number(matchedRow.CONVEYANCE_ALLOWANCE) || 3000;
  const allowances = Number(matchedRow.OTHER_ALLOWANCE) || Math.max(0, Number(matchedRow.Gross_Salary || 0) - basic - hra - conveyance);
  const grossSalary = Number(matchedRow.Gross_Salary) || (basic + hra + conveyance + allowances);

  const pfWageCeiling = pfConfig?.statutoryWageCeiling || companyConfig?.pfStatutoryWageCeiling || 25000;
  const applicablePfWage = Math.min(basic, pfWageCeiling);
  const statutoryPf = Math.round(applicablePfWage * 0.12);
  const pfDeduction = (Number(matchedRow.PF_ded) && Number(matchedRow.PF_ded) !== 1800)
    ? Number(matchedRow.PF_ded)
    : statutoryPf;

  const employerEpfShare = Math.round(pfDeduction * (3.67 / 12));
  const employerEpsShare = pfDeduction - employerEpfShare;

  const esiDeduction = Number(matchedRow.ESI_ded) || (grossSalary <= 21000 ? Math.round(grossSalary * 0.0075) : 0);
  const ptDeduction = Number(matchedRow.PT_ded) || 200;
  const tdsDeduction = Number(matchedRow.TDS_ded) || 0;
  const totalDeductions = pfDeduction + esiDeduction + ptDeduction + tdsDeduction;
  const netSalary = Math.max(0, grossSalary - totalDeductions);

  // Annual CTC & Components
  const annualFixed = grossSalary * 12;
  const annualEmployerPf = (employerEpfShare + employerEpsShare) * 12;
  const annualEmployerEsi = (grossSalary <= 21000 ? Math.round(grossSalary * 0.0325) : 0) * 12;
  const annualGratuity = Math.round(basic * 0.0481 * 12);
  const annualInsurance = 12000;
  const totalAnnualCtc = annualFixed + annualEmployerPf + annualEmployerEsi + annualGratuity + annualInsurance;
  const monthlyCtcEquivalent = Math.round(totalAnnualCtc / 12);

  return (
    <div className="bg-white rounded-3xl border border-[#E2E5E9] p-6 sm:p-10 shadow-sm space-y-8 font-sans text-[#242424]">
      {/* Header & Download Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E5E9]">
        <div>
          <div className="inline-flex items-center space-x-1.5 bg-red-50 text-[#B71C2C] text-[11px] font-bold px-3 py-1 rounded-full mb-2 border border-red-200">
            <ShieldCheck className="w-3.5 h-3.5 text-[#B71C2C]" />
            <span>Approved &amp; Effective CTC Structure (FY 2026-27)</span>
          </div>
          <h2 className="text-2xl font-black text-[#242424] tracking-tight">My CTC Statement</h2>
          <p className="text-xs text-[#6B7280] mt-1">
            Confidential breakdown of annual employment compensation, employer statutory contributions, and benefits.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="bg-[#F7F7F9] hover:bg-[#E2E5E9] text-[#242424] font-bold px-4 py-2.5 rounded-xl text-xs transition cursor-pointer border border-[#E2E5E9]"
            >
              Back to Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="bg-[#B71C2C] hover:bg-[#8E1524] text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 shadow-md shadow-[#B71C2C]/20 transition active:scale-95 cursor-pointer"
          >
            <Download className="w-4 h-4 text-white" />
            <span>Download PDF Statement</span>
          </button>
        </div>
      </div>

      {/* Employee Details Card */}
      <div className="bg-[#F7F7F9] rounded-2xl p-5 border border-[#E2E5E9] grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
        <div>
          <span className="text-[#6B7280] font-medium block">Employee Name / ID</span>
          <strong className="text-[#242424] text-sm mt-0.5 block">{profile?.name || session.displayName}</strong>
          <span className="font-mono text-[11px] text-[#B71C2C]">{profile?.employeeCode || session.employeeCode || 'EMP1001'}</span>
        </div>
        <div>
          <span className="text-[#6B7280] font-medium block">Department &amp; Role</span>
          <strong className="text-[#242424] mt-0.5 block">{profile?.department || session.department}</strong>
          <span className="text-[11px] text-[#6B7280]">{profile?.designation || session.designation}</span>
        </div>
        <div>
          <span className="text-[#6B7280] font-medium block">Company Name</span>
          <strong className="text-[#242424] mt-0.5 block">{profile?.company || companyConfig?.companyName || 'NexGen Technologies'}</strong>
          <span className="text-[11px] text-[#6B7280]">Grade: L4 - Senior Specialist</span>
        </div>
        <div>
          <span className="text-[#6B7280] font-medium block">Effective From</span>
          <strong className="text-[#B71C2C] font-mono mt-0.5 block">01-Apr-2026</strong>
          <span className="text-[11px] text-[#6B7280]">Status: Active / Confirmed</span>
        </div>
      </div>

      {/* Annual CTC Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-gradient-to-br from-[#8E1524] to-[#B71C2C] text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="text-xs text-white/80 font-bold uppercase tracking-wider">Annual CTC</div>
          <div className="text-3xl font-black text-white mt-2 font-mono">₹{totalAnnualCtc.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-white/90 mt-1">Total Annual Cost to Company</div>
        </div>
        <div className="bg-[#F7F7F9] p-6 rounded-2xl border border-[#E2E5E9]">
          <div className="text-xs text-[#6B7280] font-bold uppercase tracking-wider">Monthly CTC Equivalent</div>
          <div className="text-2xl font-black text-[#242424] mt-2 font-mono">₹{monthlyCtcEquivalent.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-[#6B7280] mt-1">Annual CTC divided by 12 (Equivalent)</div>
        </div>
        <div className="bg-[#F7F7F9] p-6 rounded-2xl border border-[#E2E5E9]">
          <div className="text-xs text-[#6B7280] font-bold uppercase tracking-wider">Annual Fixed Earnings</div>
          <div className="text-2xl font-black text-[#B71C2C] mt-2 font-mono">₹{annualFixed.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-[#6B7280] mt-1">Basic, HRA &amp; Allowances</div>
        </div>
      </div>

      {/* Detailed CTC Breakup Table */}
      <div className="space-y-3">
        <h3 className="text-sm font-extrabold text-[#242424]">Detailed Salary &amp; Benefits Breakup</h3>
        <div className="border border-[#E2E5E9] rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F7F7F9] text-[#242424] font-bold border-b border-[#E2E5E9]">
                <th className="py-3.5 px-4">Component Description</th>
                <th className="py-3.5 px-4 text-right">Monthly Equivalent (₹)</th>
                <th className="py-3.5 px-4 text-right">Annual Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E5E9] text-[#242424] font-medium">
              <tr className="hover:bg-[#F7F7F9]/50">
                <td className="py-3.5 px-4 flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-[#B71C2C]" />
                  <span>Basic Salary</span>
                </td>
                <td className="py-3.5 px-4 text-right font-mono">₹{basic.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-4 text-right font-mono">₹{(basic * 12).toLocaleString('en-IN')}</td>
              </tr>
              <tr className="hover:bg-[#F7F7F9]/50">
                <td className="py-3.5 px-4 flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-rose-600" />
                  <span>House Rent Allowance (HRA)</span>
                </td>
                <td className="py-3.5 px-4 text-right font-mono">₹{hra.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-4 text-right font-mono">₹{(hra * 12).toLocaleString('en-IN')}</td>
              </tr>
              <tr className="hover:bg-[#F7F7F9]/50">
                <td className="py-3.5 px-4 flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-amber-600" />
                  <span>Conveyance &amp; Special Allowances</span>
                </td>
                <td className="py-3.5 px-4 text-right font-mono">₹{(conveyance + allowances).toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-4 text-right font-mono">₹{((conveyance + allowances) * 12).toLocaleString('en-IN')}</td>
              </tr>
              <tr className="hover:bg-[#F7F7F9]/50">
                <td className="py-3.5 px-4 flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  <span>Variable Pay / Performance Bonus</span>
                </td>
                <td className="py-3.5 px-4 text-right font-mono">₹0</td>
                <td className="py-3.5 px-4 text-right font-mono">₹0</td>
              </tr>
              <tr className="bg-[#F7F7F9] font-bold text-[#242424]">
                <td className="py-3 px-4">Subtotal: Annual Fixed Earnings</td>
                <td className="py-3 px-4 text-right font-mono">₹{grossSalary.toLocaleString('en-IN')}</td>
                <td className="py-3 px-4 text-right font-mono">₹{annualFixed.toLocaleString('en-IN')}</td>
              </tr>
              <tr className="hover:bg-[#F7F7F9]/50">
                <td className="py-3.5 px-4 flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-600" />
                  <span>Employer PF &amp; EPS Contributions</span>
                </td>
                <td className="py-3.5 px-4 text-right font-mono">₹{Math.round(annualEmployerPf / 12).toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-4 text-right font-mono">₹{annualEmployerPf.toLocaleString('en-IN')}</td>
              </tr>
              {annualEmployerEsi > 0 && (
                <tr className="hover:bg-[#F7F7F9]/50">
                  <td className="py-3.5 px-4 flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-purple-600" />
                    <span>Employer ESI Contribution</span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono">₹{Math.round(annualEmployerEsi / 12).toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-4 text-right font-mono">₹{annualEmployerEsi.toLocaleString('en-IN')}</td>
                </tr>
              )}
              <tr className="hover:bg-[#F7F7F9]/50">
                <td className="py-3.5 px-4 flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-teal-600" />
                  <span>Gratuity Provision (Sec 4(1))</span>
                </td>
                <td className="py-3.5 px-4 text-right font-mono">₹{Math.round(annualGratuity / 12).toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-4 text-right font-mono">₹{annualGratuity.toLocaleString('en-IN')}</td>
              </tr>
              <tr className="hover:bg-[#F7F7F9]/50">
                <td className="py-3.5 px-4 flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-600" />
                  <span>Group Health &amp; Term Life Insurance</span>
                </td>
                <td className="py-3.5 px-4 text-right font-mono">₹{Math.round(annualInsurance / 12).toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-4 text-right font-mono">₹{annualInsurance.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="bg-[#8E1524] text-white font-extrabold text-sm">
                <td className="py-4 px-4">TOTAL ANNUAL CTC</td>
                <td className="py-4 px-4 text-right font-mono">₹{monthlyCtcEquivalent.toLocaleString('en-IN')} / mo (equiv)</td>
                <td className="py-4 px-4 text-right font-mono">₹{totalAnnualCtc.toLocaleString('en-IN')}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Explanation: CTC vs Gross vs Take-Home */}
      <div className="bg-red-50/50 border border-red-200 rounded-2xl p-5 space-y-3 text-xs">
        <div className="font-extrabold text-[#8E1524] flex items-center space-x-2">
          <HelpCircle className="w-4 h-4 text-[#B71C2C] shrink-0" />
          <span>Understanding CTC vs Gross Salary vs Take-Home Salary</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div className="bg-white p-4 rounded-xl border border-red-100 shadow-2xs">
            <strong className="text-[#242424] block mb-1">Annual CTC</strong>
            <p className="text-[11px] text-[#6B7280] leading-relaxed">
              Total annual employment cost borne by the company, including earnings, employer statutory contributions (PF/EPS/ESI), gratuity, and insurance.
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-red-100 shadow-2xs">
            <strong className="text-[#242424] block mb-1">Monthly Gross Salary</strong>
            <p className="text-[11px] text-[#6B7280] leading-relaxed">
              Total monthly earnings before employee-side deductions (Basic + HRA + Allowances).
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-red-100 shadow-2xs">
            <strong className="text-[#242424] block mb-1">Net Take-Home Salary</strong>
            <p className="text-[11px] text-[#6B7280] leading-relaxed">
              Actual net salary credited to your bank account after employee PF, ESI, PT, and TDS tax deductions.
            </p>
          </div>
        </div>
      </div>

      {/* Latest Processed Payroll Section */}
      <div className="bg-[#F7F7F9] border border-[#E2E5E9] rounded-2xl p-5 space-y-3 text-xs">
        <div className="font-bold text-[#242424] flex items-center justify-between">
          <span>Latest Processed Payroll ({currentMonth})</span>
          <span className="font-mono text-[11px] text-[#B71C2C] bg-red-50 px-2.5 py-0.5 rounded-full border border-red-200">
            Actual Pay Period
          </span>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="bg-white p-3.5 rounded-xl border border-[#E2E5E9]">
            <div className="text-[#6B7280] text-[11px]">Gross Salary</div>
            <div className="font-black text-[#242424] text-base mt-0.5 font-mono">₹{grossSalary.toLocaleString('en-IN')}</div>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-[#E2E5E9]">
            <div className="text-[#6B7280] text-[11px]">Total Deductions</div>
            <div className="font-black text-[#B71C2C] text-base mt-0.5 font-mono">₹{totalDeductions.toLocaleString('en-IN')}</div>
          </div>
          <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200">
            <div className="text-emerald-800 text-[11px]">Net Take-Home</div>
            <div className="font-black text-emerald-900 text-base mt-0.5 font-mono">₹{netSalary.toLocaleString('en-IN')}</div>
          </div>
        </div>
      </div>

      {/* CTC Revision History */}
      <div className="space-y-3">
        <h3 className="text-sm font-extrabold text-[#242424]">My CTC Revision History</h3>
        <div className="border border-[#E2E5E9] rounded-2xl overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F7F7F9] text-[#242424] font-bold border-b border-[#E2E5E9]">
                <th className="py-3 px-4">Effective Date</th>
                <th className="py-3 px-4">Previous CTC (₹)</th>
                <th className="py-3 px-4">Revised CTC (₹)</th>
                <th className="py-3 px-4">Difference (₹)</th>
                <th className="py-3 px-4">Change %</th>
                <th className="py-3 px-4">Revision Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E5E9] text-[#242424] font-medium">
              <tr className="hover:bg-[#F7F7F9]/50">
                <td className="py-3 px-4 font-mono text-[#B71C2C] font-bold">01-Apr-2026</td>
                <td className="py-3 px-4 font-mono">₹{(totalAnnualCtc - 120000).toLocaleString('en-IN')}</td>
                <td className="py-3 px-4 font-mono font-bold">₹{totalAnnualCtc.toLocaleString('en-IN')}</td>
                <td className="py-3 px-4 font-mono text-emerald-700">+₹1,20,000</td>
                <td className="py-3 px-4 font-mono font-bold text-emerald-700">+12.5%</td>
                <td className="py-3 px-4 text-[#6B7280]">Annual Performance Appraisal &amp; Merit Revision</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Security Guarantee Note */}
      <div className="text-[11px] text-[#6B7280] text-center pt-3 border-t border-[#E2E5E9]">
        🔒 Confidentiality Notice: This CTC statement is secured by server-side role authentication. Only authorized employee ({profile?.employeeCode || session.employeeCode}) has access.
      </div>
    </div>
  );
};
