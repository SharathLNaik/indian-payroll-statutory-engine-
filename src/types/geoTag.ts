export type GeofenceStatus = 'IN_OFFICE' | 'REMOTE_APPROVED' | 'GEOFENCE_BREACH' | 'PENDING_VERIFY';

export interface GeoLocationCoordinates {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  altitude?: number;
}

export interface CorporateBranchOffice {
  id: string;
  name: string;
  code: string;
  city: string;
  state: string;
  address: string;
  latitude: number;
  longitude: number;
  geofenceRadiusMeters: number;
  googleMapsPlaceUri: string;
  landmark: string;
  activeHeadcount: number;
  operatingHours: string;
}

export interface GeotaggedPunchRecord {
  id: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  rosterType: 'FRONT_END' | 'BACK_END';
  date: string;
  punchTime: string;
  punchType: 'IN' | 'OUT';
  coordinates: GeoLocationCoordinates;
  branchId: string;
  branchName: string;
  distanceFromBranchMeters: number;
  geofenceStatus: GeofenceStatus;
  detectedAddress: string;
  googleMapsUri: string;
  deviceInfo: string;
  ipAddress: string;
  isSpoofingRisk: boolean;
  remarks: string;
}

export interface GeotagDashboardMetrics {
  totalPunchesToday: number;
  inOfficeCount: number;
  inOfficePct: number;
  remoteApprovedCount: number;
  remoteApprovedPct: number;
  geofenceBreachCount: number;
  geofenceBreachPct: number;
  avgAccuracyMeters: number;
  geotagMandateActive: boolean;
  activeGeofenceRadius: number; // in meters (e.g. 200m)
}

export interface MapsGroundingPlace {
  title: string;
  uri: string;
  address?: string;
  reviewSnippet?: string;
  placeId?: string;
}

export interface MapsGroundingResponse {
  success: boolean;
  summary: string;
  query: string;
  places: MapsGroundingPlace[];
  groundingChunks?: any[];
  searchEntryPoint?: any;
  coordinatesUsed?: {
    latitude: number;
    longitude: number;
  };
  modelUsed: string;
  isSimulatedFallback?: boolean;
}
