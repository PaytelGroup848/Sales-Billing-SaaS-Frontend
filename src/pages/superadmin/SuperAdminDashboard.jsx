import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  AlertTriangle,
  FilePlus,
  ScrollText,
  UserPlus,
  PackagePlus,
  Zap,
  ArrowUpRight,
  CalendarDays,
} from "lucide-react";
import { Layout } from "../../components/layout/Layout";
import { useAuth } from "../../context/AuthContext.jsx";
import { getUsers } from "../../api/users.api";
import { getClients, getClientsWithoutBills } from "../../api/clients.api";
import { getBills, getBillStats } from "../../api/bills.api";
import { getRevenueStats, getRevenueByMonth } from "../../api/revenue.api";
import { Spinner } from "../../components/ui/Spinner";

/* ------------------------------ Helpers ------------------------------ */
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
};

const todayLabel = () =>
  new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/* ------------------------------ Quick actions ------------------------------ */

const QUICK_ACTIONS = [
  {
    label: "Create Bill",
    hint: "New tax invoice",
    to: "/admin/bills",
    icon: FilePlus,
    soft: "bg-indigo-50 text-indigo-600",
  },
  {
    label: "Create Proforma",
    hint: "Quotation / draft",
    to: "/admin/proforma-invoice",
    icon: ScrollText,
    soft: "bg-violet-50 text-violet-600",
  },
  {
    label: "Create Party",
    hint: "Add a customer",
    to: "/admin/clients",
    icon: UserPlus,
    soft: "bg-emerald-50 text-emerald-600",
  },
  {
    label: "Create Item",
    hint: "Add to inventory",
    to: "/admin/items",
    icon: PackagePlus,
    soft: "bg-orange-50 text-orange-600",
  },
  {
    label: "Create Team",
    hint: "Add a team member",
    to: "/admin/users",
    icon: Users,
    soft: "bg-sky-50 text-sky-600",
  },
];

const QuickActionCard = ({ action, onClick }) => {
  const Icon = action.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex w-full items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-200/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${action.soft} transition-transform duration-300 group-hover:scale-105`}
      >
        <Icon className="h-5 w-5" strokeWidth={2} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-800 transition-colors group-hover:text-indigo-600">
          {action.label}
        </p>

        <p className="mt-1 text-xs font-medium text-slate-400">{action.hint}</p>
      </div>

      <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-500" />
    </button>
  );
};

const StatCard = ({
  icon: Icon,
  label,
  value,
  color = "indigo",
  subtext = null,
  onClick,
}) => {
  const colorClasses = {
    indigo: "bg-indigo-50 text-indigo-600",
    blue: "bg-sky-50 text-sky-600",
    green: "bg-emerald-50 text-emerald-600",
    yellow: "bg-amber-50 text-amber-600",
    orange: "bg-orange-50 text-orange-600",
    purple: "bg-violet-50 text-violet-600",
    pink: "bg-pink-50 text-pink-600",
    teal: "bg-teal-50 text-teal-600",
    red: "bg-rose-50 text-rose-600",
  };

  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`group w-full rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm transition-all duration-300 ${
        onClick
          ? "cursor-pointer hover:-translate-y-1 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-200/50"
          : ""
      }`}
    >
      <div className="flex items-center gap-4">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${colorClasses[color]} transition-transform duration-300 ${
            onClick ? "group-hover:scale-105" : ""
          }`}
        >
          <Icon className="h-5 w-5" strokeWidth={2} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-slate-500">{label}</p>

          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-800">
            {value}
          </p>

          {subtext && (
            <p className="mt-1 text-xs font-medium text-slate-400">{subtext}</p>
          )}
        </div>

        {onClick && (
          <div className="text-slate-300 transition-all duration-200 group-hover:translate-x-1 group-hover:text-slate-500">
            <ArrowUpRight className="h-4 w-4" />
          </div>
        )}
      </div>
    </Wrapper>
  );
};

const RevenueCard = ({ title, amount, count, month, icon: Icon, theme }) => (
  <div
    className={`relative overflow-hidden rounded-2xl border ${theme.border} ${theme.bg} p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md`}
  >
    <div className="relative flex items-start justify-between">
      <div className="min-w-0">
        <p className={`text-sm font-medium ${theme.label}`}>{title}</p>

        <p className="mt-3 text-3xl font-bold tracking-tight text-slate-800">
          {amount}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${theme.badge}`}
          >
            {count} Bills
          </span>

          {month && (
            <span className="text-xs font-medium text-slate-500">{month}</span>
          )}
        </div>
      </div>

      <div className={`shrink-0 rounded-xl p-3 ${theme.iconBg}`}>
        <Icon className={`h-5 w-5 ${theme.icon}`} />
      </div>
    </div>
  </div>
);

const GrowthIndicator = ({ percentage, label }) => {
  const isPositive = percentage >= 0;
  const Icon = isPositive ? TrendingUp : TrendingDown;
  const color = isPositive ? "text-green-600" : "text-red-600";
  const bgColor = isPositive ? "bg-green-50" : "bg-red-50";

  return (
    <div className="flex items-center gap-2">
      <div className={`rounded-full p-1.5 ${bgColor}`}>
        <Icon className={`h-4 w-4 ${color}`} />
      </div>
      <span className={`text-sm font-semibold ${color}`}>
        {isPositive ? "+" : ""}
        {percentage}%
      </span>
      {label && <span className="text-xs text-gray-500">{label}</span>}
    </div>
  );
};

/* ------------------------------ Page ------------------------------ */
export const SuperAdminDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ["users"],
    queryFn: () => getUsers({ limit: 100 }),
  });

  const { data: clientsData, isLoading: clientsLoading } = useQuery({
    queryKey: ["clients"],
    queryFn: () => getClients({ limit: 100 }),
  });

  const { data: billsData, isLoading: billsLoading } = useQuery({
    queryKey: ["bills"],
    queryFn: () => getBills({ limit: 100 }),
  });

  const { data: billStatsData, isLoading: billStatsLoading } = useQuery({
    queryKey: ["billStats"],
    queryFn: getBillStats,
  });

  const { data: revenueData, isLoading: revenueLoading } = useQuery({
    queryKey: ["revenueStats"],
    queryFn: getRevenueStats,
  });

  const { isLoading: monthlyLoading } = useQuery({
    queryKey: ["revenueByMonth"],
    queryFn: () => getRevenueByMonth(6),
  });

  const { data: clientsWithoutBillsData } = useQuery({
    queryKey: ["clientsWithoutBills"],
    queryFn: getClientsWithoutBills,
  });

  const isLoading =
    usersLoading ||
    clientsLoading ||
    billsLoading ||
    billStatsLoading ||
    revenueLoading ||
    monthlyLoading;

  if (isLoading) {
    return (
      <Layout pageTitle="Dashboard">
        <div className="flex min-h-[60vh] items-center justify-center">
          <Spinner size="lg" />
        </div>
      </Layout>
    );
  }

  const approvedBills = billStatsData?.approved || 0;
  const pendingBills = billStatsData?.pending_approval || 0;
  const correctionBills = billStatsData?.correction || 0;

  const revenue = revenueData?.data || {};
  const growth = revenue.growth || {};
  const hasGrowth =
    growth.percentage !== undefined && growth.percentage !== null;

  const goCreate = (to) => navigate(to, { state: { openCreate: true } });

  return (
    <Layout pageTitle="Dashboard">
      <div className="space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <div className="text-xl font-bold tracking-tight text-slate-800 sm:text-2xl">
              {getGreeting()}
              {user?.name && (
                <span className="text-teal-700">
                  {`, ${user.name.split(" ")[0]}`}
                </span>
              )}
            </div>

            <div className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-400">
              <CalendarDays className="h-4 w-4 text-teal-600" />
              <span>{todayLabel()}</span>
            </div>
          </div>

          {hasGrowth && (
            <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-4 py-2.5 shadow-sm">
              <GrowthIndicator
                percentage={growth.percentage}
                label={growth.label}
              />
              <span className="text-xs text-gray-400">vs previous month</span>
            </div>
          )}
        </div>

        {/* Revenue cards */}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <RevenueCard
            title="Overall Total Revenue"
            amount={revenue.overall?.formatted || "0"}
            count={billsData?.total || 0}
            icon={DollarSign}
            theme={{
              bg: "bg-indigo-50/80",
              border: "border-indigo-100",
              label: "text-indigo-600",
              badge: "bg-white text-indigo-700 border border-indigo-100",
              iconBg: "bg-indigo-100",
              icon: "text-indigo-600",
            }}
          />

          <RevenueCard
            title={`${revenue.thisMonth?.month || "This Month"} Revenue`}
            amount={revenue.thisMonth?.formatted || "0"}
            count={revenue.thisMonth?.count || 0}
            month={revenue.thisMonth?.month}
            icon={Calendar}
            theme={{
              bg: "bg-emerald-50/80",
              border: "border-emerald-100",
              label: "text-emerald-700",
              badge: "bg-white text-emerald-700 border border-emerald-100",
              iconBg: "bg-emerald-100",
              icon: "text-emerald-600",
            }}
          />

          <RevenueCard
            title={`${revenue.previousMonth?.month || "Previous Month"} Revenue`}
            amount={revenue.previousMonth?.formatted || "0"}
            count={revenue.previousMonth?.count || 0}
            month={revenue.previousMonth?.month}
            icon={Calendar}
            theme={{
              bg: "bg-sky-50/80",
              border: "border-sky-100",
              label: "text-sky-700",
              badge: "bg-white text-sky-700 border border-sky-100",
              iconBg: "bg-sky-100",
              icon: "text-sky-600",
            }}
          />
        </div>

        {/* Quick actions */}
        <section>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {QUICK_ACTIONS.map((action) => (
              <QuickActionCard
                key={action.label}
                action={action}
                onClick={() => goCreate(action.to)}
              />
            ))}
          </div>
        </section>

        {/* Overview stats */}
        <section>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <StatCard
              icon={Users}
              label="Team Members"
              value={usersData?.total || 0}
              color="blue"
              onClick={() => navigate("/admin/users")}
            />
            <StatCard
              icon={LayoutDashboard}
              label="Total Parties"
              value={clientsData?.total || 0}
              color="indigo"
              onClick={() => navigate("/admin/clients")}
            />
            <StatCard
              icon={AlertTriangle}
              label="Parties Without Bills"
              value={
                clientsWithoutBillsData?.data?.summary?.clientsWithoutBills || 0
              }
              color="red"
              subtext={`${clientsWithoutBillsData?.data?.summary?.percentageWithoutBills || 0}% of total`}
              onClick={() => navigate("/admin/clients-without-bills")}
            />
            <StatCard
              icon={FileText}
              label="Total Bills"
              value={billsData?.total || 0}
              color="indigo"
              onClick={() => navigate("/admin/bills")}
            />
            <StatCard
              icon={CheckCircle}
              label="Approved Bills"
              value={approvedBills}
              color="green"
              onClick={() => navigate("/admin/bills")}
            />
            <StatCard
              icon={Clock}
              label="Pending Approval"
              value={pendingBills}
              color="yellow"
              onClick={() => navigate("/admin/bills")}
            />
            <StatCard
              icon={AlertCircle}
              label="Correction Bills"
              value={correctionBills}
              color="orange"
              onClick={() => navigate("/admin/bills")}
            />
          </div>
        </section>
      </div>
    </Layout>
  );
};
