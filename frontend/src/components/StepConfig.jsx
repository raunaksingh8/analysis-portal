import React from 'react';
import {
  Building2,
  FileText,
  Layers,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { formatCycleRange } from '../utils/formatters.js';
import {
  sortReportsAsc,
  getAvailableCurrentReports,
} from '../utils/cycleSelection.js';

const SCOPE_OPTIONS = [
  { value: 'BOTH', title: 'Both (DAT + BMC)' },
  { value: 'DAT', title: 'DAT Only' },
  { value: 'BMC', title: 'BMC Only' },
];

export function StepConfig({
  config,
  onChange,
  onContinueToDataEntry,
  reports = [],
  currentReportId = '',
  previousReportId = '',
  onSelectCurrentReport,
  onSelectPreviousReport,
  isLoadingReport = false,
  selectionError = '',
}) {
  const orderedReports = sortReportsAsc(reports);
  const availableCurrentReports = getAvailableCurrentReports(reports, previousReportId);

  const selectedPrevReport = reports.find((r) => r.report_id === previousReportId) || null;
  const selectedCurrReport = reports.find((r) => r.report_id === currentReportId) || null;

  const prevLabel = selectedPrevReport
    ? formatCycleRange(selectedPrevReport.start_date, selectedPrevReport.end_date, true)
    : formatCycleRange(config.prevStart, config.prevEnd, true);

  const currLabel = selectedCurrReport
    ? formatCycleRange(selectedCurrReport.start_date, selectedCurrReport.end_date, true)
    : formatCycleRange(config.currentStart, config.currentEnd, true);

  return (
    <div className="space-y-5">
      {/* Cycle Selection Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="border-b border-slate-100 pb-3.5">
          <h2 className="text-base font-bold text-[#17324D]">
            Reporting Cycle Selection
          </h2>
        </div>

        {selectionError && (
          <div
            role="alert"
            className="mt-3.5 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{selectionError}</span>
          </div>
        )}

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="prev-cycle-select"
              className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
            >
              Previous Cycle
            </label>
            <select
              id="prev-cycle-select"
              value={previousReportId}
              disabled={isLoadingReport || orderedReports.length === 0}
              onChange={(e) => onSelectPreviousReport?.(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 shadow-xs focus:border-[#17324D] focus:ring-2 focus:ring-[#17324D]/20 focus:outline-none disabled:bg-slate-100"
            >
              <option value="">Select Previous Cycle</option>
              {orderedReports.map((r) => (
                <option key={r.report_id} value={r.report_id}>
                  {formatCycleRange(r.start_date, r.end_date, true)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="curr-cycle-select"
              className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
            >
              Current Cycle
            </label>
            <select
              id="curr-cycle-select"
              value={currentReportId}
              disabled={!previousReportId || isLoadingReport || availableCurrentReports.length === 0}
              onChange={(e) => onSelectCurrentReport?.(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 shadow-xs focus:border-[#17324D] focus:ring-2 focus:ring-[#17324D]/20 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
            >
              <option value="">
                {!previousReportId
                  ? 'Select Previous Cycle first'
                  : availableCurrentReports.length === 0
                    ? 'No later cycles available'
                    : 'Select Current Cycle'}
              </option>
              {availableCurrentReports.map((r) => (
                <option key={r.report_id} value={r.report_id}>
                  {formatCycleRange(r.start_date, r.end_date, true)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Read-only Selected Cycle Information */}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Previous Cycle
            </div>
            <div className="mt-0.5 text-sm font-bold text-[#17324D]">
              {prevLabel || 'Not selected'}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Current Cycle
            </div>
            <div className="mt-0.5 text-sm font-bold text-[#17324D]">
              {currLabel || 'Not selected'}
            </div>
          </div>
        </div>
      </div>

      {/* Report Configuration Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-[#17324D]">
          Report Scope &amp; Metadata
        </h2>

        {/* Scope Selector */}
        <div className="mt-4">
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
                  className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left transition-all ${
                    active
                      ? 'border-[#17324D] bg-[#EAF1F5]/70 ring-2 ring-[#17324D]/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-sm font-bold text-[#17324D]">{opt.title}</span>
                  <span
                    className={`h-4 w-4 rounded-full border-2 ${
                      active
                        ? 'border-[#17324D] bg-[#17324D]'
                        : 'border-slate-300 bg-white'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Title and Organisation */}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-600 uppercase">
              <FileText className="h-3.5 w-3.5 text-slate-400" />
              Report Title
            </label>
            <input
              type="text"
              value={config.reportTitle}
              onChange={(e) => onChange({ reportTitle: e.target.value })}
              placeholder="DAT & BMC Procurement Performance Analysis"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs focus:border-[#17324D] focus:ring-2 focus:ring-[#17324D]/20 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-600 uppercase">
              <Building2 className="h-3.5 w-3.5 text-slate-400" />
              Reporting Organisation
            </label>
            <input
              type="text"
              value={config.organisation}
              onChange={(e) => onChange({ organisation: e.target.value })}
              placeholder="COMFED"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs focus:border-[#17324D] focus:ring-2 focus:ring-[#17324D]/20 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={isLoadingReport}
          onClick={onContinueToDataEntry}
          className="inline-flex items-center gap-2 rounded-lg bg-[#17324D] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1e4266] disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
        >
          {isLoadingReport ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading Report Data...</span>
            </>
          ) : (
            <>
              <span>Continue to Data Entry</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
