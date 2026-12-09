import { Package, UserCog } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { formatDate } from "../../utils/formatters";

const formatAmount = (value) =>
  new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const DetailItem = ({ label, value, className = "" }) => (
  <div className={className}>
    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
      {label}
    </p>
    <p className="mt-1 text-sm font-medium text-gray-900 break-words">
      {value || "—"}
    </p>
  </div>
);

export const ViewItemModal = ({ isOpen, onClose, item }) => {
  if (!item) return null;

  const supplyClass = {
    Goods: "bg-blue-100 text-blue-700",
    Services: "bg-amber-100 text-amber-700",
    "Capital Goods": "bg-purple-100 text-purple-700",
  }[item.typeOfSupply || "Goods"];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Item Details" size="lg">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
              <Package className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-gray-900">
                {item.itemName || "—"}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${supplyClass}`}
                >
                  {item.typeOfSupply || "Goods"}
                </span>
                {item.hsnCode && (
                  <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                    HSN: {item.hsnCode}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Value */}
          <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
              Value
            </p>
            <p className="mt-1 text-xl font-semibold text-gray-900">
              ₹ {formatAmount(item.value)}
            </p>
            <span className="mt-1 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
              {item.quantity ?? 0} x ₹ {formatAmount(item.rate)}
            </span>
          </div>
        </div>

        {/* Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
          <DetailItem label="Quantity" value={item.quantity ?? 0} />
          <DetailItem label="Rate" value={`₹ ${formatAmount(item.rate)}`} />
          <DetailItem label="Value" value={`₹ ${formatAmount(item.value)}`} />
          <DetailItem label="Units" value={item.units} />
          <DetailItem label="Godown" value={item.godown} />
          <DetailItem label="HSN Code" value={item.hsnCode} />
          <DetailItem
            label="Tax Rate"
            value={`${item.taxType || "GST"} ${item.taxRate ?? 0}%`}
          />
          <DetailItem label="Type Of Supply" value={item.typeOfSupply} />
          <DetailItem
            label="Created By"
            value={
              item.createdBy?.name ? (
                <span className="inline-flex items-center gap-2">
                  <UserCog className="h-3.5 w-3.5 text-gray-400" />
                  {item.createdBy.name}
                </span>
              ) : null
            }
          />
          <DetailItem
            label="Created At"
            value={item.createdAt ? formatDate(item.createdAt) : null}
          />
        </div>

        {/* Global custom fields (e.g. IMEI) */}
        {item.customFields?.filter((f) => f.value)?.length > 0 && (
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
              Additional Fields
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
              {item.customFields
                .filter((f) => f.value)
                .map((field) => (
                  <DetailItem
                    key={field.key}
                    label={field.label}
                    value={field.value}
                  />
                ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
