import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import {
  MapPin,
  ShieldCheck,
  AlertTriangle,
  Radio,
  Building2,
  Navigation,
  Compass,
  Search,
  Filter,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  Users,
  Clock,
  Layers,
  CheckCircle2,
  Maximize2,
  Wifi,
  Smartphone,
  Info,
  ChevronRight,
  Crosshair,
} from 'lucide-react';
import { BiometricPunchRecord, GeoTagLocation } from '../types/rosterBiometric';
import { downloadCSV } from '../utils/exportUtils';

interface GeoTagDashboardProps {
  punchRecords?: BiometricPunchRecord[];
  currentMonth?: string;
  onNavigateTab?: (tab: any) => void;
}

// Corporate Campus Hubs Definition
export interface CorporateHub {
  id: string;
  name: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  geofenceRadiusMeters: number;
  headcount: number;
  isHQ?: boolean;
}

export const CORPORATE_HUBS: CorporateHub[] = [
  {
    id: 'HUB-BLR',
    name: 'Bengaluru Tech Park (HQ)',
    city: 'Bengaluru',
    state: 'Karnataka',
    latitude: 12.8399,
    longitude: 77.6770,
    geofenceRadiusMeters: 150,
    headcount: 4,
    isHQ: true,
  },
  {
    id: 'HUB-BOM',
    name: 'Mumbai BKC Innovation Hub',
    city: 'Mumbai',
    state: 'Maharashtra',
    latitude: 19.0657,
    longitude: 72.8687,
    geofenceRadiusMeters: 120,
    headcount: 3,
  },
  {
    id: 'HUB-DEL',
    name: 'Gurugram Cyber City Hub',
    city: 'Gurugram',
    state: 'Haryana',
    latitude: 28.4952,
    longitude: 77.0891,
    geofenceRadiusMeters: 150,
    headcount: 2,
  },
  {
    id: 'HUB-HYD',
    name: 'Hyderabad Hitec City Hub',
    city: 'Hyderabad',
    state: 'Telangana',
    latitude: 17.4474,
    longitude: 78.3762,
    geofenceRadiusMeters: 150,
    headcount: 2,
  },
  {
    id: 'HUB-PNE',
    name: 'Pune Hinjawadi Facility',
    city: 'Pune',
    state: 'Maharashtra',
    latitude: 18.5913,
    longitude: 73.7389,
    geofenceRadiusMeters: 100,
    headcount: 1,
  },
  {
    id: 'HUB-MAA',
    name: 'Chennai OMR IT Corridor',
    city: 'Chennai',
    state: 'Tamil Nadu',
    latitude: 12.9784,
    longitude: 80.2444,
    geofenceRadiusMeters: 150,
    headcount: 2,
  },
  {
    id: 'HUB-CCU',
    name: 'Kolkata Sector V Client Center',
    city: 'Kolkata',
    state: 'West Bengal',
    latitude: 22.5726,
    longitude: 88.4312,
    geofenceRadiusMeters: 200,
    headcount: 1,
  },
  {
    id: 'HUB-AMD',
    name: 'Ahmedabad GIFT City SEZ',
    city: 'Ahmedabad',
    state: 'Gujarat',
    latitude: 23.1601,
    longitude: 72.6841,
    geofenceRadiusMeters: 150,
    headcount: 1,
  },
  {
    id: 'HUB-COK',
    name: 'Kochi Infopark Facility',
    city: 'Kochi',
    state: 'Kerala',
    latitude: 10.0104,
    longitude: 76.3637,
    geofenceRadiusMeters: 150,
    headcount: 1,
  },
];

// Stylized GeoJSON feature geometries representing India states & territory borders
// Provides precise geographic landmarks across Northern, Western, Southern, Central, and Eastern regions
const INDIA_GEOJSON: any = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: 'Karnataka', region: 'South' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [74.05, 14.85], [74.5, 15.6], [75.8, 17.5], [77.5, 18.4], [77.7, 17.2],
            [76.8, 15.1], [78.3, 13.8], [77.9, 12.8], [76.9, 11.8], [75.6, 12.0],
            [74.8, 12.8], [74.3, 14.0], [74.05, 14.85]
          ]
        ]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'Maharashtra', region: 'West' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [72.6, 18.9], [72.8, 20.1], [73.5, 21.4], [76.5, 21.7], [78.8, 21.6],
            [80.5, 21.3], [80.3, 19.5], [78.9, 18.8], [76.2, 17.8], [74.2, 15.8],
            [73.3, 15.8], [72.8, 18.2], [72.6, 18.9]
          ]
        ]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'Delhi & NCR', region: 'North' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [76.8, 28.4], [76.9, 28.9], [77.3, 28.9], [77.5, 28.4], [76.8, 28.4]
          ]
        ]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'Haryana & Punjab', region: 'North' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [74.5, 29.5], [74.8, 31.8], [75.8, 32.4], [77.2, 31.0], [77.6, 28.5],
            [76.4, 27.8], [75.2, 28.5], [74.5, 29.5]
          ]
        ]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'Telangana & Andhra', region: 'South' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [77.3, 15.8], [77.9, 18.4], [79.8, 19.8], [80.9, 18.7], [82.5, 17.8],
            [83.8, 18.5], [82.8, 16.5], [80.5, 15.8], [80.2, 13.5], [78.5, 13.5],
            [77.3, 15.8]
          ]
        ]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'Tamil Nadu', region: 'South' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [76.8, 11.8], [77.8, 12.8], [80.3, 13.5], [79.8, 10.8], [79.3, 9.2],
            [77.5, 8.1], [77.1, 8.8], [76.7, 10.2], [76.8, 11.8]
          ]
        ]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'Kerala', region: 'South' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [74.9, 12.6], [75.4, 12.2], [76.6, 11.6], [76.8, 10.2], [77.2, 8.8],
            [76.8, 8.5], [76.1, 9.8], [75.2, 11.5], [74.9, 12.6]
          ]
        ]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'Gujarat', region: 'West' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [68.8, 23.8], [71.2, 24.5], [73.2, 24.2], [74.2, 22.0], [73.5, 20.5],
            [72.7, 21.0], [72.2, 22.2], [70.2, 20.8], [69.0, 22.4], [68.8, 23.8]
          ]
        ]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'West Bengal & East', region: 'East' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [86.0, 22.0], [86.8, 24.5], [88.2, 26.5], [89.5, 26.5], [88.8, 24.0],
            [89.1, 21.8], [87.5, 21.6], [86.0, 22.0]
          ]
        ]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'Rajasthan & Central', region: 'North' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [70.0, 27.5], [73.5, 29.8], [76.5, 28.0], [77.5, 26.0], [76.5, 24.0],
            [73.5, 24.5], [71.0, 24.8], [70.0, 27.5]
          ]
        ]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'Madhya Pradesh & Chhattisgarh', region: 'Central' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [74.5, 22.2], [76.5, 24.5], [80.5, 25.0], [82.8, 24.0], [83.5, 21.5],
            [81.5, 18.5], [78.8, 21.6], [74.5, 22.2]
          ]
        ]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'Uttar Pradesh & Bihar', region: 'North' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [77.5, 28.5], [79.5, 29.5], [83.5, 27.5], [88.0, 26.5], [86.5, 24.5],
            [82.8, 24.0], [79.5, 25.5], [77.5, 28.5]
          ]
        ]
      }
    }
  ]
};

export const GeoTagDashboard: React.FC<GeoTagDashboardProps> = ({
  punchRecords = [],
  currentMonth = 'September 2026',
  onNavigateTab,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // States
  const [selectedCity, setSelectedCity] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedRoster, setSelectedRoster] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'INDIA_MAP' | 'CAMPUS_RADAR'>('INDIA_MAP');
  const [selectedRadarHubId, setSelectedRadarHubId] = useState<string>('HUB-BLR');

  // Interactive Hover & Selection
  const [hoveredPunch, setHoveredPunch] = useState<BiometricPunchRecord | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [activePunchId, setActivePunchId] = useState<string | null>(null);

  // Zoom Transform ref
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  // Filter punch records with GeoTag
  const geoPunches = useMemo(() => {
    return punchRecords.filter((p) => p.latitude && p.longitude);
  }, [punchRecords]);

  // Filtered dataset based on UI controls
  const filteredPunches = useMemo(() => {
    return geoPunches.filter((p) => {
      // City filter
      if (selectedCity !== 'ALL' && p.city !== selectedCity) {
        return false;
      }
      // Status filter
      if (selectedStatus === 'VERIFIED' && !p.isGeofenceVerified) return false;
      if (selectedStatus === 'BREACH' && p.isGeofenceVerified) return false;
      if (selectedStatus === 'CLIENT' && p.geoTag?.punchLocationType !== 'CLIENT_SITE') return false;
      if (selectedStatus === 'REMOTE' && p.geoTag?.punchLocationType !== 'REMOTE_WFH') return false;

      // Roster filter
      if (selectedRoster !== 'ALL' && p.rosterType !== selectedRoster) return false;

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const name = (p.employeeName || '').toLowerCase();
        const code = (p.employeeCode || '').toLowerCase();
        const loc = (p.locationName || '').toLowerCase();
        const city = (p.city || '').toLowerCase();
        return name.includes(q) || code.includes(q) || loc.includes(q) || city.includes(q);
      }

      return true;
    });
  }, [geoPunches, selectedCity, selectedStatus, selectedRoster, searchQuery]);

  // Summary Metrics
  const totalGeoCount = geoPunches.length;
  const verifiedCount = geoPunches.filter((p) => p.isGeofenceVerified).length;
  const breachCount = geoPunches.filter((p) => p.isGeofenceVerified === false).length;
  const remoteCount = geoPunches.filter(
    (p) => p.geoTag?.punchLocationType === 'REMOTE_WFH' || p.geoTag?.punchLocationType === 'CLIENT_SITE'
  ).length;
  const compliancePct = totalGeoCount > 0 ? Math.round((verifiedCount / totalGeoCount) * 100) : 100;

  // Selected Radar Hub
  const activeRadarHub = useMemo(() => {
    return CORPORATE_HUBS.find((h) => h.id === selectedRadarHubId) || CORPORATE_HUBS[0];
  }, [selectedRadarHubId]);

  // Punches near active radar hub
  const radarPunches = useMemo(() => {
    if (!activeRadarHub) return [];
    return geoPunches.filter((p) => p.city === activeRadarHub.city);
  }, [geoPunches, activeRadarHub]);

  // D3 Rendering Effect (Map & Radar)
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const containerWidth = containerRef.current.clientWidth || 800;
    const height = 480;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    svg
      .attr('viewBox', `0 0 ${containerWidth} ${height}`)
      .attr('width', '100%')
      .attr('height', height);

    // Defs & Gradients
    const defs = svg.append('defs');

    // Radar scan gradient
    const radarGrad = defs
      .append('radialGradient')
      .attr('id', 'radarPulseGrad')
      .attr('cx', '50%')
      .attr('cy', '50%')
      .attr('r', '50%');
    radarGrad.append('stop').attr('offset', '0%').attr('stop-color', '#10b981').attr('stop-opacity', 0.35);
    radarGrad.append('stop').attr('offset', '100%').attr('stop-color', '#10b981').attr('stop-opacity', 0);

    // Glow filter
    const filter = defs.append('filter').attr('id', 'glow').attr('x', '-20%').attr('y', '-20%').attr('width', '140%').attr('height', '140%');
    filter.append('feGaussianBlur').attr('stdDeviation', '2.5').attr('result', 'blur');
    filter.append('feMerge').selectAll('feMergeNode')
      .data(['blur', 'SourceGraphic'])
      .enter()
      .append('feMergeNode')
      .attr('in', (d) => d);

    // Root Group for Zoom/Pan
    const g = svg.append('g').attr('class', 'map-root-group');

    // Zoom behavior
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.8, 8])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);
    zoomBehaviorRef.current = zoom;

    if (viewMode === 'INDIA_MAP') {
      // 1. D3 MAP PROJECTION FOR INDIA
      const projection = d3
        .geoMercator()
        .center([82.5, 21.5]) // Center on central India
        .scale(containerWidth * 1.05)
        .translate([containerWidth / 2, height / 2]);

      const pathGenerator = d3.geoPath().projection(projection);

      // Background subtle grid (parallels & meridians)
      const graticule = d3.geoGraticule().step([5, 5]);
      g.append('path')
        .datum(graticule)
        .attr('class', 'graticule')
        .attr('d', pathGenerator)
        .attr('fill', 'none')
        .attr('stroke', '#e2e8f0')
        .attr('stroke-width', 0.6)
        .attr('stroke-dasharray', '2,4');

      // Draw State Polygons
      g.selectAll('.state-polygon')
        .data(INDIA_GEOJSON.features)
        .enter()
        .append('path')
        .attr('class', 'state-polygon')
        .attr('d', (d: any) => pathGenerator(d))
        .attr('fill', '#f8fafc')
        .attr('stroke', '#cbd5e1')
        .attr('stroke-width', 1.2)
        .style('transition', 'fill 0.2s')
        .on('mouseenter', function () {
          d3.select(this).attr('fill', '#eef2ff').attr('stroke', '#a5b4fc');
        })
        .on('mouseleave', function () {
          d3.select(this).attr('fill', '#f8fafc').attr('stroke', '#cbd5e1');
        });

      // HQ Hubs Coordinates in projected space
      const hqHub = CORPORATE_HUBS.find((h) => h.isHQ) || CORPORATE_HUBS[0];
      const hqCoords = projection([hqHub.longitude, hqHub.latitude]) || [containerWidth / 2, height / 2];

      // Draw Connecting network lines from HQ to other corporate hubs
      CORPORATE_HUBS.filter((h) => !h.isHQ).forEach((hub) => {
        const destCoords = projection([hub.longitude, hub.latitude]);
        if (destCoords) {
          // Curved arc generator
          const dx = destCoords[0] - hqCoords[0];
          const dy = destCoords[1] - hqCoords[1];
          const dr = Math.sqrt(dx * dx + dy * dy) * 1.2;

          g.append('path')
            .attr('d', `M${hqCoords[0]},${hqCoords[1]}A${dr},${dr} 0 0,1 ${destCoords[0]},${destCoords[1]}`)
            .attr('fill', 'none')
            .attr('stroke', '#c7d2fe')
            .attr('stroke-width', 1.2)
            .attr('stroke-dasharray', '4,4')
            .attr('opacity', 0.7);
        }
      });

      // Draw Corporate Office Hub Geofence Circles
      const hubGroups = g
        .selectAll('.hub-group')
        .data(CORPORATE_HUBS)
        .enter()
        .append('g')
        .attr('class', 'hub-group')
        .attr('transform', (d) => {
          const pt = projection([d.longitude, d.latitude]) || [0, 0];
          return `translate(${pt[0]}, ${pt[1]})`;
        })
        .style('cursor', 'pointer')
        .on('click', (_, d) => {
          setSelectedCity(d.city);
        });

      // Hub outer radar aura ring
      hubGroups
        .append('circle')
        .attr('r', 18)
        .attr('fill', (d) => (d.isHQ ? '#4f46e5' : '#059669'))
        .attr('fill-opacity', 0.12)
        .attr('stroke', (d) => (d.isHQ ? '#6366f1' : '#10b981'))
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '2,2');

      // Hub Building icon base
      hubGroups
        .append('rect')
        .attr('x', -8)
        .attr('y', -8)
        .attr('width', 16)
        .attr('height', 16)
        .attr('rx', 4)
        .attr('fill', (d) => (d.isHQ ? '#4338ca' : '#047857'))
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.5);

      // Hub Labels
      hubGroups
        .append('text')
        .attr('y', 19)
        .attr('text-anchor', 'middle')
        .attr('font-size', '10px')
        .attr('font-weight', 'bold')
        .attr('fill', '#1e293b')
        .text((d) => d.city);

      // 2. PLOT EMPLOYEE BIOMETRIC PUNCH POINTS
      const punchPoints = g
        .selectAll<SVGGElement, BiometricPunchRecord>('.punch-marker')
        .data(filteredPunches)
        .enter()
        .append('g')
        .attr('class', 'punch-marker')
        .attr('transform', (d: BiometricPunchRecord) => {
          const pt = projection([d.longitude!, d.latitude!]) || [0, 0];
          return `translate(${pt[0]}, ${pt[1]})`;
        })
        .style('cursor', 'pointer');

      // Animated Pulse Ring for Flagged or Highlighted Punches
      punchPoints
        .filter((d: BiometricPunchRecord) => !d.isGeofenceVerified || d.id === activePunchId)
        .append('circle')
        .attr('r', 12)
        .attr('fill', 'none')
        .attr('stroke', (d: BiometricPunchRecord) => (!d.isGeofenceVerified ? '#f43f5e' : '#6366f1'))
        .attr('stroke-width', 1.5)
        .attr('opacity', 0.8)
        .append('animate')
        .attr('attributeName', 'r')
        .attr('values', '6;16;6')
        .attr('dur', '1.8s')
        .attr('repeatCount', 'indefinite');

      // Core Marker Dot
      punchPoints
        .append('circle')
        .attr('r', (d: BiometricPunchRecord) => (d.id === activePunchId ? 7 : 5))
        .attr('fill', (d: BiometricPunchRecord) => {
          if (!d.isGeofenceVerified) return '#e11d48'; // Red breach
          if (d.geoTag?.punchLocationType === 'REMOTE_WFH') return '#9333ea'; // Purple WFH
          if (d.geoTag?.punchLocationType === 'CLIENT_SITE') return '#0284c7'; // Sky client
          if (d.status === 'GRACE_USED' || d.status === 'LATE') return '#f59e0b'; // Amber grace/late
          return '#10b981'; // Emerald verified
        })
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.5)
        .on('mouseenter', function (event: MouseEvent, d: BiometricPunchRecord) {
          d3.select(this).attr('r', 8).attr('filter', 'url(#glow)');
          setHoveredPunch(d);
          const [mx, my] = d3.pointer(event, containerRef.current);
          setTooltipPos({ x: mx, y: my });
        })
        .on('mousemove', function (event: MouseEvent) {
          const [mx, my] = d3.pointer(event, containerRef.current);
          setTooltipPos({ x: mx, y: my });
        })
        .on('mouseleave', function (_: MouseEvent, d: BiometricPunchRecord) {
          d3.select(this).attr('r', d.id === activePunchId ? 7 : 5).attr('filter', null);
          setHoveredPunch(null);
        })
        .on('click', (_: MouseEvent, d: BiometricPunchRecord) => {
          setActivePunchId(d.id);
        });
    } else {
      // ==========================================
      // VIEW MODE 2: CAMPUS RADAR & GEOFENCE VIEW
      // ==========================================
      const centerX = containerWidth / 2;
      const centerY = height / 2;
      const radarRadius = Math.min(centerX, centerY) - 50;

      // Concentric Geofence Rings
      const rings = [
        { radius: radarRadius * 0.33, label: '50m Office Core', color: '#10b981', dash: 'none' },
        { radius: radarRadius * 0.66, label: '100m Turnstiles', color: '#10b981', dash: '3,3' },
        { radius: radarRadius, label: `${activeRadarHub.geofenceRadiusMeters}m Geofence Perimeter`, color: '#059669', dash: 'none', strokeWidth: 2.5 },
        { radius: radarRadius * 1.3, label: '300m Buffer Zone (Breach Zone)', color: '#f43f5e', dash: '4,4', strokeWidth: 1.5 },
      ];

      // Draw rings
      rings.forEach((r) => {
        g.append('circle')
          .attr('cx', centerX)
          .attr('cy', centerY)
          .attr('r', r.radius)
          .attr('fill', r.dash === 'none' && r.radius === radarRadius ? 'url(#radarPulseGrad)' : 'none')
          .attr('stroke', r.color)
          .attr('stroke-width', r.strokeWidth || 1)
          .attr('stroke-dasharray', r.dash)
          .attr('opacity', 0.6);

        // Ring Label
        g.append('text')
          .attr('x', centerX + 8)
          .attr('y', centerY - r.radius + 12)
          .attr('font-size', '9px')
          .attr('font-weight', '600')
          .attr('fill', r.color)
          .text(r.label);
      });

      // Crosshairs
      g.append('line')
        .attr('x1', centerX - radarRadius * 1.35)
        .attr('y1', centerY)
        .attr('x2', centerX + radarRadius * 1.35)
        .attr('y2', centerY)
        .attr('stroke', '#cbd5e1')
        .attr('stroke-width', 0.8)
        .attr('stroke-dasharray', '2,4');

      g.append('line')
        .attr('x1', centerX)
        .attr('y1', centerY - radarRadius * 1.35)
        .attr('x2', centerX)
        .attr('y2', centerY + radarRadius * 1.35)
        .attr('stroke', '#cbd5e1')
        .attr('stroke-width', 0.8)
        .attr('stroke-dasharray', '2,4');

      // Center Office Building Marker
      g.append('rect')
        .attr('x', centerX - 14)
        .attr('y', centerY - 14)
        .attr('width', 28)
        .attr('height', 28)
        .attr('rx', 6)
        .attr('fill', '#1e1b4b')
        .attr('stroke', '#818cf8')
        .attr('stroke-width', 2);

      g.append('text')
        .attr('x', centerX)
        .attr('y', centerY + 4)
        .attr('text-anchor', 'middle')
        .attr('font-size', '10px')
        .attr('font-weight', 'bold')
        .attr('fill', '#ffffff')
        .text('HQ');

      // Radar sweep ray
      const sweepLine = g
        .append('line')
        .attr('x1', centerX)
        .attr('y1', centerY)
        .attr('x2', centerX + radarRadius)
        .attr('y2', centerY)
        .attr('stroke', '#10b981')
        .attr('stroke-width', 2)
        .attr('opacity', 0.7);

      sweepLine
        .append('animateTransform')
        .attr('attributeName', 'transform')
        .attr('type', 'rotate')
        .attr('from', `0 ${centerX} ${centerY}`)
        .attr('to', `360 ${centerX} ${centerY}`)
        .attr('dur', '6s')
        .attr('repeatCount', 'indefinite');

      // Plot punches on radar relative to building center
      // Distribute punches around radius proportional to distance
      radarPunches.forEach((punch, idx) => {
        const dist = punch.geoTag?.distanceFromOfficeMeters || (punch.isGeofenceVerified ? 20 : 420);
        // Angle based on punch id hash
        const angle = (idx * 57.3 + 25) * (Math.PI / 180);
        // Distance mapping to radar radius
        const mappedR = Math.min(
          radarRadius * 1.25,
          (dist / (activeRadarHub.geofenceRadiusMeters || 150)) * radarRadius
        );

        const px = centerX + mappedR * Math.cos(angle);
        const py = centerY + mappedR * Math.sin(angle);

        const ptGroup = g
          .append('g')
          .attr('transform', `translate(${px}, ${py})`)
          .style('cursor', 'pointer');

        if (!punch.isGeofenceVerified) {
          ptGroup
            .append('circle')
            .attr('r', 10)
            .attr('fill', 'none')
            .attr('stroke', '#f43f5e')
            .attr('stroke-width', 1.5)
            .append('animate')
            .attr('attributeName', 'r')
            .attr('values', '6;14;6')
            .attr('dur', '1.5s')
            .attr('repeatCount', 'indefinite');
        }

        ptGroup
          .append('circle')
          .attr('r', 6)
          .attr('fill', punch.isGeofenceVerified ? '#10b981' : '#e11d48')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 1.5)
          .on('mouseenter', (event) => {
            setHoveredPunch(punch);
            const [mx, my] = d3.pointer(event, containerRef.current);
            setTooltipPos({ x: mx, y: my });
          })
          .on('mousemove', (event) => {
            const [mx, my] = d3.pointer(event, containerRef.current);
            setTooltipPos({ x: mx, y: my });
          })
          .on('mouseleave', () => setHoveredPunch(null))
          .on('click', () => setActivePunchId(punch.id));

        ptGroup
          .append('text')
          .attr('x', 9)
          .attr('y', 3)
          .attr('font-size', '9px')
          .attr('font-weight', '600')
          .attr('fill', '#1e293b')
          .text(punch.employeeName.split(' ')[0]);
      });
    }
  }, [filteredPunches, viewMode, activeRadarHub, radarPunches, activePunchId]);

  // Zoom control handlers
  const handleZoomIn = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current).transition().duration(300).call(zoomBehaviorRef.current.scaleBy, 1.4);
    }
  };

  const handleZoomOut = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current).transition().duration(300).call(zoomBehaviorRef.current.scaleBy, 0.7);
    }
  };

  const handleResetZoom = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(400)
        .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
    }
  };

  // Export Geo-Audit CSV
  const handleExportCSV = () => {
    const csvData = filteredPunches.map((p) => ({
      Punch_ID: p.id,
      Employee_Code: p.employeeCode,
      Employee_Name: p.employeeName,
      Date: p.date,
      Punch_In: p.punchIn,
      Punch_Out: p.punchOut,
      Roster_Type: p.rosterType,
      City: p.city || 'N/A',
      Location_Name: p.locationName || p.geoTag?.locationName || 'N/A',
      Latitude: p.latitude || p.geoTag?.latitude || 'N/A',
      Longitude: p.longitude || p.geoTag?.longitude || 'N/A',
      Geofence_Verified: p.isGeofenceVerified ? 'YES' : 'NO',
      Distance_Meters: p.geoTag?.distanceFromOfficeMeters || 'N/A',
      Location_Type: p.geoTag?.punchLocationType || 'OFFICE_GEOFENCE',
      Device_Type: p.geoTag?.deviceType || 'Biometric Scanner',
      Status: p.status,
      Remarks: p.remarks,
    }));
    downloadCSV(`Biometric_GeoTag_Attendance_Audit_${currentMonth}.csv`, csvData);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Mode Toggle */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
        {/* Glow decoration */}
        <div className="absolute -right-10 -top-10 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-10 w-60 h-60 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
              <Navigation className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-bold tracking-tight text-white">
                  GeoTag Biometric Punch Map &amp; Geofence Radar
                </h2>
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center">
                  <Radio className="w-3 h-3 mr-1 text-emerald-400 animate-pulse" />
                  D3.js Geo Engine
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Visualizing employee GPS coordinates, corporate office geofences, mobile punch verifications, and out-of-perimeter exceptions.
              </p>
            </div>
          </div>

          {/* View Mode Switcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-1.5 flex items-center border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('INDIA_MAP')}
                className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center ${
                  viewMode === 'INDIA_MAP'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Compass className="w-3.5 h-3.5 mr-1.5" />
                India Multi-Hub Network
              </button>
              <button
                type="button"
                onClick={() => setViewMode('CAMPUS_RADAR')}
                className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center ${
                  viewMode === 'CAMPUS_RADAR'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
                Campus Geofence Radar
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-semibold transition"
            >
              <Download className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
              Export Geo-Log
            </button>
          </div>
        </div>

        {/* Selected Hub Selector if in Radar mode */}
        {viewMode === 'CAMPUS_RADAR' && (
          <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center space-x-2">
              <span className="text-slate-300 font-medium">Select Corporate Campus to Inspect:</span>
              <div className="flex flex-wrap gap-1.5">
                {CORPORATE_HUBS.map((hub) => (
                  <button
                    key={hub.id}
                    onClick={() => setSelectedRadarHubId(hub.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                      selectedRadarHubId === hub.id
                        ? 'bg-emerald-500 text-white shadow-xs'
                        : 'bg-white/10 text-slate-300 hover:bg-white/20'
                    }`}
                  >
                    {hub.city} ({hub.geofenceRadiusMeters}m)
                  </button>
                ))}
              </div>
            </div>

            <div className="text-[11px] text-slate-300 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>
                Inspecting: <strong>{activeRadarHub.name}</strong> • Perimeter Radius:{' '}
                <strong>{activeRadarHub.geofenceRadiusMeters} meters</strong>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Card 1: Geofence Compliance Rate */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Geofence Compliance</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1 font-mono">
            {compliancePct}%
          </div>
          <span className="text-[10px] text-emerald-700 font-semibold mt-0.5 block">
            {verifiedCount} of {totalGeoCount} punches inside perimeter
          </span>
        </div>

        {/* Card 2: Corporate Campuses Active */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Connected Office Hubs</span>
            <Building2 className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-indigo-700 mt-1 font-mono">
            {CORPORATE_HUBS.length} Campuses
          </div>
          <span className="text-[10px] text-slate-500 mt-0.5 block">
            Pan-India corporate geofences
          </span>
        </div>

        {/* Card 3: Remote & Field Punches */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Remote &amp; Client Sites</span>
            <Wifi className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1 font-mono">
            {remoteCount} Punches
          </div>
          <span className="text-[10px] text-slate-500 mt-0.5 block">
            Authorized WFH &amp; field locations
          </span>
        </div>

        {/* Card 4: Perimeter Breaches */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Geofence Exceptions</span>
            <AlertTriangle className={`w-4 h-4 ${breachCount > 0 ? 'text-rose-600' : 'text-slate-400'}`} />
          </div>
          <div className={`text-2xl font-black mt-1 font-mono ${breachCount > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
            {breachCount} Flagged
          </div>
          <span className="text-[10px] text-rose-700 font-medium mt-0.5 block">
            {breachCount > 0 ? 'Punched outside 150m perimeter' : 'Zero unverified punches'}
          </span>
        </div>
      </div>

      {/* Main Map Box & Live Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs relative">
        {/* Filter Controls Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-100 gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search staff, code, city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* City Filter */}
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Cities &amp; Hubs</option>
              <option value="Bengaluru">Bengaluru (HQ)</option>
              <option value="Mumbai">Mumbai (BKC)</option>
              <option value="Gurugram">Gurugram (NCR)</option>
              <option value="Hyderabad">Hyderabad</option>
              <option value="Pune">Pune</option>
              <option value="Chennai">Chennai</option>
              <option value="Kolkata">Kolkata</option>
              <option value="Ahmedabad">Ahmedabad</option>
              <option value="Kochi">Kochi</option>
            </select>

            {/* Status Filter */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Punch Statuses</option>
              <option value="VERIFIED">Geofence Verified Only</option>
              <option value="BREACH">⚠️ Flagged Breaches Only</option>
              <option value="CLIENT">Client Site Punches</option>
              <option value="REMOTE">Remote WFH</option>
            </select>

            {/* Roster Filter */}
            <select
              value={selectedRoster}
              onChange={(e) => setSelectedRoster(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Rosters</option>
              <option value="FRONT_END">Front-End (Fixed 09:30-18:30)</option>
              <option value="BACK_END">Back-End (Flexi 08:00-20:00)</option>
            </select>
          </div>

          {/* Zoom Buttons & Legend */}
          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              onClick={handleZoomIn}
              title="Zoom In"
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              title="Zoom Out"
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleResetZoom}
              title="Reset View"
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Legend Bar */}
        <div className="py-2.5 flex flex-wrap items-center justify-between text-[11px] text-slate-500 border-b border-slate-100 gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mr-1.5" />
              Office Geofence Verified (&le;150m)
            </span>
            <span className="flex items-center">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 mr-1.5" />
              Grace Period / Late Arrival
            </span>
            <span className="flex items-center">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500 mr-1.5" />
              Client Site
            </span>
            <span className="flex items-center">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-600 mr-1.5" />
              Authorized Remote WFH
            </span>
            <span className="flex items-center font-bold text-rose-700">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 mr-1.5 animate-ping" />
              ⚠️ Out-of-Geofence Breach
            </span>
          </div>

          <span className="text-[10px] text-slate-400">
            {filteredPunches.length} punch markers shown • Scroll or drag to pan map
          </span>
        </div>

        {/* D3 Map Canvas */}
        <div ref={containerRef} className="relative w-full overflow-hidden bg-slate-50/60 rounded-xl my-2 border border-slate-100">
          <svg ref={svgRef} className="w-full h-[480px] select-none" />

          {/* Interactive D3 Tooltip */}
          {hoveredPunch && tooltipPos && (
            <div
              className="absolute z-30 pointer-events-none bg-slate-900/95 text-white p-3.5 rounded-xl shadow-2xl border border-slate-700/80 backdrop-blur-md text-xs w-72 transition-all duration-75"
              style={{
                left: `${Math.min(
                  tooltipPos.x + 15,
                  (containerRef.current?.clientWidth || 700) - 300
                )}px`,
                top: `${Math.max(10, tooltipPos.y - 140)}px`,
              }}
            >
              <div className="font-bold text-sm text-indigo-300 pb-1.5 border-b border-slate-700/80 flex items-center justify-between">
                <span>{hoveredPunch.employeeName}</span>
                <span className="text-[10px] font-mono text-slate-400">
                  {hoveredPunch.employeeCode}
                </span>
              </div>

              <div className="mt-2 space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">Location:</span>
                  <span className="font-semibold text-slate-200 text-right truncate max-w-[170px]">
                    {hoveredPunch.locationName || hoveredPunch.geoTag?.locationName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Coordinates:</span>
                  <span className="font-mono text-slate-300">
                    {hoveredPunch.latitude?.toFixed(4)}°N, {hoveredPunch.longitude?.toFixed(4)}°E
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Punch In / Out:</span>
                  <span className="font-mono font-bold text-white">
                    {hoveredPunch.punchIn} — {hoveredPunch.punchOut}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Roster Mode:</span>
                  <span className="font-bold text-slate-300">
                    {hoveredPunch.rosterType === 'FRONT_END' ? 'Front-End (Fixed)' : 'Back-End (Flexi)'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Distance to Office:</span>
                  <span
                    className={`font-mono font-bold ${
                      hoveredPunch.isGeofenceVerified ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {hoveredPunch.geoTag?.distanceFromOfficeMeters || 15}m
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-800 text-[10px]">
                  <span className="text-slate-400">Verification:</span>
                  <span
                    className={`font-bold px-1.5 py-0.5 rounded ${
                      hoveredPunch.isGeofenceVerified
                        ? 'bg-emerald-950 text-emerald-300'
                        : 'bg-rose-950 text-rose-300'
                    }`}
                  >
                    {hoveredPunch.isGeofenceVerified ? 'GEOFENCE VERIFIED' : 'BREACH OUTSIDE PERIMETER'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Live Biometric Geo-Stream & Exception Auditor Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center">
              <Radio className="w-4 h-4 mr-2 text-indigo-600" />
              Live Biometric Geo-Stream &amp; Verification Register
            </h4>
            <p className="text-xs text-slate-500">
              Audit logs of all biometric timestamps paired with geographic coordinates and geofence verification status.
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono font-semibold">
            {filteredPunches.length} punch events recorded
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-3">Date &amp; Time</th>
                <th className="py-3 px-3">Roster Cohort</th>
                <th className="py-3 px-4">Punch Location &amp; Campus</th>
                <th className="py-3 px-3 text-center">Coordinates</th>
                <th className="py-3 px-3 text-center">Perimeter Dist.</th>
                <th className="py-3 px-3 text-center">Geofence Status</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
              {filteredPunches.map((punch) => {
                const isSelected = punch.id === activePunchId;
                return (
                  <tr
                    key={punch.id}
                    onClick={() => setActivePunchId(punch.id)}
                    className={`hover:bg-slate-50 transition cursor-pointer font-sans ${
                      isSelected ? 'bg-indigo-50/60 ring-1 ring-indigo-400' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{punch.employeeName}</div>
                      <div className="text-slate-500 font-mono text-[10px]">{punch.employeeCode}</div>
                    </td>
                    <td className="py-3 px-3 font-mono">
                      <div className="text-slate-900 font-bold">{punch.date}</div>
                      <div className="text-slate-500 text-[10px]">
                        {punch.punchIn} - {punch.punchOut} ({punch.netWorkingHours}h net)
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          punch.rosterType === 'FRONT_END'
                            ? 'bg-blue-50 text-blue-800 border border-blue-200'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {punch.rosterType === 'FRONT_END' ? 'Front-End' : 'Back-End Flexi'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800 flex items-center">
                        <MapPin className="w-3 h-3 mr-1 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[200px]">
                          {punch.locationName || punch.geoTag?.locationName}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {punch.city} • Device: {punch.geoTag?.deviceType || 'Biometric Kiosk'}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center font-mono text-slate-600">
                      {punch.latitude?.toFixed(4)}°, {punch.longitude?.toFixed(4)}°
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold">
                      <span
                        className={
                          punch.isGeofenceVerified ? 'text-emerald-700' : 'text-rose-700'
                        }
                      >
                        {punch.geoTag?.distanceFromOfficeMeters || (punch.isGeofenceVerified ? 12 : 480)}m
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          punch.isGeofenceVerified
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}
                      >
                        {punch.isGeofenceVerified ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                            Verified
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3 h-3 mr-1 text-rose-600" />
                            Breach (+480m)
                          </>
                        )}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePunchId(punch.id);
                          setViewMode('CAMPUS_RADAR');
                          const matchingHub = CORPORATE_HUBS.find((h) => h.city === punch.city);
                          if (matchingHub) {
                            setSelectedRadarHubId(matchingHub.id);
                          }
                        }}
                        className="inline-flex items-center px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] transition"
                      >
                        <Crosshair className="w-3 h-3 mr-1" />
                        Radar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
