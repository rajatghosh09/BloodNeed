"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import {
  Droplet,
  AlertTriangle,
  Users,
  Building2,
  ClipboardList,
  ArrowUpRight,
  ArrowRight,
  Plus,
  Mail,
  CheckCircle2,
  Clock,
  CalendarDays,
} from "lucide-react";
import { supabase } from "@/lib/supabaseclient";
import { useAuthStore } from "@/zustand/userAuth";
import { useBloodInventory } from "@/hooks/admin.inventory";
import { useHospitalRequestsAdmin } from "@/hooks/adminBloodRequest";
import { useAllAppointments } from "@/hooks/appointment";
import { useContacts } from "@/hooks/admin.contacts";

interface InventoryRow {
  id: string;
  blood_group: string;
  units_available: number;
  last_updated?: string;
}

interface DonorRow {
  id: string;
  full_name?: string | null;
  email?: string | null;
  phone?: string | null;
  blood_group?: string | null;
  created_at?: string | null;
}

interface HospitalRow {
  id: string;
  hospital_name?: string | null;
  full_name?: string | null;
  email?: string | null;
  created_at?: string | null;
}

interface BloodRequestRow {
  id: number | string;
  hospital_name?: string | null;
  blood_group?: string | null;
  units_requested?: number | null;
  priority_level?: string | null;
  status?: string | null;
  created_at?: string | null;
}

interface AppointmentRow {
  id: string;
  status?: string | null;
  donation_date?: string | null;
}

interface ContactRow {
  id: string;
  name?: string | null;
  email?: string | null;
  topic?: string | null;
  message?: string | null;
  created_at?: string | null;
}

const ALL_BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const DONUT_COLORS = [
  "#E11D48",
  "#F43F5E",
  "#FB7185",
  "#F97316",
  "#0EA5E9",
  "#3B82F6",
  "#10B981",
  "#6366F1",
];

const TOPIC_STYLES: Record<string, { label: string; className: string }> = {
  request: { label: "Urgent", className: "bg-red-50 text-red-700 ring-red-200/70" },
  donation: { label: "Donation", className: "bg-blue-50 text-blue-700 ring-blue-200/70" },
  partnership: { label: "Partnership", className: "bg-emerald-50 text-emerald-700 ring-emerald-200/70" },
  general: { label: "General", className: "bg-slate-100 text-slate-600 ring-slate-200/70" },
};

const formatRelativeDate = (dateString?: string | null) => {
  if (!dateString) return "Recently";
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
};

interface InventoryTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; payload: { blood: string; units: number } }>;
}

const InventoryTooltip = ({ active, payload }: InventoryTooltipProps) => {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  const isLow = item.units <= 2;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg shadow-slate-900/5">
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-bold text-slate-900">{item.blood}</span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            isLow ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {item.units === 0 ? "Empty" : isLow ? "Low" : "Healthy"}
        </span>
      </div>
      <p className="mt-1 text-xs font-medium text-slate-500">
        <span className="font-bold text-slate-900">{item.units}</span> units available
      </p>
    </div>
  );
};

interface DonutTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; payload: { pct: number } }>;
}

const DonutTooltip = ({ active, payload }: DonutTooltipProps) => {
  if (!active || !payload?.length) return null;
  const entry = payload[0];
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-lg shadow-slate-900/5">
      <p className="text-xs font-bold text-slate-900">
        Group {entry.name}
      </p>
      <p className="text-xs text-slate-500">
        <span className="font-semibold text-slate-900">{entry.value}</span> donors ({entry.payload.pct}%)
      </p>
    </div>
  );
};

const DashboardSkeleton = () => (
  <div className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8 animate-pulse">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-lg bg-slate-200/80" />
        <div className="h-4 w-80 rounded-md bg-slate-200/60" />
      </div>
      <div className="flex gap-2.5">
        <div className="h-10 w-36 rounded-xl bg-slate-200/70" />
        <div className="h-10 w-36 rounded-xl bg-slate-200/70" />
      </div>
    </div>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-32 rounded-2xl border border-slate-200/70 bg-white p-5" />
      ))}
    </div>

    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      <div className="h-[400px] rounded-2xl border border-slate-200/70 bg-white xl:col-span-8" />
      <div className="h-[400px] rounded-2xl border border-slate-200/70 bg-white xl:col-span-4" />
    </div>

    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      <div className="h-72 rounded-2xl border border-slate-200/70 bg-white xl:col-span-7" />
      <div className="h-72 rounded-2xl border border-slate-200/70 bg-white xl:col-span-5" />
    </div>
  </div>
);

const getPriorityBadge = (priority?: string | null) => {
  switch (priority?.toLowerCase()) {
    case "high":
      return "bg-red-50 text-red-700 ring-red-200/80";
    case "medium":
      return "bg-amber-50 text-amber-700 ring-amber-200/80";
    default:
      return "bg-blue-50 text-blue-700 ring-blue-200/80";
  }
};

const getInitials = (name?: string | null, fallback = "U") => {
  if (!name) return fallback;
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const subscribe = () => () => {};

const Dashboard = () => {
  const { user } = useAuthStore();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  const { data: inventoryData, isLoading: isInventoryLoading } = useBloodInventory();
  const { data: requestsData, isLoading: isRequestsLoading } = useHospitalRequestsAdmin();
  const { data: appointmentsData } = useAllAppointments();
  const { data: contactsData } = useContacts();

  const { data: donorsData, isLoading: isDonorsLoading } = useQuery({
    queryKey: ["admin-donors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("register")
        .select("*")
        .eq("role", "user")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as DonorRow[];
    },
  });

  const { data: hospitalsData, isLoading: isHospitalsLoading } = useQuery({
    queryKey: ["admin-hospitals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("register")
        .select("*")
        .eq("role", "hospital")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as HospitalRow[];
    },
  });

  const inventory = useMemo(() => (inventoryData as InventoryRow[]) || [], [inventoryData]);
  const donors = useMemo(() => donorsData || [], [donorsData]);
  const hospitals = useMemo(() => hospitalsData || [], [hospitalsData]);
  const requests = useMemo(() => (requestsData as BloodRequestRow[]) || [], [requestsData]);
  const appointments = useMemo(() => (appointmentsData as AppointmentRow[]) || [], [appointmentsData]);
  const contacts = useMemo(() => (contactsData as ContactRow[]) || [], [contactsData]);

  // Normalized 8 blood groups for complete bar chart & status pills
  const inventoryChartData = useMemo(
    () =>
      ALL_BLOOD_GROUPS.map((bg) => {
        const match = inventory.find((item) => item.blood_group === bg);
        return {
          blood: bg,
          units: Number(match?.units_available || 0),
        };
      }),
    [inventory]
  );

  const totalUnits = inventoryChartData.reduce((acc, item) => acc + item.units, 0);
  const stockedGroups = inventoryChartData.filter((item) => item.units > 0).length;
  const lowStockItems = inventoryChartData.filter((item) => item.units <= 2);
  const lowStockLabel =
    lowStockItems.length === 0
      ? "All groups healthy"
      : lowStockItems
          .slice(0, 3)
          .map((item) => item.blood)
          .join(", ") + (lowStockItems.length > 3 ? ` +${lowStockItems.length - 3}` : "");

  const pendingRequests = requests.filter(
    (req) => (req.status || "pending").toLowerCase() === "pending"
  );
  const pendingAppointmentsCount = appointments.filter((apt) =>
    ["scheduled", "pending"].includes((apt.status || "").toLowerCase())
  ).length;

  const donorChartData = useMemo(() => {
    const counts = ALL_BLOOD_GROUPS.map((bg, index) => ({
      name: bg,
      value: donors.filter((d) => d.blood_group === bg).length,
      color: DONUT_COLORS[index % DONUT_COLORS.length],
    })).filter((entry) => entry.value > 0);

    const total = counts.reduce((acc, c) => acc + c.value, 0) || 1;
    return counts.map((c) => ({
      ...c,
      pct: Math.round((c.value / total) * 100),
    }));
  }, [donors]);

  const recentRequests = requests.slice(0, 5);
  const recentContacts = contacts.slice(0, 4);
  const newestDonors = donors.slice(0, 5);
  const partnerHospitals = hospitals.slice(0, 5);

  if (isInventoryLoading || isDonorsLoading || isHospitalsLoading || isRequestsLoading) {
    return <DashboardSkeleton />;
  }

  const adminName = mounted && user?.full_name ? user.full_name : "Admin";

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header / Greeting Row */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
      >
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Welcome back, {adminName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor blood stock, incoming hospital requests, donors, and messages at a glance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/bloodrequest"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50"
          >
            <ClipboardList className="h-4 w-4 text-slate-500" />
            Review Requests
            {pendingRequests.length > 0 && (
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700 tabular-nums">
                {pendingRequests.length}
              </span>
            )}
          </Link>

          <Link
            href="/admin/inventory"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-4 text-sm font-semibold text-white shadow-sm shadow-red-600/20 transition-all hover:from-red-700 hover:to-rose-700 hover:shadow-md hover:shadow-red-600/25"
          >
            <Plus className="h-4 w-4" />
            Update Inventory
          </Link>
        </div>
      </motion.div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Total Blood Units */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.04 }}
          className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:-translate-y-0.5 hover:border-slate-300/80 hover:shadow-md hover:shadow-slate-900/5"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Blood Units
              </p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                {totalUnits}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-red-100 transition-transform group-hover:scale-105">
              <Droplet className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-500">
              {stockedGroups}/8 blood groups stocked
            </span>
            <Link
              href="/admin/inventory"
              className="inline-flex items-center gap-0.5 font-semibold text-red-600 hover:underline"
            >
              Manage <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-red-500 to-rose-500 transition-all duration-500"
              style={{ width: `${Math.round((stockedGroups / 8) * 100)}%` }}
            />
          </div>
        </motion.div>

        {/* Low Stock Alerts */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.08 }}
          className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:-translate-y-0.5 hover:border-slate-300/80 hover:shadow-md hover:shadow-slate-900/5"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Low Stock Alerts
              </p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                {lowStockItems.length}
              </p>
            </div>
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 transition-transform group-hover:scale-105 ${
                lowStockItems.length > 0
                  ? "bg-amber-50 text-amber-600 ring-amber-200/70"
                  : "bg-emerald-50 text-emerald-600 ring-emerald-200/70"
              }`}
            >
              {lowStockItems.length > 0 ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <CheckCircle2 className="h-5 w-5" />
              )}
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs">
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 font-semibold ${
                lowStockItems.length > 0
                  ? "bg-amber-50 text-amber-700"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {lowStockItems.length > 0 ? "Needs restock" : "Healthy"}
            </span>
            <span className="truncate font-medium text-slate-500">
              {lowStockLabel}
            </span>
          </div>
        </motion.div>

        {/* Registered Donors */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.12 }}
          className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:-translate-y-0.5 hover:border-slate-300/80 hover:shadow-md hover:shadow-slate-900/5"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Registered Donors
              </p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                {donors.length}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100 transition-transform group-hover:scale-105">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-500">
              {hospitals.length} partner hospitals
            </span>
            <Link
              href="/admin/donors"
              className="inline-flex items-center gap-0.5 font-semibold text-blue-600 hover:underline"
            >
              View <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.div>

        {/* Pending Requests */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.16 }}
          className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:-translate-y-0.5 hover:border-slate-300/80 hover:shadow-md hover:shadow-slate-900/5"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Pending Requests
              </p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                {pendingRequests.length}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100 transition-transform group-hover:scale-105">
              <ClipboardList className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 font-medium text-slate-500">
              <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
              {pendingAppointmentsCount} pending appointments
            </span>
            <Link
              href="/admin/appointments"
              className="inline-flex items-center gap-0.5 font-semibold text-violet-600 hover:underline"
            >
              Open <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.div>
      </div>

      {/* Primary Analytics Bento Row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Blood Inventory Analytics (8 cols) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.18 }}
          className="flex flex-col rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] xl:col-span-8"
        >
          <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Blood Inventory Levels
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Available units per blood group (groups at 2 units or below are flagged).
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                Healthy
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-red-500" />
                Low (≤2)
              </span>
            </div>
          </div>

          <div className="h-[270px] w-full px-4 pt-6 sm:px-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={inventoryChartData}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="blood"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#475569", fontSize: 12, fontWeight: 600 }}
                  dy={8}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#94A3B8", fontSize: 12, fontWeight: 500 }}
                />
                <Tooltip
                  cursor={{ fill: "#F8FAFC", radius: 8 }}
                  content={<InventoryTooltip />}
                />
                <Bar dataKey="units" radius={[8, 8, 2, 2]} maxBarSize={42}>
                  {inventoryChartData.map((entry) => (
                    <Cell
                      key={entry.blood}
                      fill={entry.units <= 2 ? "#EF4444" : "#10B981"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Compact Blood Group Status Strip */}
          <div className="mt-4 grid grid-cols-4 gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-4 sm:grid-cols-8 sm:px-6 rounded-b-2xl">
            {inventoryChartData.map((item) => {
              const isLow = item.units <= 2;
              return (
                <div
                  key={item.blood}
                  className={`flex flex-col items-center rounded-xl border px-2 py-2 transition-colors ${
                    isLow
                      ? "border-red-200/80 bg-red-50/70"
                      : "border-slate-200/80 bg-white"
                  }`}
                >
                  <span
                    className={`text-[11px] font-bold ${
                      isLow ? "text-red-700" : "text-slate-600"
                    }`}
                  >
                    {item.blood}
                  </span>
                  <span
                    className={`mt-0.5 text-sm font-extrabold tabular-nums ${
                      isLow ? "text-red-600" : "text-slate-900"
                    }`}
                  >
                    {item.units}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Donor Distribution Donut (4 cols) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.22 }}
          className="flex flex-col rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] xl:col-span-4"
        >
          <div className="border-b border-slate-100 px-6 py-5">
            <h2 className="text-base font-bold text-slate-900">
              Donor Distribution
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Share of registered donors by blood group.
            </p>
          </div>

          <div className="flex flex-1 flex-col justify-between p-5">
            {donorChartData.length > 0 ? (
              <>
                <div className="relative h-[210px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donorChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={86}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                      >
                        {donorChartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<DonutTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>

                  {/* Centered Metric */}
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                      {donors.length}
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Donors
                    </span>
                  </div>
                </div>

                {/* Custom Legend Grid */}
                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-100 pt-4">
                  {donorChartData.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="flex items-center gap-2 font-semibold text-slate-700">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="font-medium text-slate-500 tabular-nums">
                        {item.value}{" "}
                        <span className="text-slate-400">({item.pct}%)</span>
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                <Users className="h-10 w-10 text-slate-200" />
                <p className="mt-2 text-sm font-semibold text-slate-600">
                  No donor data yet
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Registered donors will appear here.
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Operations Row: Recent Blood Requests & Inbox Messages */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Recent Blood Requests (7 cols) */}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] xl:col-span-7 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <ClipboardList className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Recent Blood Requests
                </h2>
                <p className="text-xs text-slate-500">
                  Latest requests from partner hospitals
                </p>
              </div>
            </div>
            <Link
              href="/admin/bloodrequest"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentRequests.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3">Hospital</th>
                    <th className="px-4 py-3 text-center">Group</th>
                    <th className="px-4 py-3 text-center">Units</th>
                    <th className="px-4 py-3 text-center">Priority</th>
                    <th className="px-6 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentRequests.map((req) => {
                    const isApproved = (req.status || "").toLowerCase() === "approved";
                    return (
                      <tr
                        key={req.id}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-6 py-3.5 font-semibold text-slate-900 max-w-[200px] truncate">
                          {req.hospital_name || "Unknown Hospital"}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span className="inline-flex h-7 min-w-[36px] items-center justify-center rounded-lg bg-red-50 px-2 text-xs font-bold text-red-700 ring-1 ring-red-100">
                            {req.blood_group || "N/A"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center font-semibold text-slate-700 tabular-nums">
                          {req.units_requested ?? 0}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${getPriorityBadge(
                              req.priority_level
                            )}`}
                          >
                            {req.priority_level || "Normal"}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${
                              isApproved
                                ? "bg-emerald-50 text-emerald-700 ring-emerald-200/70"
                                : "bg-amber-50 text-amber-700 ring-amber-200/70"
                            }`}
                          >
                            {isApproved ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            {req.status || "Pending"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ClipboardList className="h-10 w-10 text-slate-200" />
              <p className="mt-2 text-sm font-semibold text-slate-600">
                No blood requests yet
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                Incoming hospital requests will appear here.
              </p>
            </div>
          )}
        </div>

        {/* Recent Contact Messages (5 cols) */}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] xl:col-span-5 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <Mail className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Recent Messages
                </h2>
                <p className="text-xs text-slate-500">
                  {contacts.length} total inbox messages
                </p>
              </div>
            </div>
            <Link
              href="/admin/contact"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
            >
              Open Inbox <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-slate-100">
            {recentContacts.length > 0 ? (
              recentContacts.map((msg) => {
                const topic =
                  TOPIC_STYLES[(msg.topic || "").toLowerCase()] ||
                  TOPIC_STYLES.general;
                return (
                  <Link
                    key={msg.id}
                    href="/admin/contact"
                    className="flex items-start gap-3 px-6 py-3.5 transition-colors hover:bg-slate-50/80"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                      {getInitials(msg.name, "M")}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {msg.name || "Anonymous"}
                        </p>
                        <span className="shrink-0 text-[11px] font-medium text-slate-400">
                          {formatRelativeDate(msg.created_at)}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                        {msg.message || "No message content"}
                      </p>
                    </div>
                    <span
                      className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${topic.className}`}
                    >
                      {topic.label}
                    </span>
                  </Link>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Mail className="h-10 w-10 text-slate-200" />
                <p className="mt-2 text-sm font-semibold text-slate-600">
                  Inbox is clear
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  New contact messages will show up here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Network Row: Newest Donors & Partner Hospitals */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Newest Donors */}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Users className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900">Newest Donors</h2>
            </div>
            <Link
              href="/admin/donors"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {newestDonors.map((donor) => (
              <div
                key={donor.id}
                className="flex items-center justify-between px-6 py-3.5 transition-colors hover:bg-slate-50/70"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700 ring-1 ring-blue-100">
                    {getInitials(donor.full_name, "D")}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {donor.full_name || "Unnamed Donor"}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {donor.phone || donor.email || "No contact info"}
                    </p>
                  </div>
                </div>
                <span className="ml-3 shrink-0 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 ring-1 ring-red-100">
                  {donor.blood_group || "N/A"}
                </span>
              </div>
            ))}
            {newestDonors.length === 0 && (
              <p className="py-10 text-center text-sm text-slate-500">
                No donors found.
              </p>
            )}
          </div>
        </div>

        {/* Partner Hospitals */}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <Building2 className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900">Partner Hospitals</h2>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
              {hospitals.length} total
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {partnerHospitals.map((hospital) => (
              <div
                key={hospital.id}
                className="flex items-center justify-between px-6 py-3.5 transition-colors hover:bg-slate-50/70"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {hospital.hospital_name || hospital.full_name || "Hospital"}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {hospital.email || "No email"}
                    </p>
                  </div>
                </div>
                <span className="ml-3 shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                  <CheckCircle2 className="h-3 w-3" />
                  Verified
                </span>
              </div>
            ))}
            {partnerHospitals.length === 0 && (
              <p className="py-10 text-center text-sm text-slate-500">
                No hospitals found.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
