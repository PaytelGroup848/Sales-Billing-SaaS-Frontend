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
  Share2,
  Check,
  Download,
} from "lucide-react";
import { DownloadInvoiceButton } from "./DownloadInvoiceButton";
import api from "../../api/axios.js";
import toast from "react-hot-toast";
import { BILL_TEMPLATES, DEFAULT_BILL_TEMPLATE } from "../../utils/constants";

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
      className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center p-0 sm:p-6 bg-slate-900/60 backdrop-blur-sm inv-fade"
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

      <div className="inv-pop relative flex flex-col w-full bg-white shadow-2xl overflow-hidden h-[100dvh] sm:h-[92vh] sm:max-w-[1100px] sm:rounded-2xl ring-1 ring-black/5">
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
   A4 paper preview
   ───────────────────────────────────────────────────────────── */
const PaperPreview = ({ html, iframeRef, zoom, onScaleChange, title }) => {
  const scrollRef = useRef(null);
  const [availableWidth, setAvailableWidth] = useState(A4_WIDTH_PX);
  const [docHeight, setDocHeight] = useState(A4_HEIGHT_PX);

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
            setTimeout(measure, 200);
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
    className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
  >
    {children}
  </button>
);

const StatusBadge = ({ status, docType, copyType }) => {
  const map = {
    draft: "bg-amber-50 text-amber-700 ring-amber-200",
    approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    rejected: "bg-red-50 text-red-700 ring-red-200",
  };

  let label = status || "Invoice";
  if (docType === "proforma") label = "Proforma";
  else if (status === "approved") label = "Paid";
  else if (copyType) label = copyType;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${map[status] || "bg-slate-50 text-slate-600 ring-slate-200"}`}
    >
      {label}
    </span>
  );
};

/* ─────────────────────────────────────────────────────────────
   View Bill Modal
   ───────────────────────────────────────────────────────────── */
export const ViewBillModal = ({ isOpen, onClose, bill, userRole }) => {
  const [htmlMap, setHtmlMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // Which template the currently-cached HTML was rendered for. When it differs
  // from the selected template we show the skeleton instead of stale HTML.
  const [htmlTemplate, setHtmlTemplate] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [scale, setScale] = useState(1);
  const [remarksOpen, setRemarksOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const iframeRef = useRef(null);

  // Copy state
  const [selectedCopies, setSelectedCopies] = useState(["Original"]);
  const [activeTab, setActiveTab] = useState("Original");

  // Template override (defaults to the bill's saved template)
  const [template, setTemplate] = useState(DEFAULT_BILL_TEMPLATE);

  // Download State
  const [downloading, setDownloading] = useState(false);

  const [sharing, setSharing] = useState(false);

  const docType = bill?.status === "draft" ? "proforma" : "tax";
  const billId = bill?._id;

  useEffect(() => {
    if (!isOpen) return;
    setZoom(1);
    setRemarksOpen(false);
    setSelectedCopies(["Original"]);
    setActiveTab("Original");
    // Old bills without a template fall back to "tally".
    setTemplate(bill?.template || DEFAULT_BILL_TEMPLATE);
    // Force a fresh skeleton render on open (avoid stale HTML from a prior open).
    setHtmlTemplate(null);
  }, [isOpen, billId, bill?.template]);

  // Fetch HTML for all selected copies
  useEffect(() => {
    if (!isOpen || !billId) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    const fetchHtml = async (copyType) => {
      const res = await api.get(`/pdf/${billId}/html`, {
        params: { type: docType, copyType, template },
        responseType: "text",
        transformResponse: [(data) => data],
      });
      return typeof res.data === "string" ? res.data : String(res.data);
    };

    Promise.all(selectedCopies.map((c) => fetchHtml(c)))
      .then((results) => {
        if (cancelled) return;
        const newMap = {};
        selectedCopies.forEach((copy, idx) => {
          newMap[copy] = results[idx];
        });
        setHtmlMap((prev) => ({ ...prev, ...newMap }));
        setHtmlTemplate(template);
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
  }, [isOpen, billId, docType, reloadKey, selectedCopies, template]);

  const handlePrint = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.focus();
      win.print();
    } catch (err) {
      console.error("Print failed", err);
    }
  }, []);

const handleWhatsAppShare = async () => {
  if (!bill?._id) return;
  setSharing(true);
  try {

    const res = await api.post(`/bills/${billId}/share-link`, {
      copyType: activeTab,
      template,
    });
    const shareUrl = res.data.data.url;
    const companyName = bill.companySnapshot?.name || "CtrlBooks";
    const clientName =
      bill.client?.companyName || bill.client?.representativeName || "Customer";


    const text = `Hello ${clientName},\n\nPlease find your invoice (${bill.billNumber} - ${activeTab.toUpperCase()}) here:\n${shareUrl}\n\nThank you,\n${companyName}`;
    const encoded = encodeURIComponent(text);


    window.open(`https://wa.me/?text=${encoded}`, "_blank");
  } catch (error) {
    console.error(error);
    toast.error("Failed to generate share link");
  } finally {
    setSharing(false);
  }
};

  const handleDownload = async () => {
    if (selectedCopies.length === 0) {
      return toast.error("Please select at least one copy to download.");
    }

    setDownloading(true);
    const toastId = toast.loading("Downloading invoices...");

    try {
      for (const copy of selectedCopies) {
        const res = await api.get(`/pdf/${billId}`, {
          params: { type: docType, copyType: copy, template },
          responseType: "blob",
        });

        const blob = new Blob([res.data], { type: "application/pdf" });
        const url = window.URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;

        const fileName =
          docType === "proforma"
            ? bill.proformaNumber || bill.billNumber
            : bill.billNumber;

        link.setAttribute("download", `${fileName}-${copy}.pdf`);
        document.body.appendChild(link);
        link.click();

        link.remove();
        window.URL.revokeObjectURL(url);

        // 500ms delay to prevent browser from blocking multiple downloads
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
      toast.success("All selected invoices downloaded!", { id: toastId });
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Failed to download some invoices.", { id: toastId });
    } finally {
      setDownloading(false);
    }
  };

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
  const activeHtml = htmlMap[activeTab] || "";
  // Cached HTML belongs to a different template than the one selected => stale,
  // so show the skeleton instead of the previous template's preview.
  const stale = htmlTemplate !== template;
  const loadingPreview = loading || stale;
  const ready = !loadingPreview && !error && !!activeHtml;

  const toggleCopy = (copy) => {
    setSelectedCopies((prev) => {
      const next = prev.includes(copy)
        ? prev.filter((c) => c !== copy)
        : [...prev, copy];
      if (!next.includes(activeTab) && next.length > 0) setActiveTab(next[0]);
      return next;
    });
  };

  const selectAllCopies = () => {
    if (selectedCopies.length === 3) {
      setSelectedCopies([]);
    } else {
      setSelectedCopies(["Original", "Duplicate", "Challan"]);
      setActiveTab("Original");
    }
  };

  /* ── Header ── */
  const header = (
    <div className="shrink-0 border-b border-slate-200 bg-white">
      {/* Top Bar */}
      <div className="flex items-center gap-3 px-4 sm:px-6 py-3">
        <div className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <FileText className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-base sm:text-lg font-semibold text-slate-900">
              {bill.billNumber || "Invoice"}
            </h2>
            <StatusBadge
              status={bill.status}
              docType={docType}
              copyType={activeTab}
            />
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
            onClick={handleWhatsAppShare}
            disabled={!ready || sharing}
            title="Share via WhatsApp"
            className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
          >
            {sharing ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
            {sharing ? "Sharing..." : "WhatsApp"}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={!ready}
            className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
          {canDownload && (
            <button
              type="button"
              onClick={handleDownload}
              disabled={!ready || downloading || selectedCopies.length === 0}
              className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {downloading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {downloading
                ? "Downloading..."
                : `Download ${selectedCopies.length > 0 ? `(${selectedCopies.length})` : ""}`}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ml-1 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Copies Toolbar */}
      <div className="flex flex-wrap items-center justify-between border-t border-slate-100 px-4 sm:px-6 py-2 bg-slate-50/50">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-500">
            Copies to download:
          </span>

          {/* Select All Button */}
          <button
            type="button"
            onClick={selectAllCopies}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            {selectedCopies.length === 3 ? "Clear all" : "Select all"}
          </button>

          <div className="w-px h-4 bg-slate-300 mx-1"></div>

          {["Original", "Duplicate", "Challan"].map((copy) => (
            <button
              key={copy}
              type="button"
              onClick={() => toggleCopy(copy)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                selectedCopies.includes(copy)
                  ? "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300"
                  : "bg-white text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {selectedCopies.includes(copy) && <Check className="h-3 w-3" />}
              {copy}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {/* Template selector — changing it refetches preview for all copies */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="invoice-template"
              className="text-xs font-medium text-slate-500"
            >
              Template:
            </label>
            <select
              id="invoice-template"
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              disabled={loadingPreview}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus:border-indigo-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              {BILL_TEMPLATES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* Tab Switcher (Only shows for preview) */}
          {selectedCopies.length > 1 && (
            <div className="flex items-center rounded-lg bg-slate-200/60 p-1">
              {selectedCopies.map((copy) => (
                <button
                  key={copy}
                  type="button"
                  onClick={() => setActiveTab(copy)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                    activeTab === copy
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {copy}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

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
        onClick={handleWhatsAppShare}
        disabled={!ready}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2.5 text-sm font-medium text-emerald-700 disabled:opacity-50"
      >
        <Share2 className="h-4 w-4" />
        Share
      </button>
      <button
        type="button"
        onClick={handlePrint}
        disabled={!ready}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 disabled:opacity-50"
      >
        <Printer className="h-4 w-4" />
        Print
      </button>
      {canDownload && (
        <button
          type="button"
          onClick={handleDownload}
          disabled={!ready || downloading || selectedCopies.length === 0}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {downloading ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {downloading ? "..." : "PDF"}
        </button>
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
      {loadingPreview && <PaperSkeleton />}
      {!loadingPreview && error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      )}
      {ready && (
        <PaperPreview
          html={activeHtml}
          iframeRef={iframeRef}
          zoom={zoom}
          onScaleChange={setScale}
          title={`Invoice ${bill.billNumber || bill._id}`}
        />
      )}
    </InvoiceModal>
  );
};
