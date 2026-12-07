import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import {
  BarChart3,
  TrendingUp,
  Users,
  Percent,
  Layers,
  Info,
  Download,
  Building2,
  DollarSign,
  ShieldCheck,
  CheckCircle2,
  PieChart,
} from 'lucide-react';
import { ValidatedRecord } from '../../types/payroll';
import { downloadCSV } from '../../utils/exportUtils';

interface TDSBurdenDistributionChartProps {
  records: ValidatedRecord[];
  currentMonth: string;
}

export interface IncomeBracketData {
  id: string;
  label: string;
  minIncome: number;
  maxIncome: number;
  employeeCount: number;
  totalAnnualGross: number;
  totalAnnualTaxBurden: number;
  avgAnnualGross: number;
  avgTaxPerEmployee: number;
  effectiveTaxRatePercent: number;
  taxBurdenSharePercent: number;
  headcountSharePercent: number;
  newRegimeCount: number;
  oldRegimeCount: number;
  newRegimeTax: number;
  oldRegimeTax: number;
}

export const TDSBurdenDistributionChart: React.FC<TDSBurdenDistributionChartProps> = ({
  records,
  currentMonth,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [activeMetric, setActiveMetric] = useState<
    'taxBurden' | 'effectiveRate' | 'headcountVsTax'
  >('taxBurden');
  const [hoveredBracket, setHoveredBracket] = useState<IncomeBracketData | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  // Compute bracket breakdown from records
  const bracketData = useMemo<IncomeBracketData[]>(() => {
    // 6 Income Brackets (Annual Gross Salary)
    const bracketsConfig = [
      { id: 'b1', label: 'Up to ₹5L', min: 0, max: 500000 },
      { id: 'b2', label: '₹5L - ₹10L', min: 500000, max: 1000000 },
      { id: 'b3', label: '₹10L - ₹15L', min: 1000000, max: 1500000 },
      { id: 'b4', label: '₹15L - ₹20L', min: 1500000, max: 2000000 },
      { id: 'b5', label: '₹20L - ₹25L', min: 2000000, max: 2500000 },
      { id: 'b6', label: 'Above ₹25L', min: 2500000, max: Infinity },
    ];

    const aggregates = bracketsConfig.map((b) => ({
      id: b.id,
      label: b.label,
      minIncome: b.min,
      maxIncome: b.max,
      employeeCount: 0,
      totalAnnualGross: 0,
      totalAnnualTaxBurden: 0,
      avgAnnualGross: 0,
      avgTaxPerEmployee: 0,
      effectiveTaxRatePercent: 0,
      taxBurdenSharePercent: 0,
      headcountSharePercent: 0,
      newRegimeCount: 0,
      oldRegimeCount: 0,
      newRegimeTax: 0,
      oldRegimeTax: 0,
    }));

    // Aggregate records
    records.forEach((r) => {
      const annualGross = (r.calculatedGross || r.tds?.grossSalary || 0) * 12;
      const annualTax = (r.tds?.totalTaxDeduction || 0) * 12;
      const regime = r.tds?.selectedRegime || 'NEW';

      const targetIdx = bracketsConfig.findIndex(
        (b) => annualGross >= b.min && (b.max === Infinity || annualGross < b.max)
      );

      const idx = targetIdx >= 0 ? targetIdx : 0;
      aggregates[idx].employeeCount += 1;
      aggregates[idx].totalAnnualGross += annualGross;
      aggregates[idx].totalAnnualTaxBurden += annualTax;

      if (regime === 'OLD') {
        aggregates[idx].oldRegimeCount += 1;
        aggregates[idx].oldRegimeTax += annualTax;
      } else {
        aggregates[idx].newRegimeCount += 1;
        aggregates[idx].newRegimeTax += annualTax;
      }
    });

    const totalCompanyTax = aggregates.reduce((sum, b) => sum + b.totalAnnualTaxBurden, 0);
    const totalCompanyHeadcount = records.length || 1;

    return aggregates.map((b) => {
      const avgGross = b.employeeCount > 0 ? b.totalAnnualGross / b.employeeCount : 0;
      const avgTax = b.employeeCount > 0 ? b.totalAnnualTaxBurden / b.employeeCount : 0;
      const effectiveRate =
        b.totalAnnualGross > 0 ? (b.totalAnnualTaxBurden / b.totalAnnualGross) * 100 : 0;
      const taxShare = totalCompanyTax > 0 ? (b.totalAnnualTaxBurden / totalCompanyTax) * 100 : 0;
      const headcountShare = (b.employeeCount / totalCompanyHeadcount) * 100;

      return {
        ...b,
        avgAnnualGross: Math.round(avgGross),
        avgTaxPerEmployee: Math.round(avgTax),
        effectiveTaxRatePercent: Math.round(effectiveRate * 10) / 10,
        taxBurdenSharePercent: Math.round(taxShare * 10) / 10,
        headcountSharePercent: Math.round(headcountShare * 10) / 10,
      };
    });
  }, [records]);

  // Overall KPI figures
  const totalCompanyTaxBurden = useMemo(
    () => bracketData.reduce((sum, b) => sum + b.totalAnnualTaxBurden, 0),
    [bracketData]
  );
  const totalCompanyGross = useMemo(
    () => bracketData.reduce((sum, b) => sum + b.totalAnnualGross, 0),
    [bracketData]
  );
  const companyOverallEffectiveRate =
    totalCompanyGross > 0 ? (totalCompanyTaxBurden / totalCompanyGross) * 100 : 0;

  // Highest contributing bracket
  const highestBurdenBracket = useMemo(() => {
    return [...bracketData].sort(
      (a, b) => b.totalAnnualTaxBurden - a.totalAnnualTaxBurden
    )[0];
  }, [bracketData]);

  // Nil tax beneficiaries
  const nilTaxEmployees = useMemo(() => {
    return records.filter((r) => (r.tds?.totalTaxDeduction || 0) === 0).length;
  }, [records]);

  // D3 Chart Render Effect
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const containerWidth = containerRef.current.clientWidth || 750;
    const height = 380;
    const margin = { top: 35, right: 60, bottom: 50, left: 75 };
    const width = containerWidth - margin.left - margin.right;

    // Clear previous SVG contents
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    svg
      .attr('viewBox', `0 0 ${containerWidth} ${height}`)
      .attr('width', '100%')
      .attr('height', height);

    // Defs for gradients & filters
    const defs = svg.append('defs');

    // Gradient 1: Tax Burden (Indigo to Violet)
    const burdenGrad = defs
      .append('linearGradient')
      .attr('id', 'taxBurdenGradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    burdenGrad.append('stop').attr('offset', '0%').attr('stop-color', '#6366f1');
    burdenGrad.append('stop').attr('offset', '100%').attr('stop-color', '#4338ca');

    // Gradient 2: Effective Rate (Emerald to Teal)
    const rateGrad = defs
      .append('linearGradient')
      .attr('id', 'rateGradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    rateGrad.append('stop').attr('offset', '0%').attr('stop-color', '#10b981');
    rateGrad.append('stop').attr('offset', '100%').attr('stop-color', '#047857');

    // Gradient 3: Headcount (Sky to Blue)
    const headGrad = defs
      .append('linearGradient')
      .attr('id', 'headcountGradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    headGrad.append('stop').attr('offset', '0%').attr('stop-color', '#38bdf8');
    headGrad.append('stop').attr('offset', '100%').attr('stop-color', '#0284c7');

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // X Scale: Income Brackets
    const xScale = d3
      .scaleBand()
      .domain(bracketData.map((d) => d.label))
      .range([0, width])
      .padding(0.28);

    // Gridlines background
    const innerHeight = height - margin.top - margin.bottom;

    if (activeMetric === 'taxBurden') {
      // Y1 Scale: Tax Burden (in ₹ Lakhs)
      const maxTax = d3.max(bracketData, (d: IncomeBracketData) => d.totalAnnualTaxBurden) || 1000000;
      const yScaleLeft = d3
        .scaleLinear()
        .domain([0, maxTax * 1.15])
        .range([innerHeight, 0])
        .nice();

      // Y2 Scale: Share of Company Tax (%)
      const maxShare = d3.max(bracketData, (d: IncomeBracketData) => d.taxBurdenSharePercent) || 50;
      const yScaleRight = d3
        .scaleLinear()
        .domain([0, Math.max(10, maxShare * 1.2)])
        .range([innerHeight, 0])
        .nice();

      // Add horizontal grid lines
      g.append('g')
        .attr('class', 'grid')
        .call(
          d3
            .axisLeft(yScaleLeft)
            .ticks(5)
            .tickSize(-width)
            .tickFormat(() => '')
        )
        .selectAll('line')
        .attr('stroke', '#f1f5f9')
        .attr('stroke-dasharray', '2,2');

      g.select('.domain').remove();

      // Bars: Total Tax Burden
      g.selectAll<SVGRectElement, IncomeBracketData>('.bar-burden')
        .data(bracketData)
        .enter()
        .append('rect')
        .attr('class', 'bar-burden')
        .attr('x', (d: IncomeBracketData) => xScale(d.label) || 0)
        .attr('width', xScale.bandwidth())
        .attr('y', innerHeight)
        .attr('height', 0)
        .attr('fill', 'url(#taxBurdenGradient)')
        .attr('rx', 6)
        .style('cursor', 'pointer')
        .on('mouseenter', function (event: MouseEvent, d: IncomeBracketData) {
          d3.select(this).transition().duration(150).attr('fill', '#4f46e5');
          setHoveredBracket(d);
          const [mx, my] = d3.pointer(event, containerRef.current);
          setTooltipPos({ x: mx, y: my });
        })
        .on('mousemove', function (event: MouseEvent) {
          const [mx, my] = d3.pointer(event, containerRef.current);
          setTooltipPos({ x: mx, y: my });
        })
        .on('mouseleave', function () {
          d3.select(this).transition().duration(150).attr('fill', 'url(#taxBurdenGradient)');
          setHoveredBracket(null);
        })
        .transition()
        .duration(650)
        .delay((_, i) => i * 60)
        .attr('y', (d: IncomeBracketData) => yScaleLeft(d.totalAnnualTaxBurden))
        .attr('height', (d: IncomeBracketData) => innerHeight - yScaleLeft(d.totalAnnualTaxBurden));

      // Bar Value Labels (Lakhs)
      g.selectAll<SVGTextElement, IncomeBracketData>('.bar-label')
        .data(bracketData)
        .enter()
        .append('text')
        .attr('class', 'bar-label')
        .attr('x', (d: IncomeBracketData) => (xScale(d.label) || 0) + xScale.bandwidth() / 2)
        .attr('y', (d: IncomeBracketData) => yScaleLeft(d.totalAnnualTaxBurden) - 8)
        .attr('text-anchor', 'middle')
        .attr('font-size', '10px')
        .attr('font-weight', 'bold')
        .attr('font-family', 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace')
        .attr('fill', '#334155')
        .text((d: IncomeBracketData) => (d.totalAnnualTaxBurden > 0 ? `₹${(d.totalAnnualTaxBurden / 100000).toFixed(1)}L` : '₹0'));

      // Line & Dots for Tax Burden Share (%)
      const lineGen = d3
        .line<IncomeBracketData>()
        .x((d: IncomeBracketData) => (xScale(d.label) || 0) + xScale.bandwidth() / 2)
        .y((d: IncomeBracketData) => yScaleRight(d.taxBurdenSharePercent))
        .curve(d3.curveMonotoneX);

      // Path
      g.append('path')
        .datum(bracketData)
        .attr('fill', 'none')
        .attr('stroke', '#f59e0b')
        .attr('stroke-width', 2.5)
        .attr('d', lineGen);

      // Dots
      g.selectAll<SVGCircleElement, IncomeBracketData>('.dot-share')
        .data(bracketData)
        .enter()
        .append('circle')
        .attr('class', 'dot-share')
        .attr('cx', (d: IncomeBracketData) => (xScale(d.label) || 0) + xScale.bandwidth() / 2)
        .attr('cy', (d: IncomeBracketData) => yScaleRight(d.taxBurdenSharePercent))
        .attr('r', 4.5)
        .attr('fill', '#ffffff')
        .attr('stroke', '#d97706')
        .attr('stroke-width', 2.5);

      // Left Y Axis (Tax in Lakhs)
      const yAxisLeft = d3
        .axisLeft(yScaleLeft)
        .ticks(5)
        .tickFormat((d) => `₹${Number(d) / 100000}L`);

      g.append('g')
        .attr('class', 'y-axis-left')
        .call(yAxisLeft)
        .selectAll('text')
        .attr('font-size', '10px')
        .attr('fill', '#64748b');

      // Right Y Axis (Share %)
      const yAxisRight = d3
        .axisRight(yScaleRight)
        .ticks(5)
        .tickFormat((d) => `${d}%`);

      g.append('g')
        .attr('class', 'y-axis-right')
        .attr('transform', `translate(${width}, 0)`)
        .call(yAxisRight)
        .selectAll('text')
        .attr('font-size', '10px')
        .attr('fill', '#d97706');
    } else if (activeMetric === 'effectiveRate') {
      // Metric 2: Effective Tax Rate (%)
      const maxRate = Math.max(30, (d3.max(bracketData, (d: IncomeBracketData) => d.effectiveTaxRatePercent) || 0) * 1.2);
      const yScale = d3
        .scaleLinear()
        .domain([0, maxRate])
        .range([innerHeight, 0])
        .nice();

      // Gridlines
      g.append('g')
        .call(
          d3
            .axisLeft(yScale)
            .ticks(5)
            .tickSize(-width)
            .tickFormat(() => '')
        )
        .selectAll('line')
        .attr('stroke', '#f1f5f9');

      // Bars for Effective Rate
      g.selectAll<SVGRectElement, IncomeBracketData>('.bar-rate')
        .data(bracketData)
        .enter()
        .append('rect')
        .attr('class', 'bar-rate')
        .attr('x', (d: IncomeBracketData) => xScale(d.label) || 0)
        .attr('width', xScale.bandwidth())
        .attr('y', innerHeight)
        .attr('height', 0)
        .attr('fill', 'url(#rateGradient)')
        .attr('rx', 6)
        .style('cursor', 'pointer')
        .on('mouseenter', function (event: MouseEvent, d: IncomeBracketData) {
          d3.select(this).transition().duration(150).attr('fill', '#059669');
          setHoveredBracket(d);
          const [mx, my] = d3.pointer(event, containerRef.current);
          setTooltipPos({ x: mx, y: my });
        })
        .on('mousemove', function (event: MouseEvent) {
          const [mx, my] = d3.pointer(event, containerRef.current);
          setTooltipPos({ x: mx, y: my });
        })
        .on('mouseleave', function () {
          d3.select(this).transition().duration(150).attr('fill', 'url(#rateGradient)');
          setHoveredBracket(null);
        })
        .transition()
        .duration(650)
        .delay((_, i) => i * 60)
        .attr('y', (d: IncomeBracketData) => yScale(d.effectiveTaxRatePercent))
        .attr('height', (d: IncomeBracketData) => innerHeight - yScale(d.effectiveTaxRatePercent));

      // Labels on top of bars
      g.selectAll<SVGTextElement, IncomeBracketData>('.rate-label')
        .data(bracketData)
        .enter()
        .append('text')
        .attr('class', 'rate-label')
        .attr('x', (d: IncomeBracketData) => (xScale(d.label) || 0) + xScale.bandwidth() / 2)
        .attr('y', (d: IncomeBracketData) => yScale(d.effectiveTaxRatePercent) - 8)
        .attr('text-anchor', 'middle')
        .attr('font-size', '11px')
        .attr('font-weight', 'bold')
        .attr('fill', '#047857')
        .text((d: IncomeBracketData) => `${d.effectiveTaxRatePercent}%`);

      // Left Y Axis
      const yAxis = d3
        .axisLeft(yScale)
        .ticks(5)
        .tickFormat((d) => `${d}%`);

      g.append('g')
        .call(yAxis)
        .selectAll('text')
        .attr('font-size', '10px')
        .attr('fill', '#64748b');
    } else {
      // Metric 3: Headcount Share vs Tax Share (Side-by-side grouped bars)
      const xSubgroup = d3
        .scaleBand()
        .domain(['headcount', 'taxBurden'])
        .range([0, xScale.bandwidth()])
        .padding(0.1);

      const maxVal = Math.max(
        60,
        (d3.max(bracketData, (d: IncomeBracketData) => Math.max(d.headcountSharePercent, d.taxBurdenSharePercent)) || 0) * 1.2
      );

      const yScale = d3
        .scaleLinear()
        .domain([0, maxVal])
        .range([innerHeight, 0])
        .nice();

      // Grid
      g.append('g')
        .call(
          d3
            .axisLeft(yScale)
            .ticks(5)
            .tickSize(-width)
            .tickFormat(() => '')
        )
        .selectAll('line')
        .attr('stroke', '#f1f5f9');

      // Groups
      const bracketGroups = g
        .selectAll<SVGGElement, IncomeBracketData>('.bracket-group')
        .data(bracketData)
        .enter()
        .append('g')
        .attr('class', 'bracket-group')
        .attr('transform', (d: IncomeBracketData) => `translate(${xScale(d.label) || 0}, 0)`);

      // Headcount Bar
      bracketGroups
        .append('rect')
        .attr('x', xSubgroup('headcount') || 0)
        .attr('width', xSubgroup.bandwidth())
        .attr('y', innerHeight)
        .attr('height', 0)
        .attr('fill', 'url(#headcountGradient)')
        .attr('rx', 4)
        .style('cursor', 'pointer')
        .on('mouseenter', function (event: MouseEvent, d: IncomeBracketData) {
          setHoveredBracket(d);
          const [mx, my] = d3.pointer(event, containerRef.current);
          setTooltipPos({ x: mx, y: my });
        })
        .on('mousemove', function (event: MouseEvent) {
          const [mx, my] = d3.pointer(event, containerRef.current);
          setTooltipPos({ x: mx, y: my });
        })
        .on('mouseleave', () => setHoveredBracket(null))
        .transition()
        .duration(650)
        .delay((_, i) => i * 50)
        .attr('y', (d: IncomeBracketData) => yScale(d.headcountSharePercent))
        .attr('height', (d: IncomeBracketData) => innerHeight - yScale(d.headcountSharePercent));

      // Tax Burden Bar
      bracketGroups
        .append('rect')
        .attr('x', xSubgroup('taxBurden') || 0)
        .attr('width', xSubgroup.bandwidth())
        .attr('y', innerHeight)
        .attr('height', 0)
        .attr('fill', 'url(#taxBurdenGradient)')
        .attr('rx', 4)
        .style('cursor', 'pointer')
        .on('mouseenter', function (event: MouseEvent, d: IncomeBracketData) {
          setHoveredBracket(d);
          const [mx, my] = d3.pointer(event, containerRef.current);
          setTooltipPos({ x: mx, y: my });
        })
        .on('mousemove', function (event: MouseEvent) {
          const [mx, my] = d3.pointer(event, containerRef.current);
          setTooltipPos({ x: mx, y: my });
        })
        .on('mouseleave', () => setHoveredBracket(null))
        .transition()
        .duration(650)
        .delay((_, i) => i * 50 + 20)
        .attr('y', (d: IncomeBracketData) => yScale(d.taxBurdenSharePercent))
        .attr('height', (d: IncomeBracketData) => innerHeight - yScale(d.taxBurdenSharePercent));

      // Y Axis
      const yAxis = d3
        .axisLeft(yScale)
        .ticks(5)
        .tickFormat((d) => `${d}%`);

      g.append('g')
        .call(yAxis)
        .selectAll('text')
        .attr('font-size', '10px')
        .attr('fill', '#64748b');
    }

    // X Axis (Income Brackets)
    const xAxis = d3.axisBottom(xScale);
    g.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0, ${innerHeight})`)
      .call(xAxis)
      .selectAll('text')
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('fill', '#334155')
      .attr('dy', '1em');

    // Style axis lines
    g.selectAll('.domain').attr('stroke', '#cbd5e1');
    g.selectAll('.tick line').attr('stroke', '#cbd5e1');
  }, [bracketData, activeMetric]);

  // CSV Export of Bracket Data
  const handleExportCSV = () => {
    const csvRows = bracketData.map((b) => ({
      Income_Bracket: b.label,
      Employee_Count: b.employeeCount,
      Headcount_Share_Pct: `${b.headcountSharePercent}%`,
      Total_Annual_Gross: b.totalAnnualGross,
      Total_Annual_Tax_Burden: b.totalAnnualTaxBurden,
      Tax_Burden_Share_Pct: `${b.taxBurdenSharePercent}%`,
      Effective_Tax_Rate_Pct: `${b.effectiveTaxRatePercent}%`,
      Avg_Tax_Per_Employee: b.avgTaxPerEmployee,
      New_Regime_Employees: b.newRegimeCount,
      Old_Regime_Employees: b.oldRegimeCount,
    }));
    downloadCSV(`Company_TDS_Tax_Burden_Distribution_${currentMonth}.csv`, csvRows);
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Cards for Company-Wide Tax Distribution */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Card 1: Total Annual Company Tax Burden */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Total Company Tax Burden</span>
            <Building2 className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-black text-slate-900 mt-1 font-mono">
            ₹{(totalCompanyTaxBurden / 100000).toFixed(2)}L
          </div>
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            Annualized TDS across all brackets
          </span>
        </div>

        {/* Card 2: Highest Burden Bracket */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Heaviest Taxed Bracket</span>
            <TrendingUp className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {highestBurdenBracket?.label || 'N/A'}
          </div>
          <span className="text-[10px] text-amber-700 font-semibold mt-0.5 block">
            Bears {highestBurdenBracket?.taxBurdenSharePercent || 0}% of all company TDS
          </span>
        </div>

        {/* Card 3: Company Effective Tax Rate */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Company Effective Rate</span>
            <Percent className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-emerald-700 mt-1 font-mono">
            {companyOverallEffectiveRate.toFixed(1)}%
          </div>
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            Total tax as % of total payroll gross
          </span>
        </div>

        {/* Card 4: Nil Tax Beneficiaries */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Zero-Tax Beneficiaries</span>
            <ShieldCheck className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-xl font-black text-sky-700 mt-1 font-mono">
            {nilTaxEmployees}{' '}
            <span className="text-xs font-normal text-slate-500">
              ({((nilTaxEmployees / (records.length || 1)) * 100).toFixed(0)}%)
            </span>
          </div>
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            Employees with ₹0 TDS under Sec 87A
          </span>
        </div>
      </div>

      {/* Main D3 Chart Container */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs relative">
        {/* Controls Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-100 gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-slate-900">
                  Tax Burden Distribution by Income Bracket
                </h3>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  D3.js Visualization
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Visualizing how tax slabs and Section 87A rebate shape statutory burden across income tiers.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Metric Selector Tabs */}
            <div className="bg-slate-100 p-1 rounded-xl flex items-center text-xs">
              <button
                type="button"
                onClick={() => setActiveMetric('taxBurden')}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  activeMetric === 'taxBurden'
                    ? 'bg-white text-indigo-700 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tax Burden & Share
              </button>
              <button
                type="button"
                onClick={() => setActiveMetric('effectiveRate')}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  activeMetric === 'effectiveRate'
                    ? 'bg-white text-indigo-700 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Effective Tax Rate %
              </button>
              <button
                type="button"
                onClick={() => setActiveMetric('headcountVsTax')}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  activeMetric === 'headcountVsTax'
                    ? 'bg-white text-indigo-700 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Headcount vs Tax Share
              </button>
            </div>

            {/* CSV Export */}
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
            >
              <Download className="w-3.5 h-3.5 mr-1 text-slate-500" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Dynamic Legend */}
        <div className="flex items-center justify-between text-xs py-3 border-b border-slate-50">
          <div className="flex items-center space-x-5 text-[11px] text-slate-600">
            {activeMetric === 'taxBurden' && (
              <>
                <span className="flex items-center">
                  <span className="w-3 h-3 rounded bg-indigo-600 mr-1.5" />
                  Annual Tax Burden (₹ Lakhs, Left Axis)
                </span>
                <span className="flex items-center">
                  <span className="w-3 h-1 bg-amber-500 rounded-full mr-1.5" />
                  <span className="w-2 h-2 rounded-full border border-amber-600 bg-white mr-1.5" />
                  Tax Burden Share (% of Company Total, Right Axis)
                </span>
              </>
            )}
            {activeMetric === 'effectiveRate' && (
              <span className="flex items-center">
                <span className="w-3 h-3 rounded bg-emerald-600 mr-1.5" />
                Effective Tax Rate (% of Annual Gross)
              </span>
            )}
            {activeMetric === 'headcountVsTax' && (
              <>
                <span className="flex items-center">
                  <span className="w-3 h-3 rounded bg-sky-500 mr-1.5" />
                  Staff Headcount Share (%)
                </span>
                <span className="flex items-center">
                  <span className="w-3 h-3 rounded bg-indigo-600 mr-1.5" />
                  Company Tax Share (%)
                </span>
              </>
            )}
          </div>

          <span className="text-[11px] text-slate-400 hidden sm:inline">
            Hover over bars for detailed bracket breakdown
          </span>
        </div>

        {/* D3 Render Area */}
        <div ref={containerRef} className="relative w-full pt-3">
          <svg ref={svgRef} className="overflow-visible" />

          {/* Interactive D3 Tooltip */}
          {hoveredBracket && tooltipPos && (
            <div
              className="absolute z-20 pointer-events-none bg-slate-900/95 text-white p-3.5 rounded-xl shadow-2xl border border-slate-700/60 backdrop-blur-md text-xs w-64 transition-all duration-75"
              style={{
                left: `${Math.min(
                  tooltipPos.x + 15,
                  (containerRef.current?.clientWidth || 700) - 270
                )}px`,
                top: `${Math.max(10, tooltipPos.y - 120)}px`,
              }}
            >
              <div className="font-bold text-sm text-indigo-300 pb-1.5 border-b border-slate-700/80 flex items-center justify-between">
                <span>{hoveredBracket.label}</span>
                <span className="text-[10px] text-slate-400 font-normal">
                  {hoveredBracket.employeeCount} staff (
                  {hoveredBracket.headcountSharePercent}%)
                </span>
              </div>

              <div className="mt-2 space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Tax Burden:</span>
                  <span className="font-mono font-bold text-emerald-400">
                    ₹{(hoveredBracket.totalAnnualTaxBurden / 100000).toFixed(2)} Lakhs
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Share of Company Tax:</span>
                  <span className="font-mono font-bold text-amber-300">
                    {hoveredBracket.taxBurdenSharePercent}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Effective Tax Rate:</span>
                  <span className="font-mono font-bold text-indigo-300">
                    {hoveredBracket.effectiveTaxRatePercent}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Avg Tax per Staff:</span>
                  <span className="font-mono text-slate-300">
                    ₹{hoveredBracket.avgTaxPerEmployee.toLocaleString()}/yr
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-800 text-[10px] text-slate-400">
                  <span>Regime Split:</span>
                  <span>
                    New: {hoveredBracket.newRegimeCount} • Old: {hoveredBracket.oldRegimeCount}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Income Bracket Analytics Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h4 className="text-xs font-bold text-slate-900">
              Income Bracket Tax Distribution Matrix
            </h4>
            <p className="text-[11px] text-slate-500">
              Granular breakdown of tax liabilities, effective rates, and regime distribution across income tiers.
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono font-semibold">
            {records.length} total employees
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Income Bracket</th>
                <th className="py-3 px-4 text-center">Employees</th>
                <th className="py-3 px-4 text-center">Headcount %</th>
                <th className="py-3 px-4 text-right">Total Annual Gross</th>
                <th className="py-3 px-4 text-right font-extrabold text-indigo-700">
                  Annual Tax Burden
                </th>
                <th className="py-3 px-4 text-right">Tax Share %</th>
                <th className="py-3 px-4 text-right">Effective Rate</th>
                <th className="py-3 px-4 text-center">Regime (New/Old)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
              {bracketData.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50 transition font-sans">
                  <td className="py-3 px-4 font-bold text-slate-900">{b.label}</td>
                  <td className="py-3 px-4 text-center font-mono">{b.employeeCount}</td>
                  <td className="py-3 px-4 text-center text-slate-500 font-mono">
                    {b.headcountSharePercent}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-700">
                    ₹{b.totalAnnualGross.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-indigo-700">
                    ₹{b.totalAnnualTaxBurden.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-amber-700">
                    {b.taxBurdenSharePercent}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono">
                    <span
                      className={`px-2 py-0.5 rounded font-bold ${
                        b.effectiveTaxRatePercent === 0
                          ? 'bg-slate-100 text-slate-600'
                          : b.effectiveTaxRatePercent < 10
                          ? 'bg-emerald-100 text-emerald-800'
                          : b.effectiveTaxRatePercent < 20
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {b.effectiveTaxRatePercent}%
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center text-slate-600 font-mono">
                    <span className="text-emerald-700 font-bold">{b.newRegimeCount}</span> /{' '}
                    <span className="text-indigo-700 font-bold">{b.oldRegimeCount}</span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 font-bold text-slate-900 border-t border-slate-200 font-mono text-xs">
              <tr>
                <td className="py-3 px-4 font-sans">Total Company</td>
                <td className="py-3 px-4 text-center">{records.length}</td>
                <td className="py-3 px-4 text-center">100%</td>
                <td className="py-3 px-4 text-right">₹{totalCompanyGross.toLocaleString()}</td>
                <td className="py-3 px-4 text-right text-indigo-700">
                  ₹{totalCompanyTaxBurden.toLocaleString()}
                </td>
                <td className="py-3 px-4 text-right text-amber-700">100%</td>
                <td className="py-3 px-4 text-right text-emerald-800">
                  {companyOverallEffectiveRate.toFixed(1)}%
                </td>
                <td className="py-3 px-4 text-center">—</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
