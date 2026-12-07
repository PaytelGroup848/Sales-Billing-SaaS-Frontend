import { useEffect } from "react";
import { createPortal } from "react-dom";
import Select from "react-select";
import { X, User, Phone, MapPin, Briefcase, Wallet } from "lucide-react";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";

/* ---------- react-select custom styling ---------- */
export const selectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: 42,
    borderRadius: 10,
    borderColor: state.isFocused ? "#6366f1" : "#d1d5db",
    boxShadow: state.isFocused ? "0 0 0 3px rgba(99,102,241,0.18)" : "none",
    backgroundColor: "#fff",
    fontSize: 14,
    cursor: "pointer",
    transition: "border-color .15s, box-shadow .15s",
    "&:hover": { borderColor: state.isFocused ? "#6366f1" : "#9ca3af" },
  }),
  valueContainer: (base) => ({ ...base, padding: "0 12px" }),
  placeholder: (base) => ({ ...base, color: "#9ca3af" }),
  singleValue: (base) => ({ ...base, color: "#111827", fontWeight: 500 }),
  input: (base) => ({ ...base, margin: 0, padding: 0, color: "#111827" }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base, state) => ({
    ...base,
    color: state.isFocused ? "#6366f1" : "#9ca3af",
    transition: "transform .2s",
    transform: state.selectProps.menuIsOpen ? "rotate(180deg)" : undefined,
    "&:hover": { color: "#6366f1" },
  }),
  clearIndicator: (base) => ({
    ...base,
    padding: 6,
    color: "#9ca3af",
    "&:hover": { color: "#ef4444" },
  }),
  menu: (base) => ({
    ...base,
    marginTop: 6,
    borderRadius: 12,
    overflow: "hidden",
    border: "1px solid #e5e7eb",
    boxShadow: "0 12px 32px -8px rgba(17,24,39,0.22)",
  }),
  menuList: (base) => ({ ...base, padding: 6, maxHeight: 240 }),
  option: (base, state) => ({
    ...base,
    borderRadius: 8,
    fontSize: 14,
    cursor: "pointer",
    backgroundColor: state.isSelected
      ? "#4f46e5"
      : state.isFocused
        ? "#eef2ff"
        : "transparent",
    color: state.isSelected ? "#fff" : "#1f2937",
    ":active": {
      backgroundColor: state.isSelected ? "#4f46e5" : "#e0e7ff",
    },
  }),
  noOptionsMessage: (base) => ({ ...base, fontSize: 13, color: "#6b7280" }),
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
};

export const SelectField = ({ label, ...props }) => (
  <div>
    <label className="mb-1.5 block text-sm font-medium text-gray-700">
      {label}
    </label>
    <Select
      styles={selectStyles}
      menuPortalTarget={document.body}
      isSearchable
      {...props}
    />
  </div>
);

/* ---------- Segmented toggle (replaces plain <select> for 2 options) ---------- */
export const SegmentedControl = ({ label, name, value, options, onChange }) => (
  <div>
    {label && (
      <label className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
      </label>
    )}
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange({ target: { name, value: opt.value } })}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-all ${
              active
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  </div>
);

/* ---------- Modal shell: sticky header/footer, scrollable body ---------- */
export const FormModal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  onSubmit,
  submitLabel,
  isSubmitting,
  submitDisabled,
  maxWidth = "max-w-3xl",
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === "Escape" && !isSubmitting && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-gray-900/50 backdrop-blur-[2px]"
        onClick={() => !isSubmitting && onClose()}
      />
      <form
        onSubmit={onSubmit}
        className={`relative flex w-full ${maxWidth} max-h-[100dvh] sm:max-h-[90vh] flex-col rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50">
              <User className="h-5 w-5 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
              {subtitle && (
                <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        <div className="flex justify-end gap-3 rounded-b-2xl border-t border-gray-200 bg-gray-50 px-6 py-3">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting || submitDisabled}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </div>,
    document.body,
  );
};

const Section = ({ icon: Icon, title, description, children }) => (
  <section className="space-y-4">
    <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
      <Icon className="h-4 w-4 text-indigo-500" />
      <div>
        <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
        {description && <p className="text-xs text-gray-500">{description}</p>}
      </div>
    </div>
    {children}
  </section>
);

/* ---------- Opening balance (amount + direction) ---------- */
const OpeningBalance = ({ formData, onChange }) => {
  const amount = Number(formData.openingBalance || 0);
  const isCollect = formData.openingBalanceType === "To Collect";
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div>
        <label
          htmlFor="openingBalance"
          className="mb-1.5 block text-sm font-medium text-gray-700"
        >
          Amount
        </label>
        <div className="flex overflow-hidden rounded-[10px] border border-gray-300 bg-white transition-shadow focus-within:border-indigo-500 focus-within:ring-[3px] focus-within:ring-indigo-500/20">
          <span className="flex items-center border-r border-gray-200 bg-gray-50 px-3 text-sm text-gray-500">
            ₹
          </span>
          <input
            id="openingBalance"
            name="openingBalance"
            type="number"
            min="0"
            step="0.01"
            value={formData.openingBalance}
            onChange={onChange}
            className="min-w-0 flex-1 border-0 px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-0"
          />
        </div>
      </div>
      <SegmentedControl
        label="Direction"
        name="openingBalanceType"
        value={formData.openingBalanceType}
        onChange={onChange}
        options={[
          { value: "To Collect", label: "To Collect" },
          { value: "To Pay", label: "To Pay" },
        ]}
      />
      {amount > 0 && (
        <p
          className={`md:col-span-2 rounded-lg px-3 py-2 text-xs font-medium ${
            isCollect
              ? "bg-green-50 text-green-700"
              : "bg-amber-50 text-amber-700"
          }`}
        >
          {isCollect
            ? `You will collect ₹${amount.toLocaleString("en-IN")} from this party.`
            : `You will pay ₹${amount.toLocaleString("en-IN")} to this party.`}
        </p>
      )}
    </div>
  );
};

/* ---------- All party fields (shared by Create + Edit) ---------- */
export const PartyFormFields = ({
  formData,
  onChange,
  duplicateErrors,
  countryOptions,
  stateOptions,
  selectedCountry,
  selectedState,
  onCountryChange,
  onStateChange,
}) => {
  const isIndia = selectedCountry?.value === "IN";
  return (
    <div className="space-y-8">
      <Section icon={User} title="Party details">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input
            label="Party Name *"
            name="representativeName"
            value={formData.representativeName}
            onChange={onChange}
            required
          />
          <SegmentedControl
            label="Party Type *"
            name="partyType"
            value={formData.partyType}
            onChange={onChange}
            options={[
              { value: "Customer", label: "Customer" },
              { value: "Supplier", label: "Supplier" },
            ]}
          />
        </div>
      </Section>

      <Section icon={Phone} title="Contact">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input
            label="Phone *"
            name="phone"
            type="tel"
            value={formData.phone}
            onChange={onChange}
            error={duplicateErrors.phone}
            required
          />
          <Input
            label="Email *"
            name="email"
            type="email"
            value={formData.email}
            onChange={onChange}
            error={duplicateErrors.email}
            required
          />
        </div>
      </Section>

      <Section icon={MapPin} title="Location">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SelectField
            label="Country *"
            options={countryOptions}
            value={selectedCountry}
            onChange={onCountryChange}
            placeholder="Select country"
            isClearable
          />
          {isIndia && (
            <SelectField
              label="State *"
              options={stateOptions}
              value={selectedState}
              onChange={onStateChange}
              placeholder="Select state"
            />
          )}
          {isIndia && (
            <Input
              label="State Code"
              name="stateCode"
              value={formData.stateCode}
              readOnly
              disabled
            />
          )}
          <div className={isIndia ? "" : "md:col-span-2"}>
            <Input
              label="Address (optional)"
              name="address"
              value={formData.address}
              onChange={onChange}
            />
          </div>
        </div>
      </Section>

      <Section icon={Briefcase} title="Business details">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input
            label="Company Name (optional)"
            name="companyName"
            value={formData.companyName}
            onChange={onChange}
          />
          <Input
            label="GST Number (optional)"
            name="gstNumber"
            value={formData.gstNumber}
            onChange={onChange}
            error={duplicateErrors.gstNumber}
          />
          <div className="md:col-span-2">
            <Input
              label="Sales Representative Name"
              name="salesRepName"
              value={formData.salesRepName}
              onChange={onChange}
            />
          </div>
        </div>
      </Section>

      <Section
        icon={Wallet}
        title="Opening balance"
        description="Balance carried over before you started using this app."
      >
        <OpeningBalance formData={formData} onChange={onChange} />
      </Section>
    </div>
  );
};
