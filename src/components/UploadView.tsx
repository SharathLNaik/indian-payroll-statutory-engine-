import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  SlidersHorizontal,
  RotateCcw,
  Eye,
  FileCheck,
  Layers,
  HelpCircle,
  Download,
  ClipboardPaste,
  Sparkles,
  ArrowRight,
  Plus,
  Calendar,
  ChevronDown,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { ColumnMappingItem, MasterPayrollRow } from '../types/payroll';
import { normalizeUploadedPayrollRows, recognizeColumns } from '../utils/columnRecognizer';
import { ModuleExportDropdown } from './ModuleExportDropdown';
import { FINANCIAL_YEARS } from '../utils/storage';

interface UploadViewProps {
  onDataLoaded: (rawRows: MasterPayrollRow[], rawHeaders: string[]) => void;
  onOpenMapping: () => void;
  onLoadSample: () => void;
  onDownloadTemplate: () => void;
  mappingItems: ColumnMappingItem[];
  mappedCount: number;
  totalFields: number;
  hasUnmappedRequired: boolean;
  rawRowsCount: number;
  rawRowsPreview: MasterPayrollRow[];
  currentMonth: string;
  onMonthChange?: (month: string) => void;
  onOpenAddonModal?: () => void;
  addonComponentsCount?: number;
}

export const UploadView: React.FC<UploadViewProps> = ({
  onDataLoaded,
  onOpenMapping,
  onLoadSample,
  onDownloadTemplate,
  mappingItems,
  mappedCount,
  totalFields,
  hasUnmappedRequired,
  rawRowsCount,
  rawRowsPreview,
  currentMonth,
  onMonthChange,
  onOpenAddonModal,
  addonComponentsCount = 0,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccessInfo, setUploadSuccessInfo] = useState<{
    fileName: string;
    count: number;
    sampleNames: string[];
    totalGross?: number;
  } | null>(null);
  const [showLayer1Raw, setShowLayer1Raw] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processWorksheet = (worksheet: XLSX.WorkSheet, sourceName: string) => {
    // Convert sheet to 2D array of rows (header: 1)
    const rawAoA = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1, defval: '' });
    if (!rawAoA || rawAoA.length === 0) {
      throw new Error('The uploaded file appears to be empty or contains no tabular rows.');
    }

    // Smart Header Row Detection: scan first 20 rows to find row with highest match score
    let headerRowIndex = 0;
    let maxScore = -1;

    for (let r = 0; r < Math.min(rawAoA.length, 20); r++) {
      const row = rawAoA[r];
      if (!Array.isArray(row)) continue;

      let score = 0;
      const nonEmpties = row.filter((c) => String(c).trim() !== '');
      if (nonEmpties.length === 0) continue;

      for (const cell of row) {
        const str = String(cell || '').trim().toLowerCase();
        if (
          str.includes('name') ||
          str.includes('code') ||
          str.includes('emp') ||
          str.includes('salary') ||
          str.includes('basic') ||
          str.includes('gross') ||
          str.includes('net') ||
          str.includes('dept') ||
          str.includes('department') ||
          str.includes('pf') ||
          str.includes('pt') ||
          str.includes('tds') ||
          str.includes('pan') ||
          str.includes('uan') ||
          str.includes('bank') ||
          str.includes('pay') ||
          str.includes('deduction')
        ) {
          score += 4;
        } else if (str.length > 0 && isNaN(Number(str))) {
          score += 1;
        }
      }

      if (score > maxScore && nonEmpties.length >= 2) {
        maxScore = score;
        headerRowIndex = r;
      }
    }

    const headerRow = rawAoA[headerRowIndex] || [];
    const headers = headerRow.map((h, i) => String(h).trim() || `Column_${i + 1}`);

    // Parse data rows below header row
    const parsedRows: Record<string, any>[] = [];
    for (let r = headerRowIndex + 1; r < rawAoA.length; r++) {
      const rowCells = rawAoA[r];
      if (!Array.isArray(rowCells)) continue;
      const nonEmpties = rowCells.filter((c) => String(c).trim() !== '');
      if (nonEmpties.length === 0) continue; // skip blank rows

      const rowObj: Record<string, any> = {};
      let hasContent = false;
      headers.forEach((h, colIdx) => {
        const val = rowCells[colIdx] !== undefined ? rowCells[colIdx] : '';
        rowObj[h] = val;
        if (String(val).trim() !== '') hasContent = true;
      });

      // Skip total/summary rows
      const firstFewVals = Object.values(rowObj).slice(0, 4).map((v) => String(v).trim().toLowerCase());
      const isTotalRow = firstFewVals.some(
        (v) =>
          v === 'total' ||
          v.startsWith('total ') ||
          v === 'grand total' ||
          v.startsWith('grand total') ||
          v === 'summary'
      );

      if (hasContent && !isTotalRow) {
        parsedRows.push(rowObj);
      }
    }

    if (parsedRows.length === 0) {
      throw new Error('No employee rows found below the detected header row.');
    }

    // Normalize rows so standard keys (Employee_Name, Employee_Code, etc.) are guaranteed
    const { normalizedRows, headers: detectedHeaders } = normalizeUploadedPayrollRows(parsedRows);

    const totalGross = normalizedRows.reduce(
      (acc, r) => acc + (Number(r.Gross_Salary) || 0),
      0
    );

    setUploadSuccessInfo({
      fileName: sourceName,
      count: normalizedRows.length,
      sampleNames: normalizedRows.slice(0, 5).map((r) => r.Employee_Name),
      totalGross,
    });

    onDataLoaded(normalizedRows, detectedHeaders);
  };

  const handleFile = async (file: File) => {
    setUploadError(null);
    setUploadSuccessInfo(null);
    setIsProcessing(true);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { cellDates: true, raw: false });

      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        throw new Error('The workbook contains no sheets.');
      }

      // Pick best sheet (skip empty/cover sheets if possible)
      let targetSheetName = workbook.SheetNames[0];
      for (const name of workbook.SheetNames) {
        const lower = name.toLowerCase();
        if (
          lower.includes('salary') ||
          lower.includes('payroll') ||
          lower.includes('register') ||
          lower.includes('master') ||
          lower.includes('sheet1')
        ) {
          targetSheetName = name;
          break;
        }
      }

      const worksheet = workbook.Sheets[targetSheetName];
      if (!worksheet) {
        throw new Error(`The sheet "${targetSheetName}" could not be read or is empty.`);
      }

      processWorksheet(worksheet, file.name);
    } catch (err: any) {
      console.error('File parsing error', err);
      setUploadError(
        err.message ||
          'Failed to read file. Please ensure it is a valid Excel (.xlsx, .xls) or CSV file.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePasteSubmit = () => {
    if (!pastedText.trim()) return;
    setUploadError(null);
    setUploadSuccessInfo(null);

    try {
      // Parse CSV / TSV text using XLSX
      const workbook = XLSX.read(pastedText, { type: 'string', raw: false });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      if (!worksheet) throw new Error('Could not parse pasted tabular text.');

      processWorksheet(worksheet, 'Pasted_Data.tsv');
      setShowPasteModal(false);
      setPastedText('');
    } catch (err: any) {
      setUploadError(err.message || 'Failed to parse pasted text. Please verify tabular format.');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Target Payroll Period / Month Selection Card (Step 1) */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-md border border-indigo-800/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-rose-600 via-red-600 to-indigo-600 flex items-center justify-center shrink-0 text-white shadow-md border border-white/20 mt-0.5">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[11px] uppercase tracking-wider font-extrabold text-indigo-300">
                  Step 1: Select Payroll Period
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-bold">
                  Active Cycle
                </span>
              </div>
              <h2 className="text-lg font-black tracking-tight text-white mt-0.5">
                Target Month: {currentMonth}
              </h2>
              <p className="text-xs text-slate-300 mt-1 max-w-xl">
                Choose the payroll cycle you are uploading the employee register for. Data and compliance calculations are isolated per month.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <div className="relative">
              <select
                aria-label="Select Target Payroll Month"
                value={currentMonth}
                onChange={(e) => onMonthChange && onMonthChange(e.target.value)}
                className="w-full sm:w-auto appearance-none bg-slate-800/90 hover:bg-slate-800 border-2 border-indigo-400 hover:border-indigo-300 text-white font-bold text-xs sm:text-sm py-2.5 pl-4 pr-10 rounded-xl shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-300 transition"
              >
                {FINANCIAL_YEARS.map((fy) => (
                  <optgroup key={fy.label} label={fy.label} className="bg-slate-900 text-indigo-300 font-bold">
                    {fy.months.map((m) => (
                      <option key={m} value={m} className="bg-slate-900 text-white font-medium">
                        {m}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-indigo-300">
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>

            <button
              type="button"
              onClick={onLoadSample}
              className="flex items-center justify-center text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2.5 rounded-xl shadow-xs transition cursor-pointer border border-indigo-400/30"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              <span>Load Sample ({currentMonth})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Instructions & Layer Architecture Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 text-indigo-600 mt-0.5">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Master Payroll Register Input & 3-Layer Architecture
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-3xl">
                Your uploaded register is treated as the <strong>primary master input</strong> (Layer 1).
                The system automatically derives statutory PF, ESI, PT, and TDS reports (Layer 3)
                without modifying or overwriting your source file.
              </p>
            </div>
          </div>

          {/* Quick Buttons & Dropdown */}
          <div className="flex flex-wrap items-center gap-2">
            {onOpenAddonModal && (
              <button
                type="button"
                onClick={onOpenAddonModal}
                className="flex items-center text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 px-3.5 py-2 rounded-lg shadow-2xs transition cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
                <span>Monthly Components</span>
                {addonComponentsCount > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                    {addonComponentsCount}
                  </span>
                )}
              </button>
            )}

            <button
              onClick={onLoadSample}
              className="flex items-center text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-lg shadow-sm transition"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              Load Sample ({currentMonth})
            </button>

            {/* Dropdown Button for Templates & Input Downloads */}
            <ModuleExportDropdown
              label="Templates & Input Formats"
              variant="outline"
              options={[
                {
                  label: 'Blank 48-Column Payroll Master Template',
                  sublabel: 'Official structure with Employee Master, Earnings & Deductions',
                  formatBadge: '.xlsx',
                  isHighlight: true,
                  onClick: onDownloadTemplate,
                },
                {
                  label: 'Load Realistic 25-Employee Master Register',
                  sublabel: `Instantly populates all 48 columns for ${currentMonth} live testing`,
                  formatBadge: 'DEMO',
                  onClick: onLoadSample,
                },
                {
                  label: 'Configure Column Mappings',
                  sublabel: 'Map non-standard client register column names to system dictionary',
                  formatBadge: 'MAP',
                  onClick: onOpenMapping,
                },
              ]}
            />
          </div>
        </div>

        {/* The 3 Layers Status Indicator */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-100 text-xs">
          <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg flex items-center justify-between">
            <div>
              <span className="font-bold text-slate-800 block">Layer 1: Original Input</span>
              <span className="text-slate-500 text-[11px]">
                {rawRowsCount > 0 ? `${rawRowsCount} records loaded verbatim` : 'Awaiting upload'}
              </span>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                rawRowsCount > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {rawRowsCount > 0 ? 'LOCKED & PRESERVED' : 'PENDING'}
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg flex items-center justify-between">
            <div>
              <span className="font-bold text-slate-800 block">Layer 2: Validated Data</span>
              <span className="text-slate-500 text-[11px]">Arithmetic & identity normalized</span>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                rawRowsCount > 0 ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {rawRowsCount > 0 ? 'READY' : 'PENDING'}
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg flex items-center justify-between">
            <div>
              <span className="font-bold text-slate-800 block">Layer 3: Generated Reports</span>
              <span className="text-slate-500 text-[11px]">PF, ESI, PT, TDS & ECR</span>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                rawRowsCount > 0 ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {rawRowsCount > 0 ? 'CALCULATED' : 'PENDING'}
            </span>
          </div>
        </div>
      </div>

      {/* Upload Drag & Drop Area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`bg-white rounded-2xl border-2 border-dashed transition-all p-8 text-center ${
          isDragging
            ? 'border-indigo-600 bg-indigo-50/50 scale-[1.005]'
            : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50/40'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleFile(e.target.files[0]);
              // Reset input value so re-uploading same file name fires onChange
              e.target.value = '';
            }
          }}
        />

        <div className="max-w-md mx-auto flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-3 shadow-inner">
            <UploadCloud className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            {isProcessing ? 'Processing Master Register...' : 'Upload Monthly Payroll Register'}
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Drag and drop your Excel (.xlsx, .xls) or CSV file here, or use the buttons below.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-sm transition flex items-center space-x-1.5 cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Browse Computer File</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowPasteModal(true);
              }}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 font-semibold text-xs py-2.5 px-3.5 rounded-xl transition flex items-center space-x-1.5 cursor-pointer"
            >
              <ClipboardPaste className="w-4 h-4 text-slate-500" />
              <span>Paste Clipboard Table</span>
            </button>
          </div>

          <div className="flex items-center space-x-2 mt-4 text-[11px] text-slate-400">
            <span>Supports standard 48+ column payroll register format</span>
            <span>•</span>
            <span>Up to 50,000 employees</span>
          </div>
        </div>
      </div>

      {/* Upload Success Banner */}
      {uploadSuccessInfo && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-4 rounded-xl flex items-start space-x-3 text-xs shadow-xs animate-in fade-in duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-sm text-emerald-900">
                Successfully Uploaded & Calculated Payroll Register!
              </div>
              {uploadSuccessInfo.totalGross !== undefined && (
                <span className="font-mono font-bold text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full border border-emerald-300 shadow-2xs">
                  Total Gross: ₹{Math.round(uploadSuccessInfo.totalGross).toLocaleString('en-IN')}
                </span>
              )}
            </div>
            <div className="text-xs text-emerald-700 mt-1">
              Loaded <strong>{uploadSuccessInfo.count} employee records</strong> from <code className="bg-emerald-100 px-1 py-0.5 rounded text-emerald-800">{uploadSuccessInfo.fileName}</code>.
            </div>
            <div className="text-[11px] text-emerald-600 mt-1">
              Uploaded staff: <strong>{uploadSuccessInfo.sampleNames.join(', ')}</strong>{uploadSuccessInfo.count > 5 ? `, and ${uploadSuccessInfo.count - 5} more.` : '.'}
            </div>
          </div>
        </div>
      )}

      {/* Paste Table Data Modal */}
      {showPasteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <ClipboardPaste className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Paste Payroll Register Table</h3>
              </div>
              <button
                onClick={() => setShowPasteModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Copy rows directly from Excel or Google Sheets (Ctrl+C) and paste them here (Ctrl+V).
              The system will automatically detect column headers and replace the demo payroll data.
            </p>
            <textarea
              rows={8}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Paste table text here... (e.g. Employee Code	Employee Name	Department	Gross Salary	Net Salary...)"
              className="w-full text-xs font-mono p-3 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-slate-50"
            />
            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowPasteModal(false)}
                className="text-xs font-semibold px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!pastedText.trim()}
                onClick={handlePasteSubmit}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs py-2 px-5 rounded-xl shadow-sm transition flex items-center space-x-1.5 cursor-pointer"
              >
                <span>Import & Replace Demo Data</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {uploadError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-start space-x-3 text-xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">Upload Error</div>
            <div>{uploadError}</div>
          </div>
        </div>
      )}

      {/* Column Recognition Banner */}
      {rawRowsCount > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Automatic Column Recognition
                </h4>
                <p className="text-xs text-slate-500">
                  {mappedCount} of {totalFields} system master fields matched automatically.
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {onOpenAddonModal && (
                <button
                  type="button"
                  onClick={onOpenAddonModal}
                  className="flex items-center text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-lg transition shadow-2xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
                  <span>Monthly Components (+/-)</span>
                  {addonComponentsCount > 0 && (
                    <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                      {addonComponentsCount}
                    </span>
                  )}
                </button>
              )}

              <button
                onClick={onOpenMapping}
                className="flex items-center text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-3 py-1.5 rounded-lg transition"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" />
                Customize Column Mapping
              </button>

              <button
                onClick={() => setShowLayer1Raw(!showLayer1Raw)}
                className="flex items-center text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg transition"
              >
                <Eye className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
                {showLayer1Raw ? 'Hide Raw Input' : 'Inspect Layer 1'}
              </button>
            </div>
          </div>

          {/* Mapping Summary Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs">
            <div className="bg-emerald-50/50 border border-emerald-200/80 p-2.5 rounded-lg">
              <div className="text-slate-500 text-[11px]">Recognized Columns</div>
              <div className="text-base font-bold text-emerald-700 mt-0.5">
                {mappingItems.filter((i) => i.status === 'MATCH').length} Matched
              </div>
            </div>
            <div className="bg-blue-50/50 border border-blue-200/80 p-2.5 rounded-lg">
              <div className="text-slate-500 text-[11px]">Saved Custom Mappings</div>
              <div className="text-base font-bold text-blue-700 mt-0.5">
                {mappingItems.filter((i) => i.status === 'MANUAL').length} User-Saved
              </div>
            </div>
            <div className="bg-amber-50/50 border border-amber-200/80 p-2.5 rounded-lg">
              <div className="text-slate-500 text-[11px]">Unmapped Optional Fields</div>
              <div className="text-base font-bold text-amber-700 mt-0.5">
                {mappingItems.filter((i) => i.status === 'MISSING').length} Blank
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 p-2.5 rounded-lg">
              <div className="text-slate-500 text-[11px]">Total Headcount</div>
              <div className="text-base font-bold text-slate-900 mt-0.5">
                {rawRowsCount} Records
              </div>
            </div>
          </div>

          {/* Raw Layer 1 Preview Drawer */}
          {showLayer1Raw && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Layer 1 – Original Input Records (Source of Truth, Untouched)
                </span>
                <span className="text-[11px] text-slate-500">
                  Showing first {Math.min(5, rawRowsPreview.length)} rows
                </span>
              </div>
              <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-64">
                <table className="min-w-full divide-y divide-slate-200 text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 font-semibold sticky top-0">
                    <tr>
                      <th className="px-3 py-2">Emp Code</th>
                      <th className="px-3 py-2">Emp Name</th>
                      <th className="px-3 py-2">Department</th>
                      <th className="px-3 py-2">Gross Salary</th>
                      <th className="px-3 py-2">PF_ded</th>
                      <th className="px-3 py-2">PT_ded</th>
                      <th className="px-3 py-2">TDS_ded</th>
                      <th className="px-3 py-2">Total_Deduction</th>
                      <th className="px-3 py-2">Net_Salary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {rawRowsPreview.slice(0, 5).map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50 font-mono text-[11px]">
                        <td className="px-3 py-1.5 font-bold text-slate-900">{r.Employee_Code}</td>
                        <td className="px-3 py-1.5">{r.Employee_Name}</td>
                        <td className="px-3 py-1.5">{r.Department}</td>
                        <td className="px-3 py-1.5 text-right font-semibold text-emerald-700">
                          ₹{Number(r.Gross_Salary || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-1.5 text-right font-medium text-slate-700">
                          ₹{Number(r.PF_ded || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-1.5 text-right font-medium text-slate-700">
                          ₹{Number(r.PT_ded || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-1.5 text-right font-medium text-slate-700">
                          ₹{Number(r.TDS_ded || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-1.5 text-right font-semibold text-rose-600">
                          ₹{Number(r.Total_Deduction || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-1.5 text-right font-bold text-slate-900">
                          ₹{Number(r.Net_Salary || 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
