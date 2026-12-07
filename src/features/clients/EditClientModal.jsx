import { useState, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Select from "react-select";
import { Country, State } from "country-state-city";
import { updateClient, checkClientDuplicate } from "../../api/clients.api";
import { Modal } from "../../components/ui/Modal";
import { Input } from "../../components/ui/Input";
import { Select as UiSelect } from "../../components/ui/Select";
import { Button } from "../../components/ui/Button";
import { GST_STATE_CODES } from "../../utils/constants";
import { useDebounce } from "../../hooks/useDebounce";
import toast from "react-hot-toast";

const DUPLICATE_LABELS = {
  phone: "Phone number",
  email: "Email",
  gstNumber: "GST number",
};

const initialForm = {
  representativeName: "",
  companyName: "",
  partyType: "Customer",
  openingBalance: "0",
  openingBalanceType: "To Pay",
  phone: "",
  address: "",
  email: "",
  gstNumber: "",
  country: "",
  state: "",
  stateCode: "",
  salesRepName: "",
};

export const EditClientModal = ({ isOpen, onClose, client }) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState(initialForm);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [selectedState, setSelectedState] = useState(null);

  const countryOptions = useMemo(
    () =>
      Country.getAllCountries().map((c) => ({
        value: c.isoCode,
        label: c.name,
      })),
    [],
  );

  const isIndia = selectedCountry?.value === "IN";

  const debouncedPhone = useDebounce(formData.phone);
  const debouncedEmail = useDebounce(formData.email);
  const debouncedGstNumber = useDebounce(formData.gstNumber);

  /* DB me already present phone / email / GST par inline validation
     (khud ka record exclude karke) */
  const { data: duplicateCheck } = useQuery({
    queryKey: [
      "client-duplicate",
      client?._id,
      debouncedPhone,
      debouncedEmail,
      debouncedGstNumber,
    ],
    queryFn: () =>
      checkClientDuplicate({
        phone: debouncedPhone,
        email: debouncedEmail,
        gstNumber: debouncedGstNumber,
        excludeId: client?._id,
      }),
    enabled:
      isOpen &&
      !!client?._id &&
      Boolean(debouncedPhone || debouncedEmail || debouncedGstNumber),
  });

  const duplicateErrors = useMemo(() => {
    const errors = {};
    (duplicateCheck?.duplicates || []).forEach((field) => {
      errors[field] = `${DUPLICATE_LABELS[field]} already exists`;
    });
    return errors;
  }, [duplicateCheck]);

  const hasDuplicateError = Object.keys(duplicateErrors).length > 0;

  const stateOptions = useMemo(() => {
    if (!isIndia) return [];
    return State.getStatesOfCountry("IN").map((s) => ({
      value: s.isoCode,
      label: s.name,
      stateCode: GST_STATE_CODES[s.isoCode] || s.isoCode,
    }));
  }, [isIndia]);

  useEffect(() => {
    if (client) {
      setFormData({
        representativeName: client?.representativeName || "",
        companyName: client?.companyName || "",
        partyType: client?.partyType || "Customer",
        openingBalance: String(client?.openingBalance ?? 0),
        openingBalanceType: client?.openingBalanceType || "To Pay",
        phone: client?.phone || "",
        address: client?.address || "",
        email: client?.email || "",
        gstNumber: client?.gstNumber || "",
        country: client?.country || "",
        state: client?.state || "",
        stateCode: client?.stateCode || "",
        salesRepName: client?.salesRepName || "",
      });

      const matchedCountry =
        countryOptions.find((o) => o.label === client?.country) || null;
      setSelectedCountry(matchedCountry);

      if (matchedCountry?.value === "IN" && client?.state) {
        const matchedState =
          State.getStatesOfCountry("IN")
            .map((s) => ({
              value: s.isoCode,
              label: s.name,
              stateCode: GST_STATE_CODES[s.isoCode] || s.isoCode,
            }))
            .find((o) => o.label === client?.state) || null;
        setSelectedState(matchedState);
      } else {
        setSelectedState(null);
      }
    }
  }, [client, countryOptions]);

  const mutation = useMutation({
    mutationFn: (data) =>
      updateClient(client._id, {
        ...data,
        openingBalance: Number(data.openingBalance || 0),
      }),
    onSuccess: () => {
      toast.success("Party updated successfully!");
      queryClient.invalidateQueries(["clients"]);
      onClose();
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update client");
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (hasDuplicateError)
      return toast.error("Please fix the highlighted fields");
    mutation.mutate(formData);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCountryChange = (option) => {
    setSelectedCountry(option);
    setSelectedState(null);
    setFormData((prev) => ({
      ...prev,
      country: option?.label || "",
      state: "",
      stateCode: "",
    }));
  };

  const handleStateChange = (option) => {
    setSelectedState(option);
    setFormData((prev) => ({
      ...prev,
      state: option?.label || "",
      stateCode: option?.stateCode || "",
    }));
  };

  const customSelectStyles = {
    control: (base, state) => ({
      ...base,
      minHeight: "42px",
      height: "42px",
      borderRadius: "8px",
      borderColor: state.isFocused ? "#6366f1" : "#d1d5db",
      boxShadow: state.isFocused
        ? "0 0 0 2px rgba(99, 102, 241, 0.15)"
        : "none",
      "&:hover": {
        borderColor: "#6366f1",
      },
      cursor: "pointer",
      fontSize: "14px",
    }),

    valueContainer: (base) => ({
      ...base,
      padding: "0 12px",
    }),

    placeholder: (base) => ({
      ...base,
      color: "#9ca3af",
      fontSize: "14px",
    }),

    singleValue: (base) => ({
      ...base,
      color: "#111827",
      fontSize: "14px",
    }),

    input: (base) => ({
      ...base,
      color: "#111827",
      fontSize: "14px",
    }),

    indicatorSeparator: () => ({
      display: "none",
    }),

    dropdownIndicator: (base, state) => ({
      ...base,
      color: state.isFocused ? "#6366f1" : "#9ca3af",
      padding: "8px",
      "&:hover": {
        color: "#6366f1",
      },
    }),

    clearIndicator: (base) => ({
      ...base,
      color: "#9ca3af",
      "&:hover": {
        color: "#ef4444",
      },
    }),

    menu: (base) => ({
      ...base,
      borderRadius: "8px",
      overflow: "hidden",
      zIndex: 9999,
      boxShadow: "0 8px 20px rgba(0,0,0,0.10)",
    }),

    option: (base, state) => ({
      ...base,
      fontSize: "14px",
      padding: "10px 12px",
      cursor: "pointer",
      backgroundColor: state.isSelected
        ? "#6366f1"
        : state.isFocused
          ? "#eef2ff"
          : "#ffffff",
      color: state.isSelected ? "#ffffff" : "#374151",
      "&:active": {
        backgroundColor: "#e0e7ff",
      },
    }),
  };

  if (!client) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Party">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Party Name *"
            name="representativeName"
            value={formData.representativeName}
            onChange={handleChange}
            required
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Party Type <span className="text-red-500">*</span>
            </label>

            <div className="grid grid-cols-2 gap-2">
              {[
                {
                  value: "Customer",
                  label: "Customer",
                  icon: (
                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="9" cy="8" r="4" />
                      <path d="M3 21v-2a6 6 0 0 1 12 0v2" />
                      <path d="M19 8v6m-3-3h6" />
                    </svg>
                  ),
                },
                {
                  value: "Supplier",
                  label: "Supplier",
                  icon: (
                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M3 21h18" />
                      <path d="M5 21V7l8-4v18" />
                      <path d="M19 21V11l-6-4" />
                      <path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01" />
                      <path d="M16 13v.01M16 16v.01M16 19v.01" />
                    </svg>
                  ),
                },
              ].map((option) => {
                const isSelected = formData.partyType === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        partyType: option.value,
                      }))
                    }
                    className={`relative flex h-[42px] items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-all duration-200 ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700 shadow-sm"
                        : "border-gray-300 bg-white text-gray-600 hover:border-indigo-300 hover:bg-gray-50"
                    }`}
                  >
                    <span
                      className={
                        isSelected ? "text-indigo-600" : "text-gray-400"
                      }
                    >
                      {option.icon}
                    </span>

                    {option.label}

                    {isSelected && (
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="absolute right-2 text-indigo-600"
                      >
                        <path d="m5 12 4 4L19 6" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <Input
            label="Company Name (optional)"
            name="companyName"
            value={formData?.companyName}
            onChange={handleChange}
          />
          <Input
            label="Phone *"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            error={duplicateErrors.phone}
            required
          />
          <Input
            label="Email *"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            error={duplicateErrors.email}
            required
          />

          <div>
            <label className="block text-sm font-medium mb-1">Country *</label>
            <Select
              options={countryOptions}
              value={selectedCountry}
              onChange={handleCountryChange}
              placeholder="Select country"
              isSearchable
              isClearable
              menuPortalTarget={document.body}
              styles={{
                ...customSelectStyles,
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
              }}
            />
          </div>

          {isIndia && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">
                  State *
                </label>
                <Select
                  options={stateOptions}
                  value={selectedState}
                  onChange={handleStateChange}
                  placeholder="Select state"
                  isSearchable
                  menuPortalTarget={document.body}
                  styles={{
                    ...customSelectStyles,
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                />
              </div>

              {/* State Code - auto-filled, read only */}
              <Input
                label="State Code"
                name="stateCode"
                value={formData.stateCode}
                readOnly
                disabled
              />
            </>
          )}

          <Input
            label="Address (optional)"
            name="address"
            value={formData.address}
            onChange={handleChange}
          />
          <Input
            label="GST Number (optional)"
            name="gstNumber"
            value={formData.gstNumber}
            onChange={handleChange}
            error={duplicateErrors.gstNumber}
          />
          <Input
            label="Sales Representative Name"
            name="salesRepName"
            value={formData.salesRepName}
            onChange={handleChange}
          />

          <div className="min-w-0">
            <label
              htmlFor="openingBalance"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Opening Balance
            </label>

            <div className="flex h-[42px] min-w-0 overflow-hidden rounded-lg border border-gray-300 bg-white shadow-sm transition-all focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
              {/* Currency */}
              <span className="flex shrink-0 items-center border-r border-gray-200 bg-gray-50 px-3 text-sm font-medium text-gray-500">
                ₹
              </span>

              {/* Amount */}
              <input
                id="openingBalance"
                name="openingBalance"
                type="number"
                min="0"
                step="0.01"
                value={formData.openingBalance}
                onChange={handleChange}
                className="min-w-0 flex-1 border-0 bg-transparent px-3 text-sm text-gray-900 outline-none focus:ring-0"
                aria-label="Opening balance amount"
              />

              {/* To Collect / To Pay */}
              <div className="flex shrink-0 items-center border-l border-gray-200 bg-gray-50 p-1">
                {[
                  { value: "To Collect", label: "Collect" },
                  { value: "To Pay", label: "Pay" },
                ].map((option) => {
                  const isSelected =
                    formData.openingBalanceType === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          openingBalanceType: option.value,
                        }))
                      }
                      className={`h-full rounded-md px-2.5 text-xs font-semibold transition-all duration-200 ${
                        isSelected
                          ? option.value === "To Collect"
                            ? "bg-emerald-100 text-emerald-700 shadow-sm"
                            : "bg-rose-100 text-rose-700 shadow-sm"
                          : "text-gray-500 hover:bg-white hover:text-gray-800"
                      }`}
                      aria-pressed={isSelected}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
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
          <Button
            type="submit"
            disabled={mutation.isPending || hasDuplicateError}
          >
            {mutation.isPending ? "Updating..." : "Update Party"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
