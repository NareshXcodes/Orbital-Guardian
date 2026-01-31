/**
 * ORBITAL GUARDIAN - Statistics Header Component
 * Displays key metrics and system status
 */

import { 
  Satellite, 
  Trash2, 
  AlertTriangle, 
  Activity, 
  Clock, 
  Server,
  RefreshCw,
  Info
} from 'lucide-react';
import { format } from 'date-fns';
import type { DashboardStats } from '../types/satellite';
import { cn } from '../utils/cn';

interface StatsHeaderProps {
  stats: DashboardStats;
  isDemo: boolean;
  backendConnected: boolean;
  lastUpdated: Date | null;
  loading: boolean;
  onRefresh: () => void;
}

export function StatsHeader({
  stats,
  isDemo,
  backendConnected,
  lastUpdated,
  loading,
  onRefresh,
}: StatsHeaderProps) {
  return (
    <div className="bg-slate-900 border-b border-slate-700">
      {/* Top Banner - System Status */}
      <div className="flex items-center justify-between px-4 py-2 bg-slate-800/50 border-b border-slate-700">
        <div className="flex items-center gap-4">
          {/* Logo and Title */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                <Satellite className="w-6 h-6 text-white" />
              </div>
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-slate-900 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white font-mono tracking-wider">
                ORBITAL GUARDIAN
              </h1>
              <p className="text-xs text-slate-400 font-mono">
                Real-Time Satellite Collision Risk Dashboard
              </p>
            </div>
          </div>

          {/* Demo Mode Banner */}
          {isDemo && (
            <div className="flex items-center gap-2 px-3 py-1 bg-yellow-500/20 border border-yellow-500/50 rounded text-yellow-400 text-xs font-mono">
              <Info className="w-3 h-3" />
              <span>DEMO MODE - Using cached TLE data</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* Backend Status */}
          <div className="flex items-center gap-2">
            <Server className={cn('w-4 h-4', backendConnected ? 'text-green-400' : 'text-red-400')} />
            <span className="text-xs text-slate-400 font-mono">
              Backend: {backendConnected ? 'CONNECTED' : 'OFFLINE'}
            </span>
          </div>

          {/* Last Updated */}
          {lastUpdated && (
            <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
              <Clock className="w-4 h-4" />
              <span>Updated: {format(lastUpdated, 'HH:mm:ss')} UTC</span>
            </div>
          )}

          {/* Refresh Button */}
          <button
            onClick={onRefresh}
            disabled={loading}
            className={cn(
              'flex items-center gap-2 px-3 py-1.5 bg-cyan-500/20 border border-cyan-500/50 rounded text-cyan-400 text-xs font-mono hover:bg-cyan-500/30 transition-colors',
              loading && 'opacity-50 cursor-not-allowed'
            )}
          >
            <RefreshCw className={cn('w-3 h-3', loading && 'animate-spin')} />
            <span>REFRESH</span>
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-5 gap-4 p-4">
        {/* Total Tracked Objects */}
        <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white font-mono">
                {stats.totalTrackedObjects.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400 font-mono">TRACKED OBJECTS</div>
            </div>
          </div>
        </div>

        {/* Active Satellites */}
        <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
              <Satellite className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-green-400 font-mono">
                {stats.activeSatellites.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400 font-mono">ACTIVE SATELLITES</div>
            </div>
          </div>
        </div>

        {/* Debris Objects */}
        <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
              <Trash2 className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-400 font-mono">
                {stats.debrisObjects.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400 font-mono">DEBRIS OBJECTS</div>
            </div>
          </div>
        </div>

        {/* Active Alerts */}
        <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-yellow-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-yellow-400 font-mono">
                {stats.activeAlerts}
              </div>
              <div className="text-xs text-slate-400 font-mono">ACTIVE ALERTS</div>
            </div>
          </div>
        </div>

        {/* Critical Alerts */}
        <div className="bg-slate-800/50 rounded-lg p-4 border border-red-500/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/30 flex items-center justify-center animate-pulse">
              <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-500 font-mono">
                {stats.criticalAlerts}
              </div>
              <div className="text-xs text-red-400 font-mono">CRITICAL ALERTS</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
