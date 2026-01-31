/**
 * ORBITAL GUARDIAN - Satellite Data Hook
 * Manages satellite data fetching, propagation, and state
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Satellite, CollisionAlert, SatelliteFilters, DashboardStats, BoundingBox } from '../types/satellite';
import { classifyOrbit } from '../types/satellite';
import { parseTLE, propagateToTime, generateOrbitPath, extractOrbitalElements } from '../services/orbitalMechanics';
import { checkBackendHealth } from '../services/spaceTrackApi';
import { DEMO_TLE_DATA, DEMO_CATALOG, DEMO_ALERTS, DEMO_STATS, getDemoNotice } from '../services/demoData';
import * as satellite from 'satellite.js';

interface SatelliteDataState {
  satellites: Satellite[];
  filteredSatellites: Satellite[];
  alerts: CollisionAlert[];
  stats: DashboardStats;
  loading: boolean;
  error: string | null;
  isDemo: boolean;
  demoNotice: string | null;
  backendConnected: boolean;
  lastUpdated: Date | null;
}

interface UseSatelliteDataReturn extends SatelliteDataState {
  refreshData: () => Promise<void>;
  updatePositions: () => void;
  applyFilters: (filters: SatelliteFilters) => void;
  selectSatellite: (noradId: string) => Satellite | undefined;
  getSatellitesInArea: (box: BoundingBox) => Satellite[];
  filters: SatelliteFilters;
  setFilters: React.Dispatch<React.SetStateAction<SatelliteFilters>>;
}

const DEFAULT_FILTERS: SatelliteFilters = {
  searchQuery: '',
  orbitTypes: [],
  objectTypes: [],
  countryCodes: [],
  activeOnly: false,
  boundingBox: undefined,
};

export function useSatelliteData(): UseSatelliteDataReturn {
  const [satellites, setSatellites] = useState<Satellite[]>([]);
  const [alerts, setAlerts] = useState<CollisionAlert[]>([]);
  const [stats, setStats] = useState<DashboardStats>(DEMO_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(true);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);
  const [backendConnected, setBackendConnected] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [filters, setFilters] = useState<SatelliteFilters>(DEFAULT_FILTERS);
  const [satrecMap, setSatrecMap] = useState<Map<string, satellite.SatRec>>(new Map());

  // Process TLE data into satellites with computed positions
  const processTLEData = useCallback(() => {
    const processedSatellites: Satellite[] = [];
    const newSatrecMap = new Map<string, satellite.SatRec>();
    const now = new Date();

    for (const tle of DEMO_TLE_DATA) {
      const catalogEntry = DEMO_CATALOG.find(c => c.NORAD_CAT_ID === tle.NORAD_CAT_ID);
      const satrec = parseTLE(tle);

      if (!satrec) continue;

      newSatrecMap.set(tle.NORAD_CAT_ID, satrec);

      // Extract orbital elements
      const elements = extractOrbitalElements(satrec);

      // Compute current position
      const position = propagateToTime(satrec, now);

      // Determine orbit type
      const perigee = catalogEntry?.PERIGEE || 0;
      const apogee = catalogEntry?.APOGEE || 0;
      const orbitType = classifyOrbit(perigee, apogee);

      // Generate orbit path (fewer points for performance)
      const orbitPath = generateOrbitPath(satrec, elements.period, 90);

      processedSatellites.push({
        noradId: tle.NORAD_CAT_ID,
        name: tle.OBJECT_NAME,
        objectType: catalogEntry?.OBJECT_TYPE || 'UNKNOWN',
        orbitType,
        countryCode: catalogEntry?.COUNTRY_CODE || 'UNKNOWN',
        launchDate: catalogEntry?.LAUNCH_DATE || 'Unknown',
        isActive: !catalogEntry?.DECAY_DATE,
        tle: {
          line1: tle.TLE_LINE1,
          line2: tle.TLE_LINE2,
          epoch: tle.EPOCH,
        },
        position: position || undefined,
        orbital: {
          period: catalogEntry?.PERIOD || elements.period,
          inclination: catalogEntry?.INCLINATION || elements.inclination,
          apogee,
          perigee,
          eccentricity: elements.eccentricity,
        },
        orbitPath,
      });
    }

    setSatrecMap(newSatrecMap);
    return processedSatellites;
  }, []);

  // Initialize data
  const refreshData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Check backend availability
      const health = await checkBackendHealth();
      setBackendConnected(health.available);

      if (health.available && health.spaceTrackConnected) {
        // TODO: Fetch real data from backend
        // For now, fall back to demo data
        setIsDemo(true);
        setDemoNotice(getDemoNotice());
      } else {
        setIsDemo(true);
        setDemoNotice(getDemoNotice());
      }

      // Process demo TLE data with SGP4
      const processedSatellites = processTLEData();
      setSatellites(processedSatellites);
      setAlerts(DEMO_ALERTS);
      setStats({
        ...DEMO_STATS,
        lastUpdated: new Date(),
      });
      setLastUpdated(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load satellite data');
      setIsDemo(true);
      setDemoNotice(getDemoNotice());

      // Still load demo data on error
      const processedSatellites = processTLEData();
      setSatellites(processedSatellites);
      setAlerts(DEMO_ALERTS);
    } finally {
      setLoading(false);
    }
  }, [processTLEData]);

  // Update satellite positions (call periodically)
  const updatePositions = useCallback(() => {
    const now = new Date();

    setSatellites(prevSatellites =>
      prevSatellites.map(sat => {
        const satrec = satrecMap.get(sat.noradId);
        if (!satrec) return sat;

        const position = propagateToTime(satrec, now);
        return {
          ...sat,
          position: position || sat.position,
        };
      })
    );

    setLastUpdated(now);
  }, [satrecMap]);

  // Apply filters to satellites
  const applyFilters = useCallback((newFilters: SatelliteFilters) => {
    setFilters(newFilters);
  }, []);

  // Filtered satellites based on current filters
  const filteredSatellites = useMemo(() => {
    return satellites.filter(sat => {
      // Search query filter
      if (filters.searchQuery) {
        const query = filters.searchQuery.toLowerCase();
        const matchesName = sat.name.toLowerCase().includes(query);
        const matchesId = sat.noradId.includes(query);
        if (!matchesName && !matchesId) return false;
      }

      // Orbit type filter
      if (filters.orbitTypes.length > 0 && !filters.orbitTypes.includes(sat.orbitType)) {
        return false;
      }

      // Object type filter
      if (filters.objectTypes.length > 0 && !filters.objectTypes.includes(sat.objectType)) {
        return false;
      }

      // Country filter
      if (filters.countryCodes.length > 0 && !filters.countryCodes.includes(sat.countryCode)) {
        return false;
      }

      // Active only filter
      if (filters.activeOnly && !sat.isActive) {
        return false;
      }

      // Bounding box filter
      if (filters.boundingBox && sat.position) {
        const { north, south, east, west } = filters.boundingBox;
        const lat = sat.position.latitude;
        const lng = sat.position.longitude;

        if (lat > north || lat < south) return false;
        
        // Handle longitude wrapping
        if (west <= east) {
          if (lng < west || lng > east) return false;
        } else {
          if (lng < west && lng > east) return false;
        }
      }

      return true;
    });
  }, [satellites, filters]);

  // Get satellite by ID
  const selectSatellite = useCallback(
    (noradId: string): Satellite | undefined => {
      return satellites.find(sat => sat.noradId === noradId);
    },
    [satellites]
  );

  // Get satellites within a bounding box
  const getSatellitesInArea = useCallback(
    (box: BoundingBox): Satellite[] => {
      return satellites.filter(sat => {
        if (!sat.position) return false;

        const lat = sat.position.latitude;
        const lng = sat.position.longitude;

        if (lat > box.north || lat < box.south) return false;

        if (box.west <= box.east) {
          return lng >= box.west && lng <= box.east;
        } else {
          return lng >= box.west || lng <= box.east;
        }
      });
    },
    [satellites]
  );

  // Initial data load
  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Update positions every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      updatePositions();
    }, 5000);

    return () => clearInterval(interval);
  }, [updatePositions]);

  return {
    satellites,
    filteredSatellites,
    alerts,
    stats,
    loading,
    error,
    isDemo,
    demoNotice,
    backendConnected,
    lastUpdated,
    refreshData,
    updatePositions,
    applyFilters,
    selectSatellite,
    getSatellitesInArea,
    filters,
    setFilters,
  };
}
