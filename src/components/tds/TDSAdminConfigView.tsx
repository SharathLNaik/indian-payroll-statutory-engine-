import React, { useState } from 'react';
import {
  Sliders,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Info,
  Calendar,
} from 'lucide-react';
import {
  ALL_DEFAULT_CONFIGS,
  DEFAULT_NEW_REGIME_CONFIG_2026_27,
  DEFAULT_NEW_REGIME_CONFIG_2024_25,
  DEFAULT_OLD_REGIME_CONFIG,
  TDSRegimeConfig,
  TaxSlab,
} from '../../services/tdsCalculationService';

interface TDSAdminConfigViewProps {
  currentConfig: TDSRegimeConfig;
  onConfigChanged: (newConfig: TDSRegimeConfig) => void;
}

export const TDSAdminConfigView: React.FC<TDSAdminConfigViewProps> = ({
  currentConfig,
  onConfigChanged,
}) => {
  const [selectedFy, setSelectedFy] = useState<string>('2026-27');
  const [selectedRegime, setSelectedRegime] = useState<'NEW' | 'OLD'>(currentConfig.regime);
  const [config, setConfig] = useState<TDSRegimeConfig>(JSON.parse(JSON.stringify(currentConfig)));
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Switch presets
  const handleSelectPreset = (fy: string, reg: 'NEW' | 'OLD') => {
    setSelectedFy(fy);
    setSelectedRegime(reg);
    let target: TDSRegimeConfig;
    if (reg === 'OLD') {
      target = DEFAULT_OLD_REGIME_CONFIG;
    } else if (fy === '2024-25' || fy === '2025-26') {
      target = DEFAULT_NEW_REGIME_CONFIG_2024_25;
    } else {
      target = DEFAULT_NEW_REGIME_CONFIG_2026_27;
    }
    setConfig(JSON.parse(JSON.stringify(target)));
  };

  const handleUpdateSlab = (index: number, field: keyof TaxSlab, value: any) => {
    const updatedSlabs = [...config.slabs];
    updatedSlabs[index] = {
      ...updatedSlabs[index],
      [field]: value === '' || value === null ? null : Number(value),
    };
    setConfig({ ...config, slabs: updatedSlabs });
  };

  const handleAddSlab = () => {
    const lastSlab = config.slabs[config.slabs.length - 1];
    const newMin = lastSlab ? (lastSlab.maxIncome !== null ? lastSlab.maxIncome : lastSlab.minIncome + 400000) : 0;
    const newSlabs: TaxSlab[] = [
      ...config.slabs,
      { minIncome: newMin, maxIncome: null, ratePercent: 30 },
    ];
    setConfig({ ...config, slabs: newSlabs });
  };

  const handleRemoveSlab = (index: number) => {
    if (config.slabs.length <= 1) return;
    const newSlabs = config.slabs.filter((_, i) => i !== index);
    setConfig({ ...config, slabs: newSlabs });
  };

  const handleSave = async () => {
    try {
      // Send to server API if live
      await fetch('/api/tds/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
    } catch {
      // Client-side fallback
    }

    onConfigChanged(config);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleRestoreDefaults = () => {
    handleSelectPreset(selectedFy, selectedRegime);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center space-x-2">
            <Sliders className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              Tax Slabs & Statutory Configuration Master Table
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Configure regime-specific tax slab thresholds, marginal rates, standard deductions, Section 87A rebates, and Health & Education Cess percentages without hardcoded limits.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleRestoreDefaults}
            className="px-3 py-2 text-xs font-semibold text-slate-600 border border-slate-300 hover:bg-slate-50 rounded-lg flex items-center transition"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Restore Defaults
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center shadow-xs transition"
          >
            <Save className="w-3.5 h-3.5 mr-1.5" />
            Save Configuration
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold flex items-center animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-600" />
          Configuration updated successfully! Section 192 TDS engine recalculated automatically.
        </div>
      )}

      {/* Preset Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1.5">
            Financial Year Preset:
          </label>
          <div className="grid grid-cols-3 gap-2">
            {['2026-27', '2025-26', '2024-25'].map((fy) => (
              <button
                key={fy}
                type="button"
                onClick={() => handleSelectPreset(fy, selectedRegime)}
                className={`py-2 px-3 text-xs font-bold rounded-lg border transition ${
                  selectedFy === fy
                    ? 'bg-indigo-50 border-indigo-600 text-indigo-900 ring-1 ring-indigo-600'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                FY {fy}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1.5">
            Regime Category:
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleSelectPreset(selectedFy, 'NEW')}
              className={`py-2 px-3 text-xs font-bold rounded-lg border transition ${
                selectedRegime === 'NEW'
                  ? 'bg-emerald-50 border-emerald-600 text-emerald-900 ring-1 ring-emerald-600'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              New Regime (Sec 115BAC)
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset(selectedFy, 'OLD')}
              className={`py-2 px-3 text-xs font-bold rounded-lg border transition ${
                selectedRegime === 'OLD'
                  ? 'bg-amber-50 border-amber-600 text-amber-900 ring-1 ring-amber-600'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Old Tax Regime
            </button>
          </div>
        </div>
      </div>

      {/* Global Statutory Variables Form */}
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-4">
        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
          Statutory Parameters & Deduction Limits
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Standard Deduction (₹):
            </label>
            <input
              type="number"
              value={config.standardDeduction}
              onChange={(e) => setConfig({ ...config, standardDeduction: Number(e.target.value) })}
              className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-900 bg-white"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Section 87A Rebate Threshold (₹):
            </label>
            <input
              type="number"
              value={config.rebateLimit87A}
              onChange={(e) => setConfig({ ...config, rebateLimit87A: Number(e.target.value) })}
              className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-900 bg-white"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Basic Exemption Limit (₹):
            </label>
            <input
              type="number"
              value={config.basicExemptionLimit}
              onChange={(e) => setConfig({ ...config, basicExemptionLimit: Number(e.target.value) })}
              className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-900 bg-white"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Health & Edu Cess Rate (%):
            </label>
            <input
              type="number"
              step="0.1"
              value={config.cessRatePercent}
              onChange={(e) => setConfig({ ...config, cessRatePercent: Number(e.target.value) })}
              className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-900 bg-white"
            />
          </div>
        </div>
      </div>

      {/* Slabs Master Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Marginal Tax Slabs Breakdown ({config.slabs.length} slabs configured)
          </h4>
          <button
            type="button"
            onClick={handleAddSlab}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Add Slab
          </button>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Slab #</th>
                <th className="py-2.5 px-3">Min Income (₹)</th>
                <th className="py-2.5 px-3">Max Income (₹)</th>
                <th className="py-2.5 px-3 text-right">Tax Rate (%)</th>
                <th className="py-2.5 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {config.slabs.map((slab, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="py-2 px-3 font-sans font-bold text-slate-600">Slab {idx + 1}</td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      value={slab.minIncome}
                      onChange={(e) => handleUpdateSlab(idx, 'minIncome', e.target.value)}
                      className="w-full max-w-[150px] p-1.5 border border-slate-200 rounded bg-white"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      value={slab.maxIncome === null ? '' : slab.maxIncome}
                      placeholder="No Limit (Above)"
                      onChange={(e) => handleUpdateSlab(idx, 'maxIncome', e.target.value)}
                      className="w-full max-w-[150px] p-1.5 border border-slate-200 rounded bg-white"
                    />
                  </td>
                  <td className="py-2 px-3 text-right">
                    <div className="inline-flex items-center">
                      <input
                        type="number"
                        min="0"
                        max="50"
                        value={slab.ratePercent}
                        onChange={(e) => handleUpdateSlab(idx, 'ratePercent', e.target.value)}
                        className="w-16 p-1.5 border border-slate-200 rounded bg-white text-right font-bold"
                      />
                      <span className="ml-1 text-slate-500 font-sans">%</span>
                    </div>
                  </td>
                  <td className="py-2 px-3 text-center">
                    <button
                      type="button"
                      disabled={config.slabs.length <= 1}
                      onClick={() => handleRemoveSlab(idx)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-xl text-xs text-indigo-900 flex items-start space-x-3">
        <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
        <div>
          <div className="font-bold">Dynamic Marginal Calculation Guarantee:</div>
          <div className="text-[11px] text-indigo-800 mt-0.5">
            When you adjust slabs or standard deductions here, the Section 192 Monthly TDS calculation engine recalculates both Fixed and Variable Pay TDS instantly. The variable pay increment is guaranteed to tax at the marginal rate determined by these slabs.
          </div>
        </div>
      </div>
    </div>
  );
};
