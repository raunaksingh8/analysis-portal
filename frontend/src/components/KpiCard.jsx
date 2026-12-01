import React from 'react';
import { TrendArrow } from './TrendArrow.jsx';

export function KpiCard({
  label,
  currentValueDisplay,
  metric,
  formatAbs,
  isQuality = false,
}) {
  const borderAccent =
    metric.direction === 'positive'
      ? 'border-l-4 border-l-emerald-600'
      : metric.direction === 'negative'
        ? 'border-l-4 border-l-rose-600'
        : 'border-l-4 border-l-slate-400';

  const textColor =
    metric.direction === 'positive'
      ? 'text-emerald-700'
      : metric.direction === 'negative'
        ? 'text-rose-700'
        : 'text-slate-600';

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md ${borderAccent}`}
    >
      <div className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
        {label}
      </div>
      <div className="mt-1.5 text-xl font-extrabold text-[#17324D] tabular-nums">
        {currentValueDisplay}
      </div>
      <div className={`mt-2 flex items-center gap-1.5 text-xs font-semibold ${textColor}`}>
        {metric.isMissing ? (
          <span className="text-slate-400">Enter both cycle values</span>
        ) : metric.absChange === 0 ? (
          <>
            <TrendArrow direction="neutral" size={15} />
            <span>No change (Stable)</span>
          </>
        ) : isQuality ? (
          <>
            <TrendArrow direction={metric.direction} size={15} />
            <span>
              {metric.absChange > 0 ? '+' : '−'}
              {Math.abs(metric.absChange).toFixed(2)} pp ({metric.movementStatus})
            </span>
          </>
        ) : (
          <>
            <TrendArrow direction={metric.direction} size={15} />
            <span>
              {metric.pctLabel} | {formatAbs(metric.absChange)}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
