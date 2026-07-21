import { useSocket } from "../../hooks/useSocket";
import "./ConnectionStatusBadge.css";

export function ConnectionStatusBadge() {
  const { connected } = useSocket();
  return (
    <span className="connection-badge">
      <span className={`connection-dot ${connected ? "live" : "down"}`} />
      {connected ? "Live" : "Reconnecting…"}
    </span>
  );
}
