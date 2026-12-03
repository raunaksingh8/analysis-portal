import {
  parseNumericInput,
  formatIndianNumber,
  formatIndianFlexible,
  formatCurrency,
  formatCurrencyCompact,
  formatProcurementSummary,
  formatPercent,
  formatPP,
} from './formatters.js';

const EPSILON = 1e-9;

function cleanFloat(val) {
  if (val === null || val === undefined || !Number.isFinite(val)) return null;
  if (Math.abs(val) < EPSILON) return 0;
  return Number(val.toFixed(6));
}

/**
 * Evaluate a metric comparison between previous and current cycle.
 * Supports direction-of-benefit evaluation ('higher' is good vs 'lower' is good).
 */
export function calculateMetricComparison({
  previousRaw,
  currentRaw,
  isQuality = false,
  beneficialDirection = 'higher',
}) {
  const prev = parseNumericInput(previousRaw);
  const curr = parseNumericInput(currentRaw);

  if (prev === null || curr === null) {
    return {
      previous: prev,
      current: curr,
      absChange: null,
      pctChange: null,
      isMissing: true,
      isZeroPrev: prev === 0,
      direction: 'incomplete', // 'positive' | 'negative' | 'neutral' | 'incomplete'
      movementStatus: 'Incomplete',
      pctLabel: '—',
    };
  }

  const absChange = cleanFloat(curr - prev);
  const isZeroChange = absChange === 0;

  let pctChange = null;
  let pctLabel = 'N/A';

  if (prev === 0) {
    if (curr === 0) {
      pctChange = null;
      pctLabel = 'No change';
    } else if (curr > 0) {
      pctChange = null;
      pctLabel = 'New entry';
    } else {
      pctChange = null;
      pctLabel = 'N/A';
    }
  } else {
    pctChange = cleanFloat((absChange / Math.abs(prev)) * 100);
    pctLabel = formatPercent(pctChange, true);
  }

  let direction = 'neutral';
  if (!isZeroChange) {
    const isIncrease = absChange > 0;
    if (beneficialDirection === 'lower') {
      direction = isIncrease ? 'negative' : 'positive';
    } else {
      direction = isIncrease ? 'positive' : 'negative';
    }
  }

  let movementStatus = 'No change';
  if (isQuality) {
    if (direction === 'positive') movementStatus = 'Improved';
    else if (direction === 'negative') movementStatus = 'Declined';
    else movementStatus = 'Stable';
  } else {
    if (prev === 0 && curr > 0) movementStatus = 'New entry';
    else if (absChange > 0) movementStatus = 'Increase';
    else if (absChange < 0) movementStatus = 'Decline';
    else movementStatus = 'No change';
  }

  return {
    previous: prev,
    current: curr,
    absChange,
    pctChange,
    isMissing: false,
    isZeroPrev: prev === 0,
    isQuality,
    beneficialDirection,
    direction,
    movementStatus,
    pctLabel,
  };
}

/**
 * Compute quantity-weighted average Fat (%) and SNF (%) from union rows
 * whenever underlying quantity and quality figures are available.
 */
export function calculateWeightedQualityFromUnions(unions = []) {
  let prevFatNum = 0;
  let prevFatDen = 0;
  let currFatNum = 0;
  let currFatDen = 0;
  let prevSnfNum = 0;
  let prevSnfDen = 0;
  let currSnfNum = 0;
  let currSnfDen = 0;

  unions.forEach((u) => {
    const pQty = parseNumericInput(u.prevProcurement);
    const cQty = parseNumericInput(u.currProcurement);
    const pFat = parseNumericInput(u.prevFat);
    const cFat = parseNumericInput(u.currFat);
    const pSnf = parseNumericInput(u.prevSnf);
    const cSnf = parseNumericInput(u.currSnf);

    if (pQty !== null && pQty > 0 && pFat !== null) {
      prevFatNum += pQty * pFat;
      prevFatDen += pQty;
    }
    if (cQty !== null && cQty > 0 && cFat !== null) {
      currFatNum += cQty * cFat;
      currFatDen += cQty;
    }
    if (pQty !== null && pQty > 0 && pSnf !== null) {
      prevSnfNum += pQty * pSnf;
      prevSnfDen += pQty;
    }
    if (cQty !== null && cQty > 0 && cSnf !== null) {
      currSnfNum += cQty * cSnf;
      currSnfDen += cQty;
    }
  });

  return {
    prevWeightedFat: prevFatDen > 0 ? Number((prevFatNum / prevFatDen).toFixed(2)) : null,
    currWeightedFat: currFatDen > 0 ? Number((currFatNum / currFatDen).toFixed(2)) : null,
    prevWeightedSnf: prevSnfDen > 0 ? Number((prevSnfNum / prevSnfDen).toFixed(2)) : null,
    currWeightedSnf: currSnfDen > 0 ? Number((currSnfNum / currSnfDen).toFixed(2)) : null,
    totalPrevQtyForFat: prevFatDen,
    totalCurrQtyForFat: currFatDen,
    totalPrevQtyForSnf: prevSnfDen,
    totalCurrQtyForSnf: currSnfDen,
  };
}

/**
 * Calculate union-wise procurement movement, quality deltas (in pp),
 * and derive strict Top 3 increases / Top 3 declines rankings.
 * Never classifies a union with positive or zero change as declining.
 */
export function calculateUnionsAnalysis(unions = [], unit = 'L') {
  const computed = unions
    .filter((u) => {
      const hasName = String(u.name || '').trim() !== '';
      const hasAnyValue =
        parseNumericInput(u.prevProcurement) !== null ||
        parseNumericInput(u.currProcurement) !== null;
      return hasName || hasAnyValue;
    })
    .map((u, idx) => {
      const name = String(u.name || '').trim() || `Union ${idx + 1}`;
      const proc = calculateMetricComparison({
        previousRaw: u.prevProcurement,
        currentRaw: u.currProcurement,
        isQuality: false,
        beneficialDirection: 'higher',
      });
      const fat = calculateMetricComparison({
        previousRaw: u.prevFat,
        currentRaw: u.currFat,
        isQuality: true,
        beneficialDirection: 'higher',
      });
      const snf = calculateMetricComparison({
        previousRaw: u.prevSnf,
        currentRaw: u.currSnf,
        isQuality: true,
        beneficialDirection: 'higher',
      });
      const farmers = calculateMetricComparison({
        previousRaw: u.prevFarmers,
        currentRaw: u.currFarmers,
        isQuality: false,
        beneficialDirection: 'higher',
      });

      return {
        id: u.id || `union-${idx}`,
        originalIndex: idx,
        name,
        unit,
        prevProcurement: proc.previous,
        currProcurement: proc.current,
        netChange: proc.absChange,
        pctChange: proc.pctChange,
        pctLabel: proc.pctLabel,
        direction: proc.direction,
        movementStatus: proc.movementStatus,
        isMissing: proc.isMissing,
        isZeroPrev: proc.isZeroPrev,
        farmers,
        fat,
        snf,
        group: 'Incomplete',
        rankCategory: 'incomplete',
        rankPosition: null,
      };
    });

  // Strict separation by actual procurement movement direction
  const positiveUnions = computed
    .filter((u) => !u.isMissing && u.netChange > 0)
    .sort((a, b) => {
      if (b.netChange !== a.netChange) return b.netChange - a.netChange;
      return (b.pctChange ?? 0) - (a.pctChange ?? 0);
    });

  const negativeUnions = computed
    .filter((u) => !u.isMissing && u.netChange < 0)
    .sort((a, b) => {
      if (a.netChange !== b.netChange) return a.netChange - b.netChange;
      return (a.pctChange ?? 0) - (b.pctChange ?? 0);
    });

  const neutralUnions = computed.filter((u) => !u.isMissing && u.netChange === 0);
  const incompleteUnions = computed.filter((u) => u.isMissing);

  positiveUnions.forEach((u, i) => {
    if (i < 3) {
      u.group = 'Top increase';
      u.rankCategory = 'top-increase';
      u.rankPosition = i + 1;
    } else {
      u.group = 'Increase';
      u.rankCategory = 'increase';
      u.rankPosition = i + 1;
    }
  });

  negativeUnions.forEach((u, i) => {
    if (i < 3) {
      u.group = 'Top decline';
      u.rankCategory = 'top-decline';
      u.rankPosition = i + 1;
    } else {
      u.group = 'Decline';
      u.rankCategory = 'decline';
      u.rankPosition = i + 1;
    }
  });

  neutralUnions.forEach((u) => {
    u.group = 'No change';
    u.rankCategory = 'neutral';
  });

  // Ranked order for the report table: Top 3 increases, Top 3 declines, other increases, other declines, neutral, incomplete
  const topIncreases = positiveUnions.slice(0, 3);
  const otherIncreases = positiveUnions.slice(3);
  const topDeclines = negativeUnions.slice(0, 3);
  const otherDeclines = negativeUnions.slice(3);

  const ranked = [
    ...topIncreases,
    ...topDeclines,
    ...otherIncreases,
    ...otherDeclines,
    ...neutralUnions,
    ...incompleteUnions,
  ];

  return {
    allInEntryOrder: computed,
    ranked,
    topIncreases,
    topDeclines,
    allPositive: positiveUnions,
    allNegative: negativeUnions,
    allNeutral: neutralUnions,
    allIncomplete: incompleteUnions,
  };
}

/**
 * Build concise, strictly factual observation sentences for DAT Section 01 and Section 02.
 */
function buildDatObservations(metrics) {
  const { activeDcs, activeFarmers, totalAmount, procurement, avgFat, avgSnf } = metrics;

  const partParts = [];
  if (!activeFarmers.isMissing) {
    if (activeFarmers.absChange === 0) {
      partParts.push(`Active farmers remained flat at ${formatIndianNumber(activeFarmers.current, 0)}`);
    } else {
      const verb = activeFarmers.absChange > 0 ? 'increased' : 'declined';
      const pctText = activeFarmers.pctChange !== null ? `${Math.abs(activeFarmers.pctChange).toFixed(2)}% ` : '';
      partParts.push(
        `Active farmers ${verb} by ${pctText}(${formatIndianNumber(activeFarmers.absChange, 0, true)})`
      );
    }
  }
  if (!activeDcs.isMissing) {
    if (activeDcs.absChange === 0) {
      partParts.push(`active DCS remained flat at ${formatIndianNumber(activeDcs.current, 0)}`);
    } else {
      const verb = activeDcs.absChange > 0 ? 'increased' : 'declined';
      const pctText = activeDcs.pctChange !== null ? `${Math.abs(activeDcs.pctChange).toFixed(2)}% ` : '';
      partParts.push(
        `active DCS ${verb} by ${pctText}(${formatIndianNumber(activeDcs.absChange, 0, true)})`
      );
    }
  }
  let participationObs = partParts.length > 0 ? partParts.join(' and ') : '';
  if (!totalAmount.isMissing) {
    if (totalAmount.absChange === 0) {
      participationObs += participationObs
        ? `, while total amount remained stable at ${formatCurrency(totalAmount.current, 2)}.`
        : `Total amount remained stable at ${formatCurrency(totalAmount.current, 2)}.`;
    } else {
      const amtVerb = totalAmount.absChange > 0 ? 'increased' : 'declined';
      const amtPct = totalAmount.pctChange !== null ? ` by ${Math.abs(totalAmount.pctChange).toFixed(2)}%` : '';
      const amtClause = `total amount ${amtVerb}${amtPct} (${formatCurrencyCompact(totalAmount.absChange, true)})`;
      participationObs += participationObs ? `, while ${amtClause}.` : `${amtClause}.`;
    }
  } else if (participationObs) {
    participationObs += '.';
  }
  if (participationObs) {
    participationObs = participationObs.charAt(0).toUpperCase() + participationObs.slice(1);
  } else {
    participationObs = 'Enter farmer participation figures to generate summary observation.';
  }

  const procParts = [];
  if (!procurement.isMissing) {
    if (procurement.absChange === 0) {
      procParts.push(`Procurement remained unchanged at ${formatProcurementSummary(procurement.current, 'L')}.`);
    } else {
      const verb = procurement.absChange > 0 ? 'rose' : 'declined';
      const pctTxt = procurement.pctChange !== null ? ` by ${Math.abs(procurement.pctChange).toFixed(2)}%` : ` by ${formatProcurementSummary(procurement.absChange, 'L', true)}`;
      procParts.push(`Procurement ${verb}${pctTxt}.`);
    }
  }

  const qualParts = [];
  if (!avgFat.isMissing) {
    if (avgFat.absChange === 0) {
      qualParts.push(`Fat was stable at ${avgFat.current.toFixed(2)}%`);
    } else {
      const verb = avgFat.absChange > 0 ? 'improved' : 'dipped';
      qualParts.push(`Fat ${verb} by ${Math.abs(avgFat.absChange).toFixed(2)} pp`);
    }
  }
  if (!avgSnf.isMissing) {
    if (avgSnf.absChange === 0) {
      qualParts.push(`SNF was stable at ${avgSnf.current.toFixed(2)}%`);
    } else {
      const verb = avgSnf.absChange > 0 ? 'improved' : 'dipped';
      qualParts.push(`SNF ${verb} by ${Math.abs(avgSnf.absChange).toFixed(2)} pp`);
    }
  }
  const qualSentence = qualParts.length > 0 ? `${qualParts.join(', while ')}.` : '';
  const procurementObs = [procParts.join(' '), qualSentence].filter(Boolean).join(' ') ||
    'Enter milk procurement figures to generate summary observation.';

  return { participationObs, procurementObs };
}

/**
 * Build concise, strictly factual observation sentences for BMC Section 01 and Section 02.
 */
function buildBmcObservations(metrics) {
  const { activeDcs, activeFarmers, procurement, avgFat, avgSnf } = metrics;

  const partParts = [];
  if (!activeDcs.isMissing) {
    if (activeDcs.absChange === 0) {
      partParts.push(`Active DCS was flat at ${formatIndianNumber(activeDcs.current, 0)}`);
    } else {
      const verb = activeDcs.absChange > 0 ? 'increased' : 'declined';
      const pctTxt = activeDcs.pctChange !== null ? ` by ${Math.abs(activeDcs.pctChange).toFixed(2)}%` : '';
      partParts.push(`Active DCS ${verb}${pctTxt} (${formatIndianNumber(activeDcs.absChange, 0, true)})`);
    }
  }
  if (!activeFarmers.isMissing) {
    if (activeFarmers.absChange === 0) {
      partParts.push(`active farmers were flat at ${formatIndianNumber(activeFarmers.current, 0)}`);
    } else {
      const verb = activeFarmers.absChange > 0 ? 'increased' : 'declined';
      const pctTxt = activeFarmers.pctChange !== null ? ` by ${Math.abs(activeFarmers.pctChange).toFixed(2)}%` : '';
      partParts.push(`active farmers ${verb}${pctTxt} (${formatIndianNumber(activeFarmers.absChange, 0, true)})`);
    }
  }
  let participationObs = partParts.length === 2
    ? `${partParts[0]}, while ${partParts[1]}.`
    : partParts.length === 1
      ? `${partParts[0]}.`
      : 'Enter DCS participation figures to generate summary observation.';

  const procParts = [];
  if (!procurement.isMissing) {
    if (procurement.absChange === 0) {
      procParts.push(`Procurement remained unchanged at ${formatProcurementSummary(procurement.current, 'KG')}.`);
    } else {
      const verb = procurement.absChange > 0 ? 'rose' : 'declined';
      const pctTxt = procurement.pctChange !== null ? ` by ${Math.abs(procurement.pctChange).toFixed(2)}%` : ` by ${formatProcurementSummary(procurement.absChange, 'KG', true)}`;
      procParts.push(`Procurement ${verb}${pctTxt}.`);
    }
  }

  let qualSentence = '';
  if (!avgFat.isMissing && !avgSnf.isMissing) {
    const fDiff = Number(avgFat.absChange.toFixed(2));
    const sDiff = Number(avgSnf.absChange.toFixed(2));
    if (fDiff === 0 && sDiff === 0) {
      qualSentence = `Fat (${avgFat.current.toFixed(2)}%) and SNF (${avgSnf.current.toFixed(2)}%) remained unchanged.`;
    } else if (fDiff === sDiff && fDiff !== 0) {
      const verb = fDiff > 0 ? 'improved' : 'dipped';
      qualSentence = `Fat and SNF each ${verb} by ${Math.abs(fDiff).toFixed(2)} pp.`;
    } else {
      const fTxt = fDiff === 0 ? `Fat stable at ${avgFat.current.toFixed(2)}%` : `Fat ${fDiff > 0 ? 'improved' : 'dipped'} by ${Math.abs(fDiff).toFixed(2)} pp`;
      const sTxt = sDiff === 0 ? `SNF stable at ${avgSnf.current.toFixed(2)}%` : `SNF ${sDiff > 0 ? 'improved' : 'dipped'} by ${Math.abs(sDiff).toFixed(2)} pp`;
      qualSentence = `${fTxt} and ${sTxt}.`;
    }
  } else {
    const qp = [];
    if (!avgFat.isMissing) {
      qp.push(avgFat.absChange === 0 ? `Fat stable at ${avgFat.current.toFixed(2)}%` : `Fat ${avgFat.absChange > 0 ? 'improved' : 'dipped'} by ${Math.abs(avgFat.absChange).toFixed(2)} pp`);
    }
    if (!avgSnf.isMissing) {
      qp.push(avgSnf.absChange === 0 ? `SNF stable at ${avgSnf.current.toFixed(2)}%` : `SNF ${avgSnf.absChange > 0 ? 'improved' : 'dipped'} by ${Math.abs(avgSnf.absChange).toFixed(2)} pp`);
    }
    if (qp.length) qualSentence = `${qp.join(', ')}.`;
  }

  const procurementObs = [procParts.join(' '), qualSentence].filter(Boolean).join(' ') ||
    'Enter milk procurement figures to generate summary observation.';

  return { participationObs, procurementObs };
}

/**
 * Full calculation pipeline for both DAT and BMC sections.
 */
export function runFullCalculations(formData) {
  // DAT weighted averages from unions (available whenever union quantities & Fat/SNF are entered)
  const datWeighted = calculateWeightedQualityFromUnions(formData.datUnions);
  const bmcWeighted = calculateWeightedQualityFromUnions(formData.bmcUnions);

  const datUseWeighted = Boolean(formData.dat.useWeightedQuality);
  const bmcUseWeighted = Boolean(formData.bmc.useWeightedQuality);

  const datPrevFat = datUseWeighted && datWeighted.prevWeightedFat !== null ? datWeighted.prevWeightedFat : formData.dat.prevFat;
  const datCurrFat = datUseWeighted && datWeighted.currWeightedFat !== null ? datWeighted.currWeightedFat : formData.dat.currFat;
  const datPrevSnf = datUseWeighted && datWeighted.prevWeightedSnf !== null ? datWeighted.prevWeightedSnf : formData.dat.prevSnf;
  const datCurrSnf = datUseWeighted && datWeighted.currWeightedSnf !== null ? datWeighted.currWeightedSnf : formData.dat.currSnf;

  const bmcPrevFat = bmcUseWeighted && bmcWeighted.prevWeightedFat !== null ? bmcWeighted.prevWeightedFat : formData.bmc.prevFat;
  const bmcCurrFat = bmcUseWeighted && bmcWeighted.currWeightedFat !== null ? bmcWeighted.currWeightedFat : formData.bmc.currFat;
  const bmcPrevSnf = bmcUseWeighted && bmcWeighted.prevWeightedSnf !== null ? bmcWeighted.prevWeightedSnf : formData.bmc.prevSnf;
  const bmcCurrSnf = bmcUseWeighted && bmcWeighted.currWeightedSnf !== null ? bmcWeighted.currWeightedSnf : formData.bmc.currSnf;

  const datMetrics = {
    activeDcs: calculateMetricComparison({
      previousRaw: formData.dat.prevActiveDcs,
      currentRaw: formData.dat.currActiveDcs,
    }),
    activeFarmers: calculateMetricComparison({
      previousRaw: formData.dat.prevActiveFarmers,
      currentRaw: formData.dat.currActiveFarmers,
    }),
    totalAmount: calculateMetricComparison({
      previousRaw: formData.dat.prevTotalAmount,
      currentRaw: formData.dat.currTotalAmount,
    }),
    procurement: calculateMetricComparison({
      previousRaw: formData.dat.prevProcurement,
      currentRaw: formData.dat.currProcurement,
    }),
    avgFat: calculateMetricComparison({
      previousRaw: datPrevFat,
      currentRaw: datCurrFat,
      isQuality: true,
      beneficialDirection: formData.dat.fatBeneficialDirection || 'higher',
    }),
    avgSnf: calculateMetricComparison({
      previousRaw: datPrevSnf,
      currentRaw: datCurrSnf,
      isQuality: true,
      beneficialDirection: formData.dat.snfBeneficialDirection || 'higher',
    }),
  };

  const bmcMetrics = {
    activeDcs: calculateMetricComparison({
      previousRaw: formData.bmc.prevActiveDcs,
      currentRaw: formData.bmc.currActiveDcs,
    }),
    activeFarmers: calculateMetricComparison({
      previousRaw: formData.bmc.prevActiveFarmers,
      currentRaw: formData.bmc.currActiveFarmers,
    }),
    procurement: calculateMetricComparison({
      previousRaw: formData.bmc.prevProcurement,
      currentRaw: formData.bmc.currProcurement,
    }),
    avgFat: calculateMetricComparison({
      previousRaw: bmcPrevFat,
      currentRaw: bmcCurrFat,
      isQuality: true,
      beneficialDirection: formData.bmc.fatBeneficialDirection || 'higher',
    }),
    avgSnf: calculateMetricComparison({
      previousRaw: bmcPrevSnf,
      currentRaw: bmcCurrSnf,
      isQuality: true,
      beneficialDirection: formData.bmc.snfBeneficialDirection || 'higher',
    }),
  };

  const datUnions = calculateUnionsAnalysis(formData.datUnions, 'L');
  const bmcUnions = calculateUnionsAnalysis(formData.bmcUnions, 'KG');

  const datObservations = buildDatObservations(datMetrics);
  const bmcObservations = buildBmcObservations(bmcMetrics);

  return {
    dat: {
      metrics: datMetrics,
      weightedQuality: datWeighted,
      unions: datUnions,
      observations: datObservations,
    },
    bmc: {
      metrics: bmcMetrics,
      weightedQuality: bmcWeighted,
      unions: bmcUnions,
      observations: bmcObservations,
    },
  };
}
