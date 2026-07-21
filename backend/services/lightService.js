// backend/services/lightService.js
import { pgAll, pgGet } from "../database/pg.js";

function mapLightRow(row) {
    return {
        id: row.id,
        name: row.name,
        zoneId: row.zone_id,
        zoneName: row.zone_name ?? null,
        deviceEui: row.device_eui,
        latitude: Number(row.latitude),
        longitude: Number(row.longitude),
        installDate: row.install_date,
        status: row.status,
        mode: row.mode,
        brightnessPct: row.brightness_pct,
        lastSeenAt: row.last_seen_at,
        updatedAt: row.updated_at
    };
}

export async function listLights() {
    const rows = await pgAll(
        `SELECT l.*, z.name AS zone_name FROM lights l LEFT JOIN zones z ON z.id = l.zone_id ORDER BY l.id`
    );
    return rows.map(mapLightRow);
}

export async function getLightDetail(id) {
    const row = await pgGet(
        `SELECT l.*, z.name AS zone_name, z.lux_threshold AS zone_lux_threshold
         FROM lights l LEFT JOIN zones z ON z.id = l.zone_id WHERE l.id = $1`,
        [id]
    );
    if (!row) return null;

    const latest = await pgGet(
        `SELECT recorded_at, lux, current_ma, presence_detected
         FROM readings WHERE light_id = $1 ORDER BY recorded_at DESC LIMIT 1`,
        [id]
    );
    const openFaults = await pgAll(
        `SELECT id, fault_type, detected_at, notes FROM faults
         WHERE light_id = $1 AND resolved_at IS NULL ORDER BY detected_at DESC`,
        [id]
    );

    return {
        ...mapLightRow(row),
        zoneLuxThreshold: row.zone_lux_threshold,
        latestReading: latest ? {
            recordedAt: latest.recorded_at,
            lux: latest.lux !== null ? Number(latest.lux) : null,
            currentMa: latest.current_ma !== null ? Number(latest.current_ma) : null,
            presenceDetected: latest.presence_detected
        } : null,
        openFaults: openFaults.map((f) => ({
            id: f.id, faultType: f.fault_type, detectedAt: f.detected_at, notes: f.notes
        }))
    };
}
