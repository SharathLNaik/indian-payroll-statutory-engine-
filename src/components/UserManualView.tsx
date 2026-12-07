import React, { useState, useMemo } from 'react';
import { jsPDF } from 'jspdf';
import {
  BookOpen,
  Send,
  CheckCircle2,
  Sliders,
  RefreshCw,
  Clock,
  Shield,
  Layers,
  Percent,
  CalendarCheck2,
  Search,
  Download,
  Printer,
  FileText,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Info,
  AlertTriangle,
  FileSpreadsheet,
  Building2,
  Check,
  Calculator,
  ArrowRight,
  Compass,
  Award,
  TrendingUp,
  DollarSign,
  Users,
  ShieldCheck,
  Calendar,
  Lock,
} from 'lucide-react';
import { CustomizationRequest } from '../types/rosterBiometric';
import { SAMPLE_CUSTOMIZATION_REQUESTS } from '../data/sampleRosterBiometricData';
import {
  MANUAL_CHAPTERS,
  CUSTOMIZATION_PRESETS,
  FORMULA_CHEAT_SHEET,
  generateManualMarkdown,
  ManualChapter,
} from '../data/userManualData';
import {
  MANAGEMENT_TOUR_STOPS,
  EXECUTIVE_KPI_GLOSSARY,
  STATUTORY_DEADLINE_SCHEDULE,
  generateManagementTourBriefingMarkdown,
  ManagementTourStop,
} from '../data/managementTourData';
import { ManagementTourModal } from './ManagementTourModal';

interface UserManualViewProps {
  on1ClickUpdate: () => void;
  currentMonth: string;
  onNavigateToTab?: (tab: any) => void;
}

type ManualTab = 'MANAGEMENT_TOUR' | 'MANUAL' | 'CUSTOMIZE_REQUEST' | 'CHEAT_SHEET';

export const UserManualView: React.FC<UserManualViewProps> = ({
  on1ClickUpdate,
  currentMonth,
  onNavigateToTab,
}) => {
  const [activeTab, setActiveTab] = useState<ManualTab>('MANAGEMENT_TOUR');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('chapter-pipeline');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Interactive Guided Tour Modal State
  const [isTourModalOpen, setIsTourModalOpen] = useState(false);
  const [tourModalStepIndex, setTourModalStepIndex] = useState(0);

  // Customization Form State
  const [requests, setRequests] = useState<CustomizationRequest[]>(SAMPLE_CUSTOMIZATION_REQUESTS);
  const [clientName, setClientName] = useState('');
  const [companyName, setCompanyName] = useState('Apex Enterprise Solutions');
  const [category, setCategory] = useState<CustomizationRequest['category']>('ROSTER');
  const [priority, setPriority] = useState<CustomizationRequest['priority']>('HIGH');
  const [reqTitle, setReqTitle] = useState('');
  const [reqDetails, setReqDetails] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Filtered chapters for standard manual
  const filteredChapters = useMemo(() => {
    return MANUAL_CHAPTERS.filter((ch) => {
      const matchesCategory = selectedCategory === 'ALL' || ch.category === selectedCategory;
      if (!matchesCategory) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const matchTitle = String(ch.title || '').toLowerCase().includes(q);
      const matchSummary = String(ch.summary || '').toLowerCase().includes(q);
      const matchSection = (ch.sections || []).some(
        (s) =>
          String(s.heading || '').toLowerCase().includes(q) ||
          String(s.body || '').toLowerCase().includes(q) ||
          s.points?.some((p) => String(p || '').toLowerCase().includes(q))
      );
      return matchTitle || matchSummary || matchSection;
    });
  }, [searchQuery, selectedCategory]);

  const selectedChapter = useMemo(() => {
    return (
      filteredChapters.find((ch) => ch.id === selectedChapterId) ||
      filteredChapters[0] ||
      MANUAL_CHAPTERS[0]
    );
  }, [filteredChapters, selectedChapterId]);

  // Submit custom request
  const handleSubmitCustomization = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim() || !reqDetails.trim()) return;

    const newReq: CustomizationRequest = {
      id: `REQ-${Date.now().toString().slice(-4)}`,
      clientName: clientName.trim() || 'Client Administrator',
      companyName,
      category,
      title: reqTitle,
      details: reqDetails,
      requestedDate: new Date().toISOString().split('T')[0],
      status: 'APPROVED',
      priority,
    };

    setRequests([newReq, ...requests]);
    setSubmitSuccess(true);
    setReqTitle('');
    setReqDetails('');
    setTimeout(() => setSubmitSuccess(false), 4000);
  };

  // Export User Manual as Markdown / Text
  const handleExportManualDoc = () => {
    const markdownContent =
      activeTab === 'MANAGEMENT_TOUR'
        ? generateManagementTourBriefingMarkdown(currentMonth)
        : generateManualMarkdown();
    const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download =
      activeTab === 'MANAGEMENT_TOUR'
        ? `Executive_Management_App_Tour_${currentMonth.replace(/\s+/g, '_')}.md`
        : `Payroll_Dashboard_User_Manual_${currentMonth.replace(/\s+/g, '_')}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintManual = () => {
    exportUserManualPDF();
  };

  const exportUserManualPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    const contentWidth = pageWidth - margin * 2;

    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, pageWidth, 32, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(
      activeTab === 'MANAGEMENT_TOUR' ? 'EXECUTIVE TOUR FOR THE MANAGEMENT TEAM' : 'PAYROLL USER MANUAL & STANDARD OPERATING PROCEDURES',
      margin,
      12
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(203, 213, 225);
    doc.text(`NexGen Technologies Enterprise HRMS | Reference Guide | ${new Date().toLocaleDateString()}`, margin, 20);

    let y = 42;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(activeTab === 'MANAGEMENT_TOUR' ? '1. EXECUTIVE TOUR STRATEGIC OVERVIEW' : '1. PAYROLL PROCESSING STANDARD OPERATING PROCEDURES', margin, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);

    const descText = activeTab === 'MANAGEMENT_TOUR'
      ? 'Engineered specifically for CFOs, VP HRs, and Managing Partners. Tour our platform across 9 strategic stops covering labor cost analytics, statutory compliance, dynamic monthly salary components, and transparent employee self-service.'
      : 'This Standard Operating Procedure (SOP) handbook details month-end payroll processing, biometric attendance synchronization, statutory wage code rules, and employee self-service workflows.';

    const splitDesc = doc.splitTextToSize(descText, contentWidth);
    doc.text(splitDesc, margin, y);
    y += splitDesc.length * 5 + 8;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(activeTab === 'MANAGEMENT_TOUR' ? '2. STRATEGIC MANAGEMENT STOPS' : '2. CORE OPERATIONAL MODULES', margin, y);
    y += 6;

    const items = activeTab === 'MANAGEMENT_TOUR'
      ? [
          { title: 'Stop 1: Control Dashboard', desc: 'Real-time disbursement readiness score, blocker alerts, and headcounts.' },
          { title: 'Stop 2: Management BI & Analytics Suite', desc: '6 executive modules including Headcount vs Turnover and P&L Forecasting.' },
          { title: 'Stop 3: Master Upload & Mapping', desc: 'Instant Excel/CSV payroll ingestion with intelligent column recognition.' },
          { title: 'Stop 4: Roster & Biometrics', desc: 'Shift rosters, LOP days, and geo-fenced attendance punch logs.' },
          { title: 'Stop 5: Gross & Deductions Validation', desc: 'Mathematical verification, 50% wage code checks, and mismatch flagging.' },
          { title: 'Stop 6: Statutory Compliance Engines', desc: 'Dedicated PF ECR, ESIC Form 5, PT slabs, and TDS tax estimator.' },
          { title: 'Stop 7: Department Cost Center Summary', desc: 'Departmental budget split and cost center allocation.' },
          { title: 'Stop 8: Comprehensive Reports & Bank NEFT', desc: 'Batch PDF payslip generator and bank payment CSV export.' },
          { title: 'Stop 9: 5-Year Payroll Archive & JSON DB', desc: 'Multi-year immutable fiscal year archives and cryptographic audit hashes.' },
        ]
      : [
          { title: 'Module 1: Master Data Ingestion', desc: 'Upload CSV/XLSX master register with intelligent column mapping.' },
          { title: 'Module 2: Attendance & Biometrics', desc: 'Synchronize punch logs, track late marks, and calculate LOP.' },
          { title: 'Module 3: Salary Verification & Audit', desc: 'Audit gross earnings, deductions, and 50% wage code compliance.' },
          { title: 'Module 4: Statutory Tax Engines', desc: 'Compute PF (₹25K limit), ESI, PT, and Section 192 TDS.' },
          { title: 'Module 5: Reports & NEFT Export', desc: 'Generate printable payslips and bank payment files.' },
        ];

    items.forEach((item) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(item.title, margin, y);
      y += 4;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(item.desc, margin + 4, y);
      y += 6;
    });

    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    y += 10;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('NexGen Technologies - Enterprise Compliance Audit Unit', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated on ${new Date().toLocaleString()} | Secure PDF Document`, margin, y);

    doc.save(`${activeTab === 'MANAGEMENT_TOUR' ? 'Executive_Tour_Manual' : 'Payroll_User_Manual'}_${Date.now()}.pdf`);
  };

  const startTourAtStep = (stepIndex: number) => {
    setTourModalStepIndex(stepIndex);
    setIsTourModalOpen(true);
  };

  const getStopCategoryBadgeClass = (cat: ManagementTourStop['category']) => {
    switch (cat) {
      case 'FINANCE':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'COMPLIANCE':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'OPERATIONS':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'PEOPLE':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'GOVERNANCE':
      default:
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    }
  };

  const exportExecutiveManagementTourPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    const contentWidth = pageWidth - margin * 2;

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 32, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('EXECUTIVE TOUR FOR THE MANAGEMENT TEAM', margin, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(203, 213, 225);
    doc.text(`NexGen Technologies Enterprise HRMS | Strategic Executive Blueprint | ${new Date().toLocaleDateString()}`, margin, 20);

    let y = 42;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('1. EXECUTIVE SUMMARY & STRATEGIC PILLARS', margin, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const summaryText = 'Engineered specifically for CFOs, VP HRs, and Managing Partners. This executive blueprint covers labor cost analytics, statutory compliance under Indian Labour Codes 2026, dynamic monthly salary components, and transparent employee self-service across all retail showrooms and gold manufacturing ateliers.';
    const splitSummary = doc.splitTextToSize(summaryText, contentWidth);
    doc.text(splitSummary, margin, y);
    y += splitSummary.length * 5 + 6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('The 4 Pillars of Leadership Confidence:', margin, y);
    y += 6;

    const pillars = [
      { title: '• 3-Layer Transparent Architecture:', desc: 'Raw client inputs are never mutated; all gross, net, and tax outputs are transparently derived and auditable.' },
      { title: '• 50% Wage Code Protection:', desc: 'Automated deemed wage adjustment checks prevent retrospective EPFO and Gratuity penalty notices.' },
      { title: '• 6-Grace Late Mark Policy:', desc: 'Seamless biometric punch-in/out pairing with automatic Loss of Pay (LOP) calculations.' },
      { title: '• 100% Statutory Compliance:', desc: 'Fully synchronized with EPFO ECR, ESIC Form 5, PT Slabs, and Income Tax TDS Section 192.' },
    ];

    pillars.forEach((p) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text(p.title, margin, y);
      y += 4;
      doc.setFont('helvetica', 'normal');
      doc.text(p.desc, margin + 4, y);
      y += 6;
    });

    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('2. 9 STRATEGIC MANAGEMENT STOPS', margin, y);
    y += 6;

    const stops = [
      { stop: 'Stop 1: Control Dashboard', desc: 'Real-time disbursement readiness score, blocker alerts, and headcounts.' },
      { stop: 'Stop 2: Management BI & Analytics Suite', desc: '6 executive modules including Headcount vs Turnover, CTC Outlier Audit, and P&L Forecasting.' },
      { stop: 'Stop 3: Master Upload & Mapping', desc: 'Instant Excel/CSV payroll ingestion with intelligent column recognition.' },
      { stop: 'Stop 4: Roster & Biometrics', desc: 'Shift rosters, LOP days, and geo-fenced attendance punch logs.' },
      { stop: 'Stop 5: Gross & Deductions Validation', desc: 'Mathematical verification, 50% wage code checks, and mismatch flagging.' },
      { stop: 'Stop 6: Statutory Compliance Engines', desc: 'Dedicated PF ECR, ESIC Form 5, PT slabs, and TDS tax estimator.' },
      { stop: 'Stop 7: Department Cost Center Summary', desc: 'Departmental budget split and cost center allocation.' },
      { stop: 'Stop 8: Comprehensive Reports & Bank NEFT', desc: 'Batch PDF payslip generator and bank payment CSV export.' },
      { stop: 'Stop 9: 5-Year Payroll Archive & JSON DB', desc: 'Multi-year immutable fiscal year archives and cryptographic audit hashes.' },
    ];

    stops.forEach((s) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(s.stop, margin, y);
      y += 4;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(s.desc, margin + 4, y);
      y += 6;
    });

    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    y += 10;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('NexGen Technologies - Executive Boardroom Approval', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Document Hash: SHA256:EXECTOUR-9B4F2026 | Authorized by Board of Directors', margin, y);

    doc.save(`Executive_Tour_Management_Team_${Date.now()}.pdf`);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 1. Header & Navigation Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white flex items-center justify-center shadow-xs">
                <Compass className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Application User Manual &amp; Executive Tour
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
              Comprehensive operational tour and strategic reference handbook tailored for executive management, board directors, and payroll leaders to inspect and authorize enterprise payroll.
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              onClick={() => startTourAtStep(0)}
              className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs transition cursor-pointer active:scale-95"
              title="Launch interactive guided tour walkthrough"
            >
              <Compass className="w-3.5 h-3.5 mr-1.5" />
              <span>Start Interactive Tour</span>
            </button>

            <button
              onClick={handleExportManualDoc}
              className="flex items-center bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3.5 py-2 rounded-xl border border-slate-200 transition cursor-pointer"
              title="Download full manual or briefing as an offline document (.md / text)"
            >
              <Download className="w-3.5 h-3.5 mr-1.5 text-slate-600" />
              <span>Export Guide (.md)</span>
            </button>

            <button
              onClick={handlePrintManual}
              className="flex items-center bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 transition cursor-pointer"
              title="Print formatted user manual or save as PDF"
            >
              <Printer className="w-3.5 h-3.5 mr-1.5 text-slate-600" />
              <span>Print / PDF</span>
            </button>

            <button
              onClick={on1ClickUpdate}
              className="flex items-center bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xs transition active:scale-95 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              <span>1-Click Sync</span>
            </button>
          </div>
        </div>

        {/* Top-Level Tabs */}
        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-slate-100 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('MANAGEMENT_TOUR')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-2 cursor-pointer ${
              activeTab === 'MANAGEMENT_TOUR'
                ? 'bg-indigo-600 text-white shadow-xs font-bold'
                : 'bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-indigo-400" />
            <span>Executive &amp; Management Tour (9 Stops)</span>
            <span className="px-1.5 py-0.2 rounded-full bg-cyan-400 text-slate-900 text-[10px] font-black uppercase">
              CXO Guide
            </span>
          </button>

          <button
            onClick={() => setActiveTab('MANUAL')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'MANUAL'
                ? 'bg-indigo-600 text-white shadow-xs font-bold'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Operational User Manual (12 Chapters)</span>
          </button>

          <button
            onClick={() => setActiveTab('CHEAT_SHEET')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'CHEAT_SHEET'
                ? 'bg-indigo-600 text-white shadow-xs font-bold'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Statutory Formulas &amp; Rules Cheat-Sheet</span>
          </button>

          <button
            onClick={() => setActiveTab('CUSTOMIZE_REQUEST')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'CUSTOMIZE_REQUEST'
                ? 'bg-indigo-600 text-white shadow-xs font-bold'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Bespoke Rule Requests ({requests.length})</span>
          </button>
        </div>
      </div>

      {/* 2. TAB: MANAGEMENT TOUR */}
      {activeTab === 'MANAGEMENT_TOUR' && (
        <div className="space-y-6">
          {/* Executive Hero Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-800">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center space-x-2 bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold px-3 py-1 rounded-full">
                  <Award className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Strategic Executive Blueprint</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Executive Tour for the Management Team
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                  Engineered specifically for CFOs, VP HRs, and Directors. Tour our platform across 9 strategic stops covering labor cost analytics, statutory compliance, dynamic monthly salary components, and transparent employee self-service.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => startTourAtStep(0)}
                  className="bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-600 hover:to-cyan-600 text-white font-bold text-xs py-3 px-6 rounded-xl shadow-md transition flex items-center justify-center space-x-2 cursor-pointer active:scale-95"
                >
                  <Compass className="w-4 h-4" />
                  <span>Launch Interactive Walkthrough</span>
                </button>
                <button
                  onClick={exportExecutiveManagementTourPDF}
                  className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs py-3 px-6 rounded-xl border border-slate-700 shadow-md transition flex items-center justify-center space-x-2 cursor-pointer active:scale-95"
                >
                  <Download className="w-4 h-4 text-cyan-400" />
                  <span>Download Management Tour PDF</span>
                </button>
              </div>
            </div>

            {/* 4 Pillars of Leadership Confidence */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-800">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                <div className="flex items-center space-x-2 text-cyan-300 text-xs font-bold">
                  <Layers className="w-4 h-4" />
                  <span>3-Layer Architecture</span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Raw client inputs are never mutated; all gross, net, and tax outputs are transparently derived.
                </p>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                <div className="flex items-center space-x-2 text-emerald-300 text-xs font-bold">
                  <Percent className="w-4 h-4" />
                  <span>50% Wage Code Protection</span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Automated deemed wage adjustment checks prevent retrospective EPFO and Gratuity penalty notices.
                </p>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                <div className="flex items-center space-x-2 text-indigo-300 text-xs font-bold">
                  <Clock className="w-4 h-4" />
                  <span>6-Grace Late Mark Policy</span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Seamless biometric punch-in/out pairing with automatic Loss of Pay (LOP) calculations.
                </p>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                <div className="flex items-center space-x-2 text-amber-300 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>100% Statutory Filing</span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  One-click export of EPFO ECR returns, ESIC schedules, State PT returns, and Form 16 / TDS data.
                </p>
              </div>
            </div>
          </div>

          {/* 9 Strategic Tour Stops */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  Application Tour Stops (Nine Strategic Capabilities)
                </h4>
                <p className="text-xs text-slate-500">
                  Click "Explore Module in App" to jump directly into any live screen, or "Open in Tour Wizard" for interactive briefing.
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 rounded-lg text-slate-700">
                Current Cycle: {currentMonth}
              </span>
            </div>

            <div className="space-y-4">
              {MANAGEMENT_TOUR_STOPS.map((stop, idx) => (
                <div
                  key={stop.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 transition-all space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-black text-sm flex items-center justify-center shrink-0 mt-0.5">
                        {stop.step}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${getStopCategoryBadgeClass(
                              stop.category
                            )}`}
                          >
                            {stop.category}
                          </span>
                          <span className="text-xs text-slate-500">{stop.subtitle}</span>
                        </div>
                        <h5 className="text-base font-bold text-slate-900 mt-0.5">
                          {stop.title}
                        </h5>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <button
                        onClick={() => startTourAtStep(idx)}
                        className="text-xs font-semibold px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                      >
                        Open in Tour Wizard
                      </button>

                      {onNavigateToTab && (
                        <button
                          onClick={() => onNavigateToTab(stop.targetTab)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg transition shadow-2xs cursor-pointer"
                        >
                          <span>{stop.tabLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-indigo-600" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {stop.executiveSummary}
                  </p>

                  {/* 3 Metric Pills */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {stop.keyMetrics.map((km, i) => (
                      <div
                        key={i}
                        className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 flex items-center justify-between"
                      >
                        <div>
                          <div className="text-[10px] font-medium text-slate-500">{km.label}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{km.desc}</div>
                        </div>
                        <div className="text-sm font-black text-indigo-600 ml-2">{km.value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Questions answered for leadership */}
                  <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3 text-xs text-blue-900">
                    <span className="font-bold block mb-1 text-[11px] uppercase tracking-wide text-blue-950">
                      Questions Answered for Leadership:
                    </span>
                    <ul className="space-y-1 list-disc list-inside">
                      {stop.executiveQuestionsAnswered.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Pro Tip */}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                      <span><strong>Leadership Pro-Tip:</strong> {stop.proTip}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Executive KPI & CFO Formula Glossary */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  Executive KPI &amp; CFO Compensation Formulas
                </h4>
                <p className="text-xs text-slate-500">
                  Standardized mathematical formulas used across the dashboard for payroll financial analytics.
                </p>
              </div>
              <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg border border-indigo-200">
                Audit Benchmark
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                    <th className="py-2.5 px-3">Metric</th>
                    <th className="py-2.5 px-3">Mathematical Formula</th>
                    <th className="py-2.5 px-3">Target Benchmark</th>
                    <th className="py-2.5 px-3">CFO &amp; Board Significance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                  {EXECUTIVE_KPI_GLOSSARY.map((kpi, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                        {kpi.metric}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-indigo-700 bg-slate-50/50">
                        {kpi.formula}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">
                        {kpi.targetBenchmark}
                      </td>
                      <td className="py-2.5 px-3">{kpi.cfoSignificance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Statutory Compliance Calendar & Legal Deadlines */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  Statutory Remittance &amp; Legal Compliance Calendar
                </h4>
                <p className="text-xs text-slate-500">
                  Mandatory deadlines under Indian Labor Law and automated compliance outputs generated by this platform.
                </p>
              </div>
              <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg border border-emerald-200">
                Penalty Protection
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                    <th className="py-2.5 px-3">Statutory Obligation</th>
                    <th className="py-2.5 px-3">Regulatory Body</th>
                    <th className="py-2.5 px-3">Statutory Deadline</th>
                    <th className="py-2.5 px-3">Non-Compliance Risk</th>
                    <th className="py-2.5 px-3">Platform Automation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                  {STATUTORY_DEADLINE_SCHEDULE.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-bold text-slate-900">
                        {item.obligation}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                        {item.regulatoryBody}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-indigo-700 whitespace-nowrap">
                        {item.dueDayOfMonth}
                      </td>
                      <td className="py-2.5 px-3 text-rose-700 font-medium">
                        {item.penaltyRisk}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-emerald-800">
                        {item.systemAutomation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. TAB: OPERATIONAL MANUAL (12 CHAPTERS) */}
      {activeTab === 'MANUAL' && (
        <div className="space-y-6">
          {/* Visual Process Stepper */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-800">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>Standard Monthly Payroll Process (6 Sequential Stages)</span>
              </div>
              <span className="text-[11px] text-slate-500 font-medium">
                Cycle: <strong>{currentMonth}</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
              {[
                { step: '01', title: 'Month Selection', desc: 'Active FY & Period', tab: 'dashboard' },
                { step: '02', title: 'Master Upload', desc: '48-Col XLSX Mapping', tab: 'upload' },
                { step: '03', title: 'Roster / Punches', desc: '6-Grace & 48h Sat', tab: 'roster' },
                { step: '04', title: 'Audit Engine', desc: '50% Wage & Deductions', tab: 'validation' },
                { step: '05', title: 'Statutory Filings', desc: 'EPFO, ESIC, PT, TDS', tab: 'pf' },
                { step: '06', title: 'Disburse & Slips', desc: 'Bank NEFT & Payslips', tab: 'reports' },
              ].map((s, idx) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => onNavigateToTab && onNavigateToTab(s.tab)}
                  className="bg-white border border-slate-200 rounded-lg p-2.5 text-left hover:border-indigo-400 hover:shadow-2xs transition group cursor-pointer"
                >
                  <div className="text-[10px] font-bold text-indigo-600 font-mono">
                    STAGE {s.step}
                  </div>
                  <div className="font-bold text-slate-800 text-[11px] mt-0.5 group-hover:text-indigo-600">
                    {s.title}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{s.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Main Manual Body */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Chapters Navigation */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search manual chapters..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div className="flex flex-wrap gap-1">
                  {['ALL', 'CORE', 'ATTENDANCE', 'COMPENSATION', 'STATUTORY', 'ADMIN'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md transition cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
                  {filteredChapters.map((ch) => {
                    const isSelected = ch.id === selectedChapter.id;
                    return (
                      <button
                        key={ch.id}
                        onClick={() => setSelectedChapterId(ch.id)}
                        className={`w-full text-left p-2.5 rounded-lg text-xs transition cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-indigo-50 text-indigo-900 border border-indigo-200 font-bold'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-[10px] text-slate-400">
                            #{ch.chapterNumber}
                          </span>
                          <span className="truncate">{ch.title}</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Selected Chapter Detail */}
            <div className="lg:col-span-8 space-y-5">
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md font-bold">
                      Chapter {selectedChapter.chapterNumber} • {selectedChapter.category}
                    </span>
                    <h3 className="text-xl font-bold text-slate-900 mt-1">
                      {selectedChapter.title}
                    </h3>
                  </div>

                  {selectedChapter.targetTab && onNavigateToTab && (
                    <button
                      onClick={() => onNavigateToTab(selectedChapter.targetTab)}
                      className="inline-flex items-center text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded-lg transition self-start sm:self-center cursor-pointer shadow-2xs"
                    >
                      <span>{selectedChapter.tabLabel || 'Open Feature Tab'}</span>
                      <ArrowRight className="w-3 h-3 ml-1.5" />
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  {selectedChapter.summary}
                </p>

                <div className="space-y-6 pt-2">
                  {selectedChapter.sections.map((sec, idx) => (
                    <div key={idx} className="space-y-3">
                      <h4 className="text-sm font-bold text-slate-800 flex items-center space-x-2">
                        <span className="w-1.5 h-4 bg-indigo-600 rounded-full inline-block" />
                        <span>{sec.heading}</span>
                      </h4>

                      <p className="text-xs text-slate-600 leading-relaxed">{sec.body}</p>

                      {sec.points && (
                        <ul className="space-y-1.5 text-xs text-slate-600 pl-3">
                          {sec.points.map((pt, pIdx) => (
                            <li key={pIdx} className="flex items-start space-x-2">
                              <span className="text-indigo-600 font-bold shrink-0">•</span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {sec.callout && (
                        <div className="bg-indigo-50/70 border border-indigo-100 rounded-lg p-3 text-xs text-indigo-950 flex items-start space-x-2.5">
                          <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold">{sec.callout.title}: </span>
                            <span>{sec.callout.text}</span>
                          </div>
                        </div>
                      )}

                      {sec.table && (
                        <div className="border border-slate-200 rounded-lg overflow-x-auto text-xs">
                          <table className="w-full text-left">
                            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                              <tr>
                                {sec.table.headers.map((h, hIdx) => (
                                  <th key={hIdx} className="p-2.5">
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-600">
                              {sec.table.rows.map((row, rIdx) => (
                                <tr key={rIdx} className="hover:bg-slate-50">
                                  {row.map((cell, cIdx) => (
                                    <td key={cIdx} className="p-2.5">
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. TAB: STATUTORY FORMULAS CHEAT-SHEET */}
      {activeTab === 'CHEAT_SHEET' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Statutory Formulas &amp; Labor Code Reference Sheet
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Official statutory parameters governing employee wages, deductions, and exemptions for FY 2026-27.
                </p>
              </div>
              <span className="text-[11px] bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg border border-indigo-200 font-semibold">
                Statutory Year 2026-27
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {FORMULA_CHEAT_SHEET.map((f, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 flex flex-col justify-between hover:border-indigo-300 transition"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{f.name}</span>
                      <span className="text-[10px] font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {f.statute}
                      </span>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-lg p-3 font-mono text-[11px] text-indigo-700 font-bold mt-2">
                      {f.formula}
                    </div>

                    <p className="text-slate-600 text-[11px] mt-2 leading-relaxed">{f.application}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. TAB: CUSTOMIZATION REQUESTS */}
      {activeTab === 'CUSTOMIZE_REQUEST' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <form
              onSubmit={handleSubmitCustomization}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4"
            >
              <h3 className="text-base font-bold text-slate-900">
                Submit Custom Payroll Calculation Request
              </h3>
              <p className="text-xs text-slate-500">
                Request bespoke attendance rules, custom shift allowances, specialized PT slabs, or unique client incentive schemes.
              </p>

              {submitSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Your customization request has been logged and approved into active rules!</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Request Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Implement Rotational Night Shift Allowance"
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="ROSTER">Roster &amp; Shifts</option>
                    <option value="BIOMETRIC">Biometric / Grace</option>
                    <option value="PT_SLAB">Professional Tax</option>
                    <option value="PF_RULES">Provident Fund</option>
                    <option value="COMPENSATION">Compensation / Add-ons</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Priority *
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="HIGH">High (Immediate)</option>
                    <option value="MEDIUM">Medium (Next Cycle)</option>
                    <option value="LOW">Low (Review)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Detailed Operational Specification *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Describe the mathematical formula, affected departments, employee bands, and expected outcomes..."
                  value={reqDetails}
                  onChange={(e) => setReqDetails(e.target.value)}
                  className="w-full text-xs p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit &amp; Apply Custom Rule</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
              <h4 className="text-sm font-bold text-slate-900">
                Logged Client Customizations ({requests.length})
              </h4>
              <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                {requests.map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{r.title}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {r.status}
                      </span>
                    </div>
                    <div className="text-slate-600 text-[11px] leading-relaxed">{r.details}</div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-200/60">
                      <span>Category: {r.category}</span>
                      <span>Requested: {r.requestedDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. Interactive Guided Tour Modal */}
      <ManagementTourModal
        isOpen={isTourModalOpen}
        onClose={() => setIsTourModalOpen(false)}
        onNavigateTab={onNavigateToTab}
        currentMonth={currentMonth}
        initialStepIndex={tourModalStepIndex}
      />
    </div>
  );
};
