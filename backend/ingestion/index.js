// backend/ingestion/index.js
//
// The ONLY entry point any data source (mock simulator, future MQTT/HTTP
// gateway receiver) is allowed to call. No caller writes SQL or touches
// Socket.IO directly — that keeps every data source swappable without
// touching routes, services, or the frontend.
import { pgGet, pgRun } from "../database/pg.js";
import { emitLightUpdate, emitFaultNew, emitFaultResolved, emitCommandAck } from "../realtime/socket.js";

const FAULT_CURRENT_THRESHOLD_MA = 20;

function toLightUpdatePayload(light, latest = null) {
    return {
        lightId: light.id,
        name: light.name,
        zoneId: light.zone_id,
        status: light.status,
        mode: light.mode,
        brightnessPct: light.brightness_pct,
        lastSeenAt: light.last_seen_at,
        latest
    };
}

async function getLightWithZone(lightId) {
    return pgGet(
        `SELECT l.*, z.lux_threshold AS zone_lux_threshold
         FROM lights l LEFT JOIN zones z ON z.id = l.zone_id
         WHERE l.id = $1`,
        [lightId]
    );
}

async function resolveCommandedOn(light, lux) {
    if (light.mode === "manual") {
        const lastCmd = await pgGet(
            `SELECT command_type FROM commands
             WHERE light_id = $1 AND command_type IN ('on', 'off')
             ORDER BY issued_at DESC LIMIT 1`,
            [light.id]
        );
        return lastCmd ? lastCmd.command_type === "on" : true;
    }
    const threshold = light.zone_lux_threshold ?? 50;
    if (lux === null || lux === undefined) {
        return light.status === "on" || light.status === "fault";
    }
    return Number(lux) < threshold;
}

// Records a sensor reading, re-derives on/off/fault status, and emits the
// live update. This is where "commanded on but ~0A measured" fault
// detection happens — the same logic applies whether the reading came
// from the mock simulator or real LoRa hardware.
export async function ingestReading({ lightId, lux = null, currentMa = null, presenceDetected = false, recordedAt = null }) {
    await pgRun(
        `INSERT INTO readings (light_id, recorded_at, lux, current_ma, presence_detected)
         VALUES ($1, COALESCE($2::timestamptz, NOW()), $3, $4, $5)`,
        [lightId, recordedAt, lux, currentMa, presenceDetected]
    );

    const light = await getLightWithZone(lightId);
    if (!light) return;

    const commandedOn = await resolveCommandedOn(light, lux);
    const hasCurrent = currentMa !== null && currentMa !== undefined && Number(currentMa) > FAULT_CURRENT_THRESHOLD_MA;

    let newStatus;
    if (commandedOn && !hasCurrent) {
        newStatus = "fault";
        await ingestFault({ lightId, faultType: "no_current", notes: "Commanded on but measured ~0A." });
    } else {
        newStatus = commandedOn ? "on" : "off";
        await resolveFault({ lightId, faultType: "no_current" });
    }
    await resolveFault({ lightId, faultType: "offline" });

    const updated = await pgRun(
        `UPDATE lights SET status = $1, last_seen_at = NOW(), updated_at = NOW() WHERE id = $2
         RETURNING id, name, zone_id, status, mode, brightness_pct, last_seen_at`,
        [newStatus, lightId]
    );

    if (updated.rowCount > 0) {
        emitLightUpdate(toLightUpdatePayload(updated.rows[0], {
            lux, currentMa, presenceDetected, recordedAt: recordedAt || new Date().toISOString()
        }));
    }
}

// Opens a fault (no-op if one of this type is already open for the light,
// enforced by the partial unique index) and flips the light red.
export async function ingestFault({ lightId, faultType, notes = null }) {
    const inserted = await pgRun(
        `INSERT INTO faults (light_id, fault_type, notes)
         VALUES ($1, $2, $3)
         ON CONFLICT (light_id, fault_type) WHERE resolved_at IS NULL DO NOTHING
         RETURNING id, light_id, fault_type, detected_at`,
        [lightId, faultType, notes]
    );

    if (inserted.rowCount === 0) return;

    await pgRun(`UPDATE lights SET status = 'fault', updated_at = NOW() WHERE id = $1`, [lightId]);

    const fault = inserted.rows[0];
    emitFaultNew({ faultId: fault.id, lightId: fault.light_id, faultType: fault.fault_type, detectedAt: fault.detected_at });

    const light = await pgGet(
        `SELECT id, name, zone_id, status, mode, brightness_pct, last_seen_at FROM lights WHERE id = $1`,
        [lightId]
    );
    if (light) emitLightUpdate(toLightUpdatePayload(light));
}

export async function resolveFault({ lightId, faultType }) {
    const updated = await pgRun(
        `UPDATE faults SET resolved_at = NOW()
         WHERE light_id = $1 AND fault_type = $2 AND resolved_at IS NULL
         RETURNING id, light_id, fault_type, resolved_at`,
        [lightId, faultType]
    );
    if (updated.rowCount === 0) return;

    const fault = updated.rows[0];
    emitFaultResolved({ faultId: fault.id, lightId: fault.light_id, faultType: fault.fault_type, resolvedAt: fault.resolved_at });
}

export async function ackCommand({ commandId }) {
    const updated = await pgRun(
        `UPDATE commands SET acknowledged_at = NOW() WHERE id = $1
         RETURNING id, light_id, acknowledged_at`,
        [commandId]
    );
    if (updated.rowCount === 0) return;

    const cmd = updated.rows[0];
    emitCommandAck({ commandId: cmd.id, lightId: cmd.light_id, acknowledgedAt: cmd.acknowledged_at });
}

export { toLightUpdatePayload };
