import {
  formatIndianNumber,
  formatIndianFlexible,
  formatPP,
} from './formatters.js';

export const DEFAULT_THRESHOLDS = {
  unionDeclinePct: 0, // Any union procurement decline > 0% (e.g. changePct < -0)
  unionDeclineHighPct: 2, // Decline >= 2% triggers HIGH priority
  overallDeclinePct: 0, // Overall procurement decline > 0%
  farmerDeclineHighPct: 2.5, // Farmer decline >= 2.5% -> HIGH
  farmerDeclineMedPct: 0.5, // Farmer decline >= 0.5% -> MEDIUM
  dcsDeclineMedPct: 1.0, // Active DCS decline >= 1% -> MEDIUM
  qualityDeclinePp: 0.01, // Fat or SNF drop >= 0.01 pp -> triggers quality alert
  qualityDeclineHighPp: 0.10, // Fat or SNF drop >= 0.10 pp -> HIGH
  strongGrowthPct: 7.0, // Union growth >= 7.0% -> strong growth highlight
  belowNetworkMinGapPct: 4.0, // Union grows, but >= 4.0 pp below network growth
};

/**
 * Configurable rule library metadata for transparency and threshold tuning.
 */
export const RECOMMENDATION_RULE_LIBRARY = [
  {
    id: 'overall-procurement-decline',
    name: 'Overall Procurement Decline',
    metric: 'Total Milk Procurement',
    triggerCondition: 'Overall procurement declines beyond configured threshold',
    thresholdKey: 'overallDeclinePct',
    priority: 'HIGH',
    responsibility: 'Procurement Team / Unions',
  },
  {
    id: 'union-procurement-decline',
    name: 'Union Procurement Decline',
    metric: 'Union Milk Procurement',
    triggerCondition: 'Union procurement declines beyond configured threshold',
    thresholdKey: 'unionDeclinePct',
    priority: 'HIGH / MEDIUM',
    responsibility: 'Concerned Union',
  },
  {
    id: 'farmer-participation-decline',
    name: 'Farmer Participation Decline',
    metric: 'Active Farmers / Active DCS',
    triggerCondition: 'Active farmers decline beyond configured HIGH or MEDIUM threshold',
    thresholdKey: 'farmerDeclineHighPct',
    priority: 'HIGH / MEDIUM',
    responsibility: 'Field Operations / Concerned Union',
  },
  {
    id: 'quality-decline',
    name: 'Quality Decline (Fat / SNF)',
    metric: 'Average Fat (%) / SNF (%)',
    triggerCondition: 'Average Fat or SNF declines beyond configured pp threshold',
    thresholdKey: 'qualityDeclinePp',
    priority: 'MEDIUM / HIGH',
    responsibility: 'Quality / Union',
  },
  {
    id: 'strong-procurement-growth',
    name: 'Strong Procurement Growth',
    metric: 'Union Milk Procurement',
    triggerCondition: 'Union procurement growth meets or exceeds strong growth threshold',
    thresholdKey: 'strongGrowthPct',
    priority: 'MEDIUM',
    responsibility: 'Procurement / Best-Practice Sharing',
  },
  {
    id: 'below-network-growth',
    name: 'Below-Network Growth',
    metric: 'Union vs Overall Growth',
    triggerCondition: 'Union grows positively but trails overall network growth beyond gap threshold',
    thresholdKey: 'belowNetworkMinGapPct',
    priority: 'LOW',
    responsibility: 'Concerned Union',
  },
];

function buildSectionRecommendations(sectionKey, sectionCalc, thresholds) {
  const unit = sectionKey === 'DAT' ? 'L' : 'KG';
  const unitLabel = sectionKey === 'DAT' ? 'L' : 'kg';
  const { metrics, unions } = sectionCalc;
  const recs = [];

  // 1. Farmer participation & Active DCS decline / stagnation
  const farmers = metrics.activeFarmers;
  const dcs = metrics.activeDcs;
  const proc = metrics.procurement;

  if (!farmers.isMissing && farmers.absChange < 0 && farmers.pctChange !== null) {
    const dropPct = Math.abs(farmers.pctChange);
    if (dropPct >= thresholds.farmerDeclineMedPct) {
      const priority = dropPct >= thresholds.farmerDeclineHighPct ? 'HIGH' : 'MEDIUM';
      let obs = `Active farmers declined by ${dropPct.toFixed(2)}% (${formatIndianNumber(farmers.absChange, 0, true)})`;
      if (!dcs.isMissing && dcs.absChange < 0 && dcs.pctChange !== null) {
        obs += ` and active DCS declined by ${Math.abs(dcs.pctChange).toFixed(2)}% (${formatIndianNumber(dcs.absChange, 0, true)})`;
      }
      if (!proc.isMissing && proc.absChange > 0 && proc.pctChange !== null) {
        obs += `, even though procurement rose by ${proc.pctChange.toFixed(2)}%.`;
      } else {
        obs += ' compared with the previous cycle.';
      }
      recs.push({
        ruleKey: `${sectionKey.toLowerCase()}-farmer-decline`,
        scope: sectionKey,
        ruleId: 'farmer-participation-decline',
        priority,
        observation: obs,
        recommendedAction:
          'Validate farmer participation and identify registered farmers who have stopped procuring milk.',
        responsibility: 'Field Operations / Concerned Unions',
      });
    }
  } else if (
    !farmers.isMissing &&
    farmers.absChange === 0 &&
    !dcs.isMissing &&
    dcs.absChange !== 0
  ) {
    const dcsVerb = dcs.absChange > 0 ? 'increased' : 'declined';
    const dcsPct = dcs.pctChange !== null ? `${Math.abs(dcs.pctChange).toFixed(2)}% ` : '';
    recs.push({
      ruleKey: `${sectionKey.toLowerCase()}-farmer-flat`,
      scope: sectionKey,
      ruleId: 'farmer-participation-decline',
      priority: 'HIGH',
      observation: `Active DCS ${dcsVerb} by ${dcsPct}(${formatIndianNumber(dcs.absChange, 0, true)}), while active farmers remained flat at ${formatIndianNumber(farmers.current, 0)}.`,
      recommendedAction:
        'Verify farmer-level pouring records and confirm whether newly added or active DCS have updated farmer registrations.',
      responsibility: 'Field Operations / Union MIS',
    });
  } else if (!dcs.isMissing && dcs.absChange < 0 && dcs.pctChange !== null) {
    const dcsDrop = Math.abs(dcs.pctChange);
    if (dcsDrop >= thresholds.dcsDeclineMedPct) {
      recs.push({
        ruleKey: `${sectionKey.toLowerCase()}-dcs-decline`,
        scope: sectionKey,
        ruleId: 'farmer-participation-decline',
        priority: dcsDrop >= thresholds.farmerDeclineHighPct ? 'HIGH' : 'MEDIUM',
        observation: `Active DCS declined by ${dcsDrop.toFixed(2)}% (${formatIndianNumber(dcs.absChange, 0, true)}) compared with the previous cycle.`,
        recommendedAction:
          'Verify DCS operational status and follow up on inactive collection centres.',
        responsibility: 'Field Operations / Concerned Unions',
      });
    }
  }

  // 2. Overall procurement decline
  if (!proc.isMissing && proc.absChange < 0 && proc.pctChange !== null) {
    const dropPct = Math.abs(proc.pctChange);
    if (dropPct > thresholds.overallDeclinePct) {
      recs.push({
        ruleKey: `${sectionKey.toLowerCase()}-overall-proc-decline`,
        scope: sectionKey,
        ruleId: 'overall-procurement-decline',
        priority: 'HIGH',
        observation: `Overall ${sectionKey} milk procurement declined by ${dropPct.toFixed(2)}% (${formatIndianFlexible(proc.absChange, 2, true)} ${unitLabel}) compared with the previous cycle.`,
        recommendedAction:
          'Conduct union-level variance review on daily procurement volumes and prioritize recovery plans for declining unions.',
        responsibility: 'Procurement Operations / Unions',
      });
    }
  }

  // 3. Union-wise procurement declines (strictly only unions with netChange < 0)
  unions.allNegative.forEach((u) => {
    const dropPct = u.pctChange !== null ? Math.abs(u.pctChange) : null;
    if (dropPct === null || dropPct > thresholds.unionDeclinePct) {
      const pctText = dropPct !== null ? `${dropPct.toFixed(2)}% ` : '';
      const priority =
        dropPct !== null && dropPct >= thresholds.unionDeclineHighPct ? 'HIGH' : 'MEDIUM';
      recs.push({
        ruleKey: `${sectionKey.toLowerCase()}-union-decline-${u.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        scope: sectionKey,
        ruleId: 'union-procurement-decline',
        priority,
        observation: `Milk procurement declined by ${pctText}(${formatIndianFlexible(u.netChange, 2, true)} ${unitLabel}) in ${u.name}.`,
        recommendedAction:
          'Review daily procurement trends and identify DCS/farmer-level reasons for the decline. Prepare a recovery plan.',
        responsibility: u.name,
      });
    }
  });

  // 4. Overall quality decline (Fat / SNF in pp)
  const fat = metrics.avgFat;
  const snf = metrics.avgSnf;
  const fatDrop =
    !fat.isMissing && fat.direction === 'negative' ? Math.abs(fat.absChange) : 0;
  const snfDrop =
    !snf.isMissing && snf.direction === 'negative' ? Math.abs(snf.absChange) : 0;

  const fatTriggered = fatDrop >= thresholds.qualityDeclinePp;
  const snfTriggered = snfDrop >= thresholds.qualityDeclinePp;

  if (fatTriggered || snfTriggered) {
    const maxDrop = Math.max(fatTriggered ? fatDrop : 0, snfTriggered ? snfDrop : 0);
    const priority = maxDrop >= thresholds.qualityDeclineHighPp ? 'HIGH' : 'MEDIUM';

    let obs = '';
    if (fatTriggered && snfTriggered) {
      obs = `Average Fat declined by ${fatDrop.toFixed(2)} pp (${fat.previous.toFixed(2)}% to ${fat.current.toFixed(2)}%) and SNF declined by ${snfDrop.toFixed(2)} pp (${snf.previous.toFixed(2)}% to ${snf.current.toFixed(2)}%).`;
    } else if (fatTriggered) {
      const snfClause =
        !snf.isMissing && snf.absChange === 0
          ? `, while SNF remained unchanged at ${snf.current.toFixed(2)}%.`
          : !snf.isMissing && snf.direction === 'positive'
            ? `, while SNF improved by ${formatPP(snf.absChange, true)}.`
            : '.';
      obs = `Average Fat declined by ${fatDrop.toFixed(2)} pp (${fat.previous.toFixed(2)}% to ${fat.current.toFixed(2)}%)${snfClause}`;
    } else {
      const fatClause =
        !fat.isMissing && fat.absChange === 0
          ? `, while Fat remained unchanged at ${fat.current.toFixed(2)}%.`
          : !fat.isMissing && fat.direction === 'positive'
            ? `, while Fat improved by ${formatPP(fat.absChange, true)}.`
            : '.';
      obs = `Average SNF declined by ${snfDrop.toFixed(2)} pp (${snf.previous.toFixed(2)}% to ${snf.current.toFixed(2)}%)${fatClause}`;
    }

    recs.push({
      ruleKey: `${sectionKey.toLowerCase()}-quality-decline`,
      scope: sectionKey,
      ruleId: 'quality-decline',
      priority,
      observation: obs,
      recommendedAction:
        'Review collection-point quality trends and investigate recurring deviations.',
      responsibility: 'Quality / Union',
    });
  }

  // 5. Union-level Fat or SNF quality drops exceeding 0.15 pp
  const unionQualityDrops = unions.allInEntryOrder.filter((u) => {
    const fd = !u.fat.isMissing && u.fat.direction === 'negative' ? Math.abs(u.fat.absChange) : 0;
    const sd = !u.snf.isMissing && u.snf.direction === 'negative' ? Math.abs(u.snf.absChange) : 0;
    return fd >= 0.15 || sd >= 0.15;
  });
  if (unionQualityDrops.length > 0) {
    const details = unionQualityDrops
      .slice(0, 3)
      .map((u) => {
        const parts = [];
        if (!u.fat.isMissing && u.fat.direction === 'negative' && Math.abs(u.fat.absChange) >= 0.15) {
          parts.push(`Fat ${formatPP(u.fat.absChange, true)}`);
        }
        if (!u.snf.isMissing && u.snf.direction === 'negative' && Math.abs(u.snf.absChange) >= 0.15) {
          parts.push(`SNF ${formatPP(u.snf.absChange, true)}`);
        }
        return `${u.name} (${parts.join(', ')})`;
      })
      .join('; ');
    recs.push({
      ruleKey: `${sectionKey.toLowerCase()}-union-quality-drop`,
      scope: sectionKey,
      ruleId: 'quality-decline',
      priority: 'MEDIUM',
      observation: `Notable union-level quality dip observed in ${details}.`,
      recommendedAction:
        'Review collection-point quality trends and calibrate testing equipment at affected DCS/BMC locations.',
      responsibility: 'Quality / Concerned Unions',
    });
  }

  // 6. Strong procurement growth highlight
  const strongGrowers = unions.allPositive
    .filter((u) => u.pctChange !== null && u.pctChange >= thresholds.strongGrowthPct)
    .sort((a, b) => (b.pctChange ?? 0) - (a.pctChange ?? 0))
    .slice(0, 3);

  if (strongGrowers.length > 0) {
    const listText = strongGrowers
      .map((u) => `${u.name} (+${u.pctChange.toFixed(2)}%)`)
      .join(', ');
    recs.push({
      ruleKey: `${sectionKey.toLowerCase()}-strong-growth`,
      scope: sectionKey,
      ruleId: 'strong-procurement-growth',
      priority: 'MEDIUM',
      observation: `Strong procurement growth: ${listText}.`,
      recommendedAction:
        'Identify contributing practices and assess whether they can be replicated across other unions.',
      responsibility: 'Procurement / Best-Practice Sharing',
    });
  }

  // 7. Below-network growth (union grew > 0, but lagged overall network growth significantly)
  if (!proc.isMissing && proc.pctChange !== null && proc.pctChange > 0) {
    const networkGrowth = proc.pctChange;
    const laggards = unions.allPositive
      .filter(
        (u) =>
          u.pctChange !== null &&
          u.pctChange >= 0 &&
          networkGrowth - u.pctChange >= thresholds.belowNetworkMinGapPct
      )
      .sort((a, b) => (a.pctChange ?? 0) - (b.pctChange ?? 0))
      .slice(0, 2);

    laggards.forEach((u) => {
      recs.push({
        ruleKey: `${sectionKey.toLowerCase()}-below-network-${u.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        scope: sectionKey,
        ruleId: 'below-network-growth',
        priority: 'LOW',
        observation: `${u.name} grew by +${u.pctChange.toFixed(2)}%, below the overall network growth of +${networkGrowth.toFixed(2)}%.`,
        recommendedAction:
          'Review the factors contributing to comparatively lower procurement growth and identify opportunities for improvement.',
        responsibility: u.name,
      });
    });
  }

  return recs;
}

/**
 * Generate all system recommendations for active scopes.
 */
export function generateSystemRecommendations(calculations, thresholds = DEFAULT_THRESHOLDS, reportScope = 'BOTH') {
  const datRecs =
    reportScope === 'BMC'
      ? []
      : buildSectionRecommendations('DAT', calculations.dat, thresholds);
  const bmcRecs =
    reportScope === 'DAT'
      ? []
      : buildSectionRecommendations('BMC', calculations.bmc, thresholds);

  return {
    DAT: datRecs,
    BMC: bmcRecs,
  };
}

/**
 * Merge newly calculated system recommendations into the user-approved action points list
 * WITHOUT restoring removed system recommendations and WITHOUT overwriting manually edited items.
 */
export function mergeActionPoints(existingList = [], newSystemRecs = [], removedRuleKeys = []) {
  const removedSet = new Set(removedRuleKeys);
  const newByRuleKey = new Map(newSystemRecs.map((r) => [r.ruleKey, r]));

  const merged = [];
  const seenRuleKeys = new Set();

  // 1. Preserve existing user items in their current order
  for (const item of existingList) {
    if (item.isManual) {
      merged.push(item);
      continue;
    }

    if (item.sourceRuleKey) {
      if (removedSet.has(item.sourceRuleKey)) {
        continue;
      }

      const fresh = newByRuleKey.get(item.sourceRuleKey);
      if (item.isUserEdited) {
        // Keep user edits untouched even if recalculated
        merged.push(item);
        seenRuleKeys.add(item.sourceRuleKey);
      } else if (fresh) {
        // Update unedited auto recommendation with latest calculated values
        merged.push({
          ...item,
          priority: fresh.priority,
          observation: fresh.observation,
          recommendedAction: fresh.recommendedAction,
          responsibility: fresh.responsibility,
        });
        seenRuleKeys.add(item.sourceRuleKey);
      }
      // If !item.isUserEdited and !fresh, the condition is no longer triggered -> drop stale auto item
    } else {
      merged.push(item);
    }
  }

  // 2. Append newly triggered system recommendations not already present and not previously removed
  for (const rec of newSystemRecs) {
    if (!removedSet.has(rec.ruleKey) && !seenRuleKeys.has(rec.ruleKey)) {
      merged.push({
        id: `ap-${rec.ruleKey}-${Math.random().toString(36).slice(2, 7)}`,
        sourceRuleKey: rec.ruleKey,
        scope: rec.scope,
        isManual: false,
        isUserEdited: false,
        priority: rec.priority,
        observation: rec.observation,
        recommendedAction: rec.recommendedAction,
        responsibility: rec.responsibility,
      });
    }
  }

  // Sort by Priority (HIGH -> MEDIUM -> LOW) while preserving relative order
  const rank = { HIGH: 0, MEDIUM: 1, LOW: 2 };
  return merged.sort((a, b) => (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3));
}
