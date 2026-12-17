import { describe, it, expect } from 'vitest';
import {
  parseNumericInput,
  formatIndianNumber,
  formatCurrency,
  formatPP,
  buildReportFilename,
  formatReportTimestampIST,
} from '../formatters.js';
import {
  calculateMetricComparison,
  calculateWeightedQualityFromUnions,
  calculateUnionsAnalysis,
  runFullCalculations,
} from '../calculations.js';
import {
  DEFAULT_THRESHOLDS,
  generateSystemRecommendations,
  mergeActionPoints,
} from '../recommendationEngine.js';
import { createSampleFormState, createBlankFormState } from '../../data/sampleData.js';

describe('Formatters & Missing vs Zero distinction', () => {
  it('distinguishes missing inputs from actual 0', () => {
    expect(parseNumericInput('')).toBeNull();
    expect(parseNumericInput('   ')).toBeNull();
    expect(parseNumericInput(null)).toBeNull();
    expect(parseNumericInput(undefined)).toBeNull();
    expect(parseNumericInput('0')).toBe(0);
    expect(parseNumericInput(0)).toBe(0);
    expect(parseNumericInput('82659928.10')).toBe(82659928.1);
  });

  it('formats Indian numbers and currency accurately', () => {
    expect(formatIndianNumber(559088, 0)).toBe('5,59,088');
    expect(formatCurrency(82659928.1, 2)).toBe('₹8,26,59,928.10');
    expect(formatCurrency(5965233.41, 2, true)).toBe('+₹59,65,233.41');
    expect(formatPP(-0.02)).toBe('−0.02 pp');
    expect(formatPP(0.05)).toBe('+0.05 pp');
    expect(formatPP(0)).toBe('0.00 pp');
  });

  it('builds expected PDF filename', () => {
    const filename = buildReportFilename({
      reportScope: 'BOTH',
      currentStart: '2026-11-21',
      currentEnd: '2026-11-30',
    });
    expect(filename).toBe('DAT_BMC_Procurement_Analysis_21-30_NOV_2026.pdf');
  });

  it('formats report generation timestamp in IST', () => {
    const sampleDate = new Date('2026-12-17T05:00:00Z'); // 10:30 AM IST
    expect(formatReportTimestampIST(sampleDate)).toBe('17-Dec-2026 | 10:30 AM');
  });
});

describe('Metric Comparison Engine', () => {
  it('computes positive growth, negative decline, and no change', () => {
    const pos = calculateMetricComparison({ previousRaw: '1621000', currentRaw: '1751000' });
    expect(pos.absChange).toBe(130000);
    expect(pos.pctChange).toBeCloseTo(8.019741, 4);
    expect(pos.direction).toBe('positive');

    const neg = calculateMetricComparison({ previousRaw: '44347', currentRaw: '42972' });
    expect(neg.absChange).toBe(-1375);
    expect(neg.pctChange).toBeCloseTo(-3.100548, 4);
    expect(neg.direction).toBe('negative');

    const flat = calculateMetricComparison({ previousRaw: '559088', currentRaw: '559088' });
    expect(flat.absChange).toBe(0);
    expect(flat.pctChange).toBe(0);
    expect(flat.direction).toBe('neutral');
    expect(flat.movementStatus).toBe('No change');
  });

  it('evaluates Fat and SNF improvement and decline in pp without treating quality direction blindly', () => {
    const fatImproved = calculateMetricComparison({
      previousRaw: '5.55',
      currentRaw: '5.62',
      isQuality: true,
      beneficialDirection: 'higher',
    });
    expect(fatImproved.absChange).toBeCloseTo(0.07, 4);
    expect(fatImproved.direction).toBe('positive');
    expect(fatImproved.movementStatus).toBe('Improved');

    const snfDeclined = calculateMetricComparison({
      previousRaw: '8.88',
      currentRaw: '8.83',
      isQuality: true,
      beneficialDirection: 'higher',
    });
    expect(snfDeclined.absChange).toBeCloseTo(-0.05, 4);
    expect(snfDeclined.direction).toBe('negative');
    expect(snfDeclined.movementStatus).toBe('Declined');

    // Respects lower-is-better if configured
    const lowerBetter = calculateMetricComparison({
      previousRaw: '5.60',
      currentRaw: '5.50',
      isQuality: true,
      beneficialDirection: 'lower',
    });
    expect(lowerBetter.direction).toBe('positive');
  });

  it('handles zero previous-cycle value without Infinity or NaN', () => {
    const newEntry = calculateMetricComparison({ previousRaw: '0', currentRaw: '5000' });
    expect(newEntry.isZeroPrev).toBe(true);
    expect(newEntry.absChange).toBe(5000);
    expect(newEntry.pctChange).toBeNull();
    expect(newEntry.pctLabel).toBe('New entry');
    expect(newEntry.direction).toBe('positive');

    const zeroBoth = calculateMetricComparison({ previousRaw: '0', currentRaw: '0' });
    expect(zeroBoth.pctChange).toBeNull();
    expect(zeroBoth.pctLabel).toBe('No change');
    expect(zeroBoth.direction).toBe('neutral');
  });

  it('handles missing inputs cleanly', () => {
    const missing = calculateMetricComparison({ previousRaw: '', currentRaw: '100' });
    expect(missing.isMissing).toBe(true);
    expect(missing.direction).toBe('incomplete');
    expect(missing.pctLabel).toBe('—');
  });
});

describe('Union Ranking & Weighted Quality', () => {
  it('never classifies a growing union as declining (fixes DOCX sample classification)', () => {
    // Fixture mirroring the DOCX numbers where two growing unions were mislabeled Top decline
    const docxFixtureUnions = [
      { id: 'u1', name: 'Shahabad DUSS', prevProcurement: '374165.75', currProcurement: '401037.44' },
      { id: 'u2', name: 'Mithila DUSS', prevProcurement: '193192.34', currProcurement: '205403.17' },
      { id: 'u3', name: 'Tirhut DUSS Muzaffarpur', prevProcurement: '177929.31', currProcurement: '196350.47' },
      { id: 'u4', name: 'Kosi Dugdh Utpaadak Sahkari Sangh Ltd Supaul', prevProcurement: '105693.11', currProcurement: '100688.97' },
      { id: 'u5', name: 'Magadh DUSS LTD', prevProcurement: '87837.02', currProcurement: '102402.50' },
      { id: 'u6', name: 'Kosi Dairy Project Purnea', prevProcurement: '92540.16', currProcurement: '92655.89' },
      { id: 'u7', name: 'Union 7', prevProcurement: '81250.00', currProcurement: '88400.00' },
      { id: 'u8', name: 'Union 8', prevProcurement: '96700.00', currProcurement: '103950.00' },
      { id: 'u9', name: 'Union 9', prevProcurement: '74800.00', currProcurement: '71600.00' },
      { id: 'u10', name: 'Union 10', prevProcurement: '68500.00', currProcurement: '67250.00' },
    ];
    const fixtureCalc = calculateUnionsAnalysis(docxFixtureUnions, 'L');

    const datMagadh = fixtureCalc.allInEntryOrder.find((u) => u.name.includes('Magadh'));
    const datPurnea = fixtureCalc.allInEntryOrder.find((u) => u.name.includes('Purnea'));
    expect(datMagadh.netChange).toBeGreaterThan(0);
    expect(datMagadh.group).not.toBe('Top decline');
    expect(datMagadh.group).not.toBe('Decline');
    expect(datPurnea.netChange).toBeGreaterThan(0);
    expect(datPurnea.group).not.toBe('Top decline');

    const sample = createSampleFormState();
    const calc = runFullCalculations(sample);

    // Only unions with negative netChange can be Top decline / Decline
    calc.dat.unions.ranked.forEach((u) => {
      if (u.group === 'Top decline' || u.group === 'Decline') {
        expect(u.netChange).toBeLessThan(0);
      }
      if (u.group === 'Top increase' || u.group === 'Increase') {
        expect(u.netChange).toBeGreaterThan(0);
      }
    });

    // All 10 unions retained in ranked output
    expect(calc.dat.unions.ranked).toHaveLength(10);
    expect(calc.dat.unions.topIncreases).toHaveLength(3);
    expect(calc.dat.unions.topDeclines).toHaveLength(3);
  });

  it('supports > 10 unions and handles quantity-weighted Fat & SNF', () => {
    const unions = Array.from({ length: 13 }, (_, i) => ({
      id: `u-${i}`,
      name: `Union ${i + 1}`,
      prevProcurement: String(10000 + i * 1000),
      currProcurement: i < 2 ? String(9000 + i * 1000) : String(11500 + i * 1200),
      prevFat: '5.00',
      currFat: i === 0 ? '6.00' : '5.20',
      prevSnf: '8.50',
      currSnf: '8.55',
    }));

    const analysis = calculateUnionsAnalysis(unions, 'L');
    expect(analysis.ranked).toHaveLength(13);
    expect(analysis.topIncreases).toHaveLength(3);
    expect(analysis.topDeclines).toHaveLength(2); // Only 2 unions declined!

    const weighted = calculateWeightedQualityFromUnions([
      { prevProcurement: '100', currProcurement: '100', prevFat: '4.00', currFat: '4.00', prevSnf: '8.00', currSnf: '8.00' },
      { prevProcurement: '300', currProcurement: '300', prevFat: '6.00', currFat: '6.00', prevSnf: '9.00', currSnf: '9.00' },
    ]);
    expect(weighted.prevWeightedFat).toBe(5.5); // (100*4 + 300*6)/400 = 5.5
    expect(weighted.prevWeightedSnf).toBe(8.75); // (100*8 + 300*9)/400 = 8.75
  });
});

describe('Recommendation Engine & Action Point Edit Preservation', () => {
  it('generates no action points when data is blank or flat/healthy with no triggers', () => {
    const blank = createBlankFormState();
    const blankCalc = runFullCalculations(blank);
    const blankRecs = generateSystemRecommendations(blankCalc, DEFAULT_THRESHOLDS, 'BOTH');
    expect(blankRecs.DAT).toHaveLength(0);
    expect(blankRecs.BMC).toHaveLength(0);
  });

  it('preserves BMC farmer participation analysis and computes DAT union-wise farmer counts', () => {
    const sample = createSampleFormState();
    const calc = runFullCalculations(sample);
    const recs = generateSystemRecommendations(calc, DEFAULT_THRESHOLDS, 'BOTH');

    // BMC farmer functionality restored
    expect(recs.DAT.some((r) => r.ruleKey.includes('farmer'))).toBe(true);
    expect(recs.BMC.some((r) => r.ruleKey.includes('farmer'))).toBe(true);
    expect(calc.bmc.observations.participationObs.toLowerCase()).toContain('farmer');

    // DAT union-wise farmer counts
    const firstDatUnion = calc.dat.unions.allInEntryOrder[0];
    expect(firstDatUnion.farmers.previous).toBe(9240);
    expect(firstDatUnion.farmers.current).toBe(9680);
    expect(firstDatUnion.farmers.absChange).toBe(440);
    expect(firstDatUnion.farmers.pctChange).toBeCloseTo(4.7619, 3);
    expect(firstDatUnion.farmers.direction).toBe('positive');

    const flatUnion = calc.dat.unions.allInEntryOrder.find((u) => u.farmers.absChange === 0);
    expect(flatUnion.farmers.direction).toBe('neutral');
  });

  it('preserves user edits, keeps removed rules excluded, and keeps manual items on recalculation', () => {
    const sample = createSampleFormState();
    const calc1 = runFullCalculations(sample);
    const recs1 = generateSystemRecommendations(calc1, DEFAULT_THRESHOLDS, 'DAT');

    let actionPoints = mergeActionPoints([], recs1.DAT, []);
    expect(actionPoints.length).toBeGreaterThan(2);

    // User edits first item and removes second item
    const firstId = actionPoints[0].id;
    const secondRuleKey = actionPoints[1].sourceRuleKey;

    actionPoints = actionPoints
      .map((ap) =>
        ap.id === firstId
          ? { ...ap, observation: 'CUSTOM EDITED OBSERVATION', isUserEdited: true, priority: 'LOW' }
          : ap
      )
      .filter((ap) => ap.sourceRuleKey !== secondRuleKey);

    const removedKeys = [secondRuleKey];

    // User adds a manual action point
    actionPoints.push({
      id: 'manual-1',
      sourceRuleKey: null,
      scope: 'DAT',
      isManual: true,
      isUserEdited: true,
      priority: 'HIGH',
      observation: 'Manual audit item',
      recommendedAction: 'Verify chilling centre logs.',
      responsibility: 'QA Team',
    });

    // Now user changes numerical figures and recalculates
    sample.dat.currProcurement = '1800000';
    const calc2 = runFullCalculations(sample);
    const recs2 = generateSystemRecommendations(calc2, DEFAULT_THRESHOLDS, 'DAT');
    const mergedAfterRecalc = mergeActionPoints(actionPoints, recs2.DAT, removedKeys);

    // Edited item must retain custom text & priority
    const editedItem = mergedAfterRecalc.find((a) => a.id === firstId);
    expect(editedItem.observation).toBe('CUSTOM EDITED OBSERVATION');
    expect(editedItem.priority).toBe('LOW');

    // Removed rule must NOT be restored
    expect(mergedAfterRecalc.some((a) => a.sourceRuleKey === secondRuleKey)).toBe(false);

    // Manual item must remain
    expect(mergedAfterRecalc.some((a) => a.id === 'manual-1')).toBe(true);
  });
});
