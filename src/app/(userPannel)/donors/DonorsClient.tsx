"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabaseclient";
import { Search, MapPin, Phone, Droplet, User, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";

const MapComponent = dynamic(() => import("@/components/userdonors/MapComponent"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center bg-slate-50">
      <Loader2 className="mb-2 h-8 w-8 animate-spin text-red-500" />
      <p className="text-sm font-medium text-slate-500">Loading map...</p>
    </div>
  ),
});

const CITY_FALLBACK_COORDS: Array<{ keywords: string[]; lat: number; lng: number }> = [
  { keywords: ["sector v", "salt lake", "bidhan nagar", "bidhannagar"], lat: 22.5735, lng: 88.4331 },
  { keywords: ["new town", "newtown", "rajarhat"], lat: 22.5867, lng: 88.4774 },
  { keywords: ["dum dum", "dumdum"], lat: 22.622, lng: 88.4198 },
  { keywords: ["barrackpore"], lat: 22.7674, lng: 88.3883 },
  { keywords: ["barasat"], lat: 22.7219, lng: 88.481 },
  { keywords: ["habra"], lat: 22.8432, lng: 88.6501 },
  { keywords: ["arambag", "arambagh"], lat: 22.8825, lng: 87.7832 },
  { keywords: ["howrah"], lat: 22.5958, lng: 88.2636 },
  { keywords: ["serampore", "srirampur"], lat: 22.7521, lng: 88.3422 },
  { keywords: ["chinsurah", "chuchura", "hooghly"], lat: 22.8963, lng: 88.3962 },
  { keywords: ["kalyani"], lat: 22.9751, lng: 88.4345 },
  { keywords: ["krishnanagar", "nadia"], lat: 23.4013, lng: 88.488 },
  { keywords: ["kolkata", "calcutta"], lat: 22.5726, lng: 88.3639 },
  { keywords: ["north 24", "24pgs", "24 pgs", "24 parganas"], lat: 22.7219, lng: 88.481 },
  { keywords: ["durgapur"], lat: 23.5204, lng: 87.3119 },
  { keywords: ["asansol"], lat: 23.6739, lng: 86.9524 },
  { keywords: ["burdwan", "bardhaman"], lat: 23.2324, lng: 87.8615 },
  { keywords: ["siliguri"], lat: 26.7271, lng: 88.3953 },
  { keywords: ["kharagpur"], lat: 22.346, lng: 87.232 },
  { keywords: ["midnapore", "medinipur"], lat: 22.4249, lng: 87.3199 },
  { keywords: ["bankura"], lat: 23.2313, lng: 87.0784 },
  { keywords: ["malda"], lat: 25.0108, lng: 88.1411 },
];

const getCityFallbackCoords = (addressText: string): { lat: number; lng: number } | null => {
  const lower = addressText.toLowerCase();
  const match = CITY_FALLBACK_COORDS.find((city) =>
    city.keywords.some((kw) => lower.includes(kw))
  );
  return match ? { lat: match.lat, lng: match.lng } : null;
};

const geocodeViaApi = async (query: string): Promise<{ lat: number | null; lng: number | null; cached: boolean }> => {
  try {
    const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
    if (!res.ok) return { lat: null, lng: null, cached: true };
    const data = await res.json();
    if (typeof data.lat === "number" && typeof data.lng === "number") {
      return { lat: data.lat, lng: data.lng, cached: Boolean(data.cached) };
    }
    return { lat: null, lng: null, cached: Boolean(data.cached) };
  } catch {
    return { lat: null, lng: null, cached: true };
  }
};

const Donors = () => {
  const [donors, setDonors] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [activeLocation, setActiveLocation] = useState<[number, number] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [geocodingProgress, setGeocodingProgress] = useState("");

  const fetchAndGeocodeDonors = async () => {
    setIsLoading(true);
    setGeocodingProgress("Fetching donors from database...");

    const { data, error } = await supabase
      .from("register")
      .select("*")
      .not("blood_group", "is", null)
      .eq("role", "user");

    if (error || !data) {
      console.error("Supabase Fetch Error:", error);
      setIsLoading(false);
      return;
    }

    const processedDonors: any[] = [];

    for (let i = 0; i < data.length; i++) {
      const donor = data[i];

      if (donor.lat != null && donor.lng != null) {
        processedDonors.push(donor);
        setDonors([...processedDonors]);
        continue;
      }

      setGeocodingProgress(`Locating ${donor.full_name || "donor"} on map (${i + 1}/${data.length})...`);

      if (!donor.address || donor.address.length < 5) {
        processedDonors.push({ ...donor, lat: null, lng: null });
        setDonors([...processedDonors]);
        continue;
      }

      const addressText: string = donor.address;
      let lat: number | null = null;
      let lng: number | null = null;
      let usedExternalRequest = false;

      // 1. Try full address via server-side geocode API
      const fullResult = await geocodeViaApi(addressText);
      lat = fullResult.lat;
      lng = fullResult.lng;
      usedExternalRequest = !fullResult.cached;

      // 2. Try 6-digit PIN code fallback independently
      if (lat == null || lng == null) {
        const pinMatch = addressText.match(/\b\d{6}\b/);
        if (pinMatch) {
          const pinResult = await geocodeViaApi(`${pinMatch[0]}, India`);
          lat = pinResult.lat;
          lng = pinResult.lng;
          usedExternalRequest = usedExternalRequest || !pinResult.cached;
        }
      }

      // 3. Offline local city fallback (works even if Nominatim fails or address is abbreviated)
      if (lat == null || lng == null) {
        const fallback = getCityFallbackCoords(addressText);
        if (fallback) {
          lat = fallback.lat;
          lng = fallback.lng;
        }
      }

      // Best-effort save back to Supabase (won't block map display if RLS denies update)
      if (lat != null && lng != null) {
        const { error: updateError } = await supabase
          .from("register")
          .update({ lat, lng })
          .eq("id", donor.id);

        if (updateError) {
          console.warn(
            `Could not cache coordinates for ${donor.full_name || donor.id} in Supabase (check RLS update policy).`
          );
        }
      }

      processedDonors.push({ ...donor, lat, lng });
      setDonors([...processedDonors]);

      if (usedExternalRequest && i < data.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }

    setIsLoading(false);
  };
  useEffect(() => {
    fetchAndGeocodeDonors();
  }, []);

  const filteredDonors = donors.filter((d) =>
    `${d.full_name} ${d.blood_group} ${d.address} ${d.phone}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="relative min-h-[calc(100vh-5rem)] bg-slate-50/70">
      {/* Subtle Top Ambient Wash */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-red-50/80 via-rose-50/30 to-transparent" />

      <div className="relative mx-auto flex max-w-[1440px] flex-col p-4 sm:p-6 lg:h-[calc(100vh-5rem)] lg:p-8">
        {/* Header */}
        <div className="mb-6 flex shrink-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-red-600 to-rose-600 text-white shadow-lg shadow-red-600/20">
              <MapPin className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Nearby Blood Donors
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                Search and locate available blood donors.
              </p>
            </div>
          </div>

          {!isLoading && (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                <span className="text-slate-400">Total:</span>
                <span className="font-bold text-slate-900 tabular-nums">{donors.length}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-red-100 bg-red-50/90 px-3.5 py-2 text-xs font-semibold text-red-700 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                <span>Mapped:</span>
                <span className="font-bold tabular-nums">{donors.filter((d) => d.lat).length}</span>
              </span>
            </div>
          )}
        </div>

        {/* Main Layout Grid */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-12">
          {/* ================= LEFT SIDE: DONOR LIST ================= */}
          <div className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] lg:col-span-5 xl:col-span-4 lg:h-full lg:min-h-0">
            <div className="shrink-0 border-b border-slate-100 bg-slate-50/60 p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Search name, city, blood group..."
                  className="h-10 rounded-xl border-slate-200 bg-white pl-10 text-sm shadow-sm focus-visible:border-red-300 focus-visible:ring-red-500/15"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {isLoading ? (
                <div className="flex h-full min-h-[240px] flex-col items-center justify-center space-y-3 text-slate-500">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50">
                    <Loader2 className="h-6 w-6 animate-spin text-red-500" />
                  </div>
                  <p className="px-4 text-center text-sm font-semibold text-slate-700">
                    {geocodingProgress}
                  </p>
                  <p className="text-center text-xs text-slate-400">
                    Converting text addresses to map pins...
                  </p>
                </div>
              ) : filteredDonors.length === 0 ? (
                <div className="flex h-full min-h-[240px] flex-col items-center justify-center px-4 py-10 text-center">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
                    <User className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-800">No donors found.</p>

                  <p className="mt-1.5 text-xs text-slate-500">
                    Please{" "}
                    <Link
                      href="/signin"
                      className="font-semibold text-red-600 hover:underline"
                    >
                      sign in
                    </Link>{" "}
                    to check donors list.
                  </p>
                </div>
              ) : (
                filteredDonors.map((donor, idx) => (
                  <div
                    key={idx}
                    className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-red-200 hover:shadow-md hover:shadow-red-500/5"
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-red-50 to-rose-50 text-red-600 ring-1 ring-red-100 transition-colors group-hover:from-red-600 group-hover:to-rose-600 group-hover:text-white">
                          <User className="h-4 w-4" />
                        </div>
                        <h3 className="truncate text-sm font-bold text-slate-900">
                          {donor.full_name || "Unknown"}
                        </h3>
                      </div>

                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-extrabold text-red-600 ring-1 ring-red-100">
                        <Droplet className="h-3 w-3" fill="currentColor" />
                        {donor.blood_group}
                      </span>
                    </div>

                    <div className="mb-4 space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                      <p className="flex items-start gap-2 text-xs text-slate-600">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="line-clamp-2">{donor.address || "No address"}</span>
                      </p>
                      <p className="flex items-center gap-2 text-xs font-medium text-slate-600">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        {donor.phone || "No phone"}
                      </p>
                    </div>

                    <Button
                      variant={donor.lat ? "default" : "secondary"}
                      className={`h-9 w-full rounded-xl text-xs font-semibold shadow-none transition-all ${
                        donor.lat
                          ? "bg-red-50 text-red-600 ring-1 ring-red-100 hover:bg-gradient-to-r hover:from-red-600 hover:to-rose-600 hover:text-white hover:ring-transparent"
                          : "cursor-not-allowed bg-slate-100 text-slate-400 hover:bg-slate-100"
                      }`}
                      onClick={() => {
                        if (donor.lat && donor.lng) {
                          setActiveLocation([donor.lat, donor.lng]);
                        }
                      }}
                      disabled={!donor.lat}
                    >
                      <MapPin className="mr-1.5 h-3.5 w-3.5" />
                      {donor.lat ? "View on Map" : "Location Unavailable"}
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* ================= RIGHT SIDE: MAP ================= */}
          <div className="relative z-0 min-h-[420px] overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 shadow-[0_1px_3px_rgba(15,23,42,0.05)] lg:col-span-7 xl:col-span-8 lg:h-full lg:min-h-0">
            <MapComponent donors={filteredDonors} activeLocation={activeLocation} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Donors;