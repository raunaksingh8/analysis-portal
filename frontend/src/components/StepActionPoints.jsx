import React, { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  SlidersHorizontal,
  RotateCcw,
  Eye,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { DEFAULT_THRESHOLDS, RECOMMENDATION_RULE_LIBRARY } from '../utils/recommendationEngine.js';

function PriorityBadge({ priority }) {
  const map = {
    HIGH: 'bg-rose-100 text-rose-800 border-rose-200',
    MEDIUM: 'bg-amber-100 text-amber-800 border-amber-200',
    LOW: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${
        map[priority] || map.MEDIUM
      }`}
    >
      {priority}
    </span>
  );
}

function ActionPointRow({ item, onSaveEdit, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    priority: item.priority,
    scope: item.scope || 'DAT',
    observation: item.observation,
    recommendedAction: item.recommendedAction,
    responsibility: item.responsibility,
  });

  const handleSave = () => {
    onSaveEdit(item.id, draft);
    setEditing(false);
  };

  const handleCancel = () => {
    setDraft({
      priority: item.priority,
      scope: item.scope || 'DAT',
      observation: item.observation,
      recommendedAction: item.recommendedAction,
      responsibility: item.responsibility,
    });
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="rounded-xl border-2 border-[#17324D]/40 bg-slate-50 p-4 shadow-xs">
        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Report Section
            </label>
            <select
              value={draft.scope}
              onChange={(e) => setDraft({ ...draft, scope: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-[#17324D] focus:outline-none"
            >
              <option value="DAT">DAT Report (Page 1)</option>
              <option value="BMC">BMC Report (Page 2)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Priority
            </label>
            <select
              value={draft.priority}
              onChange={(e) => setDraft({ ...draft, priority: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-[#17324D] focus:outline-none"
            >
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Responsibility
            </label>
            <input
              type="text"
              value={draft.responsibility}
              onChange={(e) => setDraft({ ...draft, responsibility: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#17324D] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-3 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Observation
            </label>
            <textarea
              rows={2}
              value={draft.observation}
              onChange={(e) => setDraft({ ...draft, observation: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#17324D] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Recommended Follow-up / Action
            </label>
            <textarea
              rows={2}
              value={draft.recommendedAction}
              onChange={(e) => setDraft({ ...draft, recommendedAction: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#17324D] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <X className="h-3.5 w-3.5" />
            <span>Cancel</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1 rounded-lg bg-[#17324D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1e4266]"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition-shadow hover:shadow-sm sm:flex-row sm:items-start">
      <div className="space-y-1.5 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <PriorityBadge priority={item.priority} />
          <span className="rounded bg-[#EAF1F5] px-2 py-0.5 text-[11px] font-bold text-[#17324D]">
            {item.scope || 'DAT'}
          </span>
          {item.isManual ? (
            <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-200">
              Manual
            </span>
          ) : item.isUserEdited ? (
            <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
              Edited (Preserved on Recalculate)
            </span>
          ) : (
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              Auto-generated
            </span>
          )}
          {item.responsibility && (
            <span className="text-xs text-slate-500">
              • Responsibility: <strong className="text-slate-700">{item.responsibility}</strong>
            </span>
          )}
        </div>

        <p className="text-sm font-medium text-slate-900">{item.observation}</p>
        {item.recommendedAction && (
          <p className="text-xs text-slate-600">
            <strong className="text-slate-700">Recommended Follow-up:</strong> {item.recommendedAction}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Pencil className="h-3.5 w-3.5" />
          <span>Edit</span>
        </button>
        <button
          type="button"
          onClick={() => onRemove(item.id)}
          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Remove</span>
        </button>
      </div>
    </div>
  );
}

export function StepActionPoints({
  reportScope,
  systemRecommendations,
  userActionPoints,
  removedRuleKeys,
  thresholds,
  onUpdateThresholds,
  onRecalculate,
  onEditActionPoint,
  onRemoveActionPoint,
  onAddActionPoint,
  onRestoreRemoved,
  onPreviewReport,
  isSavingReport = false,
}) {
  const [showThresholds, setShowThresholds] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newAp, setNewAp] = useState({
    scope: reportScope === 'BMC' ? 'BMC' : 'DAT',
    priority: 'MEDIUM',
    observation: '',
    recommendedAction: '',
    responsibility: '',
  });

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newAp.observation.trim() && !newAp.recommendedAction.trim()) return;
    onAddActionPoint({
      scope: newAp.scope,
      priority: newAp.priority,
      observation: newAp.observation.trim(),
      recommendedAction: newAp.recommendedAction.trim(),
      responsibility: newAp.responsibility.trim() || 'Concerned Union',
    });
    setNewAp({
      scope: reportScope === 'BMC' ? 'BMC' : 'DAT',
      priority: 'MEDIUM',
      observation: '',
      recommendedAction: '',
      responsibility: '',
    });
    setShowAddForm(false);
  };

  const totalSystemCount =
    (systemRecommendations.DAT?.length || 0) + (systemRecommendations.BMC?.length || 0);

  const datPoints = userActionPoints.filter((a) => a.scope === 'DAT');
  const bmcPoints = userActionPoints.filter((a) => a.scope === 'BMC');

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#17324D]">
              Action Point Review &amp; Approval
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              System-generated recommendations ({totalSystemCount}) are evaluated from your calculated metrics. Your final approved list ({userActionPoints.length}) appears in the PDF. Edited or removed recommendations are preserved across recalculations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowThresholds((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Rule Thresholds</span>
            </button>
            <button
              type="button"
              onClick={onRecalculate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#17324D] bg-white px-3.5 py-2 text-xs font-semibold text-[#17324D] hover:bg-[#EAF1F5]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Recalculate</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#17324D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1e4266]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Action Point</span>
            </button>
          </div>
        </div>

        {/* Removed notification */}
        {removedRuleKeys.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              <span>
                {removedRuleKeys.length} system-generated recommendation(s) were removed and will remain excluded on recalculation.
              </span>
            </div>
            <button
              type="button"
              onClick={onRestoreRemoved}
              className="inline-flex items-center gap-1 font-bold text-amber-900 underline hover:text-amber-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Auto Recommendations</span>
            </button>
          </div>
        )}

        {/* Configurable Rule Thresholds Drawer */}
        {showThresholds && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div>
                <h3 className="text-sm font-bold text-[#17324D]">
                  Configurable Recommendation Library &amp; Thresholds
                </h3>
                <p className="text-xs text-slate-500">
                  Adjust trigger thresholds and click Recalculate to refresh unedited system recommendations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateThresholds(DEFAULT_THRESHOLDS)}
                className="text-xs font-semibold text-[#17324D] underline"
              >
                Reset Defaults
              </button>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600">
                  Union Decline Threshold (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={thresholds.unionDeclinePct}
                  onChange={(e) =>
                    onUpdateThresholds({ ...thresholds, unionDeclinePct: Number(e.target.value) || 0 })
                  }
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">
                  Farmer Decline HIGH (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={thresholds.farmerDeclineHighPct}
                  onChange={(e) =>
                    onUpdateThresholds({
                      ...thresholds,
                      farmerDeclineHighPct: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">
                  Quality Drop Threshold (pp)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={thresholds.qualityDeclinePp}
                  onChange={(e) =>
                    onUpdateThresholds({
                      ...thresholds,
                      qualityDeclinePp: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">
                  Strong Growth Threshold (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={thresholds.strongGrowthPct}
                  onChange={(e) =>
                    onUpdateThresholds({
                      ...thresholds,
                      strongGrowthPct: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-[11px] text-slate-600">
                <thead>
                  <tr className="border-b border-slate-200 font-bold text-slate-700">
                    <th className="py-1 pr-3">Rule</th>
                    <th className="py-1 pr-3">Metric</th>
                    <th className="py-1 pr-3">Trigger Condition</th>
                    <th className="py-1 pr-3">Priority</th>
                    <th className="py-1">Responsibility</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  {RECOMMENDATION_RULE_LIBRARY.map((r) => (
                    <tr key={r.id}>
                      <td className="py-1 pr-3 font-semibold text-slate-800">{r.name}</td>
                      <td className="py-1 pr-3">{r.metric}</td>
                      <td className="py-1 pr-3">{r.triggerCondition}</td>
                      <td className="py-1 pr-3 font-semibold">{r.priority}</td>
                      <td className="py-1">{r.responsibility}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Manual Add Action Point Form */}
        {showAddForm && (
          <form
            onSubmit={handleAddSubmit}
            className="mt-4 rounded-xl border-2 border-[#17324D]/30 bg-[#EAF1F5]/40 p-4"
          >
            <h3 className="text-sm font-bold text-[#17324D]">
              Add Custom Action Point
            </h3>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Report Section
                </label>
                <select
                  value={newAp.scope}
                  onChange={(e) => setNewAp({ ...newAp, scope: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                >
                  {reportScope !== 'BMC' && <option value="DAT">DAT Report (Page 1)</option>}
                  {reportScope !== 'DAT' && <option value="BMC">BMC Report (Page 2)</option>}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Priority
                </label>
                <select
                  value={newAp.priority}
                  onChange={(e) => setNewAp({ ...newAp, priority: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="LOW">LOW</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Responsibility
                </label>
                <input
                  type="text"
                  value={newAp.responsibility}
                  onChange={(e) => setNewAp({ ...newAp, responsibility: e.target.value })}
                  placeholder="e.g., Concerned Union / Quality Team"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="mt-3 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Observation
                </label>
                <textarea
                  rows={2}
                  required
                  value={newAp.observation}
                  onChange={(e) => setNewAp({ ...newAp, observation: e.target.value })}
                  placeholder="Describe the observed trend or operational finding..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Recommended Follow-up / Action
                </label>
                <textarea
                  rows={2}
                  value={newAp.recommendedAction}
                  onChange={(e) => setNewAp({ ...newAp, recommendedAction: e.target.value })}
                  placeholder="Specify the recommended follow-up action..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#17324D] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1e4266]"
              >
                Add to Final Report
              </button>
            </div>
          </form>
        )}
      </div>

      {/* DAT Action Points List */}
      {reportScope !== 'BMC' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold tracking-wider text-[#17324D] uppercase">
              Page 1 — DAT Action Points ({datPoints.length})
            </h3>
          </div>
          {datPoints.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
              No DAT action points triggered or added. You can add one manually above if needed.
            </div>
          ) : (
            <div className="space-y-2.5">
              {datPoints.map((item) => (
                <ActionPointRow
                  key={item.id}
                  item={item}
                  onSaveEdit={onEditActionPoint}
                  onRemove={onRemoveActionPoint}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* BMC Action Points List */}
      {reportScope !== 'DAT' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold tracking-wider text-[#17324D] uppercase">
              Page 2 — BMC Action Points ({bmcPoints.length})
            </h3>
          </div>
          {bmcPoints.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
              No BMC action points triggered or added. You can add one manually above if needed.
            </div>
          ) : (
            <div className="space-y-2.5">
              {bmcPoints.map((item) => (
                <ActionPointRow
                  key={item.id}
                  item={item}
                  onSaveEdit={onEditActionPoint}
                  onRemove={onRemoveActionPoint}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onPreviewReport}
          disabled={isSavingReport}
          className="inline-flex items-center gap-2 rounded-lg bg-[#17324D] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#1e4266] disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
        >
          <Eye className="h-4 w-4" />
          <span>{isSavingReport ? 'Saving & Opening Preview...' : 'Preview Two-Page Report'}</span>
        </button>
      </div>
    </div>
  );
}
