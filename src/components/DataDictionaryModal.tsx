import React, { useState } from 'react';
import {
  X,
  Search,
  BookOpen,
  Filter,
  CheckCircle,
} from 'lucide-react';
import { MASTER_DATA_DICTIONARY } from '../data/dataDictionary';

interface DataDictionaryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DataDictionaryModal: React.FC<DataDictionaryModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  if (!isOpen) return null;

  const categories = [
    'ALL',
    'Employee Master',
    'Attendance',
    'Regular Earnings',
    'Arrears Earnings',
    'Deductions',
  ];

  const filtered = MASTER_DATA_DICTIONARY.filter((field) => {
    if (selectedCategory !== 'ALL' && field.category !== selectedCategory) return false;
    const term = (searchTerm || '').trim().toLowerCase();
    if (!term) return true;
    return (
      String(field.displayName || '').toLowerCase().includes(term) ||
      String(field.key || '').toLowerCase().includes(term) ||
      String(field.description || '').toLowerCase().includes(term) ||
      (Boolean(field.statutoryRole) && String(field.statutoryRole).toLowerCase().includes(term))
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Master Payroll Register Data Dictionary
              </h3>
              <p className="text-xs text-slate-500">
                Specification of all master input columns, aliases, and statutory roles.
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

        {/* Filter Bar */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 items-center justify-between bg-white">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search column, key, statutory role..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center space-x-2 text-xs w-full sm:w-auto justify-end">
            <span className="text-slate-500">Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium bg-slate-50"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'ALL' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-y-auto p-4 flex-1">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Column Name / Field</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3">Statutory Compliance Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((f) => (
                <tr key={f.key} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-900">{f.displayName}</div>
                    <div className="font-mono text-[10px] text-slate-400">{f.key}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                      {f.category}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">{f.description}</td>
                  <td className="py-2.5 px-3">
                    {f.statutoryRole ? (
                      <span className="text-indigo-800 font-semibold bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded text-[11px] inline-block">
                        {f.statutoryRole}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[10px]">Master / Audit</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span>{filtered.length} columns displayed in dictionary</span>
          <button
            onClick={onClose}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-1.5 rounded-lg"
          >
            Close Dictionary
          </button>
        </div>
      </div>
    </div>
  );
};
