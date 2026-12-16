import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Check, Crown, User, Info, LayoutDashboard, LogOut } from "lucide-react";
import toast from "react-hot-toast";
import { createOrder, verifyPayment } from "../../api/payment.api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { Spinner } from "../../components/ui/Spinner.jsx";
import { loadRazorpayScript } from "../../utils/razorpay.js";

// TODO (future): Premium invoice templates (e.g. "modern" and "classic") can be
// gated to Gold+ plans. Gating is intentionally NOT implemented yet — all four
// templates (tally/modern/classic/minimal) are currently available on every
// plan. When adding gating, reuse the BILL_TEMPLATES list from
// src/utils/constants.js and enforce the same rule on the backend
// (bill.service.js / bill.model.js).
const PLANS = [
  {
    name: "Bronze",
    price: 1500,
    users: 1,
    tagline: "For solo entrepreneurs",
    features: [
      "1 User Account",
      "GST Billing & Invoicing",
      "Client & Item Management",
      "Standard Reports",
      "Email Support",
    ],
  },
  {
    name: "Silver",
    price: 2500,
    users: 2,
    tagline: "For growing teams",
    features: [
      "2 User Accounts",
      "Everything in Bronze",
      "Sales & Accountant Roles",
      "Renewal Reminders",
      "Priority Email Support",
    ],
  },
  {
    name: "Gold",
    price: 3500,
    users: 3,
    tagline: "For established businesses",
    popular: true,
    features: [
      "3 User Accounts",
      "Everything in Silver",
      "Advanced Reports & Analytics",
      "Team Schedules & Approvals",
      "Priority Support",
    ],
  },
  {
    name: "Platinum",
    price: 5500,
    users: 5,
    tagline: "For scaling companies",
    features: [
      "5 User Accounts",
      "Everything in Gold",
      "Data Transfer Between Users",
      "Advanced Access Control",
      "Dedicated Account Manager",
    ],
  },
];

const EXTRA_NOTES = [
  "Extra user: ₹1000 / year",
  "Custom feature: ₹500 (one-time)",
  "No refunds on any plan",
  "Tally connector: ₹1000 / year",
];

export const PricingPage = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [processingPlan, setProcessingPlan] = useState(null);

  const currentPlan = user?.plan;

  const handleSubscribe = async (planName) => {
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      toast.error("Failed to load Razorpay. Please check your connection.");
      return;
    }

    setProcessingPlan(planName);
    try {
      const order = await createOrder(planName);

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "CtrlBooks",
        description: `${planName} Plan (1 Year)`,
        order_id: order.orderId,
        prefill: {
          name: user?.name || "",
          email: user?.email || "",
          contact: user?.phone || "",
        },
        theme: { color: "#4f46e5" },
        handler: async (response) => {
          try {
            const verified = await verifyPayment({ ...response, planName });
            updateUser(verified.user);
            toast.success("Payment successful! Your plan is now active.");
            navigate("/admin/dashboard", { replace: true });
          } catch (error) {
            toast.error(
              error.response?.data?.message ||
                "Payment verification failed. Please contact support.",
            );
          } finally {
            setProcessingPlan(null);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessingPlan(null);
            toast.error("Payment cancelled");
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      setProcessingPlan(null);
      toast.error(error.response?.data?.message || "Could not start payment");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-sky-50 to-emerald-50">
      {/* Top bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <img src="/ctrlbooksLogo.png" alt="CtrlBooks" className="h-11 w-auto" />
        <div className="flex items-center gap-3">
          <Link
            to="/admin/dashboard"
            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-white hover:text-slate-900"
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </Link>
          <button
            onClick={() => {
              logout();
              navigate("/login", { replace: true });
            }}
            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-white hover:text-red-600"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-16">
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-1.5 text-sm font-semibold text-indigo-600">
            <Crown className="h-4 w-4" />
            Subscription Plans
          </span>
          <h1 className="mt-5 text-3xl font-bold text-slate-900 sm:text-4xl">
            Choose the plan that fits your business
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-slate-500">
            All plans are billed yearly. Upgrade anytime to unlock more user
            accounts and premium features.
          </p>
          {currentPlan && currentPlan !== "None" && (
            <p className="mt-3 text-sm font-medium text-slate-600">
              Current plan:{" "}
              <span className="font-semibold text-indigo-600">
                {currentPlan}
              </span>
            </p>
          )}
        </div>

        {/* Plans */}
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((plan) => {
            const isCurrent = currentPlan === plan.name;
            const isProcessing = processingPlan === plan.name;
            return (
              <div
                key={plan.name}
                className={`relative flex flex-col rounded-2xl bg-white p-6 ring-1 transition ${
                  plan.popular
                    ? "ring-2 ring-indigo-500 shadow-xl shadow-indigo-500/10"
                    : "ring-black/5 shadow-sm hover:shadow-lg"
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">
                    Most Popular
                  </span>
                )}

                <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                <p className="mt-1 text-sm text-slate-500">{plan.tagline}</p>

                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-slate-900">
                    ₹{plan.price.toLocaleString("en-IN")}
                  </span>
                  <span className="text-sm text-slate-500">/year</span>
                </div>

                <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
                  <User className="h-4 w-4 text-indigo-600" />
                  {plan.users} {plan.users > 1 ? "Users" : "User"}
                </div>

                <ul className="mt-6 flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-sm text-slate-600"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleSubscribe(plan.name)}
                  disabled={processingPlan !== null}
                  className={`mt-6 flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-70 ${
                    plan.popular
                      ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-700"
                      : "bg-slate-900 text-white hover:bg-slate-800"
                  }`}
                >
                  {isProcessing ? (
                    <Spinner size="sm" />
                  ) : isCurrent ? (
                    "Renew Plan"
                  ) : (
                    "Subscribe"
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Extra Notes */}
        <div className="mt-12 rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 text-amber-600" />
            <h3 className="text-base font-bold text-amber-900">Extra Notes</h3>
          </div>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {EXTRA_NOTES.map((note) => (
              <li
                key={note}
                className="flex items-center gap-2 text-sm text-amber-900"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                {note}
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
};
