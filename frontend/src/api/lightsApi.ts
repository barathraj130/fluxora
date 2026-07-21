import axiosClient from "./axiosClient";
import type { Light, LightDetail, Reading, Fault } from "../types";

export async function getLights(): Promise<Light[]> {
  const { data } = await axiosClient.get<{ lights: Light[] }>("/lights");
  return data.lights;
}

export async function getLight(id: number): Promise<LightDetail> {
  const { data } = await axiosClient.get<{ light: LightDetail }>(`/lights/${id}`);
  return data.light;
}

export async function getLightReadings(id: number, hours = 24): Promise<Reading[]> {
  const { data } = await axiosClient.get<{ readings: Reading[] }>(`/lights/${id}/readings`, {
    params: { hours },
  });
  return data.readings;
}

export async function getLightFaults(id: number, status: "all" | "open" | "resolved" = "all"): Promise<Fault[]> {
  const { data } = await axiosClient.get<{ faults: Fault[] }>(`/lights/${id}/faults`, {
    params: { status },
  });
  return data.faults;
}
