// backend/services/commandService.js
//
// Applies a manual override or return-to-auto. This is the control path
// (REST-triggered), distinct from ingestion (sensor-triggered) — it's
// allowed to write to `lights` directly, unlike mock/real data sources
// which must go through ingestion/index.js.
import { pgGet } from "../database/pg.js";
import { emitLightUpdate } from "../realtime/socket.js";
import { toLightUpdatePayload } from "../ingestion/index.js";

export async function issueCommand({ lightId, commandType, brightnessPct = null, issuedBy }) {
    const light = await pgGet("SELECT id FROM lights WHERE id = $1", [lightId]);
    if (!light) return null;

    const cmdRow = await pgGet(
        `INSERT INTO commands (light_id, command_type, brightness_pct, issued_by)
         VALUES ($1, $2, $3, $4) RETURNING id, issued_at`,
        [lightId, commandType, brightnessPct, issuedBy]
    );

    let updated;
    if (commandType === "auto") {
        updated = await pgGet(
            `UPDATE lights SET mode = 'auto', updated_at = NOW() WHERE id = $1
             RETURNING id, name, zone_id, status, mode, brightness_pct, last_seen_at`,
            [lightId]
        );
    } else if (brightnessPct !== null && brightnessPct !== undefined) {
        updated = await pgGet(
            `UPDATE lights SET mode = 'manual', status = $1, brightness_pct = $2, updated_at = NOW() WHERE id = $3
             RETURNING id, name, zone_id, status, mode, brightness_pct, last_seen_at`,
            [commandType, brightnessPct, lightId]
        );
    } else {
        updated = await pgGet(
            `UPDATE lights SET mode = 'manual', status = $1, updated_at = NOW() WHERE id = $2
             RETURNING id, name, zone_id, status, mode, brightness_pct, last_seen_at`,
            [commandType, lightId]
        );
    }

    if (updated) emitLightUpdate(toLightUpdatePayload(updated));

    return { commandId: cmdRow.id, issuedAt: cmdRow.issued_at };
}
