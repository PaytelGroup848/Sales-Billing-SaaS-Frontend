import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import api from "../../api/axios";

export const SharePage = () => {
  const { shareId } = useParams();
  const [searchParams] = useSearchParams();
  const [pdfUrl, setPdfUrl] = useState(null);
  const [error, setError] = useState(null);

  const type = searchParams.get("type") || "tax";
  const copyType = searchParams.get("copyType") || "Original";

  useEffect(() => {
    const fetchPublicPdf = async () => {
      try {
        const res = await api.get(`/pdf/share/${shareId}`, {
          params: { type, copyType },
          responseType: "blob",
        });
        const url = URL.createObjectURL(res.data);
        setPdfUrl(url);
      } catch (err) {
        setError("This link is invalid or has expired.");
      }
    };
    fetchPublicPdf();
  }, [shareId, type, copyType]);

  if (error)
    return <div className="p-10 text-center text-red-500">{error}</div>;

  return (
    <div className="flex h-screen w-full flex-col bg-slate-100">
      <div className="p-4 bg-white shadow flex justify-between items-center">
        <h1 className="font-bold">Invoice</h1>
        {pdfUrl && (
          <a
            href={pdfUrl}
            download={`Invoice-${copyType}.pdf`}
            className="bg-indigo-600 text-white px-4 py-2 rounded"
          >
            Download
          </a>
        )}
      </div>
      {pdfUrl ? (
        <iframe
          src={pdfUrl}
          className="w-full flex-1 border-0"
          title="Invoice"
        />
      ) : (
        <div className="flex flex-1 items-center justify-center">
          Loading PDF...
        </div>
      )}
    </div>
  );
};
