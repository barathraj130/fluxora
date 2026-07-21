import type { LatestReading } from "../../types";

interface LiveReadingCardProps {
  reading: LatestReading | null;
}

export function LiveReadingCard({ reading }: LiveReadingCardProps) {
  return (
    <div className="reading-grid">
      <div className="reading-stat">
        <span className="reading-label">Ambient lux</span>
        <span className="reading-value">{reading?.lux ?? "—"}</span>
      </div>
      <div className="reading-stat">
        <span className="reading-label">Current draw</span>
        <span className="reading-value">{reading?.currentMa ?? "—"} mA</span>
      </div>
      <div className="reading-stat">
        <span className="reading-label">Presence</span>
        <span className="reading-value">{reading ? (reading.presenceDetected ? "Yes" : "No") : "—"}</span>
      </div>
      <div className="reading-stat">
        <span className="reading-label">Last reading</span>
        <span className="reading-value reading-value-small">
          {reading ? new Date(reading.recordedAt).toLocaleTimeString() : "—"}
        </span>
      </div>
    </div>
  );
}
