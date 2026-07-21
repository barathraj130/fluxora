// backend/services/readingService.js
import { pgAll } from "../database/pg.js";

export async function getReadingsHistory(lightId, hours = 24) {
    const rows = await pgAll(
        `SELECT recorded_at, lux, current_ma, presence_detected
         FROM readings
         WHERE light_id = $1 AND recorded_at > NOW() - ($2 || ' hours')::interval
         ORDER BY recorded_at ASC`,
        [lightId, hours]
    );
    return rows.map((r) => ({
        recordedAt: r.recorded_at,
        lux: r.lux !== null ? Number(r.lux) : null,
        currentMa: r.current_ma !== null ? Number(r.current_ma) : null,
        presenceDetected: r.presence_detected
    }));
}
