import { Users, ArrowDownLeft, ArrowUpRight } from "lucide-react";

const formatAmount = (value) =>
  new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

export const PartySummaryCards = ({
  summary,
  active = "",
  onChange,
  isLoading,
}) => {
  const s = summary || {};

  const cards = [
    {
      key: "",
      label: "All Parties",
      caption: "Collect + Pay",
      count: s.all?.count ?? 0,
      amount: s.all?.amount ?? 0,
      icon: Users,
      iconClass: "bg-indigo-50 text-indigo-600",
      activeClass: "border-indigo-500 ring-2 ring-indigo-500/20",
    },
    {
      key: "To Collect",
      label: "To Collect",
      caption: "Receivable",
      count: s.toCollect?.count ?? 0,
      amount: s.toCollect?.amount ?? 0,
      icon: ArrowDownLeft,
      iconClass: "bg-emerald-50 text-emerald-600",
      activeClass: "border-emerald-500 ring-2 ring-emerald-500/20",
      labelClass: "text-emerald-600",
    },
    {
      key: "To Pay",
      label: "To Pay",
      caption: "Payable",
      count: s.toPay?.count ?? 0,
      amount: s.toPay?.amount ?? 0,
      icon: ArrowUpRight,
      iconClass: "bg-rose-50 text-rose-600",
      activeClass: "border-rose-500 ring-2 ring-rose-500/20",
      labelClass: "text-rose-600",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const isActive = active === card.key;

        return (
          <button
            key={card.label}
            type="button"
            onClick={() => onChange(card.key)}
            aria-pressed={isActive}
            className={`flex items-center justify-between rounded-xl border bg-white p-3 text-left shadow-sm transition-all duration-200 hover:shadow-md ${
              isActive ? card.activeClass : "border-gray-200"
            }`}
          >
            <div className="min-w-0">
              <p
                className={`text-xs font-medium ${card.labelClass || "text-gray-500"}`}
              >
                {card.label}
              </p>
              <p className="mt-0.5 text-xl font-semibold text-gray-900">
                {isLoading ? "—" : card.count}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-gray-400">
                {formatAmount(card.amount)} · {card.caption}
              </p>
            </div>

            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${card.iconClass}`}
            >
              <Icon className="h-4 w-4" />
            </span>
          </button>
        );
      })}
    </div>
  );
};
