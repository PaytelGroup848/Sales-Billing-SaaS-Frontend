import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { StickyNote } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { updateBillRemark } from "../../api/bills.api";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

export const RemarkButton = ({ bill, disabled = false }) => {
  const { user } = useAuth();
  const userRole = user.role;
  const queryClient = useQueryClient();

  const [isOpen, setIsOpen] = useState(false);
  const [salesRemark, setSalesRemark] = useState(bill.remark || "");
  const [accountantRemark, setAccountantRemark] = useState(
    bill.accountantRemark || "",
  );

  const canEditSalesRemark = ["sales", "superadmin"].includes(userRole);
  const canEditAccountantRemark = ["accountant", "superadmin"].includes(
    userRole,
  );
  const hasRemark = Boolean(
    bill.remark?.trim() || bill.accountantRemark?.trim(),
  );

  const mutation = useMutation({
    mutationFn: (payload) => updateBillRemark(bill._id, payload),
    onSuccess: () => {
      toast.success("Remark updated");
      queryClient.invalidateQueries(["bills"]);
      setIsOpen(false);
    },
    onError: (error) =>
      toast.error(error.response?.data?.message || "Failed to update remark"),
  });

  const handleOpen = () => {
    setSalesRemark(bill.remark || "");
    setAccountantRemark(bill.accountantRemark || "");
    setIsOpen(true);
  };

  const handleSave = () => {
    const payload = {};
    if (canEditSalesRemark) payload.remark = salesRemark;
    if (canEditAccountantRemark) payload.accountantRemark = accountantRemark;
    mutation.mutate(payload);
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleOpen}
        disabled={disabled}
        title="View / update remark"
      >
        <StickyNote
          className={`w-4 h-4 ${hasRemark ? "text-amber-500" : "text-gray-400"}`}
        />
      </Button>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Invoice Remark"
        size="md"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">
              Sales Remark
            </label>
            <textarea
              rows={3}
              value={salesRemark}
              onChange={(e) => setSalesRemark(e.target.value)}
              disabled={!canEditSalesRemark}
              placeholder={
                canEditSalesRemark
                  ? "Add a remark for this invoice (optional)"
                  : "No sales remark"
              }
              className="w-full resize-none rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 shadow-sm outline-none transition-all duration-200 placeholder:text-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-gray-50 disabled:text-gray-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">
              Accountant Remark
            </label>
            <textarea
              rows={3}
              value={accountantRemark}
              onChange={(e) => setAccountantRemark(e.target.value)}
              disabled={!canEditAccountantRemark}
              placeholder={
                canEditAccountantRemark
                  ? "Add a remark for this invoice (optional)"
                  : "No accountant remark"
              }
              className="w-full resize-none rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 shadow-sm outline-none transition-all duration-200 placeholder:text-gray-400 focus:border-amber-500 focus:ring-4 focus:ring-amber-100 disabled:bg-gray-50 disabled:text-gray-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-1">
            <Button
              variant="secondary"
              onClick={() => setIsOpen(false)}
              disabled={mutation.isPending}
            >
              Close
            </Button>
            {(canEditSalesRemark || canEditAccountantRemark) && (
              <Button
                variant="primary"
                onClick={handleSave}
                disabled={mutation.isPending}
              >
                {mutation.isPending ? "Saving..." : "Save Remark"}
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
};
