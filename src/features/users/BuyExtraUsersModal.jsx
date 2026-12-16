import { useState } from "react";
import { Minus, Plus, UserPlus, Info } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { Spinner } from "../../components/ui/Spinner";
import { createExtraUsersOrder, verifyPayment } from "../../api/payment.api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { loadRazorpayScript } from "../../utils/razorpay.js";

const EXTRA_USER_PRICE = 1000;
const MAX_QUANTITY = 50;

export const BuyExtraUsersModal = ({ isOpen, onClose }) => {
  const { user, updateUser } = useAuth();
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);

  const planSeats = user?.maxUsers ?? 0;
  const extraSeats = user?.extraUsers ?? 0;
  const total = quantity * EXTRA_USER_PRICE;

  const handleClose = () => {
    if (isProcessing) return;
    setQuantity(1);
    onClose();
  };

  const changeQuantity = (delta) => {
    setQuantity((q) => Math.min(MAX_QUANTITY, Math.max(1, q + delta)));
  };

  const handleBuy = async () => {
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      toast.error("Failed to load Razorpay. Please check your connection.");
      return;
    }

    setIsProcessing(true);
    try {
      const order = await createExtraUsersOrder(quantity);

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "CtrlBooks",
        description: `${quantity} Extra User${quantity > 1 ? "s" : ""} (1 Year)`,
        order_id: order.orderId,
        prefill: {
          name: user?.name || "",
          email: user?.email || "",
          contact: user?.phone || "",
        },
        theme: { color: "#4f46e5" },
        handler: async (response) => {
          try {
            const verified = await verifyPayment({
              ...response,
              type: "extra_users",
              quantity,
            });
            updateUser(verified.user);
            queryClient.invalidateQueries(["users"]);
            toast.success(
              `${quantity} extra user${quantity > 1 ? "s" : ""} added successfully!`,
            );
            setQuantity(1);
            onClose();
          } catch (error) {
            toast.error(
              error.response?.data?.message || "Payment verification failed.",
            );
          } finally {
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
            toast.error("Payment cancelled");
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      setIsProcessing(false);
      toast.error(error.response?.data?.message || "Could not start payment");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Add More Users"
      size="sm"
    >
      <div className="space-y-5">
        <div className="flex items-start gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <p className="text-xs text-indigo-900">
            Grow your team anytime! Add more users for just{" "}
            <span className="font-semibold">
              ₹{EXTRA_USER_PRICE} per user/year
            </span>
            .
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
          <p className="text-xs text-gray-500">Current Seats</p>
          <p className="text-sm font-semibold text-gray-900">
            {planSeats} plan user{planSeats !== 1 ? "s" : ""}
            {extraSeats > 0 && ` + ${extraSeats} extra`}
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Number of Extra Users
          </label>
          <div className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-2">
            <button
              type="button"
              onClick={() => changeQuantity(-1)}
              disabled={quantity <= 1 || isProcessing}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 text-gray-700 transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="text-lg font-bold text-gray-900">{quantity}</span>
            <button
              type="button"
              onClick={() => changeQuantity(1)}
              disabled={quantity >= MAX_QUANTITY || isProcessing}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 text-gray-700 transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-200 px-4 py-3">
          <span className="text-sm font-medium text-slate-600">
            Total Payable
          </span>
          <span className="text-xl font-bold text-slate-800">
            ₹{total.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="flex justify-end gap-3 pt-1">
          <Button
            variant="secondary"
            onClick={handleClose}
            disabled={isProcessing}
          >
            Cancel
          </Button>
          <Button onClick={handleBuy} disabled={isProcessing}>
            {isProcessing ? (
              <Spinner size="sm" />
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                Pay ₹{total.toLocaleString("en-IN")}
              </>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
