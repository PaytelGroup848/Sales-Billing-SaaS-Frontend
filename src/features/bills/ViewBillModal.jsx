import { StickyNote } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "../../components/ui/Modal";
import { DownloadInvoiceButton } from "./DownloadInvoiceButton";
import { useCompany } from "../../hooks/useCompany";
import { getBanks } from "../../api/company.api";
import { fileUrl } from "../../utils/fileUrl";
import { getBillTax } from "../../utils/constants";

const SERVICE_HSN = {
  ERP_ON_CLOUD: "998315",
  RMS: "998315",
  CTRLBOOKS: "998315",
  FAIRWOOD: "998315",
};

const SERVICE_NAMES = {
  ERP_ON_CLOUD: "ERP On Cloud",
  RMS: "RMS (Restaurant Management System)",
  CTRLBOOKS: "CTRLBOOKS",
  FAIRWOOD: "Fairwood",
};

const GST_RATE = 18;

// ─── Helpers ────────────────────────────────────────────────────────────────
const numberToWords = (num) => {
  if (num === 0) return "Zero";
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];
  if (num < 20) return ones[num];
  if (num < 100)
    return tens[Math.floor(num / 10)] + (num % 10 ? " " + ones[num % 10] : "");
  if (num < 1000)
    return (
      ones[Math.floor(num / 100)] +
      " Hundred" +
      (num % 100 ? " and " + numberToWords(num % 100) : "")
    );
  if (num < 100000)
    return (
      numberToWords(Math.floor(num / 1000)) +
      " Thousand" +
      (num % 1000 ? " " + numberToWords(num % 1000) : "")
    );
  if (num < 10000000)
    return (
      numberToWords(Math.floor(num / 100000)) +
      " Lakh" +
      (num % 100000 ? " " + numberToWords(num % 100000) : "")
    );
  return (
    numberToWords(Math.floor(num / 10000000)) +
    " Crore" +
    (num % 10000000 ? " " + numberToWords(num % 10000000) : "")
  );
};

const amountInWords = (amount) => {
  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);
  let words = numberToWords(rupees) + " Rupees";
  if (paise > 0) words += " and " + numberToWords(paise) + " Paise";
  return words + " Only";
};

const formatINR = (amount) =>
  new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

const formatDate2D = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

const formatDateShort = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

// ─── Shared cell style ──────────────────────────────────────────────────────
const td = (extra = {}) => ({
  border: "1px solid #aaa",
  padding: "5px 6px",
  fontSize: 11,
  ...extra,
});

const EXCLUDED_KEYS = [
  "quantity",
  "amount",
  "billing date",
  "renewal date",
  "billingdate",
  "renewaldate",
];

// ─── Component ───────────────────────────────────────────────────────────────
export const ViewBillModal = ({ isOpen, onClose, bill, userRole }) => {
  const { data: company } = useCompany();
  const { data: banks } = useQuery({
    queryKey: ["banks", company?._id],
    queryFn: () => getBanks(company._id),
    enabled: isOpen && !!company?._id,
  });

  if (!bill) return null;

  // Prefer the frozen snapshot captured at bill creation so old invoices keep
  // showing the exact company/bank they were made with.
  const snapCompany = bill.companySnapshot?.name ? bill.companySnapshot : null;
  const snapBank = bill.bankSnapshot?.bankName ? bill.bankSnapshot : null;
  const co = snapCompany || company || {};
  const bank = snapBank || banks?.find((b) => b.isDefault) || banks?.[0] || {};
  const logoUrl = co.logo ? fileUrl(co.logo) : "/Cloudedata.svg";
  const signatureUrl = co.signature ? fileUrl(co.signature) : "";
  const jurisdiction = String(co.state || "").toUpperCase();

  const baseAmount = parseFloat(bill.amount) || 0;
  const client = bill.client;
  const tax = getBillTax(client, baseAmount, co.stateCode);

  const cgstAmount = parseFloat(tax.cgst.toFixed(2));
  const sgstAmount = parseFloat(tax.sgst.toFixed(2));
  const igstAmount = parseFloat(tax.igst.toFixed(2));
  const totalAmount = parseFloat(tax.total.toFixed(2));
  const roundedTotal = Math.round(totalAmount);
  const roundOff = roundedTotal - totalAmount;

  const gstRateLabel =
    tax.taxType === "none"
      ? "0%"
      : tax.taxType === "cgst_sgst"
        ? `${tax.cgstRate}%+${tax.sgstRate}%`
        : `${GST_RATE}%`;

  const taxRows = [];
  if (tax.taxType === "igst") {
    taxRows.push({
      label: `IGST Output-${GST_RATE}% (${co.state || ""})`,
      rate: GST_RATE,
      amount: igstAmount,
    });
  } else if (tax.taxType === "cgst_sgst") {
    taxRows.push({
      label: `CGST Output-${tax.cgstRate}% (${co.state || ""})`,
      rate: tax.cgstRate,
      amount: cgstAmount,
    });
    taxRows.push({
      label: `SGST Output-${tax.sgstRate}% (${co.state || ""})`,
      rate: tax.sgstRate,
      amount: sgstAmount,
    });
  }

  const hsnCode = SERVICE_HSN[bill.service] || "998315";
  const serviceName = SERVICE_NAMES[bill.service] || bill.service;

  const taxTableHeaders =
    tax.taxType === "none"
      ? ["HSN/SAC", "Taxable Value (₹)", "Total Amount (₹)"]
      : tax.taxType === "cgst_sgst"
        ? [
            "HSN/SAC",
            "Taxable Value (₹)",
            "CGST Rate",
            "CGST Amount (₹)",
            "SGST Rate",
            "SGST Amount (₹)",
            "Total Amount (₹)",
          ]
        : [
            "HSN/SAC",
            "Taxable Value (₹)",
            "IGST Rate",
            "IGST Amount (₹)",
            "Total Amount (₹)",
          ];

  const taxTableCells =
    tax.taxType === "none"
      ? [hsnCode, formatINR(baseAmount), formatINR(totalAmount)]
      : tax.taxType === "cgst_sgst"
        ? [
            hsnCode,
            formatINR(baseAmount),
            `${tax.cgstRate}%`,
            formatINR(cgstAmount),
            `${tax.sgstRate}%`,
            formatINR(sgstAmount),
            formatINR(totalAmount),
          ]
        : [
            hsnCode,
            formatINR(baseAmount),
            `${GST_RATE}%`,
            formatINR(igstAmount),
            formatINR(totalAmount),
          ];

  const amountBreakupRows = [
    {
      label: "Taxable Amount (Before GST)",
      val: `₹ ${formatINR(baseAmount)}`,
    },
  ];
  if (tax.taxType === "igst") {
    amountBreakupRows.push({
      label: `IGST @ ${GST_RATE}%`,
      val: `₹ ${formatINR(igstAmount)}`,
    });
  } else if (tax.taxType === "cgst_sgst") {
    amountBreakupRows.push({
      label: `CGST @ ${tax.cgstRate}%`,
      val: `₹ ${formatINR(cgstAmount)}`,
    });
    amountBreakupRows.push({
      label: `SGST @ ${tax.sgstRate}%`,
      val: `₹ ${formatINR(sgstAmount)}`,
    });
  }

  const qSpec = bill.specifications?.find(
    (s) => s.key.toLowerCase() === "quantity",
  );
  const qtyLabel = qSpec ? `${qSpec.value} No.` : "1 No.";

  const filteredSpecs =
    bill.specifications?.filter(
      (s) => !EXCLUDED_KEYS.includes(s.key.toLowerCase().replace(/\s/g, "")),
    ) || [];

  const fillerTd = {
    borderLeft: "1px solid #aaa",
    borderRight: "1px solid #aaa",
    padding: 0,
    height: 18,
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Invoice" size="xl">
      {/* ── Toolbar ── */}

      {userRole !== "sales" && (
        <div className="flex justify-end mb-4">
          <DownloadInvoiceButton
            bill={bill}
            variant="primary"
            size="md"
            label="Download PDF"
          />
        </div>
      )}

      {(bill.remark?.trim() || bill.accountantRemark?.trim()) && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <StickyNote className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
          <div className="space-y-2">
            {bill.remark?.trim() && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                  Sales Remark
                </div>
                <p className="text-sm text-amber-800 whitespace-pre-wrap">
                  {bill.remark}
                </p>
              </div>
            )}
            {bill.accountantRemark?.trim() && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                  Accountant Remark
                </div>
                <p className="text-sm text-amber-800 whitespace-pre-wrap">
                  {bill.accountantRemark}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <div
        style={{
          fontFamily: "Arial, sans-serif",
          fontSize: 11,
          color: "#1e293b",
          background: "#fff",
          padding: "20px 24px",
          border: "1px solid #e2e8f0",
          borderRadius: 8,
        }}
      >
        {/* Header: Logo + Title */}
        <div
          style={{
            position: "relative",
            marginBottom: 8,
            minHeight: 44,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <img
            src={logoUrl}
            alt="Logo"
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              height: 40,
              width: "auto",
            }}
          />
          <div
            style={{
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: 1,
              textTransform: "uppercase",
              color: "#1e293b",
            }}
          >
            {bill.status === "draft" ? "Proforma Invoice" : "Tax Invoice"}
          </div>
        </div>

        {/* {bill.status === "approved" && (
          <div
            style={{
              position: "absolute",
              bottom: "25px",
              right: "25px",
              transform: "rotate(-20deg)",
              zIndex: 10,
              pointerEvents: "none",
              border: "5px solid #16a34a",
              borderRadius: 12,
              padding: "10px 28px",
              textAlign: "center",
              opacity: 0.2,
            }}
          >
            <div
              style={{
                fontSize: 52,
                fontWeight: 900,
                color: "#16a34a",
                letterSpacing: 4,
                lineHeight: 1,
              }}
            >
              PAID
            </div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "#16a34a",
                letterSpacing: 1,
              }}
            >
              APPROVED
            </div>
          </div>
        )} */}

        {/* ── Top Grid: Company + Invoice Meta ── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            border: "1px solid #ccc",
          }}
        >
          {/* Left: Company info */}
          <div
            style={{
              padding: "8px 10px",
              fontSize: 10.5,
              lineHeight: 1.55,
              borderRight: "1px solid #ccc",
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 3 }}>
              {co.name}
            </div>
            {co.address && (
              <div style={{ whiteSpace: "pre-line" }}>{co.address}</div>
            )}
            {co.gstin && (
              <div>
                GSTIN: <strong>{co.gstin}</strong>
              </div>
            )}
            <div>
              State: {co.state || ""} | Code: {co.stateCode || ""}
            </div>
            {co.cin && <div>CIN: {co.cin}</div>}
            {co.pan && <div>PAN: {co.pan}</div>}
            {co.msmeNumber && <div>MSME No.: {co.msmeNumber}</div>}
            {co.mobile && <div>Mobile: {co.mobile}</div>}
            {co.email && <div>Email: {co.email}</div>}
            {co.website && <div>Website: {co.website}</div>}
          </div>
          {/* Right: Invoice meta */}
          <div
            style={{ padding: "8px 10px", fontSize: 10.5, lineHeight: 1.55 }}
          >
            {[
              // ["Invoice No.", bill.billNumber],
              [
                "Invoice No.",
                bill.status === "draft" ? "Proforma Invoice" : bill.billNumber,
              ],
              ["Billing Date", formatDateShort(bill.billingDate)],
              ["Renewal Date", formatDateShort(bill.renewalDate)],
              ["Service", serviceName],
              ["Sales Representative Name", bill?.createdBy?.name],
            ].map(([label, val]) => (
              <div key={label} style={{ marginBottom: 6 }}>
                <div
                  style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    color: "#64748b",
                    textTransform: "uppercase",
                    letterSpacing: 0.3,
                  }}
                >
                  {label}
                </div>
                <div
                  style={{ fontSize: 11.5, fontWeight: 700, color: "#1e293b" }}
                >
                  {val}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Bill To ── */}
        <div
          style={{
            border: "1px solid #ccc",
            borderTop: "none",
            padding: "4px 6px",
            fontSize: 10.5,
            lineHeight: 1.4,
          }}
        >
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              textTransform: "uppercase",
              color: "#64748b",
              letterSpacing: 0.4,
              marginBottom: 4,
            }}
          >
            Bill To
          </div>
          <div style={{ fontSize: 13, fontWeight: 700 }}>
            {client?.companyName}
          </div>
          <div>
            Name: <strong>{client?.representativeName}</strong>
          </div>
          {}
          {client?.phone && <div>Phone: {client.phone}</div>}
          {client?.email && <div>Email: {client.email}</div>}
          {client?.gstNumber && (
            <div>
              GSTIN: <strong>{client.gstNumber}</strong>
            </div>
          )}
          {client?.address && <div>Address: {client?.address}</div>}
        </div>

        {/* ── Tally-Style Items Table ── */}
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            marginTop: 8,
            fontSize: 11,
          }}
        >
          <thead>
            <tr style={{ background: "#F1F5F9" }}>
              {[
                { label: "Sl\nNo.", w: "5%", align: "center" },
                {
                  label: "Description of\nServices",
                  w: "36%",
                  align: "center",
                },
                { label: "GST\nRate", w: "7%", align: "center" },
                { label: "Quantity", w: "10%", align: "center" },
                { label: "Rate", w: "12%", align: "right" },
                { label: "per", w: "6%", align: "center" },
                { label: "Amount", w: "14%", align: "right" },
              ].map(({ label, w, align }) => (
                <th
                  key={label}
                  style={{
                    border: "1px solid #aaa",
                    padding: "5px 6px",
                    textAlign: align,
                    width: w,
                    fontSize: 10,
                    whiteSpace: "pre-line",
                  }}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Main service row */}
            <tr>
              <td style={{ ...td(), textAlign: "center" }}>1</td>
              <td style={{ ...td() }}>
                <div style={{ fontWeight: 700 }}>{serviceName}</div>
                <div style={{ fontSize: 10, color: "#555" }}>
                  From {formatDate2D(bill.billingDate)} to{" "}
                  {formatDate2D(bill.renewalDate)}
                </div>
              </td>
              <td style={{ ...td(), textAlign: "center" }}>{gstRateLabel}</td>
              <td style={{ ...td(), textAlign: "center" }}>{qtyLabel}</td>
              <td style={{ ...td(), textAlign: "right" }}>
                {formatINR(baseAmount)}
              </td>
              <td style={{ ...td(), textAlign: "center" }}>No.</td>
              <td style={{ ...td(), textAlign: "right", fontWeight: 700 }}>
                {formatINR(baseAmount)}
              </td>
            </tr>

            {/* Spec sub-rows */}
            {filteredSpecs.map((s, i) => (
              <tr key={i} style={{ background: "#fafafa" }}>
                <td
                  style={{
                    borderLeft: "1px solid #aaa",
                    borderRight: "1px solid #aaa",
                    padding: "3px 6px",
                  }}
                />
                <td
                  style={{
                    borderRight: "1px solid #aaa",
                    padding: "3px 6px 3px 18px",
                    fontSize: 10.5,
                    color: "#333",
                  }}
                >
                  {s.key}
                  {s.value ? ` - ${s.value}` : ""}
                </td>
                {[...Array(5)].map((_, j) => (
                  <td key={j} style={{ borderRight: "1px solid #aaa" }} />
                ))}
              </tr>
            ))}

            {/* Filler rows */}
            {Array(6)
              .fill(null)
              .map((_, i) => (
                <tr key={`f${i}`} style={{ height: 18 }}>
                  <td style={fillerTd} />
                  <td style={fillerTd} />
                  <td style={fillerTd} />
                  <td style={fillerTd} />
                  <td style={fillerTd} />
                  <td style={fillerTd} />
                  <td style={fillerTd} />
                </tr>
              ))}

            {/* Tax row(s) */}
            {taxRows.map((r, i) => (
              <tr key={i}>
                <td
                  style={{
                    borderLeft: "1px solid #aaa",
                    borderRight: "1px solid #aaa",
                    borderTop: "1px solid #aaa",
                    padding: "5px 6px",
                  }}
                />
                <td
                  style={{
                    borderRight: "1px solid #aaa",
                    borderTop: "1px solid #aaa",
                    padding: "5px 6px",
                    textAlign: "right",
                    fontSize: 10.5,
                    color: "#333",
                  }}
                >
                  {r.label}
                </td>
                <td
                  style={{
                    borderRight: "1px solid #aaa",
                    borderTop: "1px solid #aaa",
                  }}
                />
                <td
                  style={{
                    borderRight: "1px solid #aaa",
                    borderTop: "1px solid #aaa",
                  }}
                />
                <td
                  style={{
                    borderRight: "1px solid #aaa",
                    borderTop: "1px solid #aaa",
                    padding: "5px 6px",
                    textAlign: "center",
                    fontSize: 10.5,
                  }}
                >
                  {r.rate}
                </td>
                <td
                  style={{
                    borderRight: "1px solid #aaa",
                    borderTop: "1px solid #aaa",
                    padding: "5px 6px",
                    textAlign: "center",
                    fontSize: 10.5,
                  }}
                >
                  %
                </td>
                <td
                  style={{
                    borderRight: "1px solid #aaa",
                    borderTop: "1px solid #aaa",
                    padding: "5px 6px",
                    textAlign: "right",
                    fontSize: 10.5,
                  }}
                >
                  {formatINR(r.amount)}
                </td>
              </tr>
            ))}

            {/* Round Off row */}
            <tr>
              <td
                style={{
                  borderLeft: "1px solid #aaa",
                  borderRight: "1px solid #aaa",
                }}
              />
              <td
                style={{
                  borderRight: "1px solid #aaa",
                  padding: "3px 6px",
                  textAlign: "right",
                  fontSize: 10.5,
                  color: "#333",
                }}
              >
                Round Off
              </td>
              <td style={{ borderRight: "1px solid #aaa" }} />
              <td style={{ borderRight: "1px solid #aaa" }} />
              <td style={{ borderRight: "1px solid #aaa" }} />
              <td style={{ borderRight: "1px solid #aaa" }} />
              <td
                style={{
                  borderRight: "1px solid #aaa",
                  padding: "3px 6px",
                  textAlign: "right",
                  fontSize: 10.5,
                }}
              >
                {(roundOff >= 0 ? "+" : "") + formatINR(roundOff)}
              </td>
            </tr>

            {/* Total row */}
            <tr style={{ background: "#F1F5F9" }}>
              <td style={{ border: "1px solid #aaa", padding: 6 }} />
              <td
                style={{
                  border: "1px solid #aaa",
                  padding: 6,
                  fontWeight: 700,
                  fontSize: 11,
                }}
              >
                Total
              </td>
              <td style={{ border: "1px solid #aaa" }} />
              <td
                style={{
                  border: "1px solid #aaa",
                  padding: 6,
                  textAlign: "center",
                  fontWeight: 700,
                  fontSize: 11,
                }}
              >
                {qtyLabel}
              </td>
              <td style={{ border: "1px solid #aaa" }} />
              <td style={{ border: "1px solid #aaa" }} />
              <td
                style={{
                  border: "1px solid #aaa",
                  padding: 6,
                  textAlign: "right",
                  fontWeight: 700,
                  fontSize: 12,
                }}
              >
                ₹ {formatINR(roundedTotal)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Amount in Words — Tally strip */}
        <div
          style={{
            border: "1px solid #aaa",
            borderTop: "none",
            display: "flex",
            justifyContent: "space-between",
            padding: "5px 8px",
            fontSize: 10.5,
            background: "#F1F5F9",
          }}
        >
          <span>
            <strong>Amount Chargeable (in words):</strong> &nbsp; INR{" "}
            {amountInWords(roundedTotal)}
          </span>
          <span style={{ color: "#555", fontStyle: "italic" }}>
            E. &amp; O.E.
          </span>
        </div>

        {/* GST Tax Breakup Table */}
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            marginTop: 8,
            fontSize: 10.5,
          }}
        >
          <thead>
            <tr style={{ background: "#f1f5f9" }}>
              {taxTableHeaders.map((h) => (
                <th
                  key={h}
                  style={{
                    border: "1px solid #ccc",
                    padding: "6px 10px",
                    fontSize: 9.5,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: "#475569",
                    textAlign: "center",
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {taxTableCells.map((c, i) => (
                <td
                  key={i}
                  style={{
                    border: "1px solid #ccc",
                    padding: "6px 10px",
                    textAlign: "center",
                  }}
                >
                  {i === taxTableCells.length - 1 ? <strong>{c}</strong> : c}
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        {/* Amount Breakup Box */}
        <div style={{ border: "1px solid #ccc", borderTop: "none" }}>
          {amountBreakupRows.map(({ label, val }) => (
            <div
              key={label}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "6px 10px",
                fontSize: 11,
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              <span>{label}</span>
              <span>{val}</span>
            </div>
          ))}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "6px 10px",
              fontSize: 12,
              fontWeight: 700,
              background: "#EBEBEB",
              color: "#000",
            }}
          >
            <span>Total Amount Payable</span>
            <span>₹ {formatINR(roundedTotal)}</span>
          </div>
        </div>

        {/* Bank Details */}
        {bank.bankName && (
          <div
            style={{
              marginTop: 8,
              border: "1px solid #aaa",
              padding: "10px 14px",
            }}
          >
            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                textTransform: "uppercase",
                color: "#64748b",
                letterSpacing: 0.4,
                marginBottom: 6,
              }}
            >
              Company's Bank Details
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "4px 20px",
                fontSize: 10.5,
              }}
            >
              {[
                ["Account Holder", bank.accountHolderName],
                ["Account No.", bank.accountNumber],
                ["Bank Name", bank.bankName],
                ["Branch", bank.branchName],
                ["IFSC Code", bank.ifscCode],
                ["SWIFT Code", bank.swiftCode],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} style={{ display: "flex", gap: 8 }}>
                    <span
                      style={{ color: "#64748b", fontSize: 10, minWidth: 100 }}
                    >
                      {k}
                    </span>
                    <span style={{ fontWeight: 600, color: "#1e293b" }}>
                      : {v}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Authorised Signature */}
        {signatureUrl && (
          <div style={{ marginTop: 12, textAlign: "right" }}>
            <img
              src={signatureUrl}
              alt="Authorised Signature"
              style={{ height: 48, width: "auto", marginLeft: "auto" }}
            />
            <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
              Authorised Signatory
            </div>
          </div>
        )}

        {/* Terms & Conditions (dynamic, per company) */}
        {co.termsAndConditions ? (
          <>
            <div
              style={{
                marginTop: 10,
                borderBottom: "1px solid #D5D5D5",
                paddingBottom: 4,
                fontSize: 12,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: 0.5,
                color: "#1e293b",
              }}
            >
              Terms &amp; Conditions
            </div>
            <div
              style={{ fontSize: 10, color: "#64748b", margin: "4px 0 8px" }}
            >
              Invoice No: <strong>{bill.billNumber}</strong> &nbsp;|&nbsp;{" "}
              {co.name} &nbsp;|&nbsp; {co.website}
            </div>
            <p
              style={{
                fontSize: 10,
                color: "#334155",
                lineHeight: 1.5,
                whiteSpace: "pre-line",
                margin: 0,
                marginBottom: 10,
              }}
            >
              {co.termsAndConditions}
            </p>
          </>
        ) : null}

        {/* Footer */}
        <div
          style={{
            marginTop: 10,
            paddingTop: 8,
            borderTop: "1px solid #e2e8f0",
            fontSize: 9.5,
            color: "#94a3b8",
            textAlign: "center",
            lineHeight: 1.5,
          }}
        >
          <strong>SUBJECT TO {jurisdiction} JURISDICTION</strong> &nbsp;|&nbsp;
          This is a System Generated Invoice
        </div>
      </div>
    </Modal>
  );
};
