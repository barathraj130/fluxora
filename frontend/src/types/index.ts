export type Role = "admin" | "viewer";

export interface User {
  id: number;
  username: string;
  email: string | null;
  role: Role;
}

export type LightStatus = "on" | "off" | "fault" | "stale";
export type LightMode = "auto" | "manual";
export type FaultType = "no_current" | "offline" | "low_battery";
export type CommandType = "on" | "off" | "auto";

export interface Light {
  id: number;
  name: string;
  zoneId: number | null;
  zoneName: string | null;
  deviceEui: string | null;
  latitude: number;
  longitude: number;
  installDate: string;
  status: LightStatus;
  mode: LightMode;
  brightnessPct: number;
  lastSeenAt: string | null;
  updatedAt: string;
}

export interface LatestReading {
  recordedAt: string;
  lux: number | null;
  currentMa: number | null;
  presenceDetected: boolean;
}

export interface OpenFault {
  id: number;
  faultType: FaultType;
  detectedAt: string;
  notes: string | null;
}

export interface LightDetail extends Light {
  zoneLuxThreshold: number | null;
  latestReading: LatestReading | null;
  openFaults: OpenFault[];
}

export interface Reading {
  recordedAt: string;
  lux: number | null;
  currentMa: number | null;
  presenceDetected: boolean;
}

export interface Fault {
  id: number;
  faultType: FaultType;
  detectedAt: string;
  resolvedAt: string | null;
  notes: string | null;
}

export interface LightUpdateEvent {
  lightId: number;
  name: string;
  zoneId: number | null;
  status: LightStatus;
  mode: LightMode;
  brightnessPct: number;
  lastSeenAt: string | null;
  latest: LatestReading | null;
}

export interface FaultNewEvent {
  faultId: number;
  lightId: number;
  faultType: FaultType;
  detectedAt: string;
}

export interface FaultResolvedEvent {
  faultId: number;
  lightId: number;
  faultType: FaultType;
  resolvedAt: string;
}

export interface CommandAckEvent {
  commandId: number;
  lightId: number;
  acknowledgedAt: string;
}
