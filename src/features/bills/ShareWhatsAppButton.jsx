import { useState } from "react";
import { Share2, Loader2 } from "lucide-react";
import { Button } from "../../components/ui/Button";
import api from "../../api/axios.js";
import toast from "react-hot-toast";

export const ShareWhatsAppButton = ({
  bill,
  size = "sm",
  variant = "ghost",
  disabled,
}) => {
  const [sharing, setSharing] = useState(false);

  const handleShare = async () => {
    if (!bill?._id) return;
    setSharing(true);

    try {
      // Backend se dynamic link generate karo (Original copy ke liye)
      const res = await api.post(`/bills/${bill._id}/share-link`, {
        copyType: "Original",
      });

      const shareUrl = res.data.data.url;
      const companyName = bill.companySnapshot?.name || "CtrlBooks";
      const clientName =
        bill.client?.companyName ||
        bill.client?.representativeName ||
        "Customer";
      const billNumber = bill.billNumber || "Invoice";

      // WhatsApp Message Format
      const text = `Hello ${clientName},\n\nPlease find your invoice (${billNumber} - ORIGINAL) here:\n${shareUrl}\n\nThank you,\n${companyName}`;
      const encoded = encodeURIComponent(text);

      // Open WhatsApp
      window.open(`https://wa.me/?text=${encoded}`, "_blank");
    } catch (error) {
      console.error("Share error:", error);
      toast.error("Failed to generate share link");
    } finally {
      setSharing(false);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleShare}
      disabled={disabled || sharing}
      title="Share via WhatsApp"
    >
      {sharing ? (
        <Loader2 className="w-4 h-4 text-green-600 animate-spin" />
      ) : (
        <Share2 className="w-4 h-4 text-green-600" />
      )}
    </Button>
  );
};
