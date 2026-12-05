import { useState, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Select from "react-select";
import { Country, State } from "country-state-city";
import { updateClient, checkClientDuplicate } from "../../api/clients.api";
import { Modal } from "../../components/ui/Modal";
import { Input } from "../../components/ui/Input";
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
    mutationFn: (data) => updateClient(client._id, data),
    onSuccess: () => {
      toast.success("Client updated successfully!");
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

  if (!client) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Client">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Client Name *"
            name="representativeName"
            value={formData.representativeName}
            onChange={handleChange}
            required
          />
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
              styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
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
                  styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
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
            {mutation.isPending ? "Updating..." : "Update Client"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
