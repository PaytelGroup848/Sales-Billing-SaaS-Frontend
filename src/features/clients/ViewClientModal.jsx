import { Mail, Phone, MapPin, FileText, UserCog } from "lucide-react";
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

export const ViewClientModal = ({ isOpen, onClose, client }) => {
  if (!client) return null;

  const isCollect = client.openingBalanceType === "To Collect";
  const initials = (client.representativeName || client.companyName || "P")
    .trim()
    .charAt(0)
    .toUpperCase();

  const partyTypeClass =
    client.partyType === "Supplier"
      ? "bg-amber-100 text-amber-700"
      : "bg-blue-100 text-blue-700";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Party Details" size="lg">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-lg font-semibold text-indigo-700">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-gray-900">
                {client.representativeName || "—"}
              </p>
              <p className="truncate text-sm text-gray-500">
                {client.companyName || "No company name"}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${partyTypeClass}`}
                >
                  {client.partyType || "Customer"}
                </span>
                {client.country && (
                  <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                    <MapPin className="h-3 w-3" />
                    {client.country}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Opening balance */}
          <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
              Opening Balance
            </p>
            <p className="mt-1 text-xl font-semibold text-gray-900">
              ₹ {formatAmount(client.openingBalance)}
            </p>
            <span
              className={`mt-1 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                isCollect
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-rose-100 text-rose-700"
              }`}
            >
              {client.openingBalanceType || "To Pay"}
            </span>
          </div>
        </div>

        {/* Contact details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
          <DetailItem
            label="Phone"
            value={
              client.phone ? (
                <span className="inline-flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-gray-400" />
                  {client.phone}
                </span>
              ) : null
            }
          />
          <DetailItem
            label="Email"
            value={
              client.email ? (
                <span className="inline-flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-gray-400" />
                  {client.email}
                </span>
              ) : null
            }
          />
          <DetailItem label="GST Number" value={client.gstNumber} />
          <DetailItem
            label="Sales Representative"
            value={client.salesRepName || client.createdBy?.name}
          />
          <DetailItem label="State" value={client.state} />
          <DetailItem label="State Code" value={client.stateCode} />
          <DetailItem label="Country" value={client.country} />
          <DetailItem
            label="No. of Invoices"
            value={
              <span className="inline-flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-gray-400" />
                {client.billCount ?? 0}
              </span>
            }
          />
          <DetailItem
            label="Address"
            value={client.address}
            className="sm:col-span-2"
          />
          <DetailItem
            label="Created By"
            value={
              client.createdBy?.name ? (
                <span className="inline-flex items-center gap-2">
                  <UserCog className="h-3.5 w-3.5 text-gray-400" />
                  {client.createdBy.name}
                </span>
              ) : null
            }
          />
          <DetailItem
            label="Created At"
            value={client.createdAt ? formatDate(client.createdAt) : null}
          />
        </div>
      </div>
    </Modal>
  );
};
