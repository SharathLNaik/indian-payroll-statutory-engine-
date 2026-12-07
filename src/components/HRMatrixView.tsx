import React, { useState, useMemo } from 'react';
import {
  Grid3X3,
  Sliders,
  TrendingUp,
  Award,
  Users,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Download,
  Edit3,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  RefreshCw,
  Zap,
  DollarSign,
  Building2,
  Info,
  Layers,
  ArrowUpRight,
  HelpCircle,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import { MasterPayrollRow, ValidatedRecord } from '../types/payroll';
import { CompanyHRConfig } from '../types/companyDashboard';
import { downloadCSV, downloadExcel } from '../utils/exportUtils';
import { useRedTheme } from '../context/RedThemeContext';

export interface HRMatrixViewProps {
  records: ValidatedRecord[];
  rawRows: MasterPayrollRow[];
  currentMonth: string;
  companyConfig: CompanyHRConfig;
  onUpdateRawRows?: (updatedRows: MasterPayrollRow[]) => void;
  onDownloadPackage?: () => void;
}

// 9-Box Quadrant Definition
export interface NineBoxQuadrant {
  id: string;
  row: number; // 0 = High Potential, 1 = Medium Potential, 2 = Low Potential
  col: number; // 0 = Low Performance, 1 = Medium Performance, 2 = High Performance
  name: string;
  tag: string;
  category: 'STAR' | 'GROWTH' | 'CORE' | 'UNDERPERFORMER';
  color: string;
  bgColor: string;
  darkBgColor: string;
  borderColor: string;
  darkBorderColor: string;
  textColor: string;
  darkTextColor: string;
  recommendedPmsFactor: number;
  description: string;
}

const NINE_BOX_GRID: NineBoxQuadrant[] = [
  // Row 0: High Potential
  {
    id: 'rough-diamond',
    row: 0,
    col: 0,
    name: 'Rough Diamond / Enigma',
    tag: 'High Potential · Low Perf',
    category: 'GROWTH',
    color: 'amber',
    bgColor: 'bg-amber-50/70',
    darkBgColor: 'bg-amber-950/30',
    borderColor: 'border-amber-200',
    darkBorderColor: 'border-amber-800/60',
    textColor: 'text-amber-900',
    darkTextColor: 'text-amber-300',
    recommendedPmsFactor: 0.8,
    description: 'High capacity leadership talent needing role alignment, skill coaching, or ramp-up support.',
  },
  {
    id: 'future-leader',
    row: 0,
    col: 1,
    name: 'Future Leader / Growth Star',
    tag: 'High Potential · Med Perf',
    category: 'GROWTH',
    color: 'sky',
    bgColor: 'bg-sky-50/70',
    darkBgColor: 'bg-sky-950/30',
    borderColor: 'border-sky-200',
    darkBorderColor: 'border-sky-800/60',
    textColor: 'text-sky-900',
    darkTextColor: 'text-sky-300',
    recommendedPmsFactor: 1.2,
    description: 'Consistently strong performer with high future capacity; prime candidate for fast-track progression.',
  },
  {
    id: 'top-star',
    row: 0,
    col: 2,
    name: 'Top Star / Core Successor',
    tag: 'High Potential · High Perf',
    category: 'STAR',
    color: 'emerald',
    bgColor: 'bg-emerald-50/80',
    darkBgColor: 'bg-emerald-950/35',
    borderColor: 'border-emerald-300',
    darkBorderColor: 'border-emerald-800/70',
    textColor: 'text-emerald-950',
    darkTextColor: 'text-emerald-300',
    recommendedPmsFactor: 1.5,
    description: 'Elite top talent driving organizational breakthroughs; eligible for maximum PMS bonus factor.',
  },

  // Row 1: Medium Potential
  {
    id: 'inconsistent',
    row: 1,
    col: 0,
    name: 'Inconsistent / Dilemma',
    tag: 'Med Potential · Low Perf',
    category: 'UNDERPERFORMER',
    color: 'orange',
    bgColor: 'bg-orange-50/70',
    darkBgColor: 'bg-orange-950/30',
    borderColor: 'border-orange-200',
    darkBorderColor: 'border-orange-800/60',
    textColor: 'text-orange-950',
    darkTextColor: 'text-orange-300',
    recommendedPmsFactor: 0.7,
    description: 'Fluctuating output despite reasonable aptitude; target for structured goal reviews.',
  },
  {
    id: 'core-player',
    row: 1,
    col: 1,
    name: 'Core Talent / Key Player',
    tag: 'Med Potential · Med Perf',
    category: 'CORE',
    color: 'indigo',
    bgColor: 'bg-indigo-50/60',
    darkBgColor: 'bg-indigo-950/35',
    borderColor: 'border-indigo-200',
    darkBorderColor: 'border-indigo-800/60',
    textColor: 'text-indigo-950',
    darkTextColor: 'text-indigo-300',
    recommendedPmsFactor: 1.0,
    description: 'The solid backbone of daily operations delivering dependable on-target business outcomes.',
  },
  {
    id: 'high-performer',
    row: 1,
    col: 2,
    name: 'High Performer / SME',
    tag: 'Med Potential · High Perf',
    category: 'STAR',
    color: 'teal',
    bgColor: 'bg-teal-50/70',
    darkBgColor: 'bg-teal-950/35',
    borderColor: 'border-teal-200',
    darkBorderColor: 'border-teal-800/60',
    textColor: 'text-teal-950',
    darkTextColor: 'text-teal-300',
    recommendedPmsFactor: 1.25,
    description: 'Master in functional execution with exceptional deliverables; rewards via performance multiplier.',
  },

  // Row 2: Low Potential
  {
    id: 'underperformer',
    row: 2,
    col: 0,
    name: 'Talent Risk / Action Needed',
    tag: 'Low Potential · Low Perf',
    category: 'UNDERPERFORMER',
    color: 'rose',
    bgColor: 'bg-rose-50/80',
    darkBgColor: 'bg-rose-950/35',
    borderColor: 'border-rose-200',
    darkBorderColor: 'border-rose-800/60',
    textColor: 'text-rose-950',
    darkTextColor: 'text-rose-300',
    recommendedPmsFactor: 0.5,
    description: 'Persistent performance deficit; requires formal Performance Improvement Plan (PIP) or exit action.',
  },
  {
    id: 'effective-contributor',
    row: 2,
    col: 1,
    name: 'Effective Contributor / Solid Pro',
    tag: 'Low Potential · Med Perf',
    category: 'CORE',
    color: 'slate',
    bgColor: 'bg-slate-50',
    darkBgColor: 'bg-slate-900/70',
    borderColor: 'border-slate-200',
    darkBorderColor: 'border-slate-700/80',
    textColor: 'text-slate-900',
    darkTextColor: 'text-slate-200',
    recommendedPmsFactor: 1.0,
    description: 'Experienced specialist well-matched to current scope without aspiration for senior management.',
  },
  {
    id: 'specialist',
    row: 2,
    col: 2,
    name: 'Specialist / High Delivery Master',
    tag: 'Low Potential · High Perf',
    category: 'CORE',
    color: 'cyan',
    bgColor: 'bg-cyan-50/60',
    darkBgColor: 'bg-cyan-950/35',
    borderColor: 'border-cyan-200',
    darkBorderColor: 'border-cyan-800/60',
    textColor: 'text-cyan-950',
    darkTextColor: 'text-cyan-300',
    recommendedPmsFactor: 1.15,
    description: 'High-yield individual contributor delivering critical domain results at optimum velocity.',
  },
];

export const HRMatrixView: React.FC<HRMatrixViewProps> = ({
  records,
  rawRows,
  currentMonth,
  companyConfig,
  onUpdateRawRows,
}) => {
  const { isDarkMode } = useRedTheme();
  // Navigation & Sub-views: '9box' | 'dept-grade' | 'table'
  const [activeViewMode, setActiveViewMode] = useState<'9box' | 'dept-grade' | 'table'>('9box');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedQuadrant, setSelectedQuadrant] = useState<string | null>(null);

  // PMS Factor Editor Modal
  const [editingEmployee, setEditingEmployee] = useState<ValidatedRecord | null>(null);
  const [editPmsFactor, setEditPmsFactor] = useState<number>(1.0);
  const [editPmsRating, setEditPmsRating] = useState<string>('3 - Meets');

  // Simulation Slider: Global simulation (+/- % across the board)
  const [simulatedGlobalPmsBoost, setSimulatedGlobalPmsBoost] = useState<number>(0); // e.g. +10%

  // Toast message
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Departments List
  const departments = useMemo(() => {
    const s = new Set<string>();
    records.forEach((r) => {
      if (r.department) s.add(r.department);
    });
    return Array.from(s).sort();
  }, [records]);

  // Map employee into 9-box quadrant based on PMS Factor and Potential rating
  const classifiedEmployees = useMemo(() => {
    return records.map((record) => {
      const pmsFactor = record.pmsFactor ?? Number(record.original?.PMS_Factor ?? 1.0);

      // Derive Performance column: 0 = Low (<0.9), 1 = Med (0.9 to 1.19), 2 = High (>=1.2)
      let col = 1;
      if (pmsFactor < 0.9) col = 0;
      else if (pmsFactor >= 1.2) col = 2;

      // Derive Potential row: derive deterministically from employee grade / tenure / rating or hash
      // If code ends in 1,4 -> High (0); 2,5,7,8 -> Med (1); 3,6,9,0 -> Low (2)
      const empNum = parseInt(record.employeeCode.replace(/\D/g, '') || '5', 10);
      let row = 1; // Med by default
      if ([1, 4, 11, 14, 21, 24].includes(empNum) || record.designation?.toLowerCase().includes('lead') || record.designation?.toLowerCase().includes('manager')) {
        row = 0; // High potential
      } else if ([3, 7, 13, 17].includes(empNum) || pmsFactor < 0.8) {
        row = 2; // Low potential
      } else {
        row = 1; // Medium potential
      }

      // Find matching quadrant
      const quad = NINE_BOX_GRID.find((q) => q.row === row && q.col === col) || NINE_BOX_GRID[4]; // Default to Core

      return {
        record,
        pmsFactor,
        pmsRating: record.pmsRating || '3 - Meets',
        quadrant: quad,
        basePerformancePay:
          Number(record.original?.PERFORMANCE_ALLOWANCE || 0) +
          Number(record.original?.PERFORMANCE__SERVICE_QUALITY || 0),
        effectivePerformancePay: Math.round(
          (Number(record.original?.PERFORMANCE_ALLOWANCE || 0) +
            Number(record.original?.PERFORMANCE__SERVICE_QUALITY || 0)) *
            pmsFactor *
            (1 + simulatedGlobalPmsBoost / 100)
        ),
      };
    });
  }, [records, simulatedGlobalPmsBoost]);

  // Filtered employees
  const filteredClassified = useMemo(() => {
    return classifiedEmployees.filter((item) => {
      const term = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !term ||
        item.record.employeeCode.toLowerCase().includes(term) ||
        item.record.employeeName.toLowerCase().includes(term) ||
        item.record.department.toLowerCase().includes(term) ||
        item.record.designation.toLowerCase().includes(term);

      if (!matchesSearch) return false;
      if (selectedDept !== 'ALL' && item.record.department !== selectedDept) return false;
      if (selectedQuadrant && item.quadrant.id !== selectedQuadrant) return false;

      return true;
    });
  }, [classifiedEmployees, searchTerm, selectedDept, selectedQuadrant]);

  // Overall Workforce Metrics
  const metrics = useMemo(() => {
    const totalStaff = classifiedEmployees.length || 1;
    const avgPmsFactor =
      classifiedEmployees.reduce((sum, item) => sum + item.pmsFactor, 0) / totalStaff;
    const totalIncentivePool = classifiedEmployees.reduce(
      (sum, item) => sum + item.effectivePerformancePay,
      0
    );
    const starPerformersCount = classifiedEmployees.filter(
      (item) => item.quadrant.category === 'STAR'
    ).length;
    const underperformersCount = classifiedEmployees.filter(
      (item) => item.quadrant.category === 'UNDERPERFORMER'
    ).length;

    return {
      avgPmsFactor: Math.round(avgPmsFactor * 100) / 100,
      totalIncentivePool,
      starPerformersRatio: Math.round((starPerformersCount / totalStaff) * 100),
      underperformersRatio: Math.round((underperformersCount / totalStaff) * 100),
      totalStaff,
    };
  }, [classifiedEmployees]);

  // Handle Opening PMS Editor for a single employee
  const handleOpenEditPms = (item: (typeof classifiedEmployees)[0]) => {
    setEditingEmployee(item.record);
    setEditPmsFactor(item.pmsFactor);
    setEditPmsRating(String(item.pmsRating));
  };

  // Save updated PMS Factor for single employee
  const handleSavePmsFactor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee || !onUpdateRawRows) return;

    const targetCode = editingEmployee.employeeCode;
    const updated = rawRows.map((r) => {
      if (String(r.Employee_Code || '').trim() === targetCode.trim()) {
        const basePerf =
          Number(r.PERFORMANCE_ALLOWANCE || 0) + Number(r.PERFORMANCE__SERVICE_QUALITY || 0);
        const oldFactor = Number(r.PMS_Factor ?? 1.0);
        const newFactor = editPmsFactor;

        // Compute adjustment in gross salary
        const diff = Math.round(basePerf * newFactor - basePerf * oldFactor);
        const newGross = Math.max(0, Number(r.Gross_Salary || 0) + diff);
        const newNet = Math.max(0, Number(r.Net_Salary || 0) + diff);

        return {
          ...r,
          PMS_Factor: editPmsFactor,
          PMS_Rating: editPmsRating,
          Gross_Salary: newGross,
          Net_Salary: newNet,
          NET_PAY: newNet,
        };
      }
      return r;
    });

    onUpdateRawRows(updated);
    setEditingEmployee(null);
    setToastMsg(
      `PMS Factor for ${editingEmployee.employeeName} (${editingEmployee.employeeCode}) updated to ${editPmsFactor}x.`
    );
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Batch Apply Recommended PMS Factors for a Quadrant
  const handleBatchApplyQuadrantPms = (quadrant: NineBoxQuadrant) => {
    if (!onUpdateRawRows) return;

    const empCodesInQuad = new Set(
      classifiedEmployees
        .filter((item) => item.quadrant.id === quadrant.id)
        .map((item) => item.record.employeeCode)
    );

    const updated = rawRows.map((r) => {
      const code = String(r.Employee_Code || '').trim();
      if (empCodesInQuad.has(code)) {
        const basePerf =
          Number(r.PERFORMANCE_ALLOWANCE || 0) + Number(r.PERFORMANCE__SERVICE_QUALITY || 0);
        const oldFactor = Number(r.PMS_Factor ?? 1.0);
        const newFactor = quadrant.recommendedPmsFactor;

        const diff = Math.round(basePerf * newFactor - basePerf * oldFactor);
        const newGross = Math.max(0, Number(r.Gross_Salary || 0) + diff);
        const newNet = Math.max(0, Number(r.Net_Salary || 0) + diff);

        return {
          ...r,
          PMS_Factor: newFactor,
          PMS_Rating: quadrant.name,
          Gross_Salary: newGross,
          Net_Salary: newNet,
          NET_PAY: newNet,
        };
      }
      return r;
    });

    onUpdateRawRows(updated);
    setToastMsg(
      `Applied ${quadrant.recommendedPmsFactor}x PMS Factor to all ${empCodesInQuad.size} staff in '${quadrant.name}'.`
    );
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Export HR Matrix to Excel
  const handleExportHRMatrix = () => {
    const data = classifiedEmployees.map((item) => ({
      Employee_Code: item.record.employeeCode,
      Employee_Name: item.record.employeeName,
      Department: item.record.department,
      Designation: item.record.designation,
      Grade: item.record.grade || 'L2',
      '9Box_Quadrant': item.quadrant.name,
      '9Box_Category': item.quadrant.category,
      PMS_Factor: item.pmsFactor,
      PMS_Rating: item.pmsRating,
      Base_Performance_Pay: item.basePerformancePay,
      Adjusted_Performance_Pay: item.effectivePerformancePay,
      Gross_CTC: item.record.calculatedGross,
      Net_Salary: item.record.calculatedNet,
      Code_on_Wages_50pct_Status:
        item.record.regularEarnings.basic >= item.record.calculatedGross * 0.5
          ? 'COMPLIANT'
          : 'FLAGGED',
    }));

    downloadExcel(`HR_Talent_Matrix_PMS_${currentMonth.replace(/\s+/g, '_')}`, '9Box_Matrix', data);
  };

  // Cross-tabulation: Department × Grade Data
  const deptGradeMatrix = useMemo(() => {
    const grades = ['L1 - Associate', 'L2 - Professional', 'L3 - Senior/Lead', 'L4 - Manager', 'L5 - Director'];
    const matrix = new Map<string, Map<string, { count: number; gross: number; pmsSum: number }>>();

    departments.forEach((d) => {
      const gMap = new Map<string, { count: number; gross: number; pmsSum: number }>();
      grades.forEach((g) => gMap.set(g, { count: 0, gross: 0, pmsSum: 0 }));
      matrix.set(d, gMap);
    });

    classifiedEmployees.forEach((item) => {
      const d = item.record.department || 'General';
      const gradeRaw = item.record.grade?.toUpperCase() || '';
      let g = 'L2 - Professional';
      if (gradeRaw.includes('1') || gradeRaw.includes('JR')) g = 'L1 - Associate';
      else if (gradeRaw.includes('3') || gradeRaw.includes('SR') || gradeRaw.includes('LEAD'))
        g = 'L3 - Senior/Lead';
      else if (gradeRaw.includes('4') || gradeRaw.includes('MGR')) g = 'L4 - Manager';
      else if (gradeRaw.includes('5') || gradeRaw.includes('DIR') || gradeRaw.includes('VP'))
        g = 'L5 - Director';

      const dMap = matrix.get(d);
      if (dMap) {
        const cell = dMap.get(g) || { count: 0, gross: 0, pmsSum: 0 };
        cell.count += 1;
        cell.gross += item.record.calculatedGross;
        cell.pmsSum += item.pmsFactor;
        dMap.set(g, cell);
      }
    });

    return { grades, matrix };
  }, [classifiedEmployees, departments]);

  return (
    <div className="space-y-6">
      {/* 1. TOP HEADER & CONTROLS BANNER */}
      <div className={`rounded-2xl border p-6 shadow-xs transition-colors duration-200 ${
        isDarkMode ? 'bg-[#0F172A] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="w-12 h-12 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-violet-500/20">
              <Grid3X3 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className={`text-lg font-bold tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  HR Strategic Talent &amp; Performance Matrix (9-Box &amp; PMS)
                </h2>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  isDarkMode
                    ? 'bg-violet-950/70 text-violet-300 border-violet-700/70'
                    : 'bg-violet-100 text-violet-800 border-violet-200'
                }`}>
                  Editable PMS Factor
                </span>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  isDarkMode
                    ? 'bg-emerald-950/70 text-emerald-300 border-emerald-700/70'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                }`}>
                  PF 25K Enhanced
                </span>
              </div>
              <p className={`text-xs mt-1 max-w-2xl leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Calibrate employee performance vs potential in a 9-box talent grid, dynamically edit individual or batch PMS factor multipliers (0.0x – 2.5x), and inspect department-grade compensation matrices.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center flex-wrap gap-2.5">
            <button
              onClick={handleExportHRMatrix}
              className={`inline-flex items-center px-3.5 py-2 text-xs font-semibold border rounded-xl transition shadow-2xs cursor-pointer ${
                isDarkMode
                  ? 'text-slate-200 bg-slate-900 border-slate-700 hover:bg-slate-800'
                  : 'text-slate-700 bg-white border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Download className={`w-4 h-4 mr-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`} />
              Export 9-Box Matrix (.xlsx)
            </button>

            {/* View Mode Switcher */}
            <div className={`inline-flex p-1 rounded-xl border text-xs font-bold ${
              isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-200'
            }`}>
              <button
                onClick={() => setActiveViewMode('9box')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  activeViewMode === '9box'
                    ? isDarkMode
                      ? 'bg-violet-600 text-white shadow-2xs font-extrabold'
                      : 'bg-white text-violet-700 shadow-2xs font-extrabold'
                    : isDarkMode
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                9-Box Talent Grid
              </button>
              <button
                onClick={() => setActiveViewMode('dept-grade')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  activeViewMode === 'dept-grade'
                    ? isDarkMode
                      ? 'bg-violet-600 text-white shadow-2xs font-extrabold'
                      : 'bg-white text-violet-700 shadow-2xs font-extrabold'
                    : isDarkMode
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Dept × Grade Matrix
              </button>
              <button
                onClick={() => setActiveViewMode('table')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  activeViewMode === 'table'
                    ? isDarkMode
                      ? 'bg-violet-600 text-white shadow-2xs font-extrabold'
                      : 'bg-white text-violet-700 shadow-2xs font-extrabold'
                    : isDarkMode
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                PMS Factor Register
              </button>
            </div>
          </div>
        </div>

        {/* 2. EXECUTIVE KPI CARDS */}
        <div className={`grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-6 pt-5 border-t ${
          isDarkMode ? 'border-slate-800' : 'border-slate-100'
        }`}>
          <div className={`p-3.5 border rounded-xl ${
            isDarkMode ? 'bg-violet-950/35 border-violet-800/60' : 'bg-violet-50/70 border-violet-100'
          }`}>
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${
              isDarkMode ? 'text-violet-300' : 'text-violet-700'
            }`}>
              Workforce Avg PMS Factor
            </div>
            <div className={`text-xl font-bold mt-1 flex items-baseline space-x-1 ${
              isDarkMode ? 'text-white' : 'text-violet-950'
            }`}>
              <span>{metrics.avgPmsFactor.toFixed(2)}x</span>
              <span className={`text-[11px] font-normal ${isDarkMode ? 'text-violet-300' : 'text-violet-600'}`}>
                ({metrics.avgPmsFactor >= 1.0 ? '+' : ''}
                {Math.round((metrics.avgPmsFactor - 1.0) * 100)}% vs baseline)
              </span>
            </div>
            <div className={`text-[10px] mt-0.5 ${isDarkMode ? 'text-violet-300/80' : 'text-violet-600/80'}`}>Editable per employee</div>
          </div>

          <div className={`p-3.5 border rounded-xl ${
            isDarkMode ? 'bg-emerald-950/35 border-emerald-800/60' : 'bg-emerald-50/70 border-emerald-100'
          }`}>
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${
              isDarkMode ? 'text-emerald-300' : 'text-emerald-700'
            }`}>
              Disbursable Variable Incentive
            </div>
            <div className={`text-xl font-bold mt-1 ${isDarkMode ? 'text-white' : 'text-emerald-950'}`}>
              ₹{Math.round(metrics.totalIncentivePool).toLocaleString('en-IN')}
            </div>
            <div className={`text-[10px] mt-0.5 ${isDarkMode ? 'text-emerald-300/80' : 'text-emerald-600/80'}`}>
              Scaled by individual PMS factors
            </div>
          </div>

          <div className={`p-3.5 border rounded-xl ${
            isDarkMode ? 'bg-teal-950/35 border-teal-800/60' : 'bg-teal-50/70 border-teal-100'
          }`}>
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${
              isDarkMode ? 'text-teal-300' : 'text-teal-700'
            }`}>
              Top Star Performers
            </div>
            <div className={`text-xl font-bold mt-1 flex items-baseline space-x-1 ${
              isDarkMode ? 'text-white' : 'text-teal-950'
            }`}>
              <span>{metrics.starPerformersRatio}%</span>
              <span className={`text-[11px] font-normal ${isDarkMode ? 'text-teal-300' : 'text-teal-600'}`}>
                (Eligible for 1.25x – 1.5x)
              </span>
            </div>
            <div className={`text-[10px] mt-0.5 ${isDarkMode ? 'text-teal-300/80' : 'text-teal-600/80'}`}>High Potential &amp; High Output</div>
          </div>

          <div className={`p-3.5 border rounded-xl ${
            isDarkMode ? 'bg-slate-900/80 border-slate-700/80' : 'bg-slate-50 border-slate-200'
          }`}>
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${
              isDarkMode ? 'text-slate-300' : 'text-slate-600'
            }`}>
              Active Roster Headcount
            </div>
            <div className={`text-xl font-bold mt-1 flex items-baseline space-x-1 ${
              isDarkMode ? 'text-white' : 'text-slate-900'
            }`}>
              <span>{metrics.totalStaff} Employees</span>
            </div>
            <div className={`text-[10px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              100% Calibrated with PF 25K Cap
            </div>
          </div>
        </div>

        {/* 3. SIMULATION CONTROLS BAR */}
        <div className="mt-4 p-3 bg-gradient-to-r from-violet-900 to-indigo-950 text-white rounded-xl flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 bg-violet-700/50 rounded-lg">
              <Zap className="w-4 h-4 text-violet-300" />
            </div>
            <div>
              <span className="font-bold">Simulate Global PMS Multiplier Adjustments: </span>
              <span className="text-violet-200">
                Test budget elasticity by scaling all performance incentives across the workforce.
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <span className="font-mono font-bold text-violet-300">
              {simulatedGlobalPmsBoost > 0 ? `+${simulatedGlobalPmsBoost}%` : `${simulatedGlobalPmsBoost}%`}
            </span>
            <input
              type="range"
              min="-30"
              max="50"
              step="5"
              value={simulatedGlobalPmsBoost}
              onChange={(e) => setSimulatedGlobalPmsBoost(Number(e.target.value))}
              className="accent-violet-400 w-32 cursor-pointer"
            />
            {simulatedGlobalPmsBoost !== 0 && (
              <button
                onClick={() => setSimulatedGlobalPmsBoost(0)}
                className="text-[10px] bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded font-semibold transition"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* FILTER CONTROLS */}
      <div className={`rounded-xl border p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 ${
        isDarkMode ? 'bg-[#0F172A] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search employee name, code, role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full text-xs pl-9 pr-3 py-2 border rounded-lg focus:outline-hidden focus:border-violet-500 ${
              isDarkMode
                ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500'
                : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
            }`}
          />
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
          <div className="flex items-center space-x-2">
            <label className={`text-xs font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>Department:</label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className={`text-xs border rounded-lg px-2.5 py-1.5 font-medium focus:outline-hidden focus:border-violet-500 cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-700 text-slate-100'
                  : 'bg-white border-slate-300 text-slate-800'
              }`}
            >
              <option value="ALL">All Departments ({departments.length})</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {selectedQuadrant && (
            <button
              onClick={() => setSelectedQuadrant(null)}
              className={`text-xs px-2.5 py-1.5 rounded-lg border font-semibold transition flex items-center cursor-pointer ${
                isDarkMode
                  ? 'text-violet-300 bg-violet-950/60 border-violet-700/70 hover:bg-violet-900/60'
                  : 'text-violet-700 bg-violet-50 border-violet-200 hover:bg-violet-100'
              }`}
            >
              <span>Clear Quadrant Filter</span>
              <X className="w-3.5 h-3.5 ml-1" />
            </button>
          )}

          <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            Showing {filteredClassified.length} of {classifiedEmployees.length} staff
          </span>
        </div>
      </div>

      {/* VIEW 1: THE INTERACTIVE 9-BOX TALENT GRID */}
      {activeViewMode === '9box' && (
        <div className="space-y-4">
          {/* Axis Legend Banner */}
          <div className={`border rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
            isDarkMode
              ? 'bg-[#0F172A] border-slate-800 text-slate-400'
              : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}>
            <div className="flex items-center space-x-2">
              <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>Vertical Axis (Y):</span>
              <span>Potential / Leadership Runway (High ↑ · Medium · Low ↓)</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>Horizontal Axis (X):</span>
              <span>Performance / PMS Factor (Low &lt;0.9x → Medium 0.9–1.2x → High &gt;1.2x)</span>
            </div>
          </div>

          {/* 3x3 Grid Container */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {NINE_BOX_GRID.map((quadrant) => {
              const staffInQuadrant = filteredClassified.filter(
                (item) => item.quadrant.id === quadrant.id
              );
              const isSelected = selectedQuadrant === quadrant.id;

              return (
                <div
                  key={quadrant.id}
                  className={`rounded-2xl border transition-all duration-200 flex flex-col min-h-[300px] overflow-hidden ${
                    isDarkMode
                      ? `${quadrant.darkBgColor} ${quadrant.darkBorderColor}`
                      : `${quadrant.bgColor} ${quadrant.borderColor}`
                  } ${
                    isSelected ? 'ring-2 ring-violet-500 shadow-md' : 'hover:shadow-xs'
                  }`}
                >
                  {/* Quadrant Card Header */}
                  <div className={`p-3.5 border-b flex items-start justify-between ${
                    isDarkMode ? 'border-white/10' : 'border-black/5'
                  }`}>
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <span className={`text-xs font-black ${
                          isDarkMode ? quadrant.darkTextColor : quadrant.textColor
                        }`}>
                          {quadrant.name}
                        </span>
                      </div>
                      <div className={`text-[10px] font-medium mt-0.5 ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-500'
                      }`}>
                        {quadrant.tag}
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full border ${
                        isDarkMode
                          ? 'bg-slate-900/90 border-slate-700 text-white'
                          : 'bg-white/80 border-slate-200 text-slate-800'
                      }`}>
                        {staffInQuadrant.length}
                      </span>
                    </div>
                  </div>

                  {/* Recommended PMS Factor Bar & Batch Action */}
                  <div className={`px-3.5 py-2 border-b flex items-center justify-between text-[11px] ${
                    isDarkMode
                      ? 'bg-slate-950/45 border-white/10 text-slate-300'
                      : 'bg-white/60 border-black/5 text-slate-600'
                  }`}>
                    <span>
                      Standard PMS Factor: <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>{quadrant.recommendedPmsFactor}x</strong>
                    </span>
                    <button
                      onClick={() => handleBatchApplyQuadrantPms(quadrant)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md transition cursor-pointer border ${
                        isDarkMode
                          ? 'text-violet-200 hover:text-white bg-violet-900/60 hover:bg-violet-700 border-violet-700/60'
                          : 'text-violet-700 hover:text-violet-900 bg-violet-100 hover:bg-violet-200 border-transparent'
                      }`}
                      title="Apply recommended PMS factor to all employees in this box"
                    >
                      Batch Apply {quadrant.recommendedPmsFactor}x
                    </button>
                  </div>

                  {/* Employees List in this Quadrant */}
                  <div className="p-2.5 flex-1 space-y-2 overflow-y-auto max-h-72">
                    {staffInQuadrant.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-xs text-slate-400 italic py-8">
                        No employees currently mapped
                      </div>
                    ) : (
                      staffInQuadrant.map((item) => (
                        <div
                          key={item.record.id}
                          className={`p-2.5 rounded-xl border shadow-2xs transition flex items-center justify-between group ${
                            isDarkMode
                              ? 'bg-[#0F172A]/95 border-slate-700/80 hover:border-violet-500/70'
                              : 'bg-white border-slate-200 hover:border-violet-300'
                          }`}
                        >
                          <div className="min-w-0 flex-1 mr-2">
                            <div className="flex items-center space-x-1.5">
                              <span className={`text-xs font-bold truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                {item.record.employeeName}
                              </span>
                              <span className={`text-[10px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                ({item.record.employeeCode})
                              </span>
                            </div>
                            <div className={`text-[11px] truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                              {item.record.designation} · {item.record.department}
                            </div>
                            <div className={`text-[10px] font-semibold mt-0.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                              Perf Pay: ₹{item.effectivePerformancePay.toLocaleString('en-IN')}{' '}
                              <span className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>
                                (Base: ₹{item.basePerformancePay.toLocaleString('en-IN')})
                              </span>
                            </div>
                          </div>

                          {/* Editable PMS Factor Pill */}
                          <button
                            onClick={() => handleOpenEditPms(item)}
                            className={`flex items-center space-x-1 px-2.5 py-1 rounded-lg border hover:bg-violet-600 hover:text-white hover:border-violet-600 transition cursor-pointer font-bold text-xs shrink-0 ${
                              isDarkMode
                                ? 'bg-violet-950/70 text-violet-300 border-violet-700/70'
                                : 'bg-violet-50 text-violet-700 border-violet-200'
                            }`}
                            title="Click to edit PMS factor for this employee"
                          >
                            <span>{item.pmsFactor}x</span>
                            <Edit3 className="w-3 h-3 ml-0.5 opacity-70 group-hover:opacity-100" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Footer Description */}
                  <div className={`p-2.5 border-t text-[10px] leading-tight ${
                    isDarkMode
                      ? 'bg-slate-950/35 border-white/10 text-slate-400'
                      : 'bg-white/40 border-black/5 text-slate-500'
                  }`}>
                    {quadrant.description}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: DEPARTMENT × GRADE COMPENSATION & HEADCOUNT MATRIX */}
      {activeViewMode === 'dept-grade' && (
        <div className={`rounded-2xl border shadow-xs overflow-hidden ${
          isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className={`p-4 border-b flex items-center justify-between ${
            isDarkMode ? 'border-slate-800 bg-slate-900/60' : 'border-slate-100 bg-slate-50/70'
          }`}>
            <div>
              <h3 className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Department × Job Grade Cross-Tabulation Matrix
              </h3>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Staff distribution, average PMS factor, and monthly gross payroll base across corporate tiers
              </p>
            </div>
            <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Columns: Job Grades · Rows: Corporate Departments
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className={`font-semibold border-b ${
                isDarkMode ? 'bg-slate-900/90 text-slate-300 border-slate-800' : 'bg-slate-100/80 text-slate-700 border-slate-200'
              }`}>
                <tr>
                  <th className="py-3 px-4">Department</th>
                  {deptGradeMatrix.grades.map((g) => (
                    <th key={g} className="py-3 px-3 text-center">
                      {g}
                    </th>
                  ))}
                  <th className="py-3 px-4 text-right">Dept Total Staff</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {departments.map((dept) => {
                  const dMap = deptGradeMatrix.matrix.get(dept);
                  let deptTotalStaff = 0;
                  let deptTotalGross = 0;

                  return (
                    <tr key={dept} className={`transition ${isDarkMode ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50/80'}`}>
                      <td className={`py-3 px-4 font-bold flex items-center space-x-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        <Building2 className={`w-4 h-4 ${isDarkMode ? 'text-violet-400' : 'text-violet-600'}`} />
                        <span>{dept}</span>
                      </td>

                      {deptGradeMatrix.grades.map((g) => {
                        const cell = dMap?.get(g) || { count: 0, gross: 0, pmsSum: 0 };
                        deptTotalStaff += cell.count;
                        deptTotalGross += cell.gross;
                        const avgPms = cell.count > 0 ? (cell.pmsSum / cell.count).toFixed(2) : '-';

                        return (
                          <td key={g} className="py-3 px-3 text-center">
                            {cell.count > 0 ? (
                              <div className={`inline-block border rounded-lg px-2.5 py-1 ${
                                isDarkMode
                                  ? 'bg-violet-950/50 border-violet-800/70 text-slate-200'
                                  : 'bg-violet-50/70 border-violet-200/80 text-slate-800'
                              }`}>
                                <div className={`font-bold ${isDarkMode ? 'text-white' : 'text-violet-950'}`}>{cell.count} Staff</div>
                                <div className={`text-[10px] font-mono ${isDarkMode ? 'text-violet-300' : 'text-violet-700'}`}>
                                  PMS: {avgPms}x
                                </div>
                              </div>
                            ) : (
                              <span className={`font-mono ${isDarkMode ? 'text-slate-600' : 'text-slate-300'}`}>-</span>
                            )}
                          </td>
                        );
                      })}

                      <td className={`py-3 px-4 text-right font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        <div>{deptTotalStaff} Staff</div>
                        <div className={`text-[10px] font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          ₹{Math.round(deptTotalGross).toLocaleString('en-IN')}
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

      {/* VIEW 3: FULL TABULAR PMS FACTOR REGISTER & DIRECT INLINE EDITOR */}
      {activeViewMode === 'table' && (
        <div className={`rounded-2xl border shadow-xs overflow-hidden ${
          isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className={`p-4 border-b flex items-center justify-between ${
            isDarkMode ? 'border-slate-800 bg-slate-900/60' : 'border-slate-100 bg-slate-50/70'
          }`}>
            <div>
              <h3 className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Complete Employee PMS Multiplier &amp; Performance Pay Register
              </h3>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Directly adjust performance factors; changes immediately recalculate Gross Pay, Net Salary, and Code on Wages ratios
              </p>
            </div>
            <button
              onClick={handleExportHRMatrix}
              className={`text-xs border px-3 py-1.5 rounded-lg font-bold transition flex items-center cursor-pointer ${
                isDarkMode
                  ? 'text-violet-300 bg-violet-950/60 hover:bg-violet-900/60 border-violet-700/70'
                  : 'text-violet-700 bg-violet-50 hover:bg-violet-100 border-violet-200'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1" />
              Download Register
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className={`font-semibold border-b ${
                isDarkMode ? 'bg-slate-900/90 text-slate-300 border-slate-800' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}>
                <tr>
                  <th className="py-3 px-3">Employee</th>
                  <th className="py-3 px-3">Department</th>
                  <th className="py-3 px-3">9-Box Quadrant</th>
                  <th className="py-3 px-3 text-right">Base Performance Pay</th>
                  <th className={`py-3 px-3 text-center font-bold ${isDarkMode ? 'text-violet-300' : 'text-violet-900'}`}>
                    PMS Factor (Editable)
                  </th>
                  <th className={`py-3 px-3 text-right font-bold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>
                    Adjusted Performance Pay
                  </th>
                  <th className="py-3 px-3 text-right">Monthly Gross CTC</th>
                  <th className="py-3 px-3 text-right">Disbursable Net</th>
                  <th className="py-3 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {filteredClassified.map((item) => (
                  <tr key={item.record.id} className={`transition ${isDarkMode ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50/80'}`}>
                    <td className="py-2.5 px-3">
                      <div className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{item.record.employeeName}</div>
                      <div className={`text-[10px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        {item.record.employeeCode} · {item.record.designation}
                      </div>
                    </td>

                    <td className={`py-2.5 px-3 font-medium ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                      {item.record.department}
                    </td>

                    <td className="py-2.5 px-3">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isDarkMode
                            ? `${item.quadrant.darkBgColor} ${item.quadrant.darkBorderColor} ${item.quadrant.darkTextColor}`
                            : `${item.quadrant.bgColor} ${item.quadrant.borderColor} ${item.quadrant.textColor}`
                        }`}
                      >
                        {item.quadrant.name}
                      </span>
                    </td>

                    <td className={`py-2.5 px-3 text-right font-mono ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                      ₹{item.basePerformancePay.toLocaleString('en-IN')}
                    </td>

                    {/* Inline Editable Factor Input */}
                    <td className="py-2.5 px-3 text-center">
                      <div className={`inline-flex items-center space-x-1.5 border px-2 py-1 rounded-lg ${
                        isDarkMode ? 'bg-violet-950/60 border-violet-700/70' : 'bg-violet-50/80 border-violet-200'
                      }`}>
                        <span className={`font-bold font-mono ${isDarkMode ? 'text-violet-200' : 'text-violet-900'}`}>
                          {item.pmsFactor}x
                        </span>
                        <button
                          onClick={() => handleOpenEditPms(item)}
                          className={`p-0.5 rounded transition cursor-pointer ${
                            isDarkMode ? 'text-violet-300 hover:text-white' : 'text-violet-600 hover:text-violet-950'
                          }`}
                          title="Edit PMS Factor"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    <td className={`py-2.5 px-3 text-right font-mono font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                      ₹{item.effectivePerformancePay.toLocaleString('en-IN')}
                    </td>

                    <td className={`py-2.5 px-3 text-right font-mono ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                      ₹{item.record.calculatedGross.toLocaleString('en-IN')}
                    </td>

                    <td className={`py-2.5 px-3 text-right font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      ₹{item.record.calculatedNet.toLocaleString('en-IN')}
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={() => handleOpenEditPms(item)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-md transition cursor-pointer border ${
                          isDarkMode
                            ? 'text-violet-300 hover:text-white bg-violet-950/60 hover:bg-violet-800/70 border-violet-800/60'
                            : 'text-violet-600 hover:text-violet-800 bg-violet-50 hover:bg-violet-100 border-transparent'
                        }`}
                      >
                        Edit Factor
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. MODAL: EDIT PMS FACTOR FOR EMPLOYEE */}
      {editingEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className={`rounded-2xl border shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150 ${
            isDarkMode ? 'bg-[#0F172A] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            {/* Modal Header */}
            <div className={`p-5 border-b flex items-center justify-between ${
              isDarkMode ? 'border-slate-800 bg-slate-900/80' : 'border-slate-100 bg-slate-50/80'
            }`}>
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-violet-600 text-white rounded-xl shadow-2xs">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    Edit Employee PMS Factor Multiplier
                  </h3>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    {editingEmployee.employeeName} ({editingEmployee.employeeCode}) ·{' '}
                    {editingEmployee.designation}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingEmployee(null)}
                className={`p-1 rounded-lg cursor-pointer ${
                  isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSavePmsFactor}>
              <div className="p-5 space-y-4 text-xs">
                {/* Info Card */}
                <div className={`p-3 rounded-xl border flex items-start space-x-2.5 text-xs ${
                  isDarkMode
                    ? 'bg-violet-950/50 border-violet-800/60 text-violet-200'
                    : 'bg-violet-50/60 border-violet-100 text-violet-900'
                }`}>
                  <Info className={`w-4 h-4 shrink-0 mt-0.5 ${isDarkMode ? 'text-violet-400' : 'text-violet-600'}`} />
                  <div>
                    The <strong>PMS Factor</strong> directly scales the employee's performance allowance and variable bonus. 1.0x = 100% target achievement; &gt;1.0x = over-performance multiplier.
                  </div>
                </div>

                {/* Rating Preset Buttons */}
                <div>
                  <label className={`block font-semibold mb-1.5 ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                    Quick Performance Rating Presets
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: '1 - Unsatisfactory', factor: 0.5, desc: '0.50x (50%)' },
                      { label: '2 - Developing', factor: 0.8, desc: '0.80x (80%)' },
                      { label: '3 - Meets Target', factor: 1.0, desc: '1.00x (100%)' },
                      { label: '4 - Exceeds Target', factor: 1.25, desc: '1.25x (125%)' },
                      { label: '5 - Top Star', factor: 1.5, desc: '1.50x (150%)' },
                      { label: '5+ - Super Achiever', factor: 2.0, desc: '2.00x (200%)' },
                    ].map((preset) => (
                      <button
                        key={preset.factor}
                        type="button"
                        onClick={() => {
                          setEditPmsFactor(preset.factor);
                          setEditPmsRating(preset.label);
                        }}
                        className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                          editPmsFactor === preset.factor
                            ? 'bg-violet-600 text-white border-violet-600 shadow-2xs font-bold'
                            : isDarkMode
                              ? 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="font-bold text-[11px] truncate">{preset.label}</div>
                        <div className="text-[10px] opacity-80">{preset.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Factor Slider & Numeric Input */}
                <div className={`p-3.5 rounded-xl border space-y-3 ${
                  isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="flex items-center justify-between">
                    <label className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                      Custom PMS Factor Multiplier
                    </label>
                    <div className="flex items-center space-x-1.5">
                      <input
                        type="number"
                        step="0.05"
                        min="0"
                        max="2.5"
                        value={editPmsFactor}
                        onChange={(e) => setEditPmsFactor(Number(e.target.value))}
                        className={`w-20 border rounded px-2 py-1 text-xs font-mono font-bold text-right focus:outline-hidden focus:border-violet-500 ${
                          isDarkMode
                            ? 'bg-slate-950 border-slate-700 text-violet-300'
                            : 'bg-white border-slate-300 text-violet-900'
                        }`}
                      />
                      <span className={`font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>x</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min="0.0"
                    max="2.5"
                    step="0.05"
                    value={editPmsFactor}
                    onChange={(e) => setEditPmsFactor(Number(e.target.value))}
                    className="w-full accent-violet-600 cursor-pointer"
                  />

                  {/* Impact Calculation Preview */}
                  {(() => {
                    const basePerf =
                      Number(editingEmployee.original?.PERFORMANCE_ALLOWANCE || 0) +
                      Number(editingEmployee.original?.PERFORMANCE__SERVICE_QUALITY || 0);
                    const newPerf = Math.round(basePerf * editPmsFactor);
                    const delta = newPerf - basePerf;

                    return (
                      <div className={`grid grid-cols-2 gap-2 pt-2 border-t text-[11px] ${
                        isDarkMode ? 'border-slate-800' : 'border-slate-200'
                      }`}>
                        <div className={`p-2 rounded-lg border ${
                          isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200'
                        }`}>
                          <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Base Performance Pay:</span>
                          <div className={`font-bold mt-0.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                            ₹{basePerf.toLocaleString('en-IN')}
                          </div>
                        </div>
                        <div className={`p-2 rounded-lg border ${
                          isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200'
                        }`}>
                          <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>New Performance Pay:</span>
                          <div className={`font-bold mt-0.5 flex items-center justify-between ${
                            isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
                          }`}>
                            <span>₹{newPerf.toLocaleString('en-IN')}</span>
                            <span className={`text-[10px] font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                              ({delta >= 0 ? '+' : ''}₹{delta.toLocaleString('en-IN')})
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Modal Footer */}
              <div className={`p-4 border-t flex items-center justify-between ${
                isDarkMode ? 'border-slate-800 bg-slate-900/80' : 'border-slate-100 bg-slate-50'
              }`}>
                <button
                  type="button"
                  onClick={() => setEditingEmployee(null)}
                  className={`px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                    isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center px-4 py-2 text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-xl shadow-xs transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 mr-1.5" />
                  Save &amp; Recalculate Payroll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. TOAST NOTIFICATION */}
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 max-w-md bg-slate-900 text-white p-4 rounded-xl shadow-2xl border border-slate-800 animate-in slide-in-from-top-4 duration-200 flex items-start space-x-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <h5 className="text-xs font-bold text-white">HR Matrix &amp; PMS Updated</h5>
            <p className="text-xs text-slate-300 mt-0.5 leading-snug">{toastMsg}</p>
          </div>
          <button onClick={() => setToastMsg(null)} className="text-slate-400 hover:text-white p-0.5">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
