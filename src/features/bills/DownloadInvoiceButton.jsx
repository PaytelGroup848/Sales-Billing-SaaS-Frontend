import { useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import api from "../../api/axios.js";
import toast from "react-hot-toast";

export const DownloadInvoiceButton = ({
  bill,
  size = "sm",
  variant = "ghost",
  label,
  disabled,
  copyType = "Original",
  template,
}) => {
  const [isChooserOpen, setIsChooserOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const hasBothDocs = Boolean(bill?.proformaNumber);


  const downloadPdf = async (docType) => {
    if (!bill?._id) return;
    setLoading(true);

    try {

      const response = await api.get(`/pdf/${bill._id}`, {
        params: {
          type: docType,
          copyType: copyType,
          template,
        },
        responseType: "blob",
      });

      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;

      // File Name
      const fileName =
        docType === "proforma"
          ? bill.proformaNumber || bill.billNumber
          : bill.billNumber;

      link.setAttribute("download", `${fileName}-${copyType}.pdf`);
      document.body.appendChild(link);
      link.click();

      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success("PDF downloaded successfully!");
    } catch (error) {
      console.error("Download error:", error);
      toast.error(error.response?.data?.message || "Failed to download PDF");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (hasBothDocs) {
      setIsChooserOpen(true);
    } else {
      const docType = bill.status === "draft" ? "proforma" : "tax";
      downloadPdf(docType);
    }
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={handleDownload}
        disabled={disabled || loading}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Download
            className={
              variant === "ghost" ? "w-4 h-4 text-green-500" : "w-4 h-4"
            }
          />
        )}
        {loading ? "Downloading..." : label}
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
              downloadPdf("proforma");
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
              downloadPdf("tax");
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
