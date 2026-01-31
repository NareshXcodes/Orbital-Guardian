/**
 * ORBITAL GUARDIAN - Space-Track API Service
 * 
 * IMPORTANT: Space-Track.org requires authentication and has strict usage policies.
 * This service is designed to work with a backend proxy that handles authentication.
 * 
 * For the frontend demo, we provide a configuration interface and demonstrate
 * how data would flow from Space-Track through a backend API.
 * 
 * Space-Track API Documentation: https://www.space-track.org/documentation
 * 
 * KEY ENDPOINTS USED:
 * - /basicspacedata/query/class/gp - General Perturbations (TLE data)
 * - /basicspacedata/query/class/satcat - Satellite Catalog
 * - /basicspacedata/query/class/cdm_public - Conjunction Data Messages (public)
 */

import type { 
  Satellite, 
  TLEData, 
  SatelliteCatalogEntry, 
  OrbitType,
  ObjectType,
  CollisionAlert,
  SatelliteFilters,
  DashboardStats 
} from '../types/satellite';
import { classifyOrbit } from '../types/satellite';
import { parseTLE, propagateToTime, generateOrbitPath, extractOrbitalElements } from './orbitalMechanics';

// Backend API base URL - configure this for your deployment
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

// Space-Track API configuration
export interface SpaceTrackConfig {
  username: string;
  password: string;
  baseUrl: string;
}

// Session state for Space-Track authentication
let sessionCookie: string | null = null;
let isAuthenticated = false;

/**
 * Check if Space-Track credentials are configured
 */
export function isConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_SPACETRACK_USERNAME && 
    import.meta.env.VITE_SPACETRACK_PASSWORD
  );
}

/**
 * Get backend health status
 */
export async function checkBackendHealth(): Promise<{ 
  available: boolean; 
  spaceTrackConnected: boolean;
  message: string;
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    
    if (response.ok) {
      const data = await response.json();
      return {
        available: true,
        spaceTrackConnected: data.spaceTrackConnected || false,
        message: data.message || 'Backend connected',
      };
    }
    
    return {
      available: false,
      spaceTrackConnected: false,
      message: 'Backend not responding',
    };
  } catch {
    return {
      available: false,
      spaceTrackConnected: false,
      message: 'Backend connection failed. Please start the backend server.',
    };
  }
}

/**
 * Fetch satellite catalog from Space-Track via backend
 * Uses the SATCAT (Satellite Catalog) endpoint
 */
export async function fetchSatelliteCatalog(
  filters?: Partial<SatelliteFilters>
): Promise<SatelliteCatalogEntry[]> {
  try {
    const params = new URLSearchParams();
    
    if (filters?.orbitTypes && filters.orbitTypes.length > 0) {
      params.set('orbitTypes', filters.orbitTypes.join(','));
    }
    if (filters?.objectTypes && filters.objectTypes.length > 0) {
      params.set('objectTypes', filters.objectTypes.join(','));
    }
    if (filters?.countryCodes && filters.countryCodes.length > 0) {
      params.set('countries', filters.countryCodes.join(','));
    }
    if (filters?.activeOnly) {
      params.set('activeOnly', 'true');
    }
    if (filters?.searchQuery) {
      params.set('search', filters.searchQuery);
    }
    
    const response = await fetch(`${API_BASE_URL}/satellites/catalog?${params.toString()}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch catalog: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch satellite catalog:', error);
    throw error;
  }
}

/**
 * Fetch TLE data for specific satellites
 */
export async function fetchTLEData(
  noradIds: string[]
): Promise<TLEData[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/satellites/tle`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ noradIds }),
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch TLE data: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch TLE data:', error);
    throw error;
  }
}

/**
 * Fetch satellites by geographic area
 */
export async function fetchSatellitesByArea(
  boundingBox: { north: number; south: number; east: number; west: number }
): Promise<Satellite[]> {
  try {
    const params = new URLSearchParams({
      north: boundingBox.north.toString(),
      south: boundingBox.south.toString(),
      east: boundingBox.east.toString(),
      west: boundingBox.west.toString(),
    });
    
    const response = await fetch(`${API_BASE_URL}/satellites/by-area?${params.toString()}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch by area: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch satellites by area:', error);
    throw error;
  }
}

/**
 * Fetch collision alerts (CDM - Conjunction Data Messages)
 */
export async function fetchCollisionAlerts(): Promise<CollisionAlert[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/alerts/collisions`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch alerts: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch collision alerts:', error);
    throw error;
  }
}

/**
 * Get dashboard statistics
 */
export async function fetchDashboardStats(): Promise<DashboardStats> {
  try {
    const response = await fetch(`${API_BASE_URL}/stats`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch stats: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch dashboard stats:', error);
    throw error;
  }
}

/**
 * Process TLE data into fully computed Satellite objects
 * This performs SGP4 propagation on the client side
 */
export function processTLEToSatellites(
  tleData: TLEData[],
  catalogData: SatelliteCatalogEntry[]
): Satellite[] {
  const catalogMap = new Map(
    catalogData.map(entry => [entry.NORAD_CAT_ID, entry])
  );
  
  const satellites: Satellite[] = [];
  const now = new Date();
  
  for (const tle of tleData) {
    const catalog = catalogMap.get(tle.NORAD_CAT_ID);
    const satrec = parseTLE(tle);
    
    if (!satrec) continue;
    
    // Extract orbital elements
    const elements = extractOrbitalElements(satrec);
    
    // Compute current position
    const position = propagateToTime(satrec, now);
    
    // Determine orbit type from catalog or compute from elements
    const perigee = catalog?.PERIGEE || 0;
    const apogee = catalog?.APOGEE || 0;
    const orbitType: OrbitType = classifyOrbit(perigee, apogee);
    
    // Determine object type
    const objectType: ObjectType = (catalog?.OBJECT_TYPE as ObjectType) || 'UNKNOWN';
    
    // Generate orbit path for visualization
    const orbitPath = generateOrbitPath(satrec, elements.period, 120);
    
    satellites.push({
      noradId: tle.NORAD_CAT_ID,
      name: tle.OBJECT_NAME || catalog?.OBJECT_NAME || `NORAD ${tle.NORAD_CAT_ID}`,
      objectType,
      orbitType,
      countryCode: catalog?.COUNTRY_CODE || 'UNKNOWN',
      launchDate: catalog?.LAUNCH_DATE || 'Unknown',
      isActive: !catalog?.DECAY_DATE,
      tle: {
        line1: tle.TLE_LINE1,
        line2: tle.TLE_LINE2,
        epoch: tle.EPOCH,
      },
      position: position || undefined,
      orbital: {
        period: elements.period,
        inclination: elements.inclination,
        apogee: apogee,
        perigee: perigee,
        eccentricity: elements.eccentricity,
      },
      orbitPath,
    });
  }
  
  return satellites;
}

/**
 * Search satellites by name or NORAD ID
 */
export async function searchSatellites(
  query: string,
  limit: number = 50
): Promise<Satellite[]> {
  try {
    const params = new URLSearchParams({
      q: query,
      limit: limit.toString(),
    });
    
    const response = await fetch(`${API_BASE_URL}/satellites/search?${params.toString()}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    
    if (!response.ok) {
      throw new Error(`Search failed: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Search failed:', error);
    throw error;
  }
}

// Export authentication state helpers
export function getIsAuthenticated(): boolean {
  return isAuthenticated;
}

export function getSessionCookie(): string | null {
  return sessionCookie;
}

export function setAuthenticated(value: boolean): void {
  isAuthenticated = value;
}

export function setSessionCookie(cookie: string | null): void {
  sessionCookie = cookie;
}
