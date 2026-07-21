import { useEffect, useMemo, useRef } from "react";
import { MapContainer, TileLayer } from "react-leaflet";
import type { Map as LeafletMap } from "leaflet";
import * as L from "leaflet";
import type { Light } from "../../types";
import { LightMarker } from "./LightMarker";
import { MapLegend } from "./MapLegend";
import "./MapView.css";

interface MapViewProps {
  lights: Light[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  loading: boolean;
}

const DEFAULT_CENTER: [number, number] = [13.04, 80.23]; // fallback until lights load

export function MapView({ lights, selectedId, onSelect, loading }: MapViewProps) {
  const mapRef = useRef<LeafletMap | null>(null);
  const fitted = useRef(false);

  const bounds = useMemo(() => {
    if (lights.length === 0) return null;
    return L.latLngBounds(lights.map((l) => [l.latitude, l.longitude] as [number, number]));
  }, [lights]);

  useEffect(() => {
    if (!fitted.current && bounds && mapRef.current) {
      mapRef.current.fitBounds(bounds, { padding: [40, 40] });
      fitted.current = true;
    }
  }, [bounds]);

  return (
    <div className="map-view">
      {loading && <div className="map-status-overlay">Loading lights…</div>}
      <MapContainer center={DEFAULT_CENTER} zoom={13} ref={mapRef} scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {lights.map((light) => (
          <LightMarker key={light.id} light={light} selected={light.id === selectedId} onSelect={onSelect} />
        ))}
      </MapContainer>
      <MapLegend />
    </div>
  );
}
