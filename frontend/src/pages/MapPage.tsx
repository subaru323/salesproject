import { useState, useEffect } from "react";
import { GoogleMap, useJsApiLoader, Marker, InfoWindow, Circle } from "@react-google-maps/api";
import { useQuery } from "@tanstack/react-query";
import type { SalePost } from "../types";
import { apiFetch } from "../lib/api";

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

function pinColor(discountRate: number): string {
  if (discountRate >= 30) return "http://maps.google.com/mapfiles/ms/icons/red-dot.png";
  if (discountRate >= 10) return "http://maps.google.com/mapfiles/ms/icons/orange-dot.png";
  return "http://maps.google.com/mapfiles/ms/icons/yellow-dot.png";
}

function MapUnavailable() {
  return (
    <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
      <div className="text-5xl">🗺️</div>
      <p className="text-lg font-medium text-gray-500">地図機能は準備中です</p>
      <p className="text-sm text-center text-gray-400 px-8">
        Google Maps APIキーが設定されると<br />近くのセール情報がマップに表示されます
      </p>
    </div>
  );
}

function MapContent() {
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [radius, setRadius] = useState(2);
  const [selected, setSelected] = useState<SalePost | null>(null);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition((p) =>
      setPos({ lat: p.coords.latitude, lng: p.coords.longitude })
    );
  }, []);

  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: MAPS_API_KEY ?? "",
  });

  const { data: posts = [] } = useQuery({
    queryKey: ["posts-map", pos, radius],
    queryFn: () => {
      if (!pos) return Promise.resolve([]);
      return apiFetch<SalePost[]>(
        `/api/posts?lat=${pos.lat}&lng=${pos.lng}&radiusKm=${radius}`
      );
    },
    enabled: !!pos,
  });

  if (!isLoaded || !pos) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="relative">
      <GoogleMap
        mapContainerStyle={{ width: "100%", height: "70vh" }}
        center={pos}
        zoom={14}
      >
        <Marker
          position={pos}
          icon={{ url: "http://maps.google.com/mapfiles/ms/icons/blue-dot.png" }}
        />
        <Circle
          center={pos}
          radius={radius * 1000}
          options={{ strokeColor: "#1A56DB", fillColor: "#1A56DB", fillOpacity: 0.08, strokeWeight: 2 }}
        />
        {posts.map((post) => (
          <Marker
            key={post.id}
            position={{ lat: post.location.lat, lng: post.location.lng }}
            icon={{ url: pinColor(post.discountRate) }}
            onClick={() => setSelected(post)}
          />
        ))}
        {selected && (
          <InfoWindow
            position={{ lat: selected.location.lat, lng: selected.location.lng }}
            onCloseClick={() => setSelected(null)}
          >
            <div className="text-sm min-w-[140px]">
              <p className="font-bold">{selected.productName}</p>
              <p className="text-red-600 font-bold">{selected.discountRate}%OFF</p>
              <p className="text-gray-600">{selected.storeName}</p>
              <p className="text-gray-400">{selected.distanceKm}km</p>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>

      <div className="p-4 bg-white border-t border-gray-100">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">検索半径</span>
          <span className="text-sm font-bold text-blue-600">{radius}km</span>
        </div>
        <input
          type="range" min={1} max={5} value={radius}
          onChange={(e) => setRadius(Number(e.target.value))}
          className="w-full accent-blue-600"
        />
        <p className="text-xs text-gray-400 mt-1">{posts.length}件のセール情報</p>
      </div>
    </div>
  );
}

export default function MapPage() {
  if (!MAPS_API_KEY) return <MapUnavailable />;
  return <MapContent />;
}
