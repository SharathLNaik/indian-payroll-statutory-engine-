import React, { useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  Sliders,
  Award,
  Users,
  Building2,
  MapPin,
  Briefcase,
  PieChart as PieIcon,
  Plus,
  Trash2,
  Check,
  X,
  UserPlus,
  UserX,
  ChevronRight,
  Info,
} from 'lucide-react';
import { SalaryAnalyticsData, ConfigurableSalaryBand } from '../../types/managementBI';
import { ValidatedRecord } from '../../types/payroll';

interface SalaryAnalyticsTabProps {
  data: SalaryAnalyticsData;
  records: ValidatedRecord[];
  salaryBands: ConfigurableSalaryBand[];
  onUpdateSalaryBands: (bands: ConfigurableSalaryBand[]) => void;
  onOpenDrillDown: (title: string, subtitle?: string, formula?: string, filteredRecords?: ValidatedRecord[]) => void;
}

export const SalaryAnalyticsTab: React.FC<SalaryAnalyticsTabProps> = ({
  data,
  records,
  salaryBands,
  onUpdateSalaryBands,
  onOpenDrillDown,
}) => {
  const [activeAvgTab, setActiveAvgTab] = useState<'department' | 'location' | 'grade' | 'designation'>('department');
  const [isBandConfigOpen, setIsBandConfigOpen] = useState(false);
  const [tempBands, setTempBands] = useState<ConfigurableSalaryBand[]>(salaryBands);

  const handleOpenConfig = () => {
    setTempBands([...salaryBands]);
    setIsBandConfigOpen(true);
  };

  const handleSaveConfig = () => {
    onUpdateSalaryBands(tempBands);
    setIsBandConfigOpen(false);
  };

  const handleAddBand = () => {
    const lastBand = tempBands[tempBands.length - 1];
    const newMin = lastBand && lastBand.max ? lastBand.max + 1 : 120000;
    const newBand: ConfigurableSalaryBand = {
      id: `band_${Date.now()}`,
      label: `₹${newMin.toLocaleString('en-IN')} – ₹${(newMin + 30000).toLocaleString('en-IN')}`,
      min: newMin,
      max: newMin + 30000,
    };
    setTempBands([...tempBands, newBand]);
  };

  const handleRemoveBand = (id: string) => {
    if (tempBands.length <= 2) return; // Keep at least 2 bands
    setTempBands(tempBands.filter((b) => b.id !== id));
  };

  const handleUpdateBandField = (id: string, field: 'label' | 'min' | 'max', val: any) => {
    setTempBands(
      tempBands.map((b) => {
        if (b.id === id) {
          return { ...b, [field]: val };
        }
        return b;
      })
    );
  };

  const currentAvgList = {
    department: { list: data.departmentWiseAverage, label: 'Department' },
    location: { list: data.locationWiseAverage, label: 'Location' },
    grade: { list: data.gradeWiseAverage, label: 'Grade' },
    designation: { list: data.designationWiseAverage, label: 'Designation' },
  }[activeAvgTab];

  return (
    <div className="space-y-8">
      {/* ---------------- 1. EXECUTIVE SALARY STATISTICAL SUMMARY ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onOpenDrillDown('Average Gross Salary', 'Mean compensation across active staff', undefined, records)}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Average Gross Salary</span>
            <DollarSign className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2 tabular-nums">
            ₹{data.averageGross.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Avg Basic: ₹{data.averageBasic.toLocaleString('en-IN')}
          </div>
        </div>

        <div
          onClick={() => onOpenDrillDown('Median Salary Benchmark', '50th percentile gross salary', undefined, records)}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-purple-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Median Salary (50th %tile)</span>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-700 mt-2 tabular-nums">
            ₹{data.medianSalary.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Skew resistant midpoint
          </div>
        </div>

        <div
          onClick={() => onOpenDrillDown('Salary Range (Min - Max)', `Minimum ₹${data.minimumSalary.toLocaleString('en-IN')} to Maximum ₹${data.maximumSalary.toLocaleString('en-IN')}`, undefined, records)}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Salary Spread / Range</span>
            <Sliders className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-2 tabular-nums">
            ₹{data.salaryRange.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Min: ₹{data.minimumSalary.toLocaleString('en-IN')} · Max: ₹{data.maximumSalary.toLocaleString('en-IN')}
          </div>
        </div>

        <div
          onClick={() => onOpenDrillDown('Average CTC Package', 'Gross + Full Employer Liabilities', undefined, records)}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-blue-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Average Total CTC</span>
            <Award className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-blue-700 mt-2 tabular-nums">
            ₹{data.averageCTC.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Avg Net: ₹{data.averageNet.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* ---------------- 2. CONFIGURABLE SALARY BANDS SECTION ---------------- */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center space-x-2">
              <PieIcon className="w-4 h-4 text-indigo-600" />
              <span>Salary Band Distribution (Configurable Intelligence)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Workforce distribution across custom enterprise compensation slabs
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenConfig}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition cursor-pointer self-start sm:self-auto"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Configure Salary Bands</span>
          </button>
        </div>

        {/* Salary Bands Histogram Bars */}
        <div className="mt-6 space-y-3">
          {data.salaryBandDistribution.map((bandItem, idx) => (
            <div
              key={bandItem.band.id || idx}
              onClick={() =>
                onOpenDrillDown(
                  `Salary Band: ${bandItem.band.label}`,
                  `${bandItem.count} Employees · ${bandItem.percentage}% of Workforce`,
                  `Gross Salary >= ₹${bandItem.band.min.toLocaleString('en-IN')}${bandItem.band.max !== null ? ` and <= ₹${bandItem.band.max.toLocaleString('en-IN')}` : ''}`,
                  bandItem.employees
                )
              }
              className="p-3.5 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/20 transition cursor-pointer group"
            >
              <div className="flex items-center justify-between text-xs mb-1.5">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                  <span className="font-bold text-slate-900 group-hover:text-indigo-600 transition font-mono">
                    {bandItem.band.label}
                  </span>
                </div>
                <div className="flex items-center space-x-3 tabular-nums">
                  <span className="font-bold text-slate-900">{bandItem.count} Employees</span>
                  <span className="text-slate-500 font-semibold font-mono">({bandItem.percentage}%)</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition" />
                </div>
              </div>

              {/* Bar */}
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(4, bandItem.percentage)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ---------------- 3. GENDER-WISE SALARY & NEW JOINER VS EXIT BENCHMARKS ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Gender-wise Salary Distribution */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <Users className="w-4 h-4 text-purple-600" />
              <span>Gender Pay Equity &amp; Parity</span>
            </h4>
            <div className="mt-4 space-y-3">
              {data.genderWiseSalary.map((g, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                  <div className="flex items-center justify-between font-semibold text-slate-900 mb-1">
                    <span>{g.gender} Staff ({g.headcount})</span>
                    <span className="text-indigo-700 font-mono">Ratio: {g.payParityRatio}x</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-500 font-mono text-[11px]">
                    <span>Avg Gross: ₹{g.avgGross.toLocaleString('en-IN')}</span>
                    <span>Median: ₹{g.medianGross.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 text-[10px] text-slate-400">
            * Equal Remuneration Act 1976 compliance benchmarked.
          </div>
        </div>

        {/* New Joiner Salary Analysis */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <UserPlus className="w-4 h-4 text-emerald-600" />
              <span>New Joiner Compensation Benchmark</span>
            </h4>
            <div className="mt-4 p-4 rounded-xl bg-emerald-50/50 border border-emerald-100 text-xs">
              <div className="text-[11px] text-emerald-800 font-semibold">September New Hires ({data.newJoinerSalaryAnalysis.count})</div>
              <div className="text-2xl font-black text-emerald-900 mt-1 font-mono">
                ₹{data.newJoinerSalaryAnalysis.avgGross.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-emerald-700 mt-2">
                Variance to Company Avg:{' '}
                <strong className="font-mono">
                  {data.newJoinerSalaryAnalysis.comparisonToCompanyAvgPct >= 0 ? '+' : ''}
                  {data.newJoinerSalaryAnalysis.comparisonToCompanyAvgPct}%
                </strong>
              </div>
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-500">
            Total New Joiner CTC Package: ₹{data.newJoinerSalaryAnalysis.avgCtc.toLocaleString('en-IN')}
          </div>
        </div>

        {/* Exited Employee Salary Analysis */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <UserX className="w-4 h-4 text-rose-600" />
              <span>Exited Staff Compensation Benchmark</span>
            </h4>
            <div className="mt-4 p-4 rounded-xl bg-rose-50/50 border border-rose-100 text-xs">
              <div className="text-[11px] text-rose-800 font-semibold">Exited Staff ({data.exitEmployeeSalaryAnalysis.count})</div>
              <div className="text-2xl font-black text-rose-900 mt-1 font-mono">
                ₹{data.exitEmployeeSalaryAnalysis.avgGross.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-rose-700 mt-2">
                Variance to Company Avg:{' '}
                <strong className="font-mono">
                  {data.exitEmployeeSalaryAnalysis.comparisonToCompanyAvgPct >= 0 ? '+' : ''}
                  {data.exitEmployeeSalaryAnalysis.comparisonToCompanyAvgPct}%
                </strong>
              </div>
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-500">
            Average CTC of Leaving Staff: ₹{data.exitEmployeeSalaryAnalysis.avgCtc.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* ---------------- 4. DIMENSIONAL AVERAGE SALARY TABLE ---------------- */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Average &amp; Median Salary by Dimension
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect Department, Location, Grade or Designation compensation levels
            </p>
          </div>

          <div className="flex items-center space-x-1 p-1 bg-slate-100 rounded-xl">
            {(
              [
                { id: 'department', label: 'Department' },
                { id: 'location', label: 'Location' },
                { id: 'grade', label: 'Grade' },
                { id: 'designation', label: 'Designation' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveAvgTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  activeAvgTab === tab.id
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 text-[11px] uppercase">
              <tr>
                <th className="px-3 py-2.5">{currentAvgList.label}</th>
                <th className="px-3 py-2.5 text-right">Avg Basic</th>
                <th className="px-3 py-2.5 text-right">Avg Gross</th>
                <th className="px-3 py-2.5 text-right">Median Gross</th>
                <th className="px-3 py-2.5 text-right">Avg Net Salary</th>
                <th className="px-3 py-2.5 text-right">Avg CTC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white font-mono tabular-nums">
              {currentAvgList.list.map((row: any, i) => (
                <tr
                  key={i}
                  onClick={() => {
                    const filterFn = (r: ValidatedRecord) => {
                      if (activeAvgTab === 'department') return r.department === (row.department || row.name);
                      if (activeAvgTab === 'location') return r.location === (row.location || row.name);
                      if (activeAvgTab === 'grade') return r.grade === (row.grade || row.name);
                      if (activeAvgTab === 'designation') return r.designation === (row.designation || row.name);
                      return true;
                    };
                    onOpenDrillDown(
                      `Salary Analysis: ${row.department || row.location || row.grade || row.designation || row.name}`,
                      `Avg Gross: ₹${row.avgGross.toLocaleString('en-IN')} | Median: ₹${row.median.toLocaleString('en-IN')}`,
                      undefined,
                      records.filter(filterFn)
                    );
                  }}
                  className="hover:bg-indigo-50/20 transition cursor-pointer"
                >
                  <td className="px-3 py-2.5 font-sans font-semibold text-slate-900">
                    {row.department || row.location || row.grade || row.designation || row.name}
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-700">₹{row.avgBasic.toLocaleString('en-IN')}</td>
                  <td className="px-3 py-2.5 text-right font-bold text-emerald-700">₹{row.avgGross.toLocaleString('en-IN')}</td>
                  <td className="px-3 py-2.5 text-right text-purple-700 font-semibold">₹{row.median.toLocaleString('en-IN')}</td>
                  <td className="px-3 py-2.5 text-right text-indigo-700">₹{row.avgNet.toLocaleString('en-IN')}</td>
                  <td className="px-3 py-2.5 text-right text-slate-900 font-bold">₹{row.avgCtc.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- 5. SALARY BAND CONFIGURATION MODAL ---------------- */}
      {isBandConfigOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Sliders className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">
                  Configure Enterprise Salary Bands
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsBandConfigOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-3">
              <p className="text-xs text-slate-500 mb-2">
                Customize salary brackets for executive analytics, histograms, and employee classification.
              </p>

              {tempBands.map((band, idx) => (
                <div key={band.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center space-x-3 text-xs">
                  <div className="flex-1">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Band Label</label>
                    <input
                      type="text"
                      value={band.label}
                      onChange={(e) => handleUpdateBandField(band.id, 'label', e.target.value)}
                      className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 font-mono"
                    />
                  </div>
                  <div className="w-28">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Min (₹)</label>
                    <input
                      type="number"
                      value={band.min}
                      onChange={(e) => handleUpdateBandField(band.id, 'min', Number(e.target.value))}
                      className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 font-mono"
                    />
                  </div>
                  <div className="w-28">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Max (₹ or blank)</label>
                    <input
                      type="number"
                      placeholder="Infinity"
                      value={band.max === null ? '' : band.max}
                      onChange={(e) => handleUpdateBandField(band.id, 'max', e.target.value === '' ? null : Number(e.target.value))}
                      className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveBand(band.id)}
                    disabled={tempBands.length <= 2}
                    className="p-2 text-rose-500 hover:text-rose-700 disabled:opacity-30 mt-4 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddBand}
                className="w-full py-2 bg-indigo-50 border border-dashed border-indigo-300 rounded-xl text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition flex items-center justify-center space-x-1"
              >
                <Plus className="w-4 h-4" />
                <span>Add Custom Salary Band</span>
              </button>
            </div>

            <div className="px-6 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => setTempBands(salaryBands)}
                className="text-slate-600 hover:text-slate-900 font-medium"
              >
                Reset Defaults
              </button>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setIsBandConfigOpen(false)}
                  className="px-3 py-1.5 bg-slate-200 text-slate-800 rounded-lg font-semibold hover:bg-slate-300 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveConfig}
                  className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition"
                >
                  Save Configuration
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
