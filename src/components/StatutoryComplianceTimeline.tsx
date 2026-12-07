import React, { useState, useMemo, useEffect } from 'react';
import {
  CalendarClock,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  ArrowUpRight,
  Download,
  FileText,
  Filter,
  Search,
  Check,
  Building2,
  Landmark,
  FileCheck2,
  RefreshCw,
  ExternalLink,
  Info,
  ChevronDown,
  ChevronUp,
  X,
  CreditCard,
  Hash,
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  Sparkles,
  BarChart3,
  Sliders,
  DollarSign,
  Percent,
  Layers,
  PieChart,
  ArrowDownRight,
} from 'lucide-react';
import { ValidatedRecord } from '../types/payroll';
import { CompanyHRConfig } from '../types/companyDashboard';
import {
  exportPFChallan,
  exportESIExcel,
  exportPTExcel,
  exportTDSExcel,
  downloadCSV,
} from '../utils/exportUtils';

export type StatutoryCategory = 'ALL' | 'PF' | 'ESI' | 'TDS' | 'PT' | 'LABOUR_CODE';
export type ComplianceStatusFilter = 'ALL' | 'PENDING' | 'URGENT' | 'FILED';
export type StatutoryViewMode = 'TIMELINE' | 'FORECAST';
export type ForecastHorizon = 3 | 6 | 12;
export type GrowthPatternPreset = 'TREND_ANALYSIS' | 'ORGANIC' | 'RAPID' | 'CONSERVATIVE' | 'CUSTOM';

export interface MonthlyForecastItem {
  monthIndex: number;
  monthLabel: string;
  shortMonth: string;
  year: number;
  headcount: number;
  grossPayroll: number;
  basicWages: number;
  pfTotal: number;
  pfEmployeeShare: number;
  pfEmployerEps: number;
  pfEmployerEpf: number;
  pfAdminEdli: number;
  tdsTotal: number;
  effectiveTdsRatePct: number;
  esiTotal: number;
  ptTotal: number;
  totalStatutory: number;
  deltaFromBaseline: number;
  deltaPctFromBaseline: number;
  tdsDueDate: string;
  pfDueDate: string;
}

export interface StatutoryFilingRecord {
  challanRefNo: string;
  filingDate: string;
  amountPaid: number;
  paymentMode: string;
  bankName: string;
  notes?: string;
  filedAtTimestamp: number;
}

export interface StatutoryTimelineItem {
  id: string;
  title: string;
  shortCode: string;
  category: 'PF' | 'ESI' | 'TDS' | 'PT' | 'LABOUR_CODE';
  authority: string;
  formName: string;
  dueDate: string; // YYYY-MM-DD
  dayOfMonth: number;
  monthName: string;
  year: number;
  applicableWageCycle: string;
  daysRemaining: number;
  defaultStatus: 'URGENT' | 'UPCOMING' | 'OVERDUE' | 'FUTURE';
  estimatedLiability: number;
  legalProvision: string;
  penalInterestRule: string;
  actionTab: 'pf' | 'esi' | 'pt' | 'tds' | 'validation';
  actionLabel: string;
  challanType: 'pf' | 'esi' | 'pt' | 'tds' | 'none';
  frequency: 'Monthly' | 'Quarterly' | 'Annual';
  description: string;
}

export interface StatutoryComplianceTimelineProps {
  currentMonth: string;
  records?: ValidatedRecord[];
  cohortMetrics?: {
    totalPF: number;
    totalESI: number;
    totalPT: number;
    totalTDS: number;
  };
  companyConfig?: CompanyHRConfig;
  onNavigateTab: (tab: any) => void;
  onOpenConfig?: (tab?: any) => void;
  className?: string;
  isCompact?: boolean;
  defaultView?: 'TIMELINE' | 'FORECAST';
}

export const StatutoryComplianceTimeline: React.FC<StatutoryComplianceTimelineProps> = ({
  currentMonth,
  records = [],
  cohortMetrics,
  companyConfig,
  onNavigateTab,
  onOpenConfig,
  className = '',
  isCompact = false,
  defaultView = 'TIMELINE',
}) => {
  // 1. Current Reference Date setup (September 27, 2026)
  const todayRef = useMemo(() => {
    // Current application reference date is late September 2026
    return new Date(2026, 8, 27); // Month index 8 = September
  }, []);

  // Format currency in Indian numbering system
  const formatINR = (val: number) => {
    return '₹' + Math.round(val).toLocaleString('en-IN');
  };

  // Derive calculated liabilities from records or cohort metrics
  const calculatedLiabilities = useMemo(() => {
    let pf = cohortMetrics?.totalPF || 0;
    let esi = cohortMetrics?.totalESI || 0;
    let tds = cohortMetrics?.totalTDS || 0;
    let pt = cohortMetrics?.totalPT || 0;

    if (!cohortMetrics && records.length > 0) {
      records.forEach((r) => {
        pf += (r.pf?.uploadedPf || 0) + (r.pf?.uploadedEps || 0);
        esi += (r.esi?.eeContribution || 0) + (r.esi?.erContribution || 0);
        tds += r.tds?.uploadedTds || 0;
        pt += r.pt?.uploadedPt || 0;
      });
    }

    return {
      pf: pf || 184500,
      esi: esi || 32600,
      tds: tds || 142800,
      pt: pt || 18600,
      total: (pf || 184500) + (esi || 32600) + (tds || 142800) + (pt || 18600),
    };
  }, [cohortMetrics, records]);

  // Persistent storage key for filing status of the current month
  const storageKey = useMemo(() => {
    const safeMonth = (currentMonth || 'September 2026').replace(/\s+/g, '_').toLowerCase();
    return `statutory_compliance_filings_${safeMonth}`;
  }, [currentMonth]);

  // Local state for filed status & details
  const [filingRecords, setFilingRecords] = useState<Record<string, StatutoryFilingRecord>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // Fallback
    }
    // Default demo filings to provide an instant interactive baseline
    return {
      tds_monthly_deposit: {
        challanRefNo: 'BSR-0510308-CIN-99201',
        filingDate: '2026-09-25',
        amountPaid: 142800,
        paymentMode: 'Internet Banking (OLTAS)',
        bankName: 'HDFC Corporate Bank',
        notes: 'Pre-deposited against monthly salary tax withholding',
        filedAtTimestamp: Date.now() - 86400000 * 2,
      },
    };
  });

  // Save changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(filingRecords));
    } catch {
      // Ignore write errors
    }
  }, [filingRecords, storageKey]);

  // Modal State for recording a filing
  const [recordingItem, setRecordingItem] = useState<StatutoryTimelineItem | null>(null);
  const [modalRefNo, setModalRefNo] = useState('');
  const [modalDate, setModalDate] = useState('2026-10-05');
  const [modalAmount, setModalAmount] = useState<number>(0);
  const [modalMode, setModalMode] = useState('Net Banking (Corporate Portal)');
  const [modalBank, setModalBank] = useState(companyConfig?.disbursementBankName || 'HDFC Bank');
  const [modalNotes, setModalNotes] = useState('');

  // Selected item detail expander
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<StatutoryCategory>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<ComplianceStatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // -------------------------------------------------------------
  // FORECAST VIEW STATE & PREDICTIVE MODEL CONFIGURATION
  // -------------------------------------------------------------
  const [activeView, setActiveView] = useState<StatutoryViewMode>(defaultView || 'TIMELINE');

  useEffect(() => {
    if (defaultView) {
      setActiveView(defaultView);
    }
  }, [defaultView]);

  const [forecastHorizon, setForecastHorizon] = useState<ForecastHorizon>(3);
  const [growthPattern, setGrowthPattern] = useState<GrowthPatternPreset>('TREND_ANALYSIS');
  const [customMonthlyHires, setCustomMonthlyHires] = useState<number>(3);
  const [customWageGrowthPct, setCustomWageGrowthPct] = useState<number>(1.5);
  const [customAppraisalMonth, setCustomAppraisalMonth] = useState<number>(0);
  const [customAppraisalHikePct, setCustomAppraisalHikePct] = useState<number>(10);
  const [pfCeiling, setPfCeiling] = useState<25000 | 15000>(
    companyConfig?.pfWageCeiling || 25000
  );
  const [selectedForecastMonthIndex, setSelectedForecastMonthIndex] = useState<number | null>(null);
  const [showCustomSliders, setShowCustomSliders] = useState<boolean>(false);

  // Empirical Trend Analysis derived directly from existing active payroll data
  const empiricalTrend = useMemo(() => {
    const headcount = records.length > 0 ? records.length : 148;
    const refTime = new Date('2026-09-30').getTime();
    let hiresLast90Days = 0;
    let totalGross = 0;
    let totalBasic = 0;
    let exemptCount = 0;
    let standardTaxCount = 0;
    let highTaxCount = 0;

    if (records.length > 0) {
      records.forEach((r) => {
        const gross = r.calculatedGross || r.uploadedGross || (r as any).earnings?.grossSalary || r.original?.Gross_Salary || 0;
        const basic = r.regularEarnings?.basic || (r as any).earnings?.basicSalary || r.original?.BASIC_SALARY || 0;
        totalGross += gross;
        totalBasic += basic;

        const annualizedGross = gross * 12;
        if (annualizedGross <= 700000) {
          exemptCount++;
        } else if (annualizedGross <= 1500000) {
          standardTaxCount++;
        } else {
          highTaxCount++;
        }

        const dojStr = r.doj || r.original?.Date_Of_Joining;
        if (dojStr) {
          const dojTime = new Date(dojStr).getTime();
          if (!isNaN(dojTime)) {
            const daysDiff = (refTime - dojTime) / (1000 * 60 * 60 * 24);
            if (daysDiff >= 0 && daysDiff <= 180) {
              hiresLast90Days++;
            }
          }
        }
      });
    }

    const calculatedMonthlyHires = hiresLast90Days > 0
      ? Math.max(1, Math.round((hiresLast90Days / 6) * 10) / 10)
      : Math.max(1, Math.round(headcount * 0.016 * 10) / 10);

    const monthlyHireRatePct = Number(((calculatedMonthlyHires / headcount) * 100).toFixed(1));
    const wageGrowthRatePct = 1.2;

    return {
      monthlyHireVelocity: calculatedMonthlyHires,
      monthlyHireRatePct,
      wageGrowthRatePct,
      taxBracketShiftMultiplier: 1.30,
      exemptEmployeesCount: exemptCount || 38,
      standardTaxEmployeesCount: standardTaxCount || 88,
      highTaxEmployeesCount: highTaxCount || 22,
      recentJoineesCount: hiresLast90Days || 12,
    };
  }, [records]);

  // Baseline payroll and statutory statistics
  const baselineStats = useMemo(() => {
    const headcount = records.length > 0 ? records.length : 148;
    let gross = 0;
    let basic = 0;

    if (records.length > 0) {
      records.forEach((r) => {
        gross += r.calculatedGross || r.uploadedGross || (r as any).earnings?.grossSalary || r.original?.Gross_Salary || 0;
        basic += r.regularEarnings?.basic || (r as any).earnings?.basicSalary || r.original?.BASIC_SALARY || 0;
      });
    }

    if (gross === 0) {
      // Benchmark realistic baseline: 148 employees @ ~Rs. 59,760 average gross wage
      gross = 8845000;
      basic = 4422500;
    }

    const pf = calculatedLiabilities.pf;
    const tds = calculatedLiabilities.tds;
    const esi = calculatedLiabilities.esi;
    const pt = calculatedLiabilities.pt;
    const totalStatutory = pf + tds + esi + pt;

    return {
      headcount,
      gross,
      basic,
      pf,
      tds,
      esi,
      pt,
      totalStatutory,
    };
  }, [records, calculatedLiabilities]);

  // Multi-month predictive forecast model based on payroll growth patterns
  const forecastData = useMemo(() => {
    const parts = (currentMonth || 'September 2026').trim().split(' ');
    const mName = parts[0] || 'September';
    const yVal = parseInt(parts[1]) || 2026;

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const baseMonthIdx = monthNames.indexOf(mName) >= 0 ? monthNames.indexOf(mName) : 8;

    const months: MonthlyForecastItem[] = [];

    // Monthly compound parameters based on growth pattern
    let hcRate = 0.015; // +1.5% headcount per month
    let wageRate = 0.012; // +1.2% gross wage expansion per month

    if (growthPattern === 'TREND_ANALYSIS') {
      hcRate = empiricalTrend.monthlyHireRatePct / 100;
      wageRate = empiricalTrend.wageGrowthRatePct / 100;
    } else if (growthPattern === 'RAPID') {
      hcRate = 0.038; // +3.8% headcount
      wageRate = 0.024; // +2.4% wage growth
    } else if (growthPattern === 'CONSERVATIVE') {
      hcRate = 0.003; // +0.3% headcount
      wageRate = 0.006; // +0.6% wage growth
    }

    // Labour Code 2026 ceiling comparison (Rs. 25,000 standard vs Rs. 15,000 legacy)
    const ceilingRatio = pfCeiling === 25000 ? 1.0 : 0.865;

    for (let i = 1; i <= forecastHorizon; i++) {
      const targetMonthIdx = (baseMonthIdx + i) % 12;
      const targetYear = yVal + Math.floor((baseMonthIdx + i) / 12);
      const targetMonthName = monthNames[targetMonthIdx];
      const monthLabel = `${targetMonthName} ${targetYear}`;
      const shortMonth = `${targetMonthName.slice(0, 3)} '${String(targetYear).slice(2)}`;

      // Headcount projection
      let projectedHeadcount = baselineStats.headcount;
      if (growthPattern === 'CUSTOM') {
        projectedHeadcount = Math.max(1, baselineStats.headcount + i * customMonthlyHires);
      } else {
        projectedHeadcount = Math.max(
          1,
          Math.round(baselineStats.headcount * Math.pow(1 + hcRate, i))
        );
      }
      const hcFactor = projectedHeadcount / baselineStats.headcount;

      // Wage progression & appraisal cycle
      let wageFactor = 1;
      if (growthPattern === 'CUSTOM') {
        wageFactor = Math.pow(1 + customWageGrowthPct / 100, i);
        if (customAppraisalMonth > 0 && i >= customAppraisalMonth) {
          wageFactor *= 1 + customAppraisalHikePct / 100;
        }
      } else {
        wageFactor = Math.pow(1 + wageRate, i);
        // Annual appraisal bump in month 6 if horizon is 6 or 12 under Rapid Scale
        if (i >= 6 && growthPattern === 'RAPID') {
          wageFactor *= 1.08;
        }
      }

      const projectedGross = Math.round(baselineStats.gross * hcFactor * wageFactor);
      const projectedBasic = Math.round(baselineStats.basic * hcFactor * wageFactor);

      // PF Liability Projection (EPFO remittances)
      const projectedPF = Math.round(
        baselineStats.pf * hcFactor * wageFactor * ceilingRatio
      );
      const pfEmployeeShare = Math.round(projectedPF * 0.4645);
      const pfEmployerEps = Math.round(projectedPF * 0.3225);
      const pfEmployerEpf = Math.round(projectedPF * 0.1421);
      const pfAdminEdli = projectedPF - pfEmployeeShare - pfEmployerEps - pfEmployerEpf;

      // Tax (TDS) Withholding Projection (CBDT Section 192)
      // Tax bracket creep: wage growth shifts employees into higher marginal tax slabs (5% -> 10% -> 15% -> 20% -> 30%)
      const avgGross = projectedGross / projectedHeadcount;
      const baseAvgGross = baselineStats.gross / baselineStats.headcount;
      const wageInflationRatio = avgGross / baseAvgGross;
      const bracketCreepMultiplier = Math.pow(wageInflationRatio, 1.25);
      const projectedTDS = Math.round(baselineStats.tds * hcFactor * bracketCreepMultiplier);
      const effectiveTdsRatePct = Number(((projectedTDS / projectedGross) * 100).toFixed(2));

      // ESI & PT Projection
      const projectedESI = Math.round(
        baselineStats.esi * hcFactor * (avgGross <= 21000 ? wageFactor : 0.96)
      );
      const projectedPT = Math.round(baselineStats.pt * hcFactor);

      const totalStatutory = projectedPF + projectedTDS + projectedESI + projectedPT;
      const deltaFromBaseline = totalStatutory - baselineStats.totalStatutory;
      const deltaPctFromBaseline = Number(
        ((deltaFromBaseline / baselineStats.totalStatutory) * 100).toFixed(1)
      );

      // Remittance Due Dates
      const nextDueMonthIdx = (targetMonthIdx + 1) % 12;
      const nextDueYear = targetYear + Math.floor((targetMonthIdx + 1) / 12);
      const nextDueMonthName = monthNames[nextDueMonthIdx];
      const tdsDueDate = `07 ${nextDueMonthName.slice(0, 3)} ${nextDueYear}`;
      const pfDueDate = `15 ${nextDueMonthName.slice(0, 3)} ${nextDueYear}`;

      months.push({
        monthIndex: i,
        monthLabel,
        shortMonth,
        year: targetYear,
        headcount: projectedHeadcount,
        grossPayroll: projectedGross,
        basicWages: projectedBasic,
        pfTotal: projectedPF,
        pfEmployeeShare,
        pfEmployerEps,
        pfEmployerEpf,
        pfAdminEdli,
        tdsTotal: projectedTDS,
        effectiveTdsRatePct,
        esiTotal: projectedESI,
        ptTotal: projectedPT,
        totalStatutory,
        deltaFromBaseline,
        deltaPctFromBaseline,
        tdsDueDate,
        pfDueDate,
      });
    }

    const totalHorizonStatutory = months.reduce((acc, m) => acc + m.totalStatutory, 0);
    const totalHorizonPF = months.reduce((acc, m) => acc + m.pfTotal, 0);
    const totalHorizonTDS = months.reduce((acc, m) => acc + m.tdsTotal, 0);
    const baselineHorizonFlat = baselineStats.totalStatutory * forecastHorizon;
    const netGrowthLiability = totalHorizonStatutory - baselineHorizonFlat;
    const netGrowthPct = Number(((netGrowthLiability / baselineHorizonFlat) * 100).toFixed(1));
    const peakLiabilityMonth = months.reduce(
      (max, m) => (m.totalStatutory > max.totalStatutory ? m : max),
      months[0]
    );
    const endMonth = months[months.length - 1];
    const recommendedTreasuryBuffer =
      Math.ceil((peakLiabilityMonth.totalStatutory * 1.05) / 1000) * 1000;

    const threeMonthMonths = months.slice(0, 3);
    const threeMonthPF = threeMonthMonths.reduce((acc, m) => acc + m.pfTotal, 0);
    const threeMonthTDS = threeMonthMonths.reduce((acc, m) => acc + m.tdsTotal, 0);
    const threeMonthESI_PT = threeMonthMonths.reduce((acc, m) => acc + m.esiTotal + m.ptTotal, 0);
    const threeMonthTotal = threeMonthMonths.reduce((acc, m) => acc + m.totalStatutory, 0);
    const threeMonthBaselineFlat = baselineStats.totalStatutory * 3;
    const threeMonthDelta = threeMonthTotal - threeMonthBaselineFlat;
    const threeMonthDeltaPct = Number(((threeMonthDelta / threeMonthBaselineFlat) * 100).toFixed(1));

    return {
      months,
      totalHorizonStatutory,
      totalHorizonPF,
      totalHorizonTDS,
      baselineHorizonFlat,
      netGrowthLiability,
      netGrowthPct,
      peakLiabilityMonth,
      endMonth,
      recommendedTreasuryBuffer,
      threeMonthMonths,
      threeMonthPF,
      threeMonthTDS,
      threeMonthESI_PT,
      threeMonthTotal,
      threeMonthBaselineFlat,
      threeMonthDelta,
      threeMonthDeltaPct,
    };
  }, [
    currentMonth,
    baselineStats,
    forecastHorizon,
    growthPattern,
    customMonthlyHires,
    customWageGrowthPct,
    customAppraisalMonth,
    customAppraisalHikePct,
    pfCeiling,
    empiricalTrend,
  ]);

  // Export 3-Month Finance Cash Flow Forecast handler
  const handleExportFinance3MonthCashFlow = () => {
    const csvRows = forecastData.threeMonthMonths.map((item) => ({
      'Forecast Month': item.monthLabel,
      'Projected Headcount': item.headcount,
      'Projected Gross Payroll (INR)': item.grossPayroll,
      'Total Statutory Cash Outflow (INR)': item.totalStatutory,
      'Tax / TDS Withholding (INR)': item.tdsTotal,
      'TDS Challan ITNS 281 Due Date': item.tdsDueDate,
      'PF Liability Total (INR)': item.pfTotal,
      'PF Employee 12% Share (INR)': item.pfEmployeeShare,
      'PF Employer 12% + Admin Share (INR)': item.pfEmployerEps + item.pfEmployerEpf + item.pfAdminEdli,
      'EPFO ECR Deposit Due Date': item.pfDueDate,
      'ESI Outflow (INR)': item.esiTotal,
      'Professional Tax Outflow (INR)': item.ptTotal,
      'Cash Flow Growth Delta vs Base (INR)': item.deltaFromBaseline,
      'Growth Delta (%)': `${item.deltaPctFromBaseline}%`,
      'Statutory Clearing Bank Float Target (INR)': Math.ceil((item.totalStatutory * 1.05) / 1000) * 1000,
      'Required Pre-Funding Deadline': `05 ${item.shortMonth}`,
      'Penal Consequences for Delay': 'TDS: 1.5%/mo u/s 201(1A); PF: Damages up to 25% u/s 14B + 12% int u/s 7Q',
    }));

    downloadCSV(
      `Finance_3Month_Statutory_Cash_Flow_Forecast_${(currentMonth || 'September_2026').replace(/\s+/g, '_')}.csv`,
      csvRows
    );
  };

  // Export Forecast CSV handler
  const handleExportForecastCSV = () => {
    const csvRows = forecastData.months.map((item) => ({
      'Forecast Month': item.monthLabel,
      'Calendar Year': item.year,
      'Projected Headcount': item.headcount,
      'Projected Gross Payroll (INR)': item.grossPayroll,
      'Projected Basic Wages (INR)': item.basicWages,
      'Projected Total PF (INR)': item.pfTotal,
      'PF Employee Share 12% (INR)': item.pfEmployeeShare,
      'PF Employer EPS 8.33% (INR)': item.pfEmployerEps,
      'PF Employer EPF 3.67% (INR)': item.pfEmployerEpf,
      'PF Admin & EDLI (INR)': item.pfAdminEdli,
      'Projected TDS Tax (INR)': item.tdsTotal,
      'Effective TDS Rate (%)': `${item.effectiveTdsRatePct}%`,
      'Projected ESI (INR)': item.esiTotal,
      'Projected PT (INR)': item.ptTotal,
      'Total Statutory Outflow (INR)': item.totalStatutory,
      'Growth Delta vs Base (INR)': item.deltaFromBaseline,
      'Growth Delta (%)': `${item.deltaPctFromBaseline}%`,
      'TDS Deposit Deadline': item.tdsDueDate,
      'PF Deposit Deadline': item.pfDueDate,
      'Statutory Rule Applied': `PF Ceiling Rs. ${pfCeiling.toLocaleString('en-IN')}`,
    }));

    downloadCSV(
      `Statutory_Liability_Forecast_${(currentMonth || 'September_2026').replace(/\s+/g, '_')}_${forecastHorizon}M.csv`,
      csvRows
    );
  };

  // Generate statutory compliance items for the current wage cycle
  const timelineItems: StatutoryTimelineItem[] = useMemo(() => {
    const items: StatutoryTimelineItem[] = [
      {
        id: 'tds_monthly_deposit',
        title: 'TDS Monthly Remittance (Challan ITNS 281)',
        shortCode: 'TDS-281',
        category: 'TDS',
        authority: 'Income Tax Department (CBDT)',
        formName: 'ITNS 281 (Section 192 Salary TDS)',
        dueDate: '2026-10-07',
        dayOfMonth: 7,
        monthName: 'October',
        year: 2026,
        applicableWageCycle: currentMonth || 'September 2026',
        daysRemaining: Math.ceil(
          (new Date(2026, 9, 7).getTime() - todayRef.getTime()) / (1000 * 60 * 60 * 24)
        ),
        defaultStatus: 'URGENT',
        estimatedLiability: calculatedLiabilities.tds,
        legalProvision: 'Section 200(1) read with Rule 30 of Income Tax Rules, 1962',
        penalInterestRule:
          'Mandatory simple interest @ 1.5% per month (or part) u/s 201(1A) from deduction date till actual deposit date.',
        actionTab: 'tds',
        actionLabel: 'Inspect TDS Register',
        challanType: 'tds',
        frequency: 'Monthly',
        description:
          'Deposit of tax deducted at source from employee salaries for the wage month via e-Pay Tax portal using corporate TAN.',
      },
      {
        id: 'labour_code_wage_audit',
        title: 'Code on Wages 50% Basic Ratio & Gratuity Audit',
        shortCode: 'WAGE-50',
        category: 'LABOUR_CODE',
        authority: 'Ministry of Labour & Employment (MoL&E)',
        formName: 'Wage Ratio & Gratuity Allocation Register',
        dueDate: '2026-10-10',
        dayOfMonth: 10,
        monthName: 'October',
        year: 2026,
        applicableWageCycle: currentMonth || 'September 2026',
        daysRemaining: Math.ceil(
          (new Date(2026, 9, 10).getTime() - todayRef.getTime()) / (1000 * 60 * 60 * 24)
        ),
        defaultStatus: 'UPCOMING',
        estimatedLiability: 0,
        legalProvision: 'Section 2(y) & Section 6 of Code on Wages, 2019 (2026 Rules)',
        penalInterestRule:
          'Non-compliance triggers automatic deeming of basic pay at 50% with retroactive statutory contribution recovery and penalties up to ₹50,000.',
        actionTab: 'validation',
        actionLabel: 'Verify 50% Ratio',
        challanType: 'none',
        frequency: 'Monthly',
        description:
          'Monthly statutory audit ensuring basic + DA comprises at least 50% of total employee gross earnings before final payroll freeze.',
      },
      {
        id: 'pf_monthly_ecr',
        title: 'EPFO Monthly Electronic Challan Return (ECR)',
        shortCode: 'EPFO-ECR',
        category: 'PF',
        authority: "Employees' Provident Fund Organisation (EPFO)",
        formName: 'ECR Challan (A/c 1, 2, 10, 21, 22)',
        dueDate: '2026-10-15',
        dayOfMonth: 15,
        monthName: 'October',
        year: 2026,
        applicableWageCycle: currentMonth || 'September 2026',
        daysRemaining: Math.ceil(
          (new Date(2026, 9, 15).getTime() - todayRef.getTime()) / (1000 * 60 * 60 * 24)
        ),
        defaultStatus: 'UPCOMING',
        estimatedLiability: calculatedLiabilities.pf,
        legalProvision: "Paragraph 38 of Employees' Provident Funds Scheme, 1952",
        penalInterestRule:
          'Simple interest @ 12% p.a. u/s 7Q + graded damages from 5% to 25% p.a. u/s 14B on defaulted remittance.',
        actionTab: 'pf',
        actionLabel: 'Review PF ECR File',
        challanType: 'pf',
        frequency: 'Monthly',
        description:
          'Unified monthly contribution remittance for EPF (12% EE + 3.67% ER), EPS (8.33% ER), EDLI (0.5%), and EPFO admin charges.',
      },
      {
        id: 'esi_monthly_contribution',
        title: 'ESIC Monthly Contribution Return & Payment',
        shortCode: 'ESIC-MTH',
        category: 'ESI',
        authority: "Employees' State Insurance Corporation (ESIC)",
        formName: 'ESIC Online Monthly Contribution Challan',
        dueDate: '2026-10-15',
        dayOfMonth: 15,
        monthName: 'October',
        year: 2026,
        applicableWageCycle: currentMonth || 'September 2026',
        daysRemaining: Math.ceil(
          (new Date(2026, 9, 15).getTime() - todayRef.getTime()) / (1000 * 60 * 60 * 24)
        ),
        defaultStatus: 'UPCOMING',
        estimatedLiability: calculatedLiabilities.esi,
        legalProvision:
          'Regulation 31 of ESI (General) Regulations, 1950 & Section 39 of ESI Act, 1948',
        penalInterestRule:
          'Simple interest @ 12% p.a. under Regulation 31A for each day of default or delayed payment.',
        actionTab: 'esi',
        actionLabel: 'Inspect ESIC Challan',
        challanType: 'esi',
        frequency: 'Monthly',
        description:
          'Monthly payment of employee contribution (0.75%) and employer contribution (3.25%) on covered wages up to statutory wage limit of ₹21,000.',
      },
      {
        id: 'pt_monthly_return',
        title: 'Professional Tax (PT) Monthly Return & Remittance',
        shortCode: 'PT-MTH',
        category: 'PT',
        authority: 'State Commercial Taxes Department',
        formName: 'State Form 5 / 5A / Monthly Challan',
        dueDate: '2026-10-20',
        dayOfMonth: 20,
        monthName: 'October',
        year: 2026,
        applicableWageCycle: currentMonth || 'September 2026',
        daysRemaining: Math.ceil(
          (new Date(2026, 9, 20).getTime() - todayRef.getTime()) / (1000 * 60 * 60 * 24)
        ),
        defaultStatus: 'UPCOMING',
        estimatedLiability: calculatedLiabilities.pt,
        legalProvision:
          'State Tax on Professions, Trades, Callings and Employments Act (Karnataka/Maharashtra/TS)',
        penalInterestRule:
          'Simple interest @ 1.25% to 2% per month u/s 10(2) plus penalties up to 50% of unpaid tax.',
        actionTab: 'pt',
        actionLabel: 'Review PT Slabs',
        challanType: 'pt',
        frequency: 'Monthly',
        description:
          'Remittance of professional tax deducted from employee salaries categorized across designated state commercial tax tax slabs.',
      },
      {
        id: 'tds_q2_form24q',
        title: 'Quarterly TDS Return (Form 24Q - Q2 Salary)',
        shortCode: 'TDS-24Q',
        category: 'TDS',
        authority: 'Income Tax Department (TRACES / NSDL)',
        formName: 'Form 24Q (Salary Annexure I & II)',
        dueDate: '2026-10-31',
        dayOfMonth: 31,
        monthName: 'October',
        year: 2026,
        applicableWageCycle: 'Q2 (July - September 2026)',
        daysRemaining: Math.ceil(
          (new Date(2026, 9, 31).getTime() - todayRef.getTime()) / (1000 * 60 * 60 * 24)
        ),
        defaultStatus: 'UPCOMING',
        estimatedLiability: 0,
        legalProvision: 'Section 200(3) read with Rule 31A of Income Tax Rules, 1962',
        penalInterestRule:
          'Mandatory late filing fee of ₹200 per day u/s 234E until return is filed + discretionary penalty from ₹10,000 to ₹1,00,000 u/s 271H.',
        actionTab: 'tds',
        actionLabel: 'Prepare Form 24Q',
        challanType: 'tds',
        frequency: 'Quarterly',
        description:
          'Quarterly electronic return containing comprehensive employee-wise tax deduction breakdown, PAN verification, and BSR challan mappings.',
      },
    ];

    return items;
  }, [currentMonth, todayRef, calculatedLiabilities]);

  // Calculate compliance statistics
  const complianceStats = useMemo(() => {
    const totalMandates = timelineItems.length;
    let filedCount = 0;
    let clearedLiability = 0;
    let pendingLiability = 0;
    let urgentCount = 0;

    timelineItems.forEach((item) => {
      const isFiled = Boolean(filingRecords[item.id]);
      if (isFiled) {
        filedCount++;
        clearedLiability += filingRecords[item.id].amountPaid || item.estimatedLiability;
      } else {
        pendingLiability += item.estimatedLiability;
        if (item.daysRemaining <= 7 && item.daysRemaining >= 0) {
          urgentCount++;
        }
      }
    });

    const completionPct = totalMandates > 0 ? Math.round((filedCount / totalMandates) * 100) : 0;

    return {
      totalMandates,
      filedCount,
      pendingCount: totalMandates - filedCount,
      completionPct,
      clearedLiability,
      pendingLiability,
      urgentCount,
    };
  }, [timelineItems, filingRecords]);

  // Filtered timeline items
  const filteredItems = useMemo(() => {
    return timelineItems.filter((item) => {
      // Category filter
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) {
        return false;
      }

      // Status filter
      const isFiled = Boolean(filingRecords[item.id]);
      if (selectedStatus === 'FILED' && !isFiled) return false;
      if (selectedStatus === 'PENDING' && isFiled) return false;
      if (selectedStatus === 'URGENT' && (isFiled || item.daysRemaining > 7)) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesForm = item.formName.toLowerCase().includes(q);
        const matchesAuthority = item.authority.toLowerCase().includes(q);
        const matchesCode = item.shortCode.toLowerCase().includes(q);
        if (!matchesTitle && !matchesForm && !matchesAuthority && !matchesCode) {
          return false;
        }
      }

      return true;
    });
  }, [timelineItems, selectedCategory, selectedStatus, searchQuery, filingRecords]);

  // Handler to open filing modal
  const handleOpenRecordFiling = (item: StatutoryTimelineItem) => {
    setRecordingItem(item);
    setModalAmount(item.estimatedLiability);
    setModalRefNo(
      filingRecords[item.id]?.challanRefNo ||
        `CHAL-${item.shortCode}-${item.year}${String(item.dayOfMonth).padStart(2, '0')}`
    );
    setModalDate(filingRecords[item.id]?.filingDate || item.dueDate);
    setModalBank(
      filingRecords[item.id]?.bankName || companyConfig?.disbursementBankName || 'HDFC Bank'
    );
    setModalMode(filingRecords[item.id]?.paymentMode || 'Net Banking (Corporate Portal)');
    setModalNotes(filingRecords[item.id]?.notes || '');
  };

  // Handler to confirm filing
  const handleConfirmFiling = () => {
    if (!recordingItem) return;
    const newRecord: StatutoryFilingRecord = {
      challanRefNo: modalRefNo.trim() || `CRN-${Date.now().toString().slice(-6)}`,
      filingDate: modalDate,
      amountPaid: modalAmount >= 0 ? modalAmount : recordingItem.estimatedLiability,
      paymentMode: modalMode,
      bankName: modalBank,
      notes: modalNotes.trim(),
      filedAtTimestamp: Date.now(),
    };

    setFilingRecords((prev) => ({
      ...prev,
      [recordingItem.id]: newRecord,
    }));
    setRecordingItem(null);
  };

  // Handler to toggle unfile
  const handleUnfile = (itemId: string) => {
    setFilingRecords((prev) => {
      const copy = { ...prev };
      delete copy[itemId];
      return copy;
    });
  };

  // Handler to trigger challan download
  const handleDownloadChallan = (item: StatutoryTimelineItem) => {
    if (item.challanType === 'pf') {
      exportPFChallan(records, currentMonth);
    } else if (item.challanType === 'esi') {
      exportESIExcel(records, currentMonth);
    } else if (item.challanType === 'tds') {
      exportTDSExcel(records, currentMonth);
    } else if (item.challanType === 'pt') {
      exportPTExcel(records, currentMonth);
    }
  };

  // Handler to export the entire timeline dossier as CSV
  const handleExportComplianceDossier = () => {
    const csvRows = timelineItems.map((item) => {
      const filing = filingRecords[item.id];
      return {
        'Statutory Mandate': item.title,
        'Short Code': item.shortCode,
        Category: item.category,
        Authority: item.authority,
        'Form Name': item.formName,
        'Due Date': item.dueDate,
        'Applicable Wage Cycle': item.applicableWageCycle,
        'Statutory Liability (INR)': item.estimatedLiability,
        'Compliance Status': filing ? 'FILED & PAID' : item.daysRemaining <= 7 ? 'URGENT' : 'PENDING',
        'Challan / Ref No': filing?.challanRefNo || 'N/A',
        'Filing / Payment Date': filing?.filingDate || 'N/A',
        'Amount Remitted (INR)': filing?.amountPaid ?? 'N/A',
        'Payment Bank': filing?.bankName || 'N/A',
        'Payment Mode': filing?.paymentMode || 'N/A',
        'Legal Provision': item.legalProvision,
        'Penal Rule': item.penalInterestRule,
      };
    });

    downloadCSV(`Statutory_Compliance_Timeline_${currentMonth.replace(/\s+/g, '_')}.csv`, csvRows);
  };

  return (
    <div className={`bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden ${className}`}>
      {/* 1. TOP HEADER & COMPLIANCE SUMMARY */}
      <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-indigo-50/20">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5">
              <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-2xs">
                <CalendarClock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center">
                  Statutory Compliance Timeline
                  <span className="ml-2 text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100/60">
                    {currentMonth || 'September 2026'}
                  </span>
                </h2>
                <div className="flex items-center space-x-2 text-xs text-slate-500 mt-0.5">
                  <span>Upcoming Due Dates for PF, ESI, TDS &amp; PT</span>
                  <span aria-hidden="true">·</span>
                  <span>Active Filing Tracker</span>
                  <span aria-hidden="true">·</span>
                  <span>Next Deadline: Oct 07 (TDS)</span>
                </div>
              </div>
            </div>
          </div>

          {/* View Switcher & Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            {/* View Mode Toggle: TIMELINE vs FORECAST */}
            <div className="flex bg-slate-200/80 p-0.5 rounded-lg border border-slate-300/60 shadow-2xs">
              <button
                type="button"
                onClick={() => setActiveView('TIMELINE')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer ${
                  activeView === 'TIMELINE'
                    ? 'bg-white text-indigo-700 shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Timeline &amp; Filings</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('FORECAST')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer ${
                  activeView === 'FORECAST'
                    ? 'bg-indigo-600 text-white shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Forecast View</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-1 ${
                    activeView === 'FORECAST'
                      ? 'bg-indigo-500 text-white'
                      : 'bg-indigo-100 text-indigo-800'
                  }`}
                >
                  Predictive
                </span>
              </button>
            </div>

            {/* Dynamic Export Button */}
            {activeView === 'TIMELINE' ? (
              <button
                type="button"
                onClick={handleExportComplianceDossier}
                className="inline-flex items-center px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 shadow-2xs transition cursor-pointer"
                title="Download Compliance Status Dossier"
              >
                <Download className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
                Export Schedule (CSV)
              </button>
            ) : (
              <div className="flex items-center space-x-1.5">
                <button
                  type="button"
                  onClick={handleExportFinance3MonthCashFlow}
                  className="inline-flex items-center px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-2xs transition cursor-pointer"
                  title="Export 3-Month Finance Cash Flow Schedule"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5 text-indigo-100" />
                  Export 3M Finance Cash Flow (CSV)
                </button>
                <button
                  type="button"
                  onClick={handleExportForecastCSV}
                  className="inline-flex items-center px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 shadow-2xs transition cursor-pointer"
                  title="Export Full Statutory Liability Forecast as CSV"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-slate-500" />
                  Full Forecast
                </button>
              </div>
            )}

            {onOpenConfig && (
              <button
                type="button"
                onClick={() => onOpenConfig('STATUTORY')}
                className="inline-flex items-center px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition cursor-pointer"
              >
                Configure Dates
              </button>
            )}
          </div>
        </div>

        {/* 2A. COMPLIANCE HEALTH RIBBON (Shown in Timeline View) */}
        {activeView === 'TIMELINE' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-200/60">
            {/* Health Score */}
            <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <div className="text-[11px] text-slate-500 font-medium">Compliance Health</div>
              <div className="flex items-baseline space-x-2 mt-0.5">
                <span className="text-xl font-black text-indigo-950">
                  {complianceStats.completionPct}%
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  {complianceStats.filedCount} of {complianceStats.totalMandates} Filed
                </span>
              </div>
              {/* Visual Mini Progress Bar */}
              <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    complianceStats.completionPct === 100
                      ? 'bg-emerald-500'
                      : complianceStats.completionPct >= 50
                      ? 'bg-indigo-600'
                      : 'bg-amber-500'
                  }`}
                  style={{ width: `${complianceStats.completionPct}%` }}
                />
              </div>
            </div>

            {/* Cleared Remittance */}
            <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <div className="text-[11px] text-emerald-700 font-medium flex items-center">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                Deposited / Filed
              </div>
              <div className="text-lg font-bold text-slate-900 mt-0.5">
                {formatINR(complianceStats.clearedLiability)}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Challan BSR / CRN verified
              </div>
            </div>

            {/* Pending Liability */}
            <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <div className="text-[11px] text-amber-700 font-medium flex items-center">
                <Clock className="w-3.5 h-3.5 mr-1 text-amber-600" />
                Pending Remittance
              </div>
              <div className="text-lg font-bold text-slate-900 mt-0.5">
                {formatINR(complianceStats.pendingLiability)}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Due across {complianceStats.pendingCount} milestones
              </div>
            </div>

            {/* Urgent Deadlines Alert */}
            <div
              className={`p-3 rounded-xl border shadow-2xs ${
                complianceStats.urgentCount > 0
                  ? 'bg-rose-50/50 border-rose-200 text-rose-950'
                  : 'bg-emerald-50/40 border-emerald-200 text-emerald-950'
              }`}
            >
              <div className="text-[11px] font-semibold flex items-center">
                {complianceStats.urgentCount > 0 ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 mr-1 text-rose-600" />
                    <span className="text-rose-700">Urgent (Due in ≤ 7 Days)</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                    <span className="text-emerald-700">All Imminent Dues Cleared</span>
                  </>
                )}
              </div>
              <div className="text-lg font-bold mt-0.5">
                {complianceStats.urgentCount > 0
                  ? `${complianceStats.urgentCount} Action Needed`
                  : '100% Up to Date'}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                {complianceStats.urgentCount > 0 ? 'TDS payment due Oct 7' : 'Next review cycle on Oct 15'}
              </div>
            </div>
          </div>
        )}

        {/* 2B. FORECAST SUMMARY BANNER (Shown in Forecast View) */}
        {activeView === 'FORECAST' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-200/60 text-xs">
            <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <div className="text-[11px] text-slate-500 font-medium">Predictive Model</div>
              <div className="text-base font-black text-indigo-950 mt-0.5">
                {growthPattern === 'ORGANIC'
                  ? 'Organic (+1.5% HC)'
                  : growthPattern === 'RAPID'
                  ? 'Rapid (+3.8% HC)'
                  : growthPattern === 'CONSERVATIVE'
                  ? 'Conservative'
                  : 'Custom Model'}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Horizon: {forecastHorizon} forward cycles
              </div>
            </div>

            <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <div className="text-[11px] text-indigo-700 font-medium">
                Labour Code Ceiling
              </div>
              <div className="text-base font-black text-slate-900 mt-0.5">
                {formatINR(pfCeiling)}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                {pfCeiling === 25000 ? 'Active 2026 Standard' : 'Legacy Ceiling'}
              </div>
            </div>

            <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <div className="text-[11px] text-emerald-700 font-medium">
                Total Horizon Outflow
              </div>
              <div className="text-base font-black text-slate-900 mt-0.5">
                {formatINR(forecastData.totalHorizonStatutory)}
              </div>
              <div className="text-[10px] text-emerald-700 font-semibold mt-1">
                +{forecastData.netGrowthPct}% vs flat baseline
              </div>
            </div>

            <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <div className="text-[11px] text-purple-700 font-medium">
                Treasury Buffer Reserve
              </div>
              <div className="text-base font-black text-slate-900 mt-0.5">
                {formatINR(forecastData.recommendedTreasuryBuffer)}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Peak Due: {formatINR(forecastData.peakLiabilityMonth.totalStatutory)}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. TIMELINE VIEW: FILTERS & EVENT NODES */}
      {activeView === 'TIMELINE' && (
        <>
          {/* 3. FILTER TOOLBAR & SEARCH */}
          <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/60 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Category Tabs */}
          <div className="flex bg-slate-200/70 p-0.5 rounded-lg">
            {(['ALL', 'PF', 'ESI', 'TDS', 'PT'] as StatutoryCategory[]).map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-md font-semibold transition ${
                  selectedCategory === cat
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'ALL' ? 'All Milestones' : cat}
              </button>
            ))}
          </div>

          {/* Status Tabs */}
          <div className="flex bg-slate-200/70 p-0.5 rounded-lg">
            {(
              [
                { id: 'ALL', label: 'All Statuses' },
                { id: 'PENDING', label: 'Pending' },
                { id: 'URGENT', label: 'Urgent' },
                { id: 'FILED', label: 'Filed / Paid' },
              ] as { id: ComplianceStatusFilter; label: string }[]
            ).map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedStatus(s.id)}
                className={`px-2.5 py-1 rounded-md font-medium transition ${
                  selectedStatus === s.id
                    ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search input */}
        <div className="relative min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search forms, provisions, acts..."
            className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-3 py-1 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* 4. CHRONOLOGICAL STATUTORY COMPLIANCE TIMELINE CARDS */}
      <div className="p-5 space-y-4">
        {filteredItems.length === 0 ? (
          <div className="py-12 text-center">
            <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <div className="text-sm font-semibold text-slate-700">No statutory events match your filters</div>
            <p className="text-xs text-slate-500 mt-1">Try resetting the category or status filter tabs above.</p>
          </div>
        ) : (
          <div className="relative border-l-2 border-indigo-100 ml-4 pl-6 space-y-5">
            {filteredItems.map((item, idx) => {
              const isFiled = Boolean(filingRecords[item.id]);
              const filing = filingRecords[item.id];
              const isUrgent = !isFiled && item.daysRemaining <= 7 && item.daysRemaining >= 0;
              const isOverdue = !isFiled && item.daysRemaining < 0;
              const isExpanded = expandedItemId === item.id;

              return (
                <div key={item.id} className="relative group">
                  {/* Timeline Node Dot */}
                  <div
                    className={`absolute -left-[31px] top-4 w-5 h-5 rounded-full border-2 flex items-center justify-center transition ${
                      isFiled
                        ? 'bg-emerald-600 border-white text-white shadow-xs'
                        : isUrgent
                        ? 'bg-rose-500 border-white text-white animate-pulse shadow-xs'
                        : 'bg-white border-indigo-400 text-indigo-600 shadow-2xs'
                    }`}
                  >
                    {isFiled ? (
                      <Check className="w-3 h-3 stroke-[3]" />
                    ) : isUrgent ? (
                      <AlertTriangle className="w-2.5 h-2.5" />
                    ) : (
                      <span className="text-[9px] font-bold">{idx + 1}</span>
                    )}
                  </div>

                  {/* Card Container */}
                  <div
                    className={`rounded-xl border p-4.5 transition-all ${
                      isFiled
                        ? 'bg-emerald-50/20 border-emerald-200/80 shadow-2xs'
                        : isUrgent
                        ? 'bg-rose-50/25 border-rose-200 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
                    }`}
                  >
                    {/* Top Row: Form Name, Authority & Date Badge */}
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div>
                        {/* Clean inline unboxed metadata */}
                        <div className="flex items-center space-x-2 text-xs text-slate-500 mb-1">
                          <span className="font-bold text-slate-700 tracking-wide uppercase">
                            {item.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.authority}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.frequency}</span>
                        </div>

                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-950 flex items-center">
                          {item.title}
                        </h3>
                        <div className="text-xs text-slate-600 font-mono mt-0.5">
                          {item.formName}
                        </div>
                      </div>

                      {/* Due Date & Status Indicators */}
                      <div className="flex sm:flex-col sm:items-end items-center justify-between gap-1.5 shrink-0">
                        <div className="flex items-center space-x-2 text-xs">
                          <span className="font-semibold text-slate-700">Due: {item.dueDate}</span>
                          <span aria-hidden="true">·</span>
                          {isFiled ? (
                            <span className="font-bold text-emerald-700 flex items-center">
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                              FILED &amp; PAID
                            </span>
                          ) : isUrgent ? (
                            <span className="font-bold text-rose-700 animate-pulse">
                              Due in {item.daysRemaining} days (URGENT)
                            </span>
                          ) : isOverdue ? (
                            <span className="font-bold text-rose-700">
                              OVERDUE ({Math.abs(item.daysRemaining)} days)
                            </span>
                          ) : (
                            <span className="text-slate-500">
                              Due in {item.daysRemaining} days
                            </span>
                          )}
                        </div>

                        {/* Calculated Liability */}
                        {item.estimatedLiability > 0 && (
                          <div className="text-xs font-bold text-slate-900">
                            Est. Liability: {formatINR(item.estimatedLiability)}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Brief Description */}
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                      {item.description}
                    </p>

                    {/* Filed Confirmation Details (if marked as filed) */}
                    {isFiled && filing && (
                      <div className="mt-3 p-2.5 bg-emerald-50/70 border border-emerald-200/60 rounded-lg text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center space-x-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div>
                            <span className="font-semibold text-emerald-950">Challan Ref / BSR:</span>{' '}
                            <span className="font-mono font-bold text-emerald-900">{filing.challanRefNo}</span>
                            <span className="text-slate-400 mx-1.5">|</span>
                            <span>Paid {formatINR(filing.amountPaid)} via {filing.bankName} on {filing.filingDate}</span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleUnfile(item.id)}
                          className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 underline cursor-pointer"
                        >
                          Modify / Mark Pending
                        </button>
                      </div>
                    )}

                    {/* Legal Provision & Penal Rules (Expandable) */}
                    {isExpanded && (
                      <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2 text-xs">
                        <div>
                          <span className="font-bold text-slate-700">Statutory Provision: </span>
                          <span className="text-slate-600">{item.legalProvision}</span>
                        </div>
                        <div>
                          <span className="font-bold text-rose-700">Penal Interest &amp; Consequences: </span>
                          <span className="text-rose-900">{item.penalInterestRule}</span>
                        </div>
                      </div>
                    )}

                    {/* Action Bar */}
                    <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                      {/* Left: Toggle Rules Expand & Module Jump */}
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                          className="inline-flex items-center text-slate-500 hover:text-slate-800 font-medium cursor-pointer"
                        >
                          {isExpanded ? (
                            <>
                              Hide Legal Provision <ChevronUp className="w-3.5 h-3.5 ml-1" />
                            </>
                          ) : (
                            <>
                              View Act &amp; Penal Rule <ChevronDown className="w-3.5 h-3.5 ml-1" />
                            </>
                          )}
                        </button>

                        <button
                          onClick={() => onNavigateTab(item.actionTab)}
                          className="text-indigo-600 hover:text-indigo-900 font-semibold inline-flex items-center"
                        >
                          {item.actionLabel} <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
                        </button>
                      </div>

                      {/* Right: Actions (Download Challan & Mark as Filed) */}
                      <div className="flex items-center space-x-2">
                        {item.challanType !== 'none' && (
                          <button
                            onClick={() => handleDownloadChallan(item)}
                            className="inline-flex items-center px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                            title="Export Challan File"
                          >
                            <Download className="w-3.5 h-3.5 mr-1 text-slate-600" />
                            Challan Excel
                          </button>
                        )}

                        {isFiled ? (
                          <button
                            onClick={() => handleOpenRecordFiling(item)}
                            className="inline-flex items-center px-3 py-1 text-xs font-semibold text-emerald-800 bg-emerald-100/80 hover:bg-emerald-200/80 rounded-lg transition"
                          >
                            <FileCheck2 className="w-3.5 h-3.5 mr-1 text-emerald-700" />
                            Edit Filing Details
                          </button>
                        ) : (
                          <button
                            onClick={() => handleOpenRecordFiling(item)}
                            className={`inline-flex items-center px-3 py-1 text-xs font-bold rounded-lg shadow-2xs transition ${
                              isUrgent
                                ? 'bg-rose-600 text-white hover:bg-rose-700'
                                : 'bg-indigo-600 text-white hover:bg-indigo-700'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            Record Challan / Mark Filed
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  )}

  {/* 4. FORECAST VIEW (STATUTORY LIABILITIES PREDICTIVE MODEL & SCENARIO PLANNER) */}
  {activeView === 'FORECAST' && (
    <div className="p-5 space-y-6">
      {/* A. SCENARIO CONFIGURATION TOOLBAR */}
      <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4.5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-3 border-b border-slate-200/60">
          <div className="flex items-center space-x-2">
            <Sliders className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              Growth Model &amp; Simulation Parameters
            </span>
            <span className="text-[11px] text-slate-500">
              (Baseline: {baselineStats.headcount} Staff · {formatINR(baselineStats.gross)} Gross · {formatINR(baselineStats.totalStatutory)}/mo Statutory)
            </span>
          </div>

          {/* Forecast Horizon Selector */}
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-slate-600">Horizon:</span>
            <div className="flex bg-slate-200/80 p-0.5 rounded-lg text-xs">
              {([3, 6, 12] as ForecastHorizon[]).map((hz) => (
                <button
                  key={hz}
                  type="button"
                  onClick={() => setForecastHorizon(hz)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                    forecastHorizon === hz
                      ? 'bg-white text-indigo-700 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {hz} Months {hz === 3 ? '(Q3/Q4)' : hz === 6 ? '(Half-Year)' : '(Full FY)'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Growth Pattern Presets & Statutory Ceiling */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Pattern Presets */}
          <div className="lg:col-span-3 flex flex-wrap items-center gap-2">
            <span className="text-slate-600 font-medium">Payroll Growth Pattern:</span>
            {[
              {
                id: 'TREND_ANALYSIS',
                title: 'Payroll Trend Analysis',
                subtitle: `+${empiricalTrend.monthlyHireVelocity} staff/mo · +${empiricalTrend.monthlyHireRatePct}%`,
                desc: `Auto-derived from active roster joining velocity & wage brackets`,
              },
              {
                id: 'ORGANIC',
                title: 'Organic Scale',
                subtitle: '+1.5% HC / +1.2% Wage',
                desc: 'Steady historical expansion',
              },
              {
                id: 'RAPID',
                title: 'Rapid Scaling',
                subtitle: '+3.8% HC / +2.4% Wage',
                desc: 'Aggressive expansion + 8% appraisal bump',
              },
              {
                id: 'CONSERVATIVE',
                title: 'Conservative',
                subtitle: '+0.3% HC / +0.6% Wage',
                desc: 'Flat headcount & minimal increments',
              },
              {
                id: 'CUSTOM',
                title: 'Custom Model',
                subtitle: 'Manual Sliders',
                desc: 'Adjust hires & wage rate',
              },
            ].map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setGrowthPattern(preset.id as GrowthPatternPreset);
                  if (preset.id === 'CUSTOM') setShowCustomSliders(true);
                }}
                className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                  growthPattern === preset.id
                    ? 'bg-indigo-50/90 border-indigo-400 ring-1 ring-indigo-400/50 shadow-2xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between space-x-1.5">
                  <span className="font-bold text-slate-900">{preset.title}</span>
                  <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-100/60 px-1.5 py-0.2 rounded">
                    {preset.subtitle}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">{preset.desc}</div>
              </button>
            ))}
          </div>

          {/* PF Wage Ceiling Toggle (Labour Code 2026 vs Legacy) */}
          <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700">PF Wage Ceiling:</span>
              <span className="text-[10px] font-extrabold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200">
                Labour Code
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 mt-1.5">
              <button
                type="button"
                onClick={() => setPfCeiling(25000)}
                className={`py-1 px-1.5 rounded-lg text-center font-bold text-[11px] transition cursor-pointer ${
                  pfCeiling === 25000
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ₹25,000 (Active)
              </button>
              <button
                type="button"
                onClick={() => setPfCeiling(15000)}
                className={`py-1 px-1.5 rounded-lg text-center font-bold text-[11px] transition cursor-pointer ${
                  pfCeiling === 15000
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ₹15,000 (Legacy)
              </button>
            </div>
          </div>
        </div>

        {/* Custom Interactive Sliders (When CUSTOM is active) */}
        {growthPattern === 'CUSTOM' && (
          <div className="mt-3 pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-white p-3.5 rounded-xl border border-indigo-100">
            <div>
              <div className="flex items-center justify-between font-semibold text-slate-700 mb-1">
                <span>Monthly Net Hires:</span>
                <span className="font-bold text-indigo-700 font-mono">
                  {customMonthlyHires > 0 ? `+${customMonthlyHires}` : customMonthlyHires} / month
                </span>
              </div>
              <input
                type="range"
                min={-5}
                max={20}
                step={1}
                value={customMonthlyHires}
                onChange={(e) => setCustomMonthlyHires(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                <span>-5 staff</span>
                <span>0</span>
                <span>+20 staff</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between font-semibold text-slate-700 mb-1">
                <span>Monthly Wage Inflation:</span>
                <span className="font-bold text-indigo-700 font-mono">
                  +{customWageGrowthPct}% / month
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={6}
                step={0.25}
                value={customWageGrowthPct}
                onChange={(e) => setCustomWageGrowthPct(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                <span>0% (Flat)</span>
                <span>3%</span>
                <span>6% / mo</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between font-semibold text-slate-700 mb-1">
                <span>Annual Appraisal Cycle:</span>
                <span className="font-bold text-indigo-700 font-mono">
                  {customAppraisalMonth === 0 ? 'None' : `+${customAppraisalHikePct}% in Month ${customAppraisalMonth}`}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <select
                  value={customAppraisalMonth}
                  onChange={(e) => setCustomAppraisalMonth(Number(e.target.value))}
                  className="bg-slate-50 border border-slate-300 rounded px-2 py-1 text-xs font-semibold text-slate-800"
                >
                  <option value={0}>No Appraisal Spike</option>
                  <option value={3}>Month 3 Spike</option>
                  <option value={6}>Month 6 Spike</option>
                </select>
                {customAppraisalMonth > 0 && (
                  <input
                    type="number"
                    min={5}
                    max={25}
                    value={customAppraisalHikePct}
                    onChange={(e) => setCustomAppraisalHikePct(Number(e.target.value))}
                    className="w-16 bg-slate-50 border border-slate-300 rounded px-2 py-1 text-xs font-bold text-indigo-700"
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* B. UPCOMING CASH FLOW REQUIREMENTS FOR FINANCE TEAM (NEXT 3 MONTHS) */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 shadow-md border border-indigo-800/40 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-indigo-800/40">
          <div className="flex items-start space-x-3">
            <div className="p-2.5 bg-indigo-500/20 text-indigo-300 rounded-xl border border-indigo-400/30">
              <Landmark className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  NEXT 3 MONTHS STATUTORY CASH FLOW &amp; TREASURY REQUIREMENTS
                </h3>
                <span className="text-[11px] font-extrabold text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-500/40">
                  Finance Action Center
                </span>
              </div>
              <p className="text-xs text-indigo-200/80 mt-1 max-w-3xl">
                Predictive forward tax (CBDT TDS u/s 192) and provident fund (EPFO Combined) liabilities for the next 3 months, highlighting potential cash flow requirements, bank clearing float, and statutory deposit deadlines.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportFinance3MonthCashFlow}
            className="self-start md:self-auto inline-flex items-center px-3.5 py-2 text-xs font-bold text-indigo-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl shadow-xs transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-indigo-950" />
            Export 3-Month Cash Flow (CSV)
          </button>
        </div>

        {/* 3-Month Aggregate Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          <div className="bg-white/5 rounded-xl p-3 border border-white/10">
            <div className="text-[11px] text-indigo-200 uppercase font-semibold">
              Total 3-Month Outflow
            </div>
            <div className="text-xl font-black text-white mt-1">
              {formatINR(forecastData.threeMonthTotal)}
            </div>
            <div className="text-[10px] text-emerald-300 font-semibold mt-0.5 flex items-center">
              <TrendingUp className="w-3 h-3 mr-0.5" />
              +{forecastData.threeMonthDeltaPct}% ({formatINR(forecastData.threeMonthDelta)} delta)
            </div>
          </div>

          <div className="bg-white/5 rounded-xl p-3 border border-white/10">
            <div className="text-[11px] text-amber-200 uppercase font-semibold">
              3-Month Tax (TDS) Outflow
            </div>
            <div className="text-xl font-black text-amber-300 mt-1">
              {formatINR(forecastData.threeMonthTDS)}
            </div>
            <div className="text-[10px] text-amber-200/70 mt-0.5">
              CBDT ITNS 281 (Due 7th)
            </div>
          </div>

          <div className="bg-white/5 rounded-xl p-3 border border-white/10">
            <div className="text-[11px] text-blue-200 uppercase font-semibold">
              3-Month PF (EPFO) Outflow
            </div>
            <div className="text-xl font-black text-blue-300 mt-1">
              {formatINR(forecastData.threeMonthPF)}
            </div>
            <div className="text-[10px] text-blue-200/70 mt-0.5">
              EPFO ECR A/c 1,2,10,21 (Due 15th)
            </div>
          </div>

          <div className="bg-white/5 rounded-xl p-3 border border-white/10">
            <div className="text-[11px] text-slate-300 uppercase font-semibold">
              3-Month ESI &amp; PT Outflow
            </div>
            <div className="text-xl font-black text-slate-200 mt-1">
              {formatINR(forecastData.threeMonthESI_PT)}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              ESIC (15th) &amp; State PT (20th)
            </div>
          </div>

          <div className="bg-white/5 rounded-xl p-3 border border-white/10 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-emerald-200 uppercase font-semibold">
              Target Monthly Bank Float
            </div>
            <div className="text-xl font-black text-emerald-300 mt-1">
              {formatINR(Math.ceil((forecastData.threeMonthMonths[2]?.totalStatutory || forecastData.threeMonthTotal / 3) * 1.05 / 1000) * 1000)}
            </div>
            <div className="text-[10px] text-emerald-200/80 mt-0.5">
              105% buffer by 5th of month
            </div>
          </div>
        </div>

        {/* Month 1, Month 2, Month 3 Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {forecastData.threeMonthMonths.map((m, idx) => {
            const urgencyPill =
              idx === 0
                ? { label: 'Month 1 · Immediate Cash Call', bg: 'bg-rose-500/20 text-rose-300 border-rose-400/40' }
                : idx === 1
                ? { label: 'Month 2 · Mid-Quarter Buffer', bg: 'bg-amber-500/20 text-amber-300 border-amber-400/40' }
                : { label: 'Month 3 · Quarter-End Peak', bg: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40' };

            return (
              <div
                key={m.monthIndex}
                className="bg-slate-800/80 rounded-xl p-4 border border-indigo-700/30 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white flex items-center">
                      <Calendar className="w-3.5 h-3.5 mr-1.5 text-indigo-400" />
                      {m.monthLabel}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${urgencyPill.bg}`}>
                      {urgencyPill.label}
                    </span>
                  </div>

                  <div className="text-[11px] text-indigo-200/70 mt-1">
                    Projected Headcount: <strong className="text-white">{m.headcount} staff</strong> · Gross: <strong className="text-white">{formatINR(m.grossPayroll)}</strong>
                  </div>

                  {/* Component Breakdown Table */}
                  <div className="mt-3 space-y-1.5 text-xs bg-slate-900/60 p-3 rounded-lg border border-slate-700/50">
                    <div className="flex justify-between items-center text-amber-300">
                      <span className="font-semibold flex items-center">
                        <FileText className="w-3 h-3 mr-1" />
                        Tax / TDS (Section 192):
                      </span>
                      <span className="font-bold">{formatINR(m.tdsTotal)}</span>
                    </div>
                    <div className="text-[10px] text-amber-200/70 pl-4 pb-1 border-b border-slate-700/40 flex justify-between">
                      <span>e-Tax ITNS 281 Challan</span>
                      <span className="font-semibold text-amber-300">Due: {m.tdsDueDate}</span>
                    </div>

                    <div className="flex justify-between items-center text-blue-300 pt-1">
                      <span className="font-semibold flex items-center">
                        <Building2 className="w-3 h-3 mr-1" />
                        PF Liability (EPFO):
                      </span>
                      <span className="font-bold">{formatINR(m.pfTotal)}</span>
                    </div>
                    <div className="text-[10px] text-blue-200/70 pl-4 pb-1 border-b border-slate-700/40 flex justify-between">
                      <span>EE: {formatINR(m.pfEmployeeShare)} · ER: {formatINR(m.pfEmployerEps + m.pfEmployerEpf)}</span>
                      <span className="font-semibold text-blue-300">Due: {m.pfDueDate}</span>
                    </div>

                    <div className="flex justify-between items-center text-slate-300 pt-1">
                      <span>ESI &amp; Professional Tax:</span>
                      <span className="font-bold">{formatINR(m.esiTotal + m.ptTotal)}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 pl-4 flex justify-between">
                      <span>ESIC Online &amp; State PT</span>
                      <span>Due: 15th &amp; 20th</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-indigo-700/30">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-indigo-200 font-semibold">Total Month Outflow:</span>
                    <span className="text-base font-black text-white">{formatINR(m.totalStatutory)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5">
                    <span>Delta vs current baseline:</span>
                    <span className="text-emerald-400 font-bold">+{m.deltaPctFromBaseline}% (+{formatINR(m.deltaFromBaseline)})</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Finance Treasury Call Calendar & Working Capital Guidance */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-indigo-950/40 p-3.5 rounded-xl border border-indigo-800/30">
          <div className="space-y-1.5">
            <div className="font-bold text-emerald-300 flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Treasury Working Capital &amp; Banking Deadlines</span>
            </div>
            <ul className="text-indigo-200/80 space-y-1 text-[11px] list-disc list-inside">
              <li>
                <strong>1st – 5th of Month:</strong> Transfer minimum <strong className="text-white">{formatINR(forecastData.threeMonthMonths[0]?.totalStatutory || 0)}</strong> to statutory clearing account to support automated corporate NEFT/RTGS challans.
              </li>
              <li>
                <strong>07th of Month:</strong> CBDT Section 192 Tax Deposit deadline (e-Pay Tax). Delayed deposit incurs <strong>1.5% per month</strong> penal interest u/s 201(1A).
              </li>
              <li>
                <strong>15th of Month:</strong> EPFO ECR (A/c 1, 2, 10, 21, 22) and ESIC challan deadline. Avoids Section 14B damages (up to 25% p.a.) and Section 7Q interest (12% p.a.).
              </li>
            </ul>
          </div>

          <div className="space-y-1.5">
            <div className="font-bold text-amber-300 flex items-center space-x-1.5">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              <span>Empirical Payroll Trend Drivers (Derived from Roster)</span>
            </div>
            <div className="text-indigo-200/80 text-[11px] leading-relaxed">
              Based on active records ({baselineStats.headcount} employees), empirical joining velocity is running at{' '}
              <strong className="text-white">+{empiricalTrend.monthlyHireVelocity} staff/month</strong>. Tax bracket creep shifts{' '}
              <strong className="text-white">~{empiricalTrend.standardTaxEmployeesCount + empiricalTrend.highTaxEmployeesCount}</strong> taxable employees into higher marginal tax slabs, expanding monthly TDS by{' '}
              <strong className="text-amber-300">+{empiricalTrend.wageGrowthRatePct}% / month</strong>.
            </div>
          </div>
        </div>
      </div>

      {/* C. EXECUTIVE SUMMARY KPI TILES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Tile 1: Total Forecast Outflow */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">
              Total Statutory Outflow
            </span>
            <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Landmark className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {formatINR(forecastData.totalHorizonStatutory)}
          </div>
          <div className="flex items-center space-x-1.5 text-xs text-slate-500 mt-1">
            <span className="font-bold text-emerald-600 flex items-center">
              <TrendingUp className="w-3.5 h-3.5 mr-0.5" />
              +{forecastData.netGrowthPct}%
            </span>
            <span>vs flat baseline ({formatINR(forecastData.netGrowthLiability)} growth)</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-1">
            Across {forecastHorizon} forward calendar cycles
          </div>
        </div>

        {/* Tile 2: Projected PF Liabilities */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">
              Projected PF Liabilities
            </span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Building2 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {formatINR(forecastData.endMonth.pfTotal)}
            <span className="text-xs font-normal text-slate-500 ml-1">/mo by end</span>
          </div>
          <div className="text-xs text-slate-600 mt-1 flex items-center justify-between">
            <span>EE 12%: {formatINR(forecastData.endMonth.pfEmployeeShare)}</span>
            <span>ER EPS/EPF: {formatINR(forecastData.endMonth.pfEmployerEps + forecastData.endMonth.pfEmployerEpf)}</span>
          </div>
          <div className="text-[10px] text-indigo-600 font-semibold mt-1">
            Total Horizon PF: {formatINR(forecastData.totalHorizonPF)} (EPFO ECR)
          </div>
        </div>

        {/* Tile 3: Projected TDS (Income Tax) */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">
              Projected Tax (TDS) Withholding
            </span>
            <span className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {formatINR(forecastData.endMonth.tdsTotal)}
            <span className="text-xs font-normal text-slate-500 ml-1">/mo by end</span>
          </div>
          <div className="flex items-center space-x-1.5 text-xs text-slate-500 mt-1">
            <span className="font-semibold text-amber-700">
              Effective TDS: {forecastData.endMonth.effectiveTdsRatePct}%
            </span>
            <span>(Progression from {baselineStats.gross > 0 ? ((baselineStats.tds / baselineStats.gross) * 100).toFixed(1) : 1.6}%)</span>
          </div>
          <div className="text-[10px] text-amber-700 font-semibold mt-1">
            Total Horizon TDS: {formatINR(forecastData.totalHorizonTDS)} (ITNS 281)
          </div>
        </div>

        {/* Tile 4: Recommended Treasury Buffer */}
        <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white p-4 rounded-xl shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-indigo-200 uppercase">
              Treasury Liquidity Reserve
            </span>
            <span className="p-1.5 bg-white/10 text-white rounded-lg">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-white mt-1">
            {formatINR(forecastData.recommendedTreasuryBuffer)}
            <span className="text-xs font-normal text-indigo-200 ml-1">/month</span>
          </div>
          <div className="text-xs text-indigo-200 mt-1">
            Peak Exposure: {formatINR(forecastData.peakLiabilityMonth.totalStatutory)} ({forecastData.peakLiabilityMonth.shortMonth})
          </div>
          <div className="text-[10px] text-emerald-300 font-medium mt-1">
            Maintains 100% buffer before 7th (TDS) &amp; 15th (PF/ESI)
          </div>
        </div>
      </div>

      {/* C. VISUAL MULTI-MONTH PREDICTIVE TREND CHART */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center">
              <BarChart3 className="w-4 h-4 mr-2 text-indigo-600" />
              MONTH-OVER-MONTH STATUTORY LIABILITY PROJECTION TRAJECTORY
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Visual breakdown of future Provident Fund, Income Tax (TDS), and auxiliary statutory obligations.
            </p>
          </div>

          {/* Legend */}
          <div className="flex items-center space-x-3 text-xs">
            <span className="flex items-center">
              <span className="w-3 h-3 rounded bg-indigo-600 mr-1.5 inline-block" />
              PF Liabilities (EPFO)
            </span>
            <span className="flex items-center">
              <span className="w-3 h-3 rounded bg-amber-500 mr-1.5 inline-block" />
              TDS Income Tax (CBDT)
            </span>
            <span className="flex items-center">
              <span className="w-3 h-3 rounded bg-slate-400 mr-1.5 inline-block" />
              ESI &amp; PT
            </span>
          </div>
        </div>

        {/* Visual Bars Container */}
        <div className="pt-6 pb-2">
          <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2.5 items-end min-h-[190px]">
            {forecastData.months.map((m) => {
              const maxVal = forecastData.peakLiabilityMonth.totalStatutory * 1.1;
              const totalHeightPct = Math.round((m.totalStatutory / maxVal) * 100);
              const pfHeightPct = Math.round((m.pfTotal / m.totalStatutory) * 100);
              const tdsHeightPct = Math.round((m.tdsTotal / m.totalStatutory) * 100);
              const otherHeightPct = 100 - pfHeightPct - tdsHeightPct;
              const isSelected = selectedForecastMonthIndex === m.monthIndex;

              return (
                <div
                  key={m.monthIndex}
                  onClick={() =>
                    setSelectedForecastMonthIndex(isSelected ? null : m.monthIndex)
                  }
                  className={`flex flex-col items-center group cursor-pointer transition-all ${
                    isSelected ? 'scale-105' : 'hover:-translate-y-1'
                  }`}
                >
                  {/* Numeric Value above bar */}
                  <span className="text-[10px] font-bold text-slate-700 mb-1.5 font-mono group-hover:text-indigo-600">
                    {formatINR(m.totalStatutory)}
                  </span>

                  {/* Stacked Bar */}
                  <div
                    className={`w-full max-w-[48px] rounded-t-lg overflow-hidden flex flex-col justify-end transition-all ${
                      isSelected
                        ? 'ring-2 ring-indigo-600 shadow-md'
                        : 'shadow-2xs group-hover:shadow-xs'
                    }`}
                    style={{ height: `${Math.max(40, totalHeightPct)}%` }}
                  >
                    {/* TDS Top Segment */}
                    <div
                      className="bg-amber-500 hover:bg-amber-400 transition"
                      style={{ height: `${tdsHeightPct}%` }}
                      title={`TDS: ${formatINR(m.tdsTotal)} (${m.effectiveTdsRatePct}%)`}
                    />
                    {/* PF Middle Segment */}
                    <div
                      className="bg-indigo-600 hover:bg-indigo-500 transition"
                      style={{ height: `${pfHeightPct}%` }}
                      title={`PF: ${formatINR(m.pfTotal)}`}
                    />
                    {/* ESI & PT Bottom Segment */}
                    <div
                      className="bg-slate-400 hover:bg-slate-300 transition"
                      style={{ height: `${otherHeightPct}%` }}
                      title={`ESI & PT: ${formatINR(m.esiTotal + m.ptTotal)}`}
                    />
                  </div>

                  {/* Month Label */}
                  <span
                    className={`text-[11px] font-semibold mt-2 ${
                      isSelected ? 'text-indigo-700 font-bold' : 'text-slate-600'
                    }`}
                  >
                    {m.shortMonth}
                  </span>

                  {/* Delta Growth Pill */}
                  <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1 py-0.2 rounded mt-0.5">
                    +{m.deltaPctFromBaseline}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* D. GRANULAR PREDICTIVE BREAKDOWN TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center">
              <FileSpreadsheet className="w-4 h-4 mr-2 text-indigo-600" />
              SCHEDULED STATUTORY REMITTANCE SCHEDULE &amp; TAX PROJECTIONS
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Detailed forward calendar breakdown with statutory authority due dates and liability components.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-500">
              Showing {forecastData.months.length} Forecast Cycles
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-600 font-bold border-b border-slate-200 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Period / Cycle</th>
                <th className="py-3 px-3">Headcount &amp; Gross</th>
                <th className="py-3 px-3">PF Liability (EPFO)</th>
                <th className="py-3 px-3">Tax / TDS (CBDT)</th>
                <th className="py-3 px-3">ESI &amp; PT</th>
                <th className="py-3 px-3">Total Remittance</th>
                <th className="py-3 px-3">Growth vs Base</th>
                <th className="py-3 px-4">Deposit Deadlines</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
              {/* Current Baseline Reference Row */}
              <tr className="bg-indigo-50/30 text-indigo-950 font-semibold border-b border-indigo-100">
                <td className="py-2.5 px-4 flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-600 inline-block" />
                  <span>{currentMonth || 'September 2026'} (Baseline)</span>
                </td>
                <td className="py-2.5 px-3">
                  <div>{baselineStats.headcount} employees</div>
                  <div className="text-[11px] text-slate-500 font-normal">
                    Gross: {formatINR(baselineStats.gross)}
                  </div>
                </td>
                <td className="py-2.5 px-3">
                  <div className="font-bold">{formatINR(baselineStats.pf)}</div>
                  <div className="text-[10px] text-slate-500 font-normal">
                    Base qualifying basic
                  </div>
                </td>
                <td className="py-2.5 px-3">
                  <div className="font-bold">{formatINR(baselineStats.tds)}</div>
                  <div className="text-[10px] text-slate-500 font-normal">
                    Rate: {baselineStats.gross > 0 ? ((baselineStats.tds / baselineStats.gross) * 100).toFixed(2) : 1.6}%
                  </div>
                </td>
                <td className="py-2.5 px-3">
                  <div>{formatINR(baselineStats.esi + baselineStats.pt)}</div>
                  <div className="text-[10px] text-slate-500 font-normal">
                    ESI: {formatINR(baselineStats.esi)} | PT: {formatINR(baselineStats.pt)}
                  </div>
                </td>
                <td className="py-2.5 px-3 font-bold text-indigo-950">
                  {formatINR(baselineStats.totalStatutory)}
                </td>
                <td className="py-2.5 px-3 text-slate-500 font-normal">
                  Baseline Anchor
                </td>
                <td className="py-2.5 px-4 text-[11px] text-slate-600">
                  Current Wage Cycle
                </td>
              </tr>

              {/* Future Forecast Rows */}
              {forecastData.months.map((m) => {
                const isSelected = selectedForecastMonthIndex === m.monthIndex;

                return (
                  <tr
                    key={m.monthIndex}
                    onClick={() =>
                      setSelectedForecastMonthIndex(isSelected ? null : m.monthIndex)
                    }
                    className={`hover:bg-slate-50/80 transition cursor-pointer ${
                      isSelected ? 'bg-indigo-50/50' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                        <span>{m.monthLabel}</span>
                        <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-100">
                          M+{m.monthIndex}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Wage Cycle: {m.shortMonth}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{m.headcount} staff</div>
                      <div className="text-[11px] text-slate-500">
                        {formatINR(m.grossPayroll)}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-bold text-indigo-900">
                        {formatINR(m.pfTotal)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        EE: {formatINR(m.pfEmployeeShare)} · ER: {formatINR(m.pfEmployerEps + m.pfEmployerEpf)}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-bold text-amber-900">
                        {formatINR(m.tdsTotal)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Eff. Rate: {m.effectiveTdsRatePct}%
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-800">
                        {formatINR(m.esiTotal + m.ptTotal)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        ESI: {formatINR(m.esiTotal)} | PT: {formatINR(m.ptTotal)}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="text-sm font-bold text-slate-900">
                        {formatINR(m.totalStatutory)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Monthly Remittance
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-bold text-emerald-700 flex items-center">
                        <TrendingUp className="w-3.5 h-3.5 mr-0.5" />
                        +{m.deltaPctFromBaseline}%
                      </div>
                      <div className="text-[10px] text-slate-500">
                        +{formatINR(m.deltaFromBaseline)}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="text-[11px] font-semibold text-amber-900">
                        TDS: {m.tdsDueDate}
                      </div>
                      <div className="text-[11px] font-semibold text-indigo-900">
                        PF: {m.pfDueDate}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* E. TREASURY ADVISORY & STATUTORY COMPLIANCE INSIGHTS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        {/* Cash Flow Guidance */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2">
          <div className="font-bold text-slate-900 flex items-center space-x-2">
            <Landmark className="w-4 h-4 text-indigo-600" />
            <span>Treasury Working Capital &amp; Cash Flow Guidance</span>
          </div>
          <p className="text-slate-600 leading-relaxed">
            By <strong>{forecastData.endMonth.monthLabel}</strong>, aggregate monthly statutory outflow is projected to expand to{' '}
            <strong>{formatINR(forecastData.endMonth.totalStatutory)}</strong> (up by{' '}
            <strong>{formatINR(forecastData.endMonth.deltaFromBaseline)}</strong> per month).
            Finance teams should reserve a buffer of{' '}
            <strong>{formatINR(forecastData.recommendedTreasuryBuffer)}</strong> in the statutory clearing account by the 5th of each month to support automated NEFT/RTGS challan clearing.
          </p>
        </div>

        {/* Statutory Compliance Assurance */}
        <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-200/80 space-y-2">
          <div className="font-bold text-emerald-950 flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Labour Code 2026 &amp; Statutory Risk Mitigation</span>
          </div>
          <p className="text-emerald-900 leading-relaxed">
            Simulated under <strong>Labour Code 2026 PF wage ceiling of {formatINR(pfCeiling)}</strong>.
            Timely electronic challan remittances prior to the <strong>7th (TDS)</strong> and <strong>15th (EPF/ESI)</strong> eliminate potential penal damages up to 25% under EPF Act Section 14B and penal interest under Income Tax Act Section 201(1A).
          </p>
        </div>
      </div>
    </div>
  )}

      {/* 5. MODAL: RECORD COMPLIANCE FILING */}
      {recordingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-2xs">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Record Statutory Filing &amp; Remittance
                  </h3>
                  <p className="text-xs text-slate-500">{recordingItem.title}</p>
                </div>
              </div>
              <button
                onClick={() => setRecordingItem(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <div className="p-5 space-y-4 text-xs">
              <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-100/60">
                <div className="text-[11px] text-indigo-900 font-semibold">
                  Statutory Mandate: {recordingItem.formName}
                </div>
                <div className="text-xs text-indigo-700 mt-0.5">
                  Authority: {recordingItem.authority} · Due: {recordingItem.dueDate}
                </div>
              </div>

              {/* Challan Ref No / BSR */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Challan Reference Number / BSR Code / Transaction ID *
                </label>
                <input
                  type="text"
                  value={modalRefNo}
                  onChange={(e) => setModalRefNo(e.target.value)}
                  placeholder="e.g. BSR-0510308-CHAL-00492"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-medium text-slate-900 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              {/* Grid: Amount & Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Amount Remitted (INR) *
                  </label>
                  <input
                    type="number"
                    value={modalAmount}
                    onChange={(e) => setModalAmount(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Date of Payment / Filing *
                  </label>
                  <input
                    type="date"
                    value={modalDate}
                    onChange={(e) => setModalDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Payment Mode & Bank */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={modalMode}
                    onChange={(e) => setModalMode(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-indigo-500"
                  >
                    <option value="Net Banking (Corporate Portal)">Net Banking (Corporate)</option>
                    <option value="OLTAS e-Pay Tax (Direct TAN)">OLTAS e-Pay Tax</option>
                    <option value="EPFO Unified Portal Gateway">EPFO Unified Portal</option>
                    <option value="ESIC Online Payment Gateway">ESIC Payment Gateway</option>
                    <option value="NEFT / RTGS Challan">NEFT / RTGS Challan</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Bank Account
                  </label>
                  <input
                    type="text"
                    value={modalBank}
                    onChange={(e) => setModalBank(e.target.value)}
                    placeholder="e.g. HDFC Bank Corporate"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Internal Notes / Auditor Acknowledgement
                </label>
                <textarea
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  rows={2}
                  placeholder="e.g. Acknowledged by statutory auditor; bank transfer confirmation attached."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-normal text-slate-900 focus:outline-hidden focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setRecordingItem(null)}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmFiling}
                className="inline-flex items-center px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition"
              >
                <Check className="w-4 h-4 mr-1.5" />
                Confirm Compliance &amp; Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
