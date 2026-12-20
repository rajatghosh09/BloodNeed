"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Droplet,
  Users,
  CalendarDays,
  ClipboardList,
  Mail,
  Menu,
  X,
  LogOut,
  LoaderCircle,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/zustand/userAuth";
import { useHospitalRequestsAdmin } from "@/hooks/adminBloodRequest";
import { useAllAppointments } from "@/hooks/appointment";
import { useContacts } from "@/hooks/admin.contacts";

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  badgeTone?: "red" | "amber" | "slate";
}

const subscribe = () => () => {};

const Sidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const { user, loading, logout } = useAuthStore();

  const { data: requests } = useHospitalRequestsAdmin();
  const { data: appointments } = useAllAppointments();
  const { data: contacts } = useContacts();

  const pendingRequests =
    requests?.filter(
      (req: { status?: string | null }) =>
        (req.status || "pending").toLowerCase() === "pending"
    ).length || 0;

  const pendingAppointments =
    appointments?.filter((apt: { status?: string | null }) =>
      ["scheduled", "pending"].includes((apt.status || "").toLowerCase())
    ).length || 0;

  const contactCount = contacts?.length || 0;

  const navGroups: { label: string; items: NavItem[] }[] = [
    {
      label: "Overview",
      items: [
        {
          name: "Dashboard",
          href: "/admin/dashboard",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      label: "Operations",
      items: [
        {
          name: "Inventory",
          href: "/admin/inventory",
          icon: Droplet,
        },
        {
          name: "Blood Requests",
          href: "/admin/bloodrequest",
          icon: ClipboardList,
          badge: pendingRequests,
          badgeTone: "red",
        },
        {
          name: "Appointments",
          href: "/admin/appointments",
          icon: CalendarDays,
          badge: pendingAppointments,
          badgeTone: "amber",
        },
      ],
    },
    {
      label: "Network",
      items: [
        {
          name: "Donors",
          href: "/admin/donors",
          icon: Users,
        },
        {
          name: "Contact",
          href: "/admin/contact",
          icon: Mail,
          badge: contactCount,
          badgeTone: "slate",
        },
      ],
    },
  ];

  const closeSidebar = () => setIsOpen(false);

  const handleLogout = async () => {
    const res = await logout();
    if (res?.success) {
      toast.success(res.message);
      router.push("/");
    } else {
      toast.error(res?.message || "Logout failed");
    }
  };

  const badgeStyles: Record<NonNullable<NavItem["badgeTone"]>, string> = {
    red: "bg-red-100 text-red-700",
    amber: "bg-amber-100 text-amber-700",
    slate: "bg-slate-100 text-slate-600",
  };

  const activeBadgeStyles = "bg-white/20 text-white";

  const adminName = mounted && user?.full_name ? user.full_name : "Admin";
  const adminInitials = adminName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      {/* Mobile Menu Trigger (aligned with h-16 topbar) */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close menu" : "Open menu"}
        className="md:hidden fixed top-3 left-4 z-50 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm transition-opacity"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 flex h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        } md:translate-x-0`}
      >
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5 pl-16 md:pl-5">
          <Link
            href="/admin/dashboard"
            onClick={closeSidebar}
            className="flex items-center gap-2.5 group"
          >
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-red-50 to-rose-50 ring-1 ring-red-100 transition-transform duration-200 group-hover:scale-105">
              <Image
                src="/donor-sync-icon-rounder.svg"
                alt="BloodNeed"
                width={26}
                height={26}
                className="rounded-md"
                priority
              />
            </div>
            <div className="flex flex-col leading-none">
              <span className="bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-lg font-extrabold tracking-tight text-transparent">
                BloodNeed
              </span>
              <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Admin Console
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    pathname === item.href ||
                    pathname?.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={closeSidebar}
                      className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                        isActive
                          ? "bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-sm shadow-red-600/20"
                          : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                            isActive
                              ? "text-white"
                              : "text-slate-400 group-hover:text-red-600"
                          }`}
                        />
                        <span className="truncate">{item.name}</span>
                      </span>

                      {typeof item.badge === "number" && item.badge > 0 && (
                        <span
                          className={`ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                            isActive
                              ? activeBadgeStyles
                              : badgeStyles[item.badgeTone || "slate"]
                          }`}
                        >
                          {item.badge > 99 ? "99+" : item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer Section */}
        <div className="border-t border-slate-100 p-3 space-y-2">
          <Link
            href="/"
            className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100/80 hover:text-slate-900"
          >
            <span>View public site</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
          </Link>

          <div className="flex items-center gap-2.5 rounded-xl bg-slate-50/90 p-2.5 ring-1 ring-slate-200/60">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-red-600 to-rose-500 text-xs font-bold text-white shadow-sm">
              {adminInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900 leading-tight">
                {adminName}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                Administrator
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loading}
              title="Sign out"
              aria-label="Sign out"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
            >
              {loading ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
