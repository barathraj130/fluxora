import { useEffect, useState } from "react";
import * as lightsApi from "../../api/lightsApi";
import { useSocket } from "../../hooks/useSocket";
import { statusColorFor } from "../../utils/statusColor";
import type { LightDetail, Reading, Fault, LightUpdateEvent, FaultNewEvent, FaultResolvedEvent } from "../../types";
import { LiveReadingCard } from "./LiveReadingCard";
import { OverrideControls } from "./OverrideControls";
import { FaultHistoryList } from "./FaultHistoryList";
import { CurrentDrawChart } from "./CurrentDrawChart";
import "./LightDetailPanel.css";

interface LightDetailPanelProps {
  lightId: number | null;
  onClose: () => void;
}

export function LightDetailPanel({ lightId, onClose }: LightDetailPanelProps) {
  const [detail, setDetail] = useState<LightDetail | null>(null);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [faults, setFaults] = useState<Fault[]>([]);
  const [loading, setLoading] = useState(false);
  const { socket } = useSocket();

  useEffect(() => {
    if (lightId === null) return;
    let cancelled = false;
    setLoading(true);

    Promise.all([
      lightsApi.getLight(lightId),
      lightsApi.getLightReadings(lightId, 24),
      lightsApi.getLightFaults(lightId),
    ])
      .then(([d, r, f]) => {
        if (cancelled) return;
        setDetail(d);
        setReadings(r);
        setFaults(f);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [lightId]);

  useEffect(() => {
    if (!socket || lightId === null) return;

    const onLightUpdate = (evt: LightUpdateEvent) => {
      if (evt.lightId !== lightId) return;
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              status: evt.status,
              mode: evt.mode,
              brightnessPct: evt.brightnessPct,
              lastSeenAt: evt.lastSeenAt,
              latestReading: evt.latest ?? prev.latestReading,
            }
          : prev
      );
      if (evt.latest) {
        setReadings((prev) => [...prev, evt.latest!].slice(-500));
      }
    };

    const onFaultNew = (evt: FaultNewEvent) => {
      if (evt.lightId !== lightId) return;
      const newFault: Fault = {
        id: evt.faultId,
        faultType: evt.faultType,
        detectedAt: evt.detectedAt,
        resolvedAt: null,
        notes: null,
      };
      setFaults((prev) => [newFault, ...prev]);
      setDetail((prev) =>
        prev
          ? { ...prev, openFaults: [{ id: evt.faultId, faultType: evt.faultType, detectedAt: evt.detectedAt, notes: null }, ...prev.openFaults] }
          : prev
      );
    };

    const onFaultResolved = (evt: FaultResolvedEvent) => {
      if (evt.lightId !== lightId) return;
      setFaults((prev) => prev.map((f) => (f.id === evt.faultId ? { ...f, resolvedAt: evt.resolvedAt } : f)));
      setDetail((prev) => (prev ? { ...prev, openFaults: prev.openFaults.filter((f) => f.id !== evt.faultId) } : prev));
    };

    socket.on("light:update", onLightUpdate);
    socket.on("fault:new", onFaultNew);
    socket.on("fault:resolved", onFaultResolved);
    return () => {
      socket.off("light:update", onLightUpdate);
      socket.off("fault:new", onFaultNew);
      socket.off("fault:resolved", onFaultResolved);
    };
  }, [socket, lightId]);

  if (lightId === null) {
    return <div className="detail-panel-empty">Select a light on the map to see live details.</div>;
  }

  if (loading && !detail) {
    return <div className="detail-panel-empty">Loading…</div>;
  }

  if (!detail) {
    return <div className="detail-panel-empty">Light not found.</div>;
  }

  return (
    <div className="detail-panel">
      <div className="detail-header">
        <div className="detail-title">
          <h2>{detail.name}</h2>
          <span className="detail-zone">{detail.zoneName ?? "Unassigned zone"}</span>
        </div>
        <button className="detail-close" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>

      <div className="detail-status-row">
        <span className="status-dot" style={{ background: statusColorFor(detail) }} />
        <span className="badge" style={{ background: "var(--surface-alt)" }}>
          {detail.status}
        </span>
        <span className="detail-meta">
          Mode: {detail.mode} · Brightness: {detail.brightnessPct}%
        </span>
      </div>
      <div className="detail-meta">
        Last seen: {detail.lastSeenAt ? new Date(detail.lastSeenAt).toLocaleString() : "never"}
      </div>

      <div className="detail-section">
        <h3>Live sensor readings</h3>
        <LiveReadingCard reading={detail.latestReading} />
      </div>

      <div className="detail-section">
        <h3>Manual override</h3>
        <OverrideControls lightId={detail.id} mode={detail.mode} />
      </div>

      <div className="detail-section">
        <h3>Current draw — last 24h</h3>
        <CurrentDrawChart readings={readings} />
      </div>

      <div className="detail-section">
        <h3>Fault history</h3>
        <FaultHistoryList faults={faults} />
      </div>
    </div>
  );
}
