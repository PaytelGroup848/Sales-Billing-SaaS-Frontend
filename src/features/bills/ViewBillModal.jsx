import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  StickyNote,
  RefreshCw,
  Printer,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  FileText,
  ChevronDown,
  AlertCircle,
} from "lucide-react";
import { DownloadInvoiceButton } from "./DownloadInvoiceButton";
import api from "../../api/axios.js";

const A4_WIDTH_PX = 794; // 210mm @ 96dpi
const A4_HEIGHT_PX = 1123; // 297mm @ 96dpi
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 1.75;

/* ─────────────────────────────────────────────────────────────
   Modal shell
   ───────────────────────────────────────────────────────────── */
const InvoiceModal = ({ isOpen, onClose, header, footer, children }) => {
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center
                 p-0 sm:p-6 bg-slate-900/60 backdrop-blur-sm inv-fade"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <style>{`
        @keyframes invFade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes invPop { from { opacity: 0; transform: translateY(12px) scale(.98) } to { opacity: 1; transform: none } }
        .inv-fade { animation: invFade .18s ease-out }
        .inv-pop { animation: invPop .22s ease-out }
      `}</style>

      <div
        className="inv-pop relative flex flex-col w-full bg-white shadow-2xl overflow-hidden
                   h-[100dvh] sm:h-[92vh] sm:max-w-[1000px] sm:rounded-2xl
                   ring-1 ring-black/5"
      >
        {header}
        <div className="flex-1 min-h-0 flex flex-col bg-slate-100">
          {children}
        </div>
        {footer}
      </div>
    </div>,
    document.body,
  );
};

/* ─────────────────────────────────────────────────────────────
   A4 paper preview (auto-fit to width, zoomable, modal scrolls)
   ───────────────────────────────────────────────────────────── */
const PaperPreview = ({ html, iframeRef, zoom, onScaleChange, title }) => {
  const scrollRef = useRef(null);
  const [availableWidth, setAvailableWidth] = useState(A4_WIDTH_PX);
  const [docHeight, setDocHeight] = useState(A4_HEIGHT_PX);

  // Track the width we can use
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      setAvailableWidth(entries[0].contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fitScale = Math.min(1, availableWidth / A4_WIDTH_PX);
  const scale = Math.max(0.2, fitScale * zoom);

  useEffect(() => {
    onScaleChange?.(scale);
  }, [scale, onScaleChange]);

  // Measure the real height of the invoice inside the iframe
  const measure = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const page = doc.querySelector(".page");
    const h = Math.max(
      page?.offsetHeight || 0,
      doc.body?.offsetHeight || 0,
      A4_HEIGHT_PX - 4,
    );
    setDocHeight(h);
  }, [iframeRef]);

  useEffect(() => {
    setDocHeight(A4_HEIGHT_PX);
  }, [html]);

  return (
    <div
      ref={scrollRef}
      className="flex-1 min-h-0 overflow-auto custom-scrollbar p-3 sm:p-6"
      style={{
        backgroundImage:
          "radial-gradient(circle, rgba(100,116,139,.18) 1px, transparent 1px)",
        backgroundSize: "18px 18px",
      }}
    >
      <div
        className="mx-auto bg-white rounded-sm shadow-[0_10px_40px_-10px_rgba(15,23,42,.35)] ring-1 ring-slate-200"
        style={{
          width: A4_WIDTH_PX * scale,
          height: docHeight * scale,
          overflow: "hidden",
        }}
      >
        <iframe
          ref={iframeRef}
          title={title}
          srcDoc={html}
          scrolling="no"
          onLoad={() => {
            measure();
            setTimeout(measure, 200); // images / fonts settle
          }}
          style={{
            width: A4_WIDTH_PX,
            height: docHeight,
            border: 0,
            display: "block",
            background: "#fff",
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        />
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   Loading / error states
   ───────────────────────────────────────────────────────────── */
const PaperSkeleton = () => (
  <div className="flex-1 min-h-0 overflow-hidden p-3 sm:p-6">
    <div className="mx-auto w-full max-w-[794px] rounded-sm bg-white shadow-lg ring-1 ring-slate-200 p-8 animate-pulse">
      <div className="flex items-center justify-between mb-8">
        <div className="h-12 w-24 rounded bg-slate-200" />
        <div className="h-5 w-40 rounded bg-slate-200" />
        <div className="h-12 w-24" />
      </div>
      <div className="grid grid-cols-2 gap-0 border border-slate-200 mb-4">
        <div className="space-y-2 p-4 border-r border-slate-200">
          <div className="h-4 w-2/3 rounded bg-slate-200" />
          <div className="h-3 w-full rounded bg-slate-100" />
          <div className="h-3 w-4/5 rounded bg-slate-100" />
          <div className="h-3 w-3/5 rounded bg-slate-100" />
        </div>
        <div className="space-y-2 p-4">
          <div className="h-3 w-1/3 rounded bg-slate-100" />
          <div className="h-4 w-1/2 rounded bg-slate-200" />
          <div className="h-3 w-1/3 rounded bg-slate-100" />
          <div className="h-4 w-1/2 rounded bg-slate-200" />
        </div>
      </div>
      <div className="space-y-2">
        {[...Array(7)].map((_, i) => (
          <div key={i} className="h-8 rounded bg-slate-100" />
        ))}
      </div>
      <div className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-400">
        <RefreshCw className="h-4 w-4 animate-spin" />
        Preparing invoice preview…
      </div>
    </div>
  </div>
);

const ErrorState = ({ message, onRetry }) => (
  <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 text-center">
    <div className="rounded-full bg-red-50 p-3">
      <AlertCircle className="h-6 w-6 text-red-500" />
    </div>
    <div>
      <p className="text-sm font-semibold text-slate-800">
        Could not load preview
      </p>
      <p className="mt-1 text-xs text-slate-500 break-words max-w-sm">
        {message}
      </p>
    </div>
    <button
      type="button"
      onClick={onRetry}
      className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
    >
      <RefreshCw className="h-4 w-4" />
      Try again
    </button>
  </div>
);

/* ─────────────────────────────────────────────────────────────
   Small UI helpers
   ───────────────────────────────────────────────────────────── */
const IconBtn = ({ children, className = "", ...props }) => (
  <button
    type="button"
    {...props}
    className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600
                hover:bg-slate-100 hover:text-slate-900 transition-colors
                disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
  >
    {children}
  </button>
);

const StatusBadge = ({ status, docType }) => {
  const map = {
    draft: "bg-amber-50 text-amber-700 ring-amber-200",
    approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    rejected: "bg-red-50 text-red-700 ring-red-200",
  };
  const label =
    docType === "proforma"
      ? "Proforma"
      : status === "approved"
        ? "Paid"
        : status || "Invoice";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px]
                  font-semibold uppercase tracking-wide ring-1 ring-inset
                  ${map[status] || "bg-slate-50 text-slate-600 ring-slate-200"}`}
    >
      {label}
    </span>
  );
};

/* ─────────────────────────────────────────────────────────────
   View Bill
   ───────────────────────────────────────────────────────────── */
export const ViewBillModal = ({ isOpen, onClose, bill, userRole }) => {
  const [html, setHtml] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [scale, setScale] = useState(1);
  const [remarksOpen, setRemarksOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const iframeRef = useRef(null);

  const docType = bill?.status === "draft" ? "proforma" : "tax";
  const billId = bill?._id;

  useEffect(() => {
    if (!isOpen) return;
    setZoom(1);
    setRemarksOpen(false);
  }, [isOpen, billId]);

  useEffect(() => {
    if (!isOpen || !billId) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setHtml("");

    api
      .get(`/pdf/${billId}/html`, {
        params: { type: docType },
        responseType: "text",
        transformResponse: [(data) => data],
      })
      .then((res) => {
        if (cancelled) return;
        setHtml(typeof res.data === "string" ? res.data : String(res.data));
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load invoice preview",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, billId, docType, reloadKey]);

  const handlePrint = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.focus();
      win.print();
    } catch {
      const w = window.open("", "_blank");
      if (w) {
        w.document.write(html);
        w.document.close();
        w.focus();
        w.print();
      }
    }
  }, [html]);

  const zoomIn = () =>
    setZoom((z) => Math.min(MAX_ZOOM, +(z + 0.15).toFixed(2)));
  const zoomOut = () =>
    setZoom((z) => Math.max(MIN_ZOOM, +(z - 0.15).toFixed(2)));
  const zoomFit = () => setZoom(1);

  const clientName = useMemo(
    () => bill?.client?.companyName || bill?.client?.representativeName || "",
    [bill],
  );

  if (!bill) return null;

  const canDownload = userRole !== "sales";
  const hasRemarks = !!(bill.remark?.trim() || bill.accountantRemark?.trim());
  const ready = !loading && !error && !!html;

  /* ── Header ── */
  const header = (
    <div className="shrink-0 border-b border-slate-200 bg-white">
      <div className="flex items-center gap-3 px-4 sm:px-6 py-3">
        <div className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <FileText className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-base sm:text-lg font-semibold text-slate-900">
              {bill.billNumber || "Invoice"}
            </h2>
            <StatusBadge status={bill.status} docType={docType} />
          </div>
          {clientName && (
            <p className="truncate text-xs sm:text-sm text-slate-500">
              {clientName}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            disabled={!ready}
            title="Print invoice"
            className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-slate-300
                       bg-white px-3 py-2 text-sm font-medium text-slate-700
                       hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>

          {canDownload && (
            <div className="hidden sm:block">
              <DownloadInvoiceButton
                bill={bill}
                variant="primary"
                size="md"
                label="Download PDF"
              />
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="ml-1 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Remarks strip */}
      {hasRemarks && (
        <div className="border-t border-amber-100 bg-amber-50/70">
          <button
            type="button"
            onClick={() => setRemarksOpen((v) => !v)}
            className="flex w-full items-center gap-2 px-4 sm:px-6 py-2 text-left"
          >
            <StickyNote className="h-4 w-4 shrink-0 text-amber-600" />
            <span className="flex-1 truncate text-xs font-medium text-amber-800">
              {remarksOpen
                ? "Remarks"
                : bill.remark?.trim() || bill.accountantRemark?.trim()}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-amber-600 transition-transform ${remarksOpen ? "rotate-180" : ""}`}
            />
          </button>

          {remarksOpen && (
            <div className="space-y-3 px-4 sm:px-6 pb-3">
              {bill.remark?.trim() && (
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                    Sales Remark
                  </div>
                  <p className="text-sm text-amber-900 whitespace-pre-wrap break-words">
                    {bill.remark}
                  </p>
                </div>
              )}
              {bill.accountantRemark?.trim() && (
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                    Accountant Remark
                  </div>
                  <p className="text-sm text-amber-900 whitespace-pre-wrap break-words">
                    {bill.accountantRemark}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Zoom toolbar */}
      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-4 sm:px-6 py-1.5">
        <span className="text-xs text-slate-500">A4 · Preview</span>
        <div className="flex items-center gap-1">
          <IconBtn
            onClick={zoomOut}
            disabled={!ready || zoom <= MIN_ZOOM}
            title="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </IconBtn>
          <button
            type="button"
            onClick={zoomFit}
            disabled={!ready}
            title="Fit to width"
            className="min-w-[52px] rounded-md px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            {Math.round(scale * 100)}%
          </button>
          <IconBtn
            onClick={zoomIn}
            disabled={!ready || zoom >= MAX_ZOOM}
            title="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </IconBtn>
          <IconBtn onClick={zoomFit} disabled={!ready} title="Fit to width">
            <Maximize2 className="h-4 w-4" />
          </IconBtn>
        </div>
      </div>
    </div>
  );

  /* ── Mobile sticky footer ── */
  const footer = (
    <div
      className="sm:hidden shrink-0 flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-2.5"
      style={{ paddingBottom: "max(0.625rem, env(safe-area-inset-bottom))" }}
    >
      <button
        type="button"
        onClick={handlePrint}
        disabled={!ready}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300
                   bg-white px-3 py-2.5 text-sm font-medium text-slate-700 disabled:opacity-50"
      >
        <Printer className="h-4 w-4" />
        Print
      </button>
      {canDownload && (
        <div className="flex-1">
          <DownloadInvoiceButton
            bill={bill}
            variant="primary"
            size="md"
            label="Download PDF"
            className="w-full"
          />
        </div>
      )}
    </div>
  );

  return (
    <InvoiceModal
      isOpen={isOpen}
      onClose={onClose}
      header={header}
      footer={footer}
    >
      {loading && <PaperSkeleton />}
      {!loading && error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      )}
      {ready && (
        <PaperPreview
          html={html}
          iframeRef={iframeRef}
          zoom={zoom}
          onScaleChange={setScale}
          title={`Invoice ${bill.billNumber || bill._id}`}
        />
      )}
    </InvoiceModal>
  );
};
