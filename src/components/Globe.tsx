/**
 * ORBITAL GUARDIAN - Globe/Map Visualization Component
 * Renders satellite positions and orbit paths on a Leaflet map
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Satellite, CollisionAlert, BoundingBox } from '../types/satellite';

interface GlobeProps {
  satellites: Satellite[];
  alerts: CollisionAlert[];
  selectedSatelliteId: string | null;
  onSatelliteSelect: (noradId: string) => void;
  onAreaSelect: (box: BoundingBox) => void;
  showOrbitPaths: boolean;
  showDebris: boolean;
}

// Satellite marker colors by type
const MARKER_COLORS = {
  PAYLOAD: '#00FF88',      // Green for active satellites
  DEBRIS: '#FF4444',       // Red for debris
  'ROCKET BODY': '#FF8800', // Orange for rocket bodies
  UNKNOWN: '#888888',       // Gray for unknown
};

// Risk level colors for alert markers
const RISK_COLORS = {
  CRITICAL: '#FF0000',
  HIGH: '#FF6600',
  MEDIUM: '#FFCC00',
  LOW: '#00CCFF',
};

export function Globe({
  satellites,
  alerts,
  selectedSatelliteId,
  onSatelliteSelect,
  onAreaSelect,
  showOrbitPaths,
  showDebris,
}: GlobeProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<Map<string, L.CircleMarker>>(new Map());
  const orbitPathsRef = useRef<Map<string, L.Polyline>>(new Map());
  const alertMarkersRef = useRef<L.CircleMarker[]>([]);
  const selectionRectRef = useRef<L.Rectangle | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState<L.LatLng | null>(null);

  // Initialize map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Create dark-themed map
    const map = L.map(containerRef.current, {
      center: [20, 0],
      zoom: 2,
      minZoom: 1,
      maxZoom: 10,
      worldCopyJump: true,
      preferCanvas: true,
    });

    // Dark satellite imagery tiles (free, no API key required)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    // Add terminator line (day/night boundary) would go here in production

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Handle area selection
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleMouseDown = (e: L.LeafletMouseEvent) => {
      if (e.originalEvent.shiftKey) {
        setIsSelecting(true);
        setSelectionStart(e.latlng);
        map.dragging.disable();
      }
    };

    const handleMouseMove = (e: L.LeafletMouseEvent) => {
      if (!isSelecting || !selectionStart) return;

      if (selectionRectRef.current) {
        map.removeLayer(selectionRectRef.current);
      }

      const bounds = L.latLngBounds(selectionStart, e.latlng);
      selectionRectRef.current = L.rectangle(bounds, {
        color: '#00FFFF',
        weight: 2,
        fillOpacity: 0.1,
        dashArray: '5, 5',
      }).addTo(map);
    };

    const handleMouseUp = (e: L.LeafletMouseEvent) => {
      if (!isSelecting || !selectionStart) return;

      setIsSelecting(false);
      map.dragging.enable();

      const bounds = L.latLngBounds(selectionStart, e.latlng);
      
      onAreaSelect({
        north: bounds.getNorth(),
        south: bounds.getSouth(),
        east: bounds.getEast(),
        west: bounds.getWest(),
      });

      setSelectionStart(null);
    };

    map.on('mousedown', handleMouseDown);
    map.on('mousemove', handleMouseMove);
    map.on('mouseup', handleMouseUp);

    return () => {
      map.off('mousedown', handleMouseDown);
      map.off('mousemove', handleMouseMove);
      map.off('mouseup', handleMouseUp);
    };
  }, [isSelecting, selectionStart, onAreaSelect]);

  // Update satellite markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Filter satellites based on debris toggle
    const visibleSatellites = satellites.filter(sat => {
      if (!showDebris && (sat.objectType === 'DEBRIS' || sat.objectType === 'ROCKET BODY')) {
        return false;
      }
      return sat.position !== undefined;
    });

    // Remove old markers that are no longer in the data
    const currentIds = new Set(visibleSatellites.map(s => s.noradId));
    markersRef.current.forEach((marker, id) => {
      if (!currentIds.has(id)) {
        map.removeLayer(marker);
        markersRef.current.delete(id);
      }
    });

    // Remove old orbit paths
    orbitPathsRef.current.forEach((path, id) => {
      if (!currentIds.has(id) || !showOrbitPaths) {
        map.removeLayer(path);
        orbitPathsRef.current.delete(id);
      }
    });

    // Update or create markers
    visibleSatellites.forEach(sat => {
      if (!sat.position) return;

      const color = MARKER_COLORS[sat.objectType] || MARKER_COLORS.UNKNOWN;
      const isSelected = sat.noradId === selectedSatelliteId;
      const radius = isSelected ? 8 : sat.objectType === 'DEBRIS' ? 3 : 5;

      let marker = markersRef.current.get(sat.noradId);

      if (marker) {
        // Update existing marker position
        marker.setLatLng([sat.position.latitude, sat.position.longitude]);
        marker.setStyle({
          radius,
          fillColor: color,
          color: isSelected ? '#FFFFFF' : color,
          weight: isSelected ? 3 : 1,
        });
      } else {
        // Create new marker
        marker = L.circleMarker([sat.position.latitude, sat.position.longitude], {
          radius,
          fillColor: color,
          color: isSelected ? '#FFFFFF' : color,
          weight: isSelected ? 3 : 1,
          opacity: 1,
          fillOpacity: 0.8,
        }).addTo(map);

        // Add popup
        marker.bindPopup(`
          <div style="font-family: monospace; background: #1a1a2e; color: #00ff88; padding: 8px; border-radius: 4px; min-width: 200px;">
            <div style="font-weight: bold; font-size: 14px; margin-bottom: 8px;">${sat.name}</div>
            <div style="font-size: 12px; color: #888;">NORAD ID: ${sat.noradId}</div>
            <div style="font-size: 12px; color: #888;">Type: ${sat.objectType}</div>
            <div style="font-size: 12px; color: #888;">Orbit: ${sat.orbitType}</div>
            <div style="font-size: 12px; color: #00ccff;">Alt: ${sat.position?.altitude.toFixed(1)} km</div>
            <div style="font-size: 12px; color: #00ccff;">Vel: ${sat.position?.velocity.toFixed(2)} km/s</div>
          </div>
        `, {
          className: 'satellite-popup',
        });

        marker.on('click', () => {
          onSatelliteSelect(sat.noradId);
        });

        markersRef.current.set(sat.noradId, marker);
      }

      // Draw orbit path for selected satellite or if showOrbitPaths is enabled
      if ((isSelected || showOrbitPaths) && sat.orbitPath && sat.orbitPath.length > 0) {
        let orbitPath = orbitPathsRef.current.get(sat.noradId);

        if (!orbitPath) {
          // Split path at antimeridian crossings
          const segments: L.LatLngExpression[][] = [];
          let currentSegment: L.LatLngExpression[] = [];

          for (let i = 0; i < sat.orbitPath.length; i++) {
            const point = sat.orbitPath[i];
            currentSegment.push([point.lat, point.lng]);

            // Check for antimeridian crossing
            if (i < sat.orbitPath.length - 1) {
              const nextPoint = sat.orbitPath[i + 1];
              if (Math.abs(point.lng - nextPoint.lng) > 180) {
                segments.push(currentSegment);
                currentSegment = [];
              }
            }
          }
          
          if (currentSegment.length > 0) {
            segments.push(currentSegment);
          }

          // Create polyline for each segment
          const polylines = segments.map(segment =>
            L.polyline(segment, {
              color: isSelected ? '#00FFFF' : color,
              weight: isSelected ? 2 : 1,
              opacity: isSelected ? 0.8 : 0.3,
              dashArray: isSelected ? undefined : '3, 6',
            })
          );

          // Group as a single layer group
          const group = L.layerGroup(polylines).addTo(map);
          orbitPathsRef.current.set(sat.noradId, group as unknown as L.Polyline);
        }
      }
    });
  }, [satellites, selectedSatelliteId, showOrbitPaths, showDebris, onSatelliteSelect]);

  // Update alert markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Remove old alert markers
    alertMarkersRef.current.forEach(marker => {
      map.removeLayer(marker);
    });
    alertMarkersRef.current = [];

    // Add new alert markers
    alerts.forEach(alert => {
      if (!alert.approachLocation) return;

      const color = RISK_COLORS[alert.riskLevel];

      const marker = L.circleMarker(
        [alert.approachLocation.latitude, alert.approachLocation.longitude],
        {
          radius: alert.riskLevel === 'CRITICAL' ? 15 : alert.riskLevel === 'HIGH' ? 12 : 10,
          fillColor: color,
          color: '#FFFFFF',
          weight: 2,
          opacity: 0.9,
          fillOpacity: 0.4,
        }
      ).addTo(map);

      // Pulsing animation for critical alerts
      if (alert.riskLevel === 'CRITICAL' || alert.riskLevel === 'HIGH') {
        const pulseMarker = L.circleMarker(
          [alert.approachLocation.latitude, alert.approachLocation.longitude],
          {
            radius: 20,
            fillColor: 'transparent',
            color,
            weight: 2,
            opacity: 0.5,
          }
        ).addTo(map);

        alertMarkersRef.current.push(pulseMarker as L.CircleMarker);
      }

      marker.bindPopup(`
        <div style="font-family: monospace; background: #1a1a2e; color: #ff4444; padding: 8px; border-radius: 4px; min-width: 220px;">
          <div style="font-weight: bold; font-size: 14px; margin-bottom: 8px; color: ${color};">
            ⚠️ ${alert.riskLevel} RISK CONJUNCTION
          </div>
          <div style="font-size: 12px; color: #fff;">${alert.objectA.name}</div>
          <div style="font-size: 12px; color: #888;">↕️</div>
          <div style="font-size: 12px; color: #fff;">${alert.objectB.name}</div>
          <hr style="border-color: #333; margin: 8px 0;" />
          <div style="font-size: 11px; color: #00ccff;">Miss Distance: ${alert.estimatedMissDistance.toFixed(0)} m</div>
          <div style="font-size: 11px; color: #00ccff;">Rel. Velocity: ${alert.relativeVelocity.toFixed(1)} km/s</div>
          <div style="font-size: 10px; color: #ff8800; margin-top: 4px;">
            ${alert.isEstimated ? '⚠️ ESTIMATED (no covariance data)' : 'Verified CDM data'}
          </div>
        </div>
      `, {
        className: 'alert-popup',
      });

      alertMarkersRef.current.push(marker);
    });
  }, [alerts]);

  // Clear area selection
  const clearSelection = useCallback(() => {
    if (selectionRectRef.current && mapRef.current) {
      mapRef.current.removeLayer(selectionRectRef.current);
      selectionRectRef.current = null;
    }
    onAreaSelect({ north: 90, south: -90, east: 180, west: -180 });
  }, [onAreaSelect]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full" />
      
      {/* Map controls overlay */}
      <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
        <button
          onClick={clearSelection}
          className="bg-slate-800/90 hover:bg-slate-700 text-cyan-400 px-3 py-2 rounded text-xs font-mono border border-slate-600 transition-colors"
          title="Clear area selection"
        >
          Clear Selection
        </button>
      </div>

      {/* Selection instructions */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-slate-900/80 text-slate-400 px-3 py-2 rounded text-xs font-mono border border-slate-700">
        <span className="text-cyan-400">SHIFT + Drag</span> to select area
      </div>

      {/* Legend */}
      <div className="absolute bottom-4 right-4 z-[1000] bg-slate-900/90 px-3 py-2 rounded text-xs font-mono border border-slate-700">
        <div className="text-slate-400 mb-2 font-semibold">LEGEND</div>
        <div className="flex items-center gap-2 mb-1">
          <span className="w-3 h-3 rounded-full bg-[#00FF88]" />
          <span className="text-slate-300">Active Satellite</span>
        </div>
        <div className="flex items-center gap-2 mb-1">
          <span className="w-3 h-3 rounded-full bg-[#FF4444]" />
          <span className="text-slate-300">Debris</span>
        </div>
        <div className="flex items-center gap-2 mb-1">
          <span className="w-3 h-3 rounded-full bg-[#FF8800]" />
          <span className="text-slate-300">Rocket Body</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#FFCC00] ring-2 ring-white/50" />
          <span className="text-slate-300">Conjunction Alert</span>
        </div>
      </div>

      {/* Custom styles for popups */}
      <style>{`
        .leaflet-popup-content-wrapper {
          background: transparent !important;
          box-shadow: none !important;
          padding: 0 !important;
        }
        .leaflet-popup-tip {
          background: #1a1a2e !important;
        }
        .leaflet-popup-content {
          margin: 0 !important;
        }
      `}</style>
    </div>
  );
}
