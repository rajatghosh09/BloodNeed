"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

const customIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const MapController = ({ center }: { center: [number, number] | null }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, 13, { animate: true, duration: 1.5 });
    }
  }, [center, map]);
  return null;
};

export default function MapComponent({ donors, activeLocation }: any) {
  const defaultCenter: [number, number] = [22.9868, 87.855];

  return (
    <div className="w-full h-full relative z-0">
      <MapContainer
        center={defaultCenter}
        zoom={7}
        className="w-full h-full"
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController center={activeLocation} />

        {donors?.map((donor: any, idx: number) => {
          if (!donor.lat || !donor.lng) return null;

          return (
            <Marker
              key={idx}
              position={[donor.lat, donor.lng]}
              icon={customIcon}
            >
              <Popup className="rounded-xl">
                <div className="min-w-[180px] p-0.5 font-sans">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-bold text-slate-900">
                      {donor.full_name || "Donor"}
                    </div>
                    <span className="shrink-0 rounded-md bg-red-50 px-2 py-0.5 text-xs font-extrabold text-red-600 ring-1 ring-red-100">
                      {donor.blood_group}
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs font-medium text-slate-600">
                    {donor.phone}
                  </div>
                  <div className="mt-1 text-xs leading-snug text-slate-400">
                    {donor.address}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}