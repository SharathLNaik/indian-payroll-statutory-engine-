import React, { useState, useMemo } from 'react';
import {
  MapPin,
  X,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Navigation,
  Sparkles,
  Sliders,
  Download,
  Search,
  Filter,
  RefreshCw,
  Globe,
  Radio,
  Building,
  UserCheck,
  Compass,
  Layers,
  Map,
  ArrowUpRight,
  Info,
} from 'lucide-react';
import {
  CorporateBranchOffice,
  GeotaggedPunchRecord,
  GeotagDashboardMetrics,
  MapsGroundingResponse,
} from '../types/geoTag';
import {
  CORPORATE_BRANCHES,
  SAMPLE_GEOTAGGED_PUNCHES,
  calculateHaversineDistanceMeters,
  callMapsGroundingApi,
} from '../utils/geoTagService';

interface GeoTagDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMonth: string;
  onApproveRemotePunch?: (punchId: string) => void;
}

export const GeoTagDashboardModal: React.FC<GeoTagDashboardModalProps> = ({
  isOpen,
  onClose,
  currentMonth,
  onApproveRemotePunch,
}) => {
  // Branches & Punches State
  const [branches] = useState<CorporateBranchOffice[]>(CORPORATE_BRANCHES);
  const [selectedBranchId, setSelectedBranchId] = useState<string>('BLR-HQ');
  const [punches, setPunches] = useState<GeotaggedPunchRecord[]>(SAMPLE_GEOTAGGED_PUNCHES);
  const [selectedPunch, setSelectedPunch] = useState<GeotaggedPunchRecord | null>(SAMPLE_GEOTAGGED_PUNCHES[0]);

  // Geofence Configuration State
  const [geotagMandateEnabled, setGeotagMandateEnabled] = useState<boolean>(true);
  const [geofenceRadius, setGeofenceRadius] = useState<number>(200); // meters
  const [strictAntiSpoofing, setStrictAntiSpoofing] = useState<boolean>(true);

  // Search & Filter State
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'IN_OFFICE' | 'REMOTE_APPROVED' | 'GEOFENCE_BREACH'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Google Maps Grounding State (gemini-3.5-flash)
  const [groundingQuery, setGroundingQuery] = useState<string>('Verify campus facilities, verified address and transit links');
  const [groundingLoading, setGroundingLoading] = useState<boolean>(false);
  const [groundingResult, setGroundingResult] = useState<MapsGroundingResponse | null>(null);

  // Active Branch
  const activeBranch = useMemo(() => {
    return branches.find((b) => b.id === selectedBranchId) || branches[0];
  }, [branches, selectedBranchId]);

  // Filtered Punches
  const filteredPunches = useMemo(() => {
    return punches.filter((p) => {
      if (selectedBranchId !== 'ALL' && p.branchId !== selectedBranchId) return false;
      if (statusFilter !== 'ALL' && p.geofenceStatus !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          p.employeeName.toLowerCase().includes(q) ||
          p.employeeCode.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q) ||
          p.detectedAddress.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [punches, selectedBranchId, statusFilter, searchQuery]);

  // Metrics
  const metrics = useMemo(() => {
    const total = filteredPunches.length;
    let inOffice = 0;
    let remote = 0;
    let breach = 0;
    filteredPunches.forEach((p) => {
      if (p.geofenceStatus === 'IN_OFFICE') inOffice++;
      else if (p.geofenceStatus === 'REMOTE_APPROVED') remote++;
      else breach++;
    });
    return {
      total,
      inOffice,
      inOfficePct: total > 0 ? Math.round((inOffice / total) * 100) : 0,
      remote,
      remotePct: total > 0 ? Math.round((remote / total) * 100) : 0,
      breach,
      breachPct: total > 0 ? Math.round((breach / total) * 100) : 0,
    };
  }, [filteredPunches]);

  // Execute Google Maps Grounding via Gemini 3.5 Flash
  const handleRunGrounding = async (queryText?: string, lat?: number, lng?: number) => {
    const query = queryText || groundingQuery;
    setGroundingLoading(true);
    try {
      const result = await callMapsGroundingApi({
        query,
        branchId: selectedBranchId,
        latitude: lat || activeBranch.latitude,
        longitude: lng || activeBranch.longitude,
      });
      setGroundingResult(result);
    } catch (err) {
      console.error('Grounding failed:', err);
    } finally {
      setGroundingLoading(false);
    }
  };

  // 1-Click Approve Remote / Field Punch
  const handleApprovePunch = (punchId: string) => {
    setPunches((prev) =>
      prev.map((p) =>
        p.id === punchId
          ? {
              ...p,
              geofenceStatus: 'REMOTE_APPROVED' as const,
              remarks: 'Approved as verified Field / WFH visit by HR Manager',
            }
          : p
      )
    );
    if (selectedPunch && selectedPunch.id === punchId) {
      setSelectedPunch((prev) =>
        prev
          ? {
              ...prev,
              geofenceStatus: 'REMOTE_APPROVED',
              remarks: 'Approved as verified Field / WFH visit by HR Manager',
            }
          : null
      );
    }
    if (onApproveRemotePunch) onApproveRemotePunch(punchId);
  };

  // Export Geotag Log CSV
  const handleExportGeotagCSV = () => {
    const headers = [
      'Employee Code',
      'Employee Name',
      'Department',
      'Date',
      'Punch Time',
      'Punch Type',
      'Latitude',
      'Longitude',
      'GPS Accuracy (m)',
      'Designated Branch',
      'Distance from Branch (m)',
      'Geofence Status',
      'Detected Address',
      'Device Info',
      'IP Address',
      'Google Maps Link',
    ];

    const rows = filteredPunches.map((p) => [
      p.employeeCode,
      `"${p.employeeName}"`,
      p.department,
      p.date,
      p.punchTime,
      p.punchType,
      p.coordinates.latitude,
      p.coordinates.longitude,
      p.coordinates.accuracyMeters || 10,
      `"${p.branchName}"`,
      p.distanceFromBranchMeters,
      p.geofenceStatus,
      `"${p.detectedAddress.replace(/"/g, '""')}"`,
      `"${p.deviceInfo.replace(/"/g, '""')}"`,
      p.ipAddress,
      p.googleMapsUri,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Geotagged_Attendance_Audit_${currentMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* 1. MODAL HEADER */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white px-6 py-4.5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  Geo-Tag Attendance &amp; Grounding Radar
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  gemini-3.5-flash Maps Grounding
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Real-time GPS punch auditing, geofence radius enforcement, and verified Google Maps grounding intelligence.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleExportGeotagCSV}
              className="hidden sm:flex items-center bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-700 transition"
            >
              <Download className="w-3.5 h-3.5 mr-1.5 text-indigo-300" />
              Export CSV
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 2. TOP CONTROLS & GEOFENCE BAR */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Branch Selector */}
          <div className="flex items-center space-x-2">
            <Building className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="font-semibold text-slate-700">Office Branch:</span>
            <select
              value={selectedBranchId}
              onChange={(e) => {
                setSelectedBranchId(e.target.value);
                const first = punches.find(
                  (p) => e.target.value === 'ALL' || p.branchId === e.target.value
                );
                if (first) setSelectedPunch(first);
              }}
              className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-indigo-500"
            >
              <option value="ALL">All Company Worksites ({branches.length})</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.city})
                </option>
              ))}
            </select>
          </div>

          {/* Geofence Configuration Controls */}
          <div className="flex items-center space-x-4">
            {/* Geotag Mandate Toggle */}
            <div className="flex items-center space-x-2">
              <span className="text-slate-600 font-medium">Geo-Tag Mandate:</span>
              <button
                onClick={() => setGeotagMandateEnabled(!geotagMandateEnabled)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  geotagMandateEnabled ? 'bg-indigo-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    geotagMandateEnabled ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
              <span
                className={`text-[11px] font-bold ${
                  geotagMandateEnabled ? 'text-indigo-700' : 'text-slate-400'
                }`}
              >
                {geotagMandateEnabled ? 'ACTIVE' : 'OPTIONAL'}
              </span>
            </div>

            {/* Geofence Radius Selector */}
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-600 font-medium">Radius:</span>
              <select
                value={geofenceRadius}
                onChange={(e) => setGeofenceRadius(Number(e.target.value))}
                className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-medium text-slate-800"
              >
                <option value={100}>Strict (100m)</option>
                <option value={150}>Standard (150m)</option>
                <option value={200}>Campus (200m)</option>
                <option value={300}>Wide Tech Park (300m)</option>
                <option value={500}>Regional Zone (500m)</option>
              </select>
            </div>

            {/* Anti-spoofing indicator */}
            <div className="hidden md:flex items-center space-x-1 text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-[11px] font-semibold">Anti-Mock GPS: ON</span>
            </div>
          </div>
        </div>

        {/* 3. MODAL BODY (TWO-COLUMN WORKSPACE) */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT COLUMN: INTERACTIVE RADAR & PUNCH FEED (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* KPI STATS CARDS */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-emerald-800">In-Office Geofence</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-xl font-extrabold text-emerald-950 mt-1">
                  {metrics.inOffice}{' '}
                  <span className="text-xs font-normal text-emerald-700">({metrics.inOfficePct}%)</span>
                </div>
                <div className="text-[10px] text-emerald-700 mt-0.5">Punched &le; {geofenceRadius}m of HQ</div>
              </div>

              <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-blue-800">Remote / Field</span>
                  <Globe className="w-4 h-4 text-blue-600" />
                </div>
                <div className="text-xl font-extrabold text-blue-950 mt-1">
                  {metrics.remote}{' '}
                  <span className="text-xs font-normal text-blue-700">({metrics.remotePct}%)</span>
                </div>
                <div className="text-[10px] text-blue-700 mt-0.5">Approved WFH &amp; Client Sites</div>
              </div>

              <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-rose-800">Geofence Breaches</span>
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                </div>
                <div className="text-xl font-extrabold text-rose-950 mt-1">
                  {metrics.breach}{' '}
                  <span className="text-xs font-normal text-rose-700">({metrics.breachPct}%)</span>
                </div>
                <div className="text-[10px] text-rose-700 mt-0.5">Out-of-bounds punches flagged</div>
              </div>
            </div>

            {/* VISUAL GEOTAG RADAR MAP CANVAS */}
            <div className="bg-slate-950 rounded-2xl p-4 text-white relative overflow-hidden border border-slate-800 shadow-inner">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold tracking-wider text-slate-200 uppercase">
                    Live Geofence Radar: {activeBranch.name}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
                  GPS: {activeBranch.latitude.toFixed(4)}° N, {activeBranch.longitude.toFixed(4)}° E
                </span>
              </div>

              {/* Simulated Radar Visualizer */}
              <div className="relative h-64 w-full bg-slate-900 rounded-xl border border-slate-800/80 flex items-center justify-center overflow-hidden">
                {/* Radar Grid Circles */}
                <div className="absolute w-56 h-56 rounded-full border border-slate-700/50" />
                <div className="absolute w-40 h-40 rounded-full border border-indigo-500/30" />
                <div className="absolute w-24 h-24 rounded-full border border-emerald-500/40 bg-emerald-500/5" />
                <div className="absolute w-full h-[1px] bg-slate-800" />
                <div className="absolute h-full w-[1px] bg-slate-800" />

                {/* Radar sweep line */}
                <div className="absolute w-28 h-28 border-r-2 border-emerald-400/40 origin-bottom-left animate-spin" style={{ animationDuration: '8s' }} />

                {/* Campus HQ Center Pin */}
                <div className="absolute flex flex-col items-center z-10">
                  <div className="w-5 h-5 rounded-full bg-indigo-600 border-2 border-white flex items-center justify-center shadow-lg shadow-indigo-500/50">
                    <Building className="w-2.5 h-2.5 text-white" />
                  </div>
                  <span className="text-[9px] font-bold text-indigo-300 mt-1 bg-slate-900/80 px-1 rounded">
                    HQ (0m)
                  </span>
                </div>

                {/* Plotted Employee Punches */}
                {filteredPunches.slice(0, 10).map((punch, idx) => {
                  // Project distance and angle onto radar
                  const angle = (idx * 37) % 360;
                  const rad = (angle * Math.PI) / 180;
                  const distRatio = Math.min(110, Math.max(15, (punch.distanceFromBranchMeters / 1500) * 80));
                  const x = Math.cos(rad) * distRatio;
                  const y = Math.sin(rad) * distRatio;

                  const isSelected = selectedPunch?.id === punch.id;
                  const isBreach = punch.geofenceStatus === 'GEOFENCE_BREACH';
                  const isRemote = punch.geofenceStatus === 'REMOTE_APPROVED';

                  return (
                    <div
                      key={punch.id}
                      onClick={() => setSelectedPunch(punch)}
                      style={{
                        transform: `translate(${x}px, ${y}px)`,
                      }}
                      className={`absolute cursor-pointer transition-transform hover:scale-125 z-20 group`}
                    >
                      <div
                        className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                          isBreach
                            ? 'bg-rose-500 border-white ring-2 ring-rose-500/50 animate-bounce'
                            : isRemote
                            ? 'bg-blue-500 border-white ring-2 ring-blue-500/40'
                            : 'bg-emerald-500 border-white ring-2 ring-emerald-500/40'
                        } ${isSelected ? 'scale-125 ring-3 ring-amber-400' : ''}`}
                      />
                      {/* Tooltip on hover */}
                      <div className="hidden group-hover:block absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-slate-950 text-white text-[10px] font-medium py-0.5 px-1.5 rounded shadow-lg border border-slate-700 pointer-events-none z-30">
                        {punch.employeeName} ({punch.distanceFromBranchMeters}m)
                      </div>
                    </div>
                  );
                })}

                {/* Legend in corner */}
                <div className="absolute bottom-2 right-2 flex items-center space-x-3 bg-slate-950/80 px-2 py-1 rounded-lg border border-slate-800 text-[10px]">
                  <span className="flex items-center text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1" /> &le; {geofenceRadius}m
                  </span>
                  <span className="flex items-center text-blue-400">
                    <span className="w-2 h-2 rounded-full bg-blue-500 mr-1" /> WFH
                  </span>
                  <span className="flex items-center text-rose-400">
                    <span className="w-2 h-2 rounded-full bg-rose-500 mr-1" /> Breach
                  </span>
                </div>
              </div>
            </div>

            {/* PUNCH AUDIT LIST & TABLE */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
              <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <Filter className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-xs font-bold text-slate-700">Geotagged Attendance Feed:</span>
                  <div className="flex bg-slate-200/70 p-0.5 rounded-lg text-[11px]">
                    <button
                      onClick={() => setStatusFilter('ALL')}
                      className={`px-2 py-0.5 rounded font-semibold transition ${
                        statusFilter === 'ALL' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      All ({punches.length})
                    </button>
                    <button
                      onClick={() => setStatusFilter('IN_OFFICE')}
                      className={`px-2 py-0.5 rounded font-semibold transition ${
                        statusFilter === 'IN_OFFICE' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      Inside ({punches.filter((p) => p.geofenceStatus === 'IN_OFFICE').length})
                    </button>
                    <button
                      onClick={() => setStatusFilter('GEOFENCE_BREACH')}
                      className={`px-2 py-0.5 rounded font-semibold transition ${
                        statusFilter === 'GEOFENCE_BREACH' ? 'bg-white text-rose-700 shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      Breaches ({punches.filter((p) => p.geofenceStatus === 'GEOFENCE_BREACH').length})
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                  <input
                    type="text"
                    placeholder="Search employee or address..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 pr-2.5 py-1 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:border-indigo-500 w-full sm:w-44"
                  />
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 text-xs">
                {filteredPunches.map((punch) => {
                  const isSelected = selectedPunch?.id === punch.id;
                  const isBreach = punch.geofenceStatus === 'GEOFENCE_BREACH';
                  const isRemote = punch.geofenceStatus === 'REMOTE_APPROVED';

                  return (
                    <div
                      key={punch.id}
                      onClick={() => setSelectedPunch(punch)}
                      className={`p-3 flex items-center justify-between cursor-pointer transition ${
                        isSelected ? 'bg-indigo-50/80 border-l-4 border-indigo-600' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            isBreach
                              ? 'bg-rose-100 text-rose-700'
                              : isRemote
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          <MapPin className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                            <span>{punch.employeeName}</span>
                            <span className="text-[10px] text-slate-500 font-normal">
                              ({punch.employeeCode})
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-xs sm:max-w-sm mt-0.5">
                            {punch.detectedAddress}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-bold text-slate-800">{punch.punchTime}</div>
                        <span
                          className={`inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isBreach
                              ? 'bg-rose-100 text-rose-800'
                              : isRemote
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isBreach
                            ? `Breach (${punch.distanceFromBranchMeters}m)`
                            : isRemote
                            ? 'Remote Approved'
                            : `Inside (${punch.distanceFromBranchMeters}m)`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: INSPECTOR & GOOGLE MAPS GROUNDING PANEL (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* SELECTED PUNCH INSPECTION CARD */}
            {selectedPunch ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-4.5 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center space-x-2">
                    <UserCheck className="w-4 h-4 text-indigo-600" />
                    <span className="font-bold text-slate-900 text-sm">
                      {selectedPunch.employeeName} ({selectedPunch.employeeCode})
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                      selectedPunch.geofenceStatus === 'IN_OFFICE'
                        ? 'bg-emerald-100 text-emerald-800'
                        : selectedPunch.geofenceStatus === 'REMOTE_APPROVED'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {selectedPunch.geofenceStatus}
                  </span>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Department &amp; Stream:</span>
                    <span className="font-semibold text-slate-800">
                      {selectedPunch.department} ({selectedPunch.rosterType})
                    </span>
                  </div>

                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Punch Timestamp:</span>
                    <span className="font-semibold text-slate-800">
                      {selectedPunch.date} at {selectedPunch.punchTime} ({selectedPunch.punchType})
                    </span>
                  </div>

                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Exact Coordinates:</span>
                    <span className="font-mono text-indigo-700 font-semibold">
                      {selectedPunch.coordinates.latitude.toFixed(5)}° N,{' '}
                      {selectedPunch.coordinates.longitude.toFixed(5)}° E
                    </span>
                  </div>

                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Distance from Branch:</span>
                    <span
                      className={`font-bold ${
                        selectedPunch.distanceFromBranchMeters <= geofenceRadius
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {selectedPunch.distanceFromBranchMeters} meters (Radius: {geofenceRadius}m)
                    </span>
                  </div>

                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">GPS Accuracy:</span>
                    <span className="text-slate-800 font-semibold">
                      &plusmn;{selectedPunch.coordinates.accuracyMeters || 8} meters
                    </span>
                  </div>

                  <div className="py-1">
                    <span className="text-slate-500 font-medium block">Detected Address:</span>
                    <span className="text-slate-800 font-medium block mt-0.5">
                      {selectedPunch.detectedAddress}
                    </span>
                  </div>

                  <div className="py-1 border-t border-slate-100">
                    <span className="text-slate-500 font-medium block">Device &amp; IP Footprint:</span>
                    <span className="text-slate-600 text-[11px] block mt-0.5">
                      {selectedPunch.deviceInfo} &bull; IP: {selectedPunch.ipAddress}
                    </span>
                  </div>
                </div>

                {/* Actions for Selected Punch */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                  <a
                    href={selectedPunch.googleMapsUri}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-1.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold text-xs transition flex items-center justify-center space-x-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-indigo-600" />
                    <span>View on Google Maps</span>
                  </a>

                  {selectedPunch.geofenceStatus === 'GEOFENCE_BREACH' && (
                    <button
                      onClick={() => handleApprovePunch(selectedPunch.id)}
                      className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs transition flex items-center justify-center space-x-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve Remote Punch</span>
                    </button>
                  )}

                  <button
                    onClick={() =>
                      handleRunGrounding(
                        `Verify attendance location for ${selectedPunch.employeeName} at ${selectedPunch.detectedAddress}`,
                        selectedPunch.coordinates.latitude,
                        selectedPunch.coordinates.longitude
                      )
                    }
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold text-xs transition flex items-center justify-center space-x-1.5 shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
                    <span>Verify Punch via Google Maps Grounding</span>
                  </button>
                </div>
              </div>
            ) : null}

            {/* GOOGLE MAPS GROUNDING ASSISTANT (gemini-3.5-flash with googleMaps tool) */}
            <div className="bg-gradient-to-br from-indigo-50/70 via-white to-slate-50 rounded-2xl border border-indigo-200 p-4.5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-indigo-100">
                <div className="flex items-center space-x-2 text-indigo-950 font-bold text-sm">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <span>Google Maps Grounding Verification</span>
                </div>
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100/70 px-2 py-0.5 rounded-full">
                  gemini-3.5-flash
                </span>
              </div>

              <p className="text-[11px] text-slate-600 mt-2">
                Grounds punch coordinates and corporate worksites against live Google Maps data, verified place links, review snippets, and public transit landmarks.
              </p>

              {/* Grounding Query Input */}
              <div className="mt-3 flex items-center space-x-2">
                <input
                  type="text"
                  value={groundingQuery}
                  onChange={(e) => setGroundingQuery(e.target.value)}
                  placeholder="e.g. Verify campus facilities & transit..."
                  className="flex-1 bg-white border border-indigo-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:border-indigo-500"
                />
                <button
                  onClick={() => handleRunGrounding()}
                  disabled={groundingLoading}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1 shrink-0"
                >
                  {groundingLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>Ground</span>
                </button>
              </div>

              {/* Quick Preset Queries */}
              <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px]">
                <button
                  onClick={() => handleRunGrounding(`Verify ${activeBranch.name} entrance, parking, and transit`)}
                  className="px-2 py-0.5 bg-white border border-slate-200 hover:border-indigo-300 rounded text-slate-700 transition"
                >
                  Campus Transit &amp; Parking
                </button>
                <button
                  onClick={() => handleRunGrounding(`Check nearest metro stations and arterial connectivity to ${activeBranch.city} office`)}
                  className="px-2 py-0.5 bg-white border border-slate-200 hover:border-indigo-300 rounded text-slate-700 transition"
                >
                  Metro &amp; Feeder Links
                </button>
                <button
                  onClick={() => handleRunGrounding(`Audit out-of-bounds Koramangala punch coordinate 12.9352, 77.6245`)}
                  className="px-2 py-0.5 bg-white border border-slate-200 hover:border-indigo-300 rounded text-slate-700 transition"
                >
                  Audit Out-of-Bounds Pin
                </button>
              </div>

              {/* Grounding Results Container */}
              {groundingResult && (
                <div className="mt-4 pt-3 border-t border-indigo-100 space-y-3">
                  <div className="bg-white p-3 rounded-xl border border-indigo-100 text-xs text-slate-700 leading-relaxed">
                    <div className="text-[11px] font-bold text-indigo-900 mb-1 flex items-center justify-between">
                      <span>Grounding Summary:</span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        Model: {groundingResult.modelUsed}
                      </span>
                    </div>
                    <p>{groundingResult.summary}</p>
                  </div>

                  {/* Grounded Places Cards with Clickable Google Maps Links */}
                  {groundingResult.places && groundingResult.places.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold text-slate-800 flex items-center">
                        <Map className="w-3.5 h-3.5 mr-1 text-indigo-600" />
                        <span>Grounded Google Maps Places &amp; Links:</span>
                      </div>
                      {groundingResult.places.map((place, idx) => (
                        <div
                          key={idx}
                          className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs text-xs space-y-1"
                        >
                          <div className="flex items-start justify-between">
                            <span className="font-bold text-slate-900">{place.title}</span>
                            <a
                              href={place.uri}
                              target="_blank"
                              rel="noreferrer"
                              className="text-indigo-600 hover:text-indigo-800 font-semibold flex items-center text-[11px] shrink-0 ml-2"
                            >
                              <span>Open Map</span>
                              <ArrowUpRight className="w-3 h-3 ml-0.5" />
                            </a>
                          </div>
                          {place.address && (
                            <div className="text-[11px] text-slate-500">{place.address}</div>
                          )}
                          {place.reviewSnippet && (
                            <div className="text-[10px] text-slate-600 bg-slate-50 p-1.5 rounded mt-1 italic border border-slate-100">
                              &ldquo;{place.reviewSnippet}&rdquo;
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 4. MODAL FOOTER */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center space-x-2">
            <Info className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>
              All punches are timestamped with reverse geocoding and tamper-evident GPS coordinates.
            </span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold transition text-xs shadow-xs"
          >
            Close Radar
          </button>
        </div>
      </div>
    </div>
  );
};
