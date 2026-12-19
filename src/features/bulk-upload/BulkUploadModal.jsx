import { useEffect, useRef, useState } from "react";
import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import toast from "react-hot-toast";

const ACCEPT = ".xlsx,.xls,.csv";

const formatSize = (bytes) => {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const BulkUploadModal = ({
  isOpen,
  onClose,
  title = "Bulk Upload",
  description = "Upload an Excel (.xlsx, .xls) or CSV (.csv) file to add records in bulk.",
  templateFileName = "Bulk_Upload_Template.xlsx",
  onDownloadTemplate,
  uploadFn,
  onSuccess,
}) => {
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setFile(null);
      setResult(null);
      setIsUploading(false);
      setIsDownloading(false);
    }
  }, [isOpen]);

  const handlePick = (selected) => {
    if (!selected) return;
    if (!/\.(xlsx|xls|csv)$/i.test(selected.name)) {
      toast.error("Only Excel (.xlsx, .xls) or CSV (.csv) files are allowed");
      return;
    }
    setResult(null);
    setFile(selected);
  };

  const handleDownloadTemplate = async () => {
    if (!onDownloadTemplate) return;
    setIsDownloading(true);
    try {
      const res = await onDownloadTemplate();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", templateFileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error("Failed to download template");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    try {
      const res = await uploadFn(file);
      const payload = res?.data || {};
      setResult(payload);
      if (payload.createdCount > 0) {
        toast.success(res?.message || "Records uploaded successfully!");
        onSuccess?.(payload);
      } else {
        toast.error("No records were uploaded. Please check the file.");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to upload file. Please retry.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <div className="space-y-4">
        <p className="text-sm text-gray-600">{description}</p>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <div className="text-sm text-gray-600">
            <p className="font-medium text-gray-700">
              Need a ready-to-fill file?
            </p>
            <p className="text-xs text-gray-500">
              Download the template with the correct columns.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={handleDownloadTemplate}
            disabled={isDownloading}
          >
            <Download className="w-4 h-4" />
            {isDownloading ? "Downloading..." : "Download Template"}
          </Button>
        </div>

        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handlePick(e.dataTransfer.files?.[0]);
          }}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 bg-white px-6 py-8 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/40"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-gray-700">
            Click to choose a file or drag &amp; drop here
          </p>
          <p className="text-xs text-gray-400">
            Supported formats: .xlsx, .xls, .csv (max 5 MB)
          </p>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => handlePick(e.target.files?.[0])}
          />
        </div>

        {file && (
          <div className="flex items-center gap-3 rounded-lg border border-indigo-100 bg-indigo-50/60 px-4 py-3">
            <FileSpreadsheet className="w-5 h-5 shrink-0 text-indigo-600" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-800">
                {file.name}
              </p>
              <p className="text-xs text-gray-500">{formatSize(file.size)}</p>
            </div>
          </div>
        )}

        {result && (
          <div className="space-y-3 rounded-lg border border-gray-200 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-green-50 px-3 py-1.5 text-sm font-semibold text-green-700">
                <CheckCircle2 className="w-4 h-4" />
                {result.createdCount} uploaded
              </span>
              {result.skippedCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-700">
                  <AlertTriangle className="w-4 h-4" />
                  {result.skippedCount} skipped
                </span>
              )}
            </div>

            {result.errors?.length > 0 && (
              <div className="max-h-40 overflow-y-auto rounded-lg border border-amber-100 bg-amber-50/60 p-3">
                <ul className="space-y-1 text-xs text-amber-800">
                  {result.errors.map((err, idx) => (
                    <li key={idx}>
                      <span className="font-semibold">Row {err.row}:</span>{" "}
                      {err.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isUploading}
          >
            {result ? "Close" : "Cancel"}
          </Button>
          <Button
            type="button"
            onClick={handleUpload}
            disabled={!file || isUploading}
          >
            {isUploading ? "Uploading..." : "Upload"}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
