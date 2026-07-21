import { useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../../hooks/useAuth";
import * as commandsApi from "../../api/commandsApi";
import type { CommandType, LightMode } from "../../types";

interface OverrideControlsProps {
  lightId: number;
  mode: LightMode;
}

export function OverrideControls({ lightId, mode }: OverrideControlsProps) {
  const { user } = useAuth();
  const [pending, setPending] = useState<CommandType | null>(null);

  if (user?.role !== "admin") {
    return <div className="override-readonly">Viewer role — overrides are read-only.</div>;
  }

  async function handleCommand(commandType: CommandType) {
    setPending(commandType);
    try {
      await commandsApi.sendCommand(lightId, commandType);
      toast.success(`Command sent: ${commandType}`);
    } catch {
      toast.error("Failed to send command.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="override-controls">
      <button
        className="override-btn on"
        disabled={pending !== null}
        onClick={() => handleCommand("on")}
      >
        Force On
      </button>
      <button
        className="override-btn off"
        disabled={pending !== null}
        onClick={() => handleCommand("off")}
      >
        Force Off
      </button>
      <button
        className={`override-btn auto ${mode === "auto" ? "active" : ""}`}
        disabled={pending !== null}
        onClick={() => handleCommand("auto")}
      >
        Auto Mode
      </button>
    </div>
  );
}
