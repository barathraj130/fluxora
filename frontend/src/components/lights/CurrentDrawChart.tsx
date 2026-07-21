import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import type { Reading } from "../../types";

interface CurrentDrawChartProps {
  readings: Reading[];
}

export function CurrentDrawChart({ readings }: CurrentDrawChartProps) {
  const data = readings.map((r) => ({
    time: new Date(r.recordedAt).getTime(),
    currentMa: r.currentMa ?? 0,
  }));

  if (data.length === 0) {
    return <div className="chart-empty">No readings in the last 24 hours yet.</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={160}>
      <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
        <defs>
          <linearGradient id="currentFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.35} />
            <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis
          dataKey="time"
          type="number"
          domain={["dataMin", "dataMax"]}
          tickFormatter={(t) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          tick={{ fontSize: 10, fill: "var(--text-muted)" }}
        />
        <YAxis tick={{ fontSize: 10, fill: "var(--text-muted)" }} width={40} />
        <Tooltip
          labelFormatter={(t) => new Date(t as number).toLocaleString()}
          formatter={(value) => [`${value} mA`, "Current"]}
        />
        <Area type="monotone" dataKey="currentMa" stroke="var(--accent)" fill="url(#currentFill)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
