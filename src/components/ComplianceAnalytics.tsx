import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  ShieldCheck,
  DownloadCloud,
  ChevronRight,
  Info,
  BarChart3,
  LineChart as LineChartIcon,
  AlertOctagon,
  Users,
  CheckCircle2,
  Sliders,
  ExternalLink,
  ArrowUpRight,
  Sparkles,
  HelpCircle,
  Clock,
  Layers,
  Scale,
  Calendar,
  ArrowLeftRight,
} from 'lucide-react';
import { ValidatedRecord } from '../types/payroll';
import {
  computeComplianceAnalytics,
  exportComplianceVarianceCSV,
  StatutoryComponentKey,
  ComponentVarianceAnalysis,
} from '../utils/complianceAnalyticsEngine';
import { StatutoryQuickActionTooltip } from './StatutoryQuickActionTooltip';
import { StatutoryRulesModal } from './StatutoryRulesModal';
import { StatutoryModuleKey } from '../types/statutoryQuickActions';
import {
  exportPFChallan,
  exportPFECR,
  exportESIExcel,
  exportPTExcel,
  exportTDSExcel,
} from '../utils/exportUtils';

interface ComplianceAnalyticsProps {
  records: ValidatedRecord[];
  currentMonth: string;
  onNavigateTab: (tab: any) => void;
  onOpenConfig?: (tab?: any) => void;
  onOpenRules?: (moduleKey: StatutoryModuleKey) => void;
  onDownloadChallan?: (moduleKey: StatutoryModuleKey) => void;
  className?: string;
}

type ChartViewMode = 'MOM_BARS' | 'TREND_LINE' | 'ANOMALY_RADAR';

export const ComplianceAnalytics: React.FC<ComplianceAnalyticsProps> = ({
  records,
  currentMonth,
  onNavigateTab,
  onOpenConfig,
  onOpenRules,
  onDownloadChallan,
  className = '',
}) => {
  // Local rules modal fallback if not passed by parent
  const [localRulesModule, setLocalRulesModule] = useState<StatutoryModuleKey | null>(null);

  const handleOpenRules = (key: StatutoryModuleKey) => {
    if (onOpenRules) {
      onOpenRules(key);
    } else {
      setLocalRulesModule(key);
    }
  };

  const handleDownload = (key: StatutoryModuleKey) => {
    if (onDownloadChallan) {
      onDownloadChallan(key);
      return;
    }
    // Fallback direct exports
    if (key === 'pf') {
      exportPFChallan(records, currentMonth);
    } else if (key === 'esi') {
      exportESIExcel(records, currentMonth);
    } else if (key === 'pt') {
      exportPTExcel(records, currentMonth);
    } else if (key === 'tds') {
      exportTDSExcel(records, currentMonth);
    } else if (key === 'total') {
      exportComplianceVarianceCSV(summary);
    }
  };

  const handleAdjust = (key: StatutoryModuleKey) => {
    if (onOpenConfig) {
      if (key === 'labour_code') onOpenConfig('LABOUR_CODE');
      else if (key === 'disbursement') onOpenConfig('COMPANY');
      else onOpenConfig('STATUTORY');
    }
  };
  // View states
  const [activeViewMode, setActiveViewMode] = useState<ChartViewMode>('MOM_BARS');
  const [sensitivityThreshold, setSensitivityThreshold] = useState<number>(10);
  const [selectedComponentKey, setSelectedComponentKey] = useState<StatutoryComponentKey | 'ALL'>('ALL');
  const [showYoY, setShowYoY] = useState<boolean>(false);
  const [hoveredDataPoint, setHoveredDataPoint] = useState<{
    key: string;
    title: string;
    current: number;
    previous: number;
    delta: number;
    deltaPct: number;
    prevYear?: number;
    yoyDelta?: number;
    yoyDeltaPct?: number;
    notes?: string;
    yoyNotes?: string;
  } | null>(null);

  // Active trend lines filter
  const [visibleLines, setVisibleLines] = useState<{
    PF: boolean;
    ESI: boolean;
    PT: boolean;
    TDS: boolean;
    Total: boolean;
  }>({
    PF: true,
    ESI: true,
    PT: true,
    TDS: true,
    Total: true,
  });

  const summary = useMemo(() => {
    return computeComplianceAnalytics(records, currentMonth, sensitivityThreshold);
  }, [records, currentMonth, sensitivityThreshold]);

  const formatINR = (amount: number): string => {
    return '₹' + Math.round(amount).toLocaleString('en-IN');
  };

  const formatDeltaINR = (delta: number): string => {
    const sign = delta > 0 ? '+' : '';
    return `${sign}₹${Math.round(delta).toLocaleString('en-IN')}`;
  };

  const formatDeltaPct = (deltaPct: number): string => {
    const sign = deltaPct > 0 ? '+' : '';
    return `${sign}${deltaPct.toFixed(1)}%`;
  };

  const componentsList: ComponentVarianceAnalysis[] = [
    summary.components.PF,
    summary.components.ESI,
    summary.components.PT,
    summary.components.TDS,
  ];

  // Maximum value for SVG scaling in bar chart
  const maxBarValue = useMemo(() => {
    let max = 1;
    componentsList.forEach((c) => {
      max = Math.max(
        max,
        c.currentAmount,
        c.previousAmount,
        showYoY ? c.prevYearAmount : 0
      );
    });
    return max * 1.25; // 25% headroom for labels and anomaly badges
  }, [componentsList, showYoY]);

  // Max value for Multi-month trendline
  const maxTrendValue = useMemo(() => {
    let max = 1;
    summary.trendData.forEach((pt) => {
      if (visibleLines.Total) {
        max = Math.max(
          max,
          pt.TotalStatutory,
          showYoY ? pt.prevYearTotalStatutory || 0 : 0
        );
      } else {
        if (visibleLines.TDS)
          max = Math.max(max, pt.TDS, showYoY ? pt.prevYearTDS || 0 : 0);
        if (visibleLines.PF)
          max = Math.max(max, pt.PF, showYoY ? pt.prevYearPF || 0 : 0);
        if (visibleLines.ESI)
          max = Math.max(max, pt.ESI, showYoY ? pt.prevYearESI || 0 : 0);
        if (visibleLines.PT)
          max = Math.max(max, pt.PT, showYoY ? pt.prevYearPT || 0 : 0);
      }
    });
    return max * 1.2;
  }, [summary.trendData, visibleLines, showYoY]);

  return (
    <div
      id="compliance-analytics-widget"
      className={`bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between relative transition-all duration-200 ${className}`}
    >
      {/* 1. HEADER & CONTROLS */}
      <div className="p-5 pb-4 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-indigo-50/40 to-slate-50/90">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0 mt-0.5">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  COMPLIANCE ANALYTICS &amp; STATUTORY DEDUCTION TRENDS
                </span>
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                  MoM Variance Engine
                </span>
                {summary.spikeCount > 0 ? (
                  <span className="inline-flex items-center text-[11px] font-bold text-amber-800 bg-amber-100/80 border border-amber-300 px-2.5 py-0.5 rounded-full animate-pulse">
                    <AlertTriangle className="w-3 h-3 mr-1 text-amber-600" />
                    {summary.spikeCount} Payroll Spike{summary.spikeCount > 1 ? 's' : ''} Detected
                  </span>
                ) : (
                  <span className="inline-flex items-center text-[11px] font-bold text-emerald-800 bg-emerald-100/80 border border-emerald-300 px-2.5 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                    Statutory Variance Within Threshold
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Comparative analysis of <strong>{summary.currentMonth}</strong> against{' '}
                <strong>{summary.previousMonth}</strong>
                {showYoY && (
                  <span>
                    {' '}
                    and <strong>{summary.previousYearMonth} ({summary.previousFinancialYear})</strong>
                  </span>
                )}{' '}
                tracking PF, ESI, PT, and TDS with automated anomaly &amp; spike detection.
              </p>
            </div>
          </div>

          {/* Action Tools & Switchers */}
          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
            {/* View Mode Switcher */}
            <div className="flex items-center bg-slate-200/70 p-0.5 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setActiveViewMode('MOM_BARS')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
                  activeViewMode === 'MOM_BARS'
                    ? 'bg-white text-indigo-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Month-over-month paired comparative bar chart"
              >
                <BarChart3 className="w-3.5 h-3.5 text-indigo-600" />
                <span>{showYoY ? 'MoM & YoY Bars' : 'MoM Comparison'}</span>
              </button>

              <button
                onClick={() => setActiveViewMode('TREND_LINE')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
                  activeViewMode === 'TREND_LINE'
                    ? 'bg-white text-indigo-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Multi-month FY 2026-27 progression chart with YoY baseline"
              >
                <LineChartIcon className="w-3.5 h-3.5 text-indigo-600" />
                <span>6-Month Trendline</span>
              </button>

              <button
                onClick={() => setActiveViewMode('ANOMALY_RADAR')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
                  activeViewMode === 'ANOMALY_RADAR'
                    ? 'bg-white text-indigo-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Detailed root-cause analysis of payroll spikes"
              >
                <AlertOctagon className="w-3.5 h-3.5 text-indigo-600" />
                <span>
                  Anomaly Radar ({summary.anomalies.length})
                </span>
              </button>
            </div>

            {/* Year-over-Year (YoY) Comparison Toggle */}
            <button
              onClick={() => setShowYoY((prev) => !prev)}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border shadow-2xs ${
                showYoY
                  ? 'bg-purple-50 text-purple-900 border-purple-300 ring-2 ring-purple-400/30'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
              title={`Overlay data from ${summary.previousYearMonth} (${summary.previousFinancialYear}) for year-over-year statutory comparison`}
            >
              <Calendar className={`w-3.5 h-3.5 ${showYoY ? 'text-purple-600' : 'text-slate-500'}`} />
              <span>YoY Overlay</span>
              <span
                className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-full uppercase tracking-tight ${
                  showYoY
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {showYoY ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* Sensitivity selector */}
            <div className="flex items-center space-x-1.5 text-xs bg-white border border-slate-200 px-2.5 py-1 rounded-xl shadow-2xs">
              <Sliders className="w-3 h-3 text-slate-400" />
              <span className="text-slate-500 text-[11px] font-medium hidden sm:inline">Sensitivity:</span>
              <select
                value={sensitivityThreshold}
                onChange={(e) => setSensitivityThreshold(Number(e.target.value))}
                className="bg-transparent text-slate-800 font-bold text-[11px] outline-none cursor-pointer"
                title="Select variance threshold that triggers a spike alert"
              >
                <option value={5}>5% (Strict)</option>
                <option value={10}>10% (Standard)</option>
                <option value={15}>15% (Relaxed)</option>
                <option value={20}>20% (High)</option>
              </select>
            </div>

            {/* Export CSV button */}
            <button
              onClick={() => exportComplianceVarianceCSV(summary, showYoY)}
              className="inline-flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer shadow-2xs"
              title={`Download full comparative compliance variance schedule as CSV${showYoY ? ' (including YoY data)' : ''}`}
            >
              <DownloadCloud className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. STATUTORY DEDUCTION PILLARS (CURRENT VS PREVIOUS CARDS) */}
      <div className="p-5 border-b border-slate-100 bg-slate-50/40">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Card: PF */}
          <StatutoryPillarCard
            analysis={summary.components.PF}
            moduleKey="pf"
            currentMonthName={summary.currentMonth}
            previousMonthName={summary.previousMonth}
            previousYearMonthName={summary.previousYearMonth}
            previousFinancialYear={summary.previousFinancialYear}
            showYoY={showYoY}
            formatINR={formatINR}
            formatDeltaINR={formatDeltaINR}
            formatDeltaPct={formatDeltaPct}
            isSelected={selectedComponentKey === 'PF'}
            onClick={() => setSelectedComponentKey(selectedComponentKey === 'PF' ? 'ALL' : 'PF')}
            onInspect={() => onNavigateTab('pf')}
            onDownloadChallan={() => handleDownload('pf')}
            onOpenRules={handleOpenRules}
            onAdjustThresholds={handleAdjust}
            customActions={[
              {
                id: 'pf_ecr_txt',
                label: 'Export ECR File (.txt)',
                sublabel: 'Unified EPFO upload format',
                iconType: 'download',
                onClick: () => exportPFECR(records, currentMonth),
              },
            ]}
            accentColor="indigo"
          />

          {/* Card: ESI */}
          <StatutoryPillarCard
            analysis={summary.components.ESI}
            moduleKey="esi"
            currentMonthName={summary.currentMonth}
            previousMonthName={summary.previousMonth}
            previousYearMonthName={summary.previousYearMonth}
            previousFinancialYear={summary.previousFinancialYear}
            showYoY={showYoY}
            formatINR={formatINR}
            formatDeltaINR={formatDeltaINR}
            formatDeltaPct={formatDeltaPct}
            isSelected={selectedComponentKey === 'ESI'}
            onClick={() => setSelectedComponentKey(selectedComponentKey === 'ESI' ? 'ALL' : 'ESI')}
            onInspect={() => onNavigateTab('esi')}
            onDownloadChallan={() => handleDownload('esi')}
            onOpenRules={handleOpenRules}
            onAdjustThresholds={handleAdjust}
            accentColor="emerald"
          />

          {/* Card: PT */}
          <StatutoryPillarCard
            analysis={summary.components.PT}
            moduleKey="pt"
            currentMonthName={summary.currentMonth}
            previousMonthName={summary.previousMonth}
            previousYearMonthName={summary.previousYearMonth}
            previousFinancialYear={summary.previousFinancialYear}
            showYoY={showYoY}
            formatINR={formatINR}
            formatDeltaINR={formatDeltaINR}
            formatDeltaPct={formatDeltaPct}
            isSelected={selectedComponentKey === 'PT'}
            onClick={() => setSelectedComponentKey(selectedComponentKey === 'PT' ? 'ALL' : 'PT')}
            onInspect={() => onNavigateTab('pt')}
            onDownloadChallan={() => handleDownload('pt')}
            onOpenRules={handleOpenRules}
            onAdjustThresholds={handleAdjust}
            accentColor="amber"
          />

          {/* Card: TDS */}
          <StatutoryPillarCard
            analysis={summary.components.TDS}
            moduleKey="tds"
            currentMonthName={summary.currentMonth}
            previousMonthName={summary.previousMonth}
            previousYearMonthName={summary.previousYearMonth}
            previousFinancialYear={summary.previousFinancialYear}
            showYoY={showYoY}
            formatINR={formatINR}
            formatDeltaINR={formatDeltaINR}
            formatDeltaPct={formatDeltaPct}
            isSelected={selectedComponentKey === 'TDS'}
            onClick={() => setSelectedComponentKey(selectedComponentKey === 'TDS' ? 'ALL' : 'TDS')}
            onInspect={() => onNavigateTab('tds')}
            onDownloadChallan={() => handleDownload('tds')}
            onOpenRules={handleOpenRules}
            onAdjustThresholds={handleAdjust}
            accentColor="rose"
          />

          {/* Card: Combined Total Remittance */}
          <StatutoryQuickActionTooltip
            moduleKey="total"
            moduleName="Total Statutory Remittance"
            subTitle="EPF, ESIC, PT &amp; TDS Combined"
            currentLiability={summary.totalStatutoryCurrent}
            dueDateNotice="Staggered: 7th, 15th, 20th"
            statusBadge="Consolidated"
            statusType="info"
            onDownloadChallan={() => handleDownload('total')}
            downloadLabel="Export Variance Schedule (.csv)"
            downloadSublabel="Full monthly comparative compliance audit"
            onOpenRules={() => handleOpenRules('total')}
            onAdjustThresholds={() => handleAdjust('total')}
            onNavigateModule={() => onNavigateTab('reconciliation')}
            navigateLabel="Open Reconciliation Master"
            position="bottom"
            align="center"
          >
            <div
              className={`p-3.5 rounded-xl border transition cursor-pointer flex flex-col justify-between h-full ${
                selectedComponentKey === 'ALL'
                  ? 'bg-white border-indigo-300 ring-2 ring-indigo-500/20 shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
              onClick={() => setSelectedComponentKey('ALL')}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    Total Statutory
                  </span>
                  <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                    All Heads
                  </span>
                </div>
                <div className="text-lg font-extrabold text-slate-900 mt-1">
                  {formatINR(summary.totalStatutoryCurrent)}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 space-y-0.5">
                  <div>Prev: {formatINR(summary.totalStatutoryPrevious)}</div>
                  {showYoY && (
                    <div className="text-purple-700 font-bold text-[10px] bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200 truncate">
                      YoY ({summary.previousYearMonth.slice(0, 3)}): {formatINR(summary.totalStatutoryPrevYear)} ({formatDeltaPct(summary.totalStatutoryYoYDeltaPct)})
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span
                  className={`font-bold inline-flex items-center text-[11px] ${
                    summary.totalStatutoryDelta > 0 ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {summary.totalStatutoryDelta > 0 ? (
                    <TrendingUp className="w-3 h-3 mr-0.5 text-amber-600" />
                  ) : (
                    <TrendingDown className="w-3 h-3 mr-0.5 text-emerald-600" />
                  )}
                  {formatDeltaPct(summary.totalStatutoryDeltaPct)} ({formatDeltaINR(summary.totalStatutoryDelta)})
                </span>
                <span className="text-[10px] font-medium text-slate-500">
                  {summary.statutoryToGrossRatioCurrent}% of Gross
                </span>
              </div>
            </div>
          </StatutoryQuickActionTooltip>
        </div>
      </div>

      {/* 3. DYNAMIC CHART VIEW BODY */}
      <div className="p-5">
        {activeViewMode === 'MOM_BARS' && (
          <div>
            {/* Chart Toolbar / Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                {showYoY && (
                  <div className="flex items-center space-x-1.5 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                    <span className="w-3 h-3 rounded-sm bg-purple-400"></span>
                    <span className="text-purple-900 font-bold">
                      Prev FY ({summary.previousYearMonth} {summary.previousFinancialYear})
                    </span>
                  </div>
                )}
                <div className="flex items-center space-x-1.5">
                  <span className="w-3 h-3 rounded-sm bg-slate-400"></span>
                  <span className="text-slate-600 font-medium">Previous Month ({summary.previousMonth})</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-3 h-3 rounded-sm bg-indigo-600"></span>
                  <span className="text-slate-900 font-semibold">Current Month ({summary.currentMonth})</span>
                </div>
                <div className="hidden sm:flex items-center space-x-1.5 text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-[11px]">
                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                  <span>Threshold Trigger: &ge; &plusmn;{sensitivityThreshold}%</span>
                </div>
              </div>

              <div className="text-[11px] text-slate-400">
                Hover bars for detailed breakdown &amp; legal notes
              </div>
            </div>

            {/* Visual MoM & YoY Grouped Bar Graph */}
            <div className="relative pt-4 pb-2">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {componentsList.map((c) => {
                  const isFiltered = selectedComponentKey !== 'ALL' && selectedComponentKey !== c.key;
                  const prevYearHeightPct = Math.max(8, Math.min(100, (c.prevYearAmount / maxBarValue) * 100));
                  const prevHeightPct = Math.max(8, Math.min(100, (c.previousAmount / maxBarValue) * 100));
                  const currHeightPct = Math.max(8, Math.min(100, (c.currentAmount / maxBarValue) * 100));

                  return (
                    <div
                      key={c.key}
                      className={`flex flex-col justify-end p-4 rounded-xl border transition-all ${
                        isFiltered
                          ? 'opacity-40 bg-slate-50/50 border-slate-200'
                          : c.isSpike
                          ? 'bg-amber-50/30 border-amber-200 shadow-2xs'
                          : 'bg-slate-50/40 border-slate-200/80 hover:bg-slate-50'
                      }`}
                      onMouseEnter={() =>
                        setHoveredDataPoint({
                          key: c.key,
                          title: c.label,
                          current: c.currentAmount,
                          previous: c.previousAmount,
                          delta: c.deltaAmount,
                          deltaPct: c.deltaPercentage,
                          prevYear: c.prevYearAmount,
                          yoyDelta: c.yoyDeltaAmount,
                          yoyDeltaPct: c.yoyDeltaPercentage,
                          notes: c.legalContext,
                          yoyNotes: c.yoyLegalContext,
                        })
                      }
                      onMouseLeave={() => setHoveredDataPoint(null)}
                    >
                      {/* Spike Badge / Delta Pill */}
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-slate-800">{c.shortName}</span>
                        <div className="flex items-center space-x-1">
                          {c.isSpike && (
                            <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.2 rounded-full">
                              SPIKE
                            </span>
                          )}
                          <span
                            className={`text-[11px] font-extrabold px-1.5 py-0.5 rounded ${
                              c.deltaAmount > 0
                                ? c.isSpike
                                  ? 'text-rose-700 bg-rose-50'
                                  : 'text-amber-700 bg-amber-50'
                                : 'text-emerald-700 bg-emerald-50'
                            }`}
                          >
                            {formatDeltaPct(c.deltaPercentage)}
                          </span>
                        </div>
                      </div>

                      {/* Bar comparison area */}
                      <div
                        className={`h-44 flex items-end justify-center ${
                          showYoY ? 'space-x-1.5 sm:space-x-2' : 'space-x-3 sm:space-x-4'
                        } border-b border-slate-200 pb-1`}
                      >
                        {/* Previous Year Same Month Bar (When YoY enabled) */}
                        {showYoY && (
                          <div className="flex flex-col items-center group w-9 sm:w-10">
                            <span className="text-[9px] text-purple-700 font-bold mb-1 opacity-90 truncate max-w-full text-center">
                              {formatINR(c.prevYearAmount)}
                            </span>
                            <div
                              style={{ height: `${prevYearHeightPct}%` }}
                              className="w-full bg-gradient-to-t from-purple-400 to-purple-300 group-hover:from-purple-500 group-hover:to-purple-400 rounded-t-md transition-all duration-300 flex items-center justify-center relative shadow-2xs border-t border-x border-purple-400"
                            >
                              <span className="text-[8px] font-bold text-purple-900 rotate-90 sm:rotate-0 tracking-tighter">
                                {summary.previousYearMonth.slice(0, 3)} '{summary.previousFinancialYear.slice(2, 4)}
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Previous Month Bar */}
                        <div className={`flex flex-col items-center group ${showYoY ? 'w-9 sm:w-10' : 'w-12'}`}>
                          <span className="text-[10px] text-slate-500 font-semibold mb-1 opacity-80 truncate max-w-full text-center">
                            {formatINR(c.previousAmount)}
                          </span>
                          <div
                            style={{ height: `${prevHeightPct}%` }}
                            className="w-full bg-slate-300 group-hover:bg-slate-400 rounded-t-md transition-all duration-300 flex items-center justify-center relative shadow-2xs"
                          >
                            <span className="text-[9px] font-bold text-slate-700 rotate-90 sm:rotate-0 tracking-tighter">
                              {summary.previousMonth.slice(0, 3)}
                            </span>
                          </div>
                        </div>

                        {/* Current Month Bar */}
                        <div className={`flex flex-col items-center group ${showYoY ? 'w-9 sm:w-10' : 'w-12'}`}>
                          <span className="text-[10px] text-indigo-900 font-extrabold mb-1 truncate max-w-full text-center">
                            {formatINR(c.currentAmount)}
                          </span>
                          <div
                            style={{ height: `${currHeightPct}%` }}
                            className={`w-full rounded-t-md transition-all duration-300 flex items-center justify-center relative shadow-xs ${
                              c.isSpike
                                ? 'bg-gradient-to-t from-amber-600 to-indigo-600 group-hover:brightness-110'
                                : 'bg-gradient-to-t from-indigo-700 to-indigo-500 group-hover:brightness-110'
                            }`}
                          >
                            <span className="text-[9px] font-bold text-white rotate-90 sm:rotate-0 tracking-tighter">
                              {summary.currentMonth.slice(0, 3)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Bar Footer Details */}
                      <div className="mt-3 space-y-1 text-xs">
                        <div className="flex justify-between items-center text-slate-600">
                          <span className="text-[11px]">MoM Variance:</span>
                          <span className="font-bold text-slate-900">{formatDeltaINR(c.deltaAmount)}</span>
                        </div>
                        {showYoY && (
                          <div className="flex justify-between items-center text-purple-800 text-[11px] font-semibold bg-purple-50/70 px-1.5 py-0.5 rounded border border-purple-200">
                            <span>YoY vs {summary.previousYearMonth.slice(0, 3)}:</span>
                            <span className="font-bold">
                              {formatDeltaPct(c.yoyDeltaPercentage)}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between items-center text-slate-500 text-[11px]">
                          <span>Active Base:</span>
                          <span className="font-medium text-slate-700">
                            {c.currentEmployees} emp ({c.employeeCountDelta >= 0 ? '+' : ''}
                            {c.employeeCountDelta} MoM{showYoY ? `, ${c.yoyEmployeeDelta >= 0 ? '+' : ''}${c.yoyEmployeeDelta} YoY` : ''})
                          </span>
                        </div>
                        {c.employerContributionCurrent > 0 && (
                          <div className="flex justify-between items-center text-indigo-700 text-[11px] pt-1 border-t border-slate-200/60">
                            <span>Total Challan:</span>
                            <span className="font-bold">{formatINR(c.totalStatutoryDepositCurrent)}</span>
                          </div>
                        )}
                      </div>

                      {/* Quick Inspect Link */}
                      <button
                        onClick={() => onNavigateTab(c.key.toLowerCase())}
                        className="mt-3 w-full py-1.5 bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-lg text-[11px] font-semibold transition flex items-center justify-center space-x-1 cursor-pointer"
                      >
                        <span>Inspect in {c.shortName} Module</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Strategic YoY Insights Panel (shown when YoY is toggled) */}
            {showYoY && summary.yoyInsights && summary.yoyInsights.length > 0 && (
              <div className="mt-5 p-4 rounded-xl bg-purple-50/60 border border-purple-200 text-xs">
                <div className="flex items-center space-x-2 text-purple-900 font-bold mb-2">
                  <ArrowLeftRight className="w-4 h-4 text-purple-600" />
                  <span>
                    Year-over-Year Statutory Comparison ({summary.currentMonth} FY 2026-27 vs{' '}
                    {summary.previousYearMonth} {summary.previousFinancialYear})
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-slate-700">
                  {summary.yoyInsights.map((insight, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-white border border-purple-100 text-[11px] flex items-start space-x-2 leading-relaxed"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-500 mt-1.5 shrink-0" />
                      <span>{insight}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeViewMode === 'TREND_LINE' && (
          <div>
            {/* Multi-Month Trend Line Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="text-slate-500 font-medium">Toggle Trendlines:</span>
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visibleLines.PF}
                    onChange={(e) => setVisibleLines((p) => ({ ...p, PF: e.target.checked }))}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block"></span>
                  <span className="text-slate-700 font-semibold">PF (EPFO)</span>
                </label>

                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visibleLines.ESI}
                    onChange={(e) => setVisibleLines((p) => ({ ...p, ESI: e.target.checked }))}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block"></span>
                  <span className="text-slate-700 font-semibold">ESI (ESIC)</span>
                </label>

                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visibleLines.PT}
                    onChange={(e) => setVisibleLines((p) => ({ ...p, PT: e.target.checked }))}
                    className="rounded text-amber-600 focus:ring-amber-500"
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block"></span>
                  <span className="text-slate-700 font-semibold">PT</span>
                </label>

                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visibleLines.TDS}
                    onChange={(e) => setVisibleLines((p) => ({ ...p, TDS: e.target.checked }))}
                    className="rounded text-rose-600 focus:ring-rose-500"
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block"></span>
                  <span className="text-slate-700 font-semibold">TDS (IT)</span>
                </label>

                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visibleLines.Total}
                    onChange={(e) => setVisibleLines((p) => ({ ...p, Total: e.target.checked }))}
                    className="rounded text-slate-800 focus:ring-slate-500"
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-900 inline-block"></span>
                  <span className="text-slate-900 font-bold">Total Statutory</span>
                </label>

                {showYoY && (
                  <div className="flex items-center space-x-1.5 px-2 py-0.5 rounded bg-purple-50 border border-purple-200 text-purple-900 font-bold text-xs">
                    <span className="w-3.5 h-0.5 border-t-2 border-dashed border-purple-600 inline-block"></span>
                    <span>{summary.previousFinancialYear} Baseline Overlay</span>
                  </div>
                )}
              </div>

              <span className="text-[11px] text-slate-500">
                FY 2026–27 Progression (April 2026 – {summary.currentMonth})
                {showYoY && ` vs ${summary.previousFinancialYear}`}
              </span>
            </div>

            {/* SVG Trend Line Graph */}
            <div className="w-full bg-slate-50/70 rounded-xl p-4 border border-slate-200">
              <div className="relative h-64 w-full">
                <svg className="w-full h-full overflow-visible" viewBox="0 0 700 240" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.15" />
                      <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Grid lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                    const y = 20 + ratio * 180;
                    const val = Math.round(maxTrendValue * (1 - ratio));
                    return (
                      <g key={i}>
                        <line x1="40" y1={y} x2="680" y2={y} stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth="1" />
                        <text x="35" y={y + 3} textAnchor="end" fontSize="9" fill="#94a3b8" fontWeight="600">
                          {formatINR(val)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Render Month Labels & Indicators */}
                  {summary.trendData.map((pt, idx) => {
                    const x = 70 + idx * 115;
                    return (
                      <g key={idx}>
                        {/* Month label */}
                        <text
                          x={x}
                          y="225"
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight={pt.isCurrent ? '800' : '600'}
                          fill={pt.isCurrent ? '#4338ca' : '#64748b'}
                        >
                          {pt.shortMonth}
                        </text>

                        {/* Current month indicator line */}
                        {pt.isCurrent && (
                          <line x1={x} y1="20" x2={x} y2="200" stroke="#6366f1" strokeWidth="1.5" strokeDasharray="2 2" />
                        )}
                      </g>
                    );
                  })}

                  {/* YoY Previous Financial Year Baseline Path (Dashed Purple) */}
                  {showYoY && visibleLines.Total && (
                    <polyline
                      fill="none"
                      stroke="#9333ea"
                      strokeWidth="2.5"
                      strokeDasharray="5 3"
                      points={summary.trendData
                        .map((pt, idx) => {
                          const x = 70 + idx * 115;
                          const y = 200 - ((pt.prevYearTotalStatutory || 0) / maxTrendValue) * 180;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />
                  )}

                  {/* Total Path */}
                  {visibleLines.Total && (
                    <polyline
                      fill="none"
                      stroke="#0f172a"
                      strokeWidth="2.5"
                      points={summary.trendData
                        .map((pt, idx) => {
                          const x = 70 + idx * 115;
                          const y = 200 - (pt.TotalStatutory / maxTrendValue) * 180;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />
                  )}

                  {/* TDS Path */}
                  {visibleLines.TDS && (
                    <polyline
                      fill="none"
                      stroke="#e11d48"
                      strokeWidth="2"
                      points={summary.trendData
                        .map((pt, idx) => {
                          const x = 70 + idx * 115;
                          const y = 200 - (pt.TDS / maxTrendValue) * 180;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />
                  )}

                  {/* PF Path */}
                  {visibleLines.PF && (
                    <polyline
                      fill="none"
                      stroke="#4f46e5"
                      strokeWidth="2"
                      points={summary.trendData
                        .map((pt, idx) => {
                          const x = 70 + idx * 115;
                          const y = 200 - (pt.PF / maxTrendValue) * 180;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />
                  )}

                  {/* ESI Path */}
                  {visibleLines.ESI && (
                    <polyline
                      fill="none"
                      stroke="#059669"
                      strokeWidth="1.5"
                      strokeDasharray="4 2"
                      points={summary.trendData
                        .map((pt, idx) => {
                          const x = 70 + idx * 115;
                          const y = 200 - (pt.ESI / maxTrendValue) * 180;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />
                  )}

                  {/* PT Path */}
                  {visibleLines.PT && (
                    <polyline
                      fill="none"
                      stroke="#d97706"
                      strokeWidth="1.5"
                      points={summary.trendData
                        .map((pt, idx) => {
                          const x = 70 + idx * 115;
                          const y = 200 - (pt.PT / maxTrendValue) * 180;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />
                  )}

                  {/* Data Points */}
                  {summary.trendData.map((pt, idx) => {
                    const x = 70 + idx * 115;
                    const yTotal = 200 - (pt.TotalStatutory / maxTrendValue) * 180;
                    const yYoYTotal = 200 - ((pt.prevYearTotalStatutory || 0) / maxTrendValue) * 180;
                    return (
                      <g key={idx}>
                        {/* YoY Baseline marker */}
                        {showYoY && visibleLines.Total && (
                          <circle
                            cx={x}
                            cy={yYoYTotal}
                            r="3"
                            fill="#9333ea"
                            stroke="#ffffff"
                            strokeWidth="1"
                          />
                        )}
                        {/* Current line marker */}
                        {visibleLines.Total && (
                          <circle
                            cx={x}
                            cy={yTotal}
                            r={pt.isCurrent ? '5' : '3.5'}
                            fill={pt.isCurrent ? '#4338ca' : '#0f172a'}
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Quick Summary Strip under Trendline */}
            <div className={`grid grid-cols-2 sm:grid-cols-4 ${showYoY ? 'lg:grid-cols-5' : ''} gap-3 mt-4 pt-3 border-t border-slate-100 text-xs`}>
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="text-slate-500 text-[11px]">April Baseline Total:</span>
                <div className="font-bold text-slate-800 text-sm mt-0.5">
                  {formatINR(summary.trendData[0]?.TotalStatutory || 0)}
                </div>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="text-slate-500 text-[11px]">{summary.currentMonth} Total:</span>
                <div className="font-bold text-indigo-900 text-sm mt-0.5">
                  {formatINR(summary.totalStatutoryCurrent)}
                </div>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="text-slate-500 text-[11px]">FY Cumulative Growth:</span>
                <div className="font-bold text-amber-700 text-sm mt-0.5">
                  {summary.trendData[0]?.TotalStatutory
                    ? formatDeltaPct(
                        ((summary.totalStatutoryCurrent - summary.trendData[0].TotalStatutory) /
                          summary.trendData[0].TotalStatutory) *
                          100
                      )
                    : '+0.0%'}
                </div>
              </div>
              {showYoY && (
                <div className="bg-purple-50/70 p-2.5 rounded-lg border border-purple-200">
                  <span className="text-purple-700 font-semibold text-[11px]">
                    YoY vs {summary.previousYearMonth.slice(0, 3)} '{summary.previousFinancialYear.slice(2, 4)}:
                  </span>
                  <div className="font-bold text-purple-900 text-sm mt-0.5">
                    {formatDeltaPct(summary.totalStatutoryYoYDeltaPct)} ({formatDeltaINR(summary.totalStatutoryYoYDelta)})
                  </div>
                </div>
              )}
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="text-slate-500 text-[11px]">Statutory Load Ratio:</span>
                <div className="font-bold text-slate-800 text-sm mt-0.5">
                  {summary.statutoryToGrossRatioCurrent}% of Gross Payroll
                </div>
              </div>
            </div>
          </div>
        )}

        {activeViewMode === 'ANOMALY_RADAR' && (
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <div>
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center">
                  <AlertOctagon className="w-4 h-4 text-indigo-600 mr-1.5" />
                  PAYROLL SPIKE &amp; STATUTORY ANOMALY RADAR
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automated detection of deviations exceeding &plusmn;{sensitivityThreshold}% variance threshold with legal root-cause attribution.
                </p>
              </div>

              <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                {summary.anomalies.length} Flagged Item{summary.anomalies.length !== 1 ? 's' : ''}
              </span>
            </div>

            {summary.anomalies.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                <div className="font-bold text-slate-900 text-sm">All Statutory Heads Within Tolerance</div>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  No statutory deductions deviated more than {sensitivityThreshold}% compared to {summary.previousMonth}.
                  Payroll parameters reflect regular statutory compliance.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {summary.anomalies.map((anomaly) => (
                  <div
                    key={anomaly.id}
                    className="p-4 rounded-xl border border-amber-200 bg-amber-50/30 hover:bg-amber-50/50 transition flex flex-col md:flex-row md:items-start md:justify-between gap-4"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            anomaly.severity === 'HIGH'
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                          }`}
                        >
                          {anomaly.severity} SEVERITY SPIKE
                        </span>
                        <h5 className="font-bold text-slate-900 text-sm">{anomaly.title}</h5>
                      </div>

                      <p className="text-xs text-slate-700 font-medium">{anomaly.description}</p>

                      <div className="bg-white/80 p-2.5 rounded-lg border border-amber-200/60 text-xs space-y-1">
                        <div>
                          <strong className="text-slate-800 font-semibold">Root Cause:</strong>{' '}
                          <span className="text-slate-600">{anomaly.rootCause}</span>
                        </div>
                        <div>
                          <strong className="text-indigo-900 font-semibold">Statutory Advisory:</strong>{' '}
                          <span className="text-slate-600">{anomaly.statutoryAdvisory}</span>
                        </div>
                      </div>

                      {/* Key Employee Contributors */}
                      {anomaly.keyEmployees.length > 0 && (
                        <div className="pt-1">
                          <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                            Primary Employee Variance Contributors:
                          </span>
                          <div className="flex flex-wrap gap-2 mt-1.5">
                            {anomaly.keyEmployees.map((emp, i) => (
                              <span
                                key={i}
                                className="inline-flex items-center text-[11px] bg-white border border-slate-200 px-2 py-0.5 rounded-md text-slate-800 shadow-2xs"
                              >
                                <Users className="w-3 h-3 text-slate-400 mr-1" />
                                <strong>{emp.name}</strong> ({emp.code}):{' '}
                                <span className="text-indigo-700 font-medium ml-1">{emp.impact}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Action button */}
                    <div className="self-start shrink-0">
                      <button
                        onClick={() => onNavigateTab(anomaly.targetTab)}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1 cursor-pointer shadow-xs"
                      >
                        <span>Inspect in Module</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. FOOTER ADVISORY BANNER */}
      <div className="p-3.5 px-5 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center space-x-2">
          <Info className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>
            Statutory comparisons strictly observe Indian regulatory caps: EPFO (₹25,000 ceiling), ESIC (₹21,000 threshold), and Section 192 TDS brackets.
          </span>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <button
            onClick={() => onNavigateTab('reconciliation')}
            className="text-indigo-700 hover:text-indigo-900 font-bold transition cursor-pointer flex items-center"
          >
            <span>Open Reconciliation Master</span>
            <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
          </button>
        </div>
      </div>

      {/* Local Rules Modal fallback */}
      {localRulesModule && (
        <StatutoryRulesModal
          isOpen={localRulesModule !== null}
          onClose={() => setLocalRulesModule(null)}
          initialModule={localRulesModule}
          onNavigateTab={onNavigateTab}
          onOpenConfig={onOpenConfig}
          onDownloadChallan={handleDownload}
        />
      )}
    </div>
  );
};

interface StatutoryPillarCardProps {
  analysis: ComponentVarianceAnalysis;
  moduleKey: StatutoryModuleKey;
  currentMonthName: string;
  previousMonthName: string;
  previousYearMonthName?: string;
  previousFinancialYear?: string;
  showYoY?: boolean;
  formatINR: (num: number) => string;
  formatDeltaINR: (num: number) => string;
  formatDeltaPct: (num: number) => string;
  isSelected: boolean;
  onClick: () => void;
  onInspect: () => void;
  onDownloadChallan: () => void;
  onOpenRules: (key: StatutoryModuleKey) => void;
  onAdjustThresholds: (key: StatutoryModuleKey) => void;
  accentColor: 'indigo' | 'emerald' | 'amber' | 'rose';
  customActions?: any[];
}

const StatutoryPillarCard: React.FC<StatutoryPillarCardProps> = ({
  analysis,
  moduleKey,
  formatINR,
  formatDeltaINR,
  formatDeltaPct,
  isSelected,
  onClick,
  onInspect,
  onDownloadChallan,
  onOpenRules,
  onAdjustThresholds,
  accentColor,
  showYoY = false,
  previousYearMonthName,
  previousFinancialYear,
  customActions = [],
}) => {
  const isPositive = analysis.deltaAmount > 0;

  const colorClasses = {
    indigo: {
      badge: 'text-indigo-700 bg-indigo-50 border-indigo-200',
      activeBorder: 'border-indigo-300 ring-2 ring-indigo-500/20',
    },
    emerald: {
      badge: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      activeBorder: 'border-emerald-300 ring-2 ring-emerald-500/20',
    },
    amber: {
      badge: 'text-amber-700 bg-amber-50 border-amber-200',
      activeBorder: 'border-amber-300 ring-2 ring-amber-500/20',
    },
    rose: {
      badge: 'text-rose-700 bg-rose-50 border-rose-200',
      activeBorder: 'border-rose-300 ring-2 ring-rose-500/20',
    },
  }[accentColor];

  const dueNoticeText =
    moduleKey === 'pf'
      ? '15th of following month (ECR)'
      : moduleKey === 'esi'
      ? '15th of following month'
      : moduleKey === 'pt'
      ? '20th of following month'
      : moduleKey === 'tds'
      ? '7th of following month'
      : 'Staggered: 7th, 15th, 20th';

  return (
    <StatutoryQuickActionTooltip
      moduleKey={moduleKey}
      moduleName={analysis.label || analysis.shortName}
      subTitle={analysis.actName}
      currentLiability={analysis.currentAmount}
      dueDateNotice={dueNoticeText}
      statusBadge={analysis.isSpike ? 'Variance Spike' : 'Slab Compliant'}
      statusType={analysis.isSpike ? 'warning' : 'success'}
      onDownloadChallan={onDownloadChallan}
      downloadLabel={`Download ${analysis.shortName} Challan`}
      downloadSublabel="Government upload template & working sheet"
      onOpenRules={() => onOpenRules(moduleKey)}
      onAdjustThresholds={() => onAdjustThresholds(moduleKey)}
      onNavigateModule={onInspect}
      navigateLabel={`Open ${analysis.shortName} Module`}
      customActions={customActions}
      position="bottom"
      align="center"
    >
      <div
        onClick={onClick}
        className={`p-3.5 rounded-xl border transition cursor-pointer flex flex-col justify-between h-full ${
          isSelected
            ? `bg-white ${colorClasses.activeBorder} shadow-xs`
            : analysis.isSpike
            ? 'bg-amber-50/40 border-amber-200/90 hover:bg-amber-50/70'
            : 'bg-white border-slate-200 hover:border-slate-300'
        }`}
      >
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider truncate">
              {analysis.shortName}
            </span>
            <div className="flex items-center space-x-1">
              {analysis.isSpike ? (
                <span className="text-[9px] font-extrabold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.2 rounded-full animate-pulse">
                  SPIKE
                </span>
              ) : (
                <span className="text-[9px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                  NORMAL
                </span>
              )}
            </div>
          </div>

          <div className="text-lg font-extrabold text-slate-900 mt-1">
            {formatINR(analysis.currentAmount)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 space-y-0.5">
            <div>Prev: {formatINR(analysis.previousAmount)}</div>
            {showYoY && previousYearMonthName && (
              <div className="text-purple-700 font-bold text-[10px] bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200 truncate">
                YoY ({previousYearMonthName.slice(0, 3)}): {formatINR(analysis.prevYearAmount)} ({formatDeltaPct(analysis.yoyDeltaPercentage)})
              </div>
            )}
          </div>
        </div>

        <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
          <span
            className={`font-bold inline-flex items-center text-[11px] ${
              isPositive
                ? analysis.isSpike
                  ? 'text-rose-700'
                  : 'text-amber-700'
                : 'text-emerald-700'
            }`}
          >
            {isPositive ? (
              <TrendingUp className="w-3 h-3 mr-0.5" />
            ) : (
              <TrendingDown className="w-3 h-3 mr-0.5" />
            )}
            {formatDeltaPct(analysis.deltaPercentage)}
          </span>

          <span className="text-[10px] text-slate-500 font-medium">
            {analysis.currentEmployees} Active{showYoY && analysis.yoyEmployeeDelta !== 0 ? ` (${analysis.yoyEmployeeDelta >= 0 ? '+' : ''}${analysis.yoyEmployeeDelta} YoY)` : ''}
          </span>
        </div>
      </div>
    </StatutoryQuickActionTooltip>
  );
};
