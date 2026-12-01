import React from 'react';
import { Calendar, Building2, FileText, Layers, ArrowRight } from 'lucide-react';
import { formatCycleRange } from '../utils/formatters.js';

const SCOPE_OPTIONS = [
  {
    value: 'BOTH',
    title: 'Both (DAT + BMC)',
    desc: 'Standard two-page executive report: Page 1 DAT & Page 2 BMC.',
  },
  {
    value: 'DAT',
    title: 'DAT Only',
    desc: 'Dairy Application Tool procurement & farmer participation analysis.',
  },
  {
    value: 'BMC',
    title: 'BMC Only',
    desc: 'Bulk Milk Cooler DCS participation & procurement analysis.',
  },
];

export function StepConfig({ config, onChange, onNext }) {
  const prevLabel = formatCycleRange(config.prevStart, config.prevEnd, true);
  const currLabel = formatCycleRange(config.currentStart, config.currentEnd, true);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#17324D]">
              1. Report Scope &amp; Metadata
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select which procurement streams to include and specify the cycle comparison dates for the PDF header.
            </p>
          </div>
        </div>

        {/* Scope Selector */}
        <div className="mt-5">
          <label className="mb-2 flex items-center gap-2 text-xs font-bold tracking-wider text-slate-600 uppercase">
            <Layers className="h-4 w-4 text-[#17324D]" />
            Report Stream Selection
          </label>
          <div className="grid gap-3 md:grid-cols-3">
            {SCOPE_OPTIONS.map((opt) => {
              const active = config.reportScope === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ reportScope: opt.value })}
                  className={`rounded-xl border p-4 text-left transition-all ${
                    active
                      ? 'border-[#17324D] bg-[#EAF1F5]/70 ring-2 ring-[#17324D]/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#17324D]">{opt.title}</span>
                    <span
                      className={`h-4 w-4 rounded-full border-2 ${
                        active
                          ? 'border-[#17324D] bg-[#17324D]'
                          : 'border-slate-300 bg-white'
                      }`}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Title and Organisation */}
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
              <FileText className="h-4 w-4 text-slate-400" />
              Report Title
            </label>
            <input
              type="text"
              value={config.reportTitle}
              onChange={(e) => onChange({ reportTitle: e.target.value })}
              placeholder="DAT & BMC Procurement Performance Analysis"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-[#17324D] focus:ring-2 focus:ring-[#17324D]/20 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
              <Building2 className="h-4 w-4 text-slate-400" />
              Reporting Organisation
            </label>
            <input
              type="text"
              value={config.organisation}
              onChange={(e) => onChange({ organisation: e.target.value })}
              placeholder="COMFED"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-[#17324D] focus:ring-2 focus:ring-[#17324D]/20 focus:outline-none"
            />
          </div>
        </div>

        {/* Cycle Dates */}
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-bold text-[#17324D]">
                <Calendar className="h-4 w-4 text-slate-500" />
                Previous Cycle Dates
              </span>
              {prevLabel && (
                <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {prevLabel}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Start Date
                </label>
                <input
                  type="date"
                  value={config.prevStart}
                  onChange={(e) => onChange({ prevStart: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#17324D] focus:ring-2 focus:ring-[#17324D]/20 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  End Date
                </label>
                <input
                  type="date"
                  value={config.prevEnd}
                  onChange={(e) => onChange({ prevEnd: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#17324D] focus:ring-2 focus:ring-[#17324D]/20 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#17324D]/20 bg-[#EAF1F5]/50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-bold text-[#17324D]">
                <Calendar className="h-4 w-4 text-[#17324D]" />
                Current Cycle Dates
              </span>
              {currLabel && (
                <span className="rounded-full bg-[#17324D] px-2.5 py-0.5 text-xs font-semibold text-white">
                  {currLabel}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Start Date
                </label>
                <input
                  type="date"
                  value={config.currentStart}
                  onChange={(e) => onChange({ currentStart: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#17324D] focus:ring-2 focus:ring-[#17324D]/20 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  End Date
                </label>
                <input
                  type="date"
                  value={config.currentEnd}
                  onChange={(e) => onChange({ currentEnd: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#17324D] focus:ring-2 focus:ring-[#17324D]/20 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live PDF Header Preview Banner */}
        <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <span className="font-bold text-[#17324D]">PDF Header Cycle Subtitle: </span>
          {currLabel || prevLabel
            ? `Current cycle (${currLabel || '—'}) vs previous cycle (${prevLabel || '—'})`
            : 'Current cycle vs previous cycle (select dates above to auto-populate)'}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-lg bg-[#17324D] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1e4266] transition-colors"
        >
          <span>Continue to Data Entry</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
