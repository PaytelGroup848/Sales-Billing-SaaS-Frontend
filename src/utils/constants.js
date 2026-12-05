export const SERVICES = [
  { value: "ERP_ON_CLOUD", label: "ERP On Cloud" },
  { value: "RMS", label: "RMS" },
  { value: "CTRLBOOKS", label: "CTRLBOOKS" },
  { value: "FAIRWOOD", label: "Fairwood" },
];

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
// - state code "07"   -> CGST 9% + SGST 9% (intra-state)
// - other state codes -> IGST 18% (inter-state)
export const getBillTax = (client, amount) => {
  const base = Number(amount) || 0;
  const rate = 18;
  const country = String(client?.country ?? "").trim();
  const stateCode = String(client?.stateCode ?? "").trim();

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

  if (stateCode === SELLER_STATE_CODE) {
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

export const companyInfo = {
  companyName: "PayTel Financial Technologies Pvt. Ltd.(Delhi)",
  addressLine1: "A-212, 1st Floor, Phase-3",
  addressLine2: "Okhla Industrial Area",
  cityPincode: "New Delhi-110020",
  gstin: "07AALCP3083C1ZH",
  stateName: "Delhi",
  stateCode: "07",
  cin: "U74999DL2020PTC367460",
  email: "customercare@cloudedata.com",
  website: "www.cloudedata.com",
  bankAccountHolder: "PAYTEL FINANCIAL TECHNOLOGIES PVT. LTD.",
  bankName: "Yes Bank Ltd.",
  bankAccountNumber: "029861900004141",
  bankBranch: "Okhla Industrial Estate-3",
  bankIFSC: "YESB0000298",
  declarationTerms: [
    "Support Other Than Cloud Services will not be Provided.",
    "For Software related query, Kindly Contact to the respected Software Company only.",
  ],
  governmentLaw:
    "This Agreement shall be governed by the laws of India, and any disputes shall fall under the exclusive jurisdiction of the courts at New Delhi.",
  jurisdiction: "DELHI",
};
