/**
 * ORBITAL GUARDIAN - Orbital Mechanics Service
 * Uses satellite.js (SGP4/SDP4) for orbit propagation
 * Converts ECI coordinates to geodetic (lat/lon/alt)
 */

import * as satellite from 'satellite.js';
import type { Satellite, SatellitePosition, TLEData, CollisionAlert, RiskLevel } from '../types/satellite';
import { classifyRisk } from '../types/satellite';

/**
 * Parse TLE strings and create a satellite record (satrec)
 */
export function parseTLE(tle: TLEData): satellite.SatRec | null {
  try {
    const satrec = satellite.twoline2satrec(tle.TLE_LINE1, tle.TLE_LINE2);
    return satrec;
  } catch (error) {
    console.error(`Failed to parse TLE for ${tle.NORAD_CAT_ID}:`, error);
    return null;
  }
}

/**
 * Propagate satellite position to a given time using SGP4
 */
export function propagateToTime(
  satrec: satellite.SatRec,
  time: Date
): SatellitePosition | null {
  try {
    // Propagate to the given time
    const positionAndVelocity = satellite.propagate(satrec, time);
    
    if (!positionAndVelocity || 
        !positionAndVelocity.position || 
        typeof positionAndVelocity.position === 'boolean') {
      return null;
    }
    
    const positionEci = positionAndVelocity.position as satellite.EciVec3<number>;
    const velocityEci = positionAndVelocity.velocity as satellite.EciVec3<number> | null;
    
    // Get GMST for coordinate conversion
    const gmst = satellite.gstime(time);
    
    // Convert ECI to geodetic coordinates
    const positionGd = satellite.eciToGeodetic(positionEci, gmst);
    
    // Calculate velocity magnitude in km/s
    const velocityMagnitude = velocityEci 
      ? Math.sqrt(velocityEci.x ** 2 + velocityEci.y ** 2 + velocityEci.z ** 2)
      : 0;
    
    return {
      latitude: satellite.degreesLat(positionGd.latitude),
      longitude: satellite.degreesLong(positionGd.longitude),
      altitude: positionGd.height, // Already in km
      velocity: velocityMagnitude,
      timestamp: time,
    };
  } catch (error) {
    console.error('Propagation error:', error);
    return null;
  }
}

/**
 * Generate orbit path points for visualization
 * Propagates over one orbital period
 */
export function generateOrbitPath(
  satrec: satellite.SatRec,
  periodMinutes: number,
  numPoints: number = 180
): Array<{ lat: number; lng: number; alt: number }> {
  const path: Array<{ lat: number; lng: number; alt: number }> = [];
  const now = new Date();
  const periodMs = periodMinutes * 60 * 1000;
  const stepMs = periodMs / numPoints;
  
  for (let i = 0; i < numPoints; i++) {
    const time = new Date(now.getTime() + i * stepMs);
    const position = propagateToTime(satrec, time);
    
    if (position) {
      path.push({
        lat: position.latitude,
        lng: position.longitude,
        alt: position.altitude,
      });
    }
  }
  
  return path;
}

/**
 * Calculate distance between two satellites at a given time
 * Returns distance in meters
 */
export function calculateDistance(
  satrecA: satellite.SatRec,
  satrecB: satellite.SatRec,
  time: Date
): number | null {
  try {
    const posA = satellite.propagate(satrecA, time);
    const posB = satellite.propagate(satrecB, time);
    
    if (!posA || !posB ||
        !posA.position || !posB.position || 
        typeof posA.position === 'boolean' || 
        typeof posB.position === 'boolean') {
      return null;
    }
    
    const pA = posA.position as satellite.EciVec3<number>;
    const pB = posB.position as satellite.EciVec3<number>;
    
    // Calculate Euclidean distance in ECI coordinates (km)
    const distanceKm = Math.sqrt(
      (pA.x - pB.x) ** 2 +
      (pA.y - pB.y) ** 2 +
      (pA.z - pB.z) ** 2
    );
    
    // Convert to meters
    return distanceKm * 1000;
  } catch {
    return null;
  }
}

/**
 * Calculate relative velocity between two objects
 */
export function calculateRelativeVelocity(
  satrecA: satellite.SatRec,
  satrecB: satellite.SatRec,
  time: Date
): number | null {
  try {
    const posA = satellite.propagate(satrecA, time);
    const posB = satellite.propagate(satrecB, time);
    
    if (!posA || !posB ||
        !posA.velocity || !posB.velocity ||
        typeof posA.velocity === 'boolean' ||
        typeof posB.velocity === 'boolean') {
      return null;
    }
    
    const vA = posA.velocity as satellite.EciVec3<number>;
    const vB = posB.velocity as satellite.EciVec3<number>;
    
    // Relative velocity magnitude
    return Math.sqrt(
      (vA.x - vB.x) ** 2 +
      (vA.y - vB.y) ** 2 +
      (vA.z - vB.z) ** 2
    );
  } catch {
    return null;
  }
}

/**
 * Find closest approach between two objects over a time window
 * Uses iterative refinement for accuracy
 */
export function findClosestApproach(
  satrecA: satellite.SatRec,
  satrecB: satellite.SatRec,
  startTime: Date,
  hoursAhead: number = 24,
  initialStepMinutes: number = 10
): { time: Date; distance: number } | null {
  let minDistance = Infinity;
  let closestTime = startTime;
  
  const endTime = new Date(startTime.getTime() + hoursAhead * 60 * 60 * 1000);
  const stepMs = initialStepMinutes * 60 * 1000;
  
  // Coarse search
  for (let t = startTime.getTime(); t < endTime.getTime(); t += stepMs) {
    const time = new Date(t);
    const distance = calculateDistance(satrecA, satrecB, time);
    
    if (distance !== null && distance < minDistance) {
      minDistance = distance;
      closestTime = time;
    }
  }
  
  // Fine search around the minimum (±step/2 with 1-minute resolution)
  const fineStart = new Date(closestTime.getTime() - stepMs / 2);
  const fineEnd = new Date(closestTime.getTime() + stepMs / 2);
  const fineStepMs = 60 * 1000; // 1 minute
  
  for (let t = fineStart.getTime(); t < fineEnd.getTime(); t += fineStepMs) {
    const time = new Date(t);
    const distance = calculateDistance(satrecA, satrecB, time);
    
    if (distance !== null && distance < minDistance) {
      minDistance = distance;
      closestTime = time;
    }
  }
  
  if (minDistance === Infinity) {
    return null;
  }
  
  return {
    time: closestTime,
    distance: minDistance,
  };
}

/**
 * Detect potential collisions between a list of satellites
 * Uses distance threshold filtering
 */
export function detectCollisions(
  satellites: Array<{ sat: Satellite; satrec: satellite.SatRec }>,
  thresholdKm: number = 50, // 50 km threshold for initial screening
  hoursAhead: number = 24
): CollisionAlert[] {
  const alerts: CollisionAlert[] = [];
  const now = new Date();
  
  // Pairwise comparison (O(n²) - for production, use spatial indexing)
  for (let i = 0; i < satellites.length; i++) {
    for (let j = i + 1; j < satellites.length; j++) {
      const satA = satellites[i];
      const satB = satellites[j];
      
      // Find closest approach
      const approach = findClosestApproach(
        satA.satrec,
        satB.satrec,
        now,
        hoursAhead,
        30 // 30-minute initial step for efficiency
      );
      
      if (approach && approach.distance < thresholdKm * 1000) {
        // Get relative velocity at closest approach
        const relVel = calculateRelativeVelocity(
          satA.satrec,
          satB.satrec,
          approach.time
        );
        
        // Get approach location
        const posA = propagateToTime(satA.satrec, approach.time);
        
        const riskLevel: RiskLevel = classifyRisk(approach.distance);
        
        // Estimate collision probability (simplified model)
        // Real probability requires covariance data from Space-Track CDM
        const probability = estimateCollisionProbability(approach.distance);
        
        alerts.push({
          id: `${satA.sat.noradId}-${satB.sat.noradId}-${approach.time.getTime()}`,
          objectA: {
            noradId: satA.sat.noradId,
            name: satA.sat.name,
            type: satA.sat.objectType,
          },
          objectB: {
            noradId: satB.sat.noradId,
            name: satB.sat.name,
            type: satB.sat.objectType,
          },
          estimatedMissDistance: approach.distance,
          timeToClosestApproach: approach.time,
          relativeVelocity: relVel || 0,
          riskLevel,
          probability,
          isEstimated: true, // We don't have covariance data
          approachLocation: posA ? {
            latitude: posA.latitude,
            longitude: posA.longitude,
            altitude: posA.altitude,
          } : undefined,
          createdAt: now,
        });
      }
    }
  }
  
  // Sort by risk level and time
  alerts.sort((a, b) => {
    const riskOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
    if (riskOrder[a.riskLevel] !== riskOrder[b.riskLevel]) {
      return riskOrder[a.riskLevel] - riskOrder[b.riskLevel];
    }
    return a.timeToClosestApproach.getTime() - b.timeToClosestApproach.getTime();
  });
  
  return alerts;
}

/**
 * Estimate collision probability based on miss distance
 * This is a simplified model - real probability requires covariance data
 * Based on NASA/ESA conjunction assessment guidelines
 */
function estimateCollisionProbability(missDistanceMeters: number): number {
  // Simplified exponential decay model
  // Assumes combined object size ~10m and position uncertainty ~100m
  const combinedSize = 10; // meters
  const uncertainty = 100; // meters (1-sigma)
  
  // Pc ≈ (A / 2πσ²) * exp(-d²/2σ²) where A is combined cross-section
  const crossSection = Math.PI * (combinedSize / 2) ** 2;
  const probability = (crossSection / (2 * Math.PI * uncertainty ** 2)) * 
    Math.exp(-(missDistanceMeters ** 2) / (2 * uncertainty ** 2));
  
  return Math.min(probability, 1.0);
}

/**
 * Check if a satellite position is within a bounding box
 */
export function isInBoundingBox(
  lat: number,
  lng: number,
  box: { north: number; south: number; east: number; west: number }
): boolean {
  const inLat = lat <= box.north && lat >= box.south;
  
  // Handle longitude wrapping
  let inLng: boolean;
  if (box.west <= box.east) {
    inLng = lng >= box.west && lng <= box.east;
  } else {
    // Box crosses the antimeridian
    inLng = lng >= box.west || lng <= box.east;
  }
  
  return inLat && inLng;
}

/**
 * Extract orbital elements from TLE
 */
export function extractOrbitalElements(satrec: satellite.SatRec): {
  inclination: number;
  eccentricity: number;
  period: number;
} {
  // Inclination in degrees
  const inclination = satrec.inclo * (180 / Math.PI);
  
  // Eccentricity (already dimensionless)
  const eccentricity = satrec.ecco;
  
  // Calculate period from mean motion (revs/day)
  const meanMotionRevsPerDay = satrec.no * (1440 / (2 * Math.PI)); // Convert from rad/min
  const period = 1440 / meanMotionRevsPerDay; // minutes
  
  return {
    inclination,
    eccentricity,
    period,
  };
}
