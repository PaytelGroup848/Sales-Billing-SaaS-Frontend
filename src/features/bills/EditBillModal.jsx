import { useState, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Trash2,
  UserPlus,
  SlidersHorizontal,
  PackagePlus,
  Search,
  Check,
} from "lucide-react";

import { ItemFormModal } from "../items/ItemFormModal";
import { ItemFieldsModal } from "../items/ItemFieldsModal";
import { getClients, createClient } from "../../api/clients.api";
import { getCompanies, getBanks } from "../../api/company.api";
import { getItems, getItemFields } from "../../api/items.api";
import { createBill, updateBill } from "../../api/bills.api";
import {
  GST_TYPES,
  resolveGstType,
  computeBillTotals,
} from "../../utils/constants";
import { useAuth } from "../../context/AuthContext.jsx";
import { useDebounce } from "../../hooks/useDebounce";
import { formatCurrency } from "../../utils/formatters";
import toast from "react-hot-toast";
import { Modal } from "../../components/ui/Modal.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { Spinner } from "../../components/ui/Spinner.jsx";
import { Input } from "../../components/ui/Input.jsx";

const todayStr = () => new Date().toLocaleDateString("en-CA");
const formatDate = (date) => {
  if (!date) return "";
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().split("T")[0];
};

export const EditBillModal = ({ isOpen, onClose, bill, mode = "edit" }) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAccountant = user?.role === "accountant";
  const canManageItems = user?.role === "superadmin" || user?.role === "sales";
  const isRenewMode = mode === "renew";

  /* ---------------------------- Form state ---------------------------- */
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClient, setSelectedClient] = useState(null);
  const [showNewParty, setShowNewParty] = useState(false);
  const [newPartyName, setNewPartyName] = useState("");

  const [companyId, setCompanyId] = useState("");
  const [bankId, setBankId] = useState("");

  const [billingDate, setBillingDate] = useState(todayStr());
  const [renewalDate, setRenewalDate] = useState("");
  const [gstType, setGstType] = useState("igst");

  const [lines, setLines] = useState([]);
  const [itemSearch, setItemSearch] = useState("");
  const [itemDropdownOpen, setItemDropdownOpen] = useState(false);
  const [remark, setRemark] = useState("");

  const [isItemFormOpen, setIsItemFormOpen] = useState(false);
  const [isFieldsModalOpen, setIsFieldsModalOpen] = useState(false);

  const debouncedClientSearch = useDebounce(clientSearch, 300);
  const debouncedItemSearch = useDebounce(itemSearch, 300);

  /* ------------------------------- Queries ------------------------------- */
  const { data: clientsData } = useQuery({
    queryKey: ["clients", { search: debouncedClientSearch, allClients: true }],
    queryFn: () =>
      getClients({
        search: debouncedClientSearch,
        limit: 50,
        allClients: true,
      }),
    enabled: isOpen,
  });
  const clientOptions = clientsData?.clients || [];

  const { data: companies = [] } = useQuery({
    queryKey: ["companies"],
    queryFn: getCompanies,
    enabled: isOpen,
  });

  const defaultCompanyId = useMemo(() => {
    const def = companies.find((c) => c.isDefault) || companies[0];
    return def?._id || "";
  }, [companies]);
  const effectiveCompanyId = companyId || defaultCompanyId;
  const selectedCompany = companies.find((c) => c._id === effectiveCompanyId);

  const { data: banks = [] } = useQuery({
    queryKey: ["banks", effectiveCompanyId],
    queryFn: () => getBanks(effectiveCompanyId),
    enabled: isOpen && Boolean(effectiveCompanyId),
  });

  const defaultBankId = useMemo(() => {
    const def = banks.find((b) => b.isDefault) || banks[0];
    return def?._id || "";
  }, [banks]);
  const effectiveBankId = bankId || defaultBankId;

  const { data: itemFields = [] } = useQuery({
    queryKey: ["item-fields"],
    queryFn: getItemFields,
    enabled: isOpen,
    staleTime: 5 * 60 * 1000,
  });

  const { data: itemsData, isFetching: itemsLoading } = useQuery({
    queryKey: ["items", "picker", { search: debouncedItemSearch }],
    queryFn: () => getItems({ search: debouncedItemSearch, limit: 20 }),
    enabled: isOpen,
  });
  const itemOptions = itemsData?.items || [];

  /* -------------------- Prefill from bill (edit/renew) -------------------- */
  useEffect(() => {
    if (!isOpen || !bill) return;

    setClientSearch("");
    setShowNewParty(false);
    setNewPartyName("");
    setSelectedClient(bill.client || null);
    setCompanyId(bill.company?._id || bill.companyId || "");
    setBankId(bill.bank?._id || bill.bankId || "");
    setGstType(bill.gstType || "igst");

    setRemark(
      (isAccountant ? bill.accountantRemark : bill.remark) || bill.remark || "",
    );

    if (isRenewMode) {
      const today = new Date();
      setBillingDate(formatDate(today));
      const nextYear = new Date(today);
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      setRenewalDate(formatDate(nextYear));
    } else {
      setBillingDate(formatDate(bill.billingDate));
      setRenewalDate(formatDate(bill.renewalDate));
    }

    const srcItems = bill.items || [];
    setLines(
      srcItems.map((li, idx) => ({
        rowId: `${li.item || li.itemName}-${idx}-${Date.now()}`,
        item: li.item?._id || li.item,
        itemName: li.itemName || li.item?.itemName || "",
        hsnCode: li.hsnCode || "",
        units: li.units || "",
        quantity: li.quantity ?? 1,
        rate: li.rate ?? 0,
        taxRate: li.taxRate ?? 0,
        typeOfSupply: li.typeOfSupply || "Goods",
        customFields: li.customFields || [],
      })),
    );
  }, [isOpen, bill, isRenewMode, isAccountant]);

  /* Company change resets bank */
  useEffect(() => {
    setBankId("");
  }, [effectiveCompanyId]);

  /* Auto GST type from company vs party */
  useEffect(() => {
    if (!isOpen || !selectedClient || !selectedCompany) return;
    setGstType(resolveGstType(selectedCompany, selectedClient));
  }, [isOpen, selectedClient, selectedCompany]);

  /* New global field → merge into lines */
  useEffect(() => {
    if (!isOpen) return;
    setLines((prev) =>
      prev.map((line) => {
        const existing = new Map(
          (line.customFields || []).map((f) => [f.key, f.value]),
        );
        return {
          ...line,
          customFields: itemFields.map((f) => ({
            key: f.key,
            label: f.label,
            value: existing.get(f.key) ?? "",
          })),
        };
      }),
    );
  }, [isOpen, itemFields]);

  /* ------------------------------- Mutations ------------------------------- */
  const createPartyMutation = useMutation({
    mutationFn: (name) =>
      createClient({ representativeName: name, partyType: "Customer" }),
    onSuccess: (created) => {
      toast.success("Party created successfully!");
      queryClient.invalidateQueries(["clients"]);
      setSelectedClient(created);
      setShowNewParty(false);
      setNewPartyName("");
      setClientSearch("");
    },
    onError: (error) =>
      toast.error(error.response?.data?.message || "Failed to create party"),
  });

  const updateMutation = useMutation({
    mutationFn: (data) => updateBill(bill?._id, data),
    onSuccess: () => {
      toast.success("Bill updated successfully!");
      queryClient.invalidateQueries(["bills"]);
      onClose();
    },
    onError: (error) =>
      toast.error(error.response?.data?.message || "Failed to update bill"),
  });

  const createMutation = useMutation({
    mutationFn: createBill,
    onSuccess: () => {
      toast.success("Renewal bill created successfully!");
      queryClient.invalidateQueries(["bills"]);
      queryClient.invalidateQueries(["items"]);
      queryClient.invalidateQueries(["clients"]);
      onClose();
    },
    onError: (error) =>
      toast.error(
        error.response?.data?.message || "Failed to create renewal bill",
      ),
  });

  const mutation = isRenewMode ? createMutation : updateMutation;

  /* ------------------------------- Line items ------------------------------- */
  const buildCustomFields = (item) =>
    itemFields.map((field) => ({
      key: field.key,
      label: field.label,
      value:
        item?.customFields?.find((cf) => cf.key === field.key)?.value || "",
    }));

  const addItemToLines = (item) => {
    setLines((prev) => [
      ...prev,
      {
        rowId: `${item._id}-${Date.now()}`,
        item: item._id,
        itemName: item.itemName,
        hsnCode: item.hsnCode || "",
        units: item.units || "",
        quantity: 1,
        maxStock: item.quantity ?? 0,
        rate: item.rate ?? 0,
        taxRate: item.taxRate ?? 0,
        typeOfSupply: item.typeOfSupply || "Goods",
        customFields: buildCustomFields(item),
      },
    ]);
  };

  const updateLine = (rowId, patch) =>
    setLines((prev) =>
      prev.map((line) => (line.rowId === rowId ? { ...line, ...patch } : line)),
    );

  const updateLineCustomField = (rowId, key, value) =>
    setLines((prev) =>
      prev.map((line) =>
        line.rowId === rowId
          ? {
              ...line,
              customFields: line.customFields.map((f) =>
                f.key === key ? { ...f, value } : f,
              ),
            }
          : line,
      ),
    );

  const removeLine = (rowId) =>
    setLines((prev) => prev.filter((line) => line.rowId !== rowId));

  const totals = computeBillTotals(lines, gstType);


  const handleSubmit = (e) => {
    e.preventDefault();

    // 1. Basic checks
    if (!selectedClient?._id) return toast.error("Please select a party");
    const validLines = lines.filter((line) => line.itemName);
    if (!validLines.length) return toast.error("Please add at least one item");

    // 2. Quantity > 0 check
    if (validLines.some((line) => Number(line.quantity) <= 0)) {
      return toast.error("Quantity must be greater than 0");
    }

    // 3. Stock limit check
    const overStockedLine = validLines.find(
      (line) =>
        line.maxStock !== undefined && Number(line.quantity) > line.maxStock,
    );
    if (overStockedLine) {
      return toast.error(
        `Cannot bill ${overStockedLine.quantity} ${overStockedLine.units || "units"} of "${overStockedLine.itemName}". Only ${overStockedLine.maxStock} in stock.`,
      );
    }

    // 4. Date check
    if (!billingDate) return toast.error("Billing date is required");

    // 5. Prepare payload
    const itemsWithAmount = validLines.map((line) => {
      const qty = Number(line.quantity) || 0;
      const rate = Number(line.rate) || 0;
      const lineAmount = +(qty * rate).toFixed(2);
      return {
        item: line.item || undefined,
        itemName: line.itemName,
        hsnCode: line.hsnCode,
        units: line.units,
        quantity: qty,
        rate,
        amount: lineAmount,
        taxRate: Number(line.taxRate) || 0,
        typeOfSupply: line.typeOfSupply,
        customFields: line.customFields,
      };
    });

    const totalAmount = +itemsWithAmount
      .reduce((sum, l) => sum + l.amount, 0)
      .toFixed(2);

    const payload = {
      clientId: selectedClient._id,
      items: itemsWithAmount,
      amount: totalAmount,
      gstType,
      companyId: effectiveCompanyId || undefined,
      bankId: effectiveBankId || undefined,
      billingDate,
      renewalDate: renewalDate || undefined,
    };

    // Edit me Accountant aur Sales ka remark alag hota hai
    if (isAccountant) payload.accountantRemark = remark;
    else payload.remark = remark;

    // Renewal mode me parentBillId attach karo
    if (isRenewMode && bill?._id) payload.parentBillId = bill._id;

    mutation.mutate(payload);
  };

  if (!bill) return null;

  const partyName = (client) =>
    client?.companyName || client?.representativeName || "Unnamed Party";

  const companyOptions = companies.map((c) => ({
    value: c._id,
    label: c.name,
  }));
  const bankOptions = banks.map((b) => ({
    value: b._id,
    label: b.bankName
      ? `${b.bankName}${b.accountNumber ? ` • ${b.accountNumber}` : ""}`
      : b.accountNumber || "Bank Account",
  }));

  const title = isRenewMode ? "Renew Bill" : "Edit Bill";
  const submitLabel = isRenewMode ? "Create Renewal Bill" : "Update Bill";
  const pendingLabel = isRenewMode ? "Creating..." : "Updating...";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="full">
      <>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ---------- Top row: Party | Company & Bank | Dates & GST ---------- */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Party */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-gray-700">
                  Party <span className="text-red-500">*</span>
                </label>
                {canManageItems && (
                  <button
                    type="button"
                    onClick={() => setShowNewParty((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {showNewParty ? "Cancel" : "Create Party"}
                  </button>
                )}
              </div>

              {showNewParty ? (
                <div className="flex items-end gap-2 rounded-lg border border-indigo-200 bg-indigo-50/50 p-3">
                  <Input
                    label="Party Name"
                    value={newPartyName}
                    onChange={(e) => setNewPartyName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const name = newPartyName.trim();
                        if (name) createPartyMutation.mutate(name);
                      }
                    }}
                    placeholder="Enter party name"
                    className="flex-1"
                    autoFocus
                  />
                  <Button
                    type="button"
                    onClick={() => {
                      const name = newPartyName.trim();
                      if (!name) return toast.error("Party name is required");
                      createPartyMutation.mutate(name);
                    }}
                    disabled={createPartyMutation.isPending}
                  >
                    <Check className="w-4 h-4" />
                    Add
                  </Button>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      placeholder="Search party..."
                      className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    />
                  </div>
                  <div className="max-h-56 overflow-y-auto rounded-lg border border-gray-200">
                    {clientOptions.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-gray-400">
                        No parties found.
                      </p>
                    ) : (
                      clientOptions.map((client) => {
                        const isSelected = selectedClient?._id === client._id;
                        return (
                          <button
                            key={client._id}
                            type="button"
                            onClick={() => setSelectedClient(client)}
                            className={`w-full border-b border-gray-100 px-4 py-2.5 text-left text-sm last:border-0 ${
                              isSelected
                                ? "bg-indigo-50 text-indigo-700"
                                : "hover:bg-gray-50"
                            }`}
                          >
                            <div className="font-medium">
                              {partyName(client)}
                            </div>
                            <div className="text-xs text-gray-500">
                              {[client.representativeName, client.phone]
                                .filter(Boolean)
                                .join(" • ") || "—"}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </>
              )}

              {selectedClient && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="font-medium text-emerald-800">
                    {partyName(selectedClient)}
                  </span>
                </div>
              )}
            </div>

            {/* Company & Bank */}
            <div className="space-y-4">
              <Select
                label="Company"
                options={
                  companyOptions.length
                    ? companyOptions
                    : [{ value: "", label: "No company configured" }]
                }
                value={effectiveCompanyId}
                onChange={(e) => setCompanyId(e.target.value)}
                disabled={!companyOptions.length}
              />

              <Select
                label="Bank Account"
                options={
                  bankOptions.length
                    ? bankOptions
                    : [{ value: "", label: "No bank account" }]
                }
                value={effectiveBankId}
                onChange={(e) => setBankId(e.target.value)}
                disabled={!bankOptions.length}
              />

              {selectedCompany && (
                <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-500">
                  {selectedCompany.state || "—"}
                  {selectedCompany.stateCode
                    ? ` (Code: ${selectedCompany.stateCode})`
                    : ""}
                  {selectedCompany.gstin
                    ? ` • GSTIN: ${selectedCompany.gstin}`
                    : ""}
                </div>
              )}
            </div>

            {/* Dates & GST */}
            <div className="space-y-4">
              <Input
                label="Billing Date *"
                type="date"
                value={billingDate}
                onChange={(e) => setBillingDate(e.target.value)}
              />
              <Input
                label="Renewal Date (Optional)"
                type="date"
                value={renewalDate}
                onChange={(e) => setRenewalDate(e.target.value)}
              />
              <Select
                label="GST Type"
                options={GST_TYPES}
                value={gstType}
                onChange={(e) => setGstType(e.target.value)}
              />
            </div>
          </div>

          {/* ---------- Items ---------- */}
          <div className="rounded-xl border border-gray-200">
            <div className="flex flex-col gap-3 border-b border-gray-200 p-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <PackagePlus className="w-4 h-4 text-indigo-600" />
                Items
              </div>

              <div className="flex flex-1 flex-col gap-2 md:flex-row md:items-center md:justify-end">
                <div className="relative md:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                    onFocus={() => setItemDropdownOpen(true)}
                    onBlur={() =>
                      setTimeout(() => setItemDropdownOpen(false), 150)
                    }
                    placeholder="Search items to add..."
                    className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                  />

                  {itemDropdownOpen && (
                    <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                      {itemsLoading && itemOptions.length === 0 ? (
                        <div className="flex justify-center py-6">
                          <Spinner size="sm" />
                        </div>
                      ) : itemOptions.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-gray-400">
                          No items found.
                        </p>
                      ) : (
                        itemOptions.map((item) => (
                          <button
                            key={item._id}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              addItemToLines(item);
                              setItemSearch("");
                              setItemDropdownOpen(false);
                            }}
                            className="w-full border-b border-gray-100 px-4 py-2 text-left text-sm last:border-0 hover:bg-gray-50"
                          >
                            <div className="flex justify-between items-center">
                              <div className="font-medium text-gray-800">
                                {item.itemName}
                              </div>
                              {/* 👇 NAYA: Available Stock show karo */}
                              <div
                                className={`text-xs font-semibold px-2 py-0.5 rounded-full ${item.quantity > 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}
                              >
                                Stock: {item.quantity} {item.units || "PCS"}
                              </div>
                            </div>
                            <div className="text-xs text-gray-500 mt-0.5">
                              {formatCurrency(item.rate)}
                              {item.hsnCode ? ` • HSN ${item.hsnCode}` : ""}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {canManageItems && (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setIsItemFormOpen(true)}
                    >
                      <Plus className="w-4 h-4" />
                      New Item
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setIsFieldsModalOpen(true)}
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                      Manage Fields
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Lines table */}
            {lines.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-gray-500">
                No items added yet. Search above and select an item.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                      <th className="px-3 py-2 font-semibold">Item</th>
                      <th className="w-24 px-3 py-2 font-semibold">Qty</th>
                      <th className="w-28 px-3 py-2 font-semibold">Rate</th>
                      <th className="w-24 px-3 py-2 font-semibold">Tax %</th>
                      <th className="w-32 px-3 py-2 text-right font-semibold">
                        Amount
                      </th>
                      <th className="w-12 px-3 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((line) => (
                      <tr
                        key={line.rowId}
                        className="border-t border-gray-100 align-top"
                      >
                        <td className="px-3 py-3">
                          <div className="font-medium text-gray-900">
                            {line.itemName}
                          </div>
                          <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-gray-500">
                            {line.hsnCode && <span>HSN: {line.hsnCode}</span>}
                            <span>{line.units || "No."}</span>
                          </div>

                          {line.customFields?.length > 0 && (
                            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                              {line.customFields.map((field) => (
                                <div key={field.key}>
                                  <label className="mb-0.5 block text-[11px] font-medium text-gray-500">
                                    {field.label}
                                  </label>
                                  <input
                                    value={field.value}
                                    onChange={(e) =>
                                      updateLineCustomField(
                                        line.rowId,
                                        field.key,
                                        e.target.value,
                                      )
                                    }
                                    className="w-full rounded-md border border-gray-300 px-2 py-1 text-xs focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            max={
                              line.maxStock !== undefined
                                ? line.maxStock
                                : undefined
                            }
                            value={line.quantity}
                            onChange={(e) =>
                              updateLine(line.rowId, {
                                quantity: e.target.value,
                              })
                            }
                            className={`w-full rounded-md border px-2 py-1.5 text-sm outline-none transition-colors
      ${
        Number(line.quantity) <= 0
          ? "border-rose-500 focus:ring-2 focus:ring-rose-500/20 bg-rose-50 text-rose-700"
          : line.maxStock !== undefined && Number(line.quantity) > line.maxStock
            ? "border-rose-500 focus:ring-2 focus:ring-rose-500/20 bg-rose-50 text-rose-700"
            : "border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
      }
    `}
                          />

                          {Number(line.quantity) <= 0 && (
                            <p className="mt-1 text-[10px] font-medium text-rose-500">
                              Quantity must be &gt; 0
                            </p>
                          )}
                          {line.maxStock !== undefined &&
                            Number(line.quantity) > line.maxStock && (
                              <p className="mt-1 text-[10px] font-medium text-rose-500">
                                Only {line.maxStock} available
                              </p>
                            )}
                        </td>
                        <td className="px-3 py-3">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={line.rate}
                            onChange={(e) =>
                              updateLine(line.rowId, { rate: e.target.value })
                            }
                            className="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                          />
                        </td>
                        <td className="px-3 py-3">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={line.taxRate}
                            onChange={(e) =>
                              updateLine(line.rowId, {
                                taxRate: e.target.value,
                              })
                            }
                            className="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                          />
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-gray-900">
                          {formatCurrency(
                            (Number(line.quantity) || 0) *
                              (Number(line.rate) || 0),
                          )}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            title="Remove item"
                            onClick={() => removeLine(line.rowId)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Totals */}
            <div className="flex justify-end border-t border-gray-200 bg-gray-50 px-4 py-3">
              <div className="w-full max-w-xs space-y-1 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Taxable Amount</span>
                  <span>{formatCurrency(totals.taxable)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>GST</span>
                  <span>{formatCurrency(totals.tax)}</span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-1 text-base font-semibold text-gray-900">
                  <span>Total</span>
                  <span>{formatCurrency(totals.total)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ---------- Remark ---------- */}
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

          {/* ---------- Footer ---------- */}
          <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? pendingLabel : submitLabel}
            </Button>
          </div>
        </form>

        <ItemFormModal
          isOpen={isItemFormOpen}
          onClose={() => setIsItemFormOpen(false)}
          item={null}
          onCreated={(item) => addItemToLines(item)}
        />
        <ItemFieldsModal
          isOpen={isFieldsModalOpen}
          onClose={() => setIsFieldsModalOpen(false)}
        />
      </>
    </Modal>
  );
};
