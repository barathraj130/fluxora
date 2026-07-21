import { useEffect, useState, useCallback } from "react";
import * as lightsApi from "../api/lightsApi";
import type { Light, LightUpdateEvent } from "../types";
import { useSocket } from "./useSocket";

export function useLights() {
  const [lights, setLights] = useState<Record<number, Light>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { socket } = useSocket();

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const list = await lightsApi.getLights();
      setLights(Object.fromEntries(list.map((l) => [l.id, l])));
      setError(null);
    } catch {
      setError("Failed to load lights.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!socket) return;

    const onUpdate = (evt: LightUpdateEvent) => {
      setLights((prev) => {
        const existing = prev[evt.lightId];
        if (!existing) return prev; // unknown light (shouldn't happen at this scale) — ignore
        return {
          ...prev,
          [evt.lightId]: {
            ...existing,
            status: evt.status,
            mode: evt.mode,
            brightnessPct: evt.brightnessPct,
            lastSeenAt: evt.lastSeenAt,
          },
        };
      });
    };

    socket.on("light:update", onUpdate);
    return () => {
      socket.off("light:update", onUpdate);
    };
  }, [socket]);

  return { lights: Object.values(lights), loading, error, refresh };
}
