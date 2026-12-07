import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Select from "react-select";
import { State } from "country-state-city";
import {
  Building2,
  Upload,
  Plus,
  Edit,
  Trash2,
  Star,
  Landmark,
  Save,
  X,
} from "lucide-react";
import { Layout } from "../../components/layout/Layout";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select as UiSelect } from "../../components/ui/Select";
import { Table } from "../../components/ui/Table";
import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import {
  getCompanies,
  createCompany,
  updateCompany,
  deleteCompany,
  uploadCompanyAsset,
  getBanks,
  createBank,
  updateBank,
  deleteBank,
} from "../../api/company.api";
import { fileUrl } from "../../utils/fileUrl";
import { GST_STATE_CODES } from "../../utils/constants";
import toast from "react-hot-toast";

const MAX_FILE_MB = 5;

const emptyCompany = {
  name: "",
  logo: "",
  signature: "",
  address: "",
  gstin: "",
  cin: "",
  pan: "",
  mobile: "",
  email: "",
  website: "",
  state: "",
  stateCode: "",
  msmeNumber: "",
  termsAndConditions: "",
  proformaStartNumber: "",
  invoiceStartNumber: "",
  isDefault: false,
};

const UNDER_OPTIONS = [
  { value: "Bank Accounts", label: "Bank Accounts" },
  { value: "Bank OD A/c", label: "Bank OD A/c" },
  { value: "Bank OCC A/C", label: "Bank OCC A/C" },
];

const emptyBank = {
  bankName: "",
  under: "Bank Accounts",
  accountHolderName: "",
  accountNumber: "",
  ifscCode: "",
  swiftCode: "",
  branchName: "",
  isDefault: false,
};

const textareaClass =
  "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-200 resize-none";

/* ---------- Reusable modal shell (sticky header + footer, scrollable body) ---------- */
const FormModal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: Icon,
  formId,
  submitLabel,
  isSubmitting,
  maxWidth = "max-w-3xl",
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === "Escape" && !isSubmitting && onClose();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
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
      <div
        className={`relative flex w-full ${maxWidth} max-h-[100dvh] sm:max-h-[90vh] flex-col rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50">
                <Icon className="h-5 w-5 text-indigo-600" />
              </div>
            )}
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
              {subtitle && (
                <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-gray-200 bg-gray-50 px-6 py-3 rounded-b-2xl">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={isSubmitting}>
            <Save className="w-4 h-4" />
            {isSubmitting ? "Saving..." : submitLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

const FormSection = ({ title, description, children }) => (
  <section className="space-y-4">
    <div className="border-b border-gray-100 pb-2">
      <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
      {description && <p className="text-xs text-gray-500">{description}</p>}
    </div>
    {children}
  </section>
);

const DefaultToggle = ({ name, checked, onChange, label, hint }) => (
  <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3">
    <label className="flex items-center gap-2 cursor-pointer">
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={onChange}
        className="w-4 h-4 accent-indigo-600 cursor-pointer"
      />
      <span className="text-sm font-medium text-gray-800">{label}</span>
    </label>
    <p className="mt-1.5 ml-6 text-xs text-gray-500">{hint}</p>
  </div>
);

/* ---------- Logo / Signature uploader ---------- */
const AssetUploader = ({ label, hint, value, field, onUpload, uploading }) => (
  <div className="rounded-lg border border-gray-200 p-3">
    <label className="block text-sm font-medium text-gray-700 mb-2">
      {label}
    </label>
    <div className="flex items-center gap-4">
      <div className="w-20 h-20 rounded-lg border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
        {value ? (
          <img
            src={fileUrl(value)}
            alt={label}
            className="w-full h-full object-contain p-1"
          />
        ) : (
          <Upload className="w-5 h-5 text-gray-400" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <input
          id={`upload-${field}`}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUpload(field, file);
            e.target.value = "";
          }}
        />
        <label
          htmlFor={`upload-${field}`}
          className="inline-flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm font-medium text-indigo-600 border border-indigo-200 rounded-lg hover:bg-indigo-50 transition-colors"
        >
          <Upload className="w-4 h-4" />
          {uploading === field ? "Uploading..." : value ? "Replace" : "Upload"}
        </label>
        {hint && <p className="mt-1.5 text-xs text-gray-500">{hint}</p>}
      </div>
    </div>
  </div>
);

/* ---------- Company create / edit modal ---------- */
const CompanyModal = ({ isOpen, onClose, company, stateOptions }) => {
  const queryClient = useQueryClient();
  const isEdit = !!company;
  const [formData, setFormData] = useState(emptyCompany);
  const [selectedState, setSelectedState] = useState(null);
  const [uploadingField, setUploadingField] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    if (company) {
      setFormData({
        ...emptyCompany,
        ...company,
        isDefault: !!company.isDefault,
      });
      setSelectedState(
        stateOptions.find((s) => s.label === company.state) || null,
      );
    } else {
      setFormData(emptyCompany);
      setSelectedState(null);
    }
  }, [company, isOpen, stateOptions]);

  const uploadMutation = useMutation({
    mutationFn: ({ file }) => uploadCompanyAsset(file),
    onSuccess: (data, variables) => {
      setFormData((prev) => ({ ...prev, [variables.field]: data.path }));
      toast.success("Uploaded successfully");
    },
    onError: (error) =>
      toast.error(error.response?.data?.message || "Upload failed"),
    onSettled: () => setUploadingField(null),
  });

  const saveMutation = useMutation({
    mutationFn: (data) =>
      isEdit ? updateCompany(company._id, data) : createCompany(data),
    onSuccess: () => {
      toast.success(
        isEdit ? "Company updated successfully" : "Company added successfully",
      );
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      queryClient.invalidateQueries({ queryKey: ["company"] });
      onClose();
    },
    onError: (error) =>
      toast.error(error.response?.data?.message || "Failed to save company"),
  });

  const handleUpload = (field, file) => {
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      return toast.error(`File size must be under ${MAX_FILE_MB}MB`);
    }
    setUploadingField(field);
    uploadMutation.mutate({ field, file });
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.state) return toast.error("Please select a state");
    saveMutation.mutate(formData);
  };

  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      icon={Building2}
      title={isEdit ? `Edit Company — ${company.name}` : "Add Company"}
      subtitle="These details appear on invoices generated for this company."
      formId="company-form"
      submitLabel={isEdit ? "Update Company" : "Save Company"}
      isSubmitting={saveMutation.isPending}
      maxWidth="max-w-4xl"
    >
      <form id="company-form" onSubmit={handleSubmit} className="space-y-8">
        <FormSection
          title="Branding"
          description="Shown in the invoice header and footer."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AssetUploader
              label="Company Logo"
              hint="200 x 200 px, PNG or JPG, max 5MB."
              value={formData.logo}
              field="logo"
              onUpload={handleUpload}
              uploading={uploadingField}
            />
            <AssetUploader
              label="Authorised Signature"
              hint="300 x 100 px, transparent PNG, max 5MB."
              value={formData.signature}
              field="signature"
              onUpload={handleUpload}
              uploading={uploadingField}
            />
          </div>
        </FormSection>

        <FormSection title="Basic details">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Input
                label="Company Name *"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>
            <Input
              label="Mobile *"
              name="mobile"
              value={formData.mobile}
              onChange={handleChange}
              required
            />
            <Input
              label="Email *"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
            <div className="md:col-span-2">
              <Input
                label="Website (optional)"
                name="website"
                value={formData.website}
                onChange={handleChange}
              />
            </div>
          </div>
        </FormSection>

        <FormSection
          title="Tax & registration"
          description="All fields here are optional."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="GSTIN"
              name="gstin"
              value={formData.gstin}
              onChange={handleChange}
            />
            <Input
              label="PAN"
              name="pan"
              value={formData.pan}
              onChange={handleChange}
            />
            <Input
              label="CIN"
              name="cin"
              value={formData.cin}
              onChange={handleChange}
            />
            <Input
              label="MSME Number"
              name="msmeNumber"
              value={formData.msmeNumber}
              onChange={handleChange}
            />
          </div>
        </FormSection>

        <FormSection title="Address">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Registered Address *
            </label>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleChange}
              rows={3}
              required
              placeholder="Enter the registered company address"
              className={textareaClass}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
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
                  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                }}
              />
            </div>
            <Input
              label="State Code"
              name="stateCode"
              value={formData.stateCode}
              readOnly
              disabled
            />
          </div>
        </FormSection>

        <FormSection
          title="Invoice numbering"
          description="Starting invoice number for each series. Every new bill increments the trailing number by 1. A prefix is allowed, e.g. INV-ORG-2026-001."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Proforma Invoice No."
              name="proformaStartNumber"
              placeholder="e.g. INV-ORG-2026-001"
              value={formData.proformaStartNumber}
              onChange={handleChange}
              required
            />
            <Input
              label="Invoice No."
              name="invoiceStartNumber"
              placeholder="e.g. INV-ORG-2026-001"
              value={formData.invoiceStartNumber}
              onChange={handleChange}
              required
            />
          </div>
        </FormSection>

        <FormSection
          title="Invoice terms"
          description="Printed at the bottom of every invoice."
        >
          <div>
            <textarea
              name="termsAndConditions"
              value={formData.termsAndConditions}
              onChange={handleChange}
              rows={4}
              maxLength={800}
              placeholder="Enter terms and conditions shown on the invoice"
              className={textareaClass}
            />
            <p className="mt-1 text-xs text-gray-500 text-right">
              {formData.termsAndConditions.length}/800
            </p>
          </div>
        </FormSection>

        <DefaultToggle
          name="isDefault"
          checked={formData.isDefault}
          onChange={handleChange}
          label="Set as default company"
          hint="New invoices will use this company and its default bank. Only one company can be the default."
        />
      </form>
    </FormModal>
  );
};

/* ---------- Bank create / edit modal ---------- */
const BankModal = ({ isOpen, onClose, bank, companyId, companyName }) => {
  const queryClient = useQueryClient();
  const isEdit = !!bank;
  const [formData, setFormData] = useState(emptyBank);

  useEffect(() => {
    if (isOpen) {
      setFormData(
        bank
          ? { ...emptyBank, ...bank, isDefault: !!bank.isDefault }
          : emptyBank,
      );
    }
  }, [bank, isOpen]);

  const mutation = useMutation({
    mutationFn: (data) =>
      isEdit ? updateBank(bank._id, data) : createBank(companyId, data),
    onSuccess: () => {
      toast.success(
        isEdit ? "Bank updated successfully" : "Bank added successfully",
      );
      queryClient.invalidateQueries({ queryKey: ["banks", companyId] });
      onClose();
    },
    onError: (error) =>
      toast.error(error.response?.data?.message || "Failed to save bank"),
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      icon={Landmark}
      title={isEdit ? "Edit Bank Account" : "Add Bank Account"}
      subtitle={companyName ? `For ${companyName}` : undefined}
      formId="bank-form"
      submitLabel={isEdit ? "Update Bank" : "Add Bank"}
      isSubmitting={mutation.isPending}
      maxWidth="max-w-2xl"
    >
      <form id="bank-form" onSubmit={handleSubmit} className="space-y-8">
        <FormSection title="Bank details">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Bank Name *"
              name="bankName"
              value={formData.bankName}
              onChange={handleChange}
              required
            />
            <UiSelect
              label="Under *"
              name="under"
              options={UNDER_OPTIONS}
              value={formData.under}
              onChange={handleChange}
            />
            <div className="md:col-span-2">
              <Input
                label="Account Holder Name *"
                name="accountHolderName"
                value={formData.accountHolderName}
                onChange={handleChange}
                required
              />
            </div>
            <div className="md:col-span-2">
              <Input
                label="Account Number *"
                name="accountNumber"
                value={formData.accountNumber}
                onChange={handleChange}
                required
              />
            </div>
          </div>
        </FormSection>

        <FormSection title="Branch codes">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="IFSC Code *"
              name="ifscCode"
              value={formData.ifscCode}
              onChange={handleChange}
              required
            />
            <Input
              label="SWIFT Code (optional)"
              name="swiftCode"
              value={formData.swiftCode}
              onChange={handleChange}
            />
            <div className="md:col-span-2">
              <Input
                label="Branch Name (optional)"
                name="branchName"
                value={formData.branchName}
                onChange={handleChange}
              />
            </div>
          </div>
        </FormSection>

        <DefaultToggle
          name="isDefault"
          checked={formData.isDefault}
          onChange={handleChange}
          label="Set as default bank"
          hint="This bank's details will be shown on invoices for this company. Only one bank per company can be the default."
        />
      </form>
    </FormModal>
  );
};

/* ---------- Page ---------- */
export const Company = () => {
  const queryClient = useQueryClient();
  const [selectedCompanyId, setSelectedCompanyId] = useState(null);

  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [deletingCompany, setDeletingCompany] = useState(null);

  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [editingBank, setEditingBank] = useState(null);
  const [deletingBank, setDeletingBank] = useState(null);

  const stateOptions = useMemo(
    () =>
      State.getStatesOfCountry("IN").map((s) => ({
        value: s.isoCode,
        label: s.name,
        stateCode: GST_STATE_CODES[s.isoCode] || s.isoCode,
      })),
    [],
  );

  const { data: companies = [], isLoading } = useQuery({
    queryKey: ["companies"],
    queryFn: getCompanies,
  });

  // Company whose banks are shown below: user's pick -> default -> first.
  const activeCompany = useMemo(
    () =>
      companies.find((c) => c._id === selectedCompanyId) ||
      companies.find((c) => c.isDefault) ||
      companies[0] ||
      null,
    [companies, selectedCompanyId],
  );
  const activeCompanyId = activeCompany?._id || null;

  const { data: banks = [], isLoading: isBanksLoading } = useQuery({
    queryKey: ["banks", activeCompanyId],
    queryFn: () => getBanks(activeCompanyId),
    enabled: !!activeCompanyId,
  });

  const setDefaultCompanyMutation = useMutation({
    mutationFn: (id) => updateCompany(id, { isDefault: true }),
    onSuccess: () => {
      toast.success("Default company updated");
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      queryClient.invalidateQueries({ queryKey: ["company"] });
    },
    onError: (error) =>
      toast.error(error.response?.data?.message || "Failed to update company"),
  });

  const deleteCompanyMutation = useMutation({
    mutationFn: (id) => deleteCompany(id),
    onSuccess: () => {
      toast.success("Company deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      queryClient.invalidateQueries({ queryKey: ["company"] });
      queryClient.invalidateQueries({ queryKey: ["banks"] });
      if (deletingCompany?._id === selectedCompanyId)
        setSelectedCompanyId(null);
      setDeletingCompany(null);
    },
    onError: (error) =>
      toast.error(error.response?.data?.message || "Failed to delete company"),
  });

  const deleteBankMutation = useMutation({
    mutationFn: (id) => deleteBank(id),
    onSuccess: () => {
      toast.success("Bank deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["banks", activeCompanyId] });
      setDeletingBank(null);
    },
    onError: (error) =>
      toast.error(error.response?.data?.message || "Failed to delete bank"),
  });

  const openAddCompany = () => {
    setEditingCompany(null);
    setIsCompanyModalOpen(true);
  };

  const openEditCompany = (company) => {
    setEditingCompany(company);
    setIsCompanyModalOpen(true);
  };

  const closeCompanyModal = () => {
    setIsCompanyModalOpen(false);
    setEditingCompany(null);
  };

  const DefaultBadge = () => (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
      <Star className="w-3 h-3" /> Default
    </span>
  );

  const companyColumns = [
    {
      key: "name",
      label: "Company Name",
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
            {row.logo ? (
              <img
                src={fileUrl(row.logo)}
                alt={row.name}
                className="w-full h-full object-contain"
              />
            ) : (
              <Building2 className="w-4 h-4 text-gray-400" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-gray-900 truncate">{row.name}</p>
            <p className="text-xs text-gray-500 truncate">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "gstin",
      label: "GSTIN",
      render: (row) =>
        row.gstin || <span className="text-xs text-gray-400">-</span>,
    },
    {
      key: "state",
      label: "State",
      render: (row) =>
        row.state || <span className="text-xs text-gray-400">-</span>,
    },
    {
      key: "isDefault",
      label: "Default",
      render: (row) =>
        row.isDefault ? (
          <DefaultBadge />
        ) : (
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
            onClick={() => setDefaultCompanyMutation.mutate(row._id)}
            disabled={setDefaultCompanyMutation.isPending}
          >
            <Star className="w-3 h-3" /> Set as default
          </button>
        ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedCompanyId(row._id)}
            title="View bank accounts"
          >
            <Landmark
              className={`w-4 h-4 ${
                row._id === activeCompanyId ? "text-indigo-600" : ""
              }`}
            />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openEditCompany(row)}
            title="Edit Company"
          >
            <Edit className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeletingCompany(row)}
            title="Delete Company"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  const bankColumns = [
    { key: "bankName", label: "Bank Name" },
    { key: "accountHolderName", label: "Account Holder" },
    { key: "accountNumber", label: "Account Number" },
    { key: "ifscCode", label: "IFSC Code" },
    { key: "under", label: "Under" },
    {
      key: "isDefault",
      label: "Default",
      render: (row) =>
        row.isDefault ? (
          <DefaultBadge />
        ) : (
          <span className="text-xs text-gray-400">-</span>
        ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setEditingBank(row);
              setIsBankModalOpen(true);
            }}
            title="Edit Bank"
          >
            <Edit className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeletingBank(row)}
            title="Delete Bank"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Layout pageTitle="Company & Bank">
      <div className="space-y-6">
        {/* Companies */}
        <div className="bg-white rounded-xl shadow-sm">
          <div className="p-6 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-indigo-600" />
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Companies
                </h2>
                <p className="text-xs text-gray-500">
                  Only the company marked as default is used for new invoices.
                </p>
              </div>
            </div>
            <Button onClick={openAddCompany}>
              <Plus className="w-4 h-4" />
              Add Company
            </Button>
          </div>

          <div className="p-6">
            <Table
              columns={companyColumns}
              data={companies}
              isLoading={isLoading}
              emptyMessage="No companies added yet. Click “Add Company” to create your first one."
            />
          </div>
        </div>

        {/* Bank Accounts */}
        <div className="bg-white rounded-xl shadow-sm">
          <div className="p-6 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Landmark className="w-5 h-5 text-indigo-600" />
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Bank Accounts
                  {activeCompany ? ` — ${activeCompany.name}` : ""}
                </h2>
                <p className="text-xs text-gray-500">
                  Only the bank marked as default is shown on the invoice for
                  this company. Use the bank icon in the table above to switch
                  company.
                </p>
              </div>
            </div>
            <Button
              onClick={() => {
                setEditingBank(null);
                setIsBankModalOpen(true);
              }}
              disabled={!activeCompanyId}
            >
              <Plus className="w-4 h-4" />
              Add Bank
            </Button>
          </div>

          <div className="p-6">
            {activeCompanyId ? (
              <Table
                columns={bankColumns}
                data={banks}
                isLoading={isBanksLoading}
                emptyMessage="No bank accounts added yet"
              />
            ) : (
              <p className="text-sm text-gray-500 py-4 text-center">
                Add a company first to manage its bank accounts.
              </p>
            )}
          </div>
        </div>
      </div>

      <CompanyModal
        isOpen={isCompanyModalOpen}
        onClose={closeCompanyModal}
        company={editingCompany}
        stateOptions={stateOptions}
      />

      <BankModal
        isOpen={isBankModalOpen}
        onClose={() => {
          setIsBankModalOpen(false);
          setEditingBank(null);
        }}
        bank={editingBank}
        companyId={activeCompanyId}
        companyName={activeCompany?.name}
      />

      <ConfirmDialog
        isOpen={!!deletingBank}
        onClose={() => setDeletingBank(null)}
        onConfirm={() => deleteBankMutation.mutate(deletingBank._id)}
        title="Delete Bank Account"
        message={`Are you sure you want to delete "${deletingBank?.bankName}"?`}
        confirmText="Delete"
        isLoading={deleteBankMutation.isPending}
      />

      <ConfirmDialog
        isOpen={!!deletingCompany}
        onClose={() => setDeletingCompany(null)}
        onConfirm={() => deleteCompanyMutation.mutate(deletingCompany._id)}
        title="Delete Company"
        message={`Are you sure you want to delete "${deletingCompany?.name}"? All its bank accounts will also be removed.`}
        confirmText="Delete"
        isLoading={deleteCompanyMutation.isPending}
      />
    </Layout>
  );
};
