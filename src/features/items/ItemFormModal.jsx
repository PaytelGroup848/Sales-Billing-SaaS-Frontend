import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createItem, updateItem } from "../../api/items.api";
import { Modal } from "../../components/ui/Modal";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Button } from "../../components/ui/Button";
import toast from "react-hot-toast";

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

export const ItemFormModal = ({ isOpen, onClose, item }) => {
  const isEdit = Boolean(item);
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState(emptyForm);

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
      });
    } else {
      setFormData(emptyForm);
    }
  }, [isOpen, item]);

  /* Value = Quantity x Rate (auto calculate) */
  const computedValue = (
    Number(formData.quantity || 0) * Number(formData.rate || 0)
  ).toFixed(2);

  const mutation = useMutation({
    mutationFn: (data) =>
      isEdit ? updateItem(item._id, data) : createItem(data),
    onSuccess: () => {
      toast.success(
        isEdit ? "Item updated successfully!" : "Item created successfully!",
      );
      queryClient.invalidateQueries(["items"]);
      onClose();
    },
    onError: (error) => {
      toast.error(
        error.response?.data?.message ||
          `Failed to ${isEdit ? "update" : "create"} item`,
      );
    },
  });

  const handleChange = (e) =>
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.itemName.trim()) {
      return toast.error("Item name is required");
    }

    mutation.mutate({
      ...formData,
      quantity: Number(formData.quantity || 0),
      rate: Number(formData.rate || 0),
      taxRate: Number(formData.taxRate || 0),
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
          <Input
            label="HSN Code"
            name="hsnCode"
            value={formData.hsnCode}
            onChange={handleChange}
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

          <Input
            label="Units"
            name="units"
            value={formData.units}
            onChange={handleChange}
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
