import axiosClient from "./axiosClient";
import type { CommandType } from "../types";

export interface CommandResponse {
  commandId: number;
  issuedAt: string;
}

export async function sendCommand(
  lightId: number,
  commandType: CommandType,
  brightnessPct?: number
): Promise<CommandResponse> {
  const { data } = await axiosClient.post<CommandResponse>(`/lights/${lightId}/command`, {
    command_type: commandType,
    brightness_pct: brightnessPct,
  });
  return data;
}
