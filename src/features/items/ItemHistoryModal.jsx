import { useQuery } from "@tanstack/react-query";
import {
  PackagePlus,
  PencilLine,
  ArrowRight,
  UserCog,
  FileText,
} from "lucide-react"; // 👈 FileText import kiya
import { Modal } from "../../components/ui/Modal";
import { Spinner } from "../../components/ui/Spinner";
import { getItemHistory } from "../../api/items.api";

const formatDateTime = (date) =>
  new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const formatValue = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
};

export const ItemHistoryModal = ({ isOpen, onClose, item }) => {
  const { data: history = [], isLoading } = useQuery({
    queryKey: ["item-history", item?._id],
    queryFn: () => getItemHistory(item._id),
    enabled: isOpen && Boolean(item?._id),
  });

  if (!item) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`History — ${item.itemName || "Item"}`}
      size="lg"
    >
      {isLoading ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : history.length === 0 ? (
        <p className="py-10 text-center text-sm text-gray-500">
          No history available for this item.
        </p>
      ) : (
        <ol className="relative space-y-6 border-l-2 border-gray-200 pl-6">
          {history.map((entry) => {
            const isCreated = entry.action === "created";

            return (
              <li key={entry._id} className="relative">
                {/* Timeline dot */}
                <span
                  className={`absolute -left-[35px] flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white ${
                    isCreated
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-indigo-100 text-indigo-700"
                  }`}
                >
                  {isCreated ? (
                    <PackagePlus className="h-3.5 w-3.5" />
                  ) : (
                    <PencilLine className="h-3.5 w-3.5" />
                  )}
                </span>

                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-900">
                      {isCreated ? "Stock created" : "Stock updated"}
                    </p>
                    <span className="text-xs text-gray-400">
                      {formatDateTime(entry.createdAt)}
                    </span>
                  </div>

                  {/* 👇 NAYA: Reason Badge */}
                  {!isCreated && entry.reason && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 border border-blue-100">
                      <FileText className="h-3.5 w-3.5" />
                      {entry.reason}
                    </div>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                    <span className="inline-flex items-center gap-1">
                      <UserCog className="h-3.5 w-3.5 text-gray-400" />
                      {entry.performedByName || "Unknown"}
                    </span>
                    {entry.performedByRole && (
                      <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium capitalize text-gray-600">
                        {entry.performedByRole}
                      </span>
                    )}
                  </div>

                  {/* Field-level diff */}
                  {!isCreated && entry.changes?.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-gray-100 pt-3">
                      {entry.changes.map((change, idx) => (
                        <div
                          key={`${change.field}-${idx}`}
                          className="flex flex-wrap items-center gap-2 text-xs"
                        >
                          <span className="font-medium text-gray-600">
                            {change.label}:
                          </span>
                          <span className="rounded bg-rose-50 px-2 py-0.5 text-rose-700 line-through">
                            {formatValue(change.from)}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-gray-400" />
                          <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-700">
                            {formatValue(change.to)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {isCreated && (
                    <p className="mt-2 text-xs text-gray-500">
                      Initial quantity: {item.quantity ?? 0} @ ₹{" "}
                      {item.rate ?? 0}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Modal>
  );
};
