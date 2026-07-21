// backend/ingestion/staleWatcher.js
//
// Transport-agnostic: runs regardless of whether readings are coming from
// the mock simulator or real LoRa hardware. A light that has gone quiet
// turns yellow (stale) after STALE_MINUTES, then red (an "offline" fault)
// after OFFLINE_MINUTES.
import { pgAll, pgRun } from "../database/pg.js";
import { ingestFault, toLightUpdatePayload } from "./index.js";
import { emitLightUpdate } from "../realtime/socket.js";

const STALE_MINUTES = parseInt(process.env.STALE_MINUTES || "5", 10);
const OFFLINE_MINUTES = parseInt(process.env.OFFLINE_MINUTES || "15", 10);
const SWEEP_INTERVAL_MS = 30000;

let timer = null;

async function sweep() {
    try {
        const staleRows = await pgAll(
            `SELECT id FROM lights
             WHERE last_seen_at IS NOT NULL
               AND last_seen_at < NOW() - INTERVAL '${STALE_MINUTES} minutes'
               AND last_seen_at >= NOW() - INTERVAL '${OFFLINE_MINUTES} minutes'
               AND status NOT IN ('stale', 'fault')`
        );
        for (const row of staleRows) {
            const updated = await pgRun(
                `UPDATE lights SET status = 'stale', updated_at = NOW()
                 WHERE id = $1 AND status NOT IN ('stale', 'fault')
                 RETURNING id, name, zone_id, status, mode, brightness_pct, last_seen_at`,
                [row.id]
            );
            if (updated.rowCount > 0) emitLightUpdate(toLightUpdatePayload(updated.rows[0]));
        }

        const offlineRows = await pgAll(
            `SELECT id FROM lights
             WHERE last_seen_at IS NOT NULL
               AND last_seen_at < NOW() - INTERVAL '${OFFLINE_MINUTES} minutes'
               AND status != 'fault'`
        );
        for (const row of offlineRows) {
            await ingestFault({ lightId: row.id, faultType: "offline", notes: "No reading received within timeout window." });
        }
    } catch (err) {
        console.error("staleWatcher sweep failed:", err.message);
    }
}

export function start() {
    if (timer) return;
    console.log(`Stale watcher started (stale=${STALE_MINUTES}m, offline=${OFFLINE_MINUTES}m)`);
    timer = setInterval(sweep, SWEEP_INTERVAL_MS);
}

export function stop() {
    if (timer) clearInterval(timer);
    timer = null;
}
