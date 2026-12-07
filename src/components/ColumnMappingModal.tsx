import React, { useState } from 'react';
import {
  X,
  Check,
  AlertCircle,
  Save,
  RotateCcw,
  SlidersHorizontal,
  Search,
} from 'lucide-react';
import { ColumnMappingItem, MasterPayrollRow } from '../types/payroll';
import { MASTER_DATA_DICTIONARY } from '../data/dataDictionary';
import { saveColumnMappings } from '../utils/columnRecognizer';

interface ColumnMappingModalProps {
  isOpen: boolean;
  onClose: () => void;
  mappingItems: ColumnMappingItem[];
  uploadedHeaders: string[];
  onApplyMapping: (newMappings: Record<string, string>) => void;
}

export const ColumnMappingModal: React.FC<ColumnMappingModalProps> = ({
  isOpen,
  onClose,
  mappingItems,
  uploadedHeaders,
  onApplyMapping,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentMap, setCurrentMap] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    mappingItems.forEach((item) => {
      if (item.status !== 'MISSING') {
        init[item.systemFieldKey] = item.uploadedColumn;
      }
    });
    return init;
  });
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleHeaderSelect = (systemKey: string, uploadedCol: string) => {
    setCurrentMap((prev) => {
      const updated = { ...prev };
      if (!uploadedCol) {
        delete updated[systemKey];
      } else {
        updated[systemKey] = uploadedCol;
      }
      return updated;
    });
  };

  const handleSaveAndApply = () => {
    saveColumnMappings(currentMap);
    onApplyMapping(currentMap);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 800);
  };

  const term = (searchTerm || '').trim().toLowerCase();
  const filteredFields = MASTER_DATA_DICTIONARY.filter(
    (field) =>
      !term ||
      String(field.displayName || '').toLowerCase().includes(term) ||
      String(field.key || '').toLowerCase().includes(term) ||
      String(field.category || '').toLowerCase().includes(term)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Column Mapping Screen
              </h3>
              <p className="text-xs text-slate-500">
                Align columns from your uploaded register with internal payroll master fields.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200/50 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Actions Bar */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 items-center justify-between bg-white">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search field or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <span className="text-xs text-slate-500">
              {Object.keys(currentMap).length} of {MASTER_DATA_DICTIONARY.length} mapped
            </span>
            <button
              onClick={handleSaveAndApply}
              className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-lg shadow-sm transition"
            >
              {savedSuccess ? (
                <>
                  <Check className="w-4 h-4 mr-1 text-emerald-300" /> Saved!
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-1.5" /> Save Mapping for Future Uploads
                </>
              )}
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-y-auto p-4 flex-1">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">System Field (Target)</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Uploaded Register Column (Source)</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredFields.map((field) => {
                const mappedHeader = currentMap[field.key] || '';
                const isMapped = !!mappedHeader;

                return (
                  <tr key={field.key} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3">
                      <div className="font-bold text-slate-800">{field.displayName}</div>
                      <div className="font-mono text-[10px] text-slate-400">{field.key}</div>
                    </td>
                    <td className="py-2 px-3">
                      <span className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                        {field.category}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <select
                        value={mappedHeader}
                        onChange={(e) => handleHeaderSelect(field.key, e.target.value)}
                        className={`w-full text-xs border rounded-lg px-2.5 py-1.5 font-medium transition ${
                          isMapped
                            ? 'border-slate-300 bg-white text-slate-800'
                            : 'border-amber-200 bg-amber-50/40 text-slate-500'
                        }`}
                      >
                        <option value="">— Unmapped (Not Present) —</option>
                        {uploadedHeaders.map((hdr) => (
                          <option key={hdr} value={hdr}>
                            {hdr}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-3 text-center">
                      {isMapped ? (
                        <span className="inline-flex items-center text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold text-[11px]">
                          <Check className="w-3 h-3 mr-0.5" /> ✓
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full text-[10px]">
                          Optional
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span>Mappings are preserved in your browser and automatically applied to upcoming payroll files.</span>
          <button
            onClick={onClose}
            className="text-slate-600 hover:text-slate-900 font-semibold px-3 py-1.5 rounded-lg"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
