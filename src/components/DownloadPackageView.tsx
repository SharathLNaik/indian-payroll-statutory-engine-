import React, { useState } from 'react';
import {
  DownloadCloud,
  FileCheck,
  Archive,
  FileSpreadsheet,
  FileText,
  Shield,
  HeartPulse,
  Landmark,
  Receipt,
  Scale,
  Building2,
  Check,
  Loader2,
} from 'lucide-react';
import {
  AuditDashboardMetrics,
  ReconciliationItem,
  ValidatedRecord,
} from '../types/payroll';
import {
  downloadCompletePayrollPackageZip,
  downloadSeparateEntityPackagesZip,
} from '../utils/exportUtils';

interface DownloadPackageModalProps {
  records: ValidatedRecord[];
  reconciliations: ReconciliationItem[];
  metrics: AuditDashboardMetrics;
  currentMonth: string;
}

export const DownloadPackageView: React.FC<DownloadPackageModalProps> = ({
  records,
  reconciliations,
  metrics,
  currentMonth,
}) => {
  const [isZipping, setIsZipping] = useState(false);
  const [isZippingEntities, setIsZippingEntities] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  // Department summary helper
  const deptMap = new Map<string, any>();
  records.forEach((r) => {
    const d = r.department || 'Unassigned';
    const ex = deptMap.get(d) || {
      Department: d,
      Headcount: 0,
      Gross: 0,
      PF: 0,
      PT: 0,
      TDS: 0,
      Net: 0,
    };
    ex.Headcount += 1;
    ex.Gross += r.calculatedGross;
    ex.PF += r.deductions.pf;
    ex.PT += r.deductions.pt;
    ex.TDS += r.tds.totalTaxDeduction;
    ex.Net += r.uploadedNet;
    deptMap.set(d, ex);
  });
  const deptSummary = Array.from(deptMap.values());

  // Detect entities
  const entities = Array.from(new Set(records.map((r) => r.company).filter(Boolean)));

  const handleDownloadZip = async () => {
    setIsZipping(true);
    try {
      await downloadCompletePayrollPackageZip(
        currentMonth,
        records,
        reconciliations,
        metrics,
        deptSummary
      );
      setDownloadSuccess('consolidated');
      setTimeout(() => setDownloadSuccess(null), 3000);
    } catch (e) {
      console.error('ZIP generation error', e);
    } finally {
      setIsZipping(false);
    }
  };

  const handleDownloadEntityZip = async () => {
    setIsZippingEntities(true);
    try {
      await downloadSeparateEntityPackagesZip(
        currentMonth,
        records,
        reconciliations,
        metrics,
        deptSummary
      );
      setDownloadSuccess('entities');
      setTimeout(() => setDownloadSuccess(null), 3000);
    } catch (e) {
      console.error('Multi-entity ZIP generation error', e);
    } finally {
      setIsZippingEntities(false);
    }
  };

  const reportsList = [
    {
      title: '01. Master Payroll Register (Validated)',
      desc: 'All 50+ master columns with arithmetic match flags',
      icon: <FileSpreadsheet className="w-4 h-4 text-emerald-600" />,
      type: 'Excel (.xlsx)',
    },
    {
      title: '02. Department-wise Payroll Summary',
      desc: 'Grouped gross, deductions, and statutory costs by cost center',
      icon: <Building2 className="w-4 h-4 text-indigo-600" />,
      type: 'Excel (.xlsx)',
    },
    {
      title: '03. PF Statutory Report',
      desc: 'EPF Wages, EPS Wages, EE Share (12%), ER Share (8.33% & 3.67%)',
      icon: <Shield className="w-4 h-4 text-blue-600" />,
      type: 'Excel (.xlsx)',
    },
    {
      title: '04. EPFO ECR Unified Portal Upload File',
      desc: 'Text file formatted with #~# delimiter ready for EPFO Unified Portal',
      icon: <FileText className="w-4 h-4 text-amber-600" />,
      type: 'EPFO ECR (.txt)',
    },
    {
      title: '05. Employer PF Working File',
      desc: 'Breakdown of ER EPF (3.67%), EPS (8.33%), EDLI (0.50%), and Admin (0.50%)',
      icon: <Building2 className="w-4 h-4 text-amber-600" />,
      type: 'Excel (.xlsx)',
    },
    {
      title: '06. PF Challan Working (Account 01, 02, 10, 21)',
      desc: 'Direct bank remittance working for EPFO Challan submission',
      icon: <FileSpreadsheet className="w-4 h-4 text-emerald-600" />,
      type: 'Excel (.xlsx)',
    },
    {
      title: '07. ESI Statutory Compliance Report',
      desc: 'Workers with gross ≤ ₹21k, 0.75% EE share and 3.25% ER share',
      icon: <HeartPulse className="w-4 h-4 text-rose-600" />,
      type: 'Excel (.xlsx)',
    },
    {
      title: '08. State Professional Tax (PT) Report',
      desc: 'Slab-wise breakdown for Karnataka, Maharashtra, Telangana, Delhi, etc.',
      icon: <Landmark className="w-4 h-4 text-indigo-600" />,
      type: 'Excel (.xlsx)',
    },
    {
      title: '09. TDS / Income Tax Report & Section 206AA',
      desc: 'Tax deductions, Cess (4%), Surcharge, and Non-PAN audits',
      icon: <Receipt className="w-4 h-4 text-cyan-600" />,
      type: 'Excel (.xlsx)',
    },
    {
      title: '10. Master Reconciliation Sheet',
      desc: 'Line-by-line audit comparing raw register against system calculation',
      icon: <Scale className="w-4 h-4 text-purple-600" />,
      type: 'Excel (.xlsx)',
    },
    {
      title: '11. Exception & Data Integrity Audit Report',
      desc: 'Missing credentials, duplicate keys, and arithmetic variances',
      icon: <FileCheck className="w-4 h-4 text-slate-600" />,
      type: 'Excel (.xlsx)',
    },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Banner */}
      <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-2xl p-8 border border-slate-800 shadow-lg text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center mx-auto shadow-inner">
          <Archive className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Complete Payroll & Multi-Entity Package Generator
          </h2>
          <p className="text-slate-300 text-sm max-w-xl mx-auto mt-1.5">
            Bundles all 11 compliance schedules, EPFO ECR files, employer PF working sheets,
            state PT filings, and reconciliation audits into structured archives.
          </p>
        </div>

        {/* Entity detection pill */}
        {entities.length > 0 && (
          <div className="inline-flex flex-wrap items-center justify-center gap-2 bg-slate-800/80 border border-slate-700/80 px-4 py-2 rounded-xl text-xs">
            <span className="text-slate-400 font-semibold flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-indigo-400" />
              Detected Entities ({entities.length}):
            </span>
            {entities.map((ent) => {
              const count = records.filter((r) => r.company === ent).length;
              return (
                <span
                  key={ent}
                  className="bg-indigo-950 text-indigo-200 border border-indigo-700/50 px-2 py-0.5 rounded-md font-medium"
                >
                  {ent} ({count} Employees)
                </span>
              );
            })}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          {/* Multi-Entity Separate Packages Button */}
          <button
            onClick={handleDownloadEntityZip}
            disabled={isZippingEntities || records.length === 0}
            className="w-full sm:w-auto inline-flex items-center justify-center bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white font-extrabold text-sm px-6 py-3.5 rounded-xl shadow-lg transition active:scale-95 cursor-pointer"
          >
            {isZippingEntities ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin text-white" />
                Packaging Separate Entity Folders...
              </>
            ) : downloadSuccess === 'entities' ? (
              <>
                <Check className="w-4 h-4 mr-2 text-white font-bold" />
                Separate Entity Packages Downloaded!
              </>
            ) : (
              <>
                <Building2 className="w-5 h-5 mr-2" />
                DOWNLOAD SEPARATE REPORTS FOR EACH ENTITY (ZIP)
              </>
            )}
          </button>

          {/* Consolidated Zip Button */}
          <button
            onClick={handleDownloadZip}
            disabled={isZipping || records.length === 0}
            className="w-full sm:w-auto inline-flex items-center justify-center bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-sm font-extrabold px-6 py-3.5 rounded-xl shadow-lg transition active:scale-95 cursor-pointer"
          >
            {isZipping ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin text-slate-950" />
                Packaging Consolidated Reports...
              </>
            ) : downloadSuccess === 'consolidated' ? (
              <>
                <Check className="w-4 h-4 mr-2 text-slate-950 font-bold" />
                Consolidated ZIP Downloaded!
              </>
            ) : (
              <>
                <DownloadCloud className="w-5 h-5 mr-2" />
                DOWNLOAD CONSOLIDATED PACKAGE (ZIP)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Package Contents Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">
            Archive Manifest: Included Reports & Portals (11 Files Per Package)
          </h3>
          <span className="text-xs text-slate-500 font-medium">
            11 Files • {records.length} Employees Processed
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {reportsList.map((item, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-start space-x-3"
            >
              <div className="p-2 rounded-lg bg-white border border-slate-200 shadow-2xs mt-0.5 shrink-0">
                {item.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 truncate">{item.title}</span>
                  <span className="text-[10px] font-mono font-semibold bg-slate-200/70 text-slate-700 px-1.5 py-0.5 rounded ml-2 shrink-0">
                    {item.type}
                  </span>
                </div>
                <p className="text-slate-500 text-[11px] mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
