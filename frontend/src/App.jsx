import React, { useState, useMemo, useCallback } from 'react';
import {
  Settings,
  Database,
  Building,
  Table2,
  ListChecks,
  FileSpreadsheet,
  Calculator,
  Eye,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  LogOut,
} from 'lucide-react';
import {
  getSessionAuthenticated,
  setSessionAuthenticated,
} from './utils/auth.js';
import { LoginScreen } from './components/LoginScreen.jsx';
import {
  createBlankFormState,
  createSampleFormState,
  createEmptyUnion,
} from './data/sampleData.js';
import { runFullCalculations } from './utils/calculations.js';
import {
  DEFAULT_THRESHOLDS,
  generateSystemRecommendations,
  mergeActionPoints,
} from './utils/recommendationEngine.js';
import { StepConfig } from './components/StepConfig.jsx';
import { StepDatEntry } from './components/StepDatEntry.jsx';
import { StepBmcEntry } from './components/StepBmcEntry.jsx';
import { StepUnionEntry } from './components/StepUnionEntry.jsx';
import { StepActionPoints } from './components/StepActionPoints.jsx';
import { StepReportPreview } from './components/StepReportPreview.jsx';
import { Footer } from './components/Footer.jsx';

const TABS = [
  { id: 'config', num: 1, label: 'Report Configuration', icon: Settings },
  { id: 'dat', num: 2, label: 'DAT Data Entry', icon: Database },
  { id: 'bmc', num: 3, label: 'BMC Data Entry', icon: Building },
  { id: 'unions', num: 4, label: 'Union-wise Data Entry', icon: Table2 },
  { id: 'actions', num: 5, label: 'Action Point Review', icon: ListChecks },
  { id: 'preview', num: 6, label: 'Report Preview', icon: FileSpreadsheet },
];

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => getSessionAuthenticated());
  const [formData, setFormData] = useState(() => createSampleFormState());
  const [activeTab, setActiveTab] = useState(() => {
    const param = new URLSearchParams(window.location.search).get('tab');
    return TABS.some((t) => t.id === param) ? param : 'config';
  });
  const [thresholds, setThresholds] = useState(DEFAULT_THRESHOLDS);

  // Separate collections: system recommendations vs user-approved action points vs removed rule keys
  const initialCalculations = useMemo(() => runFullCalculations(createSampleFormState()), []);
  const initialSysRecs = useMemo(
    () => generateSystemRecommendations(initialCalculations, DEFAULT_THRESHOLDS, 'BOTH'),
    [initialCalculations]
  );

  const [calculatedData, setCalculatedData] = useState(initialCalculations);
  const [systemRecommendations, setSystemRecommendations] = useState(initialSysRecs);
  const [userActionPoints, setUserActionPoints] = useState(() =>
    mergeActionPoints([], [...initialSysRecs.DAT, ...initialSysRecs.BMC], [])
  );
  const [removedRuleKeys, setRemovedRuleKeys] = useState([]);
  const [needsRecalc, setNeedsRecalc] = useState(false);
  const [lastCalcMessage, setLastCalcMessage] = useState('');

  // Live calculations for interactive input KPI cards & union delta columns
  const liveCalculations = useMemo(() => runFullCalculations(formData), [formData]);

  const updateConfig = useCallback((patch) => {
    setFormData((prev) => ({
      ...prev,
      config: { ...prev.config, ...patch },
    }));
    setNeedsRecalc(true);
  }, []);

  const updateDat = useCallback((patch) => {
    setFormData((prev) => ({
      ...prev,
      dat: { ...prev.dat, ...patch },
    }));
    setNeedsRecalc(true);
  }, []);

  const updateBmc = useCallback((patch) => {
    setFormData((prev) => ({
      ...prev,
      bmc: { ...prev.bmc, ...patch },
    }));
    setNeedsRecalc(true);
  }, []);

  const updateDatUnion = useCallback((id, patch) => {
    setFormData((prev) => ({
      ...prev,
      datUnions: prev.datUnions.map((u) => (u.id === id ? { ...u, ...patch } : u)),
    }));
    setNeedsRecalc(true);
  }, []);

  const addDatUnion = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      datUnions: [...prev.datUnions, createEmptyUnion(prev.datUnions.length)],
    }));
    setNeedsRecalc(true);
  }, []);

  const removeDatUnion = useCallback((id) => {
    setFormData((prev) => ({
      ...prev,
      datUnions: prev.datUnions.filter((u) => u.id !== id),
    }));
    setNeedsRecalc(true);
  }, []);

  const updateBmcUnion = useCallback((id, patch) => {
    setFormData((prev) => ({
      ...prev,
      bmcUnions: prev.bmcUnions.map((u) => (u.id === id ? { ...u, ...patch } : u)),
    }));
    setNeedsRecalc(true);
  }, []);

  const addBmcUnion = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      bmcUnions: [...prev.bmcUnions, createEmptyUnion(prev.bmcUnions.length)],
    }));
    setNeedsRecalc(true);
  }, []);

  const removeBmcUnion = useCallback((id) => {
    setFormData((prev) => ({
      ...prev,
      bmcUnions: prev.bmcUnions.filter((u) => u.id !== id),
    }));
    setNeedsRecalc(true);
  }, []);

  const performCalculation = useCallback(
    (targetTab = null, customFormData = formData, customThresholds = thresholds, customRemoved = removedRuleKeys) => {
      const calc = runFullCalculations(customFormData);
      const sysRecs = generateSystemRecommendations(
        calc,
        customThresholds,
        customFormData.config.reportScope
      );
      const flatSysRecs = [...sysRecs.DAT, ...sysRecs.BMC];

      setCalculatedData(calc);
      setSystemRecommendations(sysRecs);
      setUserActionPoints((prev) => mergeActionPoints(prev, flatSysRecs, customRemoved));
      setNeedsRecalc(false);
      setLastCalcMessage(
        `Analysis calculated (${flatSysRecs.length} system recommendations evaluated).`
      );
      if (targetTab) {
        setActiveTab(targetTab);
      }
    },
    [formData, thresholds, removedRuleKeys]
  );

  const handleLoadSample = () => {
    const sample = createSampleFormState();
    const calc = runFullCalculations(sample);
    const sysRecs = generateSystemRecommendations(calc, thresholds, sample.config.reportScope);
    const flat = [...sysRecs.DAT, ...sysRecs.BMC];
    setFormData(sample);
    setCalculatedData(calc);
    setSystemRecommendations(sysRecs);
    setRemovedRuleKeys([]);
    setUserActionPoints(mergeActionPoints([], flat, []));
    setNeedsRecalc(false);
    setLastCalcMessage('Loaded COMFED sample cycle data.');
  };

  const handleClearAll = () => {
    const blank = createBlankFormState();
    const calc = runFullCalculations(blank);
    setFormData(blank);
    setCalculatedData(calc);
    setSystemRecommendations({ DAT: [], BMC: [] });
    setRemovedRuleKeys([]);
    setUserActionPoints([]);
    setNeedsRecalc(false);
    setLastCalcMessage('Cleared all inputs. Ready for fresh data entry.');
    setActiveTab('config');
  };

  const handleEditActionPoint = (id, draft) => {
    setUserActionPoints((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              priority: draft.priority,
              scope: draft.scope,
              observation: draft.observation,
              recommendedAction: draft.recommendedAction,
              responsibility: draft.responsibility,
              isUserEdited: true,
            }
          : item
      )
    );
  };

  const handleRemoveActionPoint = (id) => {
    setUserActionPoints((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target && target.sourceRuleKey && !target.isManual) {
        setRemovedRuleKeys((keys) =>
          keys.includes(target.sourceRuleKey) ? keys : [...keys, target.sourceRuleKey]
        );
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleAddActionPoint = (newAp) => {
    setUserActionPoints((prev) => [
      ...prev,
      {
        id: `ap-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sourceRuleKey: null,
        scope: newAp.scope,
        isManual: true,
        isUserEdited: true,
        priority: newAp.priority,
        observation: newAp.observation,
        recommendedAction: newAp.recommendedAction,
        responsibility: newAp.responsibility,
      },
    ]);
  };

  const handleRestoreRemoved = () => {
    setRemovedRuleKeys([]);
    const flat = [...systemRecommendations.DAT, ...systemRecommendations.BMC];
    setUserActionPoints((prev) => mergeActionPoints(prev, flat, []));
  };

  const handlePreviewClick = () => {
    if (needsRecalc) {
      performCalculation('preview');
    } else {
      setActiveTab('preview');
    }
  };

  const scope = formData.config.reportScope;

  const isTabEnabled = (tabId) => {
    if (tabId === 'dat' && scope === 'BMC') return false;
    if (tabId === 'bmc' && scope === 'DAT') return false;
    return true;
  };

  const getNextAfterConfig = () => {
    if (scope === 'BMC') setActiveTab('bmc');
    else setActiveTab('dat');
  };

  const getNextAfterDat = () => {
    if (scope === 'DAT') setActiveTab('unions');
    else setActiveTab('bmc');
  };

  const handleLoginSuccess = useCallback(() => {
    setSessionAuthenticated(true);
    setIsAuthenticated(true);
  }, []);

  const handleLogout = useCallback(() => {
    setSessionAuthenticated(false);
    setIsAuthenticated(false);
  }, []);

  if (!isAuthenticated) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900">
      {/* Top Portal Header */}
      <header className="no-print border-b border-[#10253a] bg-[#17324D] text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="rounded-md bg-white/15 px-2 py-0.5 text-xs font-extrabold tracking-wider uppercase">
                {formData.config.organisation || 'COMFED'}
              </span>
              <h1 className="text-base font-bold tracking-tight sm:text-lg">
                DAT &amp; BMC Procurement Analysis Portal
              </h1>
            </div>
            <p className="mt-0.5 text-xs text-[#DCE8F0]">
              Client-side cycle comparison, rule-based observations, and two-page A4 landscape PDF generator
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Load Sample Data</span>
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-transparent px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear All</span>
            </button>
            <button
              type="button"
              onClick={() => performCalculation('actions')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-500 transition-colors"
            >
              <Calculator className="h-3.5 w-3.5" />
              <span>Calculate Analysis</span>
            </button>
            <button
              type="button"
              onClick={handlePreviewClick}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-bold text-[#17324D] shadow-xs hover:bg-[#EAF1F5] transition-colors"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview Report</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300/35 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-100 hover:bg-rose-500/30 transition-colors"
              title="Sign out of the portal"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Stepper / Navigation Bar */}
        <div className="border-t border-white/10 bg-[#12283e]">
          <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const enabled = isTabEnabled(tab.id);
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  disabled={!enabled}
                  onClick={() => {
                    if (tab.id === 'preview' && needsRecalc) {
                      performCalculation('preview');
                    } else {
                      setActiveTab(tab.id);
                    }
                  }}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-white text-[#17324D] shadow-xs'
                      : enabled
                        ? 'text-slate-200 hover:bg-white/10 hover:text-white'
                        : 'cursor-not-allowed text-slate-500 opacity-50'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                      active
                        ? 'bg-[#17324D] text-white'
                        : 'bg-white/15 text-slate-200'
                    }`}
                  >
                    {tab.num}
                  </span>
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {/* Status Banner */}
        <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            {needsRecalc ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 font-semibold text-amber-800">
                <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                Figures modified — click &quot;Calculate Analysis&quot; to refresh observations &amp; action points
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                {lastCalcMessage || 'Calculations and observations are up to date'}
              </span>
            )}
          </div>

          <div className="text-xs text-slate-500">
            Active Mode:{' '}
            <strong className="text-[#17324D]">
              {scope === 'BOTH' ? 'DAT + BMC (2-Page PDF)' : scope === 'DAT' ? 'DAT Only' : 'BMC Only'}
            </strong>
          </div>
        </div>

        {/* Active Step View */}
        {activeTab === 'config' && (
          <StepConfig
            config={formData.config}
            onChange={updateConfig}
            onNext={getNextAfterConfig}
          />
        )}

        {activeTab === 'dat' && scope !== 'BMC' && (
          <StepDatEntry
            dat={formData.dat}
            calcDat={liveCalculations.dat}
            onChange={updateDat}
            onNext={getNextAfterDat}
          />
        )}

        {activeTab === 'bmc' && scope !== 'DAT' && (
          <StepBmcEntry
            bmc={formData.bmc}
            calcBmc={liveCalculations.bmc}
            onChange={updateBmc}
            onNext={() => setActiveTab('unions')}
          />
        )}

        {activeTab === 'unions' && (
          <StepUnionEntry
            reportScope={scope}
            datUnions={formData.datUnions}
            bmcUnions={formData.bmcUnions}
            calcDatUnions={liveCalculations.dat.unions}
            calcBmcUnions={liveCalculations.bmc.unions}
            onUpdateDatUnion={updateDatUnion}
            onAddDatUnion={addDatUnion}
            onRemoveDatUnion={removeDatUnion}
            onUpdateBmcUnion={updateBmcUnion}
            onAddBmcUnion={addBmcUnion}
            onRemoveBmcUnion={removeBmcUnion}
            onCalculateAndReview={() => performCalculation('actions')}
          />
        )}

        {activeTab === 'actions' && (
          <StepActionPoints
            reportScope={scope}
            systemRecommendations={systemRecommendations}
            userActionPoints={userActionPoints}
            removedRuleKeys={removedRuleKeys}
            thresholds={thresholds}
            onUpdateThresholds={(t) => {
              setThresholds(t);
              setNeedsRecalc(true);
            }}
            onRecalculate={() => performCalculation(null)}
            onEditActionPoint={handleEditActionPoint}
            onRemoveActionPoint={handleRemoveActionPoint}
            onAddActionPoint={handleAddActionPoint}
            onRestoreRemoved={handleRestoreRemoved}
            onPreviewReport={handlePreviewClick}
          />
        )}

        {activeTab === 'preview' && (
          <StepReportPreview
            config={formData.config}
            calculations={calculatedData}
            actionPoints={userActionPoints}
            onRecalculate={() => performCalculation('preview')}
            onGoToDataEntry={() => setActiveTab(scope === 'BMC' ? 'bmc' : 'dat')}
            onGoToActionPoints={() => setActiveTab('actions')}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
