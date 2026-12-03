import React from 'react';
import { ArrowRight, Calculator, Info } from 'lucide-react';
import { KpiCard } from './KpiCard.jsx';
import {
  formatIndianNumber,
  formatCurrency,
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

export function StepDatEntry({ dat, calcDat, onChange, onNext }) {
  const { metrics, weightedQuality } = calcDat;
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
            DAT KPI Summary (Live Preview)
          </h2>
          <span className="text-xs text-slate-500">
            Updates automatically as figures change
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <KpiCard
            label="Farmer Count"
            currentValueDisplay={formatIndianNumber(metrics.activeFarmers.current, 0)}
            metric={metrics.activeFarmers}
            formatAbs={(v) => formatIndianNumber(v, 0, true)}
          />
          <KpiCard
            label="Milk Procurement"
            currentValueDisplay={formatProcurementSummary(metrics.procurement.current, 'L')}
            metric={metrics.procurement}
            formatAbs={(v) => formatProcurementSummary(v, 'L', true)}
          />
          <KpiCard
            label="Total Amount"
            currentValueDisplay={formatCurrency(metrics.totalAmount.current, 2)}
            metric={metrics.totalAmount}
            formatAbs={(v) => formatCurrency(v, 2, true)}
          />
          <KpiCard
            label="Active DCS"
            currentValueDisplay={formatIndianNumber(metrics.activeDcs.current, 0)}
            metric={metrics.activeDcs}
            formatAbs={(v) => formatIndianNumber(v, 0, true)}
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

      {/* Section A: Farmer Participation */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-[#17324D]">
          A. Farmer Participation
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Enter previous-cycle and current-cycle DCS, farmer participation, and total payout amount (₹).
        </p>

        <div className="mt-4 space-y-3">
          <MetricInputRow
            label="Active DCS"
            hint="Count of active Dairy Cooperative Societies"
            prevVal={dat.prevActiveDcs}
            currVal={dat.currActiveDcs}
            onPrevChange={(v) => onChange({ prevActiveDcs: v })}
            onCurrChange={(v) => onChange({ currActiveDcs: v })}
            step="1"
          />
          <MetricInputRow
            label="Active Farmer Count"
            hint="Total pouring farmers in the cycle (DAT only)"
            prevVal={dat.prevActiveFarmers}
            currVal={dat.currActiveFarmers}
            onPrevChange={(v) => onChange({ prevActiveFarmers: v })}
            onCurrChange={(v) => onChange({ currActiveFarmers: v })}
            step="1"
          />
          <MetricInputRow
            label="Total Amount (₹)"
            hint="Total farmer payout value in Indian Rupees"
            prevVal={dat.prevTotalAmount}
            currVal={dat.currTotalAmount}
            onPrevChange={(v) => onChange({ prevTotalAmount: v })}
            onCurrChange={(v) => onChange({ currTotalAmount: v })}
            step="0.01"
          />
        </div>
      </div>

      {/* Section B: Overall Milk Procurement */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#17324D]">
              B. Overall Milk Procurement (Litres &amp; Quality)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Enter total milk procured in Litres (L) and Fat / SNF percentages.
            </p>
          </div>

          {/* Quantity-weighted quality toggle */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <Calculator className="h-4 w-4 text-[#17324D]" />
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(dat.useWeightedQuality)}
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
            label="Total Milk Procurement (Litres)"
            hint="Enter exact volume in Litres (e.g., 1751000 for 17.51 lakh L)"
            prevVal={dat.prevProcurement}
            currVal={dat.currProcurement}
            onPrevChange={(v) => onChange({ prevProcurement: v })}
            onCurrChange={(v) => onChange({ currProcurement: v })}
            step="0.01"
          />
          <MetricInputRow
            label="Average Fat (%)"
            hint="Higher Fat % is evaluated as quality improvement (measured in pp)"
            prevVal={
              dat.useWeightedQuality && weightedQuality.prevWeightedFat !== null
                ? weightedQuality.prevWeightedFat
                : dat.prevFat
            }
            currVal={
              dat.useWeightedQuality && weightedQuality.currWeightedFat !== null
                ? weightedQuality.currWeightedFat
                : dat.currFat
            }
            disabled={Boolean(dat.useWeightedQuality && hasWeighted)}
            onPrevChange={(v) => onChange({ prevFat: v })}
            onCurrChange={(v) => onChange({ currFat: v })}
            step="0.01"
          />
          <MetricInputRow
            label="Average SNF (%)"
            hint="Higher SNF % is evaluated as quality improvement (measured in pp)"
            prevVal={
              dat.useWeightedQuality && weightedQuality.prevWeightedSnf !== null
                ? weightedQuality.prevWeightedSnf
                : dat.prevSnf
            }
            currVal={
              dat.useWeightedQuality && weightedQuality.currWeightedSnf !== null
                ? weightedQuality.currWeightedSnf
                : dat.currSnf
            }
            disabled={Boolean(dat.useWeightedQuality && hasWeighted)}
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
          <span>Next Section</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
