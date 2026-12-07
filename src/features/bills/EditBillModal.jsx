import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { Select } from "../../components/ui/Select";
import { getClients } from "../../api/clients.api";
import { createBill, updateBill } from "../../api/bills.api";
import { DEFAULT_SPECS, SERVICES, getBillTax } from "../../utils/constants";
import { useCompany } from "../../hooks/useCompany";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

export const EditBillModal = ({ isOpen, onClose, bill, mode = "edit" }) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: company } = useCompany();
  const isAccountant = user?.role === "accountant";
  const [step, setStep] = useState(1);
  const [clientId, setClientId] = useState("");
  const [service, setService] = useState("");
  const [clientSearch, setClientSearch] = useState("");
  const [specifications, setSpecifications] = useState([]);
  const [billingDate, setBillingDate] = useState("");
  const [renewalDate, setRenewalDate] = useState("");
  const [amount, setAmount] = useState("");
  const [remark, setRemark] = useState("");
  const isRenewMode = mode === "renew";

  const { data: clientsData } = useQuery({
    queryKey: ["clients", { search: clientSearch }],
    queryFn: () => getClients({ search: clientSearch, limit: 50 }),
    enabled: isOpen,
  });

  useEffect(() => {
    if (bill) {
      setClientId(bill?.client?._id);
      setService(bill?.service);
      setRemark((isAccountant ? bill?.accountantRemark : bill?.remark) || "");

      if (isRenewMode) {
        const existingSpecs = bill?.specifications
          ? bill.specifications.filter((s) => s.key !== "Type")
          : [];
        setSpecifications([
          ...existingSpecs,
          { key: "Type", value: "Renewal" },
        ]);

        const today = new Date();
        const todayStr = today.toISOString().split("T")[0];
        setBillingDate(todayStr);

        const nextYear = new Date(today);
        nextYear.setFullYear(nextYear.getFullYear() + 1);
        setRenewalDate(nextYear.toISOString().split("T")[0]);

        setAmount(bill?.amount.toString());
      } else {
        setSpecifications(bill?.specifications);
        setBillingDate(new Date(bill?.billingDate).toISOString().split("T")[0]);
        setRenewalDate(new Date(bill?.renewalDate).toISOString().split("T")[0]);
        setAmount(bill?.amount.toString());
      }
    }
  }, [bill, isRenewMode, isAccountant]);

  const updateMutation = useMutation({
    mutationFn: (data) => updateBill(bill?._id, data),
    onSuccess: () => {
      toast.success("Bill updated successfully!");
      queryClient.invalidateQueries(["bills"]);
      onClose();
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update bill");
    },
  });

  const createMutation = useMutation({
    mutationFn: (data) => createBill(data),
    onSuccess: () => {
      toast.success("Renewal bill created successfully!");
      queryClient.invalidateQueries(["bills"]);
      onClose();
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to create renewal bill");
    },
  });

  const mutation = isRenewMode ? createMutation : updateMutation;

  const handleSpecChange = (index, field, value) => {
    const newSpecs = [...specifications];
    newSpecs[index][field] = value;
    setSpecifications(newSpecs);
  };

  const addSpec = () => {
    setSpecifications([...specifications, { key: "", value: "" }]);
  };

  const removeSpec = (index) => {
    setSpecifications(specifications.filter((_, i) => i !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const submitData = {
      clientId,
      service,
      specifications,
      billingDate,
      renewalDate,
      amount: parseFloat(amount),
    };
    if (isAccountant) {
      submitData.accountantRemark = remark;
    } else {
      submitData.remark = remark;
    }
    if (isRenewMode && bill?._id) {
      submitData.parentBillId = bill._id;
    }
    mutation.mutate(submitData);
  };

  if (!bill) return null;

  const selectedClient = clientsData?.clients?.find((c) => c._id === clientId);
  const selectedService = SERVICES.find((s) => s.value === service);
  const taxClient = selectedClient || bill?.client;

  const tax = getBillTax(taxClient, amount, company?.stateCode);
  const amountWithGSTLabel =
    tax.taxType === "none"
      ? "Amount (No GST)"
      : tax.taxType === "cgst_sgst"
        ? "Amount with CGST+SGST (9%+9%)"
        : "Amount with IGST (18%)";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isRenewMode ? "Renew Bill" : "Edit Bill"} size="xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Party
              </label>
              <div className="space-y-2">
                <Input
                  placeholder="Search clients..."
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                />
                <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-lg">
                  {clientsData?.clients?.map((client) => (
                    <button
                      key={client._id}
                      type="button"
                      onClick={() => setClientId(client._id)}
                      className={`
                        w-full text-left px-4 py-2 text-sm border-b border-gray-100 last:border-0
                        ${
                          client._id === clientId
                            ? "bg-indigo-50 text-indigo-700"
                            : "hover:bg-gray-50"
                        }
                      `}
                    >
                      <div className="font-medium">{client?.companyName}</div>
                      <div className="text-xs text-gray-500">
                        {client?.representativeName} - {client?.phone}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Service
              </label>
              <div className="grid grid-cols-3 gap-3">
                {SERVICES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setService(s.value)}
                    className={`
                      p-4 border-2 rounded-lg text-center transition-colors
                      ${
                        service === s.value
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-gray-200 hover:border-gray-300"
                      }
                    `}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                onClick={() => setStep(2)}
                disabled={!clientId || !service}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Party:</span>
                  <span className="ml-2 font-medium">
                    {selectedClient?.companyName || bill?.client?.companyName}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Service:</span>
                  <span className="ml-2 font-medium">
                    {selectedService?.label}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Specifications
              </label>
              <div className="space-y-2">
                {specifications.map((spec, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      placeholder="Key"
                      value={spec.key}
                      onChange={(e) =>
                        handleSpecChange(index, "key", e.target.value)
                      }
                      className="flex-1"
                    />
                    <Input
                      placeholder="Value"
                      value={spec.value}
                      onChange={(e) =>
                        handleSpecChange(index, "value", e.target.value)
                      }
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSpec(index)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                <Button type="button" variant="secondary" onClick={addSpec}>
                  <Plus className="w-4 h-4" />
                  Add Row
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Input
                label="Billing Date"
                type="date"
                value={billingDate}
                onChange={(e) => setBillingDate(e.target.value)}
                required
              />
              <Input
                label="Renewal Date"
                type="date"
                value={renewalDate}
                onChange={(e) => setRenewalDate(e.target.value)}
                required
              />
              <Input
                label="Amount (without GST)"
                type="number"
                prefix="₹"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
              <Input
                label={amountWithGSTLabel}
                type="text"
                prefix="₹"
                value={Math.round(tax.total).toLocaleString("en-IN")}
                readOnly
                tabIndex={-1}
                className="pointer-events-none"
              />
            </div>

            {tax.taxType === "cgst_sgst" && (
              <p className="text-xs text-gray-500">
                CGST 9%: ₹ {Math.round(tax.cgst).toLocaleString("en-IN")} |
                SGST 9%: ₹ {Math.round(tax.sgst).toLocaleString("en-IN")}
              </p>
            )}
            {tax.taxType === "igst" && (
              <p className="text-xs text-gray-500">
                IGST 18%: ₹ {Math.round(tax.igst).toLocaleString("en-IN")}
              </p>
            )}

            <Input
              label={
                isAccountant
                  ? "Accountant Remark (Optional)"
                  : "Sales Remark (Optional)"
              }
              as="textarea"
              rows={2}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="Add a remark for this bill (optional)"
            />
      

            <div className="flex justify-between">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setStep(1)}
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending
                  ? isRenewMode
                    ? "Creating..."
                    : "Updating..."
                  : isRenewMode
                    ? "Create Renewal Bill"
                    : "Update Bill"}
              </Button>
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
};
