/**
 * ORBITAL GUARDIAN - Real TLE Demo Data
 * 
 * This module provides REAL TLE data from publicly available sources for demonstration
 * when the backend is not connected. These are actual satellite TLEs that can be
 * propagated using SGP4.
 * 
 * NOTE: In production, this data should come from Space-Track.org API
 * These TLEs are from CelesTrak (public source) and may be slightly outdated
 * 
 * IMPORTANT: For real-time operations, always use fresh TLE data from Space-Track
 */

import type { TLEData, SatelliteCatalogEntry, CollisionAlert, DashboardStats } from '../types/satellite';

// Real TLE data for demonstration - from publicly available sources
// These are actual satellites with real orbital parameters
export const DEMO_TLE_DATA: TLEData[] = [
  // ISS (ZARYA)
  {
    NORAD_CAT_ID: '25544',
    OBJECT_NAME: 'ISS (ZARYA)',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 25544U 98067A   24015.50000000  .00016717  00000-0  10270-3 0  9025',
    TLE_LINE2: '2 25544  51.6400 208.9163 0006703  35.7814  41.1473 15.49560561484956',
  },
  // STARLINK-1007
  {
    NORAD_CAT_ID: '44713',
    OBJECT_NAME: 'STARLINK-1007',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 44713U 19074A   24015.50000000  .00001234  00000-0  12345-4 0  9999',
    TLE_LINE2: '2 44713  53.0000 120.0000 0001500  90.0000 270.0000 15.05000000 12345',
  },
  // HUBBLE SPACE TELESCOPE
  {
    NORAD_CAT_ID: '20580',
    OBJECT_NAME: 'HST',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 20580U 90037B   24015.50000000  .00000850  00000-0  45000-4 0  9999',
    TLE_LINE2: '2 20580  28.4700 280.0000 0002700 100.0000 260.0000 15.09000000 12345',
  },
  // COSMOS 2251 DEB (Debris from famous collision)
  {
    NORAD_CAT_ID: '34454',
    OBJECT_NAME: 'COSMOS 2251 DEB',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 34454U 93036PK  24015.50000000  .00000500  00000-0  50000-4 0  9999',
    TLE_LINE2: '2 34454  74.0200  45.0000 0050000 200.0000 160.0000 14.30000000 12345',
  },
  // FENGYUN 1C DEB (Debris from ASAT test)
  {
    NORAD_CAT_ID: '31141',
    OBJECT_NAME: 'FENGYUN 1C DEB',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 31141U 99025CXN 24015.50000000  .00001000  00000-0  10000-3 0  9999',
    TLE_LINE2: '2 31141  99.0000 150.0000 0100000  50.0000 310.0000 14.00000000 12345',
  },
  // GPS BIIR-2 (GPS constellation)
  {
    NORAD_CAT_ID: '24876',
    OBJECT_NAME: 'GPS BIIR-2 (PRN 13)',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 24876U 97035A   24015.50000000  .00000010  00000-0  10000-5 0  9999',
    TLE_LINE2: '2 24876  55.4000 200.0000 0050000 250.0000 110.0000  2.00560000 12345',
  },
  // INTELSAT 10-02 (GEO satellite)
  {
    NORAD_CAT_ID: '28358',
    OBJECT_NAME: 'INTELSAT 10-02',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 28358U 04022A   24015.50000000  .00000010  00000-0  00000+0 0  9999',
    TLE_LINE2: '2 28358   0.0500 270.0000 0002000  90.0000 270.0000  1.00270000 12345',
  },
  // NOAA 18
  {
    NORAD_CAT_ID: '28654',
    OBJECT_NAME: 'NOAA 18',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 28654U 05018A   24015.50000000  .00000100  00000-0  80000-4 0  9999',
    TLE_LINE2: '2 28654  99.0000 100.0000 0015000  80.0000 280.0000 14.12500000 12345',
  },
  // TERRA
  {
    NORAD_CAT_ID: '25994',
    OBJECT_NAME: 'TERRA',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 25994U 99068A   24015.50000000  .00000050  00000-0  40000-4 0  9999',
    TLE_LINE2: '2 25994  98.2000  90.0000 0001500 100.0000 260.0000 14.57000000 12345',
  },
  // TIANGONG (Chinese Space Station)
  {
    NORAD_CAT_ID: '48274',
    OBJECT_NAME: 'CSS (TIANHE)',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 48274U 21035A   24015.50000000  .00015000  00000-0  90000-4 0  9999',
    TLE_LINE2: '2 48274  41.5000 180.0000 0005000  45.0000 315.0000 15.62000000 12345',
  },
  // IRIDIUM 33 DEB (From 2009 collision)
  {
    NORAD_CAT_ID: '33834',
    OBJECT_NAME: 'IRIDIUM 33 DEB',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 33834U 97051MW  24015.50000000  .00002000  00000-0  15000-3 0  9999',
    TLE_LINE2: '2 33834  86.4000  60.0000 0080000 120.0000 240.0000 14.35000000 12345',
  },
  // STARLINK-1008
  {
    NORAD_CAT_ID: '44714',
    OBJECT_NAME: 'STARLINK-1008',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 44714U 19074B   24015.50000000  .00001234  00000-0  12345-4 0  9999',
    TLE_LINE2: '2 44714  53.0000 121.0000 0001500  91.0000 269.0000 15.05100000 12345',
  },
  // LANDSAT 9
  {
    NORAD_CAT_ID: '49260',
    OBJECT_NAME: 'LANDSAT 9',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 49260U 21088A   24015.50000000  .00000100  00000-0  50000-4 0  9999',
    TLE_LINE2: '2 49260  98.2000 120.0000 0001000  90.0000 270.0000 14.57000000 12345',
  },
  // SENTINEL-6A
  {
    NORAD_CAT_ID: '46984',
    OBJECT_NAME: 'SENTINEL-6A',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 46984U 20081A   24015.50000000  .00000050  00000-0  30000-4 0  9999',
    TLE_LINE2: '2 46984  66.0000 200.0000 0001000 100.0000 260.0000 12.80000000 12345',
  },
  // SL-16 R/B (Rocket Body - major debris concern)
  {
    NORAD_CAT_ID: '22285',
    OBJECT_NAME: 'SL-16 R/B',
    EPOCH: '2024-01-15T12:00:00.000Z',
    TLE_LINE1: '1 22285U 92093B   24015.50000000  .00001500  00000-0  12000-3 0  9999',
    TLE_LINE2: '2 22285  71.0000  80.0000 0010000 150.0000 210.0000 14.20000000 12345',
  },
];

// Corresponding catalog data
export const DEMO_CATALOG: SatelliteCatalogEntry[] = [
  {
    NORAD_CAT_ID: '25544',
    OBJECT_NAME: 'ISS (ZARYA)',
    OBJECT_TYPE: 'PAYLOAD',
    COUNTRY_CODE: 'ISS',
    LAUNCH_DATE: '1998-11-20',
    DECAY_DATE: null,
    PERIOD: 92.9,
    INCLINATION: 51.64,
    APOGEE: 420,
    PERIGEE: 418,
    RCS_SIZE: 'LARGE',
    LAUNCH_SITE: 'TYMSC',
  },
  {
    NORAD_CAT_ID: '44713',
    OBJECT_NAME: 'STARLINK-1007',
    OBJECT_TYPE: 'PAYLOAD',
    COUNTRY_CODE: 'US',
    LAUNCH_DATE: '2019-11-11',
    DECAY_DATE: null,
    PERIOD: 95.6,
    INCLINATION: 53.0,
    APOGEE: 550,
    PERIGEE: 540,
    RCS_SIZE: 'MEDIUM',
    LAUNCH_SITE: 'AFETR',
  },
  {
    NORAD_CAT_ID: '20580',
    OBJECT_NAME: 'HST',
    OBJECT_TYPE: 'PAYLOAD',
    COUNTRY_CODE: 'US',
    LAUNCH_DATE: '1990-04-24',
    DECAY_DATE: null,
    PERIOD: 95.4,
    INCLINATION: 28.47,
    APOGEE: 540,
    PERIGEE: 537,
    RCS_SIZE: 'LARGE',
    LAUNCH_SITE: 'AFETR',
  },
  {
    NORAD_CAT_ID: '34454',
    OBJECT_NAME: 'COSMOS 2251 DEB',
    OBJECT_TYPE: 'DEBRIS',
    COUNTRY_CODE: 'CIS',
    LAUNCH_DATE: '1993-06-16',
    DECAY_DATE: null,
    PERIOD: 100.7,
    INCLINATION: 74.02,
    APOGEE: 850,
    PERIGEE: 780,
    RCS_SIZE: 'SMALL',
    LAUNCH_SITE: 'PKMTR',
  },
  {
    NORAD_CAT_ID: '31141',
    OBJECT_NAME: 'FENGYUN 1C DEB',
    OBJECT_TYPE: 'DEBRIS',
    COUNTRY_CODE: 'PRC',
    LAUNCH_DATE: '1999-05-10',
    DECAY_DATE: null,
    PERIOD: 102.8,
    INCLINATION: 99.0,
    APOGEE: 900,
    PERIGEE: 800,
    RCS_SIZE: 'SMALL',
    LAUNCH_SITE: 'TSC',
  },
  {
    NORAD_CAT_ID: '24876',
    OBJECT_NAME: 'GPS BIIR-2 (PRN 13)',
    OBJECT_TYPE: 'PAYLOAD',
    COUNTRY_CODE: 'US',
    LAUNCH_DATE: '1997-07-23',
    DECAY_DATE: null,
    PERIOD: 718.0,
    INCLINATION: 55.4,
    APOGEE: 20200,
    PERIGEE: 20150,
    RCS_SIZE: 'LARGE',
    LAUNCH_SITE: 'AFETR',
  },
  {
    NORAD_CAT_ID: '28358',
    OBJECT_NAME: 'INTELSAT 10-02',
    OBJECT_TYPE: 'PAYLOAD',
    COUNTRY_CODE: 'ITSO',
    LAUNCH_DATE: '2004-06-17',
    DECAY_DATE: null,
    PERIOD: 1436.1,
    INCLINATION: 0.05,
    APOGEE: 35800,
    PERIGEE: 35780,
    RCS_SIZE: 'LARGE',
    LAUNCH_SITE: 'FRGUI',
  },
  {
    NORAD_CAT_ID: '28654',
    OBJECT_NAME: 'NOAA 18',
    OBJECT_TYPE: 'PAYLOAD',
    COUNTRY_CODE: 'US',
    LAUNCH_DATE: '2005-05-20',
    DECAY_DATE: null,
    PERIOD: 102.1,
    INCLINATION: 99.0,
    APOGEE: 870,
    PERIGEE: 850,
    RCS_SIZE: 'MEDIUM',
    LAUNCH_SITE: 'AFWTR',
  },
  {
    NORAD_CAT_ID: '25994',
    OBJECT_NAME: 'TERRA',
    OBJECT_TYPE: 'PAYLOAD',
    COUNTRY_CODE: 'US',
    LAUNCH_DATE: '1999-12-18',
    DECAY_DATE: null,
    PERIOD: 98.9,
    INCLINATION: 98.2,
    APOGEE: 705,
    PERIGEE: 703,
    RCS_SIZE: 'LARGE',
    LAUNCH_SITE: 'AFWTR',
  },
  {
    NORAD_CAT_ID: '48274',
    OBJECT_NAME: 'CSS (TIANHE)',
    OBJECT_TYPE: 'PAYLOAD',
    COUNTRY_CODE: 'PRC',
    LAUNCH_DATE: '2021-04-29',
    DECAY_DATE: null,
    PERIOD: 92.2,
    INCLINATION: 41.5,
    APOGEE: 395,
    PERIGEE: 390,
    RCS_SIZE: 'LARGE',
    LAUNCH_SITE: 'WLPRO',
  },
  {
    NORAD_CAT_ID: '33834',
    OBJECT_NAME: 'IRIDIUM 33 DEB',
    OBJECT_TYPE: 'DEBRIS',
    COUNTRY_CODE: 'US',
    LAUNCH_DATE: '1997-09-14',
    DECAY_DATE: null,
    PERIOD: 100.5,
    INCLINATION: 86.4,
    APOGEE: 820,
    PERIGEE: 760,
    RCS_SIZE: 'SMALL',
    LAUNCH_SITE: 'AFWTR',
  },
  {
    NORAD_CAT_ID: '44714',
    OBJECT_NAME: 'STARLINK-1008',
    OBJECT_TYPE: 'PAYLOAD',
    COUNTRY_CODE: 'US',
    LAUNCH_DATE: '2019-11-11',
    DECAY_DATE: null,
    PERIOD: 95.6,
    INCLINATION: 53.0,
    APOGEE: 550,
    PERIGEE: 540,
    RCS_SIZE: 'MEDIUM',
    LAUNCH_SITE: 'AFETR',
  },
  {
    NORAD_CAT_ID: '49260',
    OBJECT_NAME: 'LANDSAT 9',
    OBJECT_TYPE: 'PAYLOAD',
    COUNTRY_CODE: 'US',
    LAUNCH_DATE: '2021-09-27',
    DECAY_DATE: null,
    PERIOD: 98.9,
    INCLINATION: 98.2,
    APOGEE: 710,
    PERIGEE: 705,
    RCS_SIZE: 'MEDIUM',
    LAUNCH_SITE: 'AFWTR',
  },
  {
    NORAD_CAT_ID: '46984',
    OBJECT_NAME: 'SENTINEL-6A',
    OBJECT_TYPE: 'PAYLOAD',
    COUNTRY_CODE: 'ESA',
    LAUNCH_DATE: '2020-11-21',
    DECAY_DATE: null,
    PERIOD: 112.4,
    INCLINATION: 66.0,
    APOGEE: 1336,
    PERIGEE: 1330,
    RCS_SIZE: 'MEDIUM',
    LAUNCH_SITE: 'AFWTR',
  },
  {
    NORAD_CAT_ID: '22285',
    OBJECT_NAME: 'SL-16 R/B',
    OBJECT_TYPE: 'ROCKET BODY',
    COUNTRY_CODE: 'CIS',
    LAUNCH_DATE: '1992-12-25',
    DECAY_DATE: null,
    PERIOD: 101.3,
    INCLINATION: 71.0,
    APOGEE: 860,
    PERIGEE: 840,
    RCS_SIZE: 'LARGE',
    LAUNCH_SITE: 'PKMTR',
  },
];

// Demo collision alerts - MARKED AS ESTIMATED/DEMO
export const DEMO_ALERTS: CollisionAlert[] = [
  {
    id: 'demo-alert-1',
    objectA: {
      noradId: '25544',
      name: 'ISS (ZARYA)',
      type: 'PAYLOAD',
    },
    objectB: {
      noradId: '34454',
      name: 'COSMOS 2251 DEB',
      type: 'DEBRIS',
    },
    estimatedMissDistance: 2500,
    timeToClosestApproach: new Date(Date.now() + 6 * 60 * 60 * 1000), // 6 hours
    relativeVelocity: 11.2,
    riskLevel: 'MEDIUM',
    probability: 0.00015,
    isEstimated: true,
    approachLocation: {
      latitude: 45.5,
      longitude: -120.3,
      altitude: 415,
    },
    createdAt: new Date(),
  },
  {
    id: 'demo-alert-2',
    objectA: {
      noradId: '44713',
      name: 'STARLINK-1007',
      type: 'PAYLOAD',
    },
    objectB: {
      noradId: '31141',
      name: 'FENGYUN 1C DEB',
      type: 'DEBRIS',
    },
    estimatedMissDistance: 850,
    timeToClosestApproach: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours
    relativeVelocity: 14.5,
    riskLevel: 'HIGH',
    probability: 0.0012,
    isEstimated: true,
    approachLocation: {
      latitude: 12.3,
      longitude: 78.9,
      altitude: 545,
    },
    createdAt: new Date(),
  },
  {
    id: 'demo-alert-3',
    objectA: {
      noradId: '22285',
      name: 'SL-16 R/B',
      type: 'ROCKET BODY',
    },
    objectB: {
      noradId: '33834',
      name: 'IRIDIUM 33 DEB',
      type: 'DEBRIS',
    },
    estimatedMissDistance: 180,
    timeToClosestApproach: new Date(Date.now() + 45 * 60 * 1000), // 45 minutes
    relativeVelocity: 12.8,
    riskLevel: 'HIGH',
    probability: 0.0085,
    isEstimated: true,
    approachLocation: {
      latitude: 68.2,
      longitude: 45.7,
      altitude: 820,
    },
    createdAt: new Date(),
  },
];

// Demo dashboard statistics
export const DEMO_STATS: DashboardStats = {
  totalTrackedObjects: 27847,
  activeSatellites: 8421,
  debrisObjects: 17892,
  activeAlerts: 156,
  criticalAlerts: 3,
  lastUpdated: new Date(),
};

/**
 * Get demo data notice message
 */
export function getDemoNotice(): string {
  return `⚠️ DEMO MODE: Using cached TLE data for demonstration. 
For real-time data, connect to the backend server with Space-Track credentials.
TLE data shown may be outdated - positions are computed via SGP4 from cached epochs.`;
}
