/**
 * ORBITAL GUARDIAN - Collision Alerts Panel
 * Displays collision risk alerts and conjunction events
 */

import { useState } from 'react';
import { 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  Clock, 
  Crosshair,
  Gauge,
  Info
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import type { CollisionAlert, RiskLevel } from '../types/satellite';
import { cn } from '../utils/cn';

interface AlertsPanelProps {
  alerts: CollisionAlert[];
  onAlertSelect: (alert: CollisionAlert) => void;
  selectedAlertId: string | null;
}

// Risk level styling
const RISK_STYLES: Record<RiskLevel, { bg: string; text: string; border: string; pulse: boolean }> = {
  CRITICAL: {
    bg: 'bg-red-500/20',
    text: 'text-red-400',
    border: 'border-red-500',
    pulse: true,
  },
  HIGH: {
    bg: 'bg-orange-500/20',
    text: 'text-orange-400',
    border: 'border-orange-500',
    pulse: true,
  },
  MEDIUM: {
    bg: 'bg-yellow-500/20',
    text: 'text-yellow-400',
    border: 'border-yellow-500',
    pulse: false,
  },
  LOW: {
    bg: 'bg-cyan-500/20',
    text: 'text-cyan-400',
    border: 'border-cyan-500',
    pulse: false,
  },
};

export function AlertsPanel({ 
  alerts, 
  onAlertSelect, 
  selectedAlertId 
}: AlertsPanelProps) {
  const [expandedAlertId, setExpandedAlertId] = useState<string | null>(null);

  // Sort alerts by risk level and time
  const sortedAlerts = [...alerts].sort((a, b) => {
    const riskOrder: Record<RiskLevel, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
    if (riskOrder[a.riskLevel] !== riskOrder[b.riskLevel]) {
      return riskOrder[a.riskLevel] - riskOrder[b.riskLevel];
    }
    return a.timeToClosestApproach.getTime() - b.timeToClosestApproach.getTime();
  });

  // Count by risk level
  const riskCounts = alerts.reduce(
    (acc, alert) => {
      acc[alert.riskLevel] = (acc[alert.riskLevel] || 0) + 1;
      return acc;
    },
    {} as Record<RiskLevel, number>
  );

  const toggleExpand = (alertId: string) => {
    setExpandedAlertId(expandedAlertId === alertId ? null : alertId);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-l border-slate-700">
      {/* Header */}
      <div className="p-4 border-b border-slate-700">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="w-5 h-5 text-orange-400" />
          <h2 className="text-lg font-bold text-white font-mono">COLLISION ALERTS</h2>
          <span className="ml-auto text-xs text-slate-400 font-mono">
            {alerts.length} EVENTS
          </span>
        </div>

        {/* Risk summary */}
        <div className="flex gap-2">
          {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as RiskLevel[]).map(level => (
            <div
              key={level}
              className={cn(
                'flex-1 px-2 py-1 rounded text-center',
                RISK_STYLES[level].bg
              )}
            >
              <div className={cn('text-lg font-bold font-mono', RISK_STYLES[level].text)}>
                {riskCounts[level] || 0}
              </div>
              <div className="text-[10px] text-slate-400 font-mono">{level}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Disclaimer */}
      <div className="px-4 py-2 bg-slate-800/50 border-b border-slate-700 flex items-start gap-2">
        <Info className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" />
        <p className="text-[10px] text-slate-400 font-mono leading-relaxed">
          Risk assessments are ESTIMATED using SGP4 propagation without covariance data.
          For operational decisions, use official CDM (Conjunction Data Messages) from 18th Space Defense Squadron.
        </p>
      </div>

      {/* Alert List */}
      <div className="flex-1 overflow-y-auto">
        {sortedAlerts.length === 0 ? (
          <div className="p-4 text-center text-slate-500 text-sm font-mono">
            No active collision alerts
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {sortedAlerts.map(alert => {
              const styles = RISK_STYLES[alert.riskLevel];
              const isExpanded = expandedAlertId === alert.id;
              const isSelected = selectedAlertId === alert.id;

              return (
                <div
                  key={alert.id}
                  className={cn(
                    'transition-colors',
                    isSelected && 'bg-slate-800/50'
                  )}
                >
                  {/* Alert Header */}
                  <button
                    onClick={() => {
                      toggleExpand(alert.id);
                      onAlertSelect(alert);
                    }}
                    className={cn(
                      'w-full px-4 py-3 text-left hover:bg-slate-800/30 transition-colors',
                      styles.pulse && 'animate-pulse'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      {/* Risk Badge */}
                      <div
                        className={cn(
                          'px-2 py-1 rounded text-xs font-bold font-mono border',
                          styles.bg,
                          styles.text,
                          styles.border
                        )}
                      >
                        {alert.riskLevel}
                      </div>

                      {/* Alert Info */}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-white font-medium truncate">
                          {alert.objectA.name}
                        </div>
                        <div className="text-xs text-slate-500">↕️</div>
                        <div className="text-sm text-white font-medium truncate">
                          {alert.objectB.name}
                        </div>
                      </div>

                      {/* Time/Distance */}
                      <div className="text-right flex-shrink-0">
                        <div className="text-xs text-cyan-400 font-mono">
                          {formatDistanceToNow(alert.timeToClosestApproach, { addSuffix: true })}
                        </div>
                        <div className="text-xs text-yellow-400 font-mono mt-1">
                          {alert.estimatedMissDistance < 1000
                            ? `${alert.estimatedMissDistance.toFixed(0)} m`
                            : `${(alert.estimatedMissDistance / 1000).toFixed(2)} km`}
                        </div>
                      </div>

                      {/* Expand Icon */}
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      )}
                    </div>
                  </button>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 bg-slate-800/30">
                      <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                        {/* Object A */}
                        <div className="bg-slate-900/50 p-2 rounded">
                          <div className="text-slate-400 mb-1">PRIMARY OBJECT</div>
                          <div className="text-white font-medium">{alert.objectA.name}</div>
                          <div className="text-cyan-400">#{alert.objectA.noradId}</div>
                          <div className="text-slate-400">{alert.objectA.type}</div>
                        </div>

                        {/* Object B */}
                        <div className="bg-slate-900/50 p-2 rounded">
                          <div className="text-slate-400 mb-1">SECONDARY OBJECT</div>
                          <div className="text-white font-medium">{alert.objectB.name}</div>
                          <div className="text-cyan-400">#{alert.objectB.noradId}</div>
                          <div className="text-slate-400">{alert.objectB.type}</div>
                        </div>
                      </div>

                      {/* Conjunction Details */}
                      <div className="mt-3 space-y-2">
                        <div className="flex items-center gap-2 text-xs">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span className="text-slate-400">Time of Closest Approach:</span>
                          <span className="text-white font-mono">
                            {format(alert.timeToClosestApproach, 'yyyy-MM-dd HH:mm:ss')} UTC
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <Crosshair className="w-3 h-3 text-slate-400" />
                          <span className="text-slate-400">Miss Distance:</span>
                          <span className={cn('font-mono font-bold', styles.text)}>
                            {alert.estimatedMissDistance.toFixed(1)} meters
                          </span>
                          {alert.isEstimated && (
                            <span className="text-orange-400 text-[10px]">(ESTIMATED)</span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <Gauge className="w-3 h-3 text-slate-400" />
                          <span className="text-slate-400">Relative Velocity:</span>
                          <span className="text-white font-mono">
                            {alert.relativeVelocity.toFixed(2)} km/s
                          </span>
                        </div>

                        {alert.approachLocation && (
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-slate-400">Location:</span>
                            <span className="text-cyan-400 font-mono">
                              {alert.approachLocation.latitude.toFixed(2)}°,{' '}
                              {alert.approachLocation.longitude.toFixed(2)}° @{' '}
                              {alert.approachLocation.altitude.toFixed(0)} km
                            </span>
                          </div>
                        )}

                        {/* Probability */}
                        <div className="mt-2 p-2 bg-slate-900/50 rounded">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400 text-xs">
                              Collision Probability (Pc)
                            </span>
                            <span className={cn('font-mono text-sm font-bold', styles.text)}>
                              {alert.probability < 0.0001
                                ? alert.probability.toExponential(2)
                                : alert.probability.toFixed(6)}
                            </span>
                          </div>
                          {alert.isEstimated && (
                            <div className="text-[10px] text-orange-400 mt-1">
                              ⚠️ Probability is estimated without covariance data.
                              Actual probability may differ significantly.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-slate-700 bg-slate-800/30">
        <div className="text-[10px] text-slate-500 font-mono text-center">
          Data source: {alerts.some(a => a.isEstimated) ? 'SGP4 Propagation (Demo)' : 'Space-Track CDM'}
        </div>
      </div>
    </div>
  );
}
