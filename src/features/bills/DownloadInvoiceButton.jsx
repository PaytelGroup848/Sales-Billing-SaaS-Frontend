import { useState } from "react";
import { Download, FileText } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:9000";

// Open a bill's generated PDF. `type` selects the document variant
// ("proforma" | "tax"); when omitted the backend derives it from the status.
const openInvoicePdf = (billId, type) => {
  const query = type ? `?type=${type}` : "";
  window.open(`${API_BASE}/api/pdf/${billId}${query}`, "_blank");
};

/**
 * Download action for a bill. Superadmin-created bills are approved right away
 * but also carry a Proforma number, so they offer both the Proforma and the Tax
 * Invoice. Every other bill keeps the single download action.
 */
export const DownloadInvoiceButton = ({
  bill,
  size = "sm",
  variant = "ghost",
  label,
  disabled,
}) => {
  const [isChooserOpen, setIsChooserOpen] = useState(false);
  const hasBothDocs = Boolean(bill?.proformaNumber);

  const handleDownload = () => {
    if (hasBothDocs) {
      setIsChooserOpen(true);
    } else {
      openInvoicePdf(bill._id);
    }
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={handleDownload}
        disabled={disabled}
      >
        <Download
          className={variant === "ghost" ? "w-4 h-4 text-green-500" : "w-4 h-4"}
        />
        {label}
      </Button>

      <Modal
        isOpen={isChooserOpen}
        onClose={() => setIsChooserOpen(false)}
        title="Download Invoice"
        size="sm"
      >
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              openInvoicePdf(bill._id, "proforma");
              setIsChooserOpen(false);
            }}
            className="flex w-full items-center gap-3 rounded-lg border border-gray-200 px-4 py-3 text-left text-sm font-medium text-gray-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50"
          >
            <FileText className="w-4 h-4 text-indigo-500" />
            Proforma Invoice
            <span className="ml-auto text-xs font-normal text-gray-400">
              {bill.proformaNumber}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              openInvoicePdf(bill._id, "tax");
              setIsChooserOpen(false);
            }}
            className="flex w-full items-center gap-3 rounded-lg border border-gray-200 px-4 py-3 text-left text-sm font-medium text-gray-700 transition-colors hover:border-green-300 hover:bg-green-50"
          >
            <FileText className="w-4 h-4 text-green-600" />
            Tax Invoice
            <span className="ml-auto text-xs font-normal text-gray-400">
              {bill.billNumber}
            </span>
          </button>
        </div>
      </Modal>
    </>
  );
};
