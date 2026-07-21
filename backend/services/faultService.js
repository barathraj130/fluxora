// backend/services/faultService.js
import { pgAll } from "../database/pg.js";

export async function getFaultHistory(lightId, status = "all") {
    let where = "light_id = $1";
    if (status === "open") where += " AND resolved_at IS NULL";
    if (status === "resolved") where += " AND resolved_at IS NOT NULL";

    const rows = await pgAll(
        `SELECT id, fault_type, detected_at, resolved_at, notes FROM faults WHERE ${where} ORDER BY detected_at DESC`,
        [lightId]
    );
    return rows.map((f) => ({
        id: f.id,
        faultType: f.fault_type,
        detectedAt: f.detected_at,
        resolvedAt: f.resolved_at,
        notes: f.notes
    }));
}
