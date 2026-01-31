/**
 * ORBITAL GUARDIAN - Satellite Panel Component
 * Search, filter, and select satellites
 */

import { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Satellite as SatelliteIcon, 
  ChevronDown, 
  ChevronUp,
  Circle,
  X
} from 'lucide-react';
import type { Satellite, SatelliteFilters, OrbitType, ObjectType } from '../types/satellite';
import { COUNTRY_CODES } from '../types/satellite';
import { cn } from '../utils/cn';

interface SatellitePanelProps {
  satellites: Satellite[];
  filters: SatelliteFilters;
  onFiltersChange: (filters: SatelliteFilters) => void;
  selectedSatelliteId: string | null;
  onSatelliteSelect: (noradId: string | null) => void;
  loading: boolean;
}

const ORBIT_TYPES: OrbitType[] = ['LEO', 'MEO', 'GEO', 'HEO'];
const OBJECT_TYPES: ObjectType[] = ['PAYLOAD', 'DEBRIS', 'ROCKET BODY'];

export function SatellitePanel({
  satellites,
  filters,
  onFiltersChange,
  selectedSatelliteId,
  onSatelliteSelect,
  loading,
}: SatellitePanelProps) {
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Filtered satellites based on search
  const displayedSatellites = useMemo(() => {
    if (!searchQuery.trim()) return satellites;
    
    const query = searchQuery.toLowerCase();
    return satellites.filter(
      sat =>
        sat.name.toLowerCase().includes(query) ||
        sat.noradId.includes(query) ||
        sat.countryCode.toLowerCase().includes(query)
    );
  }, [satellites, searchQuery]);

  // Handle search input
  const handleSearch = (value: string) => {
    setSearchQuery(value);
    onFiltersChange({
      ...filters,
      searchQuery: value,
    });
  };

  // Toggle orbit type filter
  const toggleOrbitType = (type: OrbitType) => {
    const newTypes = filters.orbitTypes.includes(type)
      ? filters.orbitTypes.filter(t => t !== type)
      : [...filters.orbitTypes, type];
    onFiltersChange({ ...filters, orbitTypes: newTypes });
  };

  // Toggle object type filter
  const toggleObjectType = (type: ObjectType) => {
    const newTypes = filters.objectTypes.includes(type)
      ? filters.objectTypes.filter(t => t !== type)
      : [...filters.objectTypes, type];
    onFiltersChange({ ...filters, objectTypes: newTypes });
  };

  // Toggle active only filter
  const toggleActiveOnly = () => {
    onFiltersChange({ ...filters, activeOnly: !filters.activeOnly });
  };

  // Clear all filters
  const clearFilters = () => {
    setSearchQuery('');
    onFiltersChange({
      searchQuery: '',
      orbitTypes: [],
      objectTypes: [],
      countryCodes: [],
      activeOnly: false,
      boundingBox: undefined,
    });
  };

  // Get selected satellite details
  const selectedSatellite = satellites.find(s => s.noradId === selectedSatelliteId);

  // Get color for object type
  const getTypeColor = (type: ObjectType) => {
    switch (type) {
      case 'PAYLOAD':
        return 'text-green-400';
      case 'DEBRIS':
        return 'text-red-400';
      case 'ROCKET BODY':
        return 'text-orange-400';
      default:
        return 'text-gray-400';
    }
  };

  // Get color for orbit type
  const getOrbitColor = (type: OrbitType) => {
    switch (type) {
      case 'LEO':
        return 'bg-cyan-500';
      case 'MEO':
        return 'bg-blue-500';
      case 'GEO':
        return 'bg-purple-500';
      case 'HEO':
        return 'bg-pink-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-700">
      {/* Header */}
      <div className="p-4 border-b border-slate-700">
        <div className="flex items-center gap-2 mb-3">
          <SatelliteIcon className="w-5 h-5 text-cyan-400" />
          <h2 className="text-lg font-bold text-white font-mono">SATELLITES</h2>
          <span className="ml-auto text-xs text-slate-400 font-mono">
            {displayedSatellites.length} / {satellites.length}
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search by name or NORAD ID..."
            className="w-full bg-slate-800 border border-slate-600 rounded pl-10 pr-4 py-2 text-sm text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="border-b border-slate-700">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="w-full px-4 py-2 flex items-center justify-between text-slate-300 hover:bg-slate-800 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4" />
            <span className="text-sm font-mono">FILTERS</span>
            {(filters.orbitTypes.length > 0 ||
              filters.objectTypes.length > 0 ||
              filters.activeOnly) && (
              <span className="bg-cyan-500 text-white text-xs px-1.5 py-0.5 rounded font-mono">
                ACTIVE
              </span>
            )}
          </div>
          {showFilters ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>

        {showFilters && (
          <div className="px-4 py-3 space-y-4 bg-slate-800/50">
            {/* Orbit Type Filter */}
            <div>
              <label className="text-xs text-slate-400 font-mono mb-2 block">
                ORBIT TYPE
              </label>
              <div className="flex flex-wrap gap-2">
                {ORBIT_TYPES.map(type => (
                  <button
                    key={type}
                    onClick={() => toggleOrbitType(type)}
                    className={cn(
                      'px-2 py-1 text-xs font-mono rounded border transition-colors',
                      filters.orbitTypes.includes(type)
                        ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400'
                        : 'border-slate-600 text-slate-400 hover:border-slate-500'
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Object Type Filter */}
            <div>
              <label className="text-xs text-slate-400 font-mono mb-2 block">
                OBJECT TYPE
              </label>
              <div className="flex flex-wrap gap-2">
                {OBJECT_TYPES.map(type => (
                  <button
                    key={type}
                    onClick={() => toggleObjectType(type)}
                    className={cn(
                      'px-2 py-1 text-xs font-mono rounded border transition-colors',
                      filters.objectTypes.includes(type)
                        ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400'
                        : 'border-slate-600 text-slate-400 hover:border-slate-500'
                    )}
                  >
                    {type.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Only Toggle */}
            <div className="flex items-center justify-between">
              <label className="text-xs text-slate-400 font-mono">
                ACTIVE SATELLITES ONLY
              </label>
              <button
                onClick={toggleActiveOnly}
                className={cn(
                  'w-10 h-5 rounded-full transition-colors relative',
                  filters.activeOnly ? 'bg-cyan-500' : 'bg-slate-600'
                )}
              >
                <span
                  className={cn(
                    'absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform',
                    filters.activeOnly ? 'left-5' : 'left-0.5'
                  )}
                />
              </button>
            </div>

            {/* Clear Filters */}
            <button
              onClick={clearFilters}
              className="w-full py-2 text-xs font-mono text-red-400 hover:text-red-300 border border-red-500/30 rounded hover:bg-red-500/10 transition-colors"
            >
              CLEAR ALL FILTERS
            </button>
          </div>
        )}
      </div>

      {/* Satellite List */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-cyan-500 border-t-transparent" />
          </div>
        ) : displayedSatellites.length === 0 ? (
          <div className="p-4 text-center text-slate-500 text-sm font-mono">
            No satellites match your criteria
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {displayedSatellites.slice(0, 100).map(sat => (
              <button
                key={sat.noradId}
                onClick={() =>
                  onSatelliteSelect(
                    sat.noradId === selectedSatelliteId ? null : sat.noradId
                  )
                }
                className={cn(
                  'w-full px-4 py-3 text-left hover:bg-slate-800/50 transition-colors',
                  sat.noradId === selectedSatelliteId && 'bg-cyan-500/10 border-l-2 border-cyan-500'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Circle
                        className={cn('w-2 h-2 flex-shrink-0', getTypeColor(sat.objectType))}
                        fill="currentColor"
                      />
                      <span className="text-sm text-white font-medium truncate">
                        {sat.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-slate-500 font-mono">
                        #{sat.noradId}
                      </span>
                      <span
                        className={cn(
                          'text-xs px-1 rounded font-mono text-white',
                          getOrbitColor(sat.orbitType)
                        )}
                      >
                        {sat.orbitType}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">
                        {COUNTRY_CODES[sat.countryCode] || sat.countryCode}
                      </span>
                    </div>
                  </div>
                  {sat.position && (
                    <div className="text-right flex-shrink-0">
                      <div className="text-xs text-cyan-400 font-mono">
                        {sat.position.altitude.toFixed(0)} km
                      </div>
                      <div className="text-xs text-slate-500 font-mono">
                        {sat.position.velocity.toFixed(2)} km/s
                      </div>
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Selected Satellite Details */}
      {selectedSatellite && (
        <div className="border-t border-slate-700 p-4 bg-slate-800/50">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-cyan-400 font-mono">
              SELECTED OBJECT
            </h3>
            <button
              onClick={() => onSatelliteSelect(null)}
              className="text-slate-500 hover:text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-slate-400">Name</span>
              <span className="text-white">{selectedSatellite.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">NORAD ID</span>
              <span className="text-cyan-400">{selectedSatellite.noradId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Type</span>
              <span className={getTypeColor(selectedSatellite.objectType)}>
                {selectedSatellite.objectType}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Orbit</span>
              <span className="text-white">{selectedSatellite.orbitType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Country</span>
              <span className="text-white">
                {COUNTRY_CODES[selectedSatellite.countryCode] ||
                  selectedSatellite.countryCode}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Launch Date</span>
              <span className="text-white">{selectedSatellite.launchDate}</span>
            </div>
            
            <div className="border-t border-slate-700 pt-2 mt-2">
              <div className="text-slate-400 mb-1">CURRENT POSITION</div>
              {selectedSatellite.position ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Latitude</span>
                    <span className="text-cyan-400">
                      {selectedSatellite.position.latitude.toFixed(4)}°
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Longitude</span>
                    <span className="text-cyan-400">
                      {selectedSatellite.position.longitude.toFixed(4)}°
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Altitude</span>
                    <span className="text-green-400">
                      {selectedSatellite.position.altitude.toFixed(1)} km
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Velocity</span>
                    <span className="text-yellow-400">
                      {selectedSatellite.position.velocity.toFixed(3)} km/s
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-slate-500">Position unavailable</div>
              )}
            </div>

            {selectedSatellite.orbital && (
              <div className="border-t border-slate-700 pt-2 mt-2">
                <div className="text-slate-400 mb-1">ORBITAL ELEMENTS</div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Period</span>
                  <span className="text-white">
                    {selectedSatellite.orbital.period.toFixed(1)} min
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Inclination</span>
                  <span className="text-white">
                    {selectedSatellite.orbital.inclination.toFixed(2)}°
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Apogee</span>
                  <span className="text-white">
                    {selectedSatellite.orbital.apogee.toFixed(0)} km
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Perigee</span>
                  <span className="text-white">
                    {selectedSatellite.orbital.perigee.toFixed(0)} km
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Eccentricity</span>
                  <span className="text-white">
                    {selectedSatellite.orbital.eccentricity.toFixed(6)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
