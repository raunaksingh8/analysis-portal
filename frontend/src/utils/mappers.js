import { parseNumericInput } from './formatters.js';

/**
 * Convert a PostgreSQL numeric/integer value (string or number) into a clean string
 * for controlled form inputs, preserving 0 and keeping null/undefined as ''.
 */
export function toFormString(value) {
  if (value === null || value === undefined || value === '') return '';
  const num = Number(value);
  if (!Number.isFinite(num)) return '';
  return String(num);
}

/**
 * Convert a controlled form input value to a finite JavaScript number for PUT APIs,
 * returning null if blank/missing.
 */
export function toApiNumber(value) {
  return parseNumericInput(value);
}

/**
 * Map union master + current/previous report union rows into frontend union rows
 * while preserving union_id UUIDs for saving.
 */
function buildUnionRows(unionMaster = [], currRows = [], prevRows = [], isDat = false) {
  const currById = new Map(currRows.map((r) => [r.union_id, r]));
  const prevById = new Map(prevRows.map((r) => [r.union_id, r]));

  const baseList =
    unionMaster.length > 0
      ? unionMaster
      : currRows.map((r) => ({ id: r.union_id, un_no: r.un_no, un_name: r.un_name }));

  const seenIds = new Set();
  const rows = baseList.map((u, idx) => {
    seenIds.add(u.id);
    const curr = currById.get(u.id);
    const prev = prevById.get(u.id);

    return {
      id: `${isDat ? 'dat' : 'bmc'}-${u.id || idx}`,
      unionId: u.id,
      unNo: u.un_no || '',
      name: u.un_name || curr?.un_name || prev?.un_name || `Union ${idx + 1}`,
      prevProcurement: toFormString(prev?.current_milk_procurement),
      currProcurement: toFormString(curr?.current_milk_procurement),
      prevFarmers: isDat ? toFormString(prev?.current_farmer_count) : '',
      currFarmers: isDat ? toFormString(curr?.current_farmer_count) : '',
      prevFat: toFormString(prev?.current_average_fat),
      currFat: toFormString(curr?.current_average_fat),
      prevSnf: toFormString(prev?.current_average_snf),
      currSnf: toFormString(curr?.current_average_snf),
    };
  });

  // Include any extra rows returned by API not in unionMaster
  for (const r of currRows) {
    if (!seenIds.has(r.union_id)) {
      seenIds.add(r.union_id);
      const prev = prevById.get(r.union_id);
      rows.push({
        id: `${isDat ? 'dat' : 'bmc'}-${r.union_id}`,
        unionId: r.union_id,
        unNo: r.un_no || '',
        name: r.un_name || prev?.un_name || 'Union',
        prevProcurement: toFormString(prev?.current_milk_procurement),
        currProcurement: toFormString(r.current_milk_procurement),
        prevFarmers: isDat ? toFormString(prev?.current_farmer_count) : '',
        currFarmers: isDat ? toFormString(r.current_farmer_count) : '',
        prevFat: toFormString(prev?.current_average_fat),
        currFat: toFormString(r.current_average_fat),
        prevSnf: toFormString(prev?.current_average_snf),
        currSnf: toFormString(r.current_average_snf),
      });
    }
  }

  return rows;
}

/**
 * Map fetched backend current & previous report data into the existing frontend formData shape.
 */
export function mapBackendDataToFormState({
  existingFormData,
  unionMaster = [],
  currentReport = null,
  previousReport = null,
  currDatKpi = null,
  prevDatKpi = null,
  currDatUnions = [],
  prevDatUnions = [],
  currBmcKpi = null,
  prevBmcKpi = null,
  currBmcUnions = [],
  prevBmcUnions = [],
}) {
  return {
    config: {
      ...existingFormData.config,
      prevStart: previousReport?.start_date || existingFormData.config.prevStart || '',
      prevEnd: previousReport?.end_date || existingFormData.config.prevEnd || '',
      currentStart: currentReport?.start_date || existingFormData.config.currentStart || '',
      currentEnd: currentReport?.end_date || existingFormData.config.currentEnd || '',
    },
    dat: {
      ...existingFormData.dat,
      prevActiveDcs: toFormString(prevDatKpi?.current_active_dcs),
      currActiveDcs: toFormString(currDatKpi?.current_active_dcs),
      prevActiveFarmers: toFormString(prevDatKpi?.current_farmer_count),
      currActiveFarmers: toFormString(currDatKpi?.current_farmer_count),
      prevTotalAmount: toFormString(prevDatKpi?.current_total_amount),
      currTotalAmount: toFormString(currDatKpi?.current_total_amount),
      prevProcurement: toFormString(prevDatKpi?.current_milk_procurement),
      currProcurement: toFormString(currDatKpi?.current_milk_procurement),
      prevFat: toFormString(prevDatKpi?.current_average_fat),
      currFat: toFormString(currDatKpi?.current_average_fat),
      prevSnf: toFormString(prevDatKpi?.current_average_snf),
      currSnf: toFormString(currDatKpi?.current_average_snf),
    },
    bmc: {
      ...existingFormData.bmc,
      prevActiveDcs: toFormString(prevBmcKpi?.current_active_dcs),
      currActiveDcs: toFormString(currBmcKpi?.current_active_dcs),
      prevActiveFarmers: toFormString(prevBmcKpi?.current_farmer_count),
      currActiveFarmers: toFormString(currBmcKpi?.current_farmer_count),
      prevProcurement: toFormString(prevBmcKpi?.current_milk_procurement),
      currProcurement: toFormString(currBmcKpi?.current_milk_procurement),
      prevFat: toFormString(prevBmcKpi?.current_average_fat),
      currFat: toFormString(currBmcKpi?.current_average_fat),
      prevSnf: toFormString(prevBmcKpi?.current_average_snf),
      currSnf: toFormString(currBmcKpi?.current_average_snf),
    },
    datUnions: buildUnionRows(unionMaster, currDatUnions, prevDatUnions, true),
    bmcUnions: buildUnionRows(unionMaster, currBmcUnions, prevBmcUnions, false),
  };
}

export function buildDatKpiPayload(dat) {
  return {
    current_active_dcs: toApiNumber(dat.currActiveDcs),
    current_farmer_count: toApiNumber(dat.currActiveFarmers),
    current_total_amount: toApiNumber(dat.currTotalAmount),
    current_milk_procurement: toApiNumber(dat.currProcurement),
    current_average_fat: toApiNumber(dat.currFat),
    current_average_snf: toApiNumber(dat.currSnf),
  };
}

export function buildBmcKpiPayload(bmc) {
  return {
    current_active_dcs: toApiNumber(bmc.currActiveDcs),
    current_farmer_count: toApiNumber(bmc.currActiveFarmers),
    current_milk_procurement: toApiNumber(bmc.currProcurement),
    current_average_fat: toApiNumber(bmc.currFat),
    current_average_snf: toApiNumber(bmc.currSnf),
  };
}

export function buildDatUnionsPayload(datUnions = [], unionMaster = []) {
  const idByName = new Map(
    unionMaster.map((u) => [String(u.un_name || '').trim().toLowerCase(), u.id])
  );

  return datUnions
    .map((u) => {
      const unionId = u.unionId || idByName.get(String(u.name || '').trim().toLowerCase());
      return {
        union_id: unionId || null,
        current_milk_procurement: toApiNumber(u.currProcurement),
        current_farmer_count: toApiNumber(u.currFarmers),
        current_average_fat: toApiNumber(u.currFat),
        current_average_snf: toApiNumber(u.currSnf),
      };
    })
    .filter(
      (u) =>
        u.union_id &&
        u.current_milk_procurement !== null &&
        u.current_farmer_count !== null &&
        u.current_average_fat !== null &&
        u.current_average_snf !== null
    );
}

export function buildBmcUnionsPayload(bmcUnions = [], unionMaster = []) {
  const idByName = new Map(
    unionMaster.map((u) => [String(u.un_name || '').trim().toLowerCase(), u.id])
  );

  return bmcUnions
    .map((u) => {
      const unionId = u.unionId || idByName.get(String(u.name || '').trim().toLowerCase());
      return {
        union_id: unionId || null,
        current_milk_procurement: toApiNumber(u.currProcurement),
        current_average_fat: toApiNumber(u.currFat),
        current_average_snf: toApiNumber(u.currSnf),
      };
    })
    .filter(
      (u) =>
        u.union_id &&
        u.current_milk_procurement !== null &&
        u.current_average_fat !== null &&
        u.current_average_snf !== null
    );
}

/**
 * Validate union payloads for the active report scope before sending PUT requests,
 * so incomplete or unmatched union rows are never silently dropped.
 */
export function validateSavePayloads(formData, unionMaster = []) {
  const scope = formData?.config?.reportScope || 'BOTH';
  const idByName = new Map(
    unionMaster.map((u) => [String(u.un_name || '').trim().toLowerCase(), u.id])
  );

  const validateUnionList = (rows = [], isDat = false) => {
    const label = isDat ? 'DAT' : 'BMC';
    if (!Array.isArray(rows) || rows.length === 0) {
      return `${label} union-wise data is required before saving.`;
    }

    for (let i = 0; i < rows.length; i += 1) {
      const u = rows[i];
      const unionName = String(u?.name || '').trim() || `Row ${i + 1}`;
      const unionId = u?.unionId || idByName.get(String(u?.name || '').trim().toLowerCase());
      if (!unionId) {
        return `${label} union "${unionName}" is not matched to a valid union in Union Master.`;
      }

      const missing = [];
      if (toApiNumber(u.currProcurement) === null) missing.push('Current Procurement');
      if (isDat && toApiNumber(u.currFarmers) === null) missing.push('Current Farmers');
      if (toApiNumber(u.currFat) === null) missing.push('Current Fat %');
      if (toApiNumber(u.currSnf) === null) missing.push('Current SNF %');

      if (missing.length > 0) {
        return `Incomplete ${label} union data for "${unionName}": missing ${missing.join(', ')}.`;
      }
    }

    return '';
  };

  if (scope !== 'BMC') {
    const datError = validateUnionList(formData?.datUnions, true);
    if (datError) return { valid: false, message: datError };
  }

  if (scope !== 'DAT') {
    const bmcError = validateUnionList(formData?.bmcUnions, false);
    if (bmcError) return { valid: false, message: bmcError };
  }

  return { valid: true, message: '' };
}
