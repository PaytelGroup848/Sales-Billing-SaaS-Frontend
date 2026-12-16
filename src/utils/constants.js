export const SERVICES = [
  { value: "ERP_ON_CLOUD", label: "ERP On Cloud" },
  { value: "RMS", label: "RMS" },
  { value: "CTRLBOOKS", label: "CTRLBOOKS" },
  { value: "FAIRWOOD", label: "Fairwood" },
];

// Invoice templates selectable per bill. Must stay in sync with the backend
// enum in bill.model.js. Old bills without a template default to "tally".
export const BILL_TEMPLATES = [
  { value: "tally", label: "Tally" },
  { value: "modern", label: "Modern" },
  { value: "classic", label: "Classic" },
  { value: "minimal", label: "Minimal" },
];

export const DEFAULT_BILL_TEMPLATE = "tally";

export const SELLER_STATE_CODE = "07"; // Delhi (seller state)

// GST state codes (used while creating/editing a client)
export const GST_STATE_CODES = {
  JK: "01",
  HP: "02",
  PB: "03",
  CH: "04",
  UT: "05",
  UK: "05",
  HR: "06",
  DL: "07",
  RJ: "08",
  UP: "09",
  BR: "10",
  SK: "11",
  AR: "12",
  NL: "13",
  MN: "14",
  MZ: "15",
  TR: "16",
  ML: "17",
  AS: "18",
  WB: "19",
  JH: "20",
  OR: "21",
  OD: "21",
  CT: "22",
  CG: "22",
  MP: "23",
  GJ: "24",
  DH: "26",
  DN: "26",
  DD: "26",
  MH: "27",
  KA: "29",
  GA: "30",
  LD: "31",
  KL: "32",
  TN: "33",
  PY: "34",
  AN: "35",
  TG: "36",
  TS: "36",
  AP: "37",
  LA: "38",
};

// Tax breakup based on client's country/state code:
// - country empty (legacy clients, before country field) -> IGST 18%
// - empty state code -> no GST
// - state code matches the seller (company) state code -> CGST 9% + SGST 9% (intra-state)
// - other state codes -> IGST 18% (inter-state)
export const getBillTax = (client, amount, sellerStateCode = SELLER_STATE_CODE) => {
  const base = Number(amount) || 0;
  const rate = 18;
  const country = String(client?.country ?? "").trim();
  const stateCode = String(client?.stateCode ?? "").trim();
  const sellerCode = String(sellerStateCode ?? "").trim();

  if (!country) {
    const igst = (base * rate) / 100;
    return {
      taxType: "igst",
      rate,
      cgstRate: 0,
      sgstRate: 0,
      igstRate: rate,
      cgst: 0,
      sgst: 0,
      igst,
      gstAmount: igst,
      total: base + igst,
    };
  }

  if (!stateCode) {
    return {
      taxType: "none",
      rate: 0,
      cgstRate: 0,
      sgstRate: 0,
      igstRate: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      gstAmount: 0,
      total: base,
    };
  }

  if (stateCode === sellerCode) {
    const cgstRate = rate / 2;
    const sgstRate = rate / 2;
    const cgst = (base * cgstRate) / 100;
    const sgst = (base * sgstRate) / 100;
    return {
      taxType: "cgst_sgst",
      rate,
      cgstRate,
      sgstRate,
      igstRate: 0,
      cgst,
      sgst,
      igst: 0,
      gstAmount: cgst + sgst,
      total: base + cgst + sgst,
    };
  }

  const igst = (base * rate) / 100;
  return {
    taxType: "igst",
    rate,
    cgstRate: 0,
    sgstRate: 0,
    igstRate: rate,
    cgst: 0,
    sgst: 0,
    igst,
    gstAmount: igst,
    total: base + igst,
  };
};

export const DEFAULT_SPECS = {
  ERP_ON_CLOUD: [
    "Username",
    "Last four digit of IP",
    "Quantity",
    "RAM",
    "Storage",
    "Core",
  ],
  RMS: ["Username", "Last three digit of IP", "Quantity"],
  CTRLBOOKS: ["Email", "Type"],
  FAIRWOOD: ["Quantity", "Amount", "Billing date", "Renewal date"],
};

// GST types the user can pick on a bill (auto-selected but editable).
export const GST_TYPES = [
  { value: "igst", label: "IGST" },
  { value: "cgst_sgst", label: "SGST + CGST" },
  { value: "vat", label: "VAT" },
  { value: "none", label: "No GST" },
];

// Auto GST type: match the seller company's state code / GSTIN first 2 digits
// against the party's state code / GSTIN first 2 digits.
// Same state -> CGST + SGST (intra-state); otherwise IGST (inter-state).
// Falls back to IGST when either side is unknown.
export const resolveGstType = (company, client) => {
  const sellerCode = String(
    company?.stateCode || company?.gstin?.slice(0, 2) || "",
  ).trim();
  const buyerCode = String(
    client?.stateCode || client?.gstNumber?.slice(0, 2) || "",
  ).trim();

  if (!sellerCode || !buyerCode) return "igst";
  return sellerCode === buyerCode ? "cgst_sgst" : "igst";
};

// Bill totals from line items. Each line's taxRate drives the tax amount
// (fallback 18%). Line amount falls back to quantity x rate when the caller
// hasn't pre-computed an `amount`. Returns taxable, tax and grand total.
export const computeBillTotals = (lines, gstType) => {
  const list = Array.isArray(lines) ? lines : [];
  const rateOf = (line) =>
    Number(line.taxRate) > 0 ? Number(line.taxRate) : 18;
  const amountOf = (line) =>
    Number(line.amount) ||
    Number(line.quantity || 0) * Number(line.rate || 0);

  const taxable = list.reduce((sum, line) => sum + amountOf(line), 0);
  const tax = list.reduce((sum, line) => {
    if (gstType === "none") return sum;
    return sum + (amountOf(line) * rateOf(line)) / 100;
  }, 0);

  return {
    taxable: Number(taxable.toFixed(2)),
    tax: Number(tax.toFixed(2)),
    total: Number((taxable + tax).toFixed(2)),
  };
};

export const ROLE_LABELS = {
  superadmin: "Super Admin",
  sales: "Sales",

  accountant: "Accountant",
};

export const ROLE_COLORS = {
  superadmin: "bg-purple-100 text-purple-700",
  sales: "bg-blue-100 text-blue-700",
  accountant: "bg-green-100 text-green-700",
};

export const STATUS_COLORS = {
  inactive: "bg-gray-100 text-gray-700",
  active: "bg-green-100 text-green-700",
  expired: "bg-red-100 text-red-700",
  pending: "bg-yellow-100 text-yellow-700",
  suspended: "bg-orange-100 text-orange-700",
  draft: "bg-gray-200 text-gray-700",
  pending_approval: "bg-yellow-100 text-yellow-700",
  approved: "bg-green-100 text-green-700",
  correction: "bg-orange-100 text-orange-700",
  orange: "bg-orange-100 text-orange-700",
  blue: "bg-blue-100 text-blue-700",
  indigo: "bg-indigo-100 text-indigo-700",
};

export const STATUS_LABELS = {
  draft: "Proforma Invoice",
  pending_approval: "Pending Approval",
  approved: "Approved",
  correction: "Correction",
};

