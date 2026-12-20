"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Mail,
  PhoneCall,
  MapPin,
  Filter,
  ArrowDownWideNarrow,
  ClipboardList,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import {
  useHospitalRequestsAdmin,
  useUpdateRequestStatus,
} from "@/hooks/adminBloodRequest";

interface HospitalRequestRow {
  id: number;
  hospital_name?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  blood_group?: string | null;
  units_requested?: number | null;
  priority_level?: string | null;
  status?: string | null;
  created_at?: string | null;
}

const truncateWords = (text?: string | null, maxWords = 6) => {
  if (!text) return "N/A";
  const words = text.trim().split(/\s+/);
  return words.length > maxWords ? `${words.slice(0, maxWords).join(" ")}...` : text;
};

const getPriorityStyles = (priority?: string | null) => {
  switch (priority?.toLowerCase()) {
    case "high":
      return "bg-red-50 text-red-700 ring-red-200/80";
    case "medium":
      return "bg-amber-50 text-amber-700 ring-amber-200/80";
    case "low":
    default:
      return "bg-blue-50 text-blue-700 ring-blue-200/80";
  }
};

const RequestsSkeleton = () => (
  <div className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8 animate-pulse">
    <div className="space-y-2">
      <div className="h-8 w-64 rounded-lg bg-slate-200/80" />
      <div className="h-4 w-80 rounded-md bg-slate-200/60" />
    </div>
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-28 rounded-2xl border border-slate-200/70 bg-white" />
      ))}
    </div>
    <div className="h-14 rounded-2xl border border-slate-200/70 bg-white" />
    <div className="h-96 rounded-2xl border border-slate-200/70 bg-white" />
  </div>
);

const BloodRequest = () => {
  const { data, isLoading } = useHospitalRequestsAdmin();
  const updateStatus = useUpdateRequestStatus();

  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [unitSort, setUnitSort] = useState("default");

  const requests = useMemo(
    () => (data as HospitalRequestRow[]) || [],
    [data]
  );

  const stats = useMemo(() => {
    const total = requests.length;
    const pending = requests.filter(
      (r) => (r.status || "pending").toLowerCase() === "pending"
    ).length;
    const approved = requests.filter(
      (r) => (r.status || "").toLowerCase() === "approved"
    ).length;
    const highPriority = requests.filter(
      (r) =>
        (r.priority_level || "").toLowerCase() === "high" &&
        (r.status || "pending").toLowerCase() !== "approved"
    ).length;
    return { total, pending, approved, highPriority };
  }, [requests]);

  const filteredData = useMemo(() => {
    let processed = [...requests];

    if (priorityFilter !== "all") {
      processed = processed.filter(
        (req) => req.priority_level?.toLowerCase() === priorityFilter
      );
    }

    if (statusFilter !== "all") {
      processed = processed.filter(
        (req) => (req.status || "pending").toLowerCase() === statusFilter
      );
    }

    if (unitSort === "high-to-low") {
      processed.sort((a, b) => (b.units_requested || 0) - (a.units_requested || 0));
    }

    return processed;
  }, [requests, priorityFilter, statusFilter, unitSort]);

  if (isLoading) return <RequestsSkeleton />;

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Hospital Blood Requests
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Review, prioritize, and approve blood supply requests from partner hospitals.
        </p>
      </motion.div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Requests
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {stats.total}
            </p>
          </div>
          <div className="hidden sm:flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
            <ClipboardList className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pending
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {stats.pending}
            </p>
          </div>
          <div className="hidden sm:flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/70">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Urgent Open
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {stats.highPriority}
            </p>
          </div>
          <div className="hidden sm:flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-red-100">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Approved
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {stats.approved}
            </p>
          </div>
          <div className="hidden sm:flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex h-10 items-center rounded-xl border border-slate-200 bg-slate-50/70 px-3">
            <Filter className="mr-2 h-4 w-4 shrink-0 text-slate-400" />
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full cursor-pointer bg-transparent text-sm font-semibold text-slate-700 outline-none"
            >
              <option value="all">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
          </div>

          <div className="flex h-10 items-center rounded-xl border border-slate-200 bg-slate-50/70 px-3">
            <Filter className="mr-2 h-4 w-4 shrink-0 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full cursor-pointer bg-transparent text-sm font-semibold text-slate-700 outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
            </select>
          </div>

          <div className="flex h-10 items-center rounded-xl border border-slate-200 bg-slate-50/70 px-3">
            <ArrowDownWideNarrow className="mr-2 h-4 w-4 shrink-0 text-slate-400" />
            <select
              value={unitSort}
              onChange={(e) => setUnitSort(e.target.value)}
              className="w-full cursor-pointer bg-transparent text-sm font-semibold text-slate-700 outline-none"
            >
              <option value="default">Default Sort</option>
              <option value="high-to-low">Highest Units First</option>
            </select>
          </div>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
          Showing{" "}
          <span className="font-bold text-slate-900 tabular-nums">
            {filteredData.length}
          </span>{" "}
          of{" "}
          <span className="font-bold text-slate-900 tabular-nums">
            {requests.length}
          </span>
        </span>
      </div>

      {/* Empty State */}
      {filteredData.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <ClipboardList className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            No blood requests match your filters
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting your priority or status filters above.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {filteredData.map((req) => {
              const isApproved = (req.status || "").toLowerCase() === "approved";
              const isApproving =
                updateStatus.isPending && updateStatus.variables?.id === req.id;

              return (
                <div
                  key={req.id}
                  className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-bold text-slate-900">
                        {req.hospital_name || "Unknown Hospital"}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${getPriorityStyles(
                            req.priority_level
                          )}`}
                        >
                          {req.priority_level || "Normal"} Priority
                        </span>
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
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-center">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-sm font-extrabold text-red-700 ring-1 ring-red-100">
                        {req.blood_group}
                      </span>
                      <span className="mt-1 text-[11px] font-semibold text-slate-500">
                        {req.units_requested} units
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{req.email || "N/A"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <PhoneCall className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{req.phone || "N/A"}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="line-clamp-2">{req.address || "N/A"}</span>
                    </div>
                  </div>

                  {!isApproved ? (
                    <button
                      type="button"
                      onClick={() =>
                        updateStatus.mutate({ id: req.id, status: "approved" })
                      }
                      disabled={isApproving}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:from-red-700 hover:to-rose-700 disabled:opacity-60"
                    >
                      {isApproving && <Loader2 className="h-4 w-4 animate-spin" />}
                      {isApproving ? "Approving..." : "Approve Request"}
                    </button>
                  ) : (
                    <div className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200/70 bg-emerald-50/70 py-2.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Request Approved
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70">
                  <tr>
                    <th className="px-6 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Hospital
                    </th>
                    <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Contact
                    </th>
                    <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Address
                    </th>
                    <th className="px-4 py-3.5 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Group
                    </th>
                    <th className="px-4 py-3.5 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Units
                    </th>
                    <th className="px-4 py-3.5 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Priority
                    </th>
                    <th className="px-4 py-3.5 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Status
                    </th>
                    <th className="px-6 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredData.map((req) => {
                    const isApproved = (req.status || "").toLowerCase() === "approved";
                    const isApproving =
                      updateStatus.isPending && updateStatus.variables?.id === req.id;

                    return (
                      <tr
                        key={req.id}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-900">
                          {req.hospital_name || "Unknown Hospital"}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <div className="flex flex-col gap-1 text-xs">
                            <span className="flex items-center gap-1.5 font-medium text-slate-700">
                              <Mail className="h-3.5 w-3.5 text-slate-400" />
                              {req.email || "N/A"}
                            </span>
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <PhoneCall className="h-3.5 w-3.5 text-slate-400" />
                              {req.phone || "N/A"}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className="block max-w-[200px] text-xs text-slate-600"
                            title={req.address || undefined}
                          >
                            {truncateWords(req.address, 6)}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-center">
                          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-xs font-extrabold text-red-700 ring-1 ring-red-100">
                            {req.blood_group}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-center font-bold text-slate-900 tabular-nums">
                          {req.units_requested}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-center">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${getPriorityStyles(
                              req.priority_level
                            )}`}
                          >
                            {req.priority_level || "Normal"}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-center">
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

                        <td className="whitespace-nowrap px-6 py-4 text-right">
                          {!isApproved ? (
                            <button
                              type="button"
                              onClick={() =>
                                updateStatus.mutate({ id: req.id, status: "approved" })
                              }
                              disabled={isApproving}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-r from-red-600 to-rose-600 px-3.5 text-xs font-semibold text-white shadow-sm transition-all hover:from-red-700 hover:to-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {isApproving && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              )}
                              {isApproving ? "Approving..." : "Approve"}
                            </button>
                          ) : (
                            <span className="pr-2 text-xs font-medium text-slate-400">
                              Resolved
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default BloodRequest;
