// backend/seed/seedLights.js — npm run seed
import bcrypt from "bcryptjs";
import { pool, pgRun } from "../database/pg.js";

const ZONES = [
    { name: "Anna Nagar", lux_threshold: 50, description: "Anna Nagar residential grid", center: [13.0850, 80.2101] },
    { name: "T Nagar", lux_threshold: 60, description: "T Nagar commercial district", center: [13.0418, 80.2341] },
    { name: "Adyar", lux_threshold: 45, description: "Adyar riverside corridor", center: [13.0067, 80.2570] },
    { name: "Velachery", lux_threshold: 50, description: "Velachery main road", center: [12.9791, 80.2183] }
];

const LIGHTS_PER_ZONE = [5, 4, 4, 5]; // totals 18

const USERS = [
    { username: "admin", email: "admin@fluxora.local", password: "admin123", role: "admin" },
    { username: "viewer", email: "viewer@fluxora.local", password: "viewer123", role: "viewer" }
];

function jitter(base, spreadKm = 0.6) {
    // ~0.009 degrees latitude per km; longitude scaled by cos(latitude)
    const degSpread = spreadKm / 111;
    return base + (Math.random() - 0.5) * 2 * degSpread;
}

function randomEui() {
    const bytes = Array.from({ length: 8 }, () =>
        Math.floor(Math.random() * 256).toString(16).padStart(2, "0")
    );
    return bytes.join("").toUpperCase();
}

async function seed() {
    console.log("Seeding Fluxora database...");

    await pgRun("TRUNCATE commands, faults, readings, lights, zones, users RESTART IDENTITY CASCADE");

    const zoneIds = [];
    for (const zone of ZONES) {
        const row = await pgRun(
            "INSERT INTO zones (name, lux_threshold, description) VALUES ($1, $2, $3) RETURNING id",
            [zone.name, zone.lux_threshold, zone.description]
        );
        zoneIds.push(row.rows[0].id);
    }

    let lightCounter = 1;
    for (let z = 0; z < ZONES.length; z++) {
        const zone = ZONES[z];
        const zoneId = zoneIds[z];
        const count = LIGHTS_PER_ZONE[z];
        for (let i = 0; i < count; i++) {
            const lat = jitter(zone.center[0]).toFixed(6);
            const lng = jitter(zone.center[1]).toFixed(6);
            const name = `${zone.name} Light ${i + 1}`;
            await pgRun(
                `INSERT INTO lights (name, zone_id, device_eui, latitude, longitude, install_date, status, mode, brightness_pct)
                 VALUES ($1, $2, $3, $4, $5, CURRENT_DATE - ($6 || ' days')::interval, 'off', 'auto', 100)`,
                [name, zoneId, randomEui(), lat, lng, Math.floor(Math.random() * 400)]
            );
            lightCounter++;
        }
    }
    console.log(`Inserted ${zoneIds.length} zones and ${lightCounter - 1} lights.`);

    for (const user of USERS) {
        const passwordHash = await bcrypt.hash(user.password, 10);
        await pgRun(
            "INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4)",
            [user.username, user.email, passwordHash, user.role]
        );
    }
    console.log("Demo users: admin/admin123 (Admin), viewer/viewer123 (Viewer)");

    console.log("Seed complete.");
}

seed()
    .then(() => pool.end())
    .then(() => process.exit(0))
    .catch((err) => {
        console.error("Seed failed:", err);
        process.exit(1);
    });
