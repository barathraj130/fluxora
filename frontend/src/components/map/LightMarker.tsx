import { CircleMarker, Tooltip } from "react-leaflet";
import type { Light } from "../../types";
import { statusColorFor } from "../../utils/statusColor";

interface LightMarkerProps {
  light: Light;
  selected: boolean;
  onSelect: (id: number) => void;
}

export function LightMarker({ light, selected, onSelect }: LightMarkerProps) {
  const color = statusColorFor(light);

  return (
    <CircleMarker
      center={[light.latitude, light.longitude]}
      radius={selected ? 10 : 7}
      pathOptions={{
        color: selected ? "#1c1f26" : color,
        weight: selected ? 2 : 1,
        fillColor: color,
        fillOpacity: 0.9,
      }}
      eventHandlers={{
        click: () => onSelect(light.id),
      }}
    >
      <Tooltip direction="top" offset={[0, -6]}>
        {light.name} — {light.status}
      </Tooltip>
    </CircleMarker>
  );
}
