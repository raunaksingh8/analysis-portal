import React, { useState } from 'react';
import { Plus, Trash2, Calculator, TrendingUp, TrendingDown } from 'lucide-react';
import { TrendArrow } from './TrendArrow.jsx';
import { formatIndianNumber, formatPP } from '../utils/formatters.js';

function GroupPill({ group, rankCategory }) {
  const styles = {
    'top-increase': 'bg-emerald-100 text-emerald-800 border-emerald-200',
    increase: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'top-decline': 'bg-rose-100 text-rose-800 border-rose-200',
    decline: 'bg-rose-50 text-rose-700 border-rose-200',
    neutral: 'bg-slate-100 text-slate-600 border-slate-200',
    incomplete: 'bg-amber-50 text-amber-700 border-amber-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${styles[rankCategory] || styles.incomplete
        }`}
    >
      {group}
    </span>
  );
}

function formatFarmerDeltaText(farmers) {
  if (!farmers || farmers.isMissing) return '—';
  const absFormatted = formatIndianNumber(Math.abs(farmers.absChange), 0);
  if (farmers.absChange === 0) {
    return `${absFormatted} (0.00%)`;
  }
  const pctPart = farmers.pctChange !== null ? farmers.pctLabel : farmers.pctLabel;
  return `${absFormatted} (${pctPart})`;
}

function UnionTableBlock({
  title,
  unit,
  rows,
  calcUnions,
  onUpdateRow,
  onAddRow,
  onRemoveRow,
}) {
  const isDat = unit === 'L';
  const calcById = new Map(calcUnions.allInEntryOrder.map((u) => [u.id, u]));

  return (
    <div className="space-y-4">
      {/* Top 3 Increases & Top 3 Declines Live Summary */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-emerald-800 uppercase">
            <TrendingUp className="h-4 w-4 text-emerald-700" />
            Top 3 Highest Increases ({unit})
          </div>
          {calcUnions.topIncreases.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              No unions with positive procurement growth.
            </p>
          ) : (
            <ul className="mt-2.5 space-y-1.5">
              {calcUnions.topIncreases.map((u, i) => (
                <li
                  key={u.id}
                  className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 text-xs shadow-2xs"
                >
                  <span className="font-semibold text-[#17324D]">
                    {i + 1}. {u.name}
                  </span>
                  <span className="flex items-center gap-1.5 font-bold text-emerald-700 tabular-nums">
                    <TrendArrow direction="positive" size={13} />
                    {formatIndianNumber(u.netChange, 2, true)} {unit} ({u.pctLabel})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-rose-800 uppercase">
            <TrendingDown className="h-4 w-4 text-rose-700" />
            Top 3 Highest Declines ({unit})
          </div>
          {calcUnions.topDeclines.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              No unions with procurement decline.
            </p>
          ) : (
            <ul className="mt-2.5 space-y-1.5">
              {calcUnions.topDeclines.map((u, i) => (
                <li
                  key={u.id}
                  className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 text-xs shadow-2xs"
                >
                  <span className="font-semibold text-[#17324D]">
                    {i + 1}. {u.name}
                  </span>
                  <span className="flex items-center gap-1.5 font-bold text-rose-700 tabular-nums">
                    <TrendArrow direction="negative" size={13} />
                    {formatIndianNumber(u.netChange, 2, true)} {unit} ({u.pctLabel})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Dynamic Union Data Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-[#17324D]">{title}</h3>
            <p className="text-xs text-slate-500">
              {rows.length} union rows • Group classification &amp; deltas are calculated automatically from entered figures.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddRow}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#17324D] bg-white px-3.5 py-2 text-xs font-semibold text-[#17324D] hover:bg-[#EAF1F5] transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Union</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className={`w-full ${isDat ? 'min-w-[1440px]' : 'min-w-[1160px]'} border-collapse text-left text-xs`}>
            <thead>
              <tr className="bg-[#17324D] text-white border-b border-[#25496d]">
                <th rowSpan={2} className="px-3 py-2 font-semibold w-10 align-middle">#</th>
                <th rowSpan={2} className="px-3 py-2 font-semibold min-w-[200px] align-middle">Union Name</th>
                <th colSpan={4} className="px-2 py-1.5 font-semibold text-center border-l border-[#25496d]">
                  Procurement ({unit})
                </th>
                {isDat && (
                  <th colSpan={3} className="px-2 py-1.5 font-semibold text-center border-l border-[#25496d]">
                    Farmer Count
                  </th>
                )}
                <th colSpan={2} className="px-2 py-1.5 font-semibold text-center border-l border-[#25496d]">
                  Previous Cycle
                </th>
                <th colSpan={2} className="px-2 py-1.5 font-semibold text-center border-l border-[#25496d]">
                  Current Cycle
                </th>
                <th colSpan={2} className="px-2 py-1.5 font-semibold text-center border-l border-[#25496d]">
                  Change (pp)
                </th>
                <th rowSpan={2} className="px-3 py-2 font-semibold border-l border-[#25496d] align-middle">
                  Derived Group
                </th>
                <th rowSpan={2} className="px-2 py-2 font-semibold text-center w-12 align-middle">
                  Del
                </th>
              </tr>
              <tr className="bg-[#1c3d5e] text-slate-100 text-[11px]">
                <th className="px-2 py-1.5 font-semibold text-right border-l border-[#25496d]">Prev ({unit})</th>
                <th className="px-2 py-1.5 font-semibold text-right">Curr ({unit})</th>
                <th className="px-2 py-1.5 font-semibold text-right">Net Change</th>
                <th className="px-2 py-1.5 font-semibold text-right">Change %</th>
                {isDat && (
                  <>
                    <th className="px-2 py-1.5 font-semibold text-right border-l border-[#25496d]">Prev</th>
                    <th className="px-2 py-1.5 font-semibold text-right">Curr</th>
                    <th className="px-2 py-1.5 font-semibold text-right">Change</th>
                  </>
                )}
                <th className="px-2 py-1.5 font-semibold text-right border-l border-[#25496d]">Fat %</th>
                <th className="px-2 py-1.5 font-semibold text-right">SNF %</th>
                <th className="px-2 py-1.5 font-semibold text-right border-l border-[#25496d]">Fat %</th>
                <th className="px-2 py-1.5 font-semibold text-right">SNF %</th>
                <th className="px-2 py-1.5 font-semibold text-right border-l border-[#25496d]">Fat Δ</th>
                <th className="px-2 py-1.5 font-semibold text-right">SNF Δ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((row, index) => {
                const calc = calcById.get(row.id);
                const dirColor =
                  calc?.direction === 'positive'
                    ? 'text-emerald-700'
                    : calc?.direction === 'negative'
                      ? 'text-rose-700'
                      : 'text-slate-600';
                const fatColor =
                  calc?.fat?.direction === 'positive'
                    ? 'text-emerald-700'
                    : calc?.fat?.direction === 'negative'
                      ? 'text-rose-700'
                      : 'text-slate-600';
                const snfColor =
                  calc?.snf?.direction === 'positive'
                    ? 'text-emerald-700'
                    : calc?.snf?.direction === 'negative'
                      ? 'text-rose-700'
                      : 'text-slate-600';
                const farmerColor =
                  calc?.farmers?.direction === 'positive'
                    ? 'text-emerald-700'
                    : calc?.farmers?.direction === 'negative'
                      ? 'text-rose-700'
                      : 'text-slate-600';

                return (
                  <tr
                    key={row.id}
                    className={index % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}
                  >
                    <td className="px-3 py-2 font-semibold text-slate-400">
                      {index + 1}
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        value={row.name}
                        onChange={(e) => onUpdateRow(row.id, { name: e.target.value })}
                        placeholder={`Union ${index + 1}`}
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-[#17324D] focus:outline-none"
                      />
                    </td>
                    <td className="px-1.5 py-1.5">
                      <input
                        type="number"
                        step="0.01"
                        value={row.prevProcurement}
                        onChange={(e) => onUpdateRow(row.id, { prevProcurement: e.target.value })}
                        placeholder="0.00"
                        className="w-26 rounded border border-slate-300 bg-white px-2 py-1.5 text-right text-xs tabular-nums focus:border-[#17324D] focus:outline-none"
                      />
                    </td>
                    <td className="px-1.5 py-1.5">
                      <input
                        type="number"
                        step="0.01"
                        value={row.currProcurement}
                        onChange={(e) => onUpdateRow(row.id, { currProcurement: e.target.value })}
                        placeholder="0.00"
                        className="w-26 rounded border border-slate-300 bg-white px-2 py-1.5 text-right text-xs tabular-nums focus:border-[#17324D] focus:outline-none"
                      />
                    </td>
                    <td className={`px-2 py-2 text-right font-bold tabular-nums whitespace-nowrap ${dirColor}`}>
                      {calc && !calc.isMissing ? formatIndianNumber(calc.netChange, 2, true) : '—'}
                    </td>
                    <td className={`px-2 py-2 text-right font-bold tabular-nums whitespace-nowrap ${dirColor}`}>
                      {calc && !calc.isMissing ? (
                        <span className="inline-flex items-center justify-end gap-1">
                          <TrendArrow direction={calc.direction} size={12} />
                          <span>{calc.pctLabel}</span>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    {isDat && (
                      <>
                        <td className="px-1.5 py-1.5 border-l border-slate-200">
                          <input
                            type="number"
                            step="1"
                            value={row.prevFarmers ?? ''}
                            onChange={(e) => onUpdateRow(row.id, { prevFarmers: e.target.value })}
                            placeholder="0"
                            className="w-20 rounded border border-slate-300 bg-white px-2 py-1.5 text-right text-xs tabular-nums focus:border-[#17324D] focus:outline-none"
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="number"
                            step="1"
                            value={row.currFarmers ?? ''}
                            onChange={(e) => onUpdateRow(row.id, { currFarmers: e.target.value })}
                            placeholder="0"
                            className="w-20 rounded border border-slate-300 bg-white px-2 py-1.5 text-right text-xs tabular-nums focus:border-[#17324D] focus:outline-none"
                          />
                        </td>
                        <td className={`px-2 py-2 text-right font-bold tabular-nums whitespace-nowrap ${farmerColor}`}>
                          {calc && !calc.farmers.isMissing ? (
                            <span className="inline-flex items-center justify-end gap-1">
                              <TrendArrow direction={calc.farmers.direction} size={12} />
                              <span>{formatFarmerDeltaText(calc.farmers)}</span>
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                      </>
                    )}
                    <td className="px-1.5 py-1.5 border-l border-slate-200">
                      <input
                        type="number"
                        step="0.01"
                        value={row.prevFat}
                        onChange={(e) => onUpdateRow(row.id, { prevFat: e.target.value })}
                        placeholder="0.00"
                        className="w-16 rounded border border-slate-300 bg-white px-1.5 py-1.5 text-right text-xs tabular-nums focus:border-[#17324D] focus:outline-none"
                      />
                    </td>
                    <td className="px-1.5 py-1.5">
                      <input
                        type="number"
                        step="0.01"
                        value={row.prevSnf}
                        onChange={(e) => onUpdateRow(row.id, { prevSnf: e.target.value })}
                        placeholder="0.00"
                        className="w-16 rounded border border-slate-300 bg-white px-1.5 py-1.5 text-right text-xs tabular-nums focus:border-[#17324D] focus:outline-none"
                      />
                    </td>
                    <td className="px-1.5 py-1.5 border-l border-slate-200">
                      <input
                        type="number"
                        step="0.01"
                        value={row.currFat}
                        onChange={(e) => onUpdateRow(row.id, { currFat: e.target.value })}
                        placeholder="0.00"
                        className="w-16 rounded border border-slate-300 bg-white px-1.5 py-1.5 text-right text-xs tabular-nums focus:border-[#17324D] focus:outline-none"
                      />
                    </td>
                    <td className="px-1.5 py-1.5">
                      <input
                        type="number"
                        step="0.01"
                        value={row.currSnf}
                        onChange={(e) => onUpdateRow(row.id, { currSnf: e.target.value })}
                        placeholder="0.00"
                        className="w-16 rounded border border-slate-300 bg-white px-1.5 py-1.5 text-right text-xs tabular-nums focus:border-[#17324D] focus:outline-none"
                      />
                    </td>
                    <td className={`px-2 py-2 text-right font-semibold tabular-nums whitespace-nowrap border-l border-slate-200 ${fatColor}`}>
                      {calc && !calc.fat.isMissing ? formatPP(calc.fat.absChange) : '—'}
                    </td>
                    <td className={`px-2 py-2 text-right font-semibold tabular-nums whitespace-nowrap ${snfColor}`}>
                      {calc && !calc.snf.isMissing ? formatPP(calc.snf.absChange) : '—'}
                    </td>
                    <td className="px-3 py-2">
                      {calc ? (
                        <GroupPill group={calc.group} rankCategory={calc.rankCategory} />
                      ) : (
                        <GroupPill group="Incomplete" rankCategory="incomplete" />
                      )}
                    </td>
                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => onRemoveRow(row.id)}
                        title="Remove union"
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function StepUnionEntry({
  reportScope,
  datUnions,
  bmcUnions,
  calcDatUnions,
  calcBmcUnions,
  onUpdateDatUnion,
  onAddDatUnion,
  onRemoveDatUnion,
  onUpdateBmcUnion,
  onAddBmcUnion,
  onRemoveBmcUnion,
  onCalculateAndReview,
}) {
  const showDat = reportScope !== 'BMC';
  const showBmc = reportScope !== 'DAT';
  const [activeSubTab, setActiveSubTab] = useState(showDat ? 'DAT' : 'BMC');

  const currentTab = !showDat ? 'BMC' : !showBmc ? 'DAT' : activeSubTab;

  return (
    <div className="space-y-6">
      {showDat && showBmc && (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveSubTab('DAT')}
            className={`rounded-lg px-4 py-2 text-sm font-bold transition-colors ${currentTab === 'DAT'
              ? 'bg-[#17324D] text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
          >
            DAT Unions (Litres) — {datUnions.length}
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('BMC')}
            className={`rounded-lg px-4 py-2 text-sm font-bold transition-colors ${currentTab === 'BMC'
              ? 'bg-[#17324D] text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
          >
            BMC Unions (KG) — {bmcUnions.length}
          </button>
        </div>
      )}

      {currentTab === 'DAT' && showDat && (
        <UnionTableBlock
          title="DAT Union-wise Procurement & Quality Data"
          unit="L"
          rows={datUnions}
          calcUnions={calcDatUnions}
          onUpdateRow={onUpdateDatUnion}
          onAddRow={onAddDatUnion}
          onRemoveRow={onRemoveDatUnion}
        />
      )}

      {currentTab === 'BMC' && showBmc && (
        <UnionTableBlock
          title="BMC Union-wise Procurement & Quality Data"
          unit="KG"
          rows={bmcUnions}
          calcUnions={calcBmcUnions}
          onUpdateRow={onUpdateBmcUnion}
          onAddRow={onAddBmcUnion}
          onRemoveRow={onRemoveBmcUnion}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="text-xs text-slate-600">
          Ready to compute final comparisons, union rankings, and rule-based action points?
        </div>
        <button
          type="button"
          onClick={onCalculateAndReview}
          className="inline-flex items-center gap-2 rounded-lg bg-[#17324D] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#1e4266] transition-colors"
        >
          <Calculator className="h-4 w-4" />
          <span>Calculate Analysis &amp; Review Action Points</span>
        </button>
      </div>
    </div>
  );
}
