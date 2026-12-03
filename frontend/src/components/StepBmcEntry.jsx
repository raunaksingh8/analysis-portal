import React from 'react';
import { ArrowRight, Calculator, Info } from 'lucide-react';
import { KpiCard } from './KpiCard.jsx';
import {
  formatIndianNumber,
  formatProcurementSummary,
} from '../utils/formatters.js';

function MetricInputRow({ label, hint, prevVal, currVal, onPrevChange, onCurrChange, step = 'any', disabled = false }) {
  return (
    <div className="grid items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3 md:grid-cols-12">
      <div className="md:col-span-4">
        <div className="text-sm font-semibold text-slate-800">{label}</div>
        {hint && <div className="text-xs text-slate-500">{hint}</div>}
      </div>
      <div className="md:col-span-4">
        <label className="mb-1 block text-[11px] font-bold tracking-wider text-slate-500 uppercase">
          Previous Cycle
        </label>
        <input
          type="number"
          step={step}
          value={prevVal}
          disabled={disabled}
          onChange={(e) => onPrevChange(e.target.value)}
          placeholder="0"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 tabular-nums focus:border-[#17324D] focus:ring-2 focus:ring-[#17324D]/20 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
        />
      </div>
      <div className="md:col-span-4">
        <label className="mb-1 block text-[11px] font-bold tracking-wider text-slate-500 uppercase">
          Current Cycle
        </label>
        <input
          type="number"
          step={step}
          value={currVal}
          disabled={disabled}
          onChange={(e) => onCurrChange(e.target.value)}
          placeholder="0"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 tabular-nums focus:border-[#17324D] focus:ring-2 focus:ring-[#17324D]/20 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
        />
      </div>
    </div>
  );
}

export function StepBmcEntry({ bmc, calcBmc, onChange, onNext }) {
  const { metrics, weightedQuality } = calcBmc;
  const hasWeighted =
    weightedQuality.prevWeightedFat !== null &&
    weightedQuality.currWeightedFat !== null &&
    weightedQuality.prevWeightedSnf !== null &&
    weightedQuality.currWeightedSnf !== null;

  return (
    <div className="space-y-6">
      {/* Live KPI Cards */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#17324D]">
            BMC KPI Summary (Live Preview)
          </h2>
          <span className="text-xs text-slate-500">
            Updates automatically as figures change
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Active DCS Count"
            currentValueDisplay={formatIndianNumber(metrics.activeDcs.current, 0)}
            metric={metrics.activeDcs}
            formatAbs={(v) => formatIndianNumber(v, 0, true)}
          />
          <KpiCard
            label="Milk Procurement"
            currentValueDisplay={formatProcurementSummary(metrics.procurement.current, 'KG')}
            metric={metrics.procurement}
            formatAbs={(v) => formatProcurementSummary(v, 'kg', true)}
          />
          <KpiCard
            label="Average Fat"
            currentValueDisplay={
              metrics.avgFat.current !== null ? `${metrics.avgFat.current.toFixed(2)}%` : '—'
            }
            metric={metrics.avgFat}
            isQuality
          />
          <KpiCard
            label="Average SNF"
            currentValueDisplay={
              metrics.avgSnf.current !== null ? `${metrics.avgSnf.current.toFixed(2)}%` : '—'
            }
            metric={metrics.avgSnf}
            isQuality
          />
        </div>
      </div>

      {/* Section A: DCS Participation */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-[#17324D]">
          A. DCS &amp; Farmer Participation
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Enter previous-cycle and current-cycle BMC Active DCS and Active Farmer figures.
        </p>

        <div className="mt-4 space-y-3">
          <MetricInputRow
            label="Active DCS"
            hint="Count of active Dairy Cooperative Societies under BMC"
            prevVal={bmc.prevActiveDcs}
            currVal={bmc.currActiveDcs}
            onPrevChange={(v) => onChange({ prevActiveDcs: v })}
            onCurrChange={(v) => onChange({ currActiveDcs: v })}
            step="1"
          />
          <MetricInputRow
            label="Active Farmers"
            hint="Total pouring farmers across BMC DCS"
            prevVal={bmc.prevActiveFarmers}
            currVal={bmc.currActiveFarmers}
            onPrevChange={(v) => onChange({ prevActiveFarmers: v })}
            onCurrChange={(v) => onChange({ currActiveFarmers: v })}
            step="1"
          />
        </div>
      </div>

      {/* Section B: Overall Milk Procurement */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#17324D]">
              B. Overall Milk Procurement (KG &amp; Quality)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Enter total BMC milk procured in Kilograms (KG) and Fat / SNF percentages.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <Calculator className="h-4 w-4 text-[#17324D]" />
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(bmc.useWeightedQuality)}
                disabled={!hasWeighted}
                onChange={(e) => onChange({ useWeightedQuality: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-[#17324D] focus:ring-[#17324D]"
              />
              <span>Use quantity-weighted Fat &amp; SNF from Union data</span>
            </label>
          </div>
        </div>

        {hasWeighted && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs text-blue-900">
            <Info className="h-4 w-4 shrink-0 text-blue-600" />
            <span>
              Union quantity-weighted averages available: Fat{' '}
              <strong>{weightedQuality.prevWeightedFat?.toFixed(2)}%</strong> →{' '}
              <strong>{weightedQuality.currWeightedFat?.toFixed(2)}%</strong>, SNF{' '}
              <strong>{weightedQuality.prevWeightedSnf?.toFixed(2)}%</strong> →{' '}
              <strong>{weightedQuality.currWeightedSnf?.toFixed(2)}%</strong>.
            </span>
          </div>
        )}

        <div className="mt-4 space-y-3">
          <MetricInputRow
            label="Total Milk Procurement (KG)"
            hint="Enter exact weight in KG (e.g., 19160000 for 191.6 lakh KG)"
            prevVal={bmc.prevProcurement}
            currVal={bmc.currProcurement}
            onPrevChange={(v) => onChange({ prevProcurement: v })}
            onCurrChange={(v) => onChange({ currProcurement: v })}
            step="0.01"
          />
          <MetricInputRow
            label="Average Fat (%)"
            hint="Higher Fat % is evaluated as quality improvement (measured in pp)"
            prevVal={
              bmc.useWeightedQuality && weightedQuality.prevWeightedFat !== null
                ? weightedQuality.prevWeightedFat
                : bmc.prevFat
            }
            currVal={
              bmc.useWeightedQuality && weightedQuality.currWeightedFat !== null
                ? weightedQuality.currWeightedFat
                : bmc.currFat
            }
            disabled={Boolean(bmc.useWeightedQuality && hasWeighted)}
            onPrevChange={(v) => onChange({ prevFat: v })}
            onCurrChange={(v) => onChange({ currFat: v })}
            step="0.01"
          />
          <MetricInputRow
            label="Average SNF (%)"
            hint="Higher SNF % is evaluated as quality improvement (measured in pp)"
            prevVal={
              bmc.useWeightedQuality && weightedQuality.prevWeightedSnf !== null
                ? weightedQuality.prevWeightedSnf
                : bmc.prevSnf
            }
            currVal={
              bmc.useWeightedQuality && weightedQuality.currWeightedSnf !== null
                ? weightedQuality.currWeightedSnf
                : bmc.currSnf
            }
            disabled={Boolean(bmc.useWeightedQuality && hasWeighted)}
            onPrevChange={(v) => onChange({ prevSnf: v })}
            onCurrChange={(v) => onChange({ currSnf: v })}
            step="0.01"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-lg bg-[#17324D] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1e4266] transition-colors"
        >
          <span>Continue to Union-wise Entry</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
