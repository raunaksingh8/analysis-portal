import React, { useLayoutEffect, useRef, useState, useEffect } from 'react';
import { TrendArrow } from './TrendArrow.jsx';
import {
  formatIndianNumber,
  formatIndianFlexible,
  formatCurrency,
  formatProcurementSummary,
  formatPP,
  formatCycleRange,
  formatReportTimestampIST,
} from '../utils/formatters.js';

function getDirectionColor(direction) {
  if (direction === 'positive') return '#21835B';
  if (direction === 'negative') return '#C44E52';
  return '#647482';
}

function getGroupBadgeStyle(rankCategory) {
  switch (rankCategory) {
    case 'top-increase':
      return { bg: '#EAF3EE', color: '#21835B', border: '#CBE4D6' };
    case 'increase':
      return { bg: '#F0F7F4', color: '#2B6E52', border: '#D7EBE0' };
    case 'top-decline':
      return { bg: '#FCE9E8', color: '#C44E52', border: '#F5CBC9' };
    case 'decline':
      return { bg: '#FDF2F2', color: '#B04145', border: '#F5D6D5' };
    default:
      return { bg: '#F1F5F9', color: '#647482', border: '#CBD5E1' };
  }
}

function getPriorityStyle(priority) {
  if (priority === 'HIGH') return { bg: '#FCE9E8', color: '#C44E52' };
  if (priority === 'MEDIUM') return { bg: '#FFF4DD', color: '#B7791F' };
  return { bg: '#EAF3EE', color: '#21835B' };
}

const DENSITY_TIERS = [
  {
    sideBySideTop: false,
    headerPad: '6px 12px',
    titleSize: '16.5pt',
    subtitleSize: '8pt',
    kpiPad: '6px 8px',
    kpiValSize: '12.5pt',
    kpiSubSize: '7pt',
    secHeadingSize: '8.8pt',
    secMarginTop: '6px',
    secMarginBottom: '3px',
    cellPad: '3px 6px',
    tableFont: '7.5pt',
    obsFont: '7.2pt',
    apCellPad: '3px 6px',
    apFont: '7.4pt',
    arrowSize: 12,
  },
  {
    sideBySideTop: true,
    headerPad: '5px 12px',
    titleSize: '15.5pt',
    subtitleSize: '7.8pt',
    kpiPad: '5px 8px',
    kpiValSize: '12pt',
    kpiSubSize: '6.8pt',
    secHeadingSize: '8.5pt',
    secMarginTop: '5px',
    secMarginBottom: '2.5px',
    cellPad: '2.5px 6px',
    tableFont: '7.3pt',
    obsFont: '7pt',
    apCellPad: '2.5px 6px',
    apFont: '7.1pt',
    arrowSize: 11,
  },
  {
    sideBySideTop: true,
    headerPad: '4px 10px',
    titleSize: '14.5pt',
    subtitleSize: '7.5pt',
    kpiPad: '4px 7px',
    kpiValSize: '11.2pt',
    kpiSubSize: '6.6pt',
    secHeadingSize: '8pt',
    secMarginTop: '4px',
    secMarginBottom: '2px',
    cellPad: '2px 5px',
    tableFont: '7pt',
    obsFont: '6.8pt',
    apCellPad: '2px 5px',
    apFont: '6.9pt',
    arrowSize: 10,
  },
];

function getInitialTier(unionCount, actionCount, totalApChars) {
  const pressure = unionCount + actionCount * 1.3 + totalApChars / 260;
  if (pressure <= 18.5) return 0;
  if (pressure <= 22.5) return 1;
  return 2;
}

function KpiDelta({ metric, formatAbs, isQuality = false, arrowSize = 12, fontSize = '7pt' }) {
  if (metric.isMissing) {
    return (
      <div style={{ fontSize, fontWeight: 600, color: '#647482', marginTop: '2px' }}>
        Data incomplete
      </div>
    );
  }
  const color = getDirectionColor(metric.direction);
  if (metric.absChange === 0) {
    return (
      <div
        style={{
          fontSize,
          fontWeight: 700,
          color: '#647482',
          marginTop: '2px',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
        }}
      >
        <TrendArrow direction="neutral" size={arrowSize} />
        <span>No change</span>
      </div>
    );
  }

  if (isQuality) {
    return (
      <div
        style={{
          fontSize,
          fontWeight: 700,
          color,
          marginTop: '2px',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
        }}
      >
        <TrendArrow direction={metric.direction} size={arrowSize} />
        <span>
          {Math.abs(metric.absChange).toFixed(2)} percentage points
        </span>
      </div>
    );
  }

  const pctDisplay = metric.pctChange !== null ? `${metric.pctLabel}` : metric.pctLabel;
  return (
    <div
      style={{
        fontSize,
        fontWeight: 700,
        color,
        marginTop: '2px',
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        flexWrap: 'wrap',
      }}
    >
      <TrendArrow direction={metric.direction} size={arrowSize} />
      <span>
        {pctDisplay} | {formatAbs(metric.absChange)}
      </span>
    </div>
  );
}

function SectionHeading({ num, title, density }) {
  return (
    <div
      style={{
        fontSize: density.secHeadingSize,
        fontWeight: 700,
        color: '#17324D',
        marginTop: density.secMarginTop,
        marginBottom: density.secMarginBottom,
        paddingBottom: '1px',
        letterSpacing: '0.01em',
        lineHeight: 1.28,
        overflow: 'visible',
      }}
    >
      <span>{num}</span>
      <span style={{ color: '#94A3B8', margin: '0 5px', fontWeight: 400 }}>|</span>
      <span>{title}</span>
    </div>
  );
}

function ActionPointsTable({ actionPoints, density }) {
  return (
    <table
      style={{
        width: '100%',
        borderCollapse: 'collapse',
        tableLayout: 'fixed',
        fontSize: density.apFont,
      }}
    >
      <thead>
        <tr style={{ backgroundColor: '#17324D', color: '#FFFFFF' }}>
          <th
            style={{
              width: '11%',
              textAlign: 'left',
              padding: density.apCellPad,
              fontWeight: 700,
              fontSize: density.tableFont,
              letterSpacing: '0.03em',
            }}
          >
            PRIORITY
          </th>
          <th
            style={{
              width: '89%',
              textAlign: 'left',
              padding: density.apCellPad,
              fontWeight: 700,
              fontSize: density.tableFont,
              letterSpacing: '0.03em',
            }}
          >
            RECOMMENDED FOLLOW-UP / OBSERVATION
          </th>
        </tr>
      </thead>
      <tbody>
        {actionPoints.length === 0 ? (
          <tr style={{ backgroundColor: '#F5F8FA' }}>
            <td
              colSpan={2}
              style={{
                padding: density.apCellPad,
                color: '#647482',
                fontStyle: 'italic',
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              No action points triggered or added for this cycle.
            </td>
          </tr>
        ) : (
          actionPoints.map((ap, idx) => {
            const pStyle = getPriorityStyle(ap.priority);
            const rowBg = idx % 2 === 0 ? '#FFFFFF' : '#F5F8FA';
            return (
              <tr key={ap.id} style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                <td
                  style={{
                    backgroundColor: pStyle.bg,
                    color: pStyle.color,
                    fontWeight: 700,
                    padding: density.apCellPad,
                    verticalAlign: 'middle',
                    borderBottom: '1px solid #E2E8F0',
                    textAlign: 'left',
                  }}
                >
                  {ap.priority}
                </td>
                <td
                  style={{
                    backgroundColor: rowBg,
                    color: '#263746',
                    padding: density.apCellPad,
                    verticalAlign: 'middle',
                    borderBottom: '1px solid #E2E8F0',
                    lineHeight: 1.28,
                    wordBreak: 'break-word',
                  }}
                >
                  <span>{ap.observation}</span>
                  {ap.recommendedAction && (
                    <span style={{ color: '#475569' }}>
                      {' '}
                      <strong>Action:</strong> {ap.recommendedAction}
                    </span>
                  )}
                  {ap.responsibility && (
                    <span style={{ color: '#647482', fontSize: '92%' }}>
                      {' '}
                      ({ap.responsibility})
                    </span>
                  )}
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
}

function formatUnionFarmerChange(farmers) {
  if (!farmers || farmers.isMissing) return '—';
  const absFormatted = formatIndianNumber(Math.abs(farmers.absChange), 0);
  if (farmers.absChange === 0) {
    return `${absFormatted} (0.00%)`;
  }
  return `${absFormatted} (${farmers.pctLabel})`;
}

function UnionMovementTable({ unionsRanked, unit, density }) {
  const isDat = unit === 'L';
  const thStyle = {
    padding: density.cellPad,
    fontWeight: 700,
    borderLeft: '1px solid #25496d',
  };
  const colWidths = isDat
    ? [
        '16.5%', // Union
        '9.5%',  // Group
        '7.8%',  // Proc Prev
        '7.8%',  // Proc Curr
        '7.8%',  // Proc Change
        '6.8%',  // Proc Change %
        '5.3%',  // Farmers Prev
        '5.3%',  // Farmers Curr
        '10.2%', // Farmers Change
        '5.3%',  // Prev Fat
        '5.3%',  // Prev SNF
        '6.2%',  // Curr Fat
        '6.2%',  // Curr SNF
      ]
    : [
        '22%',  // Union
        '11%',  // Group
        '9.5%', // Proc Prev
        '9.5%', // Proc Curr
        '9.5%', // Proc Change
        '8.5%', // Proc Change %
        '6.8%', // Prev Fat
        '6.8%', // Prev SNF
        '8.2%', // Curr Fat
        '8.2%', // Curr SNF
      ];
  return (
    <table
      style={{
        width: '100%',
        borderCollapse: 'collapse',
        tableLayout: 'fixed',
        fontSize: density.tableFont,
      }}
    >
      <colgroup>
        {colWidths.map((w, idx) => (
          <col key={idx} style={{ width: w }} />
        ))}
      </colgroup>
      <thead>
        <tr style={{ backgroundColor: '#17324D', color: '#FFFFFF', borderBottom: '1px solid #25496d', lineHeight: 1.25 }}>
          <th
            rowSpan={2}
            style={{
              textAlign: 'left',
              padding: density.cellPad,
              fontWeight: 700,
              verticalAlign: 'middle',
            }}
          >
            Union
          </th>
          <th
            rowSpan={2}
            style={{
              textAlign: 'left',
              padding: density.cellPad,
              fontWeight: 700,
              borderLeft: '1px solid #25496d',
              verticalAlign: 'middle',
            }}
          >
            Group
          </th>
          <th colSpan={4} style={{ ...thStyle, textAlign: 'center' }}>
            Procurement ({unit})
          </th>
          {isDat && (
            <th colSpan={3} style={{ ...thStyle, textAlign: 'center' }}>
              Farmer Count
            </th>
          )}
          <th colSpan={2} style={{ ...thStyle, textAlign: 'center' }}>
            Previous Cycle
          </th>
          <th colSpan={2} style={{ ...thStyle, textAlign: 'center' }}>
            Current Cycle
          </th>
        </tr>
        <tr style={{ backgroundColor: '#1C3D5E', color: '#DCE8F0', fontSize: '90%' }}>
          <th style={{ textAlign: 'right', ...thStyle }}>Previous</th>
          <th style={{ textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>Current</th>
          <th style={{ textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>Change</th>
          <th style={{ textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>Change %</th>
          {isDat && (
            <>
              <th style={{ textAlign: 'right', ...thStyle }}>Prev</th>
              <th style={{ textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>Curr</th>
              <th style={{ textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>Change</th>
            </>
          )}
          <th style={{ textAlign: 'right', ...thStyle }}>Fat %</th>
          <th style={{ textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>SNF %</th>
          <th style={{ textAlign: 'right', ...thStyle }}>Fat %</th>
          <th style={{ textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>SNF %</th>
        </tr>
      </thead>
      <tbody>
        {unionsRanked.length === 0 ? (
          <tr style={{ backgroundColor: '#F5F8FA' }}>
            <td
              colSpan={isDat ? 13 : 10}
              style={{
                padding: density.cellPad,
                color: '#647482',
                fontStyle: 'italic',
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              No union-wise entries provided.
            </td>
          </tr>
        ) : (
          unionsRanked.map((u, idx) => {
            const rowBg = idx % 2 === 0 ? '#FFFFFF' : '#F5F8FA';
            const badge = getGroupBadgeStyle(u.rankCategory);
            const valColor = getDirectionColor(u.direction);
            const fatColor = getDirectionColor(u.fat.direction);
            const snfColor = getDirectionColor(u.snf.direction);
            const farmerColor = getDirectionColor(u.farmers?.direction);
            return (
              <tr
                key={u.id}
                style={{
                  backgroundColor: rowBg,
                  breakInside: 'avoid',
                  pageBreakInside: 'avoid',
                }}
              >
                <td
                  style={{
                    padding: density.cellPad,
                    fontWeight: 600,
                    color: '#17324D',
                    borderBottom: '1px solid #E2E8F0',
                    overflowWrap: 'break-word',
                    wordBreak: 'normal',
                    lineHeight: 1.15,
                  }}
                >
                  {u.name}
                </td>
                <td
                  style={{
                    padding: density.cellPad,
                    borderBottom: '1px solid #E2E8F0',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '1px 4px',
                      borderRadius: '3px',
                      backgroundColor: badge.bg,
                      color: badge.color,
                      border: `1px solid ${badge.border}`,
                      fontWeight: 700,
                      fontSize: '84%',
                      lineHeight: 1.15,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {u.group}
                  </span>
                </td>
                <td
                  style={{
                    padding: density.cellPad,
                    textAlign: 'right',
                    borderBottom: '1px solid #E2E8F0',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatIndianNumber(u.prevProcurement, 2)}
                </td>
                <td
                  style={{
                    padding: density.cellPad,
                    textAlign: 'right',
                    fontWeight: 700,
                    borderBottom: '1px solid #E2E8F0',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatIndianNumber(u.currProcurement, 2)}
                </td>
                <td
                  style={{
                    padding: density.cellPad,
                    textAlign: 'right',
                    fontWeight: 700,
                    color: valColor,
                    borderBottom: '1px solid #E2E8F0',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {u.isMissing ? '—' : formatIndianNumber(u.netChange, 2, true)}
                </td>
                <td
                  style={{
                    padding: density.cellPad,
                    textAlign: 'right',
                    fontWeight: 700,
                    color: valColor,
                    borderBottom: '1px solid #E2E8F0',
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', justifyContent: 'flex-end' }}>
                    {!u.isMissing && <TrendArrow direction={u.direction} size={density.arrowSize - 1} />}
                    <span>{u.pctLabel}</span>
                  </span>
                </td>
                {isDat && (
                  <>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        borderBottom: '1px solid #E2E8F0',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatIndianNumber(u.farmers?.previous, 0)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        borderBottom: '1px solid #E2E8F0',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatIndianNumber(u.farmers?.current, 0)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: farmerColor,
                        borderBottom: '1px solid #E2E8F0',
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {u.farmers && !u.farmers.isMissing ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', justifyContent: 'flex-end' }}>
                          <TrendArrow direction={u.farmers.direction} size={density.arrowSize - 1} />
                          <span>{formatUnionFarmerChange(u.farmers)}</span>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </>
                )}
                <td
                  style={{
                    padding: density.cellPad,
                    textAlign: 'right',
                    borderBottom: '1px solid #E2E8F0',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {u.fat.previous !== null ? `${u.fat.previous.toFixed(2)}%` : '—'}
                </td>
                <td
                  style={{
                    padding: density.cellPad,
                    textAlign: 'right',
                    borderBottom: '1px solid #E2E8F0',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {u.snf.previous !== null ? `${u.snf.previous.toFixed(2)}%` : '—'}
                </td>
                <td
                  style={{
                    padding: density.cellPad,
                    textAlign: 'right',
                    fontWeight: 700,
                    color: u.fat.isMissing ? '#263746' : fatColor,
                    borderBottom: '1px solid #E2E8F0',
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {u.fat.current !== null ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', justifyContent: 'flex-end' }}>
                      <span>{u.fat.current.toFixed(2)}%</span>
                      {!u.fat.isMissing && <TrendArrow direction={u.fat.direction} size={density.arrowSize - 1} />}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td
                  style={{
                    padding: density.cellPad,
                    textAlign: 'right',
                    fontWeight: 700,
                    color: u.snf.isMissing ? '#263746' : snfColor,
                    borderBottom: '1px solid #E2E8F0',
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {u.snf.current !== null ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', justifyContent: 'flex-end' }}>
                      <span>{u.snf.current.toFixed(2)}%</span>
                      {!u.snf.isMissing && <TrendArrow direction={u.snf.direction} size={density.arrowSize - 1} />}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
}

export function ReportSheet({
  type, // 'DAT' | 'BMC'
  config,
  calculations,
  actionPoints,
  onOverflowChange,
  sheetRef,
  generatedAt,
}) {
  const innerRef = useRef(null);
  const sectionCalc = type === 'DAT' ? calculations.dat : calculations.bmc;
  const { metrics, unions, observations } = sectionCalc;

  const prevRangeShort = formatCycleRange(config.prevStart, config.prevEnd, false);
  const currRangeShort = formatCycleRange(config.currentStart, config.currentEnd, false);
  const prevRangeFull = formatCycleRange(config.prevStart, config.prevEnd, true);
  const currRangeFull = formatCycleRange(config.currentStart, config.currentEnd, true);

  const cycleSubtitle =
    currRangeFull || prevRangeFull
      ? `Current cycle (${currRangeFull || 'N/A'}) vs previous cycle (${prevRangeFull || 'N/A'})`
      : 'Current cycle vs previous cycle';

  const scopedActionPoints = actionPoints.filter(
    (ap) => !ap.scope || ap.scope === type || ap.scope === 'BOTH'
  );
  const totalApChars = scopedActionPoints.reduce(
    (sum, a) => sum + (a.observation?.length || 0) + (a.recommendedAction?.length || 0),
    0
  );

  const initialTier = getInitialTier(
    unions.ranked.length,
    scopedActionPoints.length,
    totalApChars
  );
  const [tier, setTier] = useState(initialTier);

  useEffect(() => {
    setTier(initialTier);
  }, [initialTier, unions.ranked.length, scopedActionPoints.length, totalApChars]);

  const density = DENSITY_TIERS[Math.min(tier, DENSITY_TIERS.length - 1)];

  useLayoutEffect(() => {
    if (!innerRef.current) return;
    const el = innerRef.current;
    const overflowPx = Math.max(0, Math.ceil(el.scrollHeight - el.clientHeight));
    if (overflowPx > 1 && tier < DENSITY_TIERS.length - 1) {
      setTier((t) => Math.min(t + 1, DENSITY_TIERS.length - 1));
      return;
    }
    if (onOverflowChange) {
      onOverflowChange(type, overflowPx);
    }
  }, [type, calculations, scopedActionPoints, tier, onOverflowChange]);

  const orgName = (config.organisation || 'COMFED').trim() || 'COMFED';
  const unit = type === 'DAT' ? 'L' : 'KG';
  const unitLower = type === 'DAT' ? 'L' : 'kg';

  return (
    <div ref={sheetRef} className="report-page-sheet" data-report-type={type}>
      <div
        ref={innerRef}
        className="report-page-content"
        style={{ overflowX: 'visible', overflowY: 'hidden' }}
      >
        {/* Dark Navy Header */}
        <div
          style={{
            backgroundColor: '#17324D',
            color: '#FFFFFF',
            padding: density.headerPad,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: density.titleSize, fontWeight: 700, lineHeight: 1.15 }}>
              {type} <span style={{ fontWeight: 300, opacity: 0.75 }}>|</span> Procurement Performance <span style={{ fontWeight: 300, opacity: 0.75 }}>|</span> Analysis by ICCC
            </div>
            <div style={{ fontSize: density.subtitleSize, color: '#DCE8F0', marginTop: '2px' }}>
              {cycleSubtitle}
              {config.reportTitle && config.reportTitle !== 'DAT & BMC Procurement Performance Analysis'
                ? `  •  ${config.reportTitle}`
                : ''}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '8.5pt', fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.04em' }}>
              {type} REPORT
            </div>
            <div style={{ fontSize: '7pt', color: '#DCE8F0', marginTop: '1px', letterSpacing: '0.04em' }}>
              CYCLE COMPARISON
            </div>
          </div>
        </div>

        {/* KPI Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: type === 'DAT' ? 'repeat(6, 1fr)' : 'repeat(5, 1fr)',
            backgroundColor: '#EAF1F5',
            borderBottom: '1px solid #D5E2EA',
          }}
        >
          {type === 'DAT' ? (
            <>
              <div style={{ padding: density.kpiPad, borderRight: '1px solid #D5E2EA' }}>
                <div style={{ fontSize: '6.3pt', fontWeight: 700, color: '#647482', letterSpacing: '0.03em' }}>
                  ACTIVE DCS
                </div>
                <div style={{ fontSize: density.kpiValSize, fontWeight: 700, color: '#17324D', marginTop: '2px' }}>
                  {formatIndianNumber(metrics.activeDcs.current, 0)}
                </div>
                <KpiDelta
                  metric={metrics.activeDcs}
                  formatAbs={(v) => formatIndianNumber(v, 0, true)}
                  arrowSize={density.arrowSize}
                  fontSize={density.kpiSubSize}
                />
              </div>

              <div style={{ padding: density.kpiPad, borderRight: '1px solid #D5E2EA' }}>
                <div style={{ fontSize: '6.3pt', fontWeight: 700, color: '#647482', letterSpacing: '0.03em' }}>
                  FARMER COUNT
                </div>
                <div style={{ fontSize: density.kpiValSize, fontWeight: 700, color: '#17324D', marginTop: '2px' }}>
                  {formatIndianNumber(metrics.activeFarmers.current, 0)}
                </div>
                <KpiDelta
                  metric={metrics.activeFarmers}
                  formatAbs={(v) => formatIndianNumber(v, 0, true)}
                  arrowSize={density.arrowSize}
                  fontSize={density.kpiSubSize}
                />
              </div>

              <div style={{ padding: density.kpiPad, borderRight: '1px solid #D5E2EA' }}>
                <div style={{ fontSize: '6.3pt', fontWeight: 700, color: '#647482', letterSpacing: '0.03em' }}>
                  MILK PROCUREMENT
                </div>
                <div style={{ fontSize: density.kpiValSize, fontWeight: 700, color: '#17324D', marginTop: '2px' }}>
                  {formatProcurementSummary(metrics.procurement.current, 'L')}
                </div>
                <KpiDelta
                  metric={metrics.procurement}
                  formatAbs={(v) => formatProcurementSummary(v, 'L', true)}
                  arrowSize={density.arrowSize}
                  fontSize={density.kpiSubSize}
                />
              </div>

              <div style={{ padding: density.kpiPad, borderRight: '1px solid #D5E2EA' }}>
                <div style={{ fontSize: '6.3pt', fontWeight: 700, color: '#647482', letterSpacing: '0.03em' }}>
                  TOTAL AMOUNT
                </div>
                <div style={{ fontSize: density.kpiValSize, fontWeight: 700, color: '#17324D', marginTop: '2px' }}>
                  {formatCurrency(metrics.totalAmount.current, 2)}
                </div>
                <KpiDelta
                  metric={metrics.totalAmount}
                  formatAbs={(v) => formatCurrency(v, 2, true)}
                  arrowSize={density.arrowSize}
                  fontSize={density.kpiSubSize}
                />
              </div>

              <div style={{ padding: density.kpiPad, borderRight: '1px solid #D5E2EA' }}>
                <div style={{ fontSize: '6.3pt', fontWeight: 700, color: '#647482', letterSpacing: '0.03em' }}>
                  AVERAGE FAT
                </div>
                <div style={{ fontSize: density.kpiValSize, fontWeight: 700, color: '#17324D', marginTop: '2px' }}>
                  {metrics.avgFat.current !== null ? `${metrics.avgFat.current.toFixed(2)}%` : '—'}
                </div>
                <KpiDelta
                  metric={metrics.avgFat}
                  isQuality
                  arrowSize={density.arrowSize}
                  fontSize={density.kpiSubSize}
                />
              </div>

              <div style={{ padding: density.kpiPad }}>
                <div style={{ fontSize: '6.3pt', fontWeight: 700, color: '#647482', letterSpacing: '0.03em' }}>
                  AVERAGE SNF
                </div>
                <div style={{ fontSize: density.kpiValSize, fontWeight: 700, color: '#17324D', marginTop: '2px' }}>
                  {metrics.avgSnf.current !== null ? `${metrics.avgSnf.current.toFixed(2)}%` : '—'}
                </div>
                <KpiDelta
                  metric={metrics.avgSnf}
                  isQuality
                  arrowSize={density.arrowSize}
                  fontSize={density.kpiSubSize}
                />
              </div>
            </>
          ) : (
            <>
              <div style={{ padding: density.kpiPad, borderRight: '1px solid #D5E2EA' }}>
                <div style={{ fontSize: '6.3pt', fontWeight: 700, color: '#647482', letterSpacing: '0.03em' }}>
                  ACTIVE DCS
                </div>
                <div style={{ fontSize: density.kpiValSize, fontWeight: 700, color: '#17324D', marginTop: '2px' }}>
                  {formatIndianNumber(metrics.activeDcs.current, 0)}
                </div>
                <KpiDelta
                  metric={metrics.activeDcs}
                  formatAbs={(v) => formatIndianNumber(v, 0, true)}
                  arrowSize={density.arrowSize}
                  fontSize={density.kpiSubSize}
                />
              </div>

              <div style={{ padding: density.kpiPad, borderRight: '1px solid #D5E2EA' }}>
                <div style={{ fontSize: '6.3pt', fontWeight: 700, color: '#647482', letterSpacing: '0.03em' }}>
                  ACTIVE FARMER
                </div>
                <div style={{ fontSize: density.kpiValSize, fontWeight: 700, color: '#17324D', marginTop: '2px' }}>
                  {formatIndianNumber(metrics.activeFarmers.current, 0)}
                </div>
                <KpiDelta
                  metric={metrics.activeFarmers}
                  formatAbs={(v) => formatIndianNumber(v, 0, true)}
                  arrowSize={density.arrowSize}
                  fontSize={density.kpiSubSize}
                />
              </div>

              <div style={{ padding: density.kpiPad, borderRight: '1px solid #D5E2EA' }}>
                <div style={{ fontSize: '6.3pt', fontWeight: 700, color: '#647482', letterSpacing: '0.03em' }}>
                  MILK PROCUREMENT
                </div>
                <div style={{ fontSize: density.kpiValSize, fontWeight: 700, color: '#17324D', marginTop: '2px' }}>
                  {formatProcurementSummary(metrics.procurement.current, 'KG')}
                </div>
                <KpiDelta
                  metric={metrics.procurement}
                  formatAbs={(v) => formatProcurementSummary(v, 'kg', true)}
                  arrowSize={density.arrowSize}
                  fontSize={density.kpiSubSize}
                />
              </div>

              <div style={{ padding: density.kpiPad, borderRight: '1px solid #D5E2EA' }}>
                <div style={{ fontSize: '6.3pt', fontWeight: 700, color: '#647482', letterSpacing: '0.03em' }}>
                  AVERAGE FAT
                </div>
                <div style={{ fontSize: density.kpiValSize, fontWeight: 700, color: '#17324D', marginTop: '2px' }}>
                  {metrics.avgFat.current !== null ? `${metrics.avgFat.current.toFixed(2)}%` : '—'}
                </div>
                <KpiDelta
                  metric={metrics.avgFat}
                  isQuality
                  arrowSize={density.arrowSize}
                  fontSize={density.kpiSubSize}
                />
              </div>

              <div style={{ padding: density.kpiPad }}>
                <div style={{ fontSize: '6.3pt', fontWeight: 700, color: '#647482', letterSpacing: '0.03em' }}>
                  AVERAGE SNF
                </div>
                <div style={{ fontSize: density.kpiValSize, fontWeight: 700, color: '#17324D', marginTop: '2px' }}>
                  {metrics.avgSnf.current !== null ? `${metrics.avgSnf.current.toFixed(2)}%` : '—'}
                </div>
                <KpiDelta
                  metric={metrics.avgSnf}
                  isQuality
                  arrowSize={density.arrowSize}
                  fontSize={density.kpiSubSize}
                />
              </div>
            </>
          )}
        </div>

        {/* Sections 01 & 02 (stacked by default, side-by-side when density requires saving space) */}
        <div
          style={
            density.sideBySideTop
              ? { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }
              : { display: 'block' }
          }
        >
          {/* Section 01 */}
          <div>
            <SectionHeading
              num="01"
              title={type === 'DAT' ? 'Farmer participation' : 'DCS participation'}
              density={density}
            />
            {type === 'DAT' ? (
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  tableLayout: 'fixed',
                  fontSize: density.tableFont,
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: '#17324D', color: '#FFFFFF' }}>
                    <th style={{ width: '24%', textAlign: 'left', padding: density.cellPad, fontWeight: 700 }}>
                      Metric
                    </th>
                    <th style={{ width: '20%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Previous cycle
                    </th>
                    <th style={{ width: '20%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Current cycle
                    </th>
                    <th style={{ width: '18%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Net change
                    </th>
                    <th style={{ width: '18%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Change %
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ backgroundColor: '#FFFFFF' }}>
                    <td style={{ padding: density.cellPad, fontWeight: 600, borderBottom: '1px solid #E2E8F0' }}>
                      Active DCS
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', borderBottom: '1px solid #E2E8F0' }}>
                      {formatIndianNumber(metrics.activeDcs.previous, 0)}
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', fontWeight: 700, borderBottom: '1px solid #E2E8F0' }}>
                      {formatIndianNumber(metrics.activeDcs.current, 0)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.activeDcs.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      {metrics.activeDcs.isMissing ? '—' : formatIndianNumber(metrics.activeDcs.absChange, 0, true)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.activeDcs.direction),
                        borderBottom: '1px solid #E2E8F0',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', justifyContent: 'flex-end' }}>
                        {!metrics.activeDcs.isMissing && <TrendArrow direction={metrics.activeDcs.direction} size={density.arrowSize - 1} />}
                        <span>{metrics.activeDcs.pctLabel}</span>
                      </span>
                    </td>
                  </tr>
                  <tr style={{ backgroundColor: '#F5F8FA' }}>
                    <td style={{ padding: density.cellPad, fontWeight: 600, borderBottom: '1px solid #E2E8F0' }}>
                      Active farmers
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', borderBottom: '1px solid #E2E8F0' }}>
                      {formatIndianNumber(metrics.activeFarmers.previous, 0)}
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', fontWeight: 700, borderBottom: '1px solid #E2E8F0' }}>
                      {formatIndianNumber(metrics.activeFarmers.current, 0)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.activeFarmers.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      {metrics.activeFarmers.isMissing ? '—' : formatIndianNumber(metrics.activeFarmers.absChange, 0, true)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.activeFarmers.direction),
                        borderBottom: '1px solid #E2E8F0',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', justifyContent: 'flex-end' }}>
                        {!metrics.activeFarmers.isMissing && <TrendArrow direction={metrics.activeFarmers.direction} size={density.arrowSize - 1} />}
                        <span>{metrics.activeFarmers.pctLabel}</span>
                      </span>
                    </td>
                  </tr>
                  <tr style={{ backgroundColor: '#FFFFFF' }}>
                    <td style={{ padding: density.cellPad, fontWeight: 600, borderBottom: '1px solid #E2E8F0' }}>
                      Total Amount (₹)
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', borderBottom: '1px solid #E2E8F0' }}>
                      {formatIndianNumber(metrics.totalAmount.previous, 2)}
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', fontWeight: 700, borderBottom: '1px solid #E2E8F0' }}>
                      {formatIndianNumber(metrics.totalAmount.current, 2)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.totalAmount.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      {metrics.totalAmount.isMissing ? '—' : formatIndianNumber(metrics.totalAmount.absChange, 2, true)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.totalAmount.direction),
                        borderBottom: '1px solid #E2E8F0',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', justifyContent: 'flex-end' }}>
                        {!metrics.totalAmount.isMissing && <TrendArrow direction={metrics.totalAmount.direction} size={density.arrowSize - 1} />}
                        <span>{metrics.totalAmount.pctLabel}</span>
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  tableLayout: 'fixed',
                  fontSize: density.tableFont,
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: '#17324D', color: '#FFFFFF' }}>
                    <th style={{ width: '22%', textAlign: 'left', padding: density.cellPad, fontWeight: 700 }}>
                      Metric
                    </th>
                    <th style={{ width: '20%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Previous cycle
                    </th>
                    <th style={{ width: '20%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Current cycle
                    </th>
                    <th style={{ width: '18%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Net change
                    </th>
                    <th style={{ width: '20%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Growth / status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ backgroundColor: '#FFFFFF' }}>
                    <td style={{ padding: density.cellPad, fontWeight: 600, borderBottom: '1px solid #E2E8F0' }}>
                      Active DCS
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', borderBottom: '1px solid #E2E8F0' }}>
                      {formatIndianNumber(metrics.activeDcs.previous, 0)}
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', fontWeight: 700, borderBottom: '1px solid #E2E8F0' }}>
                      {formatIndianNumber(metrics.activeDcs.current, 0)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.activeDcs.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      {metrics.activeDcs.isMissing ? '—' : formatIndianNumber(metrics.activeDcs.absChange, 0, true)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.activeDcs.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      {metrics.activeDcs.pctLabel}
                    </td>
                  </tr>
                  <tr style={{ backgroundColor: '#F5F8FA' }}>
                    <td style={{ padding: density.cellPad, fontWeight: 600, borderBottom: '1px solid #E2E8F0' }}>
                      Active farmers
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', borderBottom: '1px solid #E2E8F0' }}>
                      {formatIndianNumber(metrics.activeFarmers.previous, 0)}
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', fontWeight: 700, borderBottom: '1px solid #E2E8F0' }}>
                      {formatIndianNumber(metrics.activeFarmers.current, 0)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.activeFarmers.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      {metrics.activeFarmers.isMissing ? '—' : formatIndianNumber(metrics.activeFarmers.absChange, 0, true)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.activeFarmers.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      {metrics.activeFarmers.absChange === 0 ? '0.00% (Flat)' : metrics.activeFarmers.pctLabel}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
            <div style={{ fontSize: density.obsFont, color: '#334155', marginTop: '2px', lineHeight: 1.25 }}>
              <strong>Observation:</strong> {observations.participationObs}
            </div>
          </div>

          {/* Section 02 */}
          <div>
            <SectionHeading num="02" title="Overall milk procurement" density={density} />
            {type === 'DAT' ? (
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  tableLayout: 'fixed',
                  fontSize: density.tableFont,
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: '#17324D', color: '#FFFFFF' }}>
                    <th style={{ width: '25%', textAlign: 'left', padding: density.cellPad, fontWeight: 700 }}>
                      Metric
                    </th>
                    <th style={{ width: '25%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Previous cycle
                    </th>
                    <th style={{ width: '25%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Current cycle
                    </th>
                    <th style={{ width: '25%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Net change
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ backgroundColor: '#FFFFFF' }}>
                    <td style={{ padding: density.cellPad, fontWeight: 600, borderBottom: '1px solid #E2E8F0' }}>
                      Total milk procurement
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', borderBottom: '1px solid #E2E8F0' }}>
                      {formatProcurementSummary(metrics.procurement.previous, 'L')}
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', fontWeight: 700, borderBottom: '1px solid #E2E8F0' }}>
                      {formatProcurementSummary(metrics.procurement.current, 'L')}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.procurement.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      {metrics.procurement.isMissing
                        ? '—'
                        : `${formatProcurementSummary(metrics.procurement.absChange, 'L', true)} (${metrics.procurement.pctLabel})`}
                    </td>
                  </tr>
                  <tr style={{ backgroundColor: '#F5F8FA' }}>
                    <td style={{ padding: density.cellPad, fontWeight: 600, borderBottom: '1px solid #E2E8F0' }}>
                      Average Fat
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', borderBottom: '1px solid #E2E8F0' }}>
                      {metrics.avgFat.previous !== null ? `${metrics.avgFat.previous.toFixed(2)}%` : '—'}
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', fontWeight: 700, borderBottom: '1px solid #E2E8F0' }}>
                      {metrics.avgFat.current !== null ? `${metrics.avgFat.current.toFixed(2)}%` : '—'}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.avgFat.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      {formatPP(metrics.avgFat.absChange)}
                    </td>
                  </tr>
                  <tr style={{ backgroundColor: '#FFFFFF' }}>
                    <td style={{ padding: density.cellPad, fontWeight: 600, borderBottom: '1px solid #E2E8F0' }}>
                      Average SNF
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', borderBottom: '1px solid #E2E8F0' }}>
                      {metrics.avgSnf.previous !== null ? `${metrics.avgSnf.previous.toFixed(2)}%` : '—'}
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', fontWeight: 700, borderBottom: '1px solid #E2E8F0' }}>
                      {metrics.avgSnf.current !== null ? `${metrics.avgSnf.current.toFixed(2)}%` : '—'}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.avgSnf.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      {formatPP(metrics.avgSnf.absChange)}
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  tableLayout: 'fixed',
                  fontSize: density.tableFont,
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: '#17324D', color: '#FFFFFF' }}>
                    <th style={{ width: '24%', textAlign: 'left', padding: density.cellPad, fontWeight: 700 }}>
                      Metric
                    </th>
                    <th style={{ width: '19%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Previous cycle
                    </th>
                    <th style={{ width: '19%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Current cycle
                    </th>
                    <th style={{ width: '19%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Net change
                    </th>
                    <th style={{ width: '19%', textAlign: 'right', padding: density.cellPad, fontWeight: 700 }}>
                      Movement
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ backgroundColor: '#FFFFFF' }}>
                    <td style={{ padding: density.cellPad, fontWeight: 600, borderBottom: '1px solid #E2E8F0' }}>
                      Total milk procurement
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', borderBottom: '1px solid #E2E8F0' }}>
                      {formatProcurementSummary(metrics.procurement.previous, unitLower)}
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', fontWeight: 700, borderBottom: '1px solid #E2E8F0' }}>
                      {formatProcurementSummary(metrics.procurement.current, unitLower)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.procurement.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      {metrics.procurement.isMissing
                        ? '—'
                        : formatProcurementSummary(metrics.procurement.absChange, unitLower, true)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.procurement.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', justifyContent: 'flex-end' }}>
                        {!metrics.procurement.isMissing && (
                          <TrendArrow direction={metrics.procurement.direction} size={density.arrowSize - 1} />
                        )}
                        <span>{metrics.procurement.pctLabel}</span>
                      </span>
                    </td>
                  </tr>
                  <tr style={{ backgroundColor: '#F5F8FA' }}>
                    <td style={{ padding: density.cellPad, fontWeight: 600, borderBottom: '1px solid #E2E8F0' }}>
                      Average Fat
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', borderBottom: '1px solid #E2E8F0' }}>
                      {metrics.avgFat.previous !== null ? `${metrics.avgFat.previous.toFixed(2)}%` : '—'}
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', fontWeight: 700, borderBottom: '1px solid #E2E8F0' }}>
                      {metrics.avgFat.current !== null ? `${metrics.avgFat.current.toFixed(2)}%` : '—'}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.avgFat.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      {formatPP(metrics.avgFat.absChange)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.avgFat.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', justifyContent: 'flex-end' }}>
                        {!metrics.avgFat.isMissing && (
                          <TrendArrow direction={metrics.avgFat.direction} size={density.arrowSize - 1} />
                        )}
                        <span>{metrics.avgFat.movementStatus}</span>
                      </span>
                    </td>
                  </tr>
                  <tr style={{ backgroundColor: '#FFFFFF' }}>
                    <td style={{ padding: density.cellPad, fontWeight: 600, borderBottom: '1px solid #E2E8F0' }}>
                      Average SNF
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', borderBottom: '1px solid #E2E8F0' }}>
                      {metrics.avgSnf.previous !== null ? `${metrics.avgSnf.previous.toFixed(2)}%` : '—'}
                    </td>
                    <td style={{ padding: density.cellPad, textAlign: 'right', fontWeight: 700, borderBottom: '1px solid #E2E8F0' }}>
                      {metrics.avgSnf.current !== null ? `${metrics.avgSnf.current.toFixed(2)}%` : '—'}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.avgSnf.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      {formatPP(metrics.avgSnf.absChange)}
                    </td>
                    <td
                      style={{
                        padding: density.cellPad,
                        textAlign: 'right',
                        fontWeight: 700,
                        color: getDirectionColor(metrics.avgSnf.direction),
                        borderBottom: '1px solid #E2E8F0',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', justifyContent: 'flex-end' }}>
                        {!metrics.avgSnf.isMissing && (
                          <TrendArrow direction={metrics.avgSnf.direction} size={density.arrowSize - 1} />
                        )}
                        <span>{metrics.avgSnf.movementStatus}</span>
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
            <div style={{ fontSize: density.obsFont, color: '#334155', marginTop: '2px', lineHeight: 1.25 }}>
              <strong>Observation:</strong> {observations.procurementObs}
            </div>
          </div>
        </div>

        {/* Section 03: Union-wise procurement movement */}
        <div>
          <SectionHeading num="03" title="Union-wise procurement movement" density={density} />
          <UnionMovementTable unionsRanked={unions.ranked} unit={unit} density={density} />
        </div>

        {/* Section 04: Action points */}
        <div>
          <SectionHeading num="04" title="Action points" density={density} />
          <ActionPointsTable actionPoints={scopedActionPoints} density={density} />
        </div>
      </div>

      {/* Footer */}
      <div
        style={{
          borderTop: '1px solid #E2E8F0',
          paddingTop: '3px',
          marginTop: '3px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          fontSize: '6.3pt',
          color: '#647482',
          letterSpacing: '0.03em',
          lineHeight: 1.25,
        }}
      >
        <div>
          <div>
            {config.reportTitle ? config.reportTitle.toUpperCase() : 'DAT & BMC PROCUREMENT PERFORMANCE'}
          </div>
          <div style={{ fontSize: '6pt', color: '#475569', fontWeight: 600, marginTop: '1px', letterSpacing: '0.01em' }}>
            Report Generated On: {formatReportTimestampIST(generatedAt || new Date())}
          </div>
          <div style={{ fontSize: '5.5pt', color: '#7A8A99', fontStyle: 'italic', marginTop: '0.5px', letterSpacing: '0.01em' }}>
            This figure may be subject to change.*
          </div>
        </div>
        <span style={{ whiteSpace: 'nowrap' }}>
          DAT &amp; BMC PROCUREMENT PERFORMANCE  |  {orgName.toUpperCase()}
        </span>
      </div>
    </div>
  );
}
