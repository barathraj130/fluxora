import type { Fault } from "../../types";

const FAULT_LABELS: Record<Fault["faultType"], string> = {
  no_current: "No current draw",
  offline: "Offline / no report",
  low_battery: "Low battery",
};

interface FaultHistoryListProps {
  faults: Fault[];
}

export function FaultHistoryList({ faults }: FaultHistoryListProps) {
  if (faults.length === 0) {
    return <div className="fault-empty">No fault history for this light.</div>;
  }

  return (
    <ul className="fault-list">
      {faults.map((fault) => (
        <li key={fault.id} className={`fault-item ${fault.resolvedAt ? "resolved" : "open"}`}>
          <span className="fault-type">{FAULT_LABELS[fault.faultType]}</span>
          <span className="fault-time">
            {new Date(fault.detectedAt).toLocaleString()}
            {fault.resolvedAt && ` → resolved ${new Date(fault.resolvedAt).toLocaleTimeString()}`}
          </span>
        </li>
      ))}
    </ul>
  );
}
