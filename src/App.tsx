/**
 * ORBITAL GUARDIAN - Main Application
 * Real-Time Satellite Collision Risk Dashboard
 * 
 * This application uses:
 * - Space-Track.org API for satellite catalog and TLE data
 * - SGP4 orbital propagation via satellite.js
 * - Leaflet for map visualization
 * - React + TypeScript + Tailwind CSS
 * 
 * Architecture:
 * - Frontend: React dashboard with real-time position updates
 * - Backend (separate): Python FastAPI for Space-Track authentication
 * - Orbital mechanics computed client-side using SGP4
 */

import { useState, useCallback } from 'react';
import { useSatelliteData } from './hooks/useSatelliteData';
import { StatsHeader } from './components/StatsHeader';
import { SatellitePanel } from './components/SatellitePanel';
import { Globe } from './components/Globe';
import { AlertsPanel } from './components/AlertsPanel';
import type { BoundingBox, CollisionAlert } from './types/satellite';
import { Eye, EyeOff, MapPin, Route } from 'lucide-react';
import { cn } from './utils/cn';

export function App() {
  // Satellite data hook
  const {
    filteredSatellites,
    alerts,
    stats,
    loading,
    error,
    isDemo,
    backendConnected,
    lastUpdated,
    refreshData,
    filters,
    setFilters,
  } = useSatelliteData();

  // UI state
  const [selectedSatelliteId, setSelectedSatelliteId] = useState<string | null>(null);
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);
  const [showOrbitPaths, setShowOrbitPaths] = useState(false);
  const [showDebris, setShowDebris] = useState(true);
  const [leftPanelCollapsed, setLeftPanelCollapsed] = useState(false);
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false);

  // Handle area selection on map
  const handleAreaSelect = useCallback((box: BoundingBox) => {
    // Check if it's essentially a "clear" (full world bounds)
    const isFullWorld = 
      box.north >= 85 && 
      box.south <= -85 && 
      (box.east >= 175 || box.west <= -175);

    if (isFullWorld) {
      setFilters(prev => ({ ...prev, boundingBox: undefined }));
    } else {
      setFilters(prev => ({ ...prev, boundingBox: box }));
    }
  }, [setFilters]);

  // Handle alert selection
  const handleAlertSelect = useCallback((alert: CollisionAlert) => {
    setSelectedAlertId(alert.id);
    // Could also center map on alert location
  }, []);

  // Handle satellite selection
  const handleSatelliteSelect = useCallback((noradId: string | null) => {
    setSelectedSatelliteId(noradId);
  }, []);

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 overflow-hidden">
      {/* Header with Stats */}
      <StatsHeader
        stats={stats}
        isDemo={isDemo}
        backendConnected={backendConnected}
        lastUpdated={lastUpdated}
        loading={loading}
        onRefresh={refreshData}
      />

      {/* Error Banner */}
      {error && (
        <div className="bg-red-500/20 border-b border-red-500/50 px-4 py-2 text-red-400 text-sm font-mono">
          ⚠️ {error}
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Satellite List */}
        <div
          className={cn(
            'transition-all duration-300 flex-shrink-0 overflow-hidden',
            leftPanelCollapsed ? 'w-0' : 'w-80'
          )}
        >
          <SatellitePanel
            satellites={filteredSatellites}
            filters={filters}
            onFiltersChange={setFilters}
            selectedSatelliteId={selectedSatelliteId}
            onSatelliteSelect={handleSatelliteSelect}
            loading={loading}
          />
        </div>

        {/* Panel Toggle - Left */}
        <button
          onClick={() => setLeftPanelCollapsed(!leftPanelCollapsed)}
          className="w-6 bg-slate-800 hover:bg-slate-700 border-x border-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
        >
          {leftPanelCollapsed ? '›' : '‹'}
        </button>

        {/* Center - Map/Globe */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Map Controls */}
          <div className="bg-slate-800/80 border-b border-slate-700 px-4 py-2 flex items-center gap-4">
            {/* Toggle Orbit Paths */}
            <button
              onClick={() => setShowOrbitPaths(!showOrbitPaths)}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded text-xs font-mono border transition-colors',
                showOrbitPaths
                  ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400'
                  : 'border-slate-600 text-slate-400 hover:border-slate-500'
              )}
            >
              <Route className="w-3 h-3" />
              ORBIT PATHS
            </button>

            {/* Toggle Debris */}
            <button
              onClick={() => setShowDebris(!showDebris)}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded text-xs font-mono border transition-colors',
                showDebris
                  ? 'bg-red-500/20 border-red-500 text-red-400'
                  : 'border-slate-600 text-slate-400 hover:border-slate-500'
              )}
            >
              {showDebris ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              DEBRIS
            </button>

            {/* Selected Area Indicator */}
            {filters.boundingBox && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/20 border border-green-500/50 rounded text-green-400 text-xs font-mono">
                <MapPin className="w-3 h-3" />
                AREA SELECTED
                <button
                  onClick={() => setFilters(prev => ({ ...prev, boundingBox: undefined }))}
                  className="ml-1 text-slate-400 hover:text-white"
                >
                  ×
                </button>
              </div>
            )}

            {/* Satellite Count */}
            <div className="ml-auto text-xs text-slate-400 font-mono">
              Displaying {filteredSatellites.length} objects
            </div>
          </div>

          {/* Globe/Map */}
          <div className="flex-1 relative">
            <Globe
              satellites={filteredSatellites}
              alerts={alerts}
              selectedSatelliteId={selectedSatelliteId}
              onSatelliteSelect={handleSatelliteSelect}
              onAreaSelect={handleAreaSelect}
              showOrbitPaths={showOrbitPaths}
              showDebris={showDebris}
            />
          </div>
        </div>

        {/* Panel Toggle - Right */}
        <button
          onClick={() => setRightPanelCollapsed(!rightPanelCollapsed)}
          className="w-6 bg-slate-800 hover:bg-slate-700 border-x border-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
        >
          {rightPanelCollapsed ? '‹' : '›'}
        </button>

        {/* Right Panel - Alerts */}
        <div
          className={cn(
            'transition-all duration-300 flex-shrink-0 overflow-hidden',
            rightPanelCollapsed ? 'w-0' : 'w-80'
          )}
        >
          <AlertsPanel
            alerts={alerts}
            onAlertSelect={handleAlertSelect}
            selectedAlertId={selectedAlertId}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="bg-slate-900 border-t border-slate-700 px-4 py-2 flex items-center justify-between text-xs text-slate-500 font-mono">
        <div className="flex items-center gap-4">
          <span>ORBITAL GUARDIAN v1.0.0</span>
          <span>|</span>
          <span>SGP4 Propagation: satellite.js</span>
          <span>|</span>
          <span>Data Source: {isDemo ? 'Demo TLE Cache' : 'Space-Track.org'}</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-slate-600">
            For educational purposes. Not for operational use without official CDM data.
          </span>
        </div>
      </div>
    </div>
  );
}
