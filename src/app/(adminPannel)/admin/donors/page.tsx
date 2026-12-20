"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Mail,
  Phone,
  Users,
  ArrowDownWideNarrow,
  Activity,
  Award,
  AlertCircle,
} from "lucide-react";
import { useAllAppointments } from "@/hooks/appointment";

interface AppointmentWithUser {
  id: string;
  user_id: string;
  register?: {
    name?: string;
    email?: string;
    phone?: string;
  };
}

interface DonorStat {
  user_id: string;
  name: string;
  email: string;
  phone: string;
  requestCount: number;
}

type SortOrder = "default" | "high-to-low" | "low-to-high";

const getInitials = (name: string) => {
  if (!name || name === "Unknown User") return "?";
  return name
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
};

const DonorsSkeleton = () => (
  <div className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8 animate-pulse">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-lg bg-slate-200/80" />
        <div className="h-4 w-72 rounded-md bg-slate-200/60" />
      </div>
      <div className="flex gap-3">
        <div className="h-10 w-64 rounded-xl bg-slate-200/70" />
        <div className="h-10 w-40 rounded-xl bg-slate-200/70" />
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

const Donors = () => {
  const { data: appointmentsData, isLoading, isError } = useAllAppointments();
  const [sortOrder, setSortOrder] = useState<SortOrder>("default");
  const [searchTerm, setSearchTerm] = useState("");

  const { allDonors, filteredDonors, totalRequests, repeatDonors } = useMemo(() => {
    const appointments = (appointmentsData as AppointmentWithUser[]) || [];
    const donorMap = new Map<string, DonorStat>();

    appointments.forEach((apt) => {
      if (!donorMap.has(apt.user_id)) {
        donorMap.set(apt.user_id, {
          user_id: apt.user_id,
          name: apt.register?.name || "Unknown User",
          email: apt.register?.email || "No email",
          phone: apt.register?.phone || "No phone",
          requestCount: 1,
        });
      } else {
        const existingDonor = donorMap.get(apt.user_id)!;
        existingDonor.requestCount += 1;
      }
    });

    const baseList = Array.from(donorMap.values());
    let processed = [...baseList];

    if (searchTerm.trim() !== "") {
      const lowerSearch = searchTerm.toLowerCase();
      processed = processed.filter(
        (donor) =>
          donor.name.toLowerCase().includes(lowerSearch) ||
          donor.email.toLowerCase().includes(lowerSearch) ||
          donor.phone.toLowerCase().includes(lowerSearch)
      );
    }

    if (sortOrder === "high-to-low") {
      processed.sort((a, b) => b.requestCount - a.requestCount);
    } else if (sortOrder === "low-to-high") {
      processed.sort((a, b) => a.requestCount - b.requestCount);
    }

    return {
      allDonors: baseList,
      filteredDonors: processed,
      totalRequests: appointments.length,
      repeatDonors: baseList.filter((d) => d.requestCount > 1).length,
    };
  }, [appointmentsData, sortOrder, searchTerm]);

  if (isLoading) return <DonorsSkeleton />;

  if (isError) {
    return (
      <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">
        <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-medium text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          Failed to load donors. Please try again later.
        </div>
      </div>
    );
  }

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
            Donor Directory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse registered donors and track their donation request history.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, email, phone..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm outline-none transition-all focus:border-red-300 focus:ring-4 focus:ring-red-500/10"
            />
          </div>

          <div className="relative flex h-10 items-center rounded-xl border border-slate-200 bg-white px-3 shadow-sm">
            <ArrowDownWideNarrow className="mr-2 h-4 w-4 shrink-0 text-slate-400" />
            <select
              id="sort"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className="w-full cursor-pointer bg-transparent pr-2 text-sm font-semibold text-slate-700 outline-none"
            >
              <option value="default">Sort: Default</option>
              <option value="high-to-low">Highest Requests</option>
              <option value="low-to-high">Lowest Requests</option>
            </select>
          </div>
        </div>
      </motion.div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Donors
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {allDonors.length}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Requests
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {totalRequests}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-red-100">
            <Activity className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Repeat Donors
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {repeatDonors}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
            <Award className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Content */}
      {filteredDonors.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Users className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            No donors found
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            We couldn&apos;t find any donors matching your current search query.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            <AnimatePresence>
              {filteredDonors.map((donor) => (
                <motion.div
                  key={donor.user_id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-red-50 to-rose-50 text-sm font-extrabold text-red-700 ring-1 ring-red-100">
                        {getInitials(donor.name)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-bold text-slate-900">
                          {donor.name}
                        </h3>
                        <p className="text-xs text-slate-400">
                          ID: {donor.user_id.split("-")[0]}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${
                        donor.requestCount > 2
                          ? "bg-red-50 text-red-700 ring-red-200/80"
                          : "bg-blue-50 text-blue-700 ring-blue-200/80"
                      }`}
                    >
                      {donor.requestCount}{" "}
                      {donor.requestCount === 1 ? "Request" : "Requests"}
                    </span>
                  </div>

                  <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <a
                      href={`mailto:${donor.email}`}
                      className="flex items-center gap-2 truncate hover:text-red-600"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{donor.email}</span>
                    </a>
                    <a
                      href={`tel:${donor.phone}`}
                      className="flex items-center gap-2 hover:text-red-600"
                    >
                      <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{donor.phone}</span>
                    </a>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:block">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <p className="text-sm font-bold text-slate-900">
                Showing{" "}
                <span className="tabular-nums">{filteredDonors.length}</span> of{" "}
                <span className="tabular-nums">{allDonors.length}</span> donors
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full whitespace-nowrap text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70">
                  <tr>
                    <th className="px-6 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Donor
                    </th>
                    <th className="px-6 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Email Address
                    </th>
                    <th className="px-6 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Phone Number
                    </th>
                    <th className="px-6 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Donation Requests
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDonors.map((donor) => (
                    <tr
                      key={donor.user_id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-red-50 to-rose-50 text-xs font-extrabold text-red-700 ring-1 ring-red-100">
                            {getInitials(donor.name)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">
                              {donor.name}
                            </p>
                            <p className="text-xs text-slate-400">
                              ID: {donor.user_id.split("-")[0]}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <a
                          href={`mailto:${donor.email}`}
                          className="inline-flex items-center gap-2 text-slate-600 transition-colors hover:text-red-600"
                        >
                          <Mail className="h-4 w-4 text-slate-400" />
                          <span>{donor.email}</span>
                        </a>
                      </td>
                      <td className="px-6 py-4">
                        <a
                          href={`tel:${donor.phone}`}
                          className="inline-flex items-center gap-2 text-slate-600 transition-colors hover:text-red-600"
                        >
                          <Phone className="h-4 w-4 text-slate-400" />
                          <span>{donor.phone}</span>
                        </a>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tabular-nums ring-1 ${
                            donor.requestCount > 2
                              ? "bg-red-50 text-red-700 ring-red-200/80"
                              : donor.requestCount > 1
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
                              : "bg-blue-50 text-blue-700 ring-blue-200/80"
                          }`}
                        >
                          {donor.requestCount}{" "}
                          {donor.requestCount === 1 ? "Request" : "Requests"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Donors;
