"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  X,
  Mail,
  Phone,
  Calendar as CalendarIcon,
  Clock,
  User,
  AlertCircle,
  Activity,
  Search,
  Filter,
  Loader2,
} from "lucide-react";
import { useAllAppointments, UpdateAppointmentStatus } from "@/hooks/appointment";

interface AppointmentRow {
  id: string;
  status: string;
  donation_date: string;
  register?: {
    name?: string;
    email?: string;
    phone?: string;
  };
}

const getInitials = (name?: string) => {
  if (!name || name === "Unknown Donor") return "";
  return name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const isDateExpired = (dateString: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const aptDate = new Date(dateString);
  aptDate.setHours(0, 0, 0, 0);
  return aptDate < today;
};

const formatDate = (dateString: string) =>
  new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const AppointmentsSkeleton = () => (
  <div className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8 animate-pulse">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-lg bg-slate-200/80" />
        <div className="h-4 w-72 rounded-md bg-slate-200/60" />
      </div>
      <div className="flex gap-3">
        <div className="h-10 w-64 rounded-xl bg-slate-200/70" />
        <div className="h-10 w-36 rounded-xl bg-slate-200/70" />
      </div>
    </div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-28 rounded-2xl border border-slate-200/70 bg-white" />
      ))}
    </div>
    <div className="h-96 rounded-2xl border border-slate-200/70 bg-white" />
  </div>
);

const AdminAppointments = () => {
  const { data: appointmentsData, isLoading, isError } = useAllAppointments();
  const updateStatusMutation = UpdateAppointmentStatus();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const appointments = useMemo(
    () => (appointmentsData as AppointmentRow[]) || [],
    [appointmentsData]
  );

  const filteredAppointments = useMemo(() => {
    return appointments.filter((apt) => {
      const donorName = apt.register?.name || "Unknown Donor";
      const donorEmail = apt.register?.email || "";
      const donorPhone = apt.register?.phone || "";
      const q = searchTerm.toLowerCase();

      const matchesSearch =
        donorName.toLowerCase().includes(q) ||
        donorEmail.toLowerCase().includes(q) ||
        donorPhone.toLowerCase().includes(q) ||
        apt.id.toString().toLowerCase().includes(q);

      const matchesStatus = statusFilter === "all" || apt.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [appointments, searchTerm, statusFilter]);

  if (isLoading) return <AppointmentsSkeleton />;

  if (isError) {
    return (
      <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 p-10 text-center text-red-700">
          <AlertCircle className="mb-3 h-9 w-9 text-red-500" />
          <h3 className="text-base font-bold">Failed to load appointments</h3>
          <p className="mt-1 text-sm">
            Please check your connection and try again.
          </p>
        </div>
      </div>
    );
  }

  const totalRequests = appointments.length;
  const pendingRequests = appointments.filter((a) => a.status === "scheduled").length;
  const approvedRequests = appointments.filter((a) => a.status === "approved").length;

  const getStatusBadge = (status: string, isPastDate: boolean) => {
    if (status === "scheduled" && isPastDate) {
      return {
        label: "Expired",
        className: "bg-slate-100 text-slate-600 ring-slate-200/80",
        dot: "bg-slate-400",
      };
    }
    switch (status) {
      case "approved":
        return {
          label: "Approved",
          className: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
          dot: "bg-emerald-500",
        };
      case "rejected":
        return {
          label: "Rejected",
          className: "bg-red-50 text-red-700 ring-red-200/80",
          dot: "bg-red-500",
        };
      default:
        return {
          label: "Pending",
          className: "bg-amber-50 text-amber-700 ring-amber-200/80",
          dot: "bg-amber-500 animate-pulse",
        };
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header & Controls */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
      >
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Donation Appointments
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review scheduled donor appointments and approve or reject requests.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search donor or contact..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm outline-none transition-all focus:border-red-300 focus:ring-4 focus:ring-red-500/10"
            />
          </div>

          <div className="flex h-10 items-center rounded-xl border border-slate-200 bg-white px-3 shadow-sm">
            <Filter className="mr-2 h-4 w-4 shrink-0 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full cursor-pointer bg-transparent text-sm font-semibold text-slate-700 outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="scheduled">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </motion.div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Appointments
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {totalRequests}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
            <Activity className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pending Review
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {pendingRequests}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/70">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Approved Donations
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {approvedRequests}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
            <Check className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Content */}
      {filteredAppointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <CalendarIcon className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            No appointments found
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            We couldn&apos;t find any appointments matching your filter or search query.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            <AnimatePresence>
              {filteredAppointments.map((apt) => {
                const isPastDate = isDateExpired(apt.donation_date);
                const badge = getStatusBadge(apt.status, isPastDate);
                const initials = getInitials(apt.register?.name);
                const isUpdatingRow =
                  updateStatusMutation.isPending &&
                  updateStatusMutation.variables?.id === apt.id;

                return (
                  <motion.div
                    key={apt.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="space-y-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-xs font-extrabold text-red-700 ring-1 ring-red-100">
                          {initials || <User className="h-4 w-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-900">
                            {apt.register?.name || "Unknown Donor"}
                          </p>
                          <p className="truncate text-xs text-slate-400">
                            ID: {apt.id.toString().split("-")[0]}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${badge.className}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                        {badge.label}
                      </span>
                    </div>

                    <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">{apt.register?.email || "N/A"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{apt.register?.phone || "N/A"}</span>
                      </div>
                      <div className="flex items-center gap-2 pt-0.5">
                        <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-red-500" />
                        <span
                          className={`font-semibold ${
                            isPastDate ? "text-slate-400 line-through" : "text-slate-900"
                          }`}
                        >
                          {formatDate(apt.donation_date)}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={apt.status === "approved" || isUpdatingRow || isPastDate}
                        onClick={() =>
                          updateStatusMutation.mutate({ id: apt.id, status: "approved" })
                        }
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isUpdatingRow &&
                        updateStatusMutation.variables?.status === "approved" ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={apt.status === "rejected" || isUpdatingRow || isPastDate}
                        onClick={() =>
                          updateStatusMutation.mutate({ id: apt.id, status: "rejected" })
                        }
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isUpdatingRow &&
                        updateStatusMutation.variables?.status === "rejected" ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <X className="h-3.5 w-3.5" />
                        )}
                        Reject
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse whitespace-nowrap text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70">
                  <tr>
                    <th className="px-6 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Donor
                    </th>
                    <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Contact
                    </th>
                    <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Scheduled Date
                    </th>
                    <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Status
                    </th>
                    <th className="px-6 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAppointments.map((apt) => {
                    const isPastDate = isDateExpired(apt.donation_date);
                    const badge = getStatusBadge(apt.status, isPastDate);
                    const initials = getInitials(apt.register?.name);
                    const isUpdatingRow =
                      updateStatusMutation.isPending &&
                      updateStatusMutation.variables?.id === apt.id;

                    return (
                      <tr
                        key={apt.id}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-xs font-extrabold text-red-700 ring-1 ring-red-100">
                              {initials || <User className="h-4 w-4" />}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900">
                                {apt.register?.name || "Unknown Donor"}
                              </p>
                              <p className="text-xs text-slate-400">
                                ID: {apt.id.toString().split("-")[0]}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex flex-col gap-1 text-xs">
                            <a
                              href={`mailto:${apt.register?.email}`}
                              className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-red-600"
                            >
                              <Mail className="h-3.5 w-3.5 text-slate-400" />
                              {apt.register?.email || "N/A"}
                            </a>
                            <a
                              href={`tel:${apt.register?.phone}`}
                              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-red-600"
                            >
                              <Phone className="h-3.5 w-3.5 text-slate-400" />
                              {apt.register?.phone || "N/A"}
                            </a>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                                isPastDate
                                  ? "bg-slate-100 text-slate-400"
                                  : "bg-red-50 text-red-600"
                              }`}
                            >
                              <CalendarIcon className="h-4 w-4" />
                            </div>
                            <div>
                              <p
                                className={`text-sm font-semibold ${
                                  isPastDate
                                    ? "text-slate-400 line-through"
                                    : "text-slate-900"
                                }`}
                              >
                                {formatDate(apt.donation_date)}
                              </p>
                              {isPastDate && (
                                <span className="text-[10px] font-bold uppercase tracking-wider text-red-500">
                                  Past date
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${badge.className}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                            {badge.label}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={
                                apt.status === "approved" || isUpdatingRow || isPastDate
                              }
                              onClick={() =>
                                updateStatusMutation.mutate({
                                  id: apt.id,
                                  status: "approved",
                                })
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-200 bg-white px-3 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {isUpdatingRow &&
                              updateStatusMutation.variables?.status === "approved" ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              )}
                              Approve
                            </button>

                            <button
                              type="button"
                              disabled={
                                apt.status === "rejected" || isUpdatingRow || isPastDate
                              }
                              onClick={() =>
                                updateStatusMutation.mutate({
                                  id: apt.id,
                                  status: "rejected",
                                })
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {isUpdatingRow &&
                              updateStatusMutation.variables?.status === "rejected" ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <X className="h-3.5 w-3.5" />
                              )}
                              Reject
                            </button>
                          </div>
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

export default AdminAppointments;
