import type { Light, LightStatus } from "../types";

// Single source of truth for the map/legend/badge color scheme.
export const STATUS_COLORS: Record<LightStatus, string> = {
  on: "#2e9e44",
  off: "#8a8f98",
  fault: "#d6362f",
  stale: "#d9a824",
};

export const STATUS_LABELS: Record<LightStatus, string> = {
  on: "On & healthy",
  off: "Off (scheduled)",
  fault: "Fault detected",
  stale: "Low signal / stale",
};

export function statusColorFor(light: Pick<Light, "status">): string {
  return STATUS_COLORS[light.status] ?? STATUS_COLORS.off;
}
