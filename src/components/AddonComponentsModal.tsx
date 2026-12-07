import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Trash2,
  CheckCircle2,
  Sparkles,
  TrendingUp,
  TrendingDown,
  X,
  Info,
  SlidersHorizontal,
  Edit2,
  Copy,
  Calendar,
  Building2,
  Users,
  Check,
  RotateCcw,
} from 'lucide-react';
import { AddonComponent, MasterPayrollRow } from '../types/payroll';
import { FINANCIAL_YEARS, getSavedAddonComponents, saveAddonComponents } from '../utils/storage';
import { useRedTheme } from '../context/RedThemeContext';

export interface AddonComponentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMonth: string;
  addonComponents: AddonComponent[];
  onSaveAddons: (addons: AddonComponent[]) => void;
  rawRows?: MasterPayrollRow[];
  onUpdateRawRows?: (updatedRows: MasterPayrollRow[]) => void;
}

const PRESET_ADDONS: Omit<AddonComponent, 'id'>[] = [
  {
    name: 'Festival / Diwali Bonus',
    columnKey: 'FESTIVAL_BONUS',
    type: 'EARNING',
    affectsGross: true,
    affectsEpfWages: false,
    affectsEsiWages: false,
    isTaxable: true,
    isActive: true,
    defaultAmount: 2500,
    scope: 'ALL',
    description: 'Festive ex-gratia bonus for this calendar month',
  },
  {
    name: 'Special / Performance Incentive',
    columnKey: 'PERFORMANCE_INCENTIVE',
    type: 'EARNING',
    affectsGross: true,
    affectsEpfWages: false,
    affectsEsiWages: false,
    isTaxable: true,
    isActive: true,
    defaultAmount: 1500,
    scope: 'ALL',
    description: 'Discretionary monthly performance or target delivery incentive',
  },
  {
    name: 'Shift / Night Allowance',
    columnKey: 'SHIFT_ALLOWANCE',
    type: 'EARNING',
    affectsGross: true,
    affectsEpfWages: false,
    affectsEsiWages: true,
    isTaxable: true,
    isActive: true,
    defaultAmount: 1200,
    scope: 'ALL',
    description: 'Rotational or night shift compensation allowance',
  },
  {
    name: 'Project Milestone Bonus',
    columnKey: 'PROJECT_MILESTONE',
    type: 'EARNING',
    affectsGross: true,
    affectsEpfWages: false,
    affectsEsiWages: false,
    isTaxable: true,
    isActive: true,
    defaultAmount: 3000,
    scope: 'ALL',
    description: 'Ad-hoc project delivery milestone payout',
  },
  {
    name: 'Salary Advance Recovery',
    columnKey: 'ADVANCE_RECOVERY',
    type: 'DEDUCTION',
    affectsGross: false,
    affectsEpfWages: false,
    affectsEsiWages: false,
    isTaxable: false,
    isActive: true,
    defaultAmount: 1000,
    scope: 'ALL',
    description: 'Installment recovery for salary advances disbursed',
  },
  {
    name: 'Staff Loan EMI Recovery',
    columnKey: 'LOAN_EMI_DED',
    type: 'DEDUCTION',
    affectsGross: false,
    affectsEpfWages: false,
    affectsEsiWages: false,
    isTaxable: false,
    isActive: true,
    defaultAmount: 1500,
    scope: 'ALL',
    description: 'Monthly repayment recovery for staff personal loans',
  },
  {
    name: 'Canteen & Food Deduction',
    columnKey: 'CANTEEN_DED',
    type: 'DEDUCTION',
    affectsGross: false,
    affectsEpfWages: false,
    affectsEsiWages: false,
    isTaxable: false,
    isActive: true,
    defaultAmount: 450,
    scope: 'ALL',
    description: 'Cafeteria or meal voucher payroll deduction for the month',
  },
  {
    name: 'Staff Welfare Fund',
    columnKey: 'WELFARE_FUND_DED',
    type: 'DEDUCTION',
    affectsGross: false,
    affectsEpfWages: false,
    affectsEsiWages: false,
    isTaxable: false,
    isActive: true,
    defaultAmount: 100,
    scope: 'ALL',
    description: 'Monthly contribution to employee recreational or welfare fund',
  },
];

export const AddonComponentsModal: React.FC<AddonComponentsModalProps> = ({
  isOpen,
  onClose,
  currentMonth,
  addonComponents,
  onSaveAddons,
  rawRows = [],
  onUpdateRawRows,
}) => {
  const { isDarkMode } = useRedTheme();
  // Target month state inside modal (allows configuring current or future/past months)
  const [targetMonth, setTargetMonth] = useState<string>(currentMonth);
  const [addons, setAddons] = useState<AddonComponent[]>(addonComponents);

  // Form states for creating / editing
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Form input fields
  const [name, setName] = useState('');
  const [columnKey, setColumnKey] = useState('');
  const [type, setType] = useState<'EARNING' | 'DEDUCTION'>('EARNING');
  const [affectsGross, setAffectsGross] = useState(true);
  const [affectsEpfWages, setAffectsEpfWages] = useState(false);
  const [affectsEsiWages, setAffectsEsiWages] = useState(false);
  const [isTaxable, setIsTaxable] = useState(true);
  const [defaultAmount, setDefaultAmount] = useState<string>('');
  const [scope, setScope] = useState<'ALL' | 'DEPARTMENT'>('ALL');
  const [department, setDepartment] = useState<string>('');
  const [description, setDescription] = useState('');

  // Copy-from-month state
  const [showCopyDropdown, setShowCopyDropdown] = useState(false);
  const [sourceCopyMonth, setSourceCopyMonth] = useState<string>('');

  // Keep internal targetMonth synchronized when prop currentMonth updates
  useEffect(() => {
    setTargetMonth(currentMonth);
    const saved = getSavedAddonComponents(currentMonth);
    setAddons(saved.length > 0 ? saved : addonComponents);
  }, [currentMonth, isOpen]);

  // When user switches targetMonth inside modal, load that specific month's components
  const handleTargetMonthChange = (newMonth: string) => {
    setTargetMonth(newMonth);
    const monthAddons = getSavedAddonComponents(newMonth);
    setAddons(monthAddons);
    setSuccessToast(`Loaded components for ${newMonth}`);
    setTimeout(() => setSuccessToast(null), 2500);
  };

  // Derive department list from current loaded rows
  const departments = useMemo(() => {
    const set = new Set<string>();
    rawRows.forEach((r) => {
      const d = r.Department || r.department || r.DEPT || '';
      if (d) set.add(String(d).trim());
    });
    return Array.from(set).sort();
  }, [rawRows]);

  // All available months list from FINANCIAL_YEARS
  const allMonths = useMemo(() => {
    const list: string[] = [];
    FINANCIAL_YEARS.forEach((fy) => {
      fy.months.forEach((m) => list.push(m));
    });
    return list;
  }, []);

  if (!isOpen) return null;

  const handleNameChange = (val: string) => {
    setName(val);
    if (!columnKey || columnKey === name.toUpperCase().replace(/[^A-Z0-9]/g, '_')) {
      setColumnKey(val.toUpperCase().replace(/[^A-Z0-9]/g, '_'));
    }
  };

  const handleAddPreset = (preset: Omit<AddonComponent, 'id'>) => {
    const presetNameLower = String(preset.name || '').toLowerCase();
    const exists = addons.some(
      (a) =>
        a.columnKey === preset.columnKey ||
        String(a.name || '').toLowerCase() === presetNameLower
    );
    if (exists) {
      setSuccessToast(`"${preset.name}" is already in ${targetMonth}'s list.`);
      setTimeout(() => setSuccessToast(null), 2500);
      return;
    }

    const newAddon: AddonComponent = {
      ...preset,
      id: `addon_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      monthYear: targetMonth,
    };
    const updated = [...addons, newAddon];
    setAddons(updated);
    saveAddonComponents(targetMonth, updated);
    setSuccessToast(`Added preset "${preset.name}" for ${targetMonth}`);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const startEditComponent = (addon: AddonComponent) => {
    setEditingId(addon.id);
    setName(addon.name);
    setColumnKey(addon.columnKey);
    setType(addon.type);
    setAffectsGross(addon.affectsGross);
    setAffectsEpfWages(addon.affectsEpfWages);
    setAffectsEsiWages(addon.affectsEsiWages);
    setIsTaxable(addon.isTaxable);
    setDefaultAmount(addon.defaultAmount ? String(addon.defaultAmount) : '');
    setScope(addon.scope || 'ALL');
    setDepartment(addon.department || '');
    setDescription(addon.description || '');
    setShowAddForm(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setColumnKey('');
    setType('EARNING');
    setAffectsGross(true);
    setAffectsEpfWages(false);
    setAffectsEsiWages(false);
    setIsTaxable(true);
    setDefaultAmount('');
    setScope('ALL');
    setDepartment('');
    setDescription('');
    setShowAddForm(false);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const key = (columnKey || name).toUpperCase().replace(/[^A-Z0-9]/g, '_');
    const parsedAmt = defaultAmount ? parseFloat(defaultAmount) || 0 : undefined;

    if (editingId) {
      // Update existing
      const updated = addons.map((a) =>
        a.id === editingId
          ? {
              ...a,
              name: name.trim(),
              columnKey: key,
              type,
              affectsGross: type === 'EARNING' ? affectsGross : false,
              affectsEpfWages,
              affectsEsiWages,
              isTaxable,
              defaultAmount: parsedAmt,
              scope,
              department: scope === 'DEPARTMENT' ? department : undefined,
              description: description.trim() || `Monthly ${type.toLowerCase()} for ${targetMonth}`,
            }
          : a
      );
      setAddons(updated);
      saveAddonComponents(targetMonth, updated);
      setSuccessToast(`Updated component "${name}" for ${targetMonth}`);
    } else {
      // Create new
      const newAddon: AddonComponent = {
        id: `addon_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: name.trim(),
        columnKey: key,
        type,
        affectsGross: type === 'EARNING' ? affectsGross : false,
        affectsEpfWages,
        affectsEsiWages,
        isTaxable,
        isActive: true,
        monthYear: targetMonth,
        defaultAmount: parsedAmt,
        scope,
        department: scope === 'DEPARTMENT' ? department : undefined,
        description: description.trim() || `Monthly ${type.toLowerCase()} for ${targetMonth}`,
      };
      const updated = [...addons, newAddon];
      setAddons(updated);
      saveAddonComponents(targetMonth, updated);
      setSuccessToast(`Added custom component "${name}" for ${targetMonth}`);
    }

    setTimeout(() => setSuccessToast(null), 3000);
    resetForm();
  };

  const handleToggleActive = (id: string) => {
    const updated = addons.map((a) =>
      a.id === id ? { ...a, isActive: !a.isActive } : a
    );
    setAddons(updated);
    saveAddonComponents(targetMonth, updated);
  };

  const handleDelete = (id: string) => {
    const updated = addons.filter((a) => a.id !== id);
    setAddons(updated);
    saveAddonComponents(targetMonth, updated);
    setSuccessToast('Component removed from monthly list.');
    setTimeout(() => setSuccessToast(null), 2500);
  };

  const handleCopyFromMonth = (fromMonth: string) => {
    if (!fromMonth || fromMonth === targetMonth) return;
    const sourceAddons = getSavedAddonComponents(fromMonth);
    if (sourceAddons.length === 0) {
      setSuccessToast(`No components found in ${fromMonth} to copy.`);
      setTimeout(() => setSuccessToast(null), 3000);
      return;
    }

    // Merge without duplicates by columnKey
    const existingKeys = new Set(addons.map((a) => a.columnKey));
    const copied: AddonComponent[] = [];
    sourceAddons.forEach((src) => {
      if (!existingKeys.has(src.columnKey)) {
        copied.push({
          ...src,
          id: `addon_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          monthYear: targetMonth,
        });
      }
    });

    if (copied.length === 0) {
      setSuccessToast(`All components from ${fromMonth} are already present in ${targetMonth}.`);
    } else {
      const merged = [...addons, ...copied];
      setAddons(merged);
      saveAddonComponents(targetMonth, merged);
      setSuccessToast(`Copied ${copied.length} component(s) from ${fromMonth} into ${targetMonth}!`);
    }
    setShowCopyDropdown(false);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  const handleAllocateToRows = () => {
    if (!onUpdateRawRows || rawRows.length === 0) return;

    let modifiedCount = 0;
    const newRows = rawRows.map((row) => {
      const updatedRow = { ...row };
      const rowDept = String(row.Department || row.department || row.DEPT || '').trim();

      addons
        .filter((a) => a.isActive && a.defaultAmount && a.defaultAmount > 0)
        .forEach((addon) => {
          const matches =
            !addon.scope ||
            addon.scope === 'ALL' ||
            (addon.scope === 'DEPARTMENT' &&
              rowDept.toLowerCase() === String(addon.department || '').trim().toLowerCase());

          if (matches && addon.defaultAmount) {
            updatedRow[addon.columnKey] = addon.defaultAmount;
            modifiedCount += 1;
          }
        });

      return updatedRow;
    });

    onUpdateRawRows(newRows);
    setSuccessToast(
      `Allocated monthly components to ${rawRows.length} loaded records in ${targetMonth}!`
    );
    setTimeout(() => setSuccessToast(null), 4000);
  };

  const handleSaveAndApply = () => {
    saveAddonComponents(targetMonth, addons);
    onSaveAddons(addons);
    onClose();
  };

  // Stats
  const activeEarnings = addons.filter((a) => a.isActive && a.type === 'EARNING');
  const activeDeductions = addons.filter((a) => a.isActive && a.type === 'DEDUCTION');
  const sumEarningsDefault = activeEarnings.reduce((acc, a) => acc + (a.defaultAmount || 0), 0);
  const sumDeductionsDefault = activeDeductions.reduce((acc, a) => acc + (a.defaultAmount || 0), 0);

  return (
    <div
      id="addon-components-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn"
    >
      <div
        id="addon-components-modal-container"
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Top Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 rounded-xl text-white shadow-xs">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold">Monthly Salary Components Manager</h2>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Define dynamic earnings &amp; deductions that change month-to-month and persist per payroll cycle
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            {/* Month Selector in Modal */}
            <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1 text-xs">
              <Calendar className="w-3.5 h-3.5 text-indigo-400 mr-1.5 shrink-0" />
              <select
                value={targetMonth}
                onChange={(e) => handleTargetMonthChange(e.target.value)}
                className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer text-xs"
              >
                {allMonths.map((m) => (
                  <option key={m} value={m} className="bg-slate-900 text-white">
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 bg-white dark:bg-slate-900">
          {/* Notification Toast */}
          {successToast && (
            <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 px-4 py-2.5 rounded-xl text-xs flex items-center justify-between animate-fadeIn shadow-2xs">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{successToast}</span>
              </div>
              <button
                onClick={() => setSuccessToast(null)}
                className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 font-bold ml-2 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Monthly Impact Overview Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 rounded-xl p-3 flex flex-col justify-between">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Configured for {targetMonth}
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-black text-slate-900 dark:text-white">{addons.length}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  ({activeEarnings.length + activeDeductions.length} active)
                </span>
              </div>
            </div>

            <div className="bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-3 flex flex-col justify-between">
              <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Active Earnings</span>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-black text-emerald-900 dark:text-emerald-200">
                  {activeEarnings.length}
                </span>
                {sumEarningsDefault > 0 && (
                  <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                    ~+₹{sumEarningsDefault.toLocaleString('en-IN')}/emp
                  </span>
                )}
              </div>
            </div>

            <div className="bg-amber-50/60 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3 flex flex-col justify-between">
              <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wider flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Active Deductions</span>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-black text-amber-900 dark:text-amber-200">
                  {activeDeductions.length}
                </span>
                {sumDeductionsDefault > 0 && (
                  <span className="text-xs text-amber-700 dark:text-amber-400 font-semibold">
                    ~-₹{sumDeductionsDefault.toLocaleString('en-IN')}/emp
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick-Add Presets Library */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Quick-Add Presets (1-Click Addition)
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Click to add preset to {targetMonth}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESET_ADDONS.map((preset) => {
                const isAdded = addons.some((a) => a.columnKey === preset.columnKey);
                return (
                  <button
                    key={preset.columnKey}
                    disabled={isAdded}
                    onClick={() => handleAddPreset(preset)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                      isAdded
                        ? 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                        : preset.type === 'EARNING'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 cursor-pointer shadow-2xs'
                        : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 cursor-pointer shadow-2xs'
                    }`}
                  >
                    {preset.type === 'EARNING' ? (
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    )}
                    <span>{preset.name}</span>
                    {isAdded ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 ml-1" />
                    ) : (
                      <Plus className="w-3.5 h-3.5 ml-1 opacity-60" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toolbar: Create Custom Component & Copy From Month */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Components List ({addons.length})
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                persists for {targetMonth}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Copy From Another Month Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowCopyDropdown(!showCopyDropdown)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 transition-colors cursor-pointer shadow-2xs"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>Copy From Month...</span>
                </button>

                {showCopyDropdown && (
                  <div className="absolute right-0 mt-1 w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-2 z-20 animate-fadeIn text-xs">
                    <div className="font-bold text-slate-800 dark:text-slate-200 px-2 py-1 text-[11px] uppercase border-b border-slate-100 dark:border-slate-700">
                      Copy components into {targetMonth}
                    </div>
                    <div className="max-h-48 overflow-y-auto py-1">
                      {allMonths
                        .filter((m) => m !== targetMonth)
                        .map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => handleCopyFromMonth(m)}
                            className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-700 dark:hover:text-indigo-300 transition flex items-center justify-between cursor-pointer text-slate-700 dark:text-slate-200"
                          >
                            <span>{m}</span>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500">
                              {getSavedAddonComponents(m).length} items
                            </span>
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Create Custom Component Button */}
              <button
                type="button"
                onClick={() => {
                  if (showAddForm) resetForm();
                  else {
                    resetForm();
                    setShowAddForm(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3.5 py-1.5 rounded-lg transition-colors shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showAddForm ? 'Close Form' : 'New Component'}</span>
              </button>
            </div>
          </div>

          {/* Add / Edit Form */}
          {showAddForm && (
            <form
              onSubmit={handleSubmitForm}
              className="p-5 bg-indigo-50/40 border border-indigo-200 rounded-2xl space-y-4 animate-fadeIn"
            >
              <div className="flex items-center justify-between pb-2 border-b border-indigo-100">
                <h4 className="text-xs font-bold text-slate-900 uppercase flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{editingId ? 'Edit Monthly Component' : 'Define New Monthly Component'}</span>
                </h4>
                <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-100/60 px-2 py-0.5 rounded-md">
                  Target Month: {targetMonth}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Component Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Relocation Assistance Allowance"
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Column Key (in Excel Register)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. RELOCATION_ALLOWANCE"
                    value={columnKey}
                    onChange={(e) => setColumnKey(e.target.value.toUpperCase())}
                    className="w-full text-xs font-mono px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Type *
                  </label>
                  <select
                    value={type}
                    onChange={(e) => {
                      const t = e.target.value as 'EARNING' | 'DEDUCTION';
                      setType(t);
                      if (t === 'DEDUCTION') setAffectsGross(false);
                    }}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="EARNING">Earning (+ Adds to Gross)</option>
                    <option value="DEDUCTION">Deduction (- Debits Net)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Default Amount (₹ / employee)
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-2 text-slate-400 text-xs">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="50"
                      placeholder="e.g. 2500 (optional)"
                      value={defaultAmount}
                      onChange={(e) => setDefaultAmount(e.target.value)}
                      className="w-full text-xs pl-6 pr-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Applicable Scope
                  </label>
                  <select
                    value={scope}
                    onChange={(e) => setScope(e.target.value as 'ALL' | 'DEPARTMENT')}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="ALL">All Employees</option>
                    <option value="DEPARTMENT">Specific Department</option>
                  </select>
                </div>
              </div>

              {scope === 'DEPARTMENT' && (
                <div className="animate-fadeIn">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Select Target Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="">-- Choose Department --</option>
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Purpose / Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Approved incentive for Q3 milestones"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Statutory Calculation Rules */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2">
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                  Statutory &amp; Wage Calculation Integration
                </span>
                <div className="flex flex-wrap gap-4 text-xs">
                  {type === 'EARNING' && (
                    <label className="flex items-center gap-2 cursor-pointer text-slate-800 font-semibold">
                      <input
                        type="checkbox"
                        checked={affectsGross}
                        onChange={(e) => setAffectsGross(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>Adds to Gross Salary</span>
                    </label>
                  )}
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={affectsEpfWages}
                      onChange={(e) => setAffectsEpfWages(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Forms part of EPF Basic Wages (12%)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={affectsEsiWages}
                      onChange={(e) => setAffectsEsiWages(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Forms part of ESI Gross Wages</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={isTaxable}
                      onChange={(e) => setIsTaxable(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Taxable under TDS (Sec 192)</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{editingId ? 'Save Changes' : 'Add to List'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Dynamic Components List */}
          {addons.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 text-xs">
              <SlidersHorizontal className="w-8 h-8 mx-auto text-slate-400 dark:text-slate-500 mb-2 opacity-60" />
              <div className="font-semibold text-slate-700 dark:text-slate-300">No add-on components defined for {targetMonth}</div>
              <p className="text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                Click any of the quick presets above or click "New Component" to add variable bonus, incentive, or deduction components.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {addons.map((addon) => (
                <div
                  key={addon.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border transition-all gap-3 ${
                    addon.isActive
                      ? addon.type === 'EARNING'
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
                        : 'bg-amber-50/40 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                        addon.type === 'EARNING'
                          ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300'
                          : 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {addon.type === 'EARNING' ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">{addon.name}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-md">
                          {addon.columnKey}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            addon.type === 'EARNING'
                              ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                              : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
                          }`}
                        >
                          {addon.type === 'EARNING' ? '+ EARNING' : '- DEDUCTION'}
                        </span>
                        {addon.defaultAmount !== undefined && addon.defaultAmount > 0 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60">
                            ₹{addon.defaultAmount.toLocaleString('en-IN')}{' '}
                            {addon.scope === 'DEPARTMENT' && addon.department
                              ? `(${addon.department})`
                              : '(All Staff)'}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-1.5">
                        <span>{addon.description || 'Monthly custom component'}</span>
                        {addon.affectsGross && (
                          <span className="px-1.5 py-0.2 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 rounded font-medium text-[10px]">
                            Adds to Gross
                          </span>
                        )}
                        {addon.affectsEpfWages && (
                          <span className="px-1.5 py-0.2 bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 rounded font-medium text-[10px]">
                            EPF Wage
                          </span>
                        )}
                        {addon.affectsEsiWages && (
                          <span className="px-1.5 py-0.2 bg-purple-100 dark:bg-purple-950/70 text-purple-800 dark:text-purple-300 rounded font-medium text-[10px]">
                            ESI Wage
                          </span>
                        )}
                        {addon.isTaxable && (
                          <span className="px-1.5 py-0.2 bg-cyan-100 dark:bg-cyan-950/70 text-cyan-800 dark:text-cyan-300 rounded font-medium text-[10px]">
                            Taxable
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditComponent(addon)}
                      title="Edit component"
                      className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(addon.id)}
                      className={`text-xs px-2.5 py-1 rounded-lg font-semibold border transition-colors cursor-pointer ${
                        addon.isActive
                          ? 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-700/80 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-900/60'
                          : 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {addon.isActive ? 'Active' : 'Disabled'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(addon.id)}
                      title="Delete component"
                      className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal Bottom Footer */}
        <div className="bg-slate-50 dark:bg-slate-900/90 border-t border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {rawRows.length > 0 && onUpdateRawRows && (
              <button
                type="button"
                onClick={handleAllocateToRows}
                title="Populate default amounts into currently loaded register rows"
                className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800/80 transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Allocate to Loaded Employees ({rawRows.length})</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-center">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveAndApply}
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Apply &amp; Re-calculate {targetMonth}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
