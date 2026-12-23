import { describe, it, expect } from 'vitest';
import {
  toFormString,
  toApiNumber,
  mapBackendDataToFormState,
  buildDatKpiPayload,
  buildBmcKpiPayload,
  buildDatUnionsPayload,
  buildBmcUnionsPayload,
  validateSavePayloads,
} from '../mappers.js';
import { createBlankFormState } from '../../data/sampleData.js';

describe('Backend API <-> Frontend Mappers', () => {
  it('converts PostgreSQL numeric strings, zero, and nulls safely', () => {
    expect(toFormString('76699230.56')).toBe('76699230.56');
    expect(toFormString(0)).toBe('0');
    expect(toFormString('0.00')).toBe('0');
    expect(toFormString(null)).toBe('');
    expect(toFormString(undefined)).toBe('');

    expect(toApiNumber('5.59')).toBe(5.59);
    expect(toApiNumber('0')).toBe(0);
    expect(toApiNumber('')).toBeNull();
  });

  it('maps current & previous report API data into formData preserving union_id UUIDs', () => {
    const unionMaster = [
      { id: 'u-uuid-1', un_no: 'U01', un_name: 'Vikramshila Bhagalpur' },
      { id: 'u-uuid-2', un_no: 'U02', un_name: 'Magadh DUSS LTD' },
    ];

    const mapped = mapBackendDataToFormState({
      existingFormData: createBlankFormState(),
      unionMaster,
      currentReport: { report_id: 'r-curr', start_date: '2026-11-21', end_date: '2026-11-30' },
      previousReport: { report_id: 'r-prev', start_date: '2026-11-11', end_date: '2026-11-20' },
      currDatKpi: {
        current_active_dcs: 4833,
        current_farmer_count: 43378,
        current_total_amount: '83808875.41',
        current_milk_procurement: '1776000.00',
        current_average_fat: '5.57',
        current_average_snf: '8.85',
      },
      prevDatKpi: {
        current_active_dcs: 4911,
        current_farmer_count: 44360,
        current_total_amount: '76699230.56',
        current_milk_procurement: '1621000.00',
        current_average_fat: '5.59',
        current_average_snf: '8.85',
      },
      currDatUnions: [
        {
          union_id: 'u-uuid-1',
          current_milk_procurement: '401037.44',
          current_farmer_count: 9680,
          current_average_fat: '5.60',
          current_average_snf: '8.88',
        },
      ],
      prevDatUnions: [
        {
          union_id: 'u-uuid-1',
          current_milk_procurement: '374165.75',
          current_farmer_count: 9240,
          current_average_fat: '5.62',
          current_average_snf: '8.88',
        },
      ],
      currBmcKpi: null, // Simulates 404 No Data found
      prevBmcKpi: null,
      currBmcUnions: [],
      prevBmcUnions: [],
    });

    expect(mapped.config.currentStart).toBe('2026-11-21');
    expect(mapped.config.prevStart).toBe('2026-11-11');
    expect(mapped.dat.currActiveDcs).toBe('4833');
    expect(mapped.dat.prevActiveDcs).toBe('4911');
    expect(mapped.dat.currTotalAmount).toBe('83808875.41');
    expect(mapped.bmc.currActiveDcs).toBe('');

    expect(mapped.datUnions).toHaveLength(2);
    expect(mapped.datUnions[0].unionId).toBe('u-uuid-1');
    expect(mapped.datUnions[0].currFarmers).toBe('9680');
    expect(mapped.datUnions[0].prevFarmers).toBe('9240');
    expect(mapped.datUnions[1].currProcurement).toBe('');
  });

  it('builds numeric PUT payloads using union_id UUIDs', () => {
    const datPayload = buildDatKpiPayload({
      currActiveDcs: '4833',
      currActiveFarmers: '43378',
      currTotalAmount: '83808875.41',
      currProcurement: '1776000',
      currFat: '5.57',
      currSnf: '8.85',
    });
    expect(datPayload).toEqual({
      current_active_dcs: 4833,
      current_farmer_count: 43378,
      current_total_amount: 83808875.41,
      current_milk_procurement: 1776000,
      current_average_fat: 5.57,
      current_average_snf: 8.85,
    });

    const bmcPayload = buildBmcKpiPayload({
      currActiveDcs: '18921',
      currActiveFarmers: '559088',
      currProcurement: '19160000',
      currFat: '5.08',
      currSnf: '8.55',
    });
    expect(bmcPayload).toEqual({
      current_active_dcs: 18921,
      current_farmer_count: 559088,
      current_milk_procurement: 19160000,
      current_average_fat: 5.08,
      current_average_snf: 8.55,
    });

    const datUnionsPayload = buildDatUnionsPayload([
      {
        unionId: 'u-uuid-1',
        name: 'Vikramshila Bhagalpur',
        currProcurement: '401037.44',
        currFarmers: '9680',
        currFat: '5.60',
        currSnf: '8.88',
      },
    ]);
    expect(datUnionsPayload).toEqual([
      {
        union_id: 'u-uuid-1',
        current_milk_procurement: 401037.44,
        current_farmer_count: 9680,
        current_average_fat: 5.6,
        current_average_snf: 8.88,
      },
    ]);

    const bmcUnionsPayload = buildBmcUnionsPayload([
      {
        unionId: 'u-uuid-1',
        name: 'Vikramshila Bhagalpur',
        currProcurement: '3564188.50',
        currFat: '5.09',
        currSnf: '8.56',
      },
    ]);
    expect(bmcUnionsPayload).toEqual([
      {
        union_id: 'u-uuid-1',
        current_milk_procurement: 3564188.5,
        current_average_fat: 5.09,
        current_average_snf: 8.56,
      },
    ]);
  });

  it('validates union payloads by scope without silently dropping incomplete or unmatched rows', () => {
    const unionMaster = [{ id: 'u-uuid-1', un_name: 'Vikramshila Bhagalpur' }];
    const validDatRow = {
      unionId: 'u-uuid-1',
      name: 'Vikramshila Bhagalpur',
      currProcurement: '100',
      currFarmers: '50',
      currFat: '5.5',
      currSnf: '8.8',
    };
    const validBmcRow = {
      unionId: 'u-uuid-1',
      name: 'Vikramshila Bhagalpur',
      currProcurement: '200',
      currFat: '4.5',
      currSnf: '8.5',
    };

    expect(
      validateSavePayloads(
        { config: { reportScope: 'BOTH' }, datUnions: [validDatRow], bmcUnions: [validBmcRow] },
        unionMaster
      )
    ).toEqual({ valid: true, message: '' });

    // Incomplete DAT row fails even if BMC scope is valid
    const incompleteDat = validateSavePayloads(
      {
        config: { reportScope: 'DAT' },
        datUnions: [{ ...validDatRow, currFarmers: '' }],
        bmcUnions: [],
      },
      unionMaster
    );
    expect(incompleteDat.valid).toBe(false);
    expect(incompleteDat.message).toContain('Current Farmers');

    // BMC-only scope ignores empty DAT unions and validates BMC unions
    expect(
      validateSavePayloads(
        { config: { reportScope: 'BMC' }, datUnions: [], bmcUnions: [validBmcRow] },
        unionMaster
      )
    ).toEqual({ valid: true, message: '' });

    // Unmatched union name fails with clear error
    const unmatched = validateSavePayloads(
      {
        config: { reportScope: 'BMC' },
        datUnions: [],
        bmcUnions: [{ ...validBmcRow, unionId: '', name: 'Unknown Union' }],
      },
      unionMaster
    );
    expect(unmatched.valid).toBe(false);
    expect(unmatched.message).toContain('Unknown Union');
  });
});
