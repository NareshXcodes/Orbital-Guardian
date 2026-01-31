/**
 * ORBITAL GUARDIAN - Type Definitions
 * Real satellite tracking system types based on Space-Track.org data structures
 */

// Orbit classification based on altitude
export type OrbitType = 'LEO' | 'MEO' | 'GEO' | 'HEO' | 'UNKNOWN';

// Object type classification
export type ObjectType = 'PAYLOAD' | 'ROCKET BODY' | 'DEBRIS' | 'UNKNOWN';

// Risk level for collision alerts
export type RiskLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

// Space-Track satellite catalog entry
export interface SatelliteCatalogEntry {
  NORAD_CAT_ID: string;
  OBJECT_NAME: string;
  OBJECT_TYPE: ObjectType;
  COUNTRY_CODE: string;
  LAUNCH_DATE: string;
  DECAY_DATE: string | null;
  PERIOD: number; // orbital period in minutes
  INCLINATION: number;
  APOGEE: number; // km
  PERIGEE: number; // km
  RCS_SIZE: string; // Radar Cross Section: SMALL, MEDIUM, LARGE
  LAUNCH_SITE: string;
}

// Two-Line Element set from Space-Track
export interface TLEData {
  NORAD_CAT_ID: string;
  OBJECT_NAME: string;
  EPOCH: string;
  TLE_LINE1: string;
  TLE_LINE2: string;
}

// Computed satellite position (ECI to geographic)
export interface SatellitePosition {
  latitude: number;  // degrees
  longitude: number; // degrees
  altitude: number;  // km
  velocity: number;  // km/s
  timestamp: Date;
}

// Complete satellite object with computed data
export interface Satellite {
  noradId: string;
  name: string;
  objectType: ObjectType;
  orbitType: OrbitType;
  countryCode: string;
  launchDate: string;
  isActive: boolean; // true if no decay date
  
  // TLE data
  tle?: {
    line1: string;
    line2: string;
    epoch: string;
  };
  
  // Computed current position
  position?: SatellitePosition;
  
  // Orbital parameters
  orbital?: {
    period: number;      // minutes
    inclination: number; // degrees
    apogee: number;      // km
    perigee: number;     // km
    eccentricity: number;
  };
  
  // Predicted orbit path for visualization
  orbitPath?: Array<{ lat: number; lng: number; alt: number }>;
}

// Collision/Conjunction event
export interface CollisionAlert {
  id: string;
  objectA: {
    noradId: string;
    name: string;
    type: ObjectType;
  };
  objectB: {
    noradId: string;
    name: string;
    type: ObjectType;
  };
  
  // Computed approach data
  estimatedMissDistance: number; // meters
  timeToClosestApproach: Date;
  relativeVelocity: number; // km/s
  
  // Risk assessment
  riskLevel: RiskLevel;
  probability: number; // 0-1, estimated
  isEstimated: boolean; // true if using approximation
  
  // Location of closest approach
  approachLocation?: {
    latitude: number;
    longitude: number;
    altitude: number;
  };
  
  createdAt: Date;
}

// Geographic bounding box for area selection
export interface BoundingBox {
  north: number;
  south: number;
  east: number;
  west: number;
}

// Filter criteria for satellite search
export interface SatelliteFilters {
  searchQuery: string;
  orbitTypes: OrbitType[];
  objectTypes: ObjectType[];
  countryCodes: string[];
  activeOnly: boolean;
  boundingBox?: BoundingBox;
}

// API response wrapper
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  source: 'SPACE_TRACK' | 'CACHE' | 'COMPUTED';
  timestamp: Date;
}

// Dashboard statistics
export interface DashboardStats {
  totalTrackedObjects: number;
  activeSatellites: number;
  debrisObjects: number;
  activeAlerts: number;
  criticalAlerts: number;
  lastUpdated: Date;
}

// Country code mapping
export const COUNTRY_CODES: Record<string, string> = {
  'US': 'United States',
  'CIS': 'Commonwealth of Independent States',
  'PRC': 'China',
  'JPN': 'Japan',
  'FR': 'France',
  'IND': 'India',
  'ESA': 'European Space Agency',
  'IT': 'Italy',
  'GER': 'Germany',
  'UK': 'United Kingdom',
  'CA': 'Canada',
  'BRAZ': 'Brazil',
  'SES': 'SES (Luxembourg)',
  'O3B': 'O3b Networks',
  'ISRA': 'Israel',
  'SKOR': 'South Korea',
  'RP': 'Philippines',
  'ARGN': 'Argentina',
  'INDO': 'Indonesia',
  'EGYP': 'Egypt',
  'UAE': 'United Arab Emirates',
  'SAFR': 'South Africa',
  'CHBZ': 'China/Brazil',
  'TBD': 'To Be Determined',
};

// Orbit type classification by altitude
export function classifyOrbit(perigeeKm: number, apogeeKm: number): OrbitType {
  const avgAltitude = (perigeeKm + apogeeKm) / 2;
  
  if (avgAltitude < 2000) return 'LEO';
  if (avgAltitude >= 2000 && avgAltitude < 35000) return 'MEO';
  if (avgAltitude >= 35000 && avgAltitude <= 36000) return 'GEO';
  if (avgAltitude > 36000) return 'HEO';
  return 'UNKNOWN';
}

// Risk level classification based on miss distance
export function classifyRisk(missDistanceMeters: number): RiskLevel {
  if (missDistanceMeters < 100) return 'CRITICAL';
  if (missDistanceMeters < 500) return 'HIGH';
  if (missDistanceMeters < 2000) return 'MEDIUM';
  return 'LOW';
}
