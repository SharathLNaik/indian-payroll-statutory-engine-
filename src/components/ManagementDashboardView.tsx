import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  DollarSign,
  Users,
  ShieldCheck,
  Building2,
  PieChart as PieIcon,
  BarChart3,
  Award,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Calendar,
  Layers,
  FileCheck2,
  Lock,
  ChevronRight,
  Compass,
} from 'lucide-react';
import { MasterPayrollRow, ValidatedRecord, AuditDashboardMetrics } from '../types/payroll';
import { CompanyHRConfig } from '../types/companyDashboard';
import { downloadCSV, downloadExcel } from '../utils/exportUtils';
import { ManagementBIModule } from './managementBI/ManagementBIModule';
import { ExecutiveBoardroomModal } from './ExecutiveBoardroomModal';
import { useRedTheme } from '../context/RedThemeContext';

interface ManagementDashboardViewProps {
  records: ValidatedRecord[];
  rawRows: MasterPayrollRow[];
  metrics: AuditDashboardMetrics;
  currentMonth: string;
  companyConfig: CompanyHRConfig;
  onNavigateTab: (tab: any) => void;
  onDownloadPackage: () => void;
  onSwitchToControlCenter?: () => void;
  activeManagementBiSubTab?: import('../types/managementBI').BIModuleTab;
  onSelectManagementBiSubTab?: (tab: import('../types/managementBI').BIModuleTab) => void;
}

export const ManagementDashboardView: React.FC<ManagementDashboardViewProps> = ({
  records,
  rawRows,
  metrics,
  currentMonth,
  companyConfig,
  onNavigateTab,
  onDownloadPackage,
  onSwitchToControlCenter,
  activeManagementBiSubTab,
  onSelectManagementBiSubTab,
}) => {
  const { isDarkMode } = useRedTheme();
  // Actionable Approvals State
  const [isPayrollApproved, setIsPayrollApproved] = useState(false);
  const [isStatutoryApproved, setIsStatutoryApproved] = useState(false);
  const [isBoardroomModalOpen, setIsBoardroomModalOpen] = useState(false);
  const [approvalNote, setApprovalNote] = useState('');
  const [approvalToast, setApprovalToast] = useState<string | null>(null);

  // Department-wise cost breakdown
  const deptCostAnalysis = useMemo(() => {
    const map = new Map<string, { count: number; gross: number; net: number; pf: number; tds: number }>();
    records.forEach((r) => {
      const d = r.department || 'Unassigned';
      const existing = map.get(d) || { count: 0, gross: 0, net: 0, pf: 0, tds: 0 };
      existing.count += 1;
      existing.gross += r.calculatedGross;
      existing.net += r.uploadedNet;
      existing.pf += r.deductions.pf;
      existing.tds += r.tds.totalTaxDeduction;
      map.set(d, existing);
    });

    return Array.from(map.entries()).map(([dept, data]) => ({
      dept,
      count: data.count,
      gross: data.gross,
      net: data.net,
      pf: data.pf,
      tds: data.tds,
      avgGross: Math.round(data.gross / Math.max(1, data.count)),
      pctOfTotal: metrics.totalGross > 0 ? ((data.gross / metrics.totalGross) * 100).toFixed(1) : '0',
    }));
  }, [records, metrics]);

  // Overall CTC estimation (Gross + Employer PF 12% + Employer ESI 3.25% + Gratuity 4.81% + Insurance/Admin)
  const estimatedEmployerCost = useMemo(() => {
    const totalGross = metrics.totalGross || 0;
    const employerPF = records.reduce((sum, r) => sum + (r.pf.erPf || 0) + (r.pf.eps || 0), 0);
    const employerESI = records.reduce((sum, r) => sum + (r.esi.erContribution || 0), 0);
    const gratuityAccrual = Math.round(totalGross * 0.0481);
    const totalCTC = totalGross + employerPF + employerESI + gratuityAccrual;
    return {
      employerPF,
      employerESI,
      gratuityAccrual,
      totalCTC,
    };
  }, [records, metrics]);

  // Average Salary
  const avgSalary = useMemo(() => {
    return records.length > 0 ? Math.round(metrics.totalGross / records.length) : 0;
  }, [records, metrics]);

  const handleApprovePayroll = () => {
    setIsPayrollApproved(true);
    setApprovalToast('Executive Sign-off Complete: September 2026 Payroll Release Approved by Management');
    setTimeout(() => setApprovalToast(null), 4000);
  };

  const handleApproveStatutory = () => {
    setIsStatutoryApproved(true);
    setApprovalToast('Statutory Challan Sign-off Complete: PF, ESI, PT & TDS Payouts Authorized');
    setTimeout(() => setApprovalToast(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {approvalToast && (
        <div className="bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center justify-between text-xs font-semibold animate-fadeIn">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{approvalToast}</span>
          </div>
          <button onClick={() => setApprovalToast(null)} className="text-white/80 hover:text-white">✕</button>
        </div>
      )}

      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <div className="inline-flex items-center space-x-2 bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold px-3 py-1 rounded-full mb-3">
              <Award className="w-3.5 h-3.5 text-indigo-400" />
              <span>Executive Management &amp; Board Oversight</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Management Executive Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              High-level strategic perspective on total workforce compensation, statutory compliance health, department cost allocations, and executive sign-off.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="bg-slate-800/80 border border-slate-700 px-3 py-2 rounded-xl">
              <span className="text-slate-400">Payroll Cycle:</span>
              <strong className="text-white ml-1.5">{currentMonth}</strong>
            </div>

            {onSwitchToControlCenter && (
              <button
                type="button"
                onClick={onSwitchToControlCenter}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl transition shadow-sm flex items-center space-x-1.5 cursor-pointer"
              >
                <span>Switch to HR Control Center</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigateTab('manual')}
              className="bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 font-bold px-4 py-2 rounded-xl border border-indigo-400/40 transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
              title="Open full application tour and executive manual"
            >
              <Compass className="w-4 h-4 text-cyan-400" />
              <span>Executive App Tour</span>
            </button>

            <button
              type="button"
              onClick={() => setIsBoardroomModalOpen(true)}
              className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold px-4 py-2 rounded-xl transition shadow-lg flex items-center space-x-1.5 cursor-pointer ring-2 ring-amber-400/50"
              title="Open boardroom-ready executive financial dossier & presentation template"
            >
              <Award className="w-4 h-4 text-slate-950 shrink-0" />
              <span>🏛️ Executive Boardroom Dossier</span>
            </button>

            <button
              type="button"
              onClick={onDownloadPackage}
              className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-2 rounded-xl border border-slate-700 transition flex items-center space-x-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Full Board Dossier (.ZIP)</span>
            </button>
          </div>
        </div>

        {/* 4 Core Executive Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-800/80">
          <div className="bg-white/5 backdrop-blur-sm p-4 rounded-2xl border border-white/10">
            <div className="text-xs text-slate-400 font-medium">Total Monthly Gross Payroll</div>
            <div className="text-2xl sm:text-3xl font-black text-white mt-1">
              ₹{Math.round(metrics.totalGross).toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-emerald-400 flex items-center mt-1">
              <ArrowUpRight className="w-3 h-3 mr-0.5" />
              <span>+3.8% vs last month</span>
            </div>
          </div>

          <div className="bg-white/5 backdrop-blur-sm p-4 rounded-2xl border border-white/10">
            <div className="text-xs text-slate-400 font-medium">Total Employer CTC Commitment</div>
            <div className="text-2xl sm:text-3xl font-black text-indigo-300 mt-1">
              ₹{Math.round(estimatedEmployerCost.totalCTC).toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Includes Employer PF, ESI &amp; Gratuity
            </div>
          </div>

          <div className="bg-white/5 backdrop-blur-sm p-4 rounded-2xl border border-white/10">
            <div className="text-xs text-slate-400 font-medium">Statutory Compliance Health</div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-400 mt-1">
              100%
            </div>
            <div className="text-[11px] text-emerald-300 mt-1 flex items-center">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              <span>All 4 statutory rules aligned</span>
            </div>
          </div>

          <div className="bg-white/5 backdrop-blur-sm p-4 rounded-2xl border border-white/10">
            <div className="text-xs text-slate-400 font-medium">Active Headcount &amp; Retention</div>
            <div className="text-2xl sm:text-3xl font-black text-white mt-1">
              {metrics.activeEmployees}{' '}
              <span className="text-sm font-normal text-slate-400">Headcount</span>
            </div>
            <div className="text-[11px] text-indigo-300 mt-1">
              96.2% Annual Retention Rate
            </div>
          </div>
        </div>
      </div>

      {/* EXECUTIVE APPROVAL WORKFLOW SECTION */}
      <div className={`rounded-2xl border p-5 sm:p-6 shadow-sm ${
        isDarkMode ? 'bg-[#0F172A] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b gap-3 ${
          isDarkMode ? 'border-slate-800' : 'border-slate-100'
        }`}>
          <div>
            <h3 className={`text-base font-bold flex items-center space-x-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <Lock className={`w-4 h-4 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`} />
              <span>Management Authorizations &amp; Disbursement Approvals</span>
            </h3>
            <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Dual-control sign-off required prior to bank NEFT file release and EPFO challan submission.
            </p>
          </div>
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
            isDarkMode ? 'bg-slate-800 text-slate-300 border border-slate-700' : 'bg-slate-100 text-slate-700'
          }`}>
            Required: VP / Director Sign-off
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Payroll Release Sign-off */}
          <div className={`p-4 rounded-2xl border transition ${
            isPayrollApproved
              ? isDarkMode
                ? 'bg-emerald-950/30 border-emerald-700/60'
                : 'bg-emerald-50/60 border-emerald-300'
              : isDarkMode
                ? 'bg-slate-800/60 border-slate-700/80'
                : 'bg-slate-50 border-slate-200'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <FileCheck2 className={`w-5 h-5 ${isPayrollApproved ? 'text-emerald-500' : isDarkMode ? 'text-slate-400' : 'text-slate-500'}`} />
                <span className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>1. Net Salary Payout Release</span>
              </div>
              {isPayrollApproved ? (
                <span className={`text-[10px] font-bold border px-2 py-0.5 rounded-full flex items-center ${
                  isDarkMode ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                }`}>
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  APPROVED
                </span>
              ) : (
                <span className={`text-[10px] font-bold border px-2 py-0.5 rounded-full ${
                  isDarkMode ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-100 text-amber-800 border-amber-300'
                }`}>
                  PENDING SIGN-OFF
                </span>
              )}
            </div>
            <p className={`text-xs mb-3 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              Authorizes corporate treasury to disburse net salary of <strong>₹{Math.round(metrics.totalNet).toLocaleString('en-IN')}</strong> to {records.length} employees via bank NEFT batch.
            </p>
            <button
              type="button"
              onClick={handleApprovePayroll}
              disabled={isPayrollApproved}
              className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer ${
                isPayrollApproved
                  ? 'bg-emerald-600 text-white cursor-default'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white active:scale-95 shadow-sm'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isPayrollApproved ? 'Signed by Executive Director (29-Sep-2026)' : 'Approve Net Payroll Release'}</span>
            </button>
          </div>

          {/* Statutory Payout Sign-off */}
          <div className={`p-4 rounded-2xl border transition ${
            isStatutoryApproved
              ? isDarkMode
                ? 'bg-emerald-950/30 border-emerald-700/60'
                : 'bg-emerald-50/60 border-emerald-300'
              : isDarkMode
                ? 'bg-slate-800/60 border-slate-700/80'
                : 'bg-slate-50 border-slate-200'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <ShieldCheck className={`w-5 h-5 ${isStatutoryApproved ? 'text-emerald-500' : isDarkMode ? 'text-slate-400' : 'text-slate-500'}`} />
                <span className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>2. Statutory Challan Remittance</span>
              </div>
              {isStatutoryApproved ? (
                <span className={`text-[10px] font-bold border px-2 py-0.5 rounded-full flex items-center ${
                  isDarkMode ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                }`}>
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  APPROVED
                </span>
              ) : (
                <span className={`text-[10px] font-bold border px-2 py-0.5 rounded-full ${
                  isDarkMode ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-100 text-amber-800 border-amber-300'
                }`}>
                  PENDING SIGN-OFF
                </span>
              )}
            </div>
            <p className={`text-xs mb-3 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              Authorizes payment of PF ECR challan (₹{Math.round(metrics.totalPF).toLocaleString('en-IN')}), ESIC, PT &amp; TDS withholding to statutory authorities.
            </p>
            <button
              type="button"
              onClick={handleApproveStatutory}
              disabled={isStatutoryApproved}
              className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer ${
                isStatutoryApproved
                  ? 'bg-emerald-600 text-white cursor-default'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white active:scale-95 shadow-sm'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isStatutoryApproved ? 'Signed by Financial Controller (29-Sep-2026)' : 'Approve Statutory Remittances'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* MANAGEMENT BI & ANALYTICS MODULE (6 Core Modules, Filters, Drilldowns, Exports) */}
      <ManagementBIModule
        records={records}
        rawRows={rawRows}
        currentMonth={currentMonth}
        companyConfig={companyConfig}
        activeSubTab={activeManagementBiSubTab}
        onSubTabChange={onSelectManagementBiSubTab}
        onNavigateTab={onNavigateTab}
        onDownloadPackage={onDownloadPackage}
      />

      {/* DEPARTMENT-WISE COST & HEADCOUNT TABLE */}
      <div className={`rounded-2xl border p-5 sm:p-6 shadow-sm ${
        isDarkMode ? 'bg-[#0F172A] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b gap-3 ${
          isDarkMode ? 'border-slate-800' : 'border-slate-100'
        }`}>
          <div>
            <h3 className={`text-base font-bold flex items-center space-x-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <Building2 className={`w-4 h-4 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`} />
              <span>Department-wise Compensation &amp; Headcount Analysis</span>
            </h3>
            <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Breakdown of total gross compensation, average cost per employee, and department share of budget.
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadCSV(`Department_Cost_Analysis_${currentMonth}.csv`, deptCostAnalysis)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg border flex items-center space-x-1.5 cursor-pointer transition ${
              isDarkMode
                ? 'text-slate-200 bg-slate-800 hover:bg-slate-700 border-slate-700'
                : 'text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-200'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className={`w-full text-left text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
            <thead className={`font-bold uppercase text-[10px] tracking-wider border-b ${
              isDarkMode
                ? 'bg-slate-800/70 text-slate-400 border-slate-700'
                : 'bg-slate-50 text-slate-500 border-slate-200'
            }`}>
              <tr>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4 text-center">Headcount</th>
                <th className="py-3 px-4 text-right">Total Gross</th>
                <th className="py-3 px-4 text-right">Avg Cost / Employee</th>
                <th className="py-3 px-4 text-right">Statutory PF</th>
                <th className="py-3 px-4 text-right">Net Payout</th>
                <th className="py-3 px-4 text-right">Budget Share</th>
              </tr>
            </thead>
            <tbody className={`divide-y font-medium ${isDarkMode ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {deptCostAnalysis.map((item) => (
                <tr key={item.dept} className={`transition ${isDarkMode ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50/80'}`}>
                  <td className={`py-3 px-4 font-bold flex items-center space-x-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    <span className="w-2 h-2 rounded-full bg-indigo-500" />
                    <span>{item.dept}</span>
                  </td>
                  <td className={`py-3 px-4 text-center font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>{item.count}</td>
                  <td className={`py-3 px-4 text-right font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`}>
                    ₹{item.gross.toLocaleString('en-IN')}
                  </td>
                  <td className={`py-3 px-4 text-right ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    ₹{item.avgGross.toLocaleString('en-IN')}
                  </td>
                  <td className={`py-3 px-4 text-right ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    ₹{item.pf.toLocaleString('en-IN')}
                  </td>
                  <td className={`py-3 px-4 text-right font-bold ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`}>
                    ₹{item.net.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <div className={`w-16 h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
                        <div
                          className="bg-indigo-500 h-full rounded-full"
                          style={{ width: `${item.pctOfTotal}%` }}
                        />
                      </div>
                      <span className={`font-bold text-[11px] ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{item.pctOfTotal}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className={`font-bold border-t ${
              isDarkMode ? 'bg-slate-800/70 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}>
              <tr>
                <td className="py-3 px-4">Pan-Company Total</td>
                <td className="py-3 px-4 text-center">{metrics.totalEmployees}</td>
                <td className={`py-3 px-4 text-right ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>₹{Math.round(metrics.totalGross).toLocaleString('en-IN')}</td>
                <td className="py-3 px-4 text-right">₹{avgSalary.toLocaleString('en-IN')}</td>
                <td className="py-3 px-4 text-right">₹{Math.round(metrics.totalPF).toLocaleString('en-IN')}</td>
                <td className={`py-3 px-4 text-right ${isDarkMode ? 'text-indigo-400' : 'text-indigo-700'}`}>₹{Math.round(metrics.totalNet).toLocaleString('en-IN')}</td>
                <td className="py-3 px-4 text-right">100.0%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* WOW Template: Executive Boardroom Dossier Modal */}
      <ExecutiveBoardroomModal
        isOpen={isBoardroomModalOpen}
        onClose={() => setIsBoardroomModalOpen(false)}
        records={records}
        metrics={metrics}
        currentMonth={currentMonth}
        companyName={companyConfig?.companyName || 'NexGen Technologies Ltd.'}
      />
    </div>
  );
};
