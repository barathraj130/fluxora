import { STATUS_COLORS, STATUS_LABELS } from "../../utils/statusColor";
import type { LightStatus } from "../../types";
import "./MapLegend.css";

const ORDER: LightStatus[] = ["on", "off", "fault", "stale"];

export function MapLegend() {
  return (
    <div className="map-legend">
      {ORDER.map((status) => (
        <div className="map-legend-item" key={status}>
          <span className="status-dot" style={{ background: STATUS_COLORS[status] }} />
          {STATUS_LABELS[status]}
        </div>
      ))}
    </div>
  );
}
