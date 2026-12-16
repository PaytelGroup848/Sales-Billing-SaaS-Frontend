import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Minus,
  SlidersHorizontal,
  PackagePlus,
  Search,
  Check,
  X,
  UserPlus,
  Trash2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import { ItemFieldsModal } from "../items/ItemFieldsModal";
import { getClients, createClient } from "../../api/clients.api";
import { getCompanies, getBanks } from "../../api/company.api";
import { getItems, getItemFields, searchHsn } from "../../api/items.api";
import { createBill, updateBill } from "../../api/bills.api";
import {
  GST_TYPES,
  resolveGstType,
  BILL_TEMPLATES,
  DEFAULT_BILL_TEMPLATE,
} from "../../utils/constants";
import { UNITS } from "../../utils/units";
import { useAuth } from "../../context/AuthContext.jsx";
import { useDebounce } from "../../hooks/useDebounce";
import { formatCurrency } from "../../utils/formatters";
import toast from "react-hot-toast";
import { Button } from "../../components/ui/Button.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { Spinner } from "../../components/ui/Spinner.jsx";
import { Input } from "../../components/ui/Input.jsx";

/* ------------------------------ Helpers ------------------------------ */
const todayStr = () => new Date().toLocaleDateString("en-CA");

const formatDate = (date) => {
  if (!date) return "";
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().split("T")[0];
};

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

const makeRowId = () =>
  `r-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const getItemId = (item) => {
  if (!item) return "";
  return String(item?._id || item);
};

const NO_SPINNER =
  "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";

const inputCls =
  "w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 placeholder:text-slate-400";

/* Custom light scrollbar (works in Chrome/Edge/Safari + Firefox) */
const SCROLLBAR_CSS = `
.bill-scroll { scrollbar-width: thin; scrollbar-color: #c7c7c7 transparent; }
.bill-scroll::-webkit-scrollbar { width: 8px; height: 8px; }
.bill-scroll::-webkit-scrollbar-track { background: transparent; margin: 4px 0; }
.bill-scroll::-webkit-scrollbar-thumb {
  background-color: #c7c7c7;
  border-radius: 9999px;
  border: 2px solid transparent;
  background-clip: content-box;
}
.bill-scroll::-webkit-scrollbar-thumb:hover { background-color: #a5a5a5; }
`;

const ROW_GRID =
  "lg:grid-cols-[28px_minmax(0,2.6fr)_116px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_minmax(0,0.8fr)_minmax(0,1.2fr)_32px]";

const MobileLabel = ({ children }) => (
  <label className="mb-1 block text-[11px] font-medium text-slate-500 lg:hidden">
    {children}
  </label>
);

/* ------------------------------ Search Select ------------------------------ */

const SearchSelect = ({
  value,
  onChange,
  onPick,
  onBlurText,
  options,
  renderOption,
  loading,
  placeholder,
  emptyText = "No results found",
  autoFocus,
}) => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const measure = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const width = Math.min(Math.max(r.width, 280), window.innerWidth - 16);
    const spaceBelow = window.innerHeight - r.bottom;
    const up = spaceBelow < 240 && r.top > spaceBelow;
    setPos({
      left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
      width,
      up,
      top: r.bottom + 4,
      bottom: window.innerHeight - r.top + 4,
      maxH: Math.max(140, Math.min(300, (up ? r.top : spaceBelow) - 16)),
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, measure]);

  useEffect(() => {
    setActive(0);
  }, [options.length, value]);

  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector(`[data-idx="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const pick = (idx) => {
    const opt = options[idx];
    if (!opt) return;
    onPick(opt);
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, Math.max(options.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && options.length > 0) pick(active);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        value={value}
        autoFocus={autoFocus}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setTimeout(() => setOpen(false), 150);
          onBlurText?.();
        }}
        onKeyDown={handleKeyDown}
        className={inputCls}
        autoComplete="off"
      />

      {open &&
        pos &&
        createPortal(
          <div
            ref={listRef}
            onMouseDown={(e) => e.preventDefault()}
            style={{
              position: "fixed",
              left: pos.left,
              width: pos.width,
              maxHeight: pos.maxH,
              zIndex: 10000,
              ...(pos.up ? { bottom: pos.bottom } : { top: pos.top }),
            }}
            className="bill-scroll overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-2xl ring-1 ring-black/5"
          >
            {loading && options.length === 0 ? (
              <div className="flex justify-center py-6">
                <Spinner size="sm" />
              </div>
            ) : options.length === 0 ? (
              <p className="px-3 py-5 text-center text-xs text-slate-400">
                {emptyText}
              </p>
            ) : (
              options.map((opt, i) => (
                <button
                  key={opt._id || opt.value || opt.code || i}
                  type="button"
                  data-idx={i}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(i)}
                  className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    i === active ? "bg-indigo-50" : "hover:bg-slate-50"
                  }`}
                >
                  {renderOption(opt)}
                </button>
              ))
            )}
          </div>,
          document.body,
        )}
    </>
  );
};

/* ------------------------------ Item Picker ------------------------------ */

const ItemPicker = ({ row, usedByOthers, onType, onPick }) => {
  const debounced = useDebounce(row.itemName, 250);

  const { data, isFetching } = useQuery({
    queryKey: ["items", "picker", { search: debounced }],
    queryFn: () => getItems({ search: debounced, limit: 20 }),
    staleTime: 15000,
  });
  const options = data?.items || [];
  const text = row.itemName.trim();

  const leftFor = (item) =>
    Math.max(0, (Number(item.quantity) || 0) - usedByOthers(item._id));

  const handleBlur = () => {
    if (row.item || !text) return;
    const match = options.find(
      (i) => i.itemName.trim().toLowerCase() === text.toLowerCase(),
    );
    if (match) onPick(match);
  };

  return (
    <SearchSelect
      value={row.itemName}
      onChange={onType}
      onPick={onPick}
      onBlurText={handleBlur}
      options={options}
      loading={isFetching}
      placeholder="Search or type item…"
      emptyText="Not in inventory. It will be added automatically."
      renderOption={(item) => {
        const stock = Number(item.quantity) || 0;
        const left = leftFor(item);
        return (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate font-medium text-slate-800">
                {item.itemName}
              </div>
              <div className="text-xs text-slate-500">
                {formatCurrency(item.rate)}
                {item.hsnCode ? ` • HSN ${item.hsnCode}` : ""}
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                left > 0
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              {stock <= 0
                ? "Out of stock"
                : left <= 0
                  ? "All added"
                  : `${left} ${item.units || "PCS"} left`}
            </span>
          </div>
        );
      }}
    />
  );
};

/* ------------------------------ HSN Search ------------------------------ */

const HSNSearch = ({ value, onChange }) => {
  const [search, setSearch] = useState(value || "");
  const debounced = useDebounce(search, 400);

  const { data = [], isFetching } = useQuery({
    queryKey: ["hsn-search", debounced],
    queryFn: () => searchHsn(debounced),
    enabled: debounced.length >= 2,
    staleTime: 1000 * 60 * 60,
  });

  const options = data.slice(0, 15).map((h) => ({
    code: h.c,
    label: h.n,
  }));

  return (
    <SearchSelect
      value={search}
      onChange={(val) => {
        setSearch(val);
        onChange(val);
      }}
      onPick={(opt) => {
        setSearch(opt.code);
        onChange(opt.code);
      }}
      options={options}
      loading={isFetching}
      placeholder="HSN/SAC"
      emptyText="No HSN found"
      renderOption={(opt) => (
        <div>
          <div className="font-semibold text-slate-800">{opt.code}</div>
          <div className="text-xs text-slate-500">{opt.label}</div>
        </div>
      )}
    />
  );
};

/* ------------------------------ Unit Search ------------------------------ */

const UnitSearch = ({ value, onChange }) => {
  const [search, setSearch] = useState(value || "");

  const options = useMemo(() => {
    if (!search) return UNITS;
    const lower = search.toLowerCase();
    return UNITS.filter(
      (u) =>
        u.value.toLowerCase().includes(lower) ||
        u.label.toLowerCase().includes(lower),
    );
  }, [search]);

  return (
    <SearchSelect
      value={search}
      onChange={(val) => {
        setSearch(val);
        onChange(val);
      }}
      onPick={(opt) => {
        setSearch(opt.value);
        onChange(opt.value);
      }}
      options={options}
      loading={false}
      placeholder="Units"
      emptyText="No unit found"
      renderOption={(opt) => (
        <div className="flex w-full items-center justify-between">
          <span className="font-semibold text-slate-800">{opt.value}</span>
          <span className="text-xs text-slate-500">{opt.label}</span>
        </div>
      )}
    />
  );
};

/* ------------------------------ Modal Shell ------------------------------ */

const ModalShell = ({
  isOpen,
  onClose,
  title,
  closeOnEsc = true,
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !closeOnEsc) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !e.defaultPrevented) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, closeOnEsc, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-0 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <style>{SCROLLBAR_CSS}</style>

      <div className="flex h-full w-full max-w-[1500px] flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-full sm:rounded-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden px-3 pt-4 sm:px-5 sm:pb-4">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
};

/* ------------------------------ Section Title ------------------------------ */

const SectionTitle = ({ children, required }) => (
  <div className="mb-2 text-xs font-semibold text-slate-500">
    {children}
    {required && <span className="ml-0.5 text-rose-500">*</span>}
  </div>
);

/* ------------------------------ Advanced Details ------------------------------ */

const EMPTY_CONSIGNEE = {
  name: "",
  country: "",
  state: "",
  postalCode: "",
  gstin: "",
  address: "",
};

const EMPTY_DISPATCH = {
  from: "",
  through: "",
  vehicleNo: "",
  documentNo: "",
  date: "",
};

const EMPTY_ORDER = {
  orderNo: "",
  orderDate: "",
  termsOfDelivery: "",
};

// true when at least one field has a real value
const hasValues = (obj) =>
  !!obj && Object.values(obj).some((v) => String(v ?? "").trim() !== "");

// Copies the customer's details into the consignee (keeps anything it can't fill)
const applyClientToConsignee = (prev, client) => ({
  ...prev,
  name: client?.representativeName || client?.companyName || prev.name || "",
  country: client?.country || prev.country || "India",
  state: client?.state || prev.state || "",
  postalCode:
    client?.postalCode ||
    client?.pincode ||
    client?.zipCode ||
    prev.postalCode ||
    "",
  gstin: client?.gstNumber || prev.gstin || "",
  address: client?.address || prev.address || "",
});

const ADVANCED_TABS = [
  { id: "consignee", label: "Consignee / Ship To" },
  { id: "dispatch", label: "Dispatch Details" },
  { id: "order", label: "Order Details" },
];

/*
  The switch decides if these details are saved with the bill.
  - OFF: nothing from this section is sent (even if the section was opened
    or auto-filled from the customer).
  - ON : consignee / dispatch / order details are saved with the bill.
  Typed values stay in state when the switch is turned off, so the user
  never loses what they typed by accident.
*/
const AdvancedSection = ({
  enabled,
  onEnabledChange,
  open,
  onOpenChange,
  activeTab,
  onTabChange,
  consignee,
  setConsignee,
  dispatchDetails,
  setDispatchDetails,
  orderDetails,
  setOrderDetails,
}) => {
  const toggleEnabled = () => {
    const next = !enabled;
    onEnabledChange(next);
    if (next) onOpenChange(true);
  };

  const bindC = (key) => ({
    value: consignee[key] ?? "",
    onChange: (e) => setConsignee((p) => ({ ...p, [key]: e.target.value })),
  });
  const bindD = (key) => ({
    value: dispatchDetails[key] ?? "",
    onChange: (e) =>
      setDispatchDetails((p) => ({ ...p, [key]: e.target.value })),
  });
  const bindO = (key) => ({
    value: orderDetails[key] ?? "",
    onChange: (e) => setOrderDetails((p) => ({ ...p, [key]: e.target.value })),
  });

  return (
    <section
      className={`rounded-2xl border bg-white shadow-sm transition-colors ${
        enabled ? "border-indigo-200" : "border-slate-200"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => onOpenChange(!open)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          {open ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
          )}
          <span className="text-sm font-bold text-slate-800">
            Advanced Details (Consignee / Ship To, Dispatch, Order)
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              enabled
                ? "bg-emerald-100 text-emerald-700"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            {enabled ? "Added to bill" : "Optional"}
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={toggleEnabled}
          className="flex shrink-0 items-center gap-2 rounded-lg px-1 py-1 text-xs font-semibold text-slate-600 transition hover:text-slate-900"
        >
          <span>{enabled ? "Included in bill" : "Add to bill"}</span>
          <span
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              enabled ? "bg-indigo-600" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                enabled ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </span>
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-200">
          {!enabled ? (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-4 py-4 text-sm text-slate-600">
              <span>
                These details will <b>not</b> be added to this bill. Turn on the
                switch if you want to fill them.
              </span>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={toggleEnabled}
              >
                Add details
              </Button>
            </div>
          ) : (
            <>
              <div className="flex overflow-x-auto border-b border-slate-200 bg-slate-50">
                {ADVANCED_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    className={`shrink-0 px-4 py-3 text-sm font-semibold transition-colors ${
                      activeTab === tab.id
                        ? "border-b-2 border-indigo-600 text-indigo-600"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-4">
                {activeTab === "consignee" && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Input
                      label="Consignee Name"
                      placeholder="Consignee Name"
                      {...bindC("name")}
                    />
                    <Input
                      label="Consignee Country"
                      placeholder="Country"
                      {...bindC("country")}
                    />
                    <Input
                      label="Consignee State"
                      placeholder="State"
                      {...bindC("state")}
                    />
                    <Input
                      label="Postal Code"
                      placeholder="Postal Code"
                      {...bindC("postalCode")}
                    />
                    <Input
                      label="GSTIN/UIN"
                      placeholder="GSTIN/UIN"
                      {...bindC("gstin")}
                    />
                    <div className="sm:col-span-2 lg:col-span-3">
                      <Input
                        label="Address"
                        placeholder="Full Address"
                        {...bindC("address")}
                      />
                    </div>
                  </div>
                )}

                {activeTab === "dispatch" && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Input
                      label="Dispatch From"
                      placeholder="Dispatch From"
                      {...bindD("from")}
                    />
                    <Input
                      label="Dispatch Through"
                      placeholder="Dispatch Through"
                      {...bindD("through")}
                    />
                    <Input
                      label="Vehicle Number"
                      placeholder="Vehicle Number"
                      {...bindD("vehicleNo")}
                    />
                    <Input
                      label="Dispatch Document No"
                      placeholder="Document No"
                      {...bindD("documentNo")}
                    />
                    <Input
                      label="Dispatch Date"
                      type="date"
                      {...bindD("date")}
                    />
                  </div>
                )}

                {activeTab === "order" && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Input
                      label="Order No"
                      placeholder="Order Number"
                      {...bindO("orderNo")}
                    />
                    <Input
                      label="Order Date"
                      type="date"
                      {...bindO("orderDate")}
                    />
                    <Input
                      label="Terms Of Delivery"
                      placeholder="Terms Of Delivery"
                      {...bindO("termsOfDelivery")}
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
};

/* ------------------------------ Edit Bill Modal ------------------------------ */

export const EditBillModal = ({ isOpen, onClose, bill, mode = "edit" }) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const isAccountant = user?.role === "accountant";
  const canManageItems = user?.role === "superadmin" || user?.role === "sales";
  const isRenewMode = mode === "renew";

  const [clientSearch, setClientSearch] = useState("");
  const [selectedClient, setSelectedClient] = useState(null);
  const [showNewParty, setShowNewParty] = useState(false);
  const [newPartyName, setNewPartyName] = useState("");

  const [companyId, setCompanyId] = useState("");
  const [bankId, setBankId] = useState("");

  const [billingDate, setBillingDate] = useState(todayStr());
  const [renewalDate, setRenewalDate] = useState("");
  const [gstType, setGstType] = useState("igst");
  const [template, setTemplate] = useState(DEFAULT_BILL_TEMPLATE);

  const [lines, setLines] = useState([]);
  const [remark, setRemark] = useState("");
  const [isFieldsModalOpen, setIsFieldsModalOpen] = useState(false);

  // Advanced details
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [includeAdvanced, setIncludeAdvanced] = useState(false);
  const [activeTab, setActiveTab] = useState("consignee");
  const [consignee, setConsignee] = useState({ ...EMPTY_CONSIGNEE });
  const [dispatchDetails, setDispatchDetails] = useState({
    ...EMPTY_DISPATCH,
  });
  const [orderDetails, setOrderDetails] = useState({ ...EMPTY_ORDER });

  const debouncedClientSearch = useDebounce(clientSearch, 300);

  // Pick a customer AND pre-fill the consignee from it.
  // (The consignee is only SAVED if the Advanced switch is ON.)
  const selectClient = (client) => {
    setSelectedClient(client);
    if (client) setConsignee((prev) => applyClientToConsignee(prev, client));
  };

  // When the switch is turned ON and the consignee is still empty,
  // fill it from the selected customer.
  const handleAdvancedToggle = (next) => {
    setIncludeAdvanced(next);
    if (next && selectedClient && !hasValues(consignee)) {
      setConsignee((prev) => applyClientToConsignee(prev, selectedClient));
    }
  };

  /* ------------------------------ Clients ------------------------------ */

  const { data: clientsData, isFetching: clientsLoading } = useQuery({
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

  /* ------------------------------ Companies ------------------------------ */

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

  /* ------------------------------ Banks ------------------------------ */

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

  /* ------------------------------ Item Fields ------------------------------ */

  const { data: itemFields = [] } = useQuery({
    queryKey: ["item-fields"],
    queryFn: getItemFields,
    enabled: isOpen,
    staleTime: 5 * 60 * 1000,
  });

  /* ------------------------------ Inventory Stock ------------------------------ */

  const { data: inventoryItemsData, isLoading: inventoryLoading } = useQuery({
    queryKey: ["items", "edit-bill-stock"],
    queryFn: () => getItems({ limit: 10000 }),
    enabled: isOpen,
    staleTime: 15000,
  });

  const inventoryItems = inventoryItemsData?.items || [];

  // Inventory stock lookup: itemId -> current inventory quantity.
  const inventoryStockByItem = useMemo(() => {
    const map = {};

    inventoryItems.forEach((item) => {
      if (!item?._id) return;

      map[String(item._id)] = Number(item.quantity) || 0;
    });

    return map;
  }, [inventoryItems]);

  // Original bill quantities grouped by item.
  // This is important when the same item exists in multiple bill rows.
  const originalQtyByItem = useMemo(() => {
    const map = {};

    if (!bill?.items || isRenewMode) return map;

    bill.items.forEach((item) => {
      const itemId = getItemId(item.item);

      if (!itemId) return;

      map[itemId] = (map[itemId] || 0) + (Number(item.quantity) || 0);
    });

    return map;
  }, [bill, isRenewMode]);

  /* ------------------------------ Custom Fields ------------------------------ */

  const buildCustomFields = useCallback(
    (item) =>
      itemFields.map((field) => ({
        key: field.key,
        label: field.label,
        value:
          item?.customFields?.find((cf) => cf.key === field.key)?.value || "",
      })),
    [itemFields],
  );

  const makeRow = useCallback(
    () => ({
      rowId: makeRowId(),
      item: null,
      itemName: "",
      hsnCode: "",
      units: "",
      godown: "",
      quantity: 1,
      maxStock: null,
      rate: 0,
      taxRate: 0,
      typeOfSupply: "Goods",
      customFields: buildCustomFields(null),
    }),
    [buildCustomFields],
  );

  /* ------------------------------ Load Bill ------------------------------ */

  useEffect(() => {
    if (!isOpen || !bill) return;

    setClientSearch("");
    setShowNewParty(false);
    setNewPartyName("");

    setSelectedClient(bill.client || null);

    setCompanyId(bill.companySnapshot?.companyId || "");
    setBankId(bill.bankSnapshot?.bankId || "");
    setGstType(bill.gstType || "igst");
    setTemplate(bill.template || DEFAULT_BILL_TEMPLATE);

    setRemark(
      (isAccountant ? bill.accountantRemark : bill.remark) || bill.remark || "",
    );

    // Advanced details: load what the bill has. Switch is ON only when the
    // bill really has some of these details saved.
    const savedConsignee = { ...EMPTY_CONSIGNEE, ...(bill.consignee || {}) };
    const savedDispatch = {
      ...EMPTY_DISPATCH,
      ...(bill.dispatchDetails || {}),
      date: formatDate(bill.dispatchDetails?.date),
    };
    const savedOrder = {
      ...EMPTY_ORDER,
      ...(bill.orderDetails || {}),
      orderDate: formatDate(bill.orderDetails?.orderDate),
    };

    // Saved consignee wins. If the bill has none, pre-fill it from the
    // customer (still NOT saved unless the switch is ON).
    setConsignee(
      !hasValues(savedConsignee) && bill.client
        ? applyClientToConsignee(savedConsignee, bill.client)
        : savedConsignee,
    );
    setDispatchDetails(savedDispatch);
    setOrderDetails(savedOrder);

    const hasAdvanced =
      hasValues(savedConsignee) ||
      hasValues(savedDispatch) ||
      hasValues(savedOrder);

    setIncludeAdvanced(hasAdvanced);
    setShowAdvanced(hasAdvanced);
    setActiveTab("consignee");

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
        rowId: `${getItemId(li.item) || li.itemName}-${idx}-${Date.now()}`,
        item: li.item?._id || li.item,
        itemName: li.itemName || li.item?.itemName || "",
        hsnCode: li.hsnCode || "",
        units: li.units || "",
        godown: li.godown || "",
        quantity: li.quantity ?? 1,
        maxStock: null,
        rate: li.rate ?? 0,
        taxRate: li.taxRate ?? 0,
        typeOfSupply: li.typeOfSupply || "Goods",
        customFields: li.customFields || [],
      })),
    );
  }, [isOpen, bill, isRenewMode, isAccountant]);

  /* ------------------------------ Bank Reset ------------------------------ */

  useEffect(() => {
    setBankId("");
  }, [effectiveCompanyId]);

  /* ------------------------------ GST Type ------------------------------ */

  useEffect(() => {
    if (!isOpen || !selectedClient || !selectedCompany) return;

    setGstType(resolveGstType(selectedCompany, selectedClient));
  }, [isOpen, selectedClient, selectedCompany]);

  /* ------------------------------ Update Custom Fields ------------------------------ */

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

  /* ------------------------------ Create Party ------------------------------ */

  const createPartyMutation = useMutation({
    mutationFn: (name) =>
      createClient({
        representativeName: name,
        partyType: "Customer",
      }),

    onSuccess: (created) => {
      toast.success("Party created successfully!");

      queryClient.invalidateQueries({
        queryKey: ["clients"],
      });

      selectClient(created);
      setClientSearch("");
      setNewPartyName("");
      setShowNewParty(false);
    },

    onError: (error) =>
      toast.error(error.response?.data?.message || "Failed to create party"),
  });

  const submitNewParty = () => {
    const name = newPartyName.trim();

    if (!name) {
      return toast.error("Party name is required");
    }

    createPartyMutation.mutate(name);
  };

  /* ------------------------------ Update Bill Mutation ------------------------------ */

  const updateMutation = useMutation({
    mutationFn: (data) => updateBill(bill?._id, data),

    onSuccess: () => {
      toast.success("Bill updated successfully!");

      queryClient.invalidateQueries({
        queryKey: ["bills"],
      });

      queryClient.invalidateQueries({
        queryKey: ["items"],
      });

      onClose();
    },

    onError: (error) =>
      toast.error(error.response?.data?.message || "Failed to update bill"),
  });

  /* ------------------------------ Create Renewal Mutation ------------------------------ */

  const createMutation = useMutation({
    mutationFn: createBill,

    onSuccess: () => {
      toast.success("Renewal bill created successfully!");

      queryClient.invalidateQueries({
        queryKey: ["bills"],
      });

      queryClient.invalidateQueries({
        queryKey: ["items"],
      });

      queryClient.invalidateQueries({
        queryKey: ["clients"],
      });

      onClose();
    },

    onError: (error) =>
      toast.error(
        error.response?.data?.message || "Failed to create renewal bill",
      ),
  });

  const mutation = isRenewMode ? createMutation : updateMutation;

  /* ------------------------------ Current Bill Usage ------------------------------ */

  const usedByItem = useMemo(() => {
    const map = {};

    lines.forEach((line) => {
      if (!line.item) return;

      const key = String(line.item);

      map[key] = (map[key] || 0) + (Number(line.quantity) || 0);
    });

    return map;
  }, [lines]);

  const usedByOthers = (itemId, rowId) =>
    lines
      .filter((l) => l.rowId !== rowId && String(l.item) === String(itemId))
      .reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);

  /* ------------------------------ Line Updates ------------------------------ */

  const updateLine = (rowId, patch) =>
    setLines((prev) =>
      prev.map((line) => (line.rowId === rowId ? { ...line, ...patch } : line)),
    );

  const addRow = () => setLines((prev) => [...prev, makeRow()]);

  const fillRow = (rowId, item) => {
    updateLine(rowId, {
      item: item._id,
      itemName: item.itemName,
      hsnCode: item.hsnCode || "",
      units: item.units || "",
      godown: item.godown || "",
      quantity: 1,
      maxStock: Number(item.quantity) || 0,
      rate: item.rate ?? 0,
      taxRate: item.taxRate ?? 0,
      typeOfSupply: item.typeOfSupply || "Goods",
      customFields: buildCustomFields(item),
    });
  };

  const clearRow = (rowId) =>
    setLines((prev) =>
      prev.map((line) =>
        line.rowId === rowId ? { ...makeRow(), rowId } : line,
      ),
    );

  const removeLine = (rowId) =>
    setLines((prev) => {
      const next = prev.filter((line) => line.rowId !== rowId);

      return next.length ? next : [makeRow()];
    });

  const handleQuantityChange = (line, rawValue) => {
    if (rawValue === "") {
      return updateLine(line.rowId, {
        quantity: "",
      });
    }

    const value = Number(rawValue);

    if (Number.isNaN(value) || value < 0) return;

    updateLine(line.rowId, {
      quantity: rawValue,
    });
  };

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

  /* ------------------------------ Calculations ------------------------------ */

  const calc = useMemo(() => {
    const groups = {};
    let taxable = 0;

    lines.forEach((l) => {
      if (!l.itemName.trim()) return;

      const amt = (Number(l.quantity) || 0) * (Number(l.rate) || 0);

      taxable += amt;

      const rate = Number(l.taxRate) || 0;

      groups[rate] = (groups[rate] || 0) + amt;
    });

    const rows = [];
    let tax = 0;

    Object.keys(groups)
      .map(Number)
      .sort((a, b) => a - b)
      .forEach((rate) => {
        const t = round2((groups[rate] * rate) / 100);

        if (gstType === "igst") {
          rows.push({
            label: `IGST @ ${rate}%`,
            amount: t,
          });

          tax += t;
        } else if (gstType === "cgst_sgst") {
          const c = round2(t / 2);

          rows.push({
            label: `CGST @ ${rate / 2}%`,
            amount: c,
          });

          rows.push({
            label: `SGST @ ${rate / 2}%`,
            amount: round2(t - c),
          });

          tax += t;
        } else if (gstType === "vat") {
          rows.push({
            label: `VAT @ ${rate}%`,
            amount: t,
          });

          tax += t;
        }
      });

    taxable = round2(taxable);
    tax = round2(tax);

    return {
      taxable,
      rows,
      tax,
      total: round2(taxable + tax),
    };
  }, [lines, gstType]);

  /* ------------------------------ Submit ------------------------------ */

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!selectedClient?._id) {
      return toast.error("Please select a customer first");
    }

    const validLines = lines.filter((line) => line.itemName.trim());

    if (!validLines.length) {
      return toast.error("Please add at least one item");
    }

    if (validLines.some((line) => !(Number(line.quantity) > 0))) {
      return toast.error("Quantity must be greater than 0");
    }

    if (!billingDate) {
      return toast.error("Billing date is required");
    }

    const itemsWithAmount = validLines.map((line) => {
      const qty = Number(line.quantity) || 0;
      const rate = Number(line.rate) || 0;

      const lineAmount = +(qty * rate).toFixed(2);

      return {
        item: line.item || undefined,
        itemName: line.itemName.trim(),
        hsnCode: line.hsnCode,
        units: line.units,
        godown: line.godown,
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

    // Switch OFF => empty objects are sent, so nothing from the Advanced
    // section is saved (and old saved details are cleared on update).
    const advanced = includeAdvanced
      ? { consignee, dispatchDetails, orderDetails }
      : { consignee: {}, dispatchDetails: {}, orderDetails: {} };

    const payload = {
      clientId: selectedClient._id,
      items: itemsWithAmount,
      amount: totalAmount,
      gstType,
      companyId: effectiveCompanyId || undefined,
      bankId: effectiveBankId || undefined,
      billingDate,
      renewalDate: renewalDate || undefined,
      template,
      ...advanced,
    };

    if (isAccountant) {
      payload.accountantRemark = remark;
    } else {
      payload.remark = remark;
    }

    if (isRenewMode && bill?._id) {
      payload.parentBillId = bill._id;
    }

    mutation.mutate(payload);
  };

  if (!bill) return null;

  /* ------------------------------ Display Helpers ------------------------------ */

  const partyName = (client) =>
    client?.companyName || client?.representativeName || "Unnamed Customer";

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

  const filledCount = lines.filter((l) => l.itemName.trim()).length;

  const taxLabel =
    gstType === "vat" ? "VAT" : gstType === "none" ? "Tax" : "GST";

  const title = isRenewMode ? "Renew Bill" : "Edit Bill";

  const submitLabel = isRenewMode ? "Create Renewal Bill" : "Update Bill";

  const pendingLabel = isRenewMode ? "Creating..." : "Updating...";

  /* ------------------------------ Render ------------------------------ */

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      closeOnEsc={!isFieldsModalOpen}
    >
      <>
        <form
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.target.tagName === "INPUT") {
              e.preventDefault();
            }
          }}
          className="mx-auto flex h-[calc(100dvh-120px)] max-w-[1400px] flex-col"
        >
          <div className="bill-scroll min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden pb-4 pr-2">
            {/* ------------------------------ Customer & Invoice Details ------------------------------ */}

            <section className="grid grid-cols-1 gap-4 lg:grid-cols-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-2">
                <SectionTitle required>Customer</SectionTitle>

                {selectedClient ? (
                  <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                        <Check className="h-4 w-4" />
                      </div>

                      <div className="min-w-0 text-sm">
                        <div className="truncate text-base font-bold text-slate-900">
                          {partyName(selectedClient)}
                        </div>

                        {selectedClient.companyName &&
                          selectedClient.representativeName && (
                            <div className="truncate text-slate-600">
                              {selectedClient.representativeName}
                            </div>
                          )}

                        <div className="mt-0.5 space-y-0.5 text-xs text-slate-500">
                          {selectedClient.phone && (
                            <div>Phone: {selectedClient.phone}</div>
                          )}

                          {selectedClient.gstNumber && (
                            <div className="break-all">
                              GSTIN: {selectedClient.gstNumber}
                            </div>
                          )}

                          {selectedClient.state && (
                            <div>State: {selectedClient.state}</div>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedClient(null)}
                      className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-white"
                    >
                      Change
                    </button>
                  </div>
                ) : showNewParty ? (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-2.5">
                    <input
                      autoFocus
                      value={newPartyName}
                      onChange={(e) => setNewPartyName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          submitNewParty();
                        } else if (e.key === "Escape") {
                          setShowNewParty(false);
                          setNewPartyName("");
                        }
                      }}
                      placeholder="New party name…"
                      className={`${inputCls} flex-1 basis-40`}
                    />

                    <Button
                      type="button"
                      size="sm"
                      onClick={submitNewParty}
                      disabled={createPartyMutation.isPending}
                    >
                      <Check className="h-4 w-4" />
                      {createPartyMutation.isPending ? "Saving..." : "Save"}
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setShowNewParty(false);
                        setNewPartyName("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="relative min-w-0 flex-1">
                      <SearchSelect
                        value={clientSearch}
                        onChange={setClientSearch}
                        onPick={(c) => {
                          selectClient(c);
                          setClientSearch("");
                        }}
                        options={clientOptions}
                        loading={clientsLoading}
                        placeholder="Search customer name or phone…"
                        emptyText="No customer found. Use Add Party to create one."
                        renderOption={(c) => (
                          <div>
                            <div className="font-medium text-slate-800">
                              {partyName(c)}
                            </div>

                            <div className="text-xs text-slate-500">
                              {[c.representativeName, c.phone]
                                .filter(Boolean)
                                .join(" • ") || "—"}
                            </div>
                          </div>
                        )}
                      />

                      <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>

                    {canManageItems && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          setNewPartyName(clientSearch.trim());
                          setShowNewParty(true);
                        }}
                        className="shrink-0"
                      >
                        <UserPlus className="h-4 w-4" />
                        <span className="hidden sm:inline">Add Party</span>
                      </Button>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-3">
                <SectionTitle>Invoice details</SectionTitle>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  <Select
                    label="Company"
                    options={
                      companyOptions.length
                        ? companyOptions
                        : [
                            {
                              value: "",
                              label: "No company configured",
                            },
                          ]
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
                        : [
                            {
                              value: "",
                              label: "No bank account",
                            },
                          ]
                    }
                    value={effectiveBankId}
                    onChange={(e) => setBankId(e.target.value)}
                    disabled={!bankOptions.length}
                  />

                  <Select
                    label="Tax Type"
                    options={GST_TYPES}
                    value={gstType}
                    onChange={(e) => setGstType(e.target.value)}
                  />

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
                    label="Invoice Template"
                    options={BILL_TEMPLATES}
                    value={template}
                    onChange={(e) => setTemplate(e.target.value)}
                  />
                </div>
              </div>
            </section>

            {/* ------------------------------ Advanced Details (with Add-to-bill switch) ------------------------------ */}

            <AdvancedSection
              enabled={includeAdvanced}
              onEnabledChange={handleAdvancedToggle}
              open={showAdvanced}
              onOpenChange={setShowAdvanced}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              consignee={consignee}
              setConsignee={setConsignee}
              dispatchDetails={dispatchDetails}
              setDispatchDetails={setDispatchDetails}
              orderDetails={orderDetails}
              setOrderDetails={setOrderDetails}
            />

            {/* ------------------------------ Items ------------------------------ */}

            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                  <PackagePlus className="h-4 w-4 text-indigo-600" />
                  Items
                  {filledCount > 0 && (
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-600">
                      {filledCount}
                    </span>
                  )}
                </div>

                {canManageItems && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsFieldsModalOpen(true)}
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    Add Field
                  </Button>
                )}
              </div>

              {/* Table Header */}

              <div
                className={`hidden gap-2 bg-slate-50 px-4 py-2 text-[11px] font-semibold text-slate-500 lg:grid ${ROW_GRID}`}
              >
                <div>#</div>

                <div>
                  Item
                  <span className="ml-0.5 text-rose-500">*</span>
                </div>

                <div>
                  Qty
                  <span className="ml-0.5 text-rose-500">*</span>
                </div>

                <div>
                  Rate
                  <span className="ml-0.5 text-rose-500">*</span>
                </div>

                <div>
                  Units
                  <span className="ml-0.5 text-rose-500">*</span>
                </div>

                <div>HSN Code</div>
                <div>Godown</div>
                <div>{taxLabel} %</div>
                <div className="text-right">Amount</div>
                <div />
              </div>

              {/* Item Rows */}

              <div className="divide-y divide-slate-100">
                {lines.map((line, index) => {
                  const hasName = !!line.itemName.trim();

                  const itemId = line.item ? String(line.item) : "";

                  // Actual current inventory quantity.
                  const stock =
                    itemId &&
                    Object.prototype.hasOwnProperty.call(
                      inventoryStockByItem,
                      itemId,
                    )
                      ? inventoryStockByItem[itemId]
                      : 0;

                  // Total quantity currently entered in this bill.
                  const totalUsed = itemId ? usedByItem[itemId] || 0 : 0;

                  // Original quantity from the bill being edited.
                  // It is added back only in edit mode, not renewal mode.
                  const originalQty = itemId
                    ? originalQtyByItem[itemId] || 0
                    : 0;

                  // Available stock = current inventory + original bill quantity.
                  const availableStock = stock + originalQty;

                  const qtyInvalid = hasName && !(Number(line.quantity) > 0);

                  // Avoid showing false stock errors before inventory loads.
                  const overStock =
                    !!itemId && !inventoryLoading && totalUsed > availableStock;

                  const isNewItem = hasName && !line.item;

                  const lineAmount =
                    (Number(line.quantity) || 0) * (Number(line.rate) || 0);

                  return (
                    <div key={line.rowId} className="px-4 py-3">
                      <div className="mb-2 flex items-center justify-between lg:hidden">
                        <span className="text-xs font-semibold text-slate-500">
                          Item {index + 1}
                        </span>

                        <button
                          type="button"
                          title="Remove row"
                          onClick={() => removeLine(line.rowId)}
                          className="rounded-lg p-1.5 text-rose-500 transition hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div
                        className={`grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-4 lg:items-start lg:gap-x-2 ${ROW_GRID}`}
                      >
                        {/* Row Number */}

                        <div className="hidden pt-2.5 text-xs font-semibold text-slate-400 lg:block">
                          {index + 1}
                        </div>

                        {/* Item */}

                        <div className="col-span-2 min-w-0 sm:col-span-4 lg:col-span-1">
                          <MobileLabel>Item</MobileLabel>

                          {line.item ? (
                            <div className="flex items-start justify-between gap-2 rounded-lg border border-indigo-100 bg-indigo-50/50 px-3 py-1.5">
                              <div className="min-w-0">
                                <div
                                  className="truncate text-sm font-semibold text-slate-900"
                                  title={line.itemName}
                                >
                                  {line.itemName}
                                </div>

                                <div
                                  className={`text-[11px] ${
                                    overStock
                                      ? "font-semibold text-rose-600"
                                      : "text-slate-500"
                                  }`}
                                >
                                  {inventoryLoading
                                    ? "Loading stock..."
                                    : `Stock ${availableStock} • In bill ${totalUsed}`}
                                </div>
                              </div>

                              <button
                                type="button"
                                title="Change item"
                                onClick={() => clearRow(line.rowId)}
                                className="shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-white hover:text-rose-500"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <ItemPicker
                              row={line}
                              usedByOthers={(id) =>
                                usedByOthers(id, line.rowId)
                              }
                              onType={(text) =>
                                updateLine(line.rowId, {
                                  itemName: text,
                                })
                              }
                              onPick={(item) => fillRow(line.rowId, item)}
                            />
                          )}

                          {isNewItem && (
                            <div className="mt-1 text-[11px] font-medium text-amber-600">
                              New item. It will be added to inventory.
                            </div>
                          )}

                          {/* Custom Fields */}

                          {hasName && line.customFields?.length > 0 && (
                            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {line.customFields.map((field) => (
                                <div key={field.key} className="min-w-0">
                                  <label className="mb-0.5 block text-[11px] font-medium text-slate-500">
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
                                    className="w-full min-w-0 rounded-md border border-slate-300 px-2 py-1 text-xs outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Quantity */}

                        <div className="min-w-0">
                          <MobileLabel>Qty</MobileLabel>

                          <div
                            className={`flex w-full items-center overflow-hidden rounded-lg border transition ${
                              qtyInvalid || overStock
                                ? "border-rose-500 bg-rose-50"
                                : "border-slate-300 bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20"
                            }`}
                          >
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() =>
                                handleQuantityChange(
                                  line,
                                  String(
                                    Math.max(
                                      1,
                                      (Number(line.quantity) || 0) - 1,
                                    ),
                                  ),
                                )
                              }
                              className="shrink-0 px-2 py-2 text-slate-500 transition hover:bg-slate-100"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>

                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={line.quantity}
                              onChange={(e) =>
                                handleQuantityChange(line, e.target.value)
                              }
                              className={`min-w-0 flex-1 border-0 bg-transparent py-1.5 text-center text-sm font-semibold outline-none ${NO_SPINNER} ${
                                qtyInvalid || overStock
                                  ? "text-rose-700"
                                  : "text-slate-900"
                              }`}
                            />

                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() =>
                                handleQuantityChange(
                                  line,
                                  String((Number(line.quantity) || 0) + 1),
                                )
                              }
                              className="shrink-0 px-2 py-2 text-slate-500 transition hover:bg-slate-100"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {overStock && (
                            <div className="mt-1 text-[11px] font-medium text-rose-600">
                              Only {availableStock} in stock
                            </div>
                          )}

                          {qtyInvalid && (
                            <div className="mt-1 text-[11px] font-medium text-rose-600">
                              Must be greater than 0
                            </div>
                          )}
                        </div>

                        {/* Rate */}

                        <div className="min-w-0">
                          <MobileLabel>Rate</MobileLabel>

                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={line.rate}
                            onChange={(e) =>
                              updateLine(line.rowId, {
                                rate: e.target.value,
                              })
                            }
                            className={`${inputCls} ${NO_SPINNER}`}
                          />
                        </div>

                        {/* Units */}

                        <div className="min-w-0">
                          <MobileLabel>Units</MobileLabel>

                          <UnitSearch
                            key={`${line.rowId}-${line.item || "new"}`}
                            value={line.units}
                            onChange={(val) =>
                              updateLine(line.rowId, {
                                units: val,
                              })
                            }
                          />
                        </div>

                        {/* HSN Code */}

                        <div className="min-w-0">
                          <MobileLabel>HSN Code</MobileLabel>

                          <HSNSearch
                            key={`${line.rowId}-${line.item || "new"}`}
                            value={line.hsnCode}
                            onChange={(val) =>
                              updateLine(line.rowId, {
                                hsnCode: val,
                              })
                            }
                          />
                        </div>

                        {/* Godown */}

                        <div className="min-w-0">
                          <MobileLabel>Godown</MobileLabel>

                          <input
                            value={line.godown || ""}
                            onChange={(e) =>
                              updateLine(line.rowId, {
                                godown: e.target.value,
                              })
                            }
                            placeholder="Godown"
                            className={inputCls}
                          />
                        </div>

                        {/* Tax Rate */}

                        <div className="min-w-0">
                          <MobileLabel>{taxLabel} %</MobileLabel>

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
                            className={`${inputCls} ${NO_SPINNER}`}
                          />
                        </div>

                        {/* Amount */}

                        <div className="col-span-2 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 sm:col-span-2 lg:col-span-1 lg:block lg:bg-transparent lg:px-0 lg:pt-2.5 lg:text-right">
                          <span className="text-[11px] font-medium text-slate-500 lg:hidden">
                            Amount
                          </span>

                          <span className="text-sm font-semibold text-slate-900">
                            {hasName ? formatCurrency(lineAmount) : "—"}
                          </span>
                        </div>

                        {/* Remove Row */}

                        <div className="hidden lg:block">
                          <button
                            type="button"
                            title="Remove row"
                            onClick={() => removeLine(line.rowId)}
                            className="rounded-lg p-3.5 text-rose-500 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Item Row */}

              <div className="flex items-center justify-between rounded-b-2xl border-t border-slate-200 bg-slate-50/60 px-4 py-3">
                <span className="text-xs text-slate-500">
                  {lines.length} item {lines.length === 1 ? "row" : "rows"}
                </span>

                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                >
                  <Plus className="h-4 w-4" />
                  Add Item Row
                </button>
              </div>
            </section>

            {/* ------------------------------ Remarks & Summary ------------------------------ */}

            <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <Input
                  label={
                    isAccountant
                      ? "Accountant Remark (Optional)"
                      : "Sales Remark (Optional)"
                  }
                  as="textarea"
                  rows={4}
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder="Enter an optional note for this bill"
                />
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Taxable Amount</span>

                    <span className="font-medium">
                      {formatCurrency(calc.taxable)}
                    </span>
                  </div>

                  {calc.rows.map((r) => (
                    <div
                      key={r.label}
                      className="flex justify-between text-slate-600"
                    >
                      <span>{r.label}</span>

                      <span className="font-medium">
                        {formatCurrency(r.amount)}
                      </span>
                    </div>
                  ))}

                  {gstType === "none" && (
                    <div className="flex justify-between text-slate-400">
                      <span>No tax</span>
                      <span>{formatCurrency(0)}</span>
                    </div>
                  )}

                  <div className="mt-2 flex items-center justify-between rounded-xl bg-indigo-50 px-4 py-3 text-base font-bold text-indigo-900">
                    <span>Total</span>
                    <span>{formatCurrency(calc.total)}</span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* ------------------------------ Footer ------------------------------ */}

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white pt-3">
            <div className="text-sm text-slate-500">
              <span className="hidden sm:inline">
                {filledCount} {filledCount === 1 ? "item" : "items"} •{" "}
              </span>
              Total{" "}
              <span className="text-base font-bold text-slate-900">
                {formatCurrency(calc.total)}
              </span>
            </div>

            <div className="flex gap-3">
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
          </div>
        </form>

        <ItemFieldsModal
          isOpen={isFieldsModalOpen}
          onClose={() => setIsFieldsModalOpen(false)}
        />
      </>
    </ModalShell>
  );
};
