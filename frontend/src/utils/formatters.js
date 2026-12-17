/**
 * Formatting helpers with strict Indian number grouping and missing-value safety.
 */

const MONTHS_UPPER = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
];

/**
 * Parse a form input value into a finite number, or null if blank/missing/invalid.
 * Preserves 0 as a valid numeric value rather than treating it as missing.
 */
export function parseNumericInput(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const trimmed = String(value).trim().replace(/,/g, '');
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Format a number in Indian numbering system (en-IN).
 */
export function formatIndianNumber(value, decimals = 0, showSign = false) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const sign = showSign ? (value > 0 ? '+' : value < 0 ? '−' : '') : value < 0 ? '−' : '';
  const absVal = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(absVal);
  return `${sign}${formatted}`;
}

/**
 * Format a number with dynamic decimals (up to maxDecimals, trimming trailing zeros if integer).
 */
export function formatIndianFlexible(value, maxDecimals = 2, showSign = false) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const sign = showSign ? (value > 0 ? '+' : value < 0 ? '−' : '') : value < 0 ? '−' : '';
  const absVal = Math.abs(value);
  const hasDecimals = Math.round(absVal * Math.pow(10, maxDecimals)) % Math.pow(10, maxDecimals) !== 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasDecimals ? maxDecimals : 0,
    maximumFractionDigits: maxDecimals,
  }).format(absVal);
  return `${sign}${formatted}`;
}

/**
 * Format currency in Indian Rupees (₹).
 */
export function formatCurrency(value, decimals = 2, showSign = false) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const sign = showSign ? (value > 0 ? '+' : value < 0 ? '−' : '') : value < 0 ? '−' : '';
  const absVal = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(absVal);
  return `${sign}₹${formatted}`;
}

/**
 * Format currency in compact lakhs when >= 1,00,000 for narrative observations.
 */
export function formatCurrencyCompact(value, showSign = false) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const absVal = Math.abs(value);
  if (absVal >= 100000) {
    const sign = showSign ? (value > 0 ? '+' : value < 0 ? '−' : '') : value < 0 ? '−' : '';
    const lakhs = (absVal / 100000).toFixed(2);
    return `${sign}₹${lakhs} lakh`;
  }
  return formatCurrency(value, 2, showSign);
}

/**
 * Format milk procurement quantity consistently with units.
 * For overall KPI/summary display, values >= 1,00,000 can be shown in lakhs (e.g. 17.51 lakh L),
 * while smaller values show exact Indian-formatted quantity + unit.
 */
export function formatProcurementSummary(value, unit = 'L', showSign = false) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const absVal = Math.abs(value);
  const sign = showSign ? (value > 0 ? '+' : value < 0 ? '−' : '') : value < 0 ? '−' : '';
  if (absVal >= 100000) {
    const lakhs = absVal / 100000;
    const formattedLakh = Number(lakhs.toFixed(2)).toString();
    return `${sign}${formattedLakh} lakh ${unit}`;
  }
  return `${formatIndianFlexible(value, 2, showSign)} ${unit}`;
}

/**
 * Format percentage change safely.
 */
export function formatPercent(pct, showSign = true) {
  if (pct === null || pct === undefined || !Number.isFinite(pct)) return 'N/A';
  const sign = showSign ? (pct > 0 ? '+' : pct < 0 ? '−' : '') : pct < 0 ? '−' : '';
  return `${sign}${Math.abs(pct).toFixed(2)}%`;
}

/**
 * Format Fat / SNF difference in percentage points (pp).
 */
export function formatPP(diff, showSign = true) {
  if (diff === null || diff === undefined || !Number.isFinite(diff)) return '—';
  const rounded = Math.round(diff * 100) / 100;
  if (rounded === 0) return '0.00 pp';
  const sign = showSign ? (rounded > 0 ? '+' : '−') : rounded < 0 ? '−' : '';
  return `${sign}${Math.abs(rounded).toFixed(2)} pp`;
}

/**
 * Format ISO date string (YYYY-MM-DD) into readable date parts.
 */
function parseIsoDate(isoStr) {
  if (!isoStr || typeof isoStr !== 'string') return null;
  const parts = isoStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [year, month, day] = parts;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day, monthLabel: MONTHS_UPPER[month - 1] };
}

/**
 * Format a cycle date range like "21–30 NOV 2026" or "28 NOV–07 DEC 2026".
 */
export function formatCycleRange(startIso, endIso, includeYear = true) {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  if (!s && !e) return '';
  if (s && !e) return `${String(s.day).padStart(2, '0')} ${s.monthLabel}${includeYear ? ` ${s.year}` : ''}`;
  if (!s && e) return `${String(e.day).padStart(2, '0')} ${e.monthLabel}${includeYear ? ` ${e.year}` : ''}`;

  const sd = String(s.day).padStart(2, '0');
  const ed = String(e.day).padStart(2, '0');

  if (s.year === e.year && s.month === e.month) {
    return `${sd}–${ed} ${s.monthLabel}${includeYear ? ` ${s.year}` : ''}`;
  }
  if (s.year === e.year) {
    return `${sd} ${s.monthLabel}–${ed} ${e.monthLabel}${includeYear ? ` ${e.year}` : ''}`;
  }
  return `${sd} ${s.monthLabel} ${s.year}–${ed} ${e.monthLabel} ${e.year}`;
}

/**
 * Build a clean filename for the exported PDF, e.g.:
 * DAT_BMC_Procurement_Analysis_21-30_NOV_2026.pdf
 */
export function buildReportFilename(config) {
  const scopePrefix =
    config.reportScope === 'DAT'
      ? 'DAT_Procurement_Analysis'
      : config.reportScope === 'BMC'
        ? 'BMC_Procurement_Analysis'
        : 'DAT_BMC_Procurement_Analysis';

  const range = formatCycleRange(config.currentStart, config.currentEnd, true);
  const sanitizedRange = range
    ? range.replace(/[–—]/g, '-').replace(/\s+/g, '_').replace(/[^A-Za-z0-9_-]/g, '')
    : 'Report';

  return `${scopePrefix}_${sanitizedRange}.pdf`;
}

/**
 * Format a Date object in Indian Standard Time (IST) as:
 * "17-Dec-2026 | 10:30 AM"
 */
export function formatReportTimestampIST(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date);

  const get = (type) => parts.find((p) => p.type === type)?.value || '';
  const day = get('day');
  const month = get('month');
  const year = get('year');
  const hour = get('hour');
  const minute = get('minute');
  const dayPeriod = get('dayPeriod').toUpperCase();

  return `${day}-${month}-${year} | ${hour}:${minute} ${dayPeriod}`;
}
