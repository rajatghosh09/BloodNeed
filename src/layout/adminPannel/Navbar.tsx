"use client";

import { useSyncExternalStore } from "react";
import { useAuthStore } from "@/zustand/userAuth";
import { Calendar, ChevronRight, LoaderCircle, LogOut } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  "/admin/dashboard": {
    title: "Dashboard",
    subtitle: "Real-time overview",
  },
  "/admin/inventory": {
    title: "Inventory",
    subtitle: "Blood stock levels",
  },
  "/admin/donors": {
    title: "Donors",
    subtitle: "Registered donor network",
  },
  "/admin/bloodrequest": {
    title: "Blood Requests",
    subtitle: "Hospital supply requests",
  },
  "/admin/appointments": {
    title: "Appointments",
    subtitle: "Scheduled donations",
  },
  "/admin/contact": {
    title: "Contact Inbox",
    subtitle: "User & partner messages",
  },
};

const subscribe = () => () => {};

const Navbar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { loading, logout, user } = useAuthStore();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  const meta =
    Object.entries(PAGE_META).find(([route]) =>
      pathname?.startsWith(route)
    )?.[1] || {
      title: "Admin Console",
      subtitle: "BloodNeed platform",
    };

  const todayLabel = mounted
    ? new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(new Date())
    : "";

  const handleLogout = async () => {
    const res = await logout();
    if (res?.success) {
      toast.success(res.message);
      router.push("/");
    } else {
      toast.error(res?.message || "Logout failed");
    }
  };

  return (
    <header className="sticky top-0 z-30 h-16 w-full border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
      <div className="flex h-full items-center justify-between gap-4 px-4 pl-16 sm:px-6 md:pl-6 lg:px-8">
        {/* Left: Breadcrumb & Page Title */}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <span>Admin</span>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-slate-600">{meta.title}</span>
          </div>
          <p className="truncate text-sm font-bold text-slate-900 sm:text-base leading-tight">
            {meta.subtitle}
          </p>
        </div>

        {/* Right: Status, Date, Sign Out */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="hidden lg:inline-flex items-center gap-2 rounded-full border border-emerald-200/70 bg-emerald-50/80 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Live
          </div>

          {todayLabel && (
            <div className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-1.5 text-xs font-medium text-slate-600">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>{todayLabel}</span>
            </div>
          )}

          <div className="hidden md:block h-6 w-px bg-slate-200" />

          {mounted && user?.full_name && (
            <span className="hidden xl:inline text-sm text-slate-500">
              Hi,{" "}
              <span className="font-semibold text-slate-900">
                {user.full_name}
              </span>
            </span>
          )}

          <button
            type="button"
            onClick={handleLogout}
            disabled={loading}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
