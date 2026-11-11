"use client";

import { useState } from "react";
import AppointmentForm from "@/components/userdashboard/AppointmentForm";
import { useAuthStore } from "@/zustand/userAuth";
import { useAppointments } from "@/hooks/appointment"; 

import {
  Droplet,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  Bell,
  X,
  User,
  ClipboardClock,
  AlertCircle,
  HeartPulse
} from "lucide-react";

const UserDashboard = () => {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const user = useAuthStore((state) => state.user);
  
  // FETCH THE USER'S APPOINTMENTS
  const { data: appointments } = useAppointments(user ? (user as any).auth_id : "");

  if (!user) return null;

  // FIND ANY REJECTED APPOINTMENTS
  const rejectedAppointments = appointments?.filter((apt: any) => apt.status === "rejected") || [];
  // useAppointments is ordered by created_at, so the first row is the user's latest booking.
  const latestAppointment = appointments?.[0];

  return (
    <div className="min-h-screen bg-muted/40 p-6">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Welcome Header */}
        <div className="flex items-center justify-between bg-white p-6 rounded-2xl shadow-sm border">
          <div>
            <h1 className="text-2xl font-bold">
              Welcome, {user.full_name}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Thank you for being a life-saving blood donor.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification control */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((open) => !open)}
                aria-label={`Notifications${rejectedAppointments.length ? `, ${rejectedAppointments.length} rejected appointments` : ""}`}
                aria-expanded={notificationsOpen}
                className="relative rounded-xl border p-3 text-gray-600 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-200"
              >
                <Bell className="h-5 w-5" />
                {rejectedAppointments.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                    {rejectedAppointments.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 top-full z-20 mt-3 w-[min(22rem,calc(100vw-3rem))] overflow-hidden rounded-2xl border bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b px-4 py-3">
                    <div>
                      <h2 className="font-semibold">Notifications</h2>
                      <p className="text-xs text-muted-foreground">
                        {rejectedAppointments.length ? `${rejectedAppointments.length} appointment update${rejectedAppointments.length === 1 ? "" : "s"}` : "You’re all caught up"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      aria-label="Close notifications"
                      className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto p-3">
                    {rejectedAppointments.length > 0 ? (
                      <div className="space-y-2">
                        {rejectedAppointments.map((apt: any) => (
                          <div key={apt.id} className="flex gap-3 rounded-xl bg-red-50 p-3 text-sm text-red-900">
                            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                            <p>
                              Your appointment for{" "}
                              <strong>{new Date(`${apt.donation_date}T00:00:00`).toLocaleDateString()}</strong>
                              {" "}was rejected by the admin. Please select a different date.
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="px-2 py-5 text-center text-sm text-muted-foreground">No new notifications.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Profile Card */}
          <div className="bg-white p-6 rounded-2xl shadow-md border">
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <User className="w-5 h-5 text-red-500" />
              Your Profile
            </h2>

            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <User className="text-gray-400 w-4 h-4" />
                <div>
                  <p className="text-xs text-muted-foreground">Full Name</p>
                  <p className="font-medium">{user.full_name || "N/A"}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Mail className="text-gray-400 w-4 h-4" />
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="font-medium">{user.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="text-gray-400 w-4 h-4" />
                <div>
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <p className="font-medium">{user.phone || "N/A"}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <MapPin className="text-gray-400 w-4 h-4" />
                <div>
                  <p className="text-xs text-muted-foreground">Address</p>
                  <p className="font-medium">{user.address || "N/A"}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <HeartPulse className="text-gray-400 w-4 h-4" />
                <div>
                  <p className="text-xs text-muted-foreground">Blood Group</p>
                  <p className="font-medium">{user.blood_group || "N/A"}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <CalendarDays className="text-gray-400 w-4 h-4" />
                <div>
                  <p className="text-xs text-muted-foreground">Appointment Date</p>
                  {latestAppointment ? (
                    <>
                      <p className="font-medium">
                        {latestAppointment.donation_date
                          ? new Date(`${latestAppointment.donation_date}T00:00:00`).toLocaleDateString()
                          : "Date unavailable"}
                      </p>
                      <p className={`text-xs font-medium ${latestAppointment.status === "approved" ? "text-green-600" : latestAppointment.status === "rejected" ? "text-red-600" : "text-amber-600"}`}>
                        {latestAppointment.status === "approved"
                          ? "Approved"
                          : latestAppointment.status === "rejected"
                            ? "Rejected"
                            : "Not approved yet"}
                      </p>
                    </>
                  ) : (
                    <p className="font-medium">No appointment booked</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Appointment Section */}
          <div className="bg-white p-6 rounded-2xl shadow-md border">
            <h2 className="text-xl font-semibold mb-6 flex gap-2">
              <ClipboardClock className="w-5 h-5 text-red-500 mt-1" /> Book Donation Appointment
            </h2>
            <AppointmentForm userId={(user as any).auth_id} />
          </div>

        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
