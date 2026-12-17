/**
 * Pure helpers for chronological reporting-cycle selection and validation.
 */

export function sortReportsAsc(reports = []) {
  return [...reports].sort((a, b) =>
    String(a.start_date || '').localeCompare(String(b.start_date || ''))
  );
}

export function isCycleLater(candidateReport, previousReport) {
  if (!candidateReport || !previousReport) return false;
  if (candidateReport.report_id === previousReport.report_id) return false;
  return String(candidateReport.start_date || '') > String(previousReport.start_date || '');
}

export function getAvailableCurrentReports(reports = [], previousReportId = '') {
  if (!previousReportId) return [];
  const prev = reports.find((r) => r.report_id === previousReportId);
  if (!prev) return [];
  return sortReportsAsc(reports).filter((r) => isCycleLater(r, prev));
}

export function validateCycleSelection(reports = [], previousReportId = '', currentReportId = '') {
  if (!previousReportId) {
    return { valid: false, message: 'Please select a Previous Cycle first.' };
  }
  if (!currentReportId) {
    return { valid: false, message: 'Please select a Current Cycle.' };
  }

  const prev = reports.find((r) => r.report_id === previousReportId);
  const curr = reports.find((r) => r.report_id === currentReportId);

  if (!prev?.report_id || !curr?.report_id) {
    return { valid: false, message: 'Selected reporting cycles are invalid.' };
  }
  if (!isCycleLater(curr, prev)) {
    return {
      valid: false,
      message: 'Current Cycle must be later than the selected Previous Cycle.',
    };
  }

  return { valid: true, message: '', prevReport: prev, currReport: curr };
}
