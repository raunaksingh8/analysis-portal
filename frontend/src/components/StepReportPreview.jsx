import React, { useState, useRef, useCallback } from 'react';
import {
  Download,
  Printer,
  ZoomIn,
  ZoomOut,
  RefreshCw,
  ArrowLeft,
  ListChecks,
  AlertTriangle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { ReportSheet } from './ReportSheet.jsx';
import { buildReportFilename } from '../utils/formatters.js';

export function StepReportPreview({
  config,
  calculations,
  actionPoints,
  onRecalculate,
  onGoToDataEntry,
  onGoToActionPoints,
}) {
  const showDat = config.reportScope !== 'BMC';
  const showBmc = config.reportScope !== 'DAT';

  const [pageView, setPageView] = useState('ALL'); // 'ALL' | 'DAT' | 'BMC'
  const [zoom, setZoom] = useState(0.82);
  const [exporting, setExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState('');
  const [overflowMap, setOverflowMap] = useState({ DAT: 0, BMC: 0 });
  const [generatedAt, setGeneratedAt] = useState(() => new Date());

  // Off-screen unscaled export refs so zoom never distorts PDF export
  const datExportRef = useRef(null);
  const bmcExportRef = useRef(null);

  const handleOverflowChange = useCallback((type, px) => {
    setOverflowMap((prev) => (prev[type] === px ? prev : { ...prev, [type]: px }));
  }, []);

  const hasOverflow = (showDat && overflowMap.DAT > 2) || (showBmc && overflowMap.BMC > 2);

  const handleExportPdf = async () => {
    setExporting(true);
    setExportSuccess('');
    setGeneratedAt(new Date());
    await new Promise((r) => setTimeout(r, 40));
    try {
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      const pagesToRender = [];
      if (showDat && datExportRef.current) pagesToRender.push(datExportRef.current);
      if (showBmc && bmcExportRef.current) pagesToRender.push(bmcExportRef.current);

      for (let i = 0; i < pagesToRender.length; i++) {
        const el = pagesToRender[i];
        const canvas = await html2canvas(el, {
          scale: 2.5,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          width: el.offsetWidth,
          height: el.offsetHeight,
          windowWidth: el.offsetWidth,
          windowHeight: el.offsetHeight,
        });
        const imgData = canvas.toDataURL('image/png', 1.0);
        if (i > 0) {
          pdf.addPage('a4', 'landscape');
        }
        pdf.addImage(imgData, 'PNG', 0, 0, 297, 210, undefined, 'FAST');
      }

      const filename = buildReportFilename(config);
      pdf.save(filename);
      setExportSuccess(filename);
    } catch (err) {
      console.error('PDF export failed:', err);
      alert('Failed to generate PDF automatically. You can also use Print / Save as PDF.');
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = () => {
    const prevTitle = document.title;
    document.title = buildReportFilename(config).replace(/\.pdf$/i, '');
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  };

  return (
    <div className="space-y-4">
      {/* Preview Toolbar */}
      <div className="no-print sticky top-2 z-20 rounded-xl border border-slate-200 bg-white/95 p-3.5 shadow-md backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Navigation back */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGoToDataEntry}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Edit Data</span>
            </button>
            <button
              type="button"
              onClick={onGoToActionPoints}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ListChecks className="h-3.5 w-3.5" />
              <span>Edit Action Points</span>
            </button>
            <button
              type="button"
              onClick={onRecalculate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#17324D]/30 bg-[#EAF1F5] px-3 py-1.5 text-xs font-semibold text-[#17324D] hover:bg-[#dce8f0]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Recalculate</span>
            </button>
          </div>

          {/* Page Filter & Zoom */}
          <div className="flex flex-wrap items-center gap-2">
            {showDat && showBmc && (
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setPageView('ALL')}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    pageView === 'ALL' ? 'bg-[#17324D] text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Both Pages (2)
                </button>
                <button
                  type="button"
                  onClick={() => setPageView('DAT')}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    pageView === 'DAT' ? 'bg-[#17324D] text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Page 1: DAT
                </button>
                <button
                  type="button"
                  onClick={() => setPageView('BMC')}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    pageView === 'BMC' ? 'bg-[#17324D] text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Page 2: BMC
                </button>
              </div>
            )}

            <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
                title="Zoom Out"
                className="rounded p-1 text-slate-600 hover:bg-slate-200"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-11 text-center text-xs font-bold text-slate-700 tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                title="Zoom In"
                className="rounded p-1 text-slate-600 hover:bg-slate-200"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Export Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exporting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#17324D] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#1e4266] disabled:opacity-60 transition-colors"
            >
              {exporting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating PDF...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>Export PDF</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Success or Overflow Alert */}
        {exportSuccess && (
          <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>
              Exported <strong>{exportSuccess}</strong> ({showDat && showBmc ? '2 pages' : '1 page'}, A4 Landscape).
            </span>
          </div>
        )}

        {hasOverflow && (
          <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <strong>Layout Fit Warning:</strong>{' '}
              {showDat && overflowMap.DAT > 2
                ? `Page 1 (DAT) content exceeds the fixed A4 landscape height by ~${overflowMap.DAT}px. `
                : ''}
              {showBmc && overflowMap.BMC > 2
                ? `Page 2 (BMC) content exceeds the fixed A4 landscape height by ~${overflowMap.BMC}px. `
                : ''}
              Consider shortening action point descriptions or removing extra rows so nothing is clipped in the exported two-page PDF.
            </div>
          </div>
        )}
      </div>

      {/* Visible Preview Canvas */}
      <div className="no-print flex flex-col items-center gap-6 overflow-x-auto rounded-xl border border-slate-200 bg-slate-200/80 p-6">
        {showDat && (pageView === 'ALL' || pageView === 'DAT') && (
          <div className="flex flex-col items-center">
            <div className="mb-2 text-xs font-bold tracking-wider text-slate-600 uppercase">
              Page 1 — DAT Procurement Performance (A4 Landscape)
            </div>
            <div
              style={{
                width: `calc(297mm * ${zoom})`,
                height: `calc(210mm * ${zoom})`,
                overflow: 'hidden',
              }}
              className="rounded shadow-xl ring-1 ring-slate-300 bg-white"
            >
              <div
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                  width: '297mm',
                  height: '210mm',
                }}
              >
                <ReportSheet
                  type="DAT"
                  config={config}
                  calculations={calculations}
                  actionPoints={actionPoints}
                  onOverflowChange={handleOverflowChange}
                  generatedAt={generatedAt}
                />
              </div>
            </div>
          </div>
        )}

        {showBmc && (pageView === 'ALL' || pageView === 'BMC') && (
          <div className="flex flex-col items-center">
            <div className="mb-2 text-xs font-bold tracking-wider text-slate-600 uppercase">
              Page {showDat ? '2' : '1'} — BMC Procurement Performance (A4 Landscape)
            </div>
            <div
              style={{
                width: `calc(297mm * ${zoom})`,
                height: `calc(210mm * ${zoom})`,
                overflow: 'hidden',
              }}
              className="rounded shadow-xl ring-1 ring-slate-300 bg-white"
            >
              <div
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                  width: '297mm',
                  height: '210mm',
                }}
              >
                <ReportSheet
                  type="BMC"
                  config={config}
                  calculations={calculations}
                  actionPoints={actionPoints}
                  onOverflowChange={handleOverflowChange}
                  generatedAt={generatedAt}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Off-screen unscaled print/export sheets (used for window.print() and html2canvas PDF generation) */}
      <div
        className="print-only-container offscreen-print-source"
        aria-hidden="true"
      >
        {showDat && (
          <div className="report-page-wrapper">
            <ReportSheet
              sheetRef={datExportRef}
              type="DAT"
              config={config}
              calculations={calculations}
              actionPoints={actionPoints}
              generatedAt={generatedAt}
            />
          </div>
        )}
        {showBmc && (
          <div className="report-page-wrapper">
            <ReportSheet
              sheetRef={bmcExportRef}
              type="BMC"
              config={config}
              calculations={calculations}
              actionPoints={actionPoints}
              generatedAt={generatedAt}
            />
          </div>
        )}
      </div>
    </div>
  );
}
