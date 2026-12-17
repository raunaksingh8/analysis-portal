import { describe, it, expect } from 'vitest';
import {
  sortReportsAsc,
  isCycleLater,
  getAvailableCurrentReports,
  validateCycleSelection,
} from '../cycleSelection.js';

const MOCK_REPORTS = [
  { report_id: 'r-dec2', start_date: '2026-12-11', end_date: '2026-12-20' },
  { report_id: 'r-nov2', start_date: '2026-11-11', end_date: '2026-11-20' },
  { report_id: 'r-nov1', start_date: '2026-11-01', end_date: '2026-11-10' },
  { report_id: 'r-dec1', start_date: '2026-12-01', end_date: '2026-12-10' },
  { report_id: 'r-nov3', start_date: '2026-11-21', end_date: '2026-11-30' },
];

describe('Reporting cycle selection dependency & validation', () => {
  it('sorts reports chronologically ascending', () => {
    const sorted = sortReportsAsc(MOCK_REPORTS);
    expect(sorted.map((r) => r.report_id)).toEqual([
      'r-nov1',
      'r-nov2',
      'r-nov3',
      'r-dec1',
      'r-dec2',
    ]);
  });

  it('filters Current Cycle options strictly later than Previous Cycle', () => {
    expect(getAvailableCurrentReports(MOCK_REPORTS, '')).toEqual([]);

    const afterNov2 = getAvailableCurrentReports(MOCK_REPORTS, 'r-nov2');
    expect(afterNov2.map((r) => r.report_id)).toEqual(['r-nov3', 'r-dec1', 'r-dec2']);

    const afterDec2 = getAvailableCurrentReports(MOCK_REPORTS, 'r-dec2');
    expect(afterDec2).toEqual([]);
  });

  it('prevents selecting the same or earlier cycle and validates before loading', () => {
    expect(validateCycleSelection(MOCK_REPORTS, '', '').valid).toBe(false);
    expect(validateCycleSelection(MOCK_REPORTS, 'r-nov2', '').valid).toBe(false);
    expect(validateCycleSelection(MOCK_REPORTS, 'r-nov2', 'r-nov2').valid).toBe(false);
    expect(validateCycleSelection(MOCK_REPORTS, 'r-nov3', 'r-nov1').valid).toBe(false);

    const ok = validateCycleSelection(MOCK_REPORTS, 'r-nov2', 'r-nov3');
    expect(ok.valid).toBe(true);
    expect(ok.prevReport.report_id).toBe('r-nov2');
    expect(ok.currReport.report_id).toBe('r-nov3');
    expect(isCycleLater(ok.currReport, ok.prevReport)).toBe(true);
  });
});
