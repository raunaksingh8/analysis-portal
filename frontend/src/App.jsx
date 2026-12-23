import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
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
  Save,
  Loader2,
  User,
  ChevronDown,
  MoreHorizontal,
} from 'lucide-react';
import {
  getSessionAuthenticated,
  getSessionUser,
  setSessionAuth,
  clearSessionAuth,
} from './utils/auth.js';
import {
  fetchUnions,
  fetchReports,
  fetchDatKpi,
  saveDatKpi,
  fetchDatUnions,
  saveDatUnions,
  fetchBmcKpi,
  saveBmcKpi,
  fetchBmcUnions,
  saveBmcUnions,
} from './services/api.js';
import {
  mapBackendDataToFormState,
  buildDatKpiPayload,
  buildDatUnionsPayload,
  buildBmcKpiPayload,
  buildBmcUnionsPayload,
  validateSavePayloads,
} from './utils/mappers.js';
import {
  isCycleLater,
  validateCycleSelection,
} from './utils/cycleSelection.js';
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
  const [currentUser, setCurrentUser] = useState(() => getSessionUser());
  const [formData, setFormData] = useState(() => createBlankFormState());
  const [activeTab, setActiveTab] = useState(() => {
    const param = new URLSearchParams(window.location.search).get('tab');
    return TABS.some((t) => t.id === param) ? param : 'config';
  });
  const [thresholds, setThresholds] = useState(DEFAULT_THRESHOLDS);

  // Separate collections: system recommendations vs user-approved action points vs removed rule keys
  const initialCalculations = useMemo(() => runFullCalculations(createBlankFormState()), []);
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

  // Backend integration state
  const [unionMaster, setUnionMaster] = useState([]);
  const [reports, setReports] = useState([]);
  const [currentReportId, setCurrentReportId] = useState('');
  const [previousReportId, setPreviousReportId] = useState('');
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [isSavingReport, setIsSavingReport] = useState(false);
  const [apiFeedback, setApiFeedback] = useState(null); // { type: 'success' | 'error', text: string }
  const [selectionError, setSelectionError] = useState('');
  const [sessionNotice, setSessionNotice] = useState('');
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const moreMenuRef = useRef(null);
  const profileMenuRef = useRef(null);

  const isDemoMode = useMemo(
    () => new URLSearchParams(window.location.search).get('demo') === '1',
    []
  );

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target)) {
        setMoreMenuOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setMoreMenuOpen(false);
        setProfileMenuOpen(false);
        setConfirmClearOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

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

  const handlePreviewClick = async () => {
    if (isSavingReport) return;
    const saved = await handleSaveReport();
    if (!saved) return;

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

  const getNextAfterConfig = useCallback(() => {
    if (formData.config.reportScope === 'BMC') setActiveTab('bmc');
    else setActiveTab('dat');
  }, [formData.config.reportScope]);

  const getNextAfterDat = () => {
    if (scope === 'DAT') setActiveTab('unions');
    else setActiveTab('bmc');
  };

  const handleApiError = useCallback((err) => {
    if (err?.status === 401) {
      clearSessionAuth();
      setCurrentUser(null);
      setIsAuthenticated(false);
      setSessionNotice(err.message || 'Your session expired. Please sign in again.');
      return;
    }
    setApiFeedback({
      type: 'error',
      text: err?.message || 'An unexpected error occurred while communicating with the server.',
    });
  }, []);

  const loadReportsData = useCallback(
    async (currId, prevId, unionsList = unionMaster, reportsList = reports) => {
      const check = validateCycleSelection(reportsList, prevId, currId);
      if (!check.valid) {
        setSelectionError(check.message);
        return false;
      }

      setSelectionError('');
      setIsLoadingReport(true);
      setApiFeedback(null);
      try {
        const [
          currDatKpi,
          currDatUnions,
          currBmcKpi,
          currBmcUnions,
          prevDatKpi,
          prevDatUnions,
          prevBmcKpi,
          prevBmcUnions,
        ] = await Promise.all([
          fetchDatKpi(currId),
          fetchDatUnions(currId),
          fetchBmcKpi(currId),
          fetchBmcUnions(currId),
          prevId ? fetchDatKpi(prevId) : Promise.resolve(null),
          prevId ? fetchDatUnions(prevId) : Promise.resolve([]),
          prevId ? fetchBmcKpi(prevId) : Promise.resolve(null),
          prevId ? fetchBmcUnions(prevId) : Promise.resolve([]),
        ]);

        const currentReport = reportsList.find((r) => r.report_id === currId) || null;
        const previousReport = prevId
          ? reportsList.find((r) => r.report_id === prevId) || null
          : null;

        setFormData((prevForm) => {
          const nextForm = mapBackendDataToFormState({
            existingFormData: prevForm,
            unionMaster: unionsList,
            currentReport,
            previousReport,
            currDatKpi,
            prevDatKpi,
            currDatUnions,
            prevDatUnions,
            currBmcKpi,
            prevBmcKpi,
            currBmcUnions,
            prevBmcUnions,
          });
          performCalculation(null, nextForm);
          return nextForm;
        });

        setApiFeedback({
          type: 'success',
          text: 'Loaded saved report data from PostgreSQL.',
        });
        return true;
      } catch (err) {
        handleApiError(err);
        return false;
      } finally {
        setIsLoadingReport(false);
      }
    },
    [unionMaster, reports, performCalculation, handleApiError]
  );

  const handleContinueToDataEntry = useCallback(async () => {
    const loaded = await loadReportsData(currentReportId, previousReportId);
    if (loaded) {
      getNextAfterConfig();
    }
  }, [loadReportsData, currentReportId, previousReportId, getNextAfterConfig]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;

    (async () => {
      setIsLoadingReport(true);
      try {
        const [unionsList, reportsList] = await Promise.all([
          fetchUnions(),
          fetchReports(),
        ]);
        if (cancelled) return;

        setUnionMaster(unionsList);
        setReports(reportsList);
        // Do not auto-select any reporting cycle by default
      } catch (err) {
        if (!cancelled) {
          handleApiError(err);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingReport(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const handleSaveReport = async () => {
    if (isSavingReport) return false;

    if (!currentReportId) {
      setApiFeedback({
        type: 'error',
        text: 'Please select a Current Cycle Report in Report Configuration before saving.',
      });
      return false;
    }

    const unionValidation = validateSavePayloads(formData, unionMaster);
    if (!unionValidation.valid) {
      setApiFeedback({
        type: 'error',
        text: unionValidation.message,
      });
      return false;
    }

    setIsSavingReport(true);
    setApiFeedback(null);
    const activeScope = formData.config.reportScope;

    try {
      if (activeScope !== 'BMC') {
        const datKpiPayload = buildDatKpiPayload(formData.dat);
        await saveDatKpi(currentReportId, datKpiPayload);

        const datUnionsPayload = buildDatUnionsPayload(formData.datUnions, unionMaster);
        await saveDatUnions(currentReportId, datUnionsPayload);
      }

      if (activeScope !== 'DAT') {
        const bmcKpiPayload = buildBmcKpiPayload(formData.bmc);
        await saveBmcKpi(currentReportId, bmcKpiPayload);

        const bmcUnionsPayload = buildBmcUnionsPayload(formData.bmcUnions, unionMaster);
        await saveBmcUnions(currentReportId, bmcUnionsPayload);
      }

      performCalculation(null);
      setApiFeedback({
        type: 'success',
        text: 'Report data saved to PostgreSQL successfully.',
      });
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    } finally {
      setIsSavingReport(false);
    }
  };

  const handleSelectPreviousReport = useCallback(
    (nextPrevId) => {
      setSelectionError('');
      setPreviousReportId(nextPrevId);

      const prevReport = reports.find((r) => r.report_id === nextPrevId) || null;
      const currReport = reports.find((r) => r.report_id === currentReportId) || null;

      let nextCurrId = currentReportId;
      let nextCurrReport = currReport;
      if (!prevReport || !currReport || !isCycleLater(currReport, prevReport)) {
        nextCurrId = '';
        nextCurrReport = null;
        setCurrentReportId('');
      }

      setFormData((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          prevStart: prevReport?.start_date || '',
          prevEnd: prevReport?.end_date || '',
          currentStart: nextCurrReport?.start_date || '',
          currentEnd: nextCurrReport?.end_date || '',
        },
      }));
    },
    [reports, currentReportId]
  );

  const handleSelectCurrentReport = useCallback(
    (nextCurrId) => {
      setSelectionError('');
      setCurrentReportId(nextCurrId);
      const currReport = reports.find((r) => r.report_id === nextCurrId) || null;

      setFormData((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          currentStart: currReport?.start_date || '',
          currentEnd: currReport?.end_date || '',
        },
      }));
    },
    [reports]
  );

  const handleLoginSuccess = useCallback((token, user) => {
    setSessionAuth(token, user);
    setCurrentUser(user || getSessionUser());
    setSessionNotice('');
    setIsAuthenticated(true);
  }, []);

  const handleLogout = useCallback(() => {
    clearSessionAuth();
    setCurrentUser(null);
    setApiFeedback(null);
    setIsAuthenticated(false);
  }, []);

  const formatUserRole = (role) => {
    if (!role) return '';
    const lower = String(role).trim().toLowerCase();
    if (lower === 'admin') return 'Administrator';
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  };

  const displayName =
    currentUser?.full_name || currentUser?.name || currentUser?.phone_number || '';
  const displayRole = formatUserRole(currentUser?.role);

  if (!isAuthenticated) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} sessionNotice={sessionNotice} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900">
      {/* Top Portal Header */}
      <header className="no-print border-b border-[#10253a] bg-[#17324D] text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="shrink-0 rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-extrabold tracking-wider uppercase">
              {formData.config.organisation || 'COMFED'}
            </span>
            <h1 className="truncate text-sm font-bold tracking-tight sm:text-base">
              DAT &amp; BMC Procurement Analysis Portal
            </h1>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleSaveReport}
              disabled={isSavingReport || isLoadingReport || !currentReportId}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
            >
              {isSavingReport ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Report</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePreviewClick}
              disabled={isSavingReport || isLoadingReport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#17324D] shadow-xs hover:bg-[#EAF1F5] disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
            >
              {isSavingReport ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Preview Report</span>
                </>
              )}
            </button>

            {/* More Actions Dropdown */}
            <div ref={moreMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen((prev) => !prev);
                  setProfileMenuOpen(false);
                }}
                aria-expanded={moreMenuOpen}
                aria-haspopup="menu"
                data-testid="more-actions-button"
                className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">More Actions</span>
                <ChevronDown className="h-3 w-3 opacity-80" />
              </button>

              {moreMenuOpen && (
                <div
                  role="menu"
                  data-testid="more-actions-menu"
                  className="absolute right-0 z-50 mt-1.5 w-52 rounded-lg border border-slate-200 bg-white py-1 text-slate-800 shadow-lg"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      performCalculation('actions');
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Calculator className="h-3.5 w-3.5 text-slate-500" />
                    <span>Recalculate Analysis</span>
                  </button>

                  {isDemoMode && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        handleLoadSample();
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-slate-500" />
                      <span>Load Sample Data</span>
                    </button>
                  )}

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    role="menuitem"
                    data-testid="more-clear-all-btn"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setConfirmClearOpen(true);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Clear All</span>
                  </button>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                  setMoreMenuOpen(false);
                }}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                data-testid="user-profile-button"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-left hover:bg-white/20 transition-colors"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-white">
                  <User className="h-3.5 w-3.5" />
                </span>
                <span className="hidden min-w-0 leading-tight sm:block">
                  <span className="block max-w-[130px] truncate text-xs font-semibold text-white">
                    {displayName || 'User'}
                  </span>
                  {displayRole && (
                    <span className="block max-w-[130px] truncate text-[10px] font-medium text-[#DCE8F0]">
                      {displayRole}
                    </span>
                  )}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/80" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  data-testid="user-profile-menu"
                  className="absolute right-0 z-50 mt-1.5 w-56 rounded-lg border border-slate-200 bg-white py-1.5 text-slate-800 shadow-lg"
                >
                  <div className="border-b border-slate-100 px-3 py-2">
                    <div className="truncate text-xs font-bold text-slate-900">
                      {displayName || 'Authenticated User'}
                    </div>
                    {displayRole && (
                      <div className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                        {displayRole}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="profile-logout-btn"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      handleLogout();
                    }}
                    className="mt-1 flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stepper / Navigation Bar */}
        <nav aria-label="Workflow steps" className="border-t border-white/10 bg-[#12283e]">
          <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-1.5 sm:px-6">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const enabled = isTabEnabled(tab.id);
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  disabled={!enabled || (tab.id === 'preview' && isSavingReport)}
                  onClick={() => {
                    if (tab.id === 'preview') {
                      if (activeTab !== 'preview') {
                        handlePreviewClick();
                      }
                    } else {
                      setActiveTab(tab.id);
                    }
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${active
                      ? 'bg-white text-[#17324D] shadow-xs'
                      : enabled
                        ? 'text-slate-200 hover:bg-white/10 hover:text-white'
                        : 'cursor-not-allowed text-slate-500 opacity-50'
                    }`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${active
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
        </nav>
      </header>

      {/* Clear All Confirmation Modal */}
      {confirmClearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-clear-title"
          data-testid="clear-confirm-modal"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
            <h2 id="confirm-clear-title" className="text-sm font-bold text-slate-900">
              Clear All Report Data?
            </h2>
            <p className="mt-1.5 text-xs text-slate-600">
              This will clear all currently entered figures, observations, and action points on this screen. Unsaved changes will be lost.
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                data-testid="clear-cancel-btn"
                onClick={() => setConfirmClearOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="clear-confirm-btn"
                onClick={() => {
                  setConfirmClearOpen(false);
                  handleClearAll();
                }}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Yes, Clear All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {apiFeedback && (
          <div
            role="status"
            className={`no-print mb-3 flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2 text-xs font-medium ${
              apiFeedback.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-2">
              {apiFeedback.type === 'error' && (
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
              )}
              <span>{apiFeedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setApiFeedback(null)}
              className="text-xs text-slate-500 underline hover:text-slate-800"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Status Banner */}
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            {needsRecalc ? (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50/80 px-2.5 py-1 font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                Figures modified — click &quot;Calculate Analysis&quot; to refresh observations &amp; action points
              </span>
            ) : (
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-600">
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
            onContinueToDataEntry={handleContinueToDataEntry}
            reports={reports}
            currentReportId={currentReportId}
            previousReportId={previousReportId}
            onSelectCurrentReport={handleSelectCurrentReport}
            onSelectPreviousReport={handleSelectPreviousReport}
            isLoadingReport={isLoadingReport}
            selectionError={selectionError}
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
            isSavingReport={isSavingReport}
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
