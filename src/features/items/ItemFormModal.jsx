import { useState, useEffect } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import {
  createItem,
  updateItem,
  searchHsn,
  getItemFields,
} from "../../api/items.api";
import { Modal } from "../../components/ui/Modal";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Button } from "../../components/ui/Button";
import toast from "react-hot-toast";
import { SuggestInput } from "../../components/ui/SuggestInput";
import { UNITS } from "../../utils/units";

const SUPPLY_TYPES = [
  { value: "Goods", label: "Goods" },
  { value: "Services", label: "Services" },
  { value: "Capital Goods", label: "Capital Goods" },
];

const TAX_TYPES = [
  { value: "GST", label: "GST" },
  { value: "VAT", label: "VAT" },
];

const emptyForm = {
  itemName: "",
  quantity: "",
  rate: "",
  hsnCode: "",
  units: "",
  godown: "",
  taxType: "GST",
  taxRate: "",
  typeOfSupply: "Goods",
};

const useDebounce = (value, ms = 400) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
};

export const ItemFormModal = ({ isOpen, onClose, item, onCreated }) => {
  const isEdit = Boolean(item);
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState(emptyForm);

  const debouncedHsn = useDebounce(formData.hsnCode.trim());

  /* Global custom field definitions (e.g. IMEI) — user defined in the Item module */
  const { data: itemFields = [] } = useQuery({
    queryKey: ["item-fields"],
    queryFn: getItemFields,
    enabled: isOpen,
    staleTime: 5 * 60 * 1000,
  });

  const { data: hsnList = [], isFetching: hsnLoading } = useQuery({
    queryKey: ["hsn-search", debouncedHsn],
    queryFn: () => searchHsn(debouncedHsn),
    enabled: isOpen && debouncedHsn.length >= 2,
    staleTime: 1000 * 60 * 60,
  });

  const hsnSuggestions = hsnList.slice(0, 15).map((h) => ({
    value: h.c,
    label: h.n,
  }));

  const unitSuggestions = UNITS.filter(
    (u) =>
      u.value.toLowerCase().includes(formData.units.toLowerCase()) ||
      u.label.toLowerCase().includes(formData.units.toLowerCase()),
  );

  const setField = (name) => (val) =>
    setFormData((prev) => ({ ...prev, [name]: val }));

  useEffect(() => {
    if (!isOpen) return;

    if (item) {
      setFormData({
        itemName: item.itemName || "",
        quantity: item.quantity ?? "",
        rate: item.rate ?? "",
        hsnCode: item.hsnCode || "",
        units: item.units || "",
        godown: item.godown || "",
        taxType: item.taxType || "GST",
        taxRate: item.taxRate ?? "",
        typeOfSupply: item.typeOfSupply || "Goods",
        customFields: Array.isArray(item.customFields)
          ? item.customFields.map((f) => ({
              key: f.key,
              label: f.label,
              value: f.value ?? "",
            }))
          : [],
      });
    } else {
      setFormData({ ...emptyForm, customFields: [] });
    }
  }, [isOpen, item]);

  /* Har global field form me hamesha dikhni chahiye — naam se match karke
     value preserve karo (e.g. IMEI field baad me add hui ho). */
  useEffect(() => {
    if (!isOpen) return;
    setFormData((prev) => {
      const existing = new Map(
        (prev.customFields || []).map((f) => [f.key, f.value]),
      );
      return {
        ...prev,
        customFields: itemFields.map((field) => ({
          key: field.key,
          label: field.label,
          value: existing.get(field.key) ?? "",
        })),
      };
    });
  }, [isOpen, itemFields]);

  /* Value = Quantity x Rate (auto calculate) */
  const computedValue = (
    Number(formData.quantity || 0) * Number(formData.rate || 0)
  ).toFixed(2);

  const mutation = useMutation({
    mutationFn: (data) =>
      isEdit ? updateItem(item._id, data) : createItem(data),
    onSuccess: (data) => {
      toast.success(
        isEdit ? "Item updated successfully!" : "Item created successfully!",
      );
      queryClient.invalidateQueries(["items"]);
      if (!isEdit) onCreated?.(data);
      onClose();
    },
    onError: (error) => {
      toast.error(
        error.response?.data?.message ||
          `Failed to ${isEdit ? "update" : "create"} item`,
      );
    },
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    const nonNegativeFields = ["quantity", "rate", "taxRate"];

    // Prevent negative values
    if (nonNegativeFields.includes(name) && Number(value) < 0) {
      toast.error("Negative values are not allowed");
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /* Global custom field (e.g. IMEI) ki value update */
  const handleCustomFieldChange = (key, value) =>
    setFormData((prev) => ({
      ...prev,
      customFields: (prev.customFields || []).map((field) =>
        field.key === key ? { ...field, value } : field,
      ),
    }));

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.itemName.trim()) {
      return toast.error("Item name is required");
    }

    const quantity = Number(formData.quantity || 0);
    const rate = Number(formData.rate || 0);
    const taxRate = Number(formData.taxRate || 0);

    // Validate negative values
    if (quantity < 0 || rate < 0 || taxRate < 0) {
      return toast.error("Quantity, Rate and Tax Rate cannot be negative");
    }

    // Validate invalid numeric values
    if (
      !Number.isFinite(quantity) ||
      !Number.isFinite(rate) ||
      !Number.isFinite(taxRate)
    ) {
      return toast.error("Please enter valid numeric values");
    }

    mutation.mutate({
      ...formData,
      quantity,
      rate,
      taxRate,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? "Edit Item" : "Add Item"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Item Name *"
            name="itemName"
            value={formData.itemName}
            onChange={handleChange}
            required
          />
          <SuggestInput
            label="HSN Code"
            name="hsnCode"
            value={formData.hsnCode}
            onChange={setField("hsnCode")}
            suggestions={hsnSuggestions}
            loading={hsnLoading}
            placeholder="(e.g. 1111 / rice)"
          />
          <Input
            label="Quantity"
            name="quantity"
            type="number"
            min="0"
            step="0.01"
            value={formData.quantity}
            onChange={handleChange}
          />
          <Input
            label="Rate"
            name="rate"
            type="number"
            min="0"
            step="0.01"
            value={formData.rate}
            onChange={handleChange}
          />

          {/* Value: auto calculated, read only */}
          <Input
            label="Value (Quantity x Rate)"
            name="value"
            value={computedValue}
            readOnly
            disabled
          />

          <SuggestInput
            label="Units"
            name="units"
            value={formData.units}
            onChange={setField("units")}
            suggestions={unitSuggestions}
            placeholder="NOS, KGS, PCS..."
          />
          <Input
            label="Godown"
            name="godown"
            value={formData.godown}
            onChange={handleChange}
          />

          {/* Tax Rate: GST / VAT + percentage input */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Tax Rate
            </label>

            <div className="flex h-[42px] min-w-0 overflow-hidden rounded-lg border border-gray-300 bg-white shadow-sm transition-all focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
              {/* GST / VAT toggle */}
              <div className="flex shrink-0 items-center border-r border-gray-200 bg-gray-50 p-1">
                {TAX_TYPES.map((option) => {
                  const isSelected = formData.taxType === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          taxType: option.value,
                        }))
                      }
                      className={`h-full rounded-md px-3 text-xs font-semibold transition-all duration-200 ${
                        isSelected
                          ? "bg-indigo-100 text-indigo-700 shadow-sm"
                          : "text-gray-500 hover:bg-white hover:text-gray-800"
                      }`}
                      aria-pressed={isSelected}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              {/* Percentage */}
              <input
                name="taxRate"
                type="number"
                min="0"
                step="0.01"
                value={formData.taxRate}
                onChange={handleChange}
                placeholder="0"
                aria-label="Tax rate percentage"
                className="min-w-0 flex-1 border-0 bg-transparent px-3 text-sm text-gray-900 outline-none focus:ring-0"
              />
              <span className="flex items-center pr-3 text-sm font-medium text-gray-400">
                %
              </span>
            </div>
          </div>

          <Select
            label="Type Of Supply"
            name="typeOfSupply"
            options={SUPPLY_TYPES}
            value={formData.typeOfSupply}
            onChange={handleChange}
          />
        </div>

        {/* Global custom fields (e.g. IMEI) — defined in "Manage Fields" */}
        {itemFields.length > 0 && (
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
              Additional Fields
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {itemFields.map((field) => (
                <Input
                  key={field.key}
                  label={field.label}
                  value={
                    formData.customFields?.find((f) => f.key === field.key)
                      ?.value || ""
                  }
                  onChange={(e) =>
                    handleCustomFieldChange(field.key, e.target.value)
                  }
                />
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending
              ? isEdit
                ? "Updating..."
                : "Creating..."
              : isEdit
                ? "Update Item"
                : "Add Item"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
