import { NextRequest, NextResponse } from "next/server";

interface GeoResult {
  lat: number | null;
  lng: number | null;
}

const geoCache = new Map<string, GeoResult>();

export async function GET(request: NextRequest) {
  const rawQuery = request.nextUrl.searchParams.get("q")?.trim();

  if (!rawQuery || rawQuery.length < 3) {
    return NextResponse.json({ lat: null, lng: null });
  }

  const cacheKey = rawQuery.toLowerCase();
  if (geoCache.has(cacheKey)) {
    return NextResponse.json({ ...geoCache.get(cacheKey), cached: true });
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(
      rawQuery
    )}`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "BloodNeed/1.0 (https://blood-need-rajat.vercel.app)",
        "Accept-Language": "en",
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { lat: null, lng: null, error: `Geocoder returned ${res.status}` },
        { status: 502 }
      );
    }

    const data = (await res.json()) as Array<{ lat?: string; lon?: string }>;

    if (Array.isArray(data) && data.length > 0 && data[0].lat && data[0].lon) {
      const result: GeoResult = {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
      };
      geoCache.set(cacheKey, result);
      return NextResponse.json({ ...result, cached: false });
    }

    const emptyResult: GeoResult = { lat: null, lng: null };
    geoCache.set(cacheKey, emptyResult);
    return NextResponse.json({ ...emptyResult, cached: false });
  } catch {
    return NextResponse.json(
      { lat: null, lng: null, error: "Geocoding request failed" },
      { status: 502 }
    );
  }
}
